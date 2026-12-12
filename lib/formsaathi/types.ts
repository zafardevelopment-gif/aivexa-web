export interface PlanFeatures {
  fill: boolean;
  capture: boolean;
  ai: boolean;
  /** null = koi limit nahi */
  daily_fill_limit: number | null;
}

export interface Plan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  price_paise: number;
  period_months: number;
  features: PlanFeatures;
  is_active: boolean;
  is_popular: boolean;
  sort_order: number;
}

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percent' | 'flat';
  discount_value: number;
  plan_ids: string[] | null;
  valid_from: string | null;
  valid_until: string | null;
  max_redemptions: number | null;
  redeemed_count: number;
  banner_text: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface Subscription {
  user_id: string;
  plan_id: string | null;
  trial_ends_at: string | null;
  current_period_end: string | null;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  shop_name: string | null;
  phone: string | null;
  city: string | null;
  role: 'customer' | 'admin';
  is_suspended: boolean;
  admin_note?: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  user_id: string;
  plan_id: string | null;
  coupon_id: string | null;
  kind: 'razorpay' | 'coupon_free' | 'manual';
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  base_paise: number;
  discount_paise: number;
  amount_paise: number;
  currency: string;
  period_months: number;
  status: 'created' | 'paid' | 'failed' | 'refunded';
  period_start: string | null;
  period_end: string | null;
  note: string | null;
  created_at: string;
  paid_at: string | null;
}
