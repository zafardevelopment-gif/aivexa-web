import type { Coupon, Plan } from '@/lib/formsaathi/types';
import { saveCoupon } from '@/app/formsaathi/admin/actions';
import { isoToDateInput } from '@/lib/formsaathi/format';

export function CouponForm({ coupon, plans }: { coupon?: Coupon; plans: Plan[] }) {
  const val = coupon ? (coupon.discount_type === 'flat' ? String(coupon.discount_value / 100) : String(coupon.discount_value)) : '';
  return (
    <form action={saveCoupon} className="card">
      <h2>{coupon ? 'Edit promotion' : 'New promotion / coupon'}</h2>
      {coupon ? <input type="hidden" name="id" value={coupon.id} /> : null}
      <div className="grid g3">
        <label className="f"><span>Coupon code</span><input name="code" defaultValue={coupon?.code} required style={{ textTransform: 'uppercase' }} /><small>e.g. DIWALI50</small></label>
        <label className="f"><span>Discount type</span>
          <select name="discount_type" defaultValue={coupon?.discount_type || 'percent'}><option value="percent">Percent %</option><option value="flat">Flat ₹</option></select></label>
        <label className="f"><span>Discount value</span><input name="discount_value" defaultValue={val} required inputMode="decimal" /><small>Percent: 1-100. Flat: rupees.</small></label>
        <label className="f"><span>Valid from</span><input type="date" name="valid_from" defaultValue={isoToDateInput(coupon?.valid_from)} /></label>
        <label className="f"><span>Valid until (end of day, IST)</span><input type="date" name="valid_until" defaultValue={isoToDateInput(coupon?.valid_until)} /></label>
        <label className="f"><span>Max uses (total)</span><input type="number" min={1} name="max_redemptions" defaultValue={coupon?.max_redemptions ?? ''} /><small>Empty = no limit. Each customer can use a code once.</small></label>
      </div>
      <label className="f"><span>Banner text (optional)</span><input name="banner_text" maxLength={140} defaultValue={coupon?.banner_text || ''} placeholder="e.g. Diwali offer: pehle plan par 50% chhoot!" />
        <small>If filled, this promotion and its code are shown on the website and customer dashboard while valid.</small></label>
      <label className="f"><span>Internal description</span><input name="description" defaultValue={coupon?.description || ''} /></label>
      <div className="f"><span className="small" style={{ fontWeight: 600 }}>Applies to plans</span>
        <div className="row" style={{ gap: 16, marginTop: 4 }}>
          {plans.map(p => <label key={p.id} className="check"><input type="checkbox" name="plan_ids" value={p.id} defaultChecked={!!coupon?.plan_ids?.includes(p.id)} /> {p.name}</label>)}
        </div>
        <small className="muted">None ticked = all plans</small>
      </div>
      <label className="check"><input type="checkbox" name="is_active" defaultChecked={coupon?.is_active ?? true} /> Active</label>
      <button className="btn">{coupon ? 'Save' : 'Create'}</button>
    </form>
  );
}
