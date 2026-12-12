import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createServiceClient } from '@/lib/formsaathi/supabase/admin';
import { CouponForm } from '@/components/formsaathi/CouponForm';
import { Flash } from '@/components/formsaathi/Flash';
import { deleteCoupon } from '../../actions';
import type { Coupon, Plan } from '@/lib/formsaathi/types';

export default async function EditCoupon({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params; const sp = await searchParams;
  const db = createServiceClient();
  const [{ data: c }, { data: ps }] = await Promise.all([db.from('coupons').select('*').eq('id', id).maybeSingle<Coupon>(), db.from('plans').select('*').order('sort_order')]);
  if (!c) notFound();
  return (
    <div className="stack">
      <Link className="small" href="/formsaathi/admin/coupons">← Promotions</Link>
      <Flash sp={sp} />
      <CouponForm coupon={c} plans={(ps || []) as Plan[]} />
      <form action={deleteCoupon}><input type="hidden" name="id" value={c.id} /><button className="btn danger">Delete</button>
        <span className="small muted"> If it was used, it is switched off instead.</span></form>
    </div>
  );
}
