import { redirect } from 'next/navigation';
import { ResetForm } from '@/components/formsaathi/AuthForms';
import { createClient } from '@/lib/formsaathi/supabase/server';

export default async function ResetPage() {
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) redirect('/formsaathi/login?err=link');
  return <ResetForm />;
}
