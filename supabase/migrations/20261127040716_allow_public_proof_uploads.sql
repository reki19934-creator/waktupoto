-- Public checkout uploads payment proofs before an admin session exists.
-- Restrict anonymous writes to the uploads/ prefix so the catalog remains
-- immutable to unauthenticated visitors.
drop policy if exists "public can upload order proofs" on storage.objects;
create policy "public can upload order proofs" on storage.objects
  for insert to anon
  with check (
    bucket_id = 'assets'
    and (storage.foldername(name))[1] = 'uploads'
  );
