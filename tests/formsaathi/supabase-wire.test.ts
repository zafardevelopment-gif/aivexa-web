// Asli supabase-js / @supabase/ssr client ek nakli local server se baat karte hain.
// Jaanch: har request `formsaathi` schema ke header ke saath jaati hai, sahi key ke saath, sahi path par.
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

interface Hit { method: string; path: string; headers: IncomingMessage['headers']; body: string }
const hits: Hit[] = [];
let server: Server;

vi.mock('next/headers', () => ({
  cookies: async () => ({ getAll: () => [], set: () => {} }),
}));

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = '';
    req.on('data', c => (body += c));
    req.on('end', () => {
      hits.push({ method: req.method!, path: req.url!, headers: req.headers, body });
      res.setHeader('content-type', 'application/json');
      if (req.url!.startsWith('/auth/v1/user')) {
        res.end(JSON.stringify({ id: '11111111-1111-1111-1111-111111111111', email: 'a@b.in', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() }));
      } else res.end(req.method === 'GET' ? '[]' : '{}');
    });
  });
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
  process.env.NEXT_PUBLIC_SUPABASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-test';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key-test';
});
afterAll(() => new Promise<void>(r => server.close(() => r())));

const last = () => hits[hits.length - 1];

describe('supabase clients talk to the formsaathi schema', () => {
  test('service client: table read uses Accept-Profile formsaathi and the service key', async () => {
    const { createServiceClient } = await import('@/lib/formsaathi/supabase/admin');
    await createServiceClient().from('plans').select('*').eq('is_active', true);
    const h = last();
    expect(h.method).toBe('GET');
    expect(h.path).toMatch(/^\/rest\/v1\/plans\?select=\*&is_active=eq\.true$/);
    expect(h.headers['accept-profile']).toBe('formsaathi');
    expect(h.headers.apikey).toBe('service-key-test');
    expect(h.headers.authorization).toBe('Bearer service-key-test');
  });
  test('service client: rpc and insert use Content-Profile formsaathi', async () => {
    const { createServiceClient } = await import('@/lib/formsaathi/supabase/admin');
    const db = createServiceClient();
    await db.rpc('ensure_account_for', { p_user_id: 'u1' });
    expect(last()).toMatchObject({ method: 'POST', path: '/rest/v1/rpc/ensure_account_for' });
    expect(last().headers['content-profile']).toBe('formsaathi');
    expect(JSON.parse(last().body)).toEqual({ p_user_id: 'u1' });
    await db.from('webhook_events').insert({ id: 'e1', event: 'x', payload: {} });
    expect(last()).toMatchObject({ method: 'POST', path: '/rest/v1/webhook_events' });
    expect(last().headers['content-profile']).toBe('formsaathi');
  });
  test('anon client (extension login) uses the anon key, never the service key', async () => {
    const { createAnonClient } = await import('@/lib/formsaathi/supabase/admin');
    await createAnonClient().from('plans').select('id');
    expect(last().headers.apikey).toBe('anon-key-test');
    expect(last().headers['accept-profile']).toBe('formsaathi');
  });
  test('cookie (server) client: rpc ensure_account goes to formsaathi with the anon key', async () => {
    const { createClient } = await import('@/lib/formsaathi/supabase/server');
    const s = await createClient();
    await s.rpc('ensure_account');
    expect(last()).toMatchObject({ method: 'POST', path: '/rest/v1/rpc/ensure_account' });
    expect(last().headers['content-profile']).toBe('formsaathi');
    expect(last().headers.apikey).toBe('anon-key-test');
    expect(last().headers.authorization).not.toContain('service-key-test');
  });
  test('auth calls are not affected by the schema setting', async () => {
    const { createServiceClient } = await import('@/lib/formsaathi/supabase/admin');
    const { data } = await createServiceClient().auth.getUser('user-access-token');
    expect(data.user?.email).toBe('a@b.in');
    expect(last().path).toBe('/auth/v1/user');
    expect(last().headers.authorization).toBe('Bearer user-access-token');
    expect(last().headers['accept-profile']).toBeUndefined();
  });
});
