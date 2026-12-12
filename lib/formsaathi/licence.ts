// Extension ke liye signed licence. Server private key (ECDSA P-256) se sign karta hai,
// extension mein sirf public key hai: woh licence padh aur jaanch sakta hai, bana nahi sakta.
// Isse internet na ho tab bhi kuch ghante (offline_grace_hours) kaam chalta hai.
import { createPrivateKey, createPublicKey, sign, verify, type KeyObject } from 'node:crypto';
import type { Entitlement } from './entitlement';

export interface LicencePayload {
  v: 1;
  sub: string;
  email: string;
  status: Entitlement['status'];
  plan_code: string | null;
  plan_name: string | null;
  features: Entitlement['features'];
  access_until: string | null;
  trial_ends_at: string | null;
  days_left: number;
  /** Is licence ko bina server se poochhe kab tak maana jaaye */
  valid_until: string;
  issued_at: string;
}

export interface SignedLicence { payload: string; sig: string }

const b64url = (b: Buffer) => b.toString('base64url');

export function privateKeyFromEnv(pem = process.env.FS_LICENCE_PRIVATE_KEY): KeyObject {
  if (!pem) throw new Error('FS_LICENCE_PRIVATE_KEY set nahi hai');
  return createPrivateKey(pem.replace(/\\n/g, '\n'));
}

export function signLicence(p: LicencePayload, key: KeyObject): SignedLicence {
  const payload = b64url(Buffer.from(JSON.stringify(p), 'utf8'));
  const sig = sign('sha256', Buffer.from(payload, 'utf8'), { key, dsaEncoding: 'ieee-p1363' });
  return { payload, sig: b64url(sig) };
}

export function verifyLicence(l: SignedLicence, publicKey: KeyObject): LicencePayload | null {
  const ok = verify('sha256', Buffer.from(l.payload, 'utf8'), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(l.sig, 'base64url'));
  if (!ok) return null;
  return JSON.parse(Buffer.from(l.payload, 'base64url').toString('utf8')) as LicencePayload;
}

export function publicJwkFromPrivate(key: KeyObject): JsonWebKey {
  return createPublicKey(key).export({ format: 'jwk' }) as JsonWebKey;
}

export function buildPayload(args: {
  userId: string; email: string; ent: Entitlement; planCode: string | null; planName: string | null;
  trialEndsAt: string | null; graceHours: number; now?: Date;
}): LicencePayload {
  const now = args.now ?? new Date();
  const graceEnd = now.getTime() + args.graceHours * 3_600_000;
  const accessEnd = args.ent.access_until ? Date.parse(args.ent.access_until) : now.getTime();
  return {
    v: 1, sub: args.userId, email: args.email,
    status: args.ent.status, plan_code: args.planCode, plan_name: args.planName,
    features: args.ent.features, access_until: args.ent.access_until, trial_ends_at: args.trialEndsAt,
    days_left: args.ent.days_left,
    // band/khatam account ka licence bhi kuch ghante maana jaata hai (taaki status dikhe), par features khaali hote hain
    valid_until: new Date(Math.min(graceEnd, Math.max(accessEnd, now.getTime() + 3_600_000))).toISOString(),
    issued_at: now.toISOString(),
  };
}
