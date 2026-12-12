// Razorpay keys DB se (service role) padhna. Secret sirf yahin decrypt hota hai, kabhi browser ya extension tak nahi jaata.
import { createServiceClient } from './supabase/admin';
import { decryptSecret } from './crypto';
import { env } from './env';
import { keyMode } from './razorpay';

export interface RazorpayCreds { keyId: string; keySecret: string; mode: 'test' | 'live' | 'unknown' }

export async function getRazorpayCreds(): Promise<RazorpayCreds | null> {
  const db = createServiceClient();
  const { data } = await db.from('payment_settings').select('razorpay_key_id, razorpay_key_secret_enc').eq('id', 1).single();
  if (!data?.razorpay_key_id || !data.razorpay_key_secret_enc) return null;
  const mode = keyMode(data.razorpay_key_id);
  if (mode === 'live' && !env.allowLivePayments()) return null;
  return { keyId: data.razorpay_key_id, keySecret: decryptSecret(data.razorpay_key_secret_enc), mode };
}

export async function getWebhookSecret(): Promise<string | null> {
  const db = createServiceClient();
  const { data } = await db.from('payment_settings').select('razorpay_webhook_secret_enc').eq('id', 1).single();
  return data?.razorpay_webhook_secret_enc ? decryptSecret(data.razorpay_webhook_secret_enc) : null;
}

/** Admin page ke liye: secret nahi, sirf yeh ki bhara hai ya nahi */
export async function paymentSettingsSummary() {
  const db = createServiceClient();
  const { data } = await db.from('payment_settings').select('razorpay_key_id, razorpay_key_secret_enc, razorpay_webhook_secret_enc, updated_at').eq('id', 1).single();
  return {
    keyId: data?.razorpay_key_id ?? '',
    hasSecret: !!data?.razorpay_key_secret_enc,
    hasWebhookSecret: !!data?.razorpay_webhook_secret_enc,
    mode: keyMode(data?.razorpay_key_id),
    updatedAt: (data?.updated_at as string | null) ?? null,
    liveAllowed: env.allowLivePayments(),
  };
}
