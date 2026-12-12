import { SignupForm } from '@/components/formsaathi/AuthForms';
import { createClient } from '@/lib/formsaathi/supabase/server';

export default async function SignupPage() {
  const supabase = await createClient();
  const { data } = await supabase.from('app_settings').select('trial_days, allow_signup').eq('id', 1).single();
  if (data && data.allow_signup === false) {
    return <div className="card"><h1>Naye account abhi band hain</h1><p className="muted">Thodi der baad try karein.</p></div>;
  }
  return <SignupForm trialDays={data?.trial_days ?? 7} />;
}
