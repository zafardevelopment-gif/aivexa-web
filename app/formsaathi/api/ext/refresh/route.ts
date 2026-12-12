// Extension ka session naya karna (refresh token se) + naya licence
import { createAnonClient, createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { licenceFor } from '@/lib/formsaathi/account';
import { json, preflight } from '@/lib/formsaathi/cors';

export const runtime = 'nodejs';
export const OPTIONS = preflight;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { refresh_token?: string } | null;
  if (!body?.refresh_token) return json(req, { error: 'refresh_token nahi mila' }, 400);
  const { data, error } = await createAnonClient().auth.refreshSession({ refresh_token: body.refresh_token });
  if (error || !data.session || !data.user) return json(req, { error: 'Login purana ho gaya, dobara login karein.', relogin: true }, 401);
  const r = await licenceFor(createServiceClient(), data.user.id);
  if (!r) return json(req, { error: 'FormSaathi account nahi khul paaya. Shayad abhi naye account band hain.' }, 404);
  return json(req, {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_at: data.session.expires_at,
    licence: r.licence,
  });
}
