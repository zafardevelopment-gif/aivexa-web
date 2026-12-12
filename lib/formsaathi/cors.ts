// Extension (chrome-extension://...) se aane wali requests ke liye CORS.
// FS_EXTENSION_ORIGINS mein extension ka origin daalein. Khaali ho to development ke liye koi bhi chrome-extension:// chalega.
import { NextResponse } from 'next/server';
import { env } from './env';

export function allowedOrigin(origin: string | null): string | null {
  if (!origin) return null;
  const list = env.extensionOrigins();
  if (list.length) return list.includes(origin) ? origin : null;
  return /^chrome-extension:\/\/[a-p]{32}$/.test(origin) && process.env.NODE_ENV !== 'production' ? origin : null;
}

export function corsHeaders(origin: string | null): Record<string, string> {
  const o = allowedOrigin(origin);
  if (!o) return {};
  return {
    'Access-Control-Allow-Origin': o,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

export function json(req: Request, body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { ...corsHeaders(req.headers.get('origin')), 'Cache-Control': 'no-store' } });
}

export function preflight(req: Request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req.headers.get('origin')) });
}
