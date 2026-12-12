# FormSaathi (aivexallp.com/formsaathi)

FormSaathi ka server part AIVEXA ke andar `/formsaathi` par chalta hai. Database AIVEXA ke Supabase (aivexa stack) mein alag schema `formsaathi` mein hai. `public` schema aur `auth.users` par koi trigger nahi.

## Kahan kya hai

| Cheez | Jagah |
|---|---|
| Pages (landing, login, signup, customer, admin, terms) | `app/formsaathi/**` |
| Extension API | `app/formsaathi/api/ext/{login,refresh,licence}` |
| Billing API + Razorpay webhook | `app/formsaathi/api/billing/*`, `app/formsaathi/api/razorpay/webhook` |
| Logic | `lib/formsaathi/*` |
| Components | `components/formsaathi/*` |
| CSS (sirf `.fs-root` ke andar) | `app/formsaathi/formsaathi.css` |
| Login check (sirf `/formsaathi/...` par) | `middleware.ts` |
| Database migration | `supabase/formsaathi/20261211000001_formsaathi_init.sql` |
| Tests | `tests/formsaathi/*` (`npm run test:formsaathi`) |

## URLs

- Landing: `https://www.aivexallp.com/formsaathi`
- Customer: `/formsaathi/app`, admin: `/formsaathi/admin`
- Extension ka server address (`apiUrl`): `https://www.aivexallp.com/formsaathi`
- Razorpay webhook: `https://www.aivexallp.com/formsaathi/api/razorpay/webhook`
- Email link: `https://www.aivexallp.com/formsaathi/auth/confirm`

## Server env (`/var/www/aivexa-web/.env.local`)

Pehle se hain: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`.

Naye (sab `FS_` se shuru, taaki AIVEXA ke baaki env se na takrayein):

- `FS_SETTINGS_ENCRYPTION_KEY`: `npm run formsaathi:secret-key`
- `FS_LICENCE_PRIVATE_KEY`: `npm run formsaathi:licence-keys` (public key extension build mein jaati hai). Yeh joda hamesha ke liye rakhein; badla to sab operators extension se logout ho jayenge.
- `FS_ALLOW_LIVE_PAYMENTS=false` (test mode)
- `FS_EXTENSION_ORIGINS=chrome-extension://<extension id>` (id pata chalne ke baad)
- `FS_SITE_URL` (optional; default `NEXT_PUBLIC_SITE_URL` + `/formsaathi`)

## Pehla admin

Apne email se `/formsaathi/login` par ek baar login karein, phir server par:
`npm run formsaathi:make-admin -- aapka@email.com`

## Jo abhi nahi hota (jaan-boojhkar)

- Har payment ek period ke liye (Orders API); auto-renew nahi.
- Refund se access apne aap band nahi hota (admin "Access ended now" kar sakta hai).
- Ek insaan alag-alag email se kai trial le sakta hai.
- `/formsaathi/terms` abhi draft hai.
