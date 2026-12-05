create table public.wedding_event_pages (
	id uuid primary key default gen_random_uuid(),
	slug text not null unique check (
		char_length(slug) between 1 and 100
		and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
	),
	bride_name text not null check (char_length(btrim(bride_name)) between 1 and 80),
	groom_name text not null check (char_length(btrim(groom_name)) between 1 and 80),
	cover_image text not null default '/Desain%20tanpa%20judul.png',
	drive_links jsonb not null default '[]'::jsonb check (jsonb_typeof(drive_links) = 'array'),
	is_published boolean not null default true,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index wedding_event_pages_created_at_idx
	on public.wedding_event_pages (created_at desc);

alter table public.wedding_event_pages enable row level security;

revoke all on table public.wedding_event_pages from public, anon, authenticated, service_role;
grant select on table public.wedding_event_pages to anon, authenticated;
grant insert, update, delete on table public.wedding_event_pages to authenticated;
grant select, insert, update, delete on table public.wedding_event_pages to service_role;

create policy "public can read published wedding event pages" on public.wedding_event_pages
	for select to anon, authenticated
	using (is_published);

create policy "admins manage wedding event pages" on public.wedding_event_pages
	for all to authenticated
	using ((select public.is_admin()))
	with check ((select public.is_admin()));
