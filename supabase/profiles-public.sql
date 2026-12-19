-- Public profile discovery for authenticated users only.
-- The existing public.profiles table stays own-row-only; this view deliberately
-- omits email and runs with the view owner's privileges so RLS on the base table
-- does not hide other profiles. No select policy is added to the base table.
create or replace view public.profiles_public
with (security_invoker = false, security_barrier = true)
as
select user_id, name, age, gender, bio, looking_for, photos, updated_at
from public.profiles;

-- Do not expose this view to anonymous users.
revoke all on public.profiles_public from public, anon;
grant select on public.profiles_public to authenticated;

-- Keep profile-photos private. Authenticated users may read objects in this
-- bucket, enabling createSignedUrl() on profile photo paths. Existing write
-- policies still limit insert/update/delete to each user's own folder.
drop policy if exists profile_photos_select_signed_in on storage.objects;
create policy profile_photos_select_signed_in
on storage.objects for select to authenticated
using (bucket_id = 'profile-photos');
