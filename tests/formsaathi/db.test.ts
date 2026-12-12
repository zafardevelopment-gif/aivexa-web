// Asli migration SQL ko PGlite (Postgres) par chala kar: account + trial, RLS, payment function, AIVEXA ke saath chalna
import { beforeEach, describe, expect, test } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { PGlite as PG } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { asService, asUser, authUser, freshDb, signUp, STUB } from './pgstub';

let db: PGlite;
beforeEach(async () => { db = await freshDb(); });

async function makeAdmin(email = 'admin@fs.in') {
  const id = await signUp(db, email);
  await db.query(`update formsaathi.profiles set role = 'admin' where id = $1`, [id]);
  return id;
}
async function order(userId: string, orderId: string, amount = 29900, months = 1, couponId: string | null = null) {
  const [plan] = await asService(db, `select id from formsaathi.plans where code = 'monthly'`);
  await asService(db, `insert into formsaathi.payments (user_id, plan_id, coupon_id, razorpay_order_id, base_paise, discount_paise, amount_paise, period_months)
    values ($1, $2, $3, $4, $5, 0, $5, $6)`, [userId, plan.id, couponId, orderId, amount, months]);
}

describe('signup + trial', () => {
  test('profile and 7 day trial are created from signup metadata', async () => {
    const id = await signUp(db, 'ram@cafe.in', { full_name: 'Ram', shop_name: 'Ram Cyber', phone: '9876543210', city: 'Darbhanga' });
    const [p] = await asUser(db, id, 'select * from formsaathi.profiles');
    expect(p).toMatchObject({ email: 'ram@cafe.in', shop_name: 'Ram Cyber', role: 'customer', is_suspended: false });
    const [s] = await asUser(db, id, `select extract(epoch from (trial_ends_at - now())) / 86400 as days from formsaathi.subscriptions`);
    expect(Math.round(Number(s.days))).toBe(7);
  });
  test('trial length follows admin setting', async () => {
    await db.query('update formsaathi.app_settings set trial_days = 14');
    const id = await signUp(db, 'x@y.in');
    const [s] = await asUser(db, id, `select round(extract(epoch from (trial_ends_at - now())) / 86400) as days from formsaathi.subscriptions`);
    expect(Number(s.days)).toBe(14);
  });
  test('signup can be closed (only for new FormSaathi accounts, not for the auth user)', async () => {
    await db.query('update formsaathi.app_settings set allow_signup = false');
    await expect(signUp(db, 'no@y.in')).rejects.toThrow(/signup_closed/);
    expect((await db.query(`select 1 from auth.users where email = 'no@y.in'`)).rows).toHaveLength(1);
  });
});

describe('existing project (AIVEXA) ke saath', () => {
  test('plain auth users get no FormSaathi account until they log in to FormSaathi', async () => {
    const other = await authUser(db, 'aivexa-user@x.in', { full_name: 'Other App User' });
    expect((await db.query(`select 1 from formsaathi.profiles where id = $1`, [other])).rows).toHaveLength(0);
    await asUser(db, other, 'select formsaathi.ensure_account()');
    const [p] = await asUser(db, other, 'select full_name from formsaathi.profiles');
    expect(p.full_name).toBe('Other App User');
  });
  test('ensure_account is idempotent: no second trial', async () => {
    const id = await signUp(db, 'a@x.in');
    await db.query(`update formsaathi.subscriptions set trial_ends_at = now() - interval '1 day' where user_id = $1`, [id]);
    await asUser(db, id, 'select formsaathi.ensure_account()');
    const [s] = await asUser(db, id, 'select trial_ends_at < now() as over from formsaathi.subscriptions');
    expect(s.over).toBe(true);
  });
  test('only the server can create an account for someone else', async () => {
    const a = await signUp(db, 'a@x.in');
    const other = await authUser(db, 'b@x.in');
    await expect(asUser(db, a, 'select formsaathi.ensure_account_for($1)', [other])).rejects.toThrow(/permission denied/);
    await expect(asUser(db, null, 'select formsaathi.ensure_account()')).rejects.toThrow(/permission denied/);
    await asService(db, 'select formsaathi.ensure_account_for($1)', [other]);
    expect((await db.query(`select 1 from formsaathi.profiles where id = $1`, [other])).rows).toHaveLength(1);
  });
  test('migration runs next to existing public tables with the same names and leaves them alone', async () => {
    const pg = new PG();
    await pg.exec(STUB);
    await pg.exec(`create table public.profiles (id uuid primary key, role text, note text);
      create table public.plans (id serial primary key, name text);
      create table public.payments (id serial primary key, amount int);
      insert into public.plans (name) values ('AIVEXA Pro');
      create function public.is_admin() returns boolean language sql as 'select true';`);
    const dir = join(__dirname, '..', '..', 'supabase', 'formsaathi');
    for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) await pg.exec(readFileSync(join(dir, f), 'utf8'));
    expect((await pg.query(`select name from public.plans`)).rows).toEqual([{ name: 'AIVEXA Pro' }]);
    expect((await pg.query(`select count(*)::int as n from formsaathi.plans`)).rows[0]).toEqual({ n: 3 });
    expect((await pg.query(`select public.is_admin() as a`)).rows[0]).toEqual({ a: true });
    const cols = (await pg.query<{ column_name: string }>(`select column_name from information_schema.columns where table_schema = 'public' and table_name = 'profiles' order by 1`)).rows.map(r => r.column_name);
    expect(cols).toEqual(['id', 'note', 'role']);
    const trig = await pg.query(`select 1 from information_schema.triggers where event_object_schema = 'auth'`);
    expect(trig.rows).toHaveLength(0);
  });
  test('running the migration twice stops at once instead of changing anything', async () => {
    const dir = join(__dirname, '..', '..', 'supabase', 'formsaathi');
    const f = readdirSync(dir).filter(f => f.endsWith('.sql')).sort()[0];
    await expect(db.exec(readFileSync(join(dir, f), 'utf8'))).rejects.toThrow(/already exists/);
  });
  test('a table added later by the same owner gets the same grants (RLS still decides rows)', async () => {
    await db.exec(`set role fs_owner; create table formsaathi.later_table (id int primary key); reset role;`);
    const r = await db.query<any>(`select has_table_privilege('authenticated', 'formsaathi.later_table', 'insert') a,
      has_table_privilege('anon', 'formsaathi.later_table', 'insert') b, has_table_privilege('service_role', 'formsaathi.later_table', 'delete') c`);
    expect(r.rows[0]).toEqual({ a: true, b: false, c: true });
  });
});

describe('row level security', () => {
  test('customers only see their own rows', async () => {
    const a = await signUp(db, 'a@x.in'); const b = await signUp(db, 'b@x.in');
    expect(await asUser(db, a, 'select * from formsaathi.profiles')).toHaveLength(1);
    expect(await asUser(db, a, 'select * from formsaathi.subscriptions')).toHaveLength(1);
    await order(b, 'order_b');
    expect(await asUser(db, a, 'select * from formsaathi.payments')).toHaveLength(0);
    expect(await asUser(db, b, 'select * from formsaathi.payments')).toHaveLength(1);
  });
  test('admin sees everyone', async () => {
    await signUp(db, 'a@x.in'); await signUp(db, 'b@x.in');
    const admin = await makeAdmin();
    expect(await asUser(db, admin, 'select * from formsaathi.profiles')).toHaveLength(3);
    expect(await asUser(db, admin, 'select * from formsaathi.subscriptions')).toHaveLength(3);
  });
  test('nobody but the server can read payment keys', async () => {
    const admin = await makeAdmin();
    await expect(asUser(db, admin, 'select * from formsaathi.payment_settings')).rejects.toThrow(/permission denied/);
    await expect(asUser(db, null, 'select * from formsaathi.payment_settings')).rejects.toThrow(/permission denied/);
    expect(await asService(db, 'select * from formsaathi.payment_settings')).toHaveLength(1);
  });
  test('customer cannot make themselves admin or unsuspend', async () => {
    const a = await signUp(db, 'a@x.in');
    await expect(asUser(db, a, `update formsaathi.profiles set role = 'admin' where id = auth.uid()`)).rejects.toThrow(/permission denied/);
    await expect(asUser(db, a, `update formsaathi.profiles set is_suspended = false where id = auth.uid()`)).rejects.toThrow(/permission denied/);
    await asUser(db, a, `update formsaathi.profiles set shop_name = 'Naya Naam' where id = auth.uid()`);
    expect((await asUser(db, a, 'select shop_name from formsaathi.profiles'))[0].shop_name).toBe('Naya Naam');
  });
  test('customer cannot give themselves a plan', async () => {
    const a = await signUp(db, 'a@x.in');
    const r = await asUser(db, a, `update formsaathi.subscriptions set current_period_end = now() + interval '1 year' returning *`);
    expect(r).toHaveLength(0); // RLS: koi row update nahi hui
    await expect(asUser(db, a, `insert into formsaathi.payments (user_id, base_paise, amount_paise, period_months, status) values (auth.uid(), 0, 0, 12, 'paid')`)).rejects.toThrow(/row-level security/);
    await expect(asUser(db, a, `select formsaathi.fs_activate_payment(gen_random_uuid(), null)`)).rejects.toThrow(/permission denied/);
    await expect(asUser(db, a, `select formsaathi.fs_apply_payment('x', 'y', 1)`)).rejects.toThrow(/permission denied/);
  });
  test('plans: public sees active only; only admin writes', async () => {
    await db.query(`update formsaathi.plans set is_active = false where code = 'yearly'`);
    expect(await asUser(db, null, 'select * from formsaathi.plans')).toHaveLength(2);
    const a = await signUp(db, 'a@x.in');
    await expect(asUser(db, a, `insert into formsaathi.plans (code, name, price_paise, period_months) values ('hack', 'Hack', 0, 12)`)).rejects.toThrow(/row-level security/);
    const admin = await makeAdmin();
    await asUser(db, admin, `insert into formsaathi.plans (code, name, price_paise, period_months) values ('weekly', 'Test', 9900, 1)`);
    expect(await asUser(db, admin, 'select * from formsaathi.plans')).toHaveLength(4);
  });
  test('coupon codes are hidden; only banner promos are public', async () => {
    await asService(db, `insert into formsaathi.coupons (code, discount_type, discount_value) values ('SECRET10', 'percent', 10)`);
    await asService(db, `insert into formsaathi.coupons (code, discount_type, discount_value, banner_text) values ('DIWALI50', 'percent', 50, 'Diwali offer')`);
    await asService(db, `insert into formsaathi.coupons (code, discount_type, discount_value, banner_text, valid_until) values ('OLD', 'percent', 50, 'Purana', now() - interval '1 day')`);
    const a = await signUp(db, 'a@x.in');
    expect(await asUser(db, a, 'select * from formsaathi.coupons')).toHaveLength(0);
    const promos = await asUser(db, null, 'select * from formsaathi.fs_public_promotions()');
    expect(promos.map(p => p.code)).toEqual(['DIWALI50']);
  });
});

describe('payments', () => {
  test('payment during trial starts after the trial and is idempotent', async () => {
    const a = await signUp(db, 'a@x.in');
    await order(a, 'order_1');
    const [p1] = await asService(db, `select * from formsaathi.fs_apply_payment('order_1', 'pay_1', 29900)`);
    expect(p1.status).toBe('paid');
    const [s] = await asService(db, 'select trial_ends_at, current_period_end, plan_id from formsaathi.subscriptions where user_id = $1', [a]);
    expect(new Date(p1.period_start).getTime()).toBe(new Date(s.trial_ends_at).getTime());
    expect(new Date(s.current_period_end).getTime()).toBe(new Date(p1.period_end).getTime());
    expect(s.plan_id).toBeTruthy();
    // webhook + browser dono aayein: dobara period nahi badhna chahiye
    await asService(db, `select * from formsaathi.fs_apply_payment('order_1', 'pay_1', 29900)`);
    const [s2] = await asService(db, 'select current_period_end from formsaathi.subscriptions where user_id = $1', [a]);
    expect(new Date(s2.current_period_end).getTime()).toBe(new Date(s.current_period_end).getTime());
  });
  test('second payment stacks after the first period', async () => {
    const a = await signUp(db, 'a@x.in');
    await order(a, 'o1'); await order(a, 'o2', 29900, 3);
    const [p1] = await asService(db, `select * from formsaathi.fs_apply_payment('o1', 'pay_1', null)`);
    const [p2] = await asService(db, `select * from formsaathi.fs_apply_payment('o2', 'pay_2', null)`);
    expect(new Date(p2.period_start).getTime()).toBe(new Date(p1.period_end).getTime());
    const months = (Date.parse(p2.period_end) - Date.parse(p2.period_start)) / 86400000;
    expect(months).toBeGreaterThan(88); expect(months).toBeLessThan(93);
  });
  test('expired customer: period starts now', async () => {
    const a = await signUp(db, 'a@x.in');
    await db.query(`update formsaathi.subscriptions set trial_ends_at = now() - interval '3 days' where user_id = $1`, [a]);
    await order(a, 'o1');
    const [p] = await asService(db, `select * from formsaathi.fs_apply_payment('o1', 'pay_1', 29900)`);
    expect(Math.abs(Date.parse(p.period_start) - Date.now())).toBeLessThan(60_000);
  });
  test('amount mismatch and unknown order are rejected', async () => {
    const a = await signUp(db, 'a@x.in');
    await order(a, 'o1');
    await expect(asService(db, `select * from formsaathi.fs_apply_payment('o1', 'pay_1', 100)`)).rejects.toThrow(/amount_mismatch/);
    await expect(asService(db, `select * from formsaathi.fs_apply_payment('nope', 'pay_1', 100)`)).rejects.toThrow(/payment_not_found/);
    const [s] = await asService(db, 'select current_period_end from formsaathi.subscriptions where user_id = $1', [a]);
    expect(s.current_period_end).toBeNull();
  });
  test('coupon redemption is counted once', async () => {
    const a = await signUp(db, 'a@x.in');
    const [c] = await asService(db, `insert into formsaathi.coupons (code, discount_type, discount_value) values ('TEN', 'percent', 10) returning id`);
    await order(a, 'o1', 26910, 1, c.id);
    await asService(db, `select * from formsaathi.fs_apply_payment('o1', 'pay_1', 26910)`);
    await asService(db, `select * from formsaathi.fs_apply_payment('o1', 'pay_1', 26910)`);
    const [cc] = await asService(db, 'select redeemed_count from formsaathi.coupons where id = $1', [c.id]);
    expect(cc.redeemed_count).toBe(1);
    expect(await asService(db, 'select * from formsaathi.coupon_redemptions')).toHaveLength(1);
  });
});
