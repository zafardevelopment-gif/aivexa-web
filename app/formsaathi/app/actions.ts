'use server';
import { redirect } from 'next/navigation';
import { requireCustomer } from '@/lib/formsaathi/auth';

export async function updateProfile(fd: FormData) {
  const { supabase, user } = await requireCustomer();
  const phone = String(fd.get('phone') || '').replace(/\D/g, '').slice(-10);
  if (phone && !/^[6-9]\d{9}$/.test(phone)) redirect('/formsaathi/app/profile?err=phone');
  await supabase.from('profiles').update({
    full_name: String(fd.get('full_name') || '').trim().slice(0, 80) || null,
    shop_name: String(fd.get('shop_name') || '').trim().slice(0, 80) || null,
    city: String(fd.get('city') || '').trim().slice(0, 60) || null,
    phone: phone || null,
  }).eq('id', user.id);
  redirect('/formsaathi/app/profile?ok=1');
}
