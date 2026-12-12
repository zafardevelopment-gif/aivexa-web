import Link from 'next/link';
import { customerRows, loadAll } from '@/lib/formsaathi/admin-data';
import { StatusBadge } from '@/components/formsaathi/StatusBadge';
import { fmtDate } from '@/lib/formsaathi/format';
import { rupees } from '@/lib/formsaathi/pricing';

export default async function Customers({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const q = (sp.q || '').trim().toLowerCase();
  const status = sp.status || 'all';
  let rows = customerRows(await loadAll());
  if (q) rows = rows.filter(r => [r.profile.email, r.profile.full_name, r.profile.shop_name, r.profile.phone, r.profile.city].some(v => (v || '').toLowerCase().includes(q)));
  if (status !== 'all') rows = rows.filter(r => r.ent.status === status);
  return (
    <div className="stack">
      <h1>Customers</h1>
      <form className="row" method="get">
        <input name="q" defaultValue={sp.q || ''} placeholder="Search name, shop, email, phone, city" style={{ maxWidth: 340 }} />
        <select name="status" defaultValue={status} style={{ maxWidth: 170 }}>
          <option value="all">All statuses</option><option value="trialing">Trial</option><option value="active">Active</option>
          <option value="expired">Expired</option><option value="suspended">Suspended</option>
        </select>
        <button className="btn secondary">Filter</button>
        <span className="small muted">{rows.length} shown</span>
      </form>
      <div className="card tablewrap">
        <table>
          <thead><tr><th>Shop / name</th><th>Contact</th><th>Status</th><th>Plan</th><th>Access until</th><th>Paid total</th><th>Joined</th></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.profile.id}>
                <td><Link href={`/formsaathi/admin/customers/${r.profile.id}`}><b>{r.profile.shop_name || '(no shop name)'}</b></Link><div className="small muted">{r.profile.full_name}{r.profile.city ? ' · ' + r.profile.city : ''}</div></td>
                <td className="small">{r.profile.email}<div className="muted">{r.profile.phone}</div></td>
                <td><StatusBadge s={r.ent.status} />{r.ent.status === 'trialing' || r.ent.status === 'active' ? <div className="small muted">{r.ent.days_left} days left</div> : null}</td>
                <td>{r.ent.status === 'active' ? r.plan?.name : '—'}</td>
                <td className="small">{fmtDate(r.ent.access_until)}</td>
                <td>{rupees(r.paid_paise)}</td>
                <td className="small">{fmtDate(r.profile.created_at)}</td>
              </tr>))}
            {!rows.length ? <tr><td colSpan={7} className="muted">No customers match.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
