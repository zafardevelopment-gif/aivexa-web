// Server components / route handlers / server actions: user ki cookie wala client (RLS lagta hai)
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { env, FS_SCHEMA } from '../env';

export async function createClient() {
  const store = await cookies();
  return createServerClient(env.supabaseUrl(), env.supabaseAnonKey(), {
    db: { schema: FS_SCHEMA },
    cookies: {
      getAll: () => store.getAll(),
      setAll: list => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* server component: middleware refresh karega */ }
      },
    },
  });
}
