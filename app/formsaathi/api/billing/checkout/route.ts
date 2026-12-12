// Payment shuru: Razorpay order banana (keemat hamesha server tay karta hai, browser nahi)
import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { createClient } from '@/lib/formsaathi/supabase/server';
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { priceFor } from '@/lib/formsaathi/billing';
import { getRazorpayCreds } from '@/lib/formsaathi/payment-settings';
import { createOrder } from '@/lib/formsaathi/razorpay';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) return NextResponse.json({ error: 'Pehle login karein.' }, { status: 401 });
  const body = await req.json().catch(() => ({})) as { plan_id?: string; coupon_code?: string };
  if (!body.plan_id) return NextResponse.json({ error: 'Plan chunein.' }, { status: 400 });

  const db = createServiceClient();
  const { data: profile } = await db.from('profiles').select('email, full_name, phone, is_suspended').eq('id', user.id).single();
  if (!profile) return NextResponse.json({ error: 'Account nahi mila.' }, { status: 404 });
  if (profile.is_suspended) return NextResponse.json({ error: 'Aapka account band hai. Support se baat karein.' }, { status: 403 });

  const { plan, q, error } = await priceFor(db, user.id, body.plan_id, body.coupon_code);
  if (error || !plan || !q) return NextResponse.json({ error }, { status: 400 });
  if (!q.ok) return NextResponse.json({ error: q.message }, { status: 400 });

  const base = {
    user_id: user.id, plan_id: plan.id, coupon_id: q.coupon_id ?? null,
    base_paise: q.base_paise, discount_paise: q.discount_paise, amount_paise: q.amount_paise,
    period_months: plan.period_months,
  };

  // 100% coupon: Razorpay ki zaroorat nahi
  if (q.amount_paise === 0) {
    const { data: pay, error: e1 } = await db.from('payments').insert({ ...base, kind: 'coupon_free', note: 'Coupon se muft' }).select('id').single();
    if (e1 || !pay) return NextResponse.json({ error: 'Plan chalu nahi ho paaya.' }, { status: 500 });
    const { error: e2 } = await db.rpc('fs_activate_payment', { p_payment_id: pay.id, p_rzp_payment_id: null });
    if (e2) return NextResponse.json({ error: 'Plan chalu nahi ho paaya.' }, { status: 500 });
    return NextResponse.json({ free: true });
  }

  const creds = await getRazorpayCreds();
  if (!creds) return NextResponse.json({ error: 'Online payment abhi chalu nahi hai. Thodi der baad try karein.' }, { status: 503 });

  let order;
  try {
    order = await createOrder(creds.keyId, creds.keySecret, {
      amount: q.amount_paise, currency: 'INR', receipt: 'fs_' + randomBytes(8).toString('hex'),
      notes: { user_id: user.id, plan: plan.code },
    });
  } catch (e) {
    console.error('razorpay order', e);
    return NextResponse.json({ error: 'Payment shuru nahi ho paaya. Thodi der baad try karein.' }, { status: 502 });
  }
  const { error: e3 } = await db.from('payments').insert({ ...base, kind: 'razorpay', razorpay_order_id: order.id });
  if (e3) return NextResponse.json({ error: 'Payment shuru nahi ho paaya.' }, { status: 500 });

  return NextResponse.json({
    order_id: order.id, amount: q.amount_paise, currency: 'INR', key_id: creds.keyId, mode: creds.mode,
    plan_name: plan.name,
    prefill: { name: profile.full_name || '', email: profile.email, contact: profile.phone || '' },
  });
}
