'use client';
// Plan chunna, coupon lagana aur Razorpay Checkout kholna
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PlanCard } from './PlanCard';
import { rupees } from '@/lib/formsaathi/pricing';
import type { Plan } from '@/lib/formsaathi/types';

// Razorpay ka type AIVEXA ke CartDrawer mein pehle se global declare hai; yahan dobara nahi
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rzpWindow = () => window as unknown as { Razorpay?: any };

function loadRazorpay(): Promise<boolean> {
  if (rzpWindow().Razorpay) return Promise.resolve(true);
  return new Promise(res => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => res(true); s.onerror = () => res(false);
    document.body.appendChild(s);
  });
}

interface Quote { ok: boolean; base_paise: number; discount_paise: number; amount_paise: number; message?: string }

export function Checkout({ plans, actionWord, blocked }: { plans: Plan[]; actionWord: string; blocked?: string }) {
  const router = useRouter();
  const [planId, setPlanId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [q, setQ] = useState<Quote | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad' | 'warn'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const plan = plans.find(p => p.id === planId) || null;

  async function applyCoupon() {
    if (!plan) return;
    setMsg(null);
    const r = await fetch('/formsaathi/api/billing/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan_id: plan.id, coupon_code: code }) });
    const j = await r.json();
    if (!r.ok) { setMsg({ kind: 'bad', text: j.error || 'Coupon check nahi ho paaya.' }); return; }
    setQ(j);
    setMsg({ kind: j.ok ? 'ok' : 'bad', text: j.message || (j.ok ? 'Coupon laga.' : 'Coupon nahi chala.') });
  }

  async function pay() {
    if (!plan) return;
    setBusy(true); setMsg(null);
    try {
      const r = await fetch('/formsaathi/api/billing/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan_id: plan.id, coupon_code: q?.ok ? code : '' }) });
      const j = await r.json();
      if (!r.ok) { setMsg({ kind: 'bad', text: j.error || 'Payment shuru nahi ho paaya.' }); return; }
      if (j.free) { setMsg({ kind: 'ok', text: 'Plan chalu ho gaya.' }); router.refresh(); return; }
      if (!(await loadRazorpay())) { setMsg({ kind: 'bad', text: 'Razorpay nahi khul paaya. Internet check karke dobara try karein.' }); return; }
      const Rzp = rzpWindow().Razorpay;
      const rzp = new Rzp({
        key: j.key_id, order_id: j.order_id, amount: j.amount, currency: j.currency,
        name: 'FormSaathi', description: j.plan_name, prefill: j.prefill, theme: { color: '#1e3a5f' },
        handler: async (resp: Record<string, string>) => {
          setMsg({ kind: 'warn', text: 'Payment mila, plan chalu kar rahe hain…' });
          const v = await fetch('/formsaathi/api/billing/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(resp) });
          const vj = await v.json();
          setMsg(v.ok ? { kind: 'ok', text: 'Dhanyavaad! Plan chalu ho gaya. Extension mein "Status dobara check karein" dabayein.' } : { kind: 'bad', text: vj.error });
          router.refresh();
        },
        modal: { ondismiss: () => setMsg({ kind: 'warn', text: 'Payment poora nahi hua. Jab chahein dobara try karein.' }) },
      });
      rzp.on('payment.failed', (e: any) => setMsg({ kind: 'bad', text: 'Payment fail hua: ' + (e?.error?.description || 'dobara try karein') }));
      rzp.open();
      if (j.mode === 'test') setMsg({ kind: 'warn', text: 'Test mode: asli paise nahi katenge.' });
    } finally { setBusy(false); }
  }

  return (
    <div className="stack">
      {blocked ? <p className="note bad">{blocked}</p> : null}
      <div className="grid g3">
        {plans.map(p => (
          <PlanCard key={p.id} plan={p} action={
            <button className={planId === p.id ? 'btn wide' : 'btn secondary wide'} disabled={!!blocked} onClick={() => { setPlanId(p.id); setQ(null); setMsg(null); }}>
              {planId === p.id ? 'Chuna gaya' : 'Yeh plan chunein'}
            </button>} />
        ))}
      </div>
      {plan ? (
        <div className="card">
          <div className="row between">
            <div><h3>{plan.name}</h3><div className="small muted">Plan ka paisa abhi ke plan / trial ke baad wale din se gina jaayega, koi din bekaar nahi jaata.</div></div>
            <div className="right">
              {q?.ok && q.discount_paise ? <div className="small muted"><s>{rupees(q.base_paise)}</s> − {rupees(q.discount_paise)}</div> : null}
              <div className="price">{rupees(q?.ok ? q.amount_paise : plan.price_paise)}</div>
            </div>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <input style={{ maxWidth: 220 }} placeholder="Coupon code (ho to)" value={code} onChange={e => { setCode(e.target.value.toUpperCase()); setQ(null); }} />
            <button className="btn secondary" type="button" onClick={applyCoupon} disabled={!code}>Lagaayein</button>
            <span className="grow" />
            <button className="btn" type="button" onClick={pay} disabled={busy}>{busy ? 'Ruk jaayein…' : `${actionWord}: ${rupees(q?.ok ? q.amount_paise : plan.price_paise)}`}</button>
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>UPI, card, net banking: Razorpay ke surakshit page par. Card ya UPI ki details FormSaathi ke paas nahi aati.</p>
        </div>
      ) : null}
      {msg ? <p className={'note ' + msg.kind}>{msg.text}</p> : null}
    </div>
  );
}
