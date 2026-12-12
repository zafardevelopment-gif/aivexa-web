import Link from 'next/link';
import { loadAll } from '@/lib/formsaathi/admin-data';
import { fmtDateTime } from '@/lib/formsaathi/format';
import { rupees } from '@/lib/formsaathi/pricing';

export default async function Payments({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const d = await loadAll();
  const status = sp.status || 'paid';
  const rows = d.payments.filter(p => status === 'all' || p.status === status);
  const prof = new Map(d.profiles.map(p => [p.id, p]));
  const plan = new Map(d.plans.map(p => [p.id, p]));
  const total = rows.filter(r => r.status === 'paid').reduce((a, r) => a + r.amount_paise, 0);
  return (
    <div className="stack">
      <h1>Payments</h1>
      <form className="row" method="get">
        <select name="status" defaultValue={status} style={{ maxWidth: 180 }}>
          <option value="paid">Paid</option><option value="created">Started, not paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option><option value="all">All</option>
        </select>
        <button className="btn secondary">Filter</button>
        <span className="small muted">{rows.length} rows · paid total {rupees(total)}</span>
      </form>
      <div className="card tablewrap">
        <table>
          <thead><tr><th>Date</th><th>Customer</th><th>Plan</th><th>Amount</th><th>Discount</th><th>Kind</th><th>Status</th><th>Razorpay ID</th></tr></thead>
          <tbody>{rows.map(p => (
            <tr key={p.id}>
              <td className="small">{fmtDateTime(p.paid_at || p.created_at)}</td>
              <td><Link href={`/formsaathi/admin/customers/${p.user_id}`}>{prof.get(p.user_id)?.shop_name || prof.get(p.user_id)?.email}</Link></td>
              <td>{(p.plan_id && plan.get(p.plan_id)?.name) || '—'}</td>
              <td>{rupees(p.amount_paise)}</td><td>{p.discount_paise ? rupees(p.discount_paise) : '—'}</td>
              <td>{p.kind}</td><td>{p.status}</td>
              <td className="mono">{p.razorpay_payment_id || p.razorpay_order_id || ''}</td>
            </tr>))}
            {!rows.length ? <tr><td colSpan={8} className="muted">Nothing here.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
