// API routes ko asli code + asli SQL (PGlite) ke saath chalana. Supabase auth aur Razorpay nakli hain.
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createHmac, createPublicKey, generateKeyPairSync, randomBytes } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { authUser, freshDb, signUp } from './pgstub';
import { fakeClient, type FakeAuth } from './fakeSupabase';
import { encryptSecret } from '@/lib/formsaathi/crypto';
import { verifyLicence } from '@/lib/formsaathi/licence';

const H = vi.hoisted(() => ({ db: null as any, auth: null as any, cookieUser: null as string | null }));
vi.mock('@/lib/formsaathi/supabase/admin', () => ({
  createServiceClient: () => fakeClient(H.db, H.auth),
  createAnonClient: () => fakeClient(H.db, H.auth),
}));
vi.mock('@/lib/formsaathi/supabase/server', () => ({
  createClient: async () => fakeClient(H.db, H.auth, () => H.cookieUser),
}));

const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const PUB = createPublicKey(privateKey);
process.env.FS_LICENCE_PRIVATE_KEY = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
process.env.FS_SETTINGS_ENCRYPTION_KEY = randomBytes(32).toString('base64');
process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://fake';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service';

const KEY_ID = 'rzp_test_FAKEKEY123', KEY_SECRET = 'fake_key_secret', WH_SECRET = 'fake_webhook_secret';
const EXT = 'chrome-extension://abcdefghijklmnopabcdefghijklmnop';

let db: PGlite; let auth: FakeAuth; let ram: string; let shyam: string; let monthlyId: string;
const orders: { body: any; auth: string }[] = [];

beforeEach(async () => {
  db = await freshDb();
  auth = { users: new Map(), tokens: new Map() };
  H.db = db; H.auth = auth; H.cookieUser = null;
  ram = await signUp(db, 'ram@cafe.in', { shop_name: 'Ram Cyber' });
  shyam = await signUp(db, 'shyam@cafe.in');
  auth.users.set('ram@cafe.in', { id: ram, email: 'ram@cafe.in', password: 'pass1234' });
  auth.users.set('shyam@cafe.in', { id: shyam, email: 'shyam@cafe.in', password: 'pass1234' });
  monthlyId = (await db.query<{ id: string }>(`select id from formsaathi.plans where code = 'monthly'`)).rows[0].id;
  await db.query(`update formsaathi.payment_settings set razorpay_key_id = $1, razorpay_key_secret_enc = $2, razorpay_webhook_secret_enc = $3`,
    [KEY_ID, encryptSecret(KEY_SECRET), encryptSecret(WH_SECRET)]);
  orders.length = 0;
  let n = 0;
  vi.stubGlobal('fetch', async (url: string, init: any) => {
    if (String(url).endsWith('/v1/orders') && init?.method === 'POST') {
      const body = JSON.parse(init.body);
      orders.push({ body, auth: init.headers.Authorization });
      return new Response(JSON.stringify({ id: `order_T${++n}`, amount: body.amount, currency: 'INR', status: 'created' }), { status: 200 });
    }
    return new Response('not mocked', { status: 500 });
  });
});

const post = (body: unknown, headers: Record<string, string> = {}) => new Request('http://localhost/x', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } });

describe('extension login + licence', () => {
  test('wrong password is refused', async () => {
    const { POST } = await import('@/app/formsaathi/api/ext/login/route');
    const r = await POST(post({ email: 'ram@cafe.in', password: 'nope' }, { origin: EXT }));
    expect(r.status).toBe(401);
    expect((await r.json()).error).toMatch(/galat/);
  });
  test('login gives tokens + signed trial licence, with CORS for the extension', async () => {
    const { POST } = await import('@/app/formsaathi/api/ext/login/route');
    const r = await POST(post({ email: 'RAM@cafe.in ', password: 'pass1234' }, { origin: EXT }));
    expect(r.status).toBe(200);
    expect(r.headers.get('access-control-allow-origin')).toBe(EXT);
    const j = await r.json();
    expect(j.access_token).toBeTruthy(); expect(j.refresh_token).toBeTruthy();
    const lic = verifyLicence(j.licence, PUB)!;
    expect(lic).toMatchObject({ status: 'trialing', email: 'ram@cafe.in', days_left: 7 });
    expect(lic.features.fill).toBe(true);
    expect(JSON.stringify(j)).not.toContain(KEY_SECRET);
  });
  test('an existing AIVEXA user logs in from the extension and gets a FormSaathi trial', async () => {
    const id = await authUser(db, 'aivexa@x.in', { full_name: 'Purana User' });
    auth.users.set('aivexa@x.in', { id, email: 'aivexa@x.in', password: 'pass1234' });
    const { POST } = await import('@/app/formsaathi/api/ext/login/route');
    const r = await POST(post({ email: 'aivexa@x.in', password: 'pass1234' }, { origin: EXT }));
    expect(r.status).toBe(200);
    expect(verifyLicence((await r.json()).licence, PUB)).toMatchObject({ status: 'trialing', days_left: 7 });
    expect((await db.query(`select full_name from formsaathi.profiles where id = $1`, [id])).rows[0]).toEqual({ full_name: 'Purana User' });
  });
  test('when FormSaathi signup is closed, a new AIVEXA user cannot start a trial', async () => {
    await db.query('update formsaathi.app_settings set allow_signup = false');
    const id = await authUser(db, 'late@x.in');
    auth.users.set('late@x.in', { id, email: 'late@x.in', password: 'pass1234' });
    const { POST } = await import('@/app/formsaathi/api/ext/login/route');
    const r = await POST(post({ email: 'late@x.in', password: 'pass1234' }, { origin: EXT }));
    expect(r.status).toBe(404);
  });
  test('licence endpoint needs a valid token', async () => {
    const { GET } = await import('@/app/formsaathi/api/ext/licence/route');
    expect((await GET(new Request('http://localhost/x', { headers: { authorization: 'Bearer bad' } }))).status).toBe(401);
    auth.tokens.set('tok', ram);
    const r = await GET(new Request('http://localhost/x', { headers: { authorization: 'Bearer tok' } }));
    expect(verifyLicence((await r.json()).licence, PUB)?.status).toBe('trialing');
  });
  test('refresh gives a new token', async () => {
    const { POST } = await import('@/app/formsaathi/api/ext/refresh/route');
    const r = await POST(post({ refresh_token: 'rt_' + ram }));
    expect(r.status).toBe(200);
    expect((await POST(post({ refresh_token: 'rt_nobody' }))).status).toBe(401);
  });
  test('expired trial and suspended accounts get no features', async () => {
    await db.query(`update formsaathi.subscriptions set trial_ends_at = now() - interval '1 day' where user_id = $1`, [ram]);
    await db.query(`update formsaathi.profiles set is_suspended = true where id = $1`, [shyam]);
    const { GET } = await import('@/app/formsaathi/api/ext/licence/route');
    auth.tokens.set('t1', ram); auth.tokens.set('t2', shyam);
    const l1 = verifyLicence((await (await GET(new Request('http://l/x', { headers: { authorization: 'Bearer t1' } }))).json()).licence, PUB)!;
    const l2 = verifyLicence((await (await GET(new Request('http://l/x', { headers: { authorization: 'Bearer t2' } }))).json()).licence, PUB)!;
    expect([l1.status, l1.features.fill]).toEqual(['expired', false]);
    expect([l2.status, l2.features.fill]).toEqual(['suspended', false]);
  });
});

describe('checkout -> verify -> webhook', () => {
  test('needs login', async () => {
    const { POST } = await import('@/app/formsaathi/api/billing/checkout/route');
    expect((await POST(post({ plan_id: monthlyId }))).status).toBe(401);
  });
  test('server sets the price (coupon applied) and creates a Razorpay order', async () => {
    await db.query(`insert into formsaathi.coupons (code, discount_type, discount_value) values ('HALF', 'percent', 50)`);
    H.cookieUser = ram;
    const { POST } = await import('@/app/formsaathi/api/billing/checkout/route');
    const r = await POST(post({ plan_id: monthlyId, coupon_code: 'half' }));
    const j = await r.json();
    expect(r.status).toBe(200);
    expect(j).toMatchObject({ order_id: 'order_T1', amount: 14950, key_id: KEY_ID, mode: 'test' });
    expect(JSON.stringify(j)).not.toContain(KEY_SECRET);
    expect(orders[0].body.amount).toBe(14950);
    expect(orders[0].auth).toBe('Basic ' + Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64'));
    const row = (await db.query<any>(`select * from formsaathi.payments where razorpay_order_id = 'order_T1'`)).rows[0];
    expect(row).toMatchObject({ status: 'created', amount_paise: 14950, discount_paise: 14950, base_paise: 29900 });
  });
  test('bad coupon is refused', async () => {
    H.cookieUser = ram;
    const { POST } = await import('@/app/formsaathi/api/billing/checkout/route');
    const r = await POST(post({ plan_id: monthlyId, coupon_code: 'NOPE' }));
    expect(r.status).toBe(400);
    expect(orders).toHaveLength(0);
  });
  test('verify: wrong signature refused, right one activates the plan, other user blocked', async () => {
    H.cookieUser = ram;
    const { POST: checkout } = await import('@/app/formsaathi/api/billing/checkout/route');
    const { POST: verify } = await import('@/app/formsaathi/api/billing/verify/route');
    await checkout(post({ plan_id: monthlyId }));
    expect((await verify(post({ razorpay_order_id: 'order_T1', razorpay_payment_id: 'pay_1', razorpay_signature: 'ab'.repeat(32) }))).status).toBe(400);
    const sig = createHmac('sha256', KEY_SECRET).update('order_T1|pay_1').digest('hex');
    H.cookieUser = shyam;
    expect((await verify(post({ razorpay_order_id: 'order_T1', razorpay_payment_id: 'pay_1', razorpay_signature: sig }))).status).toBe(403);
    H.cookieUser = ram;
    const ok = await verify(post({ razorpay_order_id: 'order_T1', razorpay_payment_id: 'pay_1', razorpay_signature: sig }));
    expect(ok.status).toBe(200);
    const s = (await db.query<any>(`select current_period_end from formsaathi.subscriptions where user_id = $1`, [ram])).rows[0];
    expect(Date.parse(s.current_period_end)).toBeGreaterThan(Date.now() + 30 * 86400000);
  });
  test('webhook: signature checked, payment applied once, duplicates ignored', async () => {
    H.cookieUser = ram;
    const { POST: checkout } = await import('@/app/formsaathi/api/billing/checkout/route');
    const { POST: hook } = await import('@/app/formsaathi/api/razorpay/webhook/route');
    await checkout(post({ plan_id: monthlyId }));
    const body = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_9', order_id: 'order_T1', amount: 29900, status: 'captured' } } } });
    const sig = createHmac('sha256', WH_SECRET).update(body).digest('hex');
    expect((await hook(post(body, { 'x-razorpay-signature': 'deadbeef' }))).status).toBe(400);
    const r1 = await hook(post(body, { 'x-razorpay-signature': sig, 'x-razorpay-event-id': 'evt_1' }));
    expect(await r1.json()).toMatchObject({ ok: true, note: 'applied' });
    const r2 = await hook(post(body, { 'x-razorpay-signature': sig, 'x-razorpay-event-id': 'evt_1' }));
    expect(await r2.json()).toMatchObject({ duplicate: true });
    const p = (await db.query<any>(`select status, razorpay_payment_id from formsaathi.payments where razorpay_order_id = 'order_T1'`)).rows[0];
    expect(p).toEqual({ status: 'paid', razorpay_payment_id: 'pay_9' });
  });
  test('webhook: wrong amount does not activate', async () => {
    H.cookieUser = ram;
    const { POST: checkout } = await import('@/app/formsaathi/api/billing/checkout/route');
    const { POST: hook } = await import('@/app/formsaathi/api/razorpay/webhook/route');
    await checkout(post({ plan_id: monthlyId }));
    const body = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_9', order_id: 'order_T1', amount: 100 } } } });
    const r = await hook(post(body, { 'x-razorpay-signature': createHmac('sha256', WH_SECRET).update(body).digest('hex') }));
    expect((await r.json()).note).toBe('amount mismatch');
    const s = (await db.query<any>(`select current_period_end from formsaathi.subscriptions where user_id = $1`, [ram])).rows[0];
    expect(s.current_period_end).toBeNull();
  });
  test('webhook: payment.failed marks the order failed', async () => {
    H.cookieUser = ram;
    const { POST: checkout } = await import('@/app/formsaathi/api/billing/checkout/route');
    const { POST: hook } = await import('@/app/formsaathi/api/razorpay/webhook/route');
    await checkout(post({ plan_id: monthlyId }));
    const body = JSON.stringify({ event: 'payment.failed', payload: { payment: { entity: { id: 'pay_f', order_id: 'order_T1', amount: 29900, error_description: 'Bank declined' } } } });
    await hook(post(body, { 'x-razorpay-signature': createHmac('sha256', WH_SECRET).update(body).digest('hex') }));
    const p = (await db.query<any>(`select status, note from formsaathi.payments where razorpay_order_id = 'order_T1'`)).rows[0];
    expect(p).toEqual({ status: 'failed', note: 'Bank declined' });
  });
  test('100% coupon activates without Razorpay', async () => {
    await db.query(`insert into formsaathi.coupons (code, discount_type, discount_value) values ('FREE', 'percent', 100)`);
    H.cookieUser = ram;
    const { POST } = await import('@/app/formsaathi/api/billing/checkout/route');
    expect(await (await POST(post({ plan_id: monthlyId, coupon_code: 'FREE' }))).json()).toEqual({ free: true });
    expect(orders).toHaveLength(0);
    const s = (await db.query<any>(`select current_period_end from formsaathi.subscriptions where user_id = $1`, [ram])).rows[0];
    expect(s.current_period_end).not.toBeNull();
  });
  test('suspended customer cannot pay', async () => {
    await db.query(`update formsaathi.profiles set is_suspended = true where id = $1`, [ram]);
    H.cookieUser = ram;
    const { POST } = await import('@/app/formsaathi/api/billing/checkout/route');
    expect((await POST(post({ plan_id: monthlyId }))).status).toBe(403);
  });
  test('live keys are ignored unless FS_ALLOW_LIVE_PAYMENTS=true', async () => {
    await db.query(`update formsaathi.payment_settings set razorpay_key_id = 'rzp_live_ABCDEF123'`);
    H.cookieUser = ram;
    const { POST } = await import('@/app/formsaathi/api/billing/checkout/route');
    expect((await POST(post({ plan_id: monthlyId }))).status).toBe(503);
    expect(orders).toHaveLength(0);
  });
});

// Razorpay ke asli payload jaisa data (Orders API + Checkout handler + webhook), shuru se aakhir tak.
describe('full Razorpay journey (test mode payload shapes)', () => {
  const rzpWebhook = (event: string, entity: Record<string, unknown>) => JSON.stringify({
    entity: 'event', account_id: 'acc_TEST', event, contains: ['payment'],
    payload: { payment: { entity: { entity: 'payment', currency: 'INR', method: 'upi', captured: true, ...entity } } },
    created_at: Math.floor(Date.now() / 1000),
  });
  const signed = (body: string, id: string) => post(body, { 'x-razorpay-signature': createHmac('sha256', WH_SECRET).update(body).digest('hex'), 'x-razorpay-event-id': id });
  const periodEnd = async (u: string) => (await db.query<any>(`select current_period_end, trial_ends_at, plan_id from formsaathi.subscriptions where user_id = $1`, [u])).rows[0];
  const licenceOf = async (u: string) => {
    const { GET } = await import('@/app/formsaathi/api/ext/licence/route');
    auth.tokens.set('tok_' + u, u);
    return verifyLicence((await (await GET(new Request('http://l/x', { headers: { authorization: 'Bearer tok_' + u } }))).json()).licence, PUB)!;
  };

  test('trial -> quote with coupon -> checkout -> verify -> licence active; late webhooks change nothing', async () => {
    await db.query(`insert into formsaathi.coupons (code, discount_type, discount_value) values ('DIWALI', 'flat', 5000)`);
    expect((await licenceOf(ram)).status).toBe('trialing');
    H.cookieUser = ram;
    const { POST: quote } = await import('@/app/formsaathi/api/billing/quote/route');
    const q = await (await quote(post({ plan_id: monthlyId, coupon_code: 'diwali' }))).json();
    expect(q).toMatchObject({ ok: true, base_paise: 29900, discount_paise: 5000, amount_paise: 24900 });

    const { POST: checkout } = await import('@/app/formsaathi/api/billing/checkout/route');
    const co = await (await checkout(post({ plan_id: monthlyId, coupon_code: 'DIWALI' }))).json();
    expect(co).toMatchObject({ order_id: 'order_T1', amount: q.amount_paise, currency: 'INR', key_id: KEY_ID });
    expect(orders[0].body).toMatchObject({ amount: 24900, currency: 'INR' });

    // Razorpay Checkout ka handler browser ko yeh teen cheezein deta hai
    const handler = { razorpay_payment_id: 'pay_TEST01', razorpay_order_id: co.order_id, razorpay_signature: createHmac('sha256', KEY_SECRET).update(`${co.order_id}|pay_TEST01`).digest('hex') };
    const { POST: verify } = await import('@/app/formsaathi/api/billing/verify/route');
    const v = await verify(post(handler));
    expect(v.status).toBe(200);
    const after = await periodEnd(ram);
    expect(after.plan_id).toBe(monthlyId);
    // Trial ke bache din nahi katte: paid mahina trial khatam hone ke baad shuru hota hai
    expect(Date.parse(after.current_period_end)).toBeGreaterThanOrEqual(Date.parse(after.trial_ends_at) + 27 * 86400000);

    const lic = await licenceOf(ram);
    expect(lic).toMatchObject({ status: 'active', plan_code: 'monthly' });
    expect(lic.features.fill).toBe(true);

    // Razorpay baad mein dono webhook bhejta hai; plan dobara nahi badhna chahiye
    const { POST: hook } = await import('@/app/formsaathi/api/razorpay/webhook/route');
    const w1 = await hook(signed(rzpWebhook('payment.captured', { id: 'pay_TEST01', order_id: co.order_id, amount: 24900, status: 'captured' }), 'evt_A'));
    expect(w1.status).toBe(200);
    const w2 = await hook(signed(rzpWebhook('order.paid', { id: 'pay_TEST01', order_id: co.order_id, amount: 24900, status: 'captured' }), 'evt_B'));
    expect(w2.status).toBe(200);
    expect((await periodEnd(ram)).current_period_end).toEqual(after.current_period_end);
    const pays = (await db.query<any>(`select status, amount_paise, razorpay_payment_id from formsaathi.payments where user_id = $1`, [ram])).rows;
    expect(pays).toEqual([{ status: 'paid', amount_paise: 24900, razorpay_payment_id: 'pay_TEST01' }]);
    expect((await db.query<any>(`select count(*)::int n from formsaathi.coupon_redemptions where user_id = $1`, [ram])).rows[0].n).toBe(1);

    // Same coupon dobara nahi chalega
    expect((await (await quote(post({ plan_id: monthlyId, coupon_code: 'DIWALI' }))).json()).ok).toBe(false);

    // Admin ke aankde
    const { loadAll } = await import('@/lib/formsaathi/admin-data');
    const { revenueStats } = await import('@/lib/formsaathi/stats');
    const d = await loadAll();
    const st = revenueStats(d.payments, d.subs, d.profiles, d.plans);
    expect(st).toMatchObject({ total_paise: 24900, this_month_paise: 24900, discount_paise: 5000, customers: 2, active: 1, trialing: 1, mrr_paise: 29900 });
  });

  test('webhook arrives before the browser verify: plan extended once, verify still says ok', async () => {
    H.cookieUser = ram;
    const { POST: checkout } = await import('@/app/formsaathi/api/billing/checkout/route');
    const { POST: verify } = await import('@/app/formsaathi/api/billing/verify/route');
    const { POST: hook } = await import('@/app/formsaathi/api/razorpay/webhook/route');
    const co = await (await checkout(post({ plan_id: monthlyId }))).json();
    expect((await hook(signed(rzpWebhook('payment.captured', { id: 'pay_W1', order_id: co.order_id, amount: 29900, status: 'captured' }), 'evt_W'))).status).toBe(200);
    const first = (await periodEnd(ram)).current_period_end;
    expect(first).not.toBeNull();
    const sig = createHmac('sha256', KEY_SECRET).update(`${co.order_id}|pay_W1`).digest('hex');
    const v = await verify(post({ razorpay_order_id: co.order_id, razorpay_payment_id: 'pay_W1', razorpay_signature: sig }));
    expect(v.status).toBe(200);
    expect((await periodEnd(ram)).current_period_end).toEqual(first);
    expect((await licenceOf(ram)).status).toBe('active');
  });

  test('two payments in a row stack: the second month starts where the first ends', async () => {
    H.cookieUser = ram;
    const { POST: checkout } = await import('@/app/formsaathi/api/billing/checkout/route');
    const { POST: verify } = await import('@/app/formsaathi/api/billing/verify/route');
    const pay = async (pid: string) => {
      const co = await (await checkout(post({ plan_id: monthlyId }))).json();
      const sig = createHmac('sha256', KEY_SECRET).update(`${co.order_id}|${pid}`).digest('hex');
      expect((await verify(post({ razorpay_order_id: co.order_id, razorpay_payment_id: pid, razorpay_signature: sig }))).status).toBe(200);
      return Date.parse((await periodEnd(ram)).current_period_end);
    };
    const e1 = await pay('pay_A'); const e2 = await pay('pay_B');
    expect(e2 - e1).toBeGreaterThanOrEqual(28 * 86400000);
    expect(e2 - e1).toBeLessThanOrEqual(31 * 86400000);
  });

  test('a signature made for another order cannot activate this one', async () => {
    H.cookieUser = ram;
    const { POST: checkout } = await import('@/app/formsaathi/api/billing/checkout/route');
    const { POST: verify } = await import('@/app/formsaathi/api/billing/verify/route');
    await checkout(post({ plan_id: monthlyId }));
    const co2 = await (await checkout(post({ plan_id: monthlyId }))).json();
    const sigFor1 = createHmac('sha256', KEY_SECRET).update('order_T1|pay_X').digest('hex');
    expect((await verify(post({ razorpay_order_id: co2.order_id, razorpay_payment_id: 'pay_X', razorpay_signature: sigFor1 }))).status).toBe(400);
    expect((await periodEnd(ram)).current_period_end).toBeNull();
  });

  test('webhook for an order this server never made is ignored', async () => {
    const { POST: hook } = await import('@/app/formsaathi/api/razorpay/webhook/route');
    const r = await hook(signed(rzpWebhook('payment.captured', { id: 'pay_Z', order_id: 'order_SOMEONEELSE', amount: 100 }), 'evt_Z'));
    expect(r.status).toBe(200);
    expect((await r.json()).note).toBe('unknown order');
  });
});
