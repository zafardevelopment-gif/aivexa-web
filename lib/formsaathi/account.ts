// Ek user ka poora haal: profile + subscription + plan + entitlement (service client se)
import type { SupabaseClient } from '@supabase/supabase-js';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = SupabaseClient<any, any, any>;
import { computeEntitlement, type Entitlement } from './entitlement';
import type { Plan, Profile, Subscription } from './types';
import { buildPayload, privateKeyFromEnv, signLicence, type SignedLicence } from './licence';

export interface AccountState {
  profile: Profile;
  sub: Subscription | null;
  plan: Plan | null;
  ent: Entitlement;
}

export async function loadAccount(db: Db, userId: string, now = new Date()): Promise<AccountState | null> {
  let { data: profile } = await db.from('profiles').select('*').eq('id', userId).maybeSingle<Profile>();
  if (!profile) {
    // AIVEXA ka user pehli baar FormSaathi mein aaya: account + trial abhi banao
    const { error } = await db.rpc('ensure_account_for', { p_user_id: userId });
    if (error) return null;
    ({ data: profile } = await db.from('profiles').select('*').eq('id', userId).maybeSingle<Profile>());
    if (!profile) return null;
  }
  const { data: sub } = await db.from('subscriptions').select('*').eq('user_id', userId).maybeSingle<Subscription>();
  let plan: Plan | null = null;
  if (sub?.plan_id) {
    const { data } = await db.from('plans').select('*').eq('id', sub.plan_id).maybeSingle<Plan>();
    plan = data ?? null;
  }
  const ent = computeEntitlement({
    trial_ends_at: sub?.trial_ends_at ?? null, current_period_end: sub?.current_period_end ?? null,
    is_suspended: profile.is_suspended, plan_features: plan?.features ?? null,
  }, now);
  return { profile, sub: sub ?? null, plan, ent };
}

export async function licenceFor(db: Db, userId: string): Promise<{ licence: SignedLicence; state: AccountState } | null> {
  const state = await loadAccount(db, userId);
  if (!state) return null;
  const { data: s } = await db.from('app_settings').select('offline_grace_hours').eq('id', 1).single();
  const payload = buildPayload({
    userId, email: state.profile.email, ent: state.ent,
    planCode: state.ent.status === 'active' ? state.plan?.code ?? null : null,
    planName: state.ent.status === 'active' ? state.plan?.name ?? null : null,
    trialEndsAt: state.sub?.trial_ends_at ?? null, graceHours: s?.offline_grace_hours ?? 72,
  });
  return { licence: signLicence(payload, privateKeyFromEnv()), state };
}
