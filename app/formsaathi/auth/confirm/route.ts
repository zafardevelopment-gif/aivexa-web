// Email confirm / password reset link yahan aata hai
import { type EmailOtpType } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/formsaathi/supabase/server';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token_hash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const nextRaw = url.searchParams.get('next') || '/formsaathi/app';
  const next = nextRaw.startsWith('/') && !nextRaw.startsWith('//') ? nextRaw : '/formsaathi/app';
  const code = url.searchParams.get('code');
  if (code) {
    // PKCE wala link (Supabase ka default email template)
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) { await supabase.rpc('ensure_account'); return NextResponse.redirect(new URL(next, url.origin)); }
  }
  if (token_hash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error) {
      if (type !== 'recovery') await supabase.rpc('ensure_account');
      return NextResponse.redirect(new URL(type === 'recovery' ? '/formsaathi/reset-password' : next, url.origin));
    }
  }
  return NextResponse.redirect(new URL('/formsaathi/login?err=link', url.origin));
}
