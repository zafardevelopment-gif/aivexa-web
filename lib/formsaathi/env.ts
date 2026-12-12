// Env ko ek jagah se padhna. Missing ho to saaf Hinglish error.
function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} set nahi hai (.env.local dekhein)`);
  return v;
}
/** Saari FormSaathi tables is schema mein hain (AIVEXA ke public schema se alag) */
export const FS_SCHEMA = 'formsaathi' as const;

export const env = {
  supabaseUrl: () => need('NEXT_PUBLIC_SUPABASE_URL'),
  supabaseAnonKey: () => need('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
  serviceRoleKey: () => need('SUPABASE_SERVICE_ROLE_KEY'),
  /** FormSaathi ka base URL, /formsaathi tak (jaise https://www.aivexallp.com/formsaathi) */
  siteUrl: () =>
    (process.env.FS_SITE_URL ||
      `${(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')}/formsaathi`
    ).replace(/\/$/, ''),
  /** Live (asli paise) keys tabhi maani jaati hain jab yeh "true" ho */
  allowLivePayments: () => process.env.FS_ALLOW_LIVE_PAYMENTS === 'true',
  extensionOrigins: () => (process.env.FS_EXTENSION_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
};
