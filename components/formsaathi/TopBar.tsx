import Link from 'next/link';

export function Brand({ href = '/formsaathi' }: { href?: string }) {
  return (
    <Link href={href} className="brand"><span className="logo">F</span><span>FormSaathi</span></Link>
  );
}

export function TopBar({ links }: { links: React.ReactNode }) {
  return (
    <header className="topbar"><div className="in"><Brand /><nav className="fs-nav">{links}</nav></div></header>
  );
}

export function SignOut({ label = 'Logout' }: { label?: string }) {
  return (
    <form action="/formsaathi/auth/signout" method="post"><button className="btn secondary small" type="submit">{label}</button></form>
  );
}
