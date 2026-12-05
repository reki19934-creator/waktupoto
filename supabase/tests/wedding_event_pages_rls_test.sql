BEGIN;
SELECT plan(23);

INSERT INTO public.wedding_event_pages (id, slug, bride_name, groom_name, drive_links, is_published)
VALUES
	(
		'00000000-0000-4000-8000-000000000101',
		'published-couple',
		'Siti',
		'Andi',
		'[]'::jsonb,
		true
	),
	(
		'00000000-0000-4000-8000-000000000102',
		'draft-couple',
		'Ayu',
		'Budi',
		'[]'::jsonb,
		false
	);

SELECT ok(has_table_privilege('anon', 'public.wedding_event_pages', 'SELECT'), 'anon can read event pages');
SELECT ok(NOT has_table_privilege('anon', 'public.wedding_event_pages', 'INSERT'), 'anon cannot insert event pages');
SELECT ok(NOT has_table_privilege('anon', 'public.wedding_event_pages', 'UPDATE'), 'anon cannot update event pages');
SELECT ok(NOT has_table_privilege('anon', 'public.wedding_event_pages', 'DELETE'), 'anon cannot delete event pages');
SELECT ok(has_table_privilege('authenticated', 'public.wedding_event_pages', 'SELECT'), 'authenticated can read event pages');
SELECT ok(has_table_privilege('authenticated', 'public.wedding_event_pages', 'INSERT'), 'authenticated has insert grant for RLS to control');
SELECT ok(has_table_privilege('authenticated', 'public.wedding_event_pages', 'UPDATE'), 'authenticated has update grant for RLS to control');
SELECT ok(has_table_privilege('authenticated', 'public.wedding_event_pages', 'DELETE'), 'authenticated has delete grant for RLS to control');

SET LOCAL ROLE anon;
SELECT results_eq(
	$$SELECT slug FROM public.wedding_event_pages WHERE id = '00000000-0000-4000-8000-000000000101'$$,
	ARRAY['published-couple']::text[],
	'anon can read a published event page'
);
SELECT is_empty(
	$$SELECT id FROM public.wedding_event_pages WHERE id = '00000000-0000-4000-8000-000000000102'$$,
	'anon cannot read an unpublished event page'
);
SELECT throws_ok(
	$$INSERT INTO public.wedding_event_pages (slug, bride_name, groom_name) VALUES ('anon-couple', 'Anon', 'User')$$,
	'42501', NULL, 'anon cannot insert event pages'
);
SELECT is_empty(
	$$UPDATE public.wedding_event_pages SET bride_name = 'Changed by anon' WHERE id = '00000000-0000-4000-8000-000000000101' RETURNING id$$,
	'anon cannot update event pages'
);
SELECT results_eq(
	$$SELECT bride_name FROM public.wedding_event_pages WHERE id = '00000000-0000-4000-8000-000000000101'$$,
	ARRAY['Siti']::text[],
	'anon update leaves the event page unchanged'
);
SELECT is_empty(
	$$DELETE FROM public.wedding_event_pages WHERE id = '00000000-0000-4000-8000-000000000101' RETURNING id$$,
	'anon cannot delete event pages'
);
SELECT results_eq(
	$$SELECT bride_name FROM public.wedding_event_pages WHERE id = '00000000-0000-4000-8000-000000000101'$$,
	ARRAY['Siti']::text[],
	'anon delete leaves the event page unchanged'
);

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT results_eq(
	$$SELECT slug FROM public.wedding_event_pages WHERE id = '00000000-0000-4000-8000-000000000101'$$,
	ARRAY['published-couple']::text[],
	'signed-in non-admin can read a published event page'
);
SELECT is_empty(
	$$SELECT id FROM public.wedding_event_pages WHERE id = '00000000-0000-4000-8000-000000000102'$$,
	'signed-in non-admin cannot read an unpublished event page'
);
SELECT throws_ok(
	$$INSERT INTO public.wedding_event_pages (slug, bride_name, groom_name) VALUES ('member-couple', 'Member', 'User')$$,
	'42501', NULL, 'signed-in non-admin cannot insert event pages'
);
SELECT is_empty(
	$$UPDATE public.wedding_event_pages SET bride_name = 'Changed by member' WHERE id = '00000000-0000-4000-8000-000000000101' RETURNING id$$,
	'signed-in non-admin cannot update event pages'
);
SELECT results_eq(
	$$SELECT bride_name FROM public.wedding_event_pages WHERE id = '00000000-0000-4000-8000-000000000101'$$,
	ARRAY['Siti']::text[],
	'member update leaves the event page unchanged'
);
SELECT is_empty(
	$$DELETE FROM public.wedding_event_pages WHERE id = '00000000-0000-4000-8000-000000000101' RETURNING id$$,
	'signed-in non-admin cannot delete event pages'
);
SELECT results_eq(
	$$SELECT bride_name FROM public.wedding_event_pages WHERE id = '00000000-0000-4000-8000-000000000101'$$,
	ARRAY['Siti']::text[],
	'member delete leaves the event page unchanged'
);

RESET ROLE;
SELECT ok(
	EXISTS (
		SELECT 1 FROM pg_policies
		WHERE schemaname = 'public'
			AND tablename = 'wedding_event_pages'
			AND policyname = 'admins manage wedding event pages'
			AND cmd = 'ALL'
	),
	'an admin-only management policy exists'
);

SELECT * FROM finish();
ROLLBACK;