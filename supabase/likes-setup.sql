-- Likes and mutual matches. Paste into the GuyFax Supabase SQL Editor and press Run.
create table if not exists public.likes (
  liker uuid not null references auth.users(id) on delete cascade,
  liked uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (liker, liked),
  check (liker <> liked)
);
alter table public.likes enable row level security;
revoke all on public.likes from anon, authenticated;
grant select on public.likes to authenticated;
drop policy if exists likes_select_own on public.likes;
create policy likes_select_own on public.likes for select to authenticated using (auth.uid() = liker);

-- Saves a like and returns true only when the other person already liked you.
create or replace function public.like_profile(target uuid) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or target is null or target = auth.uid() then return false; end if;
  if not exists (select 1 from public.profiles where user_id = target) then return false; end if;
  insert into public.likes (liker, liked) values (auth.uid(), target) on conflict do nothing;
  return exists (select 1 from public.likes where liker = target and liked = auth.uid());
end $$;
revoke all on function public.like_profile(uuid) from public, anon;
grant execute on function public.like_profile(uuid) to authenticated;
