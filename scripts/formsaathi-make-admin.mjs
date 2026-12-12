// Pehla admin banana: npm run formsaathi:make-admin -- aapka@email.com
// Pehle us email se FormSaathi mein ek baar login kar lein (AIVEXA wala account bhi chalega). Yeh script .env.local se Supabase service key padhti hai.
import { readFileSync, existsSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

if (existsSync('.env.local')) {
  for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const email = (process.argv[2] || '').trim().toLowerCase();
if (!email) { console.error('Istemal: npm run formsaathi:make-admin -- aapka@email.com'); process.exit(1); }
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('.env.local mein NEXT_PUBLIC_SUPABASE_URL aur SUPABASE_SERVICE_ROLE_KEY chahiye'); process.exit(1); }
const db = createClient(url, key, { db: { schema: 'formsaathi' }, auth: { persistSession: false } });
const { data, error } = await db.from('profiles').update({ role: 'admin' }).eq('email', email).select('id, email');
if (error) { console.error('Error:', error.message); process.exit(1); }
if (!data?.length) { console.error('Is email ka FormSaathi account nahi mila. Pehle is email se FormSaathi mein ek baar login karein.'); process.exit(1); }
console.log(`${email} ab admin hai. /formsaathi/admin kholein.`);
