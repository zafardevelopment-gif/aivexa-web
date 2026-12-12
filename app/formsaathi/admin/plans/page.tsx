import Link from 'next/link';
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { PlanForm } from '@/components/formsaathi/PlanForm';
import { Flash } from '@/components/formsaathi/Flash';
import { periodLabel, rupees } from '@/lib/formsaathi/pricing';
import { featureLines } from '@/components/formsaathi/PlanCard';
import type { Plan } from '@/lib/formsaathi/types';

export default async function Plans({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { data } = await createServiceClient().from('plans').select('*').order('sort_order');
  const plans = (data || []) as Plan[];
  return (
    <div className="stack">
      <h1>Plans</h1>
      <Flash sp={sp} />
      <div className="card tablewrap">
        <table>
          <thead><tr><th>Plan</th><th>Price</th><th>Features</th><th>Status</th><th /></tr></thead>
          <tbody>{plans.map(p => (
            <tr key={p.id}>
              <td><b>{p.name}</b> {p.is_popular ? <span className="badge">popular</span> : null}<div className="small muted mono">{p.code}</div></td>
              <td>{rupees(p.price_paise)} / {periodLabel(p.period_months)}</td>
              <td className="small">{featureLines(p).slice(0, 3).join(' · ')}</td>
              <td>{p.is_active ? <span className="badge ok">Active</span> : <span className="badge grey">Hidden</span>}</td>
              <td className="right"><Link className="btn secondary small" href={`/formsaathi/admin/plans/${p.id}`}>Edit</Link></td>
            </tr>))}
          </tbody>
        </table>
      </div>
      <PlanForm />
    </div>
  );
}
