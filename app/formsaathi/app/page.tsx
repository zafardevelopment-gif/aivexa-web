import { requireCustomer } from '@/lib/formsaathi/auth';
import { loadAccount } from '@/lib/formsaathi/account';
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { Checkout } from '@/components/formsaathi/Checkout';
import { fmtDate, fmtDateTime } from '@/lib/formsaathi/format';
import { rupees } from '@/lib/formsaathi/pricing';
import { publicPlansAndPromos } from '@/lib/formsaathi/public';
import type { Payment } from '@/lib/formsaathi/types';

export const dynamic = 'force-dynamic';

const PAY_STATUS: Record<string, { t: string; c: string }> = {
  paid: { t: 'Ho gaya', c: 'ok' }, created: { t: 'Adhoora', c: 'grey' }, failed: { t: 'Fail', c: 'bad' }, refunded: { t: 'Refund', c: 'warn' },
};

export default async function CustomerHome({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { user, supabase } = await requireCustomer();
  const acc = await loadAccount(createServiceClient(), user.id);
  const { plans, promos, supportWhatsapp } = await publicPlansAndPromos();
  const { data: payments } = await supabase.from('payments').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20);
  if (!acc) return <p className="note bad">Account nahi mila. Logout karke dobara login karein.</p>;
  const { ent, plan, profile, sub } = acc;
  const planBy = new Map(plans.map(p => [p.id, p]));

  return (
    <div className="stack">
      {sp.welcome ? <p className="note ok">Swagat hai, {profile.full_name || ''}! Aapka free trial shuru ho gaya.</p> : null}
      {sp.pw ? <p className="note ok">Password badal gaya.</p> : null}
      {sp.err === 'admin' ? <p className="note warn">Admin page sirf admin ke liye hai.</p> : null}
      {promos.map(p => <p key={p.code} className="note ok"><b>{p.banner_text}</b> Coupon: <code>{p.code}</code></p>)}

      <div className="card">
        <div className="card-head">
          <div className="grow">
            <h2>{profile.shop_name || 'Aapka account'}</h2>
            <div className="small muted">{profile.email}</div>
          </div>
          {ent.status === 'active' ? <span className="badge ok">Plan chalu</span>
            : ent.status === 'trialing' ? <span className="badge">Free trial</span>
            : ent.status === 'suspended' ? <span className="badge bad">Band</span>
            : <span className="badge warn">Khatam</span>}
        </div>
        {ent.status === 'active' && <p><b>{plan?.name}</b> plan {fmtDate(ent.access_until)} tak chalega ({ent.days_left} din baaki).</p>}
        {ent.status === 'trialing' && <p>Free trial <b>{fmtDate(ent.access_until)}</b> tak hai ({ent.days_left} din baaki). Trial ke beech plan lenge to plan trial ke baad se shuru hoga.</p>}
        {ent.status === 'expired' && <p>Aapka {sub?.current_period_end ? 'plan' : 'free trial'} khatam ho gaya. Form bharna chalu rakhne ke liye neeche plan lein. Aapke customers ka data extension mein surakshit hai.</p>}
        {ent.status === 'suspended' && <p>Aapka account abhi band hai. {supportWhatsapp ? <>Support: WhatsApp {supportWhatsapp}</> : 'Support se baat karein.'}</p>}
      </div>

      <div className="card">
        <h2>Extension se jodein</h2>
        <ol className="small" style={{ paddingLeft: 18, margin: '6px 0 0' }}>
          <li>Chrome mein FormSaathi extension install karein.</li>
          <li>Extension ka panel kholein aur isi email aur password se login karein.</li>
          <li>Plan lene ke baad extension mein <b>Settings → Status dobara check karein</b> dabayein.</li>
        </ol>
      </div>

      <div>
        <h2 style={{ marginBottom: 12 }}>{ent.status === 'active' ? 'Plan aage badhaayein' : 'Plan chunein'}</h2>
        <Checkout plans={plans} actionWord={ent.status === 'active' ? 'Renew karein' : 'Pay karein'}
          blocked={ent.status === 'suspended' ? 'Band account par payment nahi ho sakta.' : undefined} />
      </div>

      <div className="card">
        <h2>Payment history</h2>
        {payments?.length ? (
          <div className="tablewrap"><table>
            <thead><tr><th>Tareekh</th><th>Plan</th><th>Rakam</th><th>Period</th><th>Haal</th></tr></thead>
            <tbody>{(payments as Payment[]).map(p => (
              <tr key={p.id}>
                <td>{fmtDateTime(p.paid_at || p.created_at)}</td>
                <td>{(p.plan_id && planBy.get(p.plan_id)?.name) || '—'}{p.kind === 'manual' ? ' (admin)' : ''}</td>
                <td>{rupees(p.amount_paise)}{p.discount_paise ? <span className="small muted"> ({rupees(p.discount_paise)} chhoot)</span> : null}</td>
                <td className="small">{p.period_start ? `${fmtDate(p.period_start)} – ${fmtDate(p.period_end)}` : '—'}</td>
                <td><span className={'badge ' + (PAY_STATUS[p.status]?.c || '')}>{PAY_STATUS[p.status]?.t || p.status}</span></td>
              </tr>))}
            </tbody>
          </table></div>
        ) : <p className="small muted">Abhi koi payment nahi.</p>}
      </div>
    </div>
  );
}
