import { LoginForm } from '@/components/formsaathi/AuthForms';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; err?: string }> }) {
  const sp = await searchParams;
  const notice = sp.err === 'link' ? 'Link purana ho gaya ya pehle use ho chuka. Dobara login karein ya naya link mangwayein.' : undefined;
  return <LoginForm next={sp.next} notice={notice} />;
}
