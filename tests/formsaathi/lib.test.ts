import { describe, expect, test } from 'vitest';
import { createHmac, generateKeyPairSync, randomBytes, webcrypto } from 'node:crypto';
import { quote, rupees, monthlyValue } from '@/lib/formsaathi/pricing';
import { computeEntitlement } from '@/lib/formsaathi/entitlement';
import { decryptSecret, encryptSecret } from '@/lib/formsaathi/crypto';
import { keyMode, verifyPaymentSignature, verifyWebhookSignature } from '@/lib/formsaathi/razorpay';
import { buildPayload, signLicence, verifyLicence } from '@/lib/formsaathi/licence';
import { revenueStats } from '@/lib/formsaathi/stats';
import type { Coupon, Plan } from '@/lib/formsaathi/types';

const now = new Date('2026-12-11T10:00:00Z');
const plan: Plan = { id: 'p1', code: 'monthly', name: 'Monthly', description: null, price_paise: 29900, period_months: 1, features: { fill: true, capture: true, ai: false, daily_fill_limit: null }, is_active: true, is_popular: false, sort_order: 1 };
const coupon = (o: Partial<Coupon> = {}): Coupon => ({ id: 'c1', code: 'DIWALI', description: null, discount_type: 'percent', discount_value: 50, plan_ids: null, valid_from: null, valid_until: null, max_redemptions: null, redeemed_count: 0, banner_text: null, is_active: true, ...o });

describe('pricing', () => {
  test('no coupon = full price', () => expect(quote(plan, null, now).amount_paise).toBe(29900));
  test('percent', () => { const q = quote(plan, coupon(), now); expect(q).toMatchObject({ ok: true, discount_paise: 14950, amount_paise: 14950 }); });
  test('flat', () => expect(quote(plan, coupon({ discount_type: 'flat', discount_value: 5000 }), now).amount_paise).toBe(24900));
  test('flat bigger than price -> free', () => expect(quote(plan, coupon({ discount_type: 'flat', discount_value: 99999 }), now).amount_paise).toBe(0));
  test('100% -> free', () => expect(quote(plan, coupon({ discount_value: 100 }), now).amount_paise).toBe(0));
  test('below ₹1 becomes ₹1 (Razorpay minimum)', () => {
    const q = quote(plan, coupon({ discount_type: 'flat', discount_value: 29850 }), now);
    expect(q.amount_paise).toBe(100); expect(q.discount_paise).toBe(29800);
  });
  test('expired', () => expect(quote(plan, coupon({ valid_until: '2026-12-01T00:00:00Z' }), now).ok).toBe(false));
  test('not started', () => expect(quote(plan, coupon({ valid_from: '2026-12-20T00:00:00Z' }), now).ok).toBe(false));
  test('used up', () => expect(quote(plan, coupon({ max_redemptions: 5, redeemed_count: 5 }), now).ok).toBe(false));
  test('other plan only', () => expect(quote(plan, coupon({ plan_ids: ['p2'] }), now).message).toMatch(/is plan par nahi/));
  test('once per user', () => expect(quote(plan, coupon(), now, true).ok).toBe(false));
  test('inactive', () => expect(quote(plan, coupon({ is_active: false }), now).ok).toBe(false));
  test('rupees format', () => { expect(rupees(29900)).toBe('₹299'); expect(rupees(14950)).toBe('₹149.50'); expect(rupees(249900)).toBe('₹2,499'); });
  test('monthly value', () => expect(monthlyValue(249900, 12)).toBe(20825));
});

describe('entitlement', () => {
  const base = { trial_ends_at: null, current_period_end: null, is_suspended: false, plan_features: null };
  test('trial', () => { const e = computeEntitlement({ ...base, trial_ends_at: '2026-12-15T10:00:00Z' }, now); expect(e.status).toBe('trialing'); expect(e.days_left).toBe(4); expect(e.features.fill).toBe(true); });
  test('expired trial locks everything', () => { const e = computeEntitlement({ ...base, trial_ends_at: '2026-12-10T10:00:00Z' }, now); expect(e.status).toBe('expired'); expect(e.features.fill).toBe(false); expect(e.features.capture).toBe(false); });
  test('active uses plan features', () => {
    const e = computeEntitlement({ ...base, current_period_end: '2027-01-11T10:00:00Z', plan_features: { fill: true, capture: false, ai: false, daily_fill_limit: 20 } }, now);
    expect(e.status).toBe('active'); expect(e.features).toEqual({ fill: true, capture: false, ai: false, daily_fill_limit: 20 });
  });
  test('active wins over trial', () => expect(computeEntitlement({ ...base, trial_ends_at: '2026-12-15T00:00:00Z', current_period_end: '2027-01-15T00:00:00Z' }, now).status).toBe('active'));
  test('suspended wins over everything', () => expect(computeEntitlement({ ...base, is_suspended: true, current_period_end: '2027-01-15T00:00:00Z' }, now).features.fill).toBe(false));
});

describe('secret encryption', () => {
  const key = randomBytes(32).toString('base64');
  test('round trip, random iv', () => {
    const a = encryptSecret('rzp_secret_123', key), b = encryptSecret('rzp_secret_123', key);
    expect(a).not.toBe(b); expect(a).not.toContain('rzp_secret'); expect(decryptSecret(a, key)).toBe('rzp_secret_123');
  });
  test('wrong key fails', () => expect(() => decryptSecret(encryptSecret('x', key), randomBytes(32).toString('base64'))).toThrow());
  test('tamper fails', () => { const parts = encryptSecret('hello', key).split(':'); parts[3] = Buffer.from('jello').toString('base64'); expect(() => decryptSecret(parts.join(':'), key)).toThrow(); });
  test('missing key', () => expect(() => encryptSecret('x', '')).toThrow(/FS_SETTINGS_ENCRYPTION_KEY/));
});

describe('razorpay signatures', () => {
  const secret = 'test_secret_abc';
  test('payment signature', () => {
    const sig = createHmac('sha256', secret).update('order_ABC|pay_XYZ').digest('hex');
    expect(verifyPaymentSignature('order_ABC', 'pay_XYZ', sig, secret)).toBe(true);
    expect(verifyPaymentSignature('order_ABC', 'pay_OTHER', sig, secret)).toBe(false);
    expect(verifyPaymentSignature('order_ABC', 'pay_XYZ', sig, 'wrong')).toBe(false);
    expect(verifyPaymentSignature('order_ABC', 'pay_XYZ', 'not-hex', secret)).toBe(false);
  });
  test('webhook signature uses raw body', () => {
    const body = '{"event":"payment.captured","x":1}';
    const sig = createHmac('sha256', 'wh').update(body).digest('hex');
    expect(verifyWebhookSignature(body, sig, 'wh')).toBe(true);
    expect(verifyWebhookSignature(body + ' ', sig, 'wh')).toBe(false);
    expect(verifyWebhookSignature(body, null, 'wh')).toBe(false);
  });
  test('key mode', () => { expect(keyMode('rzp_test_abc')).toBe('test'); expect(keyMode('rzp_live_abc')).toBe('live'); expect(keyMode('')).toBe('unknown'); });
});

describe('licence', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const ent = computeEntitlement({ trial_ends_at: '2026-12-15T10:00:00Z', current_period_end: null, is_suspended: false, plan_features: null }, now);
  const payload = buildPayload({ userId: 'u1', email: 'a@b.in', ent, planCode: null, planName: null, trialEndsAt: '2026-12-15T10:00:00Z', graceHours: 72, now });
  test('valid_until = min(access end, now + grace)', () => {
    expect(payload.valid_until).toBe('2026-12-14T10:00:00.000Z');
    const short = buildPayload({ userId: 'u1', email: 'a', ent, planCode: null, planName: null, trialEndsAt: null, graceHours: 500, now });
    expect(short.valid_until).toBe('2026-12-15T10:00:00.000Z');
  });
  test('sign + verify, tamper rejected', () => {
    const l = signLicence(payload, privateKey);
    expect(verifyLicence(l, publicKey)?.status).toBe('trialing');
    const forged = Buffer.from(JSON.stringify({ ...payload, status: 'active', valid_until: '2099-01-01T00:00:00Z' })).toString('base64url');
    expect(verifyLicence({ payload: forged, sig: l.sig }, publicKey)).toBeNull();
  });
  test('extension-style WebCrypto verification works with server signature', async () => {
    const l = signLicence(payload, privateKey);
    const jwk = publicKey.export({ format: 'jwk' });
    const key = await webcrypto.subtle.importKey('jwk', { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await webcrypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, Buffer.from(l.sig, 'base64url'), new TextEncoder().encode(l.payload));
    expect(ok).toBe(true);
  });
});

describe('revenue stats', () => {
  test('totals, MRR and conversion', () => {
    const plans = [plan, { ...plan, id: 'p12', price_paise: 240000, period_months: 12 }];
    const profiles = ['a', 'b', 'c', 'd', 'admin'].map(id => ({ id, role: id === 'admin' ? 'admin' as const : 'customer' as const, is_suspended: id === 'd' }));
    const subs = [
      { user_id: 'a', plan_id: 'p1', trial_ends_at: '2026-11-01T00:00:00Z', current_period_end: '2027-01-05T00:00:00Z' },
      { user_id: 'b', plan_id: 'p12', trial_ends_at: '2026-11-01T00:00:00Z', current_period_end: '2027-11-01T00:00:00Z' },
      { user_id: 'c', plan_id: null, trial_ends_at: '2026-12-14T00:00:00Z', current_period_end: null },
      { user_id: 'd', plan_id: null, trial_ends_at: '2026-11-01T00:00:00Z', current_period_end: null },
    ];
    const payments = [
      { user_id: 'a', status: 'paid' as const, amount_paise: 29900, discount_paise: 0, paid_at: '2026-12-05T00:00:00Z', kind: 'razorpay' as const },
      { user_id: 'b', status: 'paid' as const, amount_paise: 240000, discount_paise: 9900, paid_at: '2026-11-01T00:00:00Z', kind: 'razorpay' as const },
      { user_id: 'c', status: 'failed' as const, amount_paise: 29900, discount_paise: 0, paid_at: null, kind: 'razorpay' as const },
    ];
    const s = revenueStats(payments, subs, profiles, plans, now);
    expect(s.total_paise).toBe(269900); expect(s.this_month_paise).toBe(29900); expect(s.last_month_paise).toBe(240000);
    expect(s.mrr_paise).toBe(29900 + 20000);
    expect([s.customers, s.active, s.trialing, s.suspended]).toEqual([4, 2, 1, 1]);
    expect(s.trial_conversion_pct).toBe(66.7); // a, b paid; d trial over, not paid
    expect(s.months.at(-1)?.paise).toBe(29900);
  });
});
