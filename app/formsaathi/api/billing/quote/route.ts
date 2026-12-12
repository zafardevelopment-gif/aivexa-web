// Plan + coupon ki keemat dikhana (payment se pehle)
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/formsaathi/supabase/server';
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { priceFor } from '@/lib/formsaathi/billing';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) return NextResponse.json({ error: 'Pehle login karein.' }, { status: 401 });
  const body = await req.json().catch(() => ({})) as { plan_id?: string; coupon_code?: string };
  if (!body.plan_id) return NextResponse.json({ error: 'Plan chunein.' }, { status: 400 });
  const r = await priceFor(createServiceClient(), user.id, body.plan_id, body.coupon_code);
  if (r.error || !r.q) return NextResponse.json({ error: r.error }, { status: 400 });
  return NextResponse.json(r.q);
}
