// Extension: "mera plan kya hai?" (Authorization: Bearer <access_token>)
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { licenceFor } from '@/lib/formsaathi/account';
import { json, preflight } from '@/lib/formsaathi/cors';

export const runtime = 'nodejs';
export const OPTIONS = preflight;

export async function GET(req: Request) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json(req, { error: 'Login nahi hai' }, 401);
  const db = createServiceClient();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return json(req, { error: 'Login purana ho gaya', refresh: true }, 401);
  const r = await licenceFor(db, data.user.id);
  if (!r) return json(req, { error: 'FormSaathi account nahi khul paaya. Shayad abhi naye account band hain.' }, 404);
  return json(req, { licence: r.licence });
}
