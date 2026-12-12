import Link from 'next/link';
import { loadAll } from '@/lib/formsaathi/admin-data';
import { revenueStats } from '@/lib/formsaathi/stats';
import { rupees } from '@/lib/formsaathi/pricing';
import { fmtDateTime } from '@/lib/formsaathi/format';
import { paymentSettingsSummary } from '@/lib/formsaathi/payment-settings';

export default async function AdminOverview() {
  const d = await loadAll();
  const s = revenueStats(d.payments, d.subs, d.profiles, d.plans);
  const ps = await paymentSettingsSummary();
  const max = Math.max(1, ...s.months.map(m => m.paise));
  const byId = new Map(d.profiles.map(p => [p.id, p]));
  const recent = d.payments.filter(p => p.status === 'paid').slice(0, 8);
  return (
    <div className="stack">
      <div className="row between"><h1>Overview</h1>
        {ps.mode === 'test' ? <span className="badge warn">Razorpay test mode</span> : ps.mode === 'live' ? <span className="badge ok">Razorpay live</span> : <Link className="badge bad" href="/formsaathi/admin/settings">Razorpay keys set nahi</Link>}
      </div>
      <div className="grid g4">
        <div className="card stat"><div className="k">Revenue (total)</div><div className="v">{rupees(s.total_paise)}</div><div className="s">Discount diya: {rupees(s.discount_paise)}</div></div>
        <div className="card stat"><div className="k">This month</div><div className="v">{rupees(s.this_month_paise)}</div><div className="s">Last month: {rupees(s.last_month_paise)}</div></div>
        <div className="card stat"><div className="k">MRR</div><div className="v">{rupees(s.mrr_paise)}</div><div className="s">Active paid plans, per month</div></div>
        <div className="card stat"><div className="k">Trial → paid</div><div className="v">{s.trial_conversion_pct == null ? '—' : s.trial_conversion_pct + '%'}</div><div className="s">Trial khatam ya paid users mein se</div></div>
      </div>
      <div className="grid g4">
        <div className="card stat"><div className="k">Customers</div><div className="v">{s.customers}</div></div>
        <div className="card stat"><div className="k">Active</div><div className="v">{s.active}</div></div>
        <div className="card stat"><div className="k">On trial</div><div className="v">{s.trialing}</div></div>
        <div className="card stat"><div className="k">Expired / suspended</div><div className="v">{s.expired} / {s.suspended}</div></div>
      </div>
      <div className="grid g2">
        <div className="card">
          <h2>Revenue, last 6 months</h2>
          <div className="bars">
            {s.months.map(m => (
              <div className="b" key={m.key} title={rupees(m.paise)}>
                <em>{m.paise ? rupees(m.paise) : ''}</em>
                <i style={{ height: `${Math.round((m.paise / max) * 100)}%` }} />
                <span>{m.label}</span>
              </div>))}
          </div>
        </div>
        <div className="card">
          <div className="row between"><h2>Recent payments</h2><Link className="small" href="/formsaathi/admin/payments">All</Link></div>
          {recent.length ? <table><tbody>{recent.map(p => (
            <tr key={p.id}><td>{byId.get(p.user_id)?.shop_name || byId.get(p.user_id)?.email}</td><td>{rupees(p.amount_paise)}</td><td className="small muted">{fmtDateTime(p.paid_at)}</td></tr>
          ))}</tbody></table> : <p className="muted small">No payments yet.</p>}
        </div>
      </div>
    </div>
  );
}
