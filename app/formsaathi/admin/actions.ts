'use server';
// Admin ke saare kaam. Har action pehle requireAdmin() se role check karta hai, phir service client se likhta hai.
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/formsaathi/auth';
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { encryptSecret } from '@/lib/formsaathi/crypto';
import { checkKeys, keyMode } from '@/lib/formsaathi/razorpay';
import { env } from '@/lib/formsaathi/env';
import { dateInputToIso } from '@/lib/formsaathi/format';
import { getRazorpayCreds } from '@/lib/formsaathi/payment-settings';

const back = (path: string, kind: 'ok' | 'err', msg: string): never => redirect(`${path}${path.includes('?') ? '&' : '?'}${kind}=${encodeURIComponent(msg)}`);
const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const bool = (fd: FormData, k: string) => fd.get(k) === 'on' || fd.get(k) === '1' || fd.get(k) === 'true';
const uuidRe = /^[0-9a-f-]{36}$/i;

function rupeesToPaise(v: string): number | null {
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return null;
  return Math.round(parseFloat(v) * 100);
}

// ---------------- plans ----------------
export async function savePlan(fd: FormData) {
  await requireAdmin();
  const id = str(fd, 'id');
  const path = id ? `/formsaathi/admin/plans/${id}` : '/formsaathi/admin/plans';
  const code = str(fd, 'code').toLowerCase();
  const name = str(fd, 'name');
  const price = rupeesToPaise(str(fd, 'price'));
  const period = parseInt(str(fd, 'period_months'), 10);
  const limitRaw = str(fd, 'daily_fill_limit');
  const limit = limitRaw ? parseInt(limitRaw, 10) : null;
  if (!/^[a-z0-9_-]{2,30}$/.test(code)) back(path, 'err', 'Code: 2-30 small letters, numbers, - or _');
  if (!name) back(path, 'err', 'Name is required');
  if (price === null) back(path, 'err', 'Price must be a number in rupees, e.g. 299');
  if (![1, 3, 6, 12].includes(period)) back(path, 'err', 'Period must be 1, 3, 6 or 12 months');
  if (limit !== null && (!Number.isFinite(limit) || limit < 1)) back(path, 'err', 'Daily limit must be empty (unlimited) or 1+');
  const row = {
    code, name, description: str(fd, 'description') || null, price_paise: price!, period_months: period,
    features: { fill: bool(fd, 'fill'), capture: bool(fd, 'capture'), ai: bool(fd, 'ai'), daily_fill_limit: limit },
    is_active: bool(fd, 'is_active'), is_popular: bool(fd, 'is_popular'),
    sort_order: parseInt(str(fd, 'sort_order') || '0', 10) || 0, updated_at: new Date().toISOString(),
  };
  const db = createServiceClient();
  const { error } = id ? await db.from('plans').update(row).eq('id', id) : await db.from('plans').insert(row);
  if (error) back(path, 'err', /duplicate|unique/i.test(error.message) ? 'A plan with this code already exists' : error.message);
  revalidatePath('/formsaathi', 'layout');
  back('/formsaathi/admin/plans', 'ok', id ? 'Plan updated. New price applies to new payments only.' : 'Plan created');
}

export async function deletePlan(fd: FormData) {
  await requireAdmin();
  const id = str(fd, 'id');
  const db = createServiceClient();
  const [{ count: pays }, { count: subs }] = await Promise.all([
    db.from('payments').select('id', { count: 'exact', head: true }).eq('plan_id', id),
    db.from('subscriptions').select('user_id', { count: 'exact', head: true }).eq('plan_id', id),
  ]);
  if ((pays || 0) + (subs || 0) > 0) {
    await db.from('plans').update({ is_active: false }).eq('id', id);
    back('/formsaathi/admin/plans', 'ok', 'Plan has payments/customers, so it was hidden (inactive) instead of deleted');
  }
  await db.from('plans').delete().eq('id', id);
  revalidatePath('/formsaathi', 'layout');
  back('/formsaathi/admin/plans', 'ok', 'Plan deleted');
}

// ---------------- coupons / promotions ----------------
export async function saveCoupon(fd: FormData) {
  await requireAdmin();
  const id = str(fd, 'id');
  const path = id ? `/formsaathi/admin/coupons/${id}` : '/formsaathi/admin/coupons';
  const code = str(fd, 'code').toUpperCase();
  const type = str(fd, 'discount_type');
  const rawVal = str(fd, 'discount_value');
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) back(path, 'err', 'Code: 3-30 letters/numbers, - or _');
  if (type !== 'percent' && type !== 'flat') back(path, 'err', 'Choose percent or flat');
  let value: number | null;
  if (type === 'percent') { value = /^\d+$/.test(rawVal) ? parseInt(rawVal, 10) : null; if (!value || value > 100) back(path, 'err', 'Percent must be 1-100'); }
  else { value = rupeesToPaise(rawVal); if (!value) back(path, 'err', 'Flat discount must be rupees, e.g. 50'); }
  const maxRaw = str(fd, 'max_redemptions');
  const max = maxRaw ? parseInt(maxRaw, 10) : null;
  if (max !== null && (!Number.isFinite(max) || max < 1)) back(path, 'err', 'Max uses must be empty or 1+');
  const planIds = fd.getAll('plan_ids').map(String).filter(v => uuidRe.test(v));
  const from = dateInputToIso(str(fd, 'valid_from'));
  const until = dateInputToIso(str(fd, 'valid_until'), true);
  if (from && until && from >= until) back(path, 'err', '"Valid until" must be after "valid from"');
  const row = {
    code, description: str(fd, 'description') || null, discount_type: type, discount_value: value!,
    plan_ids: planIds.length ? planIds : null, valid_from: from, valid_until: until, max_redemptions: max,
    banner_text: str(fd, 'banner_text').slice(0, 140) || null, is_active: bool(fd, 'is_active'),
  };
  const db = createServiceClient();
  const { error } = id ? await db.from('coupons').update(row).eq('id', id) : await db.from('coupons').insert(row);
  if (error) back(path, 'err', /duplicate|unique/i.test(error.message) ? 'This code already exists' : error.message);
  revalidatePath('/formsaathi', 'layout');
  back('/formsaathi/admin/coupons', 'ok', id ? 'Promotion updated' : 'Promotion created');
}

export async function deleteCoupon(fd: FormData) {
  await requireAdmin();
  const id = str(fd, 'id');
  const db = createServiceClient();
  const { data } = await db.from('coupons').select('redeemed_count').eq('id', id).single();
  const { count } = await db.from('payments').select('id', { count: 'exact', head: true }).eq('coupon_id', id);
  if ((data?.redeemed_count || 0) > 0 || (count || 0) > 0) {
    await db.from('coupons').update({ is_active: false }).eq('id', id);
    back('/formsaathi/admin/coupons', 'ok', 'Promotion was used, so it was switched off instead of deleted');
  }
  await db.from('coupons').delete().eq('id', id);
  revalidatePath('/formsaathi', 'layout');
  back('/formsaathi/admin/coupons', 'ok', 'Promotion deleted');
}

// ---------------- settings ----------------
export async function saveRazorpay(fd: FormData) {
  const { user } = await requireAdmin();
  const keyId = str(fd, 'key_id');
  const secret = str(fd, 'key_secret');
  const whSecret = str(fd, 'webhook_secret');
  if (!/^rzp_(test|live)_[A-Za-z0-9]{6,}$/.test(keyId)) back('/formsaathi/admin/settings', 'err', 'Key ID should look like rzp_test_XXXXXXXX');
  if (keyMode(keyId) === 'live' && !env.allowLivePayments()) back('/formsaathi/admin/settings', 'err', 'Live keys are blocked. Set FS_ALLOW_LIVE_PAYMENTS=true on the server when you are ready to take real money.');
  const db = createServiceClient();
  const { data: cur } = await db.from('payment_settings').select('razorpay_key_id, razorpay_key_secret_enc').eq('id', 1).single();
  if (!secret && (!cur?.razorpay_key_secret_enc || cur.razorpay_key_id !== keyId)) back('/formsaathi/admin/settings', 'err', 'Enter the Key Secret for this Key ID');
  const upd: Record<string, unknown> = { razorpay_key_id: keyId, updated_at: new Date().toISOString(), updated_by: user.id };
  try {
    if (secret) upd.razorpay_key_secret_enc = encryptSecret(secret);
    if (whSecret) upd.razorpay_webhook_secret_enc = encryptSecret(whSecret);
  } catch (e) { back('/formsaathi/admin/settings', 'err', String((e as Error).message)); }
  const { error } = await db.from('payment_settings').update(upd).eq('id', 1);
  if (error) back('/formsaathi/admin/settings', 'err', error.message);
  back('/formsaathi/admin/settings', 'ok', 'Razorpay keys saved (secret stored encrypted). Use "Test connection" to check them.');
}

export async function clearRazorpay() {
  const { user } = await requireAdmin();
  await createServiceClient().from('payment_settings').update({ razorpay_key_id: null, razorpay_key_secret_enc: null, razorpay_webhook_secret_enc: null, updated_at: new Date().toISOString(), updated_by: user.id }).eq('id', 1);
  back('/formsaathi/admin/settings', 'ok', 'Razorpay keys removed. Online payments are off.');
}

export async function testRazorpay() {
  await requireAdmin();
  const creds = await getRazorpayCreds();
  if (!creds) back('/formsaathi/admin/settings', 'err', 'No usable keys saved yet');
  const r = await checkKeys(creds!.keyId, creds!.keySecret);
  back('/formsaathi/admin/settings', r.ok ? 'ok' : 'err', r.message);
}

export async function saveAppSettings(fd: FormData) {
  await requireAdmin();
  const trial = parseInt(str(fd, 'trial_days'), 10);
  const grace = parseInt(str(fd, 'offline_grace_hours'), 10);
  if (!(trial >= 0 && trial <= 90)) back('/formsaathi/admin/settings', 'err', 'Trial days must be 0-90');
  if (!(grace >= 1 && grace <= 720)) back('/formsaathi/admin/settings', 'err', 'Offline grace must be 1-720 hours');
  const { error } = await createServiceClient().from('app_settings').update({
    business_name: str(fd, 'business_name') || 'FormSaathi', trial_days: trial, offline_grace_hours: grace,
    allow_signup: bool(fd, 'allow_signup'), support_whatsapp: str(fd, 'support_whatsapp') || null, updated_at: new Date().toISOString(),
  }).eq('id', 1);
  if (error) back('/formsaathi/admin/settings', 'err', error.message);
  revalidatePath('/formsaathi', 'layout');
  back('/formsaathi/admin/settings', 'ok', 'Settings saved. New trial length applies to new sign-ups.');
}

// ---------------- customers ----------------
export async function extendTrial(fd: FormData) {
  await requireAdmin();
  const id = str(fd, 'user_id'); const days = parseInt(str(fd, 'days'), 10);
  const path = `/formsaathi/admin/customers/${id}`;
  if (!uuidRe.test(id) || !(days >= 1 && days <= 90)) back(path, 'err', 'Days must be 1-90');
  const db = createServiceClient();
  const { data: s } = await db.from('subscriptions').select('trial_ends_at').eq('user_id', id).single();
  const base = Math.max(Date.now(), s?.trial_ends_at ? Date.parse(s.trial_ends_at) : 0);
  await db.from('subscriptions').update({ trial_ends_at: new Date(base + days * 86_400_000).toISOString(), updated_at: new Date().toISOString() }).eq('user_id', id);
  back(path, 'ok', `Trial extended by ${days} days`);
}

/** Cash/UPI offline mila ya muft dena ho: plan admin se chalu */
export async function grantPlan(fd: FormData) {
  await requireAdmin();
  const id = str(fd, 'user_id'); const planId = str(fd, 'plan_id');
  const path = `/formsaathi/admin/customers/${id}`;
  const amount = rupeesToPaise(str(fd, 'amount') || '0');
  if (!uuidRe.test(id) || !uuidRe.test(planId)) back(path, 'err', 'Choose a plan');
  if (amount === null) back(path, 'err', 'Amount must be rupees (0 for free)');
  const db = createServiceClient();
  const { data: plan } = await db.from('plans').select('id, period_months, price_paise').eq('id', planId).single();
  if (!plan) back(path, 'err', 'Plan not found');
  const { data: pay, error } = await db.from('payments').insert({
    user_id: id, plan_id: plan!.id, kind: 'manual', base_paise: plan!.price_paise,
    discount_paise: Math.max(0, plan!.price_paise - amount!), amount_paise: amount!, period_months: plan!.period_months,
    note: str(fd, 'note').slice(0, 200) || 'Admin ne diya',
  }).select('id').single();
  if (error || !pay) back(path, 'err', error?.message || 'Could not record');
  const { error: e2 } = await db.rpc('fs_activate_payment', { p_payment_id: pay!.id, p_rzp_payment_id: null });
  if (e2) back(path, 'err', e2.message);
  back(path, 'ok', 'Plan granted');
}

export async function endAccess(fd: FormData) {
  await requireAdmin();
  const id = str(fd, 'user_id');
  const now = new Date().toISOString();
  const db = createServiceClient();
  const { data: s } = await db.from('subscriptions').select('trial_ends_at, current_period_end').eq('user_id', id).single();
  await db.from('subscriptions').update({
    current_period_end: s?.current_period_end && s.current_period_end > now ? now : s?.current_period_end ?? null,
    trial_ends_at: s?.trial_ends_at && s.trial_ends_at > now ? now : s?.trial_ends_at ?? null, updated_at: now,
  }).eq('user_id', id);
  back(`/formsaathi/admin/customers/${id}`, 'ok', 'Access ended now (no refund is made automatically)');
}

export async function setSuspended(fd: FormData) {
  await requireAdmin();
  const id = str(fd, 'user_id'); const on = str(fd, 'on') === '1';
  await createServiceClient().from('profiles').update({ is_suspended: on }).eq('id', id).eq('role', 'customer');
  back(`/formsaathi/admin/customers/${id}`, 'ok', on ? 'Customer suspended. The extension stops working at its next check.' : 'Customer re-activated');
}

export async function saveNote(fd: FormData) {
  await requireAdmin();
  const id = str(fd, 'user_id');
  await createServiceClient().from('profiles').update({ admin_note: str(fd, 'admin_note').slice(0, 1000) || null }).eq('id', id);
  back(`/formsaathi/admin/customers/${id}`, 'ok', 'Note saved');
}
