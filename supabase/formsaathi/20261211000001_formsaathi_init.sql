-- FormSaathi: accounts, plans, coupons, trial/subscription, payments.
-- Yeh migration PEHLE SE CHAL RAHE Supabase project (jaise AIVEXA) mein chalane ke liye hai:
--   * sab kuch alag schema "formsaathi" mein: public schema ki kisi table ko chhuta nahi
--   * auth.users par koi trigger nahi: FormSaathi account pehli baar login par formsaathi.ensure_account() se banta hai
--   * sirf auth.users(id) ki taraf foreign key (user delete ho to uska FormSaathi data bhi hat jaaye)
-- Customer ka form data (citizens ki profile) yahan KABHI nahi aata; woh extension mein local rehta hai.

-- Schema pehle se ho to yeh line ruk jaayegi (galti se dobara chalane se bachav).
create schema formsaathi;
grant usage on schema formsaathi to anon, authenticated, service_role;

-- ---------- settings ----------
create table formsaathi.app_settings (
  id smallint primary key default 1 check (id = 1),
  business_name text not null default 'FormSaathi',
  trial_days int not null default 7 check (trial_days between 0 and 90),
  allow_signup boolean not null default true,
  offline_grace_hours int not null default 72 check (offline_grace_hours between 1 and 720),
  support_whatsapp text,
  updated_at timestamptz not null default now()
);
insert into formsaathi.app_settings (id) values (1);

-- Razorpay keys. Secret encrypted by the app (AES-256-GCM) before it reaches the DB.
-- RLS on + no policy = only service_role (server) can read/write.
create table formsaathi.payment_settings (
  id smallint primary key default 1 check (id = 1),
  razorpay_key_id text,
  razorpay_key_secret_enc text,
  razorpay_webhook_secret_enc text,
  updated_at timestamptz,
  updated_by uuid
);
insert into formsaathi.payment_settings (id) values (1);

-- ---------- people ----------
create table formsaathi.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  shop_name text,
  phone text,
  city text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  is_suspended boolean not null default false,
  admin_note text,
  created_at timestamptz not null default now()
);
create index profiles_role_idx on formsaathi.profiles (role);

-- ---------- catalogue ----------
create table formsaathi.plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_-]{2,30}$'),
  name text not null check (length(name) between 1 and 60),
  description text,
  price_paise int not null check (price_paise >= 0),
  period_months int not null check (period_months in (1, 3, 6, 12)),
  features jsonb not null default '{"fill": true, "capture": true, "ai": false, "daily_fill_limit": null}'::jsonb,
  is_active boolean not null default true,
  is_popular boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table formsaathi.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9_-]{3,30}$'),
  description text,
  discount_type text not null check (discount_type in ('percent', 'flat')),
  discount_value int not null check (discount_value > 0), -- percent: 1..100, flat: paise
  plan_ids uuid[], -- null = sab plans par
  valid_from timestamptz,
  valid_until timestamptz,
  max_redemptions int check (max_redemptions is null or max_redemptions > 0),
  redeemed_count int not null default 0,
  banner_text text, -- bhara ho to pricing page par promotion dikhta hai
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (discount_type <> 'percent' or discount_value <= 100)
);

-- ---------- access ----------
-- Ek user = ek row. Status yahan store nahi hota, dates se nikalta hai:
-- suspended > current_period_end > now() = active > trial_ends_at > now() = trial > expired.
create table formsaathi.subscriptions (
  user_id uuid primary key references formsaathi.profiles (id) on delete cascade,
  plan_id uuid references formsaathi.plans (id),
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table formsaathi.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references formsaathi.profiles (id) on delete cascade,
  plan_id uuid references formsaathi.plans (id),
  coupon_id uuid references formsaathi.coupons (id),
  kind text not null default 'razorpay' check (kind in ('razorpay', 'coupon_free', 'manual')),
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  base_paise int not null check (base_paise >= 0),
  discount_paise int not null default 0 check (discount_paise >= 0),
  amount_paise int not null check (amount_paise >= 0),
  currency text not null default 'INR',
  period_months int not null check (period_months > 0),
  status text not null default 'created' check (status in ('created', 'paid', 'failed', 'refunded')),
  period_start timestamptz,
  period_end timestamptz,
  note text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index payments_user_idx on formsaathi.payments (user_id, created_at desc);
create index payments_status_idx on formsaathi.payments (status, paid_at desc);

create table formsaathi.coupon_redemptions (
  coupon_id uuid not null references formsaathi.coupons (id) on delete cascade,
  user_id uuid not null references formsaathi.profiles (id) on delete cascade,
  payment_id uuid references formsaathi.payments (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (coupon_id, user_id)
);

-- Razorpay webhook ek event kai baar bhej sakta hai: id se dobara-process rokna
create table formsaathi.webhook_events (
  id text primary key,
  event text not null,
  received_at timestamptz not null default now(),
  payload jsonb
);

-- ---------- helpers ----------
create or replace function formsaathi.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from formsaathi.profiles where id = auth.uid() and role = 'admin');
$$;

-- FormSaathi account (profile + trial) banana. auth.users par trigger NAHI hai, taaki AIVEXA ke
-- baaki users par asar na pade. Pehli baar FormSaathi mein login / email confirm par app yeh bulata hai.
-- Pehle se account ho to wahi lautata hai (dobara trial nahi milta).
create or replace function formsaathi.ensure_account_for(p_user_id uuid)
returns formsaathi.profiles language plpgsql security definer set search_path = '' as $$
declare
  s formsaathi.app_settings;
  p formsaathi.profiles;
  u record;
begin
  if p_user_id is null then
    raise exception 'not_authenticated';
  end if;
  select * into p from formsaathi.profiles where id = p_user_id;
  if found then
    return p;
  end if;
  select * into s from formsaathi.app_settings where id = 1;
  if s.allow_signup is false then
    raise exception 'signup_closed';
  end if;
  select email, raw_user_meta_data into u from auth.users where id = p_user_id;
  if not found then
    raise exception 'user_not_found';
  end if;
  insert into formsaathi.profiles (id, email, full_name, shop_name, phone, city)
  values (
    p_user_id, coalesce(u.email, ''),
    left(u.raw_user_meta_data ->> 'full_name', 80),
    left(u.raw_user_meta_data ->> 'shop_name', 80),
    left(u.raw_user_meta_data ->> 'phone', 15),
    left(u.raw_user_meta_data ->> 'city', 60)
  )
  on conflict (id) do nothing;
  insert into formsaathi.subscriptions (user_id, trial_ends_at)
  values (p_user_id, now() + make_interval(days => coalesce(s.trial_days, 7)))
  on conflict (user_id) do nothing;
  select * into p from formsaathi.profiles where id = p_user_id;
  return p;
end;
$$;

-- Logged-in user apne liye bulata hai (website / app)
create or replace function formsaathi.ensure_account()
returns formsaathi.profiles language sql security definer set search_path = '' as $$
  select * from formsaathi.ensure_account_for(auth.uid());
$$;

-- Payment paid hone par: ek hi baar period badhao (Razorpay webhook aur browser verify dono yahi bulaate hain).
-- Naya period = (abhi, chal raha period, trial ka ant) mein se jo sabse baad ho, wahan se.
create or replace function formsaathi.fs_apply_payment(p_order_id text, p_payment_id text, p_amount_paise int)
returns formsaathi.payments language plpgsql security definer set search_path = '' as $$
declare
  p formsaathi.payments;
begin
  select * into p from formsaathi.payments where razorpay_order_id = p_order_id for update;
  if not found then
    raise exception 'payment_not_found';
  end if;
  if p.status = 'paid' then
    return p; -- pehle hi ho chuka
  end if;
  if p_amount_paise is not null and p_amount_paise <> p.amount_paise then
    raise exception 'amount_mismatch';
  end if;
  return formsaathi.fs_activate_payment(p.id, p_payment_id);
end;
$$;

-- Payment row ko paid karke subscription aage badhana (Razorpay, 100% coupon, ya admin manual)
create or replace function formsaathi.fs_activate_payment(p_payment_id uuid, p_rzp_payment_id text)
returns formsaathi.payments language plpgsql security definer set search_path = '' as $$
declare
  p formsaathi.payments;
  s formsaathi.subscriptions;
  start_at timestamptz;
begin
  select * into p from formsaathi.payments where id = p_payment_id for update;
  if not found then
    raise exception 'payment_not_found';
  end if;
  if p.status = 'paid' then
    return p;
  end if;
  select * into s from formsaathi.subscriptions where user_id = p.user_id for update;
  if not found then
    insert into formsaathi.subscriptions (user_id) values (p.user_id) returning * into s;
  end if;
  start_at := greatest(now(), coalesce(s.current_period_end, now()), coalesce(s.trial_ends_at, now()));
  update formsaathi.payments
     set status = 'paid',
         razorpay_payment_id = coalesce(p_rzp_payment_id, razorpay_payment_id),
         paid_at = now(),
         period_start = start_at,
         period_end = start_at + make_interval(months => p.period_months)
   where id = p.id
   returning * into p;
  update formsaathi.subscriptions
     set plan_id = coalesce(p.plan_id, plan_id),
         current_period_end = p.period_end,
         updated_at = now()
   where user_id = p.user_id;
  if p.coupon_id is not null then
    insert into formsaathi.coupon_redemptions (coupon_id, user_id, payment_id)
    values (p.coupon_id, p.user_id, p.id)
    on conflict do nothing;
    update formsaathi.coupons set redeemed_count = redeemed_count + 1 where id = p.coupon_id;
  end if;
  return p;
end;
$$;

-- Pricing page ke liye: chalu promotions ka sirf code + banner (baaki coupon details chhupi)
create or replace function formsaathi.fs_public_promotions()
returns table (code text, banner_text text, valid_until timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.code, c.banner_text, c.valid_until
    from formsaathi.coupons c
   where c.is_active
     and c.banner_text is not null and c.banner_text <> ''
     and (c.valid_from is null or c.valid_from <= now())
     and (c.valid_until is null or c.valid_until > now())
     and (c.max_redemptions is null or c.redeemed_count < c.max_redemptions)
   order by c.created_at desc
   limit 3;
$$;

revoke all on function formsaathi.fs_apply_payment(text, text, int) from public, anon, authenticated;
revoke all on function formsaathi.fs_activate_payment(uuid, text) from public, anon, authenticated;
revoke all on function formsaathi.ensure_account_for(uuid) from public, anon, authenticated;
revoke all on function formsaathi.ensure_account() from public, anon;
grant execute on function formsaathi.ensure_account_for(uuid) to service_role;
grant execute on function formsaathi.ensure_account() to authenticated;
grant execute on function formsaathi.fs_apply_payment(text, text, int) to service_role;
grant execute on function formsaathi.fs_activate_payment(uuid, text) to service_role;
grant execute on function formsaathi.fs_public_promotions() to anon, authenticated;
grant execute on function formsaathi.is_admin() to anon, authenticated;

-- ---------- table permissions (RLS ke saath; naye schema mein Supabase apne aap grant nahi deta) ----------
grant select on all tables in schema formsaathi to anon;
grant select, insert, update, delete on all tables in schema formsaathi to authenticated;
grant all on all tables in schema formsaathi to service_role;
-- Aage Claude Code jo nayi tables/functions banaye, unhe bhi yahi grant apne aap milein
alter default privileges in schema formsaathi grant select on tables to anon;
alter default privileges in schema formsaathi grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema formsaathi grant all on tables to service_role;
alter default privileges in schema formsaathi grant usage, select on sequences to authenticated, service_role;

-- ---------- Row Level Security ----------
alter table formsaathi.app_settings enable row level security;
alter table formsaathi.payment_settings enable row level security;
alter table formsaathi.profiles enable row level security;
alter table formsaathi.plans enable row level security;
alter table formsaathi.coupons enable row level security;
alter table formsaathi.subscriptions enable row level security;
alter table formsaathi.payments enable row level security;
alter table formsaathi.coupon_redemptions enable row level security;
alter table formsaathi.webhook_events enable row level security;

-- payment_settings + webhook_events: koi policy nahi (sirf server ka service_role)
revoke all on formsaathi.payment_settings from anon, authenticated;
revoke all on formsaathi.webhook_events from anon, authenticated;

create policy "settings readable" on formsaathi.app_settings for select using (true);
create policy "settings admin update" on formsaathi.app_settings for update using (formsaathi.is_admin()) with check (formsaathi.is_admin());

create policy "own profile or admin" on formsaathi.profiles for select using (id = auth.uid() or formsaathi.is_admin());
create policy "update own profile" on formsaathi.profiles for update using (id = auth.uid()) with check (id = auth.uid());
-- user apna role / suspend khud nahi badal sakta: sirf yeh columns
revoke update on formsaathi.profiles from anon, authenticated;
grant update (full_name, shop_name, phone, city) on formsaathi.profiles to authenticated;

create policy "active plans public" on formsaathi.plans for select using (is_active or formsaathi.is_admin());
create policy "admin writes plans" on formsaathi.plans for all using (formsaathi.is_admin()) with check (formsaathi.is_admin());

create policy "admin reads coupons" on formsaathi.coupons for select using (formsaathi.is_admin());
create policy "admin writes coupons" on formsaathi.coupons for all using (formsaathi.is_admin()) with check (formsaathi.is_admin());

create policy "own subscription or admin" on formsaathi.subscriptions for select using (user_id = auth.uid() or formsaathi.is_admin());
create policy "own payments or admin" on formsaathi.payments for select using (user_id = auth.uid() or formsaathi.is_admin());
create policy "admin reads redemptions" on formsaathi.coupon_redemptions for select using (formsaathi.is_admin());

-- ---------- starter plans (admin panel se badal sakte hain) ----------
insert into formsaathi.plans (code, name, description, price_paise, period_months, features, is_popular, sort_order) values
  ('monthly', 'Monthly', 'Har mahine', 29900, 1, '{"fill": true, "capture": true, "ai": true, "daily_fill_limit": null}', false, 1),
  ('quarterly', '3 Mahine', '3 mahine ek saath, thoda sasta', 79900, 3, '{"fill": true, "capture": true, "ai": true, "daily_fill_limit": null}', true, 2),
  ('yearly', 'Saal bhar', '12 mahine, sabse sasta', 249900, 12, '{"fill": true, "capture": true, "ai": true, "daily_fill_limit": null}', false, 3);

-- Supabase Data API (PostgREST) ko naya schema turant dikhe
notify pgrst, 'reload schema';
