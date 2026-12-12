import type { Metadata } from 'next';
import Link from 'next/link';
import { SignOut, TopBar } from '@/components/formsaathi/TopBar';
import { requireCustomer } from '@/lib/formsaathi/auth';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireCustomer();
  return (
    <>
      <TopBar links={<>
        <Link href="/formsaathi/app">Mera plan</Link>
        <Link href="/formsaathi/app/profile">Profile</Link>
        {profile.role === 'admin' ? <Link href="/formsaathi/admin">Admin</Link> : null}
        <SignOut />
      </>} />
      <main className="wrap">{children}</main>
    </>
  );
}
