import type { Coupon, Plan } from './types';

/** Razorpay ka sabse chhota order ₹1 (100 paise) hai */
export const MIN_ORDER_PAISE = 100;

export interface PriceQuote {
  ok: boolean;
  base_paise: number;
  discount_paise: number;
  amount_paise: number;
  /** Hinglish sandesh, customer ko dikhane ke liye */
  message?: string;
  coupon_id?: string;
}

export function normalizeCode(code: string | null | undefined): string {
  return (code || '').trim().toUpperCase();
}

/** Coupon is plan par, is samay, is user ke liye chalega ya nahi. null = chalega, warna kaaran. */
export function couponProblem(c: Coupon, plan: Plan, now: Date, alreadyUsedByUser: boolean): string | null {
  if (!c.is_active) return 'Yeh coupon ab chalu nahi hai.';
  if (c.valid_from && Date.parse(c.valid_from) > now.getTime()) return 'Yeh coupon abhi shuru nahi hua.';
  if (c.valid_until && Date.parse(c.valid_until) <= now.getTime()) return 'Is coupon ki tareekh nikal gayi.';
  if (c.max_redemptions != null && c.redeemed_count >= c.max_redemptions) return 'Yeh coupon jitni baar chalna tha, chal chuka.';
  if (c.plan_ids && c.plan_ids.length && !c.plan_ids.includes(plan.id)) return 'Yeh coupon is plan par nahi chalta.';
  if (alreadyUsedByUser) return 'Aap yeh coupon pehle use kar chuke hain.';
  return null;
}

export function discountFor(c: Coupon, base: number): number {
  const d = c.discount_type === 'percent' ? Math.floor((base * c.discount_value) / 100) : c.discount_value;
  return Math.max(0, Math.min(base, d));
}

export function quote(plan: Plan, coupon: Coupon | null, now: Date, alreadyUsedByUser = false): PriceQuote {
  const base = plan.price_paise;
  if (!coupon) return { ok: true, base_paise: base, discount_paise: 0, amount_paise: base };
  const problem = couponProblem(coupon, plan, now, alreadyUsedByUser);
  if (problem) return { ok: false, base_paise: base, discount_paise: 0, amount_paise: base, message: problem };
  let discount = discountFor(coupon, base);
  let amount = base - discount;
  // ₹0 se upar par ₹1 se kam: Razorpay nahi leta, isliye ₹1 kar dete hain
  if (amount > 0 && amount < MIN_ORDER_PAISE) {
    amount = Math.min(base, MIN_ORDER_PAISE);
    discount = base - amount;
  }
  return {
    ok: true, base_paise: base, discount_paise: discount, amount_paise: amount, coupon_id: coupon.id,
    message: amount === 0 ? 'Coupon se yeh plan muft ho gaya.' : `Coupon laga: ${rupees(discount)} ki chhoot.`,
  };
}

export function rupees(paise: number): string {
  const r = paise / 100;
  return '₹' + r.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(r) ? 0 : 2, maximumFractionDigits: 2 });
}

export function periodLabel(months: number): string {
  if (months === 1) return 'mahina';
  if (months === 12) return 'saal';
  return `${months} mahine`;
}

/** Plan ki keemat mahine ke hisaab se (MRR ke liye) */
export function monthlyValue(price_paise: number, period_months: number): number {
  return Math.round(price_paise / Math.max(1, period_months));
}
