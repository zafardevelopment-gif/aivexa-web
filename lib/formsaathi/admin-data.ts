// Admin ke liye saara data (service client: admin check ke baad hi bulayein)
import { createServiceClient } from './supabase/admin';
import { computeEntitlement, type Entitlement } from './entitlement';
import type { Payment, Plan, Profile, Subscription } from './types';

export interface CustomerRow { profile: Profile; sub: Subscription | null; plan: Plan | null; ent: Entitlement; paid_paise: number; last_paid_at: string | null }

export async function loadAll() {
  const db = createServiceClient();
  const [pr, su, pl, pa] = await Promise.all([
    db.from('profiles').select('*').order('created_at', { ascending: false }),
    db.from('subscriptions').select('*'),
    db.from('plans').select('*').order('sort_order'),
    db.from('payments').select('*').order('created_at', { ascending: false }),
  ]);
  return {
    profiles: (pr.data || []) as Profile[], subs: (su.data || []) as Subscription[],
    plans: (pl.data || []) as Plan[], payments: (pa.data || []) as Payment[],
  };
}

export function customerRows(d: Awaited<ReturnType<typeof loadAll>>, now = new Date()): CustomerRow[] {
  const subBy = new Map(d.subs.map(s => [s.user_id, s]));
  const planBy = new Map(d.plans.map(p => [p.id, p]));
  const paidBy = new Map<string, { sum: number; last: string | null }>();
  for (const p of d.payments) if (p.status === 'paid') {
    const x = paidBy.get(p.user_id) || { sum: 0, last: null };
    x.sum += p.amount_paise; if (!x.last || (p.paid_at && p.paid_at > x.last)) x.last = p.paid_at;
    paidBy.set(p.user_id, x);
  }
  return d.profiles.filter(p => p.role === 'customer').map(profile => {
    const sub = subBy.get(profile.id) || null;
    const plan = sub?.plan_id ? planBy.get(sub.plan_id) || null : null;
    const ent = computeEntitlement({ trial_ends_at: sub?.trial_ends_at ?? null, current_period_end: sub?.current_period_end ?? null, is_suspended: profile.is_suspended, plan_features: plan?.features ?? null }, now);
    return { profile, sub, plan, ent, paid_paise: paidBy.get(profile.id)?.sum || 0, last_paid_at: paidBy.get(profile.id)?.last || null };
  });
}
