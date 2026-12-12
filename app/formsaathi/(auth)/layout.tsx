import type { Metadata } from 'next';
import { Brand } from '@/components/formsaathi/TopBar';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="narrow">
      <div style={{ marginBottom: 18 }}><Brand /></div>
      {children}
    </div>
  );
}
