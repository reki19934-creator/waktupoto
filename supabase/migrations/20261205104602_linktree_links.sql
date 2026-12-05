create table if not exists public.linktree_links (
	id uuid primary key default gen_random_uuid(),
	title text not null check (char_length(btrim(title)) between 1 and 80),
	url text not null check (url ~* '^https?://'),
	description text not null default '' check (char_length(description) <= 160),
	is_active boolean not null default true,
	sort_order integer not null default 0,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index if not exists linktree_links_order_idx
	on public.linktree_links (sort_order, id);

alter table public.linktree_links enable row level security;

revoke all on table public.linktree_links from public, anon, authenticated, service_role;
grant select on table public.linktree_links to anon;
grant select, insert, update, delete on table public.linktree_links to authenticated;
grant select, insert, update, delete on table public.linktree_links to service_role;

drop policy if exists "public can read active linktree links" on public.linktree_links;
create policy "public can read active linktree links" on public.linktree_links
	for select to anon
	using (is_active);

drop policy if exists "authenticated can read active linktree links" on public.linktree_links;
create policy "authenticated can read active linktree links" on public.linktree_links
	for select to authenticated
	using (is_active);

drop policy if exists "admins manage linktree links" on public.linktree_links;
create policy "admins manage linktree links" on public.linktree_links
	for all to authenticated
	using ((select public.is_admin()))
	with check ((select public.is_admin()));

insert into public.linktree_links (id, title, url, description, is_active, sort_order)
values
	(
		'00000000-0000-4000-8000-000000000001',
		'Website & PL',
		'https://bywaktupoto.netlify.app/',
		'Lihat layanan dan informasi Waktu Foto.',
		true,
		0
	),
	(
		'00000000-0000-4000-8000-000000000002',
		'WhatsApp Admin',
		'https://wa.me/62895406181407',
		'Hubungi admin untuk pertanyaan dan pemesanan.',
		true,
		1
	)
on conflict (id) do nothing;
