import { NextResponse } from 'next/server';
import { createClient } from '@/lib/formsaathi/supabase/server';

export async function POST(req: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL('/formsaathi/login', req.url), { status: 303 });
}
