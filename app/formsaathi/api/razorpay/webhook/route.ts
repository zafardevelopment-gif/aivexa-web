// Razorpay webhook. Dashboard mein URL: <site>/api/razorpay/webhook
// Events: payment.captured, order.paid, payment.failed, refund.processed
import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { getWebhookSecret } from '@/lib/formsaathi/payment-settings';
import { verifyWebhookSignature } from '@/lib/formsaathi/razorpay';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const raw = await req.text();
  const secret = await getWebhookSecret().catch(() => null);
  if (!secret) return NextResponse.json({ error: 'webhook secret set nahi' }, { status: 503 });
  if (!verifyWebhookSignature(raw, req.headers.get('x-razorpay-signature'), secret)) {
    return NextResponse.json({ error: 'bad signature' }, { status: 400 });
  }
  let evt: any;
  try { evt = JSON.parse(raw); } catch { return NextResponse.json({ error: 'bad json' }, { status: 400 }); }

  const db = createServiceClient();
  const eventId = req.headers.get('x-razorpay-event-id') || `${evt.event}:${evt.payload?.payment?.entity?.id || evt.payload?.refund?.entity?.id || evt.created_at}`;
  const { data: seen } = await db.from('webhook_events').select('id').eq('id', eventId).maybeSingle();
  if (seen) return NextResponse.json({ ok: true, duplicate: true });

  const payment = evt.payload?.payment?.entity;
  let note = 'ignored';
  switch (evt.event) {
    case 'payment.captured':
    case 'order.paid': {
      if (payment?.order_id) {
        const { error } = await db.rpc('fs_apply_payment', { p_order_id: payment.order_id, p_payment_id: payment.id, p_amount_paise: payment.amount });
        if (error) {
          if (/payment_not_found/.test(error.message)) note = 'unknown order';
          else if (/amount_mismatch/.test(error.message)) { note = 'amount mismatch'; console.error('webhook amount mismatch', payment.order_id); }
          else return NextResponse.json({ error: 'db' }, { status: 500 }); // Razorpay dobara bhejega
        } else note = 'applied';
      }
      break;
    }
    case 'payment.failed': {
      if (payment?.order_id) {
        await db.from('payments').update({ status: 'failed', razorpay_payment_id: payment.id, note: String(payment.error_description || '').slice(0, 200) })
          .eq('razorpay_order_id', payment.order_id).eq('status', 'created');
        note = 'failed';
      }
      break;
    }
    case 'refund.processed': {
      const refund = evt.payload?.refund?.entity;
      if (refund?.payment_id) {
        await db.from('payments').update({ status: 'refunded', note: `Refund ${refund.id} (${refund.amount} paise)` }).eq('razorpay_payment_id', refund.payment_id);
        note = 'refunded';
      }
      break;
    }
  }
  await db.from('webhook_events').insert({ id: eventId, event: String(evt.event || ''), payload: { note, order_id: payment?.order_id ?? null } });
  return NextResponse.json({ ok: true, note });
}
