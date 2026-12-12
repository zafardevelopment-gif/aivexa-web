// Razorpay checkout ke baad: signature jaancho, phir period badhao.
// (Webhook bhi yahi karta hai; dono mein se jo pehle aaye. Dobara chalne par kuch double nahi hota.)
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/formsaathi/supabase/server';
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { getRazorpayCreds } from '@/lib/formsaathi/payment-settings';
import { verifyPaymentSignature } from '@/lib/formsaathi/razorpay';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) return NextResponse.json({ error: 'Pehle login karein.' }, { status: 401 });
  const b = await req.json().catch(() => ({})) as { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string };
  const creds = await getRazorpayCreds();
  if (!creds) return NextResponse.json({ error: 'Payment setting nahi mili.' }, { status: 503 });
  if (!verifyPaymentSignature(b.razorpay_order_id || '', b.razorpay_payment_id || '', b.razorpay_signature || '', creds.keySecret)) {
    return NextResponse.json({ error: 'Payment ki jaanch fail hui. Paise kate hon to support se baat karein.' }, { status: 400 });
  }
  const db = createServiceClient();
  const { data: pay } = await db.from('payments').select('user_id').eq('razorpay_order_id', b.razorpay_order_id!).maybeSingle();
  if (!pay || pay.user_id !== user.id) return NextResponse.json({ error: 'Yeh payment aapke account ka nahi hai.' }, { status: 403 });
  const { data, error } = await db.rpc('fs_apply_payment', { p_order_id: b.razorpay_order_id, p_payment_id: b.razorpay_payment_id, p_amount_paise: null });
  if (error) return NextResponse.json({ error: 'Payment mil gaya par plan update nahi hua. Support se baat karein.' }, { status: 500 });
  return NextResponse.json({ ok: true, period_end: (data as { period_end?: string })?.period_end ?? null });
}
