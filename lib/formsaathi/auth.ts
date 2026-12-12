import { redirect } from 'next/navigation';
import { createClient } from './supabase/server';
import type { Profile } from './types';

export async function currentUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null as Profile | null };
  let { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle<Profile>();
  if (!profile) {
    // Pehli baar FormSaathi mein (AIVEXA ka purana user bhi ho sakta hai): account + trial
    const { data } = await supabase.rpc('ensure_account');
    profile = (data as Profile | null) ?? null;
  }
  return { supabase, user, profile: profile ?? null };
}

export async function requireCustomer() {
  const r = await currentUser();
  if (!r.user || !r.profile) redirect('/formsaathi/login?next=/formsaathi/app');
  return r as { supabase: typeof r.supabase; user: NonNullable<typeof r.user>; profile: Profile };
}

/** Admin pages aur admin actions: server par role check (RLS ke upar ek aur parat) */
export async function requireAdmin() {
  const r = await currentUser();
  if (!r.user) redirect('/formsaathi/login?next=/formsaathi/admin');
  if (r.profile?.role !== 'admin') redirect('/formsaathi/app?err=admin');
  return r as { supabase: typeof r.supabase; user: NonNullable<typeof r.user>; profile: Profile };
}
