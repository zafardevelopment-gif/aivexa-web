import Link from 'next/link';
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { CouponForm } from '@/components/formsaathi/CouponForm';
import { Flash } from '@/components/formsaathi/Flash';
import { fmtDate } from '@/lib/formsaathi/format';
import { rupees } from '@/lib/formsaathi/pricing';
import type { Coupon, Plan } from '@/lib/formsaathi/types';

function state(c: Coupon): [string, string] {
  const now = Date.now();
  if (!c.is_active) return ['Off', 'grey'];
  if (c.valid_from && Date.parse(c.valid_from) > now) return ['Scheduled', ''];
  if (c.valid_until && Date.parse(c.valid_until) <= now) return ['Expired', 'warn'];
  if (c.max_redemptions != null && c.redeemed_count >= c.max_redemptions) return ['Used up', 'warn'];
  return ['Live', 'ok'];
}

export default async function Coupons({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const db = createServiceClient();
  const [{ data: cs }, { data: ps }] = await Promise.all([db.from('coupons').select('*').order('created_at', { ascending: false }), db.from('plans').select('*').order('sort_order')]);
  const coupons = (cs || []) as Coupon[]; const plans = (ps || []) as Plan[];
  const planName = new Map(plans.map(p => [p.id, p.name]));
  return (
    <div className="stack">
      <h1>Promotions</h1>
      <Flash sp={sp} />
      <div className="card tablewrap">
        <table>
          <thead><tr><th>Code</th><th>Discount</th><th>Plans</th><th>Dates</th><th>Used</th><th>Status</th><th /></tr></thead>
          <tbody>
            {coupons.map(c => { const [t, k] = state(c); return (
              <tr key={c.id}>
                <td><b className="mono">{c.code}</b>{c.banner_text ? <div className="small muted">Banner: {c.banner_text}</div> : null}</td>
                <td>{c.discount_type === 'percent' ? `${c.discount_value}%` : rupees(c.discount_value)}</td>
                <td className="small">{c.plan_ids?.length ? c.plan_ids.map(id => planName.get(id) || '?').join(', ') : 'All'}</td>
                <td className="small">{fmtDate(c.valid_from)} – {fmtDate(c.valid_until)}</td>
                <td>{c.redeemed_count}{c.max_redemptions ? ` / ${c.max_redemptions}` : ''}</td>
                <td><span className={'badge ' + k}>{t}</span></td>
                <td className="right"><Link className="btn secondary small" href={`/formsaathi/admin/coupons/${c.id}`}>Edit</Link></td>
              </tr>); })}
            {!coupons.length ? <tr><td colSpan={7} className="muted">No promotions yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <CouponForm plans={plans} />
    </div>
  );
}
