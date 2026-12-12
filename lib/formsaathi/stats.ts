// Admin dashboard ke aankde (pure functions, test ho sakte hain)
import { monthlyValue } from './pricing';
import type { Payment, Plan, Subscription, Profile } from './types';
import { computeEntitlement } from './entitlement';

export interface RevenueStats {
  total_paise: number;
  this_month_paise: number;
  last_month_paise: number;
  discount_paise: number;
  mrr_paise: number;
  customers: number;
  trialing: number;
  active: number;
  expired: number;
  suspended: number;
  /** Jinka trial khatam ho chuka ya jinhone pay kiya, unmein se kitne % ne kabhi pay kiya */
  trial_conversion_pct: number | null;
  months: { key: string; label: string; paise: number }[];
}

const monthKey = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function revenueStats(
  payments: Pick<Payment, 'user_id' | 'status' | 'amount_paise' | 'discount_paise' | 'paid_at' | 'kind'>[],
  subs: Subscription[],
  profiles: Pick<Profile, 'id' | 'role' | 'is_suspended'>[],
  plans: Pick<Plan, 'id' | 'price_paise' | 'period_months' | 'features'>[],
  now = new Date(),
): RevenueStats {
  const paid = payments.filter(p => p.status === 'paid');
  const thisKey = monthKey(now);
  const lastKey = monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)));
  const months: RevenueStats['months'] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({ key: monthKey(d), label: `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`, paise: 0 });
  }
  let total = 0, thisM = 0, lastM = 0, disc = 0;
  for (const p of paid) {
    total += p.amount_paise; disc += p.discount_paise;
    const k = p.paid_at ? monthKey(new Date(p.paid_at)) : '';
    if (k === thisKey) thisM += p.amount_paise;
    if (k === lastKey) lastM += p.amount_paise;
    const m = months.find(x => x.key === k); if (m) m.paise += p.amount_paise;
  }

  const customers = profiles.filter(p => p.role === 'customer');
  const subBy = new Map(subs.map(s => [s.user_id, s]));
  const planBy = new Map(plans.map(p => [p.id, p]));
  const paidUsers = new Set(paid.filter(p => p.amount_paise > 0).map(p => p.user_id));
  let trialing = 0, active = 0, expired = 0, suspended = 0, mrr = 0, trialDone = 0, converted = 0;
  for (const c of customers) {
    const s = subBy.get(c.id);
    const plan = s?.plan_id ? planBy.get(s.plan_id) : undefined;
    const e = computeEntitlement({ trial_ends_at: s?.trial_ends_at ?? null, current_period_end: s?.current_period_end ?? null, is_suspended: c.is_suspended, plan_features: plan?.features ?? null }, now);
    if (e.status === 'trialing') trialing++;
    else if (e.status === 'active') { active++; if (plan && paidUsers.has(c.id)) mrr += monthlyValue(plan.price_paise, plan.period_months); }
    else if (e.status === 'expired') expired++;
    else suspended++;
    const trialOver = !!s?.trial_ends_at && Date.parse(s.trial_ends_at) <= now.getTime();
    if (trialOver || paidUsers.has(c.id)) { trialDone++; if (paidUsers.has(c.id)) converted++; }
  }
  return {
    total_paise: total, this_month_paise: thisM, last_month_paise: lastM, discount_paise: disc, mrr_paise: mrr,
    customers: customers.length, trialing, active, expired, suspended,
    trial_conversion_pct: trialDone ? Math.round((converted / trialDone) * 1000) / 10 : null,
    months,
  };
}
