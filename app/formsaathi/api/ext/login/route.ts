// Extension se login: email + password -> Supabase session + signed licence
import { createAnonClient, createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { licenceFor } from '@/lib/formsaathi/account';
import { json, preflight } from '@/lib/formsaathi/cors';

export const runtime = 'nodejs';
export const OPTIONS = preflight;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { email?: string; password?: string } | null;
  const email = (body?.email || '').trim().toLowerCase();
  const password = body?.password || '';
  if (!email || !password) return json(req, { error: 'Email aur password dono daalein.' }, 400);

  const { data, error } = await createAnonClient().auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    const msg = /confirm/i.test(error?.message || '') ? 'Pehle apna email confirm karein (inbox mein link dekhein).' : 'Email ya password galat hai.';
    return json(req, { error: msg }, 401);
  }
  const r = await licenceFor(createServiceClient(), data.user.id);
  if (!r) return json(req, { error: 'FormSaathi account nahi khul paaya. Shayad abhi naye account band hain.' }, 404);
  return json(req, {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_at: data.session.expires_at,
    licence: r.licence,
  });
}
