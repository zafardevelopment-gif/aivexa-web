import type { Metadata } from 'next';
import Link from 'next/link';
import { Brand, SignOut } from '@/components/formsaathi/TopBar';
import { requireAdmin } from '@/lib/formsaathi/auth';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireAdmin();
  return (
    <div className="shell">
      <aside className="side">
        <Brand href="/formsaathi/admin" />
        <div className="sep">Business</div>
        <Link className="item" href="/formsaathi/admin">Overview</Link>
        <Link className="item" href="/formsaathi/admin/customers">Customers</Link>
        <Link className="item" href="/formsaathi/admin/payments">Payments</Link>
        <div className="sep">Catalogue</div>
        <Link className="item" href="/formsaathi/admin/plans">Plans</Link>
        <Link className="item" href="/formsaathi/admin/coupons">Promotions</Link>
        <div className="sep">System</div>
        <Link className="item" href="/formsaathi/admin/settings">Settings &amp; Razorpay</Link>
        <div style={{ margin: '24px 12px 0', fontSize: 12 }}>
          <div style={{ color: '#8aa1bd', marginBottom: 6 }}>{profile.email}</div>
          <SignOut />
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
