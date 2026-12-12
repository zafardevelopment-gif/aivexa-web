import Link from 'next/link';
import { requireCustomer } from '@/lib/formsaathi/auth';
import { updateProfile } from '../actions';

export default async function ProfilePage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { profile } = await requireCustomer();
  return (
    <form action={updateProfile} className="card stack" style={{ maxWidth: 520 }}>
      <h2>Profile</h2>
      {sp.ok ? <p className="note ok">Save ho gaya.</p> : null}
      {sp.err === 'phone' ? <p className="note bad">Sahi 10 ank ka mobile daalein.</p> : null}
      <label className="f"><span>Email</span><input value={profile.email} disabled /></label>
      <label className="f"><span>Aapka naam</span><input name="full_name" defaultValue={profile.full_name || ''} /></label>
      <label className="f"><span>Dukaan ka naam</span><input name="shop_name" defaultValue={profile.shop_name || ''} /></label>
      <label className="f"><span>Mobile</span><input name="phone" defaultValue={profile.phone || ''} inputMode="numeric" /></label>
      <label className="f"><span>Shahar / gaon</span><input name="city" defaultValue={profile.city || ''} /></label>
      <div className="row"><button className="btn">Save karein</button><Link href="/formsaathi/forgot-password" className="small">Password badlein</Link></div>
    </form>
  );
}
