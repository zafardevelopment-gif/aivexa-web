'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { forgotAction, loginAction, resetAction, signupAction, type FormState } from '@/app/formsaathi/(auth)/actions';

function Msg({ s }: { s: FormState }) {
  if (s.error) return <p className="note bad" role="alert">{s.error}</p>;
  if (s.ok) return <p className="note ok" role="status">{s.ok}</p>;
  return null;
}

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [s, act, pending] = useActionState(loginAction, {});
  return (
    <form action={act} className="card stack">
      <div><h1>Login karein</h1><p className="muted small">FormSaathi account mein</p></div>
      {notice ? <p className="note warn">{notice}</p> : null}
      <input type="hidden" name="next" value={next || ''} />
      <label className="f"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>
      <label className="f"><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>
      <Msg s={s} />
      <button className="btn wide" disabled={pending}>{pending ? 'Ruk jaayein…' : 'Login'}</button>
      <div className="row between small"><Link href="/formsaathi/forgot-password">Password bhool gaye?</Link><Link href="/formsaathi/signup">Naya account banayein</Link></div>
    </form>
  );
}

export function SignupForm({ trialDays }: { trialDays: number }) {
  const [s, act, pending] = useActionState(signupAction, {});
  if (s.ok) return <div className="card stack"><h1>Bas ek kadam aur</h1><Msg s={s} /><Link className="btn secondary" href="/formsaathi/login">Login page</Link></div>;
  return (
    <form action={act} className="card stack">
      <div><h1>Naya account</h1><p className="muted small">{trialDays} din free trial. Card ya UPI abhi nahi chahiye.</p></div>
      <label className="f"><span>Aapka naam</span><input name="full_name" required autoComplete="name" /></label>
      <label className="f"><span>Dukaan / cyber cafe ka naam</span><input name="shop_name" required /></label>
      <div className="grid g2">
        <label className="f"><span>Mobile</span><input name="phone" inputMode="numeric" maxLength={14} required autoComplete="tel" /></label>
        <label className="f"><span>Shahar / gaon</span><input name="city" /></label>
      </div>
      <label className="f"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
      <label className="f"><span>Password</span><input name="password" type="password" minLength={8} required autoComplete="new-password" /><small>Kam se kam 8 akshar</small></label>
      <label className="check"><input type="checkbox" name="agree" value="1" /> <span>Maine <Link href="/formsaathi/terms" target="_blank">niyam aur privacy</Link> padh liye hain</span></label>
      <Msg s={s} />
      <button className="btn wide" disabled={pending}>{pending ? 'Ban raha hai…' : 'Account banayein'}</button>
      <p className="small muted">Pehle se account hai? <Link href="/formsaathi/login">Login karein</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const [s, act, pending] = useActionState(forgotAction, {});
  return (
    <form action={act} className="card stack">
      <div><h1>Password bhool gaye</h1><p className="muted small">Email par naya password banane ka link aayega.</p></div>
      <label className="f"><span>Email</span><input name="email" type="email" required /></label>
      <Msg s={s} />
      <button className="btn wide" disabled={pending}>Link bhejein</button>
      <Link className="small" href="/formsaathi/login">Wapas login</Link>
    </form>
  );
}

export function ResetForm() {
  const [s, act, pending] = useActionState(resetAction, {});
  return (
    <form action={act} className="card stack">
      <h1>Naya password</h1>
      <label className="f"><span>Naya password</span><input name="password" type="password" minLength={8} required autoComplete="new-password" /></label>
      <label className="f"><span>Dobara</span><input name="password2" type="password" minLength={8} required autoComplete="new-password" /></label>
      <Msg s={s} />
      <button className="btn wide" disabled={pending}>Password badlein</button>
    </form>
  );
}
