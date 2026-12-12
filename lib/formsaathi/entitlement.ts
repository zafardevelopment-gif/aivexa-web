import type { PlanFeatures } from './types';

export type AccessStatus = 'trialing' | 'active' | 'expired' | 'suspended';

export const TRIAL_FEATURES: PlanFeatures = { fill: true, capture: true, ai: true, daily_fill_limit: null };
export const NO_FEATURES: PlanFeatures = { fill: false, capture: false, ai: false, daily_fill_limit: 0 };

export interface EntitlementInput {
  trial_ends_at: string | null;
  current_period_end: string | null;
  is_suspended: boolean;
  plan_features: PlanFeatures | null;
}

export interface Entitlement {
  status: AccessStatus;
  /** Kab tak kaam chalega (null = kabhi nahi / band) */
  access_until: string | null;
  features: PlanFeatures;
  days_left: number;
}

const DAY = 86_400_000;

export function computeEntitlement(i: EntitlementInput, now: Date = new Date()): Entitlement {
  const t = now.getTime();
  if (i.is_suspended) return { status: 'suspended', access_until: null, features: NO_FEATURES, days_left: 0 };
  const periodEnd = i.current_period_end ? Date.parse(i.current_period_end) : 0;
  const trialEnd = i.trial_ends_at ? Date.parse(i.trial_ends_at) : 0;
  if (periodEnd > t) {
    return {
      status: 'active', access_until: new Date(periodEnd).toISOString(),
      features: { ...TRIAL_FEATURES, ...(i.plan_features || {}) },
      days_left: Math.ceil((periodEnd - t) / DAY),
    };
  }
  if (trialEnd > t) {
    return { status: 'trialing', access_until: new Date(trialEnd).toISOString(), features: TRIAL_FEATURES, days_left: Math.ceil((trialEnd - t) / DAY) };
  }
  return { status: 'expired', access_until: null, features: NO_FEATURES, days_left: 0 };
}

export const STATUS_LABEL_HI: Record<AccessStatus, string> = {
  trialing: 'Free trial',
  active: 'Plan chalu',
  expired: 'Khatam',
  suspended: 'Band (admin ne roka)',
};
