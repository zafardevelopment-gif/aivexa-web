import { periodLabel, rupees } from '@/lib/formsaathi/pricing';
import type { Plan } from '@/lib/formsaathi/types';

export function featureLines(p: Plan): string[] {
  const f = p.features;
  const out: string[] = [];
  if (f.fill) out.push(f.daily_fill_limit ? `Roz ${f.daily_fill_limit} form tak bharein` : 'Unlimited form bharna');
  if (f.capture) out.push('Submit par customer details save');
  if (f.ai) out.push('AI se naye form ki fields samajhna');
  out.push('Data aapke computer par, PIN se lock');
  return out;
}

export function PlanCard({ plan, action }: { plan: Plan; action?: React.ReactNode }) {
  const perMonth = plan.period_months > 1 ? Math.round(plan.price_paise / plan.period_months / 100) * 100 : null;
  return (
    <div className={'card plan' + (plan.is_popular ? ' pop' : '')}>
      {plan.is_popular ? <span className="tag">Sabse pasand</span> : null}
      <h3>{plan.name}</h3>
      <div className="price">{rupees(plan.price_paise)} <small>/ {periodLabel(plan.period_months)}</small></div>
      {perMonth ? <div className="small muted">yaani {rupees(perMonth)} mahina</div> : <div className="small muted">&nbsp;</div>}
      {plan.description ? <p className="small muted" style={{ marginTop: 8 }}>{plan.description}</p> : null}
      <ul>{featureLines(plan).map(l => <li key={l}>{l}</li>)}</ul>
      {action}
    </div>
  );
}
