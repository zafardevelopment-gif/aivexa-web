// Razorpay: order banana, checkout signature aur webhook signature jaanchna.
// SDK ki jagah seedha REST (fetch), taaki dependency kam rahe.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const RZP_API = 'https://api.razorpay.com/v1';

export function keyMode(keyId: string | null | undefined): 'test' | 'live' | 'unknown' {
  if (!keyId) return 'unknown';
  if (keyId.startsWith('rzp_test_')) return 'test';
  if (keyId.startsWith('rzp_live_')) return 'live';
  return 'unknown';
}

export function hmacHex(secret: string, data: string | Buffer): string {
  return createHmac('sha256', secret).update(data).digest('hex');
}

export function safeEqualHex(a: string, b: string): boolean {
  if (!/^[0-9a-f]+$/i.test(a) || !/^[0-9a-f]+$/i.test(b) || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

/** Checkout ke baad browser jo signature deta hai: HMAC_SHA256(order_id + "|" + payment_id, key_secret) */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string, keySecret: string): boolean {
  if (!orderId || !paymentId || !signature) return false;
  return safeEqualHex(hmacHex(keySecret, `${orderId}|${paymentId}`), signature);
}

/** Webhook: HMAC_SHA256(raw body, webhook secret) == X-Razorpay-Signature */
export function verifyWebhookSignature(rawBody: string, signature: string | null, webhookSecret: string): boolean {
  if (!signature) return false;
  return safeEqualHex(hmacHex(webhookSecret, rawBody), signature);
}

function authHeader(keyId: string, keySecret: string) {
  return 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
}

export interface RzpOrder { id: string; amount: number; currency: string; status: string; receipt?: string }

export async function createOrder(
  keyId: string, keySecret: string,
  body: { amount: number; currency: string; receipt: string; notes?: Record<string, string> },
  fetchImpl: typeof fetch = fetch,
): Promise<RzpOrder> {
  const r = await fetchImpl(`${RZP_API}/orders`, {
    method: 'POST',
    headers: { Authorization: authHeader(keyId, keySecret), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Razorpay order nahi bana: ${(j as any)?.error?.description || r.status}`);
  return j as RzpOrder;
}

/** Keys sahi hain ya nahi: ek chhoti GET request (kuch banta nahi) */
export async function checkKeys(keyId: string, keySecret: string, fetchImpl: typeof fetch = fetch): Promise<{ ok: boolean; message: string }> {
  try {
    const r = await fetchImpl(`${RZP_API}/orders?count=1`, { headers: { Authorization: authHeader(keyId, keySecret) } });
    if (r.ok) return { ok: true, message: 'Keys sahi hain. Razorpay se jud gaya.' };
    if (r.status === 401) return { ok: false, message: 'Razorpay ne keys nahi maani (401). Key ID aur Secret dobara dekhein.' };
    return { ok: false, message: `Razorpay se jawab: ${r.status}` };
  } catch (e) {
    return { ok: false, message: 'Razorpay tak nahi pahunch paaye: ' + String((e as Error).message || e) };
  }
}
