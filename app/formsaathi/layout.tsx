import type { Metadata } from 'next';
import './formsaathi.css';

export const metadata: Metadata = {
  title: { default: 'FormSaathi', template: '%s | FormSaathi' },
  description: 'Cyber cafe aur CSC operators ke liye form bharne ka saathi',
};

// FormSaathi ke saare pages is wrapper ke andar; CSS sirf .fs-root par lagti hai
export default function FormSaathiLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="fs-root" lang="hi" style={{ minHeight: '100vh' }}>
      {children}
    </div>
  );
}
