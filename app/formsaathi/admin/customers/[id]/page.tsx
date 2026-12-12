import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { loadAccount } from '@/lib/formsaathi/account';
import { StatusBadge } from '@/components/formsaathi/StatusBadge';
import { Flash } from '@/components/formsaathi/Flash';
import { fmtDate, fmtDateTime } from '@/lib/formsaathi/format';
import { periodLabel, rupees } from '@/lib/formsaathi/pricing';
import type { Payment, Plan } from '@/lib/formsaathi/types';
import { endAccess, extendTrial, grantPlan, saveNote, setSuspended } from '../../actions';

export default async function CustomerDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params; const sp = await searchParams;
  const db = createServiceClient();
  const acc = await loadAccount(db, id);
  if (!acc) notFound();
  const [{ data: pays }, { data: plans }] = await Promise.all([
    db.from('payments').select('*').eq('user_id', id).order('created_at', { ascending: false }),
    db.from('plans').select('*').order('sort_order'),
  ]);
  const planBy = new Map(((plans || []) as Plan[]).map(p => [p.id, p]));
  const { profile: p, ent, sub, plan } = acc;
  return (
    <div className="stack">
      <Link className="small" href="/formsaathi/admin/customers">← Customers</Link>
      <div className="row between"><h1>{p.shop_name || p.email}</h1><StatusBadge s={ent.status} /></div>
      <Flash sp={sp} />
      <div className="grid g2">
        <div className="card">
          <h2>Details</h2>
          <table><tbody>
            <tr><td className="muted">Name</td><td>{p.full_name || '—'}</td></tr>
            <tr><td className="muted">Email</td><td>{p.email}</td></tr>
            <tr><td className="muted">Phone</td><td>{p.phone || '—'}</td></tr>
            <tr><td className="muted">City</td><td>{p.city || '—'}</td></tr>
            <tr><td className="muted">Joined</td><td>{fmtDateTime(p.created_at)}</td></tr>
            <tr><td className="muted">Trial ends</td><td>{fmtDateTime(sub?.trial_ends_at)}</td></tr>
            <tr><td className="muted">Paid until</td><td>{fmtDateTime(sub?.current_period_end)}{plan ? ` (${plan.name})` : ''}</td></tr>
            <tr><td className="muted">Extension can fill</td><td>{ent.features.fill ? 'Yes' : 'No'}{ent.features.daily_fill_limit ? `, ${ent.features.daily_fill_limit}/day` : ''}</td></tr>
          </tbody></table>
        </div>
        <div className="card stack">
          <h2>Actions</h2>
          <form action={extendTrial} className="row">
            <input type="hidden" name="user_id" value={p.id} />
            <input name="days" type="number" min={1} max={90} defaultValue={7} style={{ width: 90 }} />
            <button className="btn secondary">Extend trial (days)</button>
          </form>
          <form action={grantPlan} className="stack">
            <input type="hidden" name="user_id" value={p.id} />
            <div className="row">
              <select name="plan_id" style={{ maxWidth: 220 }}>{((plans || []) as Plan[]).map(pl => <option key={pl.id} value={pl.id}>{pl.name} ({rupees(pl.price_paise)}/{periodLabel(pl.period_months)})</option>)}</select>
              <input name="amount" placeholder="Amount received ₹ (0 = free)" style={{ maxWidth: 210 }} />
            </div>
            <div className="row"><input name="note" placeholder="Note, e.g. cash received at shop" /><button className="btn secondary">Grant plan</button></div>
          </form>
          <div className="row">
            <form action={setSuspended}><input type="hidden" name="user_id" value={p.id} /><input type="hidden" name="on" value={p.is_suspended ? '0' : '1'} />
              <button className={p.is_suspended ? 'btn secondary' : 'btn danger'}>{p.is_suspended ? 'Re-activate' : 'Suspend'}</button></form>
            <form action={endAccess}><input type="hidden" name="user_id" value={p.id} /><button className="btn danger">End access now</button></form>
          </div>
          <form action={saveNote} className="stack">
            <input type="hidden" name="user_id" value={p.id} />
            <textarea name="admin_note" rows={3} defaultValue={p.admin_note || ''} placeholder="Private admin note" />
            <div><button className="btn secondary small">Save note</button></div>
          </form>
        </div>
      </div>
      <div className="card tablewrap">
        <h2>Payments</h2>
        <table>
          <thead><tr><th>Created</th><th>Kind</th><th>Plan</th><th>Amount</th><th>Status</th><th>Period</th><th>Razorpay</th></tr></thead>
          <tbody>{((pays || []) as Payment[]).map(x => (
            <tr key={x.id}>
              <td className="small">{fmtDateTime(x.created_at)}</td><td>{x.kind}</td>
              <td>{(x.plan_id && planBy.get(x.plan_id)?.name) || '—'}</td>
              <td>{rupees(x.amount_paise)}{x.discount_paise ? <div className="small muted">−{rupees(x.discount_paise)}</div> : null}</td>
              <td>{x.status}</td>
              <td className="small">{x.period_start ? `${fmtDate(x.period_start)} – ${fmtDate(x.period_end)}` : '—'}</td>
              <td className="mono">{x.razorpay_payment_id || x.razorpay_order_id || x.note || ''}</td>
            </tr>))}
            {!pays?.length ? <tr><td colSpan={7} className="muted">No payments.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
