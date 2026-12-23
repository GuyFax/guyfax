-- GuyFax: prompts, block, report, disputes, matches and chat. Run once, after likes-setup.sql.
begin;
create table if not exists public.blocks (
  blocker uuid not null references auth.users(id) on delete cascade,
  blocked uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked), check (blocker <> blocked));
alter table public.blocks enable row level security;
revoke all on public.blocks from anon, authenticated;
grant select, insert, delete on public.blocks to authenticated;
drop policy if exists blocks_own on public.blocks;
create policy blocks_own on public.blocks for all to authenticated using (auth.uid() = blocker) with check (auth.uid() = blocker);

create or replace function public.is_blocked(other uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.blocks where (blocker = auth.uid() and blocked = other) or (blocker = other and blocked = auth.uid()));
$$;
create or replace function public.is_match(other uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.likes a join public.likes b on b.liker = a.liked and b.liked = a.liker
                 where a.liker = auth.uid() and a.liked = other) and not public.is_blocked(other);
$$;

-- Hide blocked people from each other everywhere profiles are listed.
do $$
declare v text := rtrim(pg_get_viewdef('public.profiles_public'::regclass, true), '; ');
begin
  if position('is_blocked' in v) = 0 then
    execute format('create or replace view public.profiles_public as select q.* from (%s) q where not public.is_blocked(q.user_id)', v);
  end if;
end $$;

create or replace function public.like_profile(target uuid) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or target is null or target = auth.uid() or public.is_blocked(target) then return false; end if;
  if not exists (select 1 from public.profiles where user_id = target) then return false; end if;
  insert into public.likes (liker, liked) values (auth.uid(), target) on conflict do nothing;
  return public.is_match(target);
end $$;

create or replace function public.my_matches() returns table (user_id uuid, name text, photos text[])
language sql stable security definer set search_path = public, pg_temp as $$
  select p.user_id, p.name::text, p.photos from public.likes a
  join public.likes b on b.liker = a.liked and b.liked = a.liker
  join public.profiles p on p.user_id = a.liked
  where a.liker = auth.uid() and not public.is_blocked(a.liked)
  order by greatest(a.created_at, b.created_at) desc;
$$;
create or replace function public.my_blocks() returns table (user_id uuid, name text)
language sql stable security definer set search_path = public, pg_temp as $$
  select b.blocked, coalesce(p.name::text, 'Member') from public.blocks b
  left join public.profiles p on p.user_id = b.blocked where b.blocker = auth.uid();
$$;

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  sender uuid not null default auth.uid() references auth.users(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now());
create index if not exists messages_pair on public.messages (sender, recipient, id);
alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant select on public.messages to authenticated;
grant insert (recipient, body) on public.messages to authenticated;
drop policy if exists messages_read on public.messages;
create policy messages_read on public.messages for select to authenticated
  using ((auth.uid() = sender and not public.is_blocked(recipient)) or (auth.uid() = recipient and not public.is_blocked(sender)));
drop policy if exists messages_send on public.messages;
create policy messages_send on public.messages for insert to authenticated
  with check (auth.uid() = sender and public.is_match(recipient));

create table if not exists public.profile_prompts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  prompts jsonb not null default '{}' check (jsonb_typeof(prompts) = 'object' and length(prompts::text) <= 2000));
alter table public.profile_prompts enable row level security;
revoke all on public.profile_prompts from anon, authenticated;
grant select, insert, update on public.profile_prompts to authenticated;
drop policy if exists prompts_read on public.profile_prompts;
create policy prompts_read on public.profile_prompts for select to authenticated using (not public.is_blocked(user_id));
drop policy if exists prompts_insert on public.profile_prompts;
create policy prompts_insert on public.profile_prompts for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists prompts_update on public.profile_prompts;
create policy prompts_update on public.profile_prompts for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Reports and disputes: people can send them; only you can read them (Table Editor).
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references auth.users(id) on delete set null,
  reported uuid not null,
  reason text not null check (length(reason) between 1 and 80),
  details text not null default '' check (length(details) <= 1000),
  created_at timestamptz not null default now());
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
grant insert (reported, reason, details) on public.reports to authenticated;
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated with check (auth.uid() = reporter);

create table if not exists public.disputes (
  id bigint generated always as identity primary key,
  contact_email text not null check (length(contact_email) between 5 and 200 and position('@' in contact_email) > 1),
  profile_name text not null check (length(profile_name) between 1 and 120),
  request text not null check (request in ('Remove the profile', 'Correct information', 'Dispute a review')),
  details text not null check (length(details) between 10 and 2000),
  created_at timestamptz not null default now());
alter table public.disputes enable row level security;
revoke all on public.disputes from anon, authenticated;
grant insert (contact_email, profile_name, request, details) on public.disputes to anon, authenticated;
drop policy if exists disputes_insert on public.disputes;
create policy disputes_insert on public.disputes for insert to anon, authenticated with check (true);

revoke all on function public.is_blocked(uuid), public.is_match(uuid), public.like_profile(uuid), public.my_matches(), public.my_blocks() from public, anon;
grant execute on function public.is_blocked(uuid), public.is_match(uuid), public.like_profile(uuid), public.my_matches(), public.my_blocks() to authenticated;
commit;
