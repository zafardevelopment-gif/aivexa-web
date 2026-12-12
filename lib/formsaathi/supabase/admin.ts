// SIRF server par: service_role key RLS ko bypass karti hai. Kabhi client component mein import na karein.
import { createClient } from '@supabase/supabase-js';
import { env, FS_SCHEMA } from '../env';

export function createServiceClient() {
  if (typeof window !== 'undefined') throw new Error('service client browser mein nahi chal sakta');
  return createClient(env.supabaseUrl(), env.serviceRoleKey(), { db: { schema: FS_SCHEMA }, auth: { persistSession: false, autoRefreshToken: false } });
}

/** Bina cookie wala anon client (extension ke login/refresh ke liye) */
export function createAnonClient() {
  return createClient(env.supabaseUrl(), env.supabaseAnonKey(), { db: { schema: FS_SCHEMA }, auth: { persistSession: false, autoRefreshToken: false } });
}
