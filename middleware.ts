// Sirf FormSaathi ke pages ke liye: Supabase session taaza karna, aur
// /formsaathi/app, /formsaathi/admin ko login ke peeche rakhna.
// AIVEXA ke baaki pages par yeh chalta hi nahi (neeche matcher dekhein).
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: list => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  const p = request.nextUrl.pathname;
  if (!user && (p.startsWith('/formsaathi/app') || p.startsWith('/formsaathi/admin'))) {
    const to = request.nextUrl.clone();
    to.pathname = '/formsaathi/login';
    to.search = `?next=${encodeURIComponent(p)}`;
    return NextResponse.redirect(to);
  }
  return response;
}

export const config = {
  matcher: [
    '/formsaathi/app/:path*',
    '/formsaathi/admin/:path*',
    '/formsaathi/login',
    '/formsaathi/signup',
    '/formsaathi/reset-password',
  ],
};
