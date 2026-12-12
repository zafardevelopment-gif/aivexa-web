// supabase-js jaisa chhota nakli client jo asli SQL PGlite par chalata hai (service_role ki tarah).
// Isse API routes ka code asli migration ke saath test hota hai, bina Supabase account ke.
import type { PGlite } from '@electric-sql/pglite';

type Row = Record<string, any>;
interface Res { data: any; error: { message: string } | null; count?: number | null }

class Q implements PromiseLike<Res> {
  private op: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private cols = '*';
  private where: [string, string, unknown][] = [];
  private payload: Row | Row[] | null = null;
  private orderBy: string | null = null;
  private lim: number | null = null;
  private mode: 'many' | 'single' | 'maybe' = 'many';
  private returning = false;
  private countOnly = false;
  constructor(private db: PGlite, private table: string) {}
  select(cols = '*', opts?: { count?: string; head?: boolean }) {
    if (this.op === 'select') this.cols = cols; else this.returning = true;
    if (opts?.head) this.countOnly = true;
    return this;
  }
  insert(v: Row | Row[]) { this.op = 'insert'; this.payload = v; return this; }
  update(v: Row) { this.op = 'update'; this.payload = v; return this; }
  delete() { this.op = 'delete'; return this; }
  eq(c: string, v: unknown) { this.where.push([c, '=', v]); return this; }
  order(c: string, o?: { ascending?: boolean }) { this.orderBy = `${c} ${o?.ascending === false ? 'desc' : 'asc'}`; return this; }
  limit(n: number) { this.lim = n; return this; }
  single() { this.mode = 'single'; return this; }
  maybeSingle() { this.mode = 'maybe'; return this; }
  private val(v: unknown) { return v !== null && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v; }
  async run(): Promise<Res> {
    const params: unknown[] = [];
    const p = (v: unknown) => { params.push(this.val(v)); return `$${params.length}`; };
    const whereSql = this.where.length ? ' where ' + this.where.map(([c, o, v]) => `${c} ${o} ${p(v)}`).join(' and ') : '';
    let sql = '';
    const t = `formsaathi.${this.table}`;
    if (this.op === 'select') {
      sql = this.countOnly ? `select count(*)::int as n from ${t}${whereSql}` : `select ${this.cols} from ${t}${whereSql}${this.orderBy ? ' order by ' + this.orderBy : ''}${this.lim ? ' limit ' + this.lim : ''}`;
    } else if (this.op === 'insert') {
      const rows = ([] as Row[]).concat(this.payload as Row);
      const keys = Object.keys(rows[0]);
      sql = `insert into ${t} (${keys.join(',')}) values ${rows.map(r => '(' + keys.map(k => p(r[k])).join(',') + ')').join(',')} returning *`;
    } else if (this.op === 'update') {
      const sets = Object.entries(this.payload as Row).map(([k, v]) => `${k} = ${p(v)}`).join(', ');
      sql = `update ${t} set ${sets}${whereSql} returning *`;
    } else {
      sql = `delete from ${t}${whereSql} returning *`;
    }
    try {
      const r = await this.db.transaction(async tx => { await tx.exec('set local role service_role'); return tx.query<Row>(sql, params); });
      if (this.countOnly) return { data: null, error: null, count: r.rows[0].n };
      const rows = r.rows;
      if (this.op !== 'select' && !this.returning && this.mode === 'many') return { data: null, error: null };
      if (this.mode === 'single') return rows.length === 1 ? { data: rows[0], error: null } : { data: null, error: { message: 'not single' } };
      if (this.mode === 'maybe') return { data: rows[0] ?? null, error: null };
      return { data: rows, error: null };
    } catch (e) {
      return { data: null, error: { message: String((e as Error).message) } };
    }
  }
  then<A = Res, B = never>(ok?: ((v: Res) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return this.run().then(ok, bad);
  }
}

export interface FakeAuth {
  users: Map<string, { id: string; email: string; password: string }>;
  tokens: Map<string, string>; // access token -> user id
}

export function fakeClient(db: PGlite, auth: FakeAuth, cookieUser: () => string | null = () => null) {
  return {
    from: (t: string) => new Q(db, t),
    async rpc(fn: string, args: Record<string, unknown>) {
      const keys = Object.keys(args);
      const sql = `select * from formsaathi.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')})`;
      try {
        const r = await db.transaction(async tx => { await tx.exec('set local role service_role'); return tx.query<Row>(sql, keys.map(k => args[k])); });
        return { data: r.rows.length === 1 ? r.rows[0] : r.rows, error: null };
      } catch (e) { return { data: null, error: { message: String((e as Error).message) } }; }
    },
    auth: {
      async getUser(token?: string) {
        const id = token ? auth.tokens.get(token) : cookieUser();
        const u = id ? [...auth.users.values()].find(x => x.id === id) : null;
        return u ? { data: { user: { id: u.id, email: u.email } }, error: null } : { data: { user: null }, error: { message: 'no user' } };
      },
      async signInWithPassword({ email, password }: { email: string; password: string }) {
        const u = auth.users.get(email);
        if (!u || u.password !== password) return { data: { user: null, session: null }, error: { message: 'Invalid login credentials' } };
        const at = 'at_' + Math.random().toString(36).slice(2);
        auth.tokens.set(at, u.id);
        return { data: { user: { id: u.id, email }, session: { access_token: at, refresh_token: 'rt_' + u.id, expires_at: 1 } }, error: null };
      },
      async refreshSession({ refresh_token }: { refresh_token: string }) {
        const id = refresh_token.replace(/^rt_/, '');
        const u = [...auth.users.values()].find(x => x.id === id);
        if (!u) return { data: { user: null, session: null }, error: { message: 'bad' } };
        const at = 'at_' + Math.random().toString(36).slice(2);
        auth.tokens.set(at, u.id);
        return { data: { user: { id: u.id, email: u.email }, session: { access_token: at, refresh_token, expires_at: 1 } }, error: null };
      },
    },
  };
}
