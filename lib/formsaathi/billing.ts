import type { SupabaseClient } from '@supabase/supabase-js';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = SupabaseClient<any, any, any>;
import { normalizeCode, quote, type PriceQuote } from './pricing';
import type { Coupon, Plan } from './types';

export async function priceFor(db: Db, userId: string, planId: string, couponCode: string | null | undefined, now = new Date()):
  Promise<{ plan: Plan | null; coupon: Coupon | null; q: PriceQuote | null; error?: string }> {
  const { data: plan } = await db.from('plans').select('*').eq('id', planId).eq('is_active', true).maybeSingle<Plan>();
  if (!plan) return { plan: null, coupon: null, q: null, error: 'Yeh plan ab uplabdh nahi hai.' };
  const code = normalizeCode(couponCode);
  if (!code) return { plan, coupon: null, q: quote(plan, null, now) };
  const { data: coupon } = await db.from('coupons').select('*').eq('code', code).maybeSingle<Coupon>();
  if (!coupon) return { plan, coupon: null, q: { ...quote(plan, null, now), ok: false, message: 'Yeh coupon code sahi nahi hai.' } };
  const { data: used } = await db.from('coupon_redemptions').select('coupon_id').eq('coupon_id', coupon.id).eq('user_id', userId).maybeSingle();
  return { plan, coupon, q: quote(plan, coupon, now, !!used) };
}
