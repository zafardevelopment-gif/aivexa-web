import Link from 'next/link';
import { TopBar } from '@/components/formsaathi/TopBar';
import { PlanCard } from '@/components/formsaathi/PlanCard';
import { publicPlansAndPromos } from '@/lib/formsaathi/public';
import { fmtDate } from '@/lib/formsaathi/format';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const { plans, promos, trialDays } = await publicPlansAndPromos();
  return (
    <>
      <TopBar links={<><Link href="/formsaathi/login">Login</Link><Link className="btn small" href="/formsaathi/signup">Free trial shuru karein</Link></>} />
      <main className="wrap">
        {promos.map(p => (
          <div key={p.code} className="note ok" style={{ marginBottom: 10 }}>
            <b>{p.banner_text}</b> Coupon: <code>{p.code}</code>{p.valid_until ? <> · {fmtDate(p.valid_until)} tak</> : null}
          </div>
        ))}
        <section className="fs-hero">
          <h1>Sarkari portal ka form, ek click mein bhara hua</h1>
          <p>Cyber cafe aur CSC ke liye Chrome extension. Customer ki details ek baar save karein, phir har portal par form khud bhar jaata hai. Captcha, OTP aur Submit aap khud karte hain.</p>
          <div className="row" style={{ marginTop: 18 }}>
            <Link className="btn" href="/formsaathi/signup">{trialDays} din free trial</Link>
            <span className="small muted">Card ya UPI ki zaroorat nahi</span>
          </div>
        </section>
        <h2 style={{ margin: '24px 0 14px' }}>Plan</h2>
        <div className="grid g3">
          {plans.map(p => <PlanCard key={p.id} plan={p} action={<Link className={p.is_popular ? 'btn wide' : 'btn secondary wide'} href="/formsaathi/signup">Trial se shuru karein</Link>} />)}
        </div>
        <p className="foot">FormSaathi · AIVEXA LLP · <Link href="/formsaathi/terms">Niyam aur privacy</Link></p>
      </main>
    </>
  );
}
