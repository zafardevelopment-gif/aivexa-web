'use server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/formsaathi/supabase/server';
import { env } from '@/lib/formsaathi/env';

export interface FormState { error?: string; ok?: string }

function safeNext(v: FormDataEntryValue | null): string | null {
  const s = String(v || '');
  return s.startsWith('/') && !s.startsWith('//') ? s : null;
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get('email') || '').trim().toLowerCase();
  const password = String(fd.get('password') || '');
  if (!email || !password) return { error: 'Email aur password dono daalein.' };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return { error: /confirm/i.test(error?.message || '') ? 'Pehle apna email confirm karein. Inbox (aur spam) mein link dekhein.' : 'Email ya password galat hai.' };
  }
  const { data: p, error: e2 } = await supabase.rpc('ensure_account');
  if (e2) {
    await supabase.auth.signOut();
    return { error: /signup_closed/.test(e2.message) ? 'Abhi naye FormSaathi account band hain.' : 'Account khul nahi paaya. Dobara try karein.' };
  }
  redirect(safeNext(fd.get('next')) || (p?.role === 'admin' ? '/formsaathi/admin' : '/formsaathi/app'));
}

export async function signupAction(_: FormState, fd: FormData): Promise<FormState> {
  const full_name = String(fd.get('full_name') || '').trim().slice(0, 80);
  const shop_name = String(fd.get('shop_name') || '').trim().slice(0, 80);
  const phone = String(fd.get('phone') || '').replace(/\D/g, '').slice(-10);
  const city = String(fd.get('city') || '').trim().slice(0, 60);
  const email = String(fd.get('email') || '').trim().toLowerCase();
  const password = String(fd.get('password') || '');
  if (!full_name || !shop_name) return { error: 'Apna naam aur dukaan ka naam daalein.' };
  if (!/^[6-9]\d{9}$/.test(phone)) return { error: 'Sahi 10 ank ka mobile number daalein.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Sahi email daalein.' };
  if (password.length < 8) return { error: 'Password kam se kam 8 akshar ka rakhein.' };
  if (!fd.get('agree')) return { error: 'Aage badhne ke liye niyam padh kar box tick karein.' };

  const supabase = await createClient();
  const { data: s } = await supabase.from('app_settings').select('allow_signup').eq('id', 1).single();
  if (s && s.allow_signup === false) return { error: 'Abhi naye account band hain. Baad mein try karein.' };

  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { full_name, shop_name, phone, city }, emailRedirectTo: `${env.siteUrl()}/auth/confirm?next=/formsaathi/app` },
  });
  if (error) {
    if (/already|registered/i.test(error.message)) return { error: 'Is email se account pehle se hai. Login karein.' };
    return { error: 'Account nahi ban paaya: ' + error.message };
  }
  // Supabase (email confirm chalu ho to) pehle se bane email par error nahi deta, khaali identities wala user deta hai.
  // AIVEXA ke purane user yahan aa sakte hain, isliye unhe login par bhejein.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return { error: 'Is email se pehle se account hai (AIVEXA ya FormSaathi). Usi email aur password se login karein, FormSaathi trial wahin se shuru ho jayega.' };
  }
  if (data.session) {
    const { error: e2 } = await supabase.rpc('ensure_account');
    if (e2) { await supabase.auth.signOut(); return { error: 'Abhi naye FormSaathi account band hain.' }; }
    redirect('/formsaathi/app?welcome=1');
  }
  return { ok: 'Account ban gaya. Aapke email par ek link bheja hai, use dabakar account chalu karein. Phir login karein.' };
}

export async function forgotAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get('email') || '').trim().toLowerCase();
  if (!email) return { error: 'Email daalein.' };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${env.siteUrl()}/auth/confirm?next=/formsaathi/reset-password` });
  // Account ho ya na ho, ek hi sandesh (taaki koi emails ka pata na laga sake)
  return { ok: 'Agar is email ka account hai, to password badalne ka link bhej diya hai.' };
}

export async function resetAction(_: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get('password') || '');
  if (password.length < 8) return { error: 'Password kam se kam 8 akshar ka rakhein.' };
  if (password !== String(fd.get('password2') || '')) return { error: 'Dono password alag hain.' };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: 'Password nahi badla. Link dobara mangwayein.' };
  redirect('/formsaathi/app?pw=1');
}
