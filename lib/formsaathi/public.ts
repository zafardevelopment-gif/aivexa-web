import { createClient } from './supabase/server';
import type { Plan } from './types';

export async function publicPlansAndPromos() {
  const supabase = await createClient();
  const [{ data: plans }, { data: promos }, { data: settings }] = await Promise.all([
    supabase.from('plans').select('*').eq('is_active', true).order('sort_order'),
    supabase.rpc('fs_public_promotions'),
    supabase.from('app_settings').select('trial_days, support_whatsapp, business_name').eq('id', 1).single(),
  ]);
  return {
    plans: (plans || []) as Plan[],
    promos: (promos || []) as { code: string; banner_text: string; valid_until: string | null }[],
    trialDays: settings?.trial_days ?? 7,
    supportWhatsapp: settings?.support_whatsapp ?? null,
  };
}
