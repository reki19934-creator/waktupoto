-- Only profiles explicitly promoted to 'admin' may read/write business data.
-- New accounts created through signup receive the default 'member' role.

alter table public.profiles
  add column if not exists role text not null default 'member';

-- A member must not be able to grant themselves admin rights.
revoke update on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (name, email, data, updated_at) on public.profiles to authenticated;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Business tables: admin-only.
drop policy if exists "admins manage orders" on public.orders;
create policy "admins manage orders" on public.orders
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins manage clients" on public.clients;
create policy "admins manage clients" on public.clients
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins manage expenses" on public.expenses;
create policy "admins manage expenses" on public.expenses
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins manage templates" on public.templates;
create policy "admins manage templates" on public.templates
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins manage app settings" on public.app_settings;
create policy "admins manage app settings" on public.app_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Public catalog stays readable by everyone; only admins may change it.
drop policy if exists "public can read products" on public.products;
create policy "public can read products" on public.products
  for select to anon, authenticated using (true);

drop policy if exists "admins manage products" on public.products;
create policy "admins manage products" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public can read categories" on public.categories;
create policy "public can read categories" on public.categories
  for select to anon, authenticated using (true);

drop policy if exists "admins manage categories" on public.categories;
create policy "admins manage categories" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public can read projects" on public.projects;
create policy "public can read projects" on public.projects
  for select to anon, authenticated using (true);

drop policy if exists "admins manage projects" on public.projects;
create policy "admins manage projects" on public.projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant all on public.products, public.categories, public.projects to authenticated;

-- Storage: only admins may manage catalog assets; anon uploads remain limited
-- to proof-of-payment files under uploads/.
drop policy if exists "admins upload assets" on storage.objects;
create policy "admins upload assets" on storage.objects
  for all to authenticated
  using (bucket_id = 'assets' and public.is_admin())
  with check (bucket_id = 'assets' and public.is_admin());
