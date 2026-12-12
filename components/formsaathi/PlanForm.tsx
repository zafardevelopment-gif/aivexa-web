import type { Plan } from '@/lib/formsaathi/types';
import { savePlan } from '@/app/formsaathi/admin/actions';

export function PlanForm({ plan }: { plan?: Plan }) {
  const f = plan?.features;
  return (
    <form action={savePlan} className="card">
      <h2>{plan ? 'Edit plan' : 'New plan'}</h2>
      {plan ? <input type="hidden" name="id" value={plan.id} /> : null}
      <div className="grid g3">
        <label className="f"><span>Name (shown to customers)</span><input name="name" defaultValue={plan?.name} required /></label>
        <label className="f"><span>Code</span><input name="code" defaultValue={plan?.code} required pattern="[a-z0-9_\-]{2,30}" /><small>small letters, e.g. monthly</small></label>
        <label className="f"><span>Price (₹)</span><input name="price" defaultValue={plan ? String(plan.price_paise / 100) : ''} required inputMode="decimal" /></label>
        <label className="f"><span>Billing period</span>
          <select name="period_months" defaultValue={String(plan?.period_months ?? 1)}>
            <option value="1">1 month</option><option value="3">3 months</option><option value="6">6 months</option><option value="12">12 months</option>
          </select></label>
        <label className="f"><span>Daily form limit</span><input name="daily_fill_limit" type="number" min={1} defaultValue={f?.daily_fill_limit ?? ''} /><small>Empty = unlimited</small></label>
        <label className="f"><span>Sort order</span><input name="sort_order" type="number" defaultValue={plan?.sort_order ?? 0} /></label>
      </div>
      <label className="f"><span>Description (Hinglish, short)</span><input name="description" defaultValue={plan?.description || ''} /></label>
      <div className="row" style={{ gap: 18 }}>
        <label className="check"><input type="checkbox" name="fill" defaultChecked={f?.fill ?? true} /> Form fill</label>
        <label className="check"><input type="checkbox" name="capture" defaultChecked={f?.capture ?? true} /> Save on submit</label>
        <label className="check"><input type="checkbox" name="ai" defaultChecked={f?.ai ?? false} /> AI field mapping</label>
        <label className="check"><input type="checkbox" name="is_popular" defaultChecked={plan?.is_popular ?? false} /> Mark &quot;popular&quot;</label>
        <label className="check"><input type="checkbox" name="is_active" defaultChecked={plan?.is_active ?? true} /> Active (visible)</label>
      </div>
      <button className="btn">{plan ? 'Save plan' : 'Create plan'}</button>
    </form>
  );
}
