// Razorpay secret ko DB mein daalne se pehle AES-256-GCM se encrypt karna.
// Key: FS_SETTINGS_ENCRYPTION_KEY (32 byte, base64). Yeh key DB mein nahi, sirf server env mein.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

function keyFrom(b64: string | undefined): Buffer {
  if (!b64) throw new Error('FS_SETTINGS_ENCRYPTION_KEY set nahi hai');
  const k = Buffer.from(b64, 'base64');
  if (k.length !== 32) throw new Error('FS_SETTINGS_ENCRYPTION_KEY 32 byte (base64) honi chahiye');
  return k;
}

export function encryptSecret(plain: string, keyB64 = process.env.FS_SETTINGS_ENCRYPTION_KEY): string {
  const key = keyFrom(keyB64);
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return ['v1', iv.toString('base64'), c.getAuthTag().toString('base64'), ct.toString('base64')].join(':');
}

export function decryptSecret(blob: string, keyB64 = process.env.FS_SETTINGS_ENCRYPTION_KEY): string {
  const [v, iv, tag, ct] = blob.split(':');
  if (v !== 'v1' || !iv || !tag || ct === undefined) throw new Error('Secret ka format galat hai');
  const d = createDecipheriv('aes-256-gcm', keyFrom(keyB64), Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(ct, 'base64')), d.final()]).toString('utf8');
}
