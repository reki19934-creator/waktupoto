-- Supabase schema for Waktu Foto / photobot.
-- Each row keeps a `data` jsonb object with the exact shape the UI already uses,
-- plus a few indexed columns for querying and RLS-friendly projections.

create table if not exists public.products (
  id text primary key,
  name text not null,
  category text,
  price bigint not null default 0,
  image text,
  data jsonb not null,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id text primary key,
  slug text not null,
  label text not null,
  image text,
  data jsonb not null,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id text primary key,
  name text not null,
  category text,
  year text,
  image text,
  data jsonb not null,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  order_date date not null,
  status text not null default 'Menunggu',
  total bigint not null default 0,
  customer_phone text,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.clients (
  id text primary key,
  name text not null,
  phone text,
  phone_key text,
  email text,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id text primary key,
  expense_date date,
  title text,
  amount bigint not null default 0,
  category text,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.templates (
  id text primary key,
  type text not null,
  title text,
  is_default boolean not null default false,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text,
  email text,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id integer primary key check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists products_category_sort_idx on public.products (category, sort_order);
create index if not exists orders_status_date_idx on public.orders (status, order_date desc);
create index if not exists clients_phone_key_idx on public.clients (phone_key);
create index if not exists expenses_date_idx on public.expenses (expense_date desc);
create index if not exists templates_type_idx on public.templates (type);

-- ---------------------------------------------------------------------------
-- Data API access: explicit grants + RLS for every exposed table.
-- ---------------------------------------------------------------------------

-- Public catalog: anyone may read.
grant select on public.products, public.categories, public.projects to anon, authenticated;

alter table public.products enable row level security;
alter table public.categories enable row level security;
alter table public.projects enable row level security;

drop policy if exists "public can read products" on public.products;
create policy "public can read products" on public.products
  for select to anon, authenticated using (true);

drop policy if exists "public can read categories" on public.categories;
create policy "public can read categories" on public.categories
  for select to anon, authenticated using (true);

drop policy if exists "public can read projects" on public.projects;
create policy "public can read projects" on public.projects
  for select to anon, authenticated using (true);

-- Orders: public checkout may create a new 'Menunggu' order but cannot read any.
-- Signed-in admins have full access.
grant select, insert on public.orders to anon;
grant all on public.orders to authenticated;

alter table public.orders enable row level security;

drop policy if exists "public can create orders" on public.orders;
create policy "public can create orders" on public.orders
  for insert to anon with check (status = 'Menunggu');

drop policy if exists "admins manage orders" on public.orders;
create policy "admins manage orders" on public.orders
  for all to authenticated using (true) with check (true);

-- Clients: public checkout may add a client record, admins may read/manage.
grant insert on public.clients to anon;
grant all on public.clients to authenticated;

alter table public.clients enable row level security;

drop policy if exists "public can add clients" on public.clients;
create policy "public can add clients" on public.clients
  for insert to anon with check (true);

drop policy if exists "admins manage clients" on public.clients;
create policy "admins manage clients" on public.clients
  for all to authenticated using (true) with check (true);

-- Admin-only tables.
grant all on public.expenses, public.templates, public.app_settings to authenticated;
grant select, update on public.profiles to authenticated;

alter table public.expenses enable row level security;
alter table public.templates enable row level security;
alter table public.app_settings enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "admins manage expenses" on public.expenses;
create policy "admins manage expenses" on public.expenses
  for all to authenticated using (true) with check (true);

drop policy if exists "admins manage templates" on public.templates;
create policy "admins manage templates" on public.templates
  for all to authenticated using (true) with check (true);

drop policy if exists "admins manage app settings" on public.app_settings;
create policy "admins manage app settings" on public.app_settings
  for all to authenticated using (true) with check (true);

drop policy if exists "users manage own profile" on public.profiles;
create policy "users manage own profile" on public.profiles
  for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- Storage bucket for every image previously served from public/assets.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'assets',
  'assets',
  true,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'video/mp4']::text[]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "assets are publicly readable" on storage.objects;
create policy "assets are publicly readable" on storage.objects
  for select to public using (bucket_id = 'assets');

drop policy if exists "admins upload assets" on storage.objects;
create policy "admins upload assets" on storage.objects
  for all to authenticated using (bucket_id = 'assets') with check (bucket_id = 'assets');

-- ---------------------------------------------------------------------------
-- Create a profile row automatically when a new auth user signs up.
-- EXECUTE is revoked so this SECURITY DEFINER function is not a public RPC.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display_name text := coalesce(
    nullif(new.raw_user_meta_data ->> 'name', ''),
    split_part(new.email, '@', 1),
    'Member'
  );
begin
  insert into public.profiles (id, name, email, data)
  values (
    new.id,
    display_name,
    new.email,
    jsonb_build_object(
      'name', display_name,
      'email', new.email,
      'joinedAt', to_char(now(), 'YYYY-MM-DD')
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
