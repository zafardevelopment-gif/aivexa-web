// Supabase jaisa chhota sa maahaul PGlite (Postgres in WASM) mein: auth schema, roles, auth.uid().
// Isse asli migration SQL, triggers aur RLS ko bina Supabase account ke test kar sakte hain.
import { PGlite } from '@electric-sql/pglite';
import { afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const STUB = `
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
  -- Supabase ka "postgres" role superuser NAHI hota (bypassrls hota hai). Migration usi jaise role se chalti hai,
  -- taaki "permission denied" wali galti yahin pakdi jaaye.
  if not exists (select 1 from pg_roles where rolname = 'fs_owner') then create role fs_owner nologin nosuperuser bypassrls createrole; end if;
end $$;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
grant anon, authenticated, service_role to fs_owner;
grant usage on schema auth to fs_owner;
grant select, references on auth.users to fs_owner;
do $$ begin execute format('grant create on database %I to fs_owner', current_database()); end $$;
`;

// FS_TEST_PG=postgres://postgres@localhost:55432/postgres ho to wahi tests asli Postgres server par chalte hain
// (har test ke liye nayi database). Warna PGlite (Postgres WASM, kuch install nahi chahiye).
const PG_URL = process.env.FS_TEST_PG;
const openClients: { end(): Promise<void> }[] = [];
afterEach(async () => { await Promise.all(openClients.splice(0).map(c => c.end().catch(() => {}))); });

/** pg.Client ko PGlite jaisa interface (query/exec/transaction), taaki tests dono par chalein */
async function realPg(): Promise<PGlite> {
  const { Client } = (await import('pg')).default as typeof import('pg');
  const admin = new Client({ connectionString: PG_URL });
  await admin.connect();
  const name = 'fs_test_' + Math.random().toString(36).slice(2, 10);
  await admin.query(`create database ${name}`);
  await admin.end();
  const u = new URL(PG_URL!); u.pathname = '/' + name;
  const c = new Client({ connectionString: u.toString() });
  await c.connect();
  openClients.push(c);
  const wrap = (q: typeof c) => ({
    query: async (sql: string, params: unknown[] = []) => ({ rows: (await q.query(sql, params as any[])).rows }),
    exec: async (sql: string) => { await q.query(sql); return []; },
  });
  const w = wrap(c);
  return {
    ...w,
    transaction: async (fn: (tx: any) => Promise<unknown>) => {
      await c.query('begin');
      try { const r = await fn(w); await c.query('commit'); return r; }
      catch (e) { await c.query('rollback'); throw e; }
    },
  } as unknown as PGlite;
}

export async function freshDb(): Promise<PGlite> {
  const db = PG_URL ? await realPg() : new PGlite();
  await db.exec(STUB);
  const dir = join(__dirname, '..', '..', 'supabase', 'formsaathi');
  await db.exec('set role fs_owner');
  for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(dir, f), 'utf8'));
  }
  await db.exec('reset role');
  // App mein supabase-js { db: { schema: 'formsaathi' } } se chalta hai; tests mein search_path se wahi
  await db.exec(`set search_path to formsaathi, public`);
  return db;
}

/** Ek user ki tarah query chalao (RLS lagta hai) */
export async function asUser<T = any>(db: PGlite, userId: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  const role = userId ? 'authenticated' : 'anon';
  return db.transaction(async tx => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? '']);
    await tx.exec(`set local role ${role}`);
    const r = await tx.query<T>(sql, params);
    return r.rows;
  });
}

export async function asService<T = any>(db: PGlite, sql: string, params: unknown[] = []): Promise<T[]> {
  return db.transaction(async tx => {
    await tx.exec(`set local role service_role`);
    const r = await tx.query<T>(sql, params);
    return r.rows;
  });
}

/** Sirf Supabase auth user (jaise AIVEXA ka koi bhi user). FormSaathi account abhi nahi. */
export async function authUser(db: PGlite, email: string, meta: Record<string, string> = {}): Promise<string> {
  const r = await db.query<{ id: string }>(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [email, JSON.stringify(meta)]);
  return r.rows[0].id;
}

/** Auth user + pehli FormSaathi login (ensure_account) = profile + trial */
export async function signUp(db: PGlite, email: string, meta: Record<string, string> = {}): Promise<string> {
  const id = await authUser(db, email, meta);
  await asUser(db, id, `select id from formsaathi.ensure_account()`);
  return id;
}
