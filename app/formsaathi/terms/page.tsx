import { TopBar } from '@/components/formsaathi/TopBar';
import Link from 'next/link';

// DRAFT: lawyer / CA se padhwa kar badlein. Yeh sirf shuruaati dhaancha hai.
export default function Terms() {
  return (
    <>
      <TopBar links={<Link href="/formsaathi/login">Login</Link>} />
      <main className="wrap stack" style={{ maxWidth: 760 }}>
        <h1>Niyam aur privacy (draft)</h1>
        <p className="note warn">Yeh page abhi draft hai. Live karne se pehle apne hisaab se badlein.</p>
        <h2>Hum kya rakhte hain</h2>
        <p>Aapka naam, dukaan ka naam, mobile, email, plan aur payment ka record. Payment Razorpay se hota hai; card ya UPI ki details hamare paas nahi aati.</p>
        <h2>Hum kya nahi rakhte</h2>
        <p>Aapke customers ki details (naam, pata, Aadhaar ke aakhri ank waghaira) FormSaathi extension mein aapke computer par hi rehti hain, PIN se lock. Woh hamare server par nahi aati.</p>
        <h2>Free trial aur plan</h2>
        <p>Naye account par free trial milta hai. Trial ya plan khatam hone par form bharna ruk jaata hai, par aapka data aur backup aapke paas rehta hai. Plan ka paisa jis period ke liye diya, us period tak chalta hai.</p>
        <h2>Aapki zimmedari</h2>
        <p>Customer ki anumati se hi uski details save karein. Form Submit karne se pehle sab details khud check karein. Captcha, OTP aur declaration aap khud bharte hain.</p>
      </main>
    </>
  );
}
