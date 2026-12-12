// Login, signup aur email-confirm ke raste: asli SQL (ensure_account) ke saath, Supabase Auth nakli.
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { asUser, authUser, freshDb } from './pgstub';

interface FakeAuthState {
  db: PGlite;
  current: string | null;              // session wala user
  users: Map<string, { id: string; password: string }>;
  codes: Map<string, string>;          // PKCE code -> user id
  otps: Map<string, string>;           // token_hash -> user id
  signUpResult: any;
  calls: string[];
}
const S = vi.hoisted(() => ({ st: null as any }));

vi.mock('next/navigation', () => ({ redirect: (u: string) => { throw new Error('REDIRECT:' + u); } }));
vi.mock('@/lib/formsaathi/supabase/server', () => ({
  createClient: async () => {
    const st: FakeAuthState = S.st;
    return {
      auth: {
        signInWithPassword: async ({ email, password }: any) => {
          st.calls.push('signIn');
          const u = st.users.get(email);
          if (!u || u.password !== password) return { data: { user: null }, error: { message: 'Invalid login credentials' } };
          st.current = u.id; return { data: { user: { id: u.id, email } }, error: null };
        },
        signOut: async () => { st.calls.push('signOut'); st.current = null; return { error: null }; },
        exchangeCodeForSession: async (code: string) => {
          st.calls.push('exchange');
          const id = st.codes.get(code); if (!id) return { error: { message: 'bad code' } };
          st.current = id; return { error: null };
        },
        verifyOtp: async ({ token_hash }: any) => {
          st.calls.push('verifyOtp');
          const id = st.otps.get(token_hash); if (!id) return { error: { message: 'bad otp' } };
          st.current = id; return { error: null };
        },
        signUp: async () => { st.calls.push('signUp'); return st.signUpResult; },
      },
      from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { allow_signup: true }, error: null }) }) }) }),
      rpc: async (fn: string) => {
        st.calls.push('rpc:' + fn);
        if (fn !== 'ensure_account') throw new Error('unexpected rpc ' + fn);
        try {
          const rows = await asUser(st.db, st.current, `select * from formsaathi.ensure_account()`);
          return { data: rows[0] ?? null, error: null };
        } catch (e) { return { data: null, error: { message: String((e as Error).message) } }; }
      },
    };
  },
}));

let db: PGlite; let st: FakeAuthState; let aivexa: string;
beforeEach(async () => {
  db = await freshDb();
  aivexa = await authUser(db, 'old@aivexa.in', { full_name: 'Purana Grahak' });
  st = { db, current: null, users: new Map([['old@aivexa.in', { id: aivexa, password: 'pass1234' }]]), codes: new Map(), otps: new Map(), signUpResult: null, calls: [] };
  S.st = st;
});
const profile = async (id: string) => (await db.query<any>(`select role, full_name from formsaathi.profiles where id = $1`, [id])).rows[0];
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const redirectOf = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { return String((e as Error).message).replace(/^REDIRECT:/, ''); } };

describe('/auth/confirm', () => {
  test('PKCE code link: session made, FormSaathi account opened, goes to next', async () => {
    st.codes.set('c1', aivexa);
    const { GET } = await import('@/app/formsaathi/auth/confirm/route');
    const r = await GET(new Request('http://site.in/formsaathi/auth/confirm?code=c1&next=/formsaathi/app/billing'));
    expect(r.headers.get('location')).toBe('http://site.in/formsaathi/app/billing');
    expect(st.calls).toContain('rpc:ensure_account');
    expect(await profile(aivexa)).toEqual({ role: 'customer', full_name: 'Purana Grahak' });
  });
  test('token_hash signup link opens the account; recovery link does not and goes to reset', async () => {
    st.otps.set('h1', aivexa);
    const { GET } = await import('@/app/formsaathi/auth/confirm/route');
    const r1 = await GET(new Request('http://site.in/formsaathi/auth/confirm?token_hash=h1&type=recovery'));
    expect(r1.headers.get('location')).toBe('http://site.in/formsaathi/reset-password');
    expect(st.calls).not.toContain('rpc:ensure_account');
    expect(await profile(aivexa)).toBeUndefined();
    const r2 = await GET(new Request('http://site.in/formsaathi/auth/confirm?token_hash=h1&type=signup'));
    expect(r2.headers.get('location')).toBe('http://site.in/formsaathi/app');
    expect(await profile(aivexa)).toMatchObject({ role: 'customer' });
  });
  test('bad link goes to login; next cannot point to another site', async () => {
    const { GET } = await import('@/app/formsaathi/auth/confirm/route');
    expect((await GET(new Request('http://site.in/formsaathi/auth/confirm?code=nope'))).headers.get('location')).toBe('http://site.in/formsaathi/login?err=link');
    st.codes.set('c2', aivexa);
    expect((await GET(new Request('http://site.in/formsaathi/auth/confirm?code=c2&next=//evil.com'))).headers.get('location')).toBe('http://site.in/formsaathi/app');
  });
});

describe('loginAction', () => {
  test('wrong password', async () => {
    const { loginAction } = await import('@/app/formsaathi/(auth)/actions');
    expect(await loginAction({}, fd({ email: 'old@aivexa.in', password: 'x' }))).toEqual({ error: 'Email ya password galat hai.' });
  });
  test('existing AIVEXA user logs in to FormSaathi and lands on /app with a trial', async () => {
    const { loginAction } = await import('@/app/formsaathi/(auth)/actions');
    expect(await redirectOf(loginAction({}, fd({ email: ' OLD@aivexa.in', password: 'pass1234' })))).toBe('/formsaathi/app');
    const s = (await db.query<any>(`select trial_ends_at from formsaathi.subscriptions where user_id = $1`, [aivexa])).rows[0];
    expect(Date.parse(s.trial_ends_at)).toBeGreaterThan(Date.now() + 6 * 86400000);
  });
  test('admin lands on /admin', async () => {
    await asUser(db, aivexa, `select id from formsaathi.ensure_account()`);
    await db.query(`update formsaathi.profiles set role = 'admin' where id = $1`, [aivexa]);
    const { loginAction } = await import('@/app/formsaathi/(auth)/actions');
    expect(await redirectOf(loginAction({}, fd({ email: 'old@aivexa.in', password: 'pass1234' })))).toBe('/formsaathi/admin');
  });
  test('signup closed: AIVEXA login still works but no FormSaathi account, and the session is closed', async () => {
    await db.query('update formsaathi.app_settings set allow_signup = false');
    const { loginAction } = await import('@/app/formsaathi/(auth)/actions');
    expect(await loginAction({}, fd({ email: 'old@aivexa.in', password: 'pass1234' }))).toEqual({ error: 'Abhi naye FormSaathi account band hain.' });
    expect(st.calls).toContain('signOut');
    expect(await profile(aivexa)).toBeUndefined();
  });
});

describe('signupAction', () => {
  const form = { full_name: 'Ram', shop_name: 'Ram Cyber', phone: '9876543210', city: 'Darbhanga', email: 'old@aivexa.in', password: 'pass12345', agree: 'on' };
  test('email already in AIVEXA (Supabase hides it): user is told to log in, not to wait for an email', async () => {
    st.signUpResult = { data: { user: { id: 'fake', identities: [] }, session: null }, error: null };
    const { signupAction } = await import('@/app/formsaathi/(auth)/actions');
    const r = await signupAction({}, fd(form));
    expect(r.error).toMatch(/pehle se account hai/);
    expect(r.ok).toBeUndefined();
  });
  test('new email with confirmation on: asks to check email', async () => {
    st.signUpResult = { data: { user: { id: 'n1', identities: [{ id: 'i' }] }, session: null }, error: null };
    const { signupAction } = await import('@/app/formsaathi/(auth)/actions');
    expect((await signupAction({}, fd({ ...form, email: 'new@cafe.in' }))).ok).toMatch(/link bheja/);
  });
  test('new email with confirmation off: account opened right away', async () => {
    const id = await authUser(db, 'new2@cafe.in', { full_name: 'Naya' });
    st.signUpResult = { data: { user: { id, identities: [{ id: 'i' }] }, session: { access_token: 'x' } }, error: null };
    st.current = id;
    const { signupAction } = await import('@/app/formsaathi/(auth)/actions');
    expect(await redirectOf(signupAction({}, fd({ ...form, email: 'new2@cafe.in' })))).toBe('/formsaathi/app?welcome=1');
    expect(await profile(id)).toEqual({ role: 'customer', full_name: 'Naya' });
  });
});
