import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { PlanForm } from '@/components/formsaathi/PlanForm';
import { Flash } from '@/components/formsaathi/Flash';
import { deletePlan } from '../../actions';
import type { Plan } from '@/lib/formsaathi/types';

export default async function EditPlan({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params; const sp = await searchParams;
  const { data } = await createServiceClient().from('plans').select('*').eq('id', id).maybeSingle<Plan>();
  if (!data) notFound();
  return (
    <div className="stack">
      <Link className="small" href="/formsaathi/admin/plans">← Plans</Link>
      <Flash sp={sp} />
      <PlanForm plan={data} />
      <form action={deletePlan}><input type="hidden" name="id" value={data.id} /><button className="btn danger">Delete plan</button>
        <span className="small muted"> If customers used it, it is hidden instead.</span></form>
    </div>
  );
}
