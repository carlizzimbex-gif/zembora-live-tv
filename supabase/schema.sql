-- Zembora Live TV initial schema. Apply through Supabase SQL editor/migrations.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'viewer' check (role in ('viewer','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $
begin
  insert into public.profiles (id, display_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', new.email), 'viewer')
  on conflict (id) do nothing;
  return new;
end;
$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_zembora on auth.users;
create trigger on_auth_user_created_zembora
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  media_type text not null check (media_type in ('film','program','episode','music_video','recording','other')),
  status text not null default 'draft' check (status in ('draft','uploading','processing','published','archived','failed')),
  local_archive_label text,
  provider_asset_id text,
  playback_id text,
  duration_seconds integer,
  published_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.live_streams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  status text not null default 'scheduled' check (status in ('scheduled','live','ended','archived')),
  provider_live_stream_id text,
  playback_id text,
  started_at timestamptz,
  ended_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  media_id uuid references public.media(id) on delete set null,
  live_stream_id uuid references public.live_streams(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  status text not null default 'scheduled' check (status in ('scheduled','published','cancelled')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  check (media_id is not null or live_stream_id is not null)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  media_id uuid references public.media(id) on delete cascade,
  live_stream_id uuid references public.live_streams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1500),
  created_at timestamptz not null default now(),
  check ((media_id is not null)::int + (live_stream_id is not null)::int = 1)
);

create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  media_id uuid references public.media(id) on delete cascade,
  live_stream_id uuid references public.live_streams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((media_id is not null)::int + (live_stream_id is not null)::int = 1)
);
create unique index if not exists likes_media_user_unique on public.likes(media_id,user_id) where media_id is not null;
create unique index if not exists likes_live_user_unique on public.likes(live_stream_id,user_id) where live_stream_id is not null;

create table if not exists public.promotion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  contact_name text not null,
  contact_email text,
  contact_phone text,
  promotion_type text not null,
  description text not null,
  content_url text,
  status text not null default 'pending' check (status in ('pending','reviewing','accepted','declined','completed')),
  admin_notes text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

alter table public.profiles enable row level security;
alter table public.media enable row level security;
alter table public.live_streams enable row level security;
alter table public.programs enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.promotion_requests enable row level security;

create policy "profiles readable by signed in users" on public.profiles for select to authenticated using (true);
-- Grant profile editing only on display_name, never on role.
revoke update on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;
create policy "users update own display name" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "published media visible" on public.media for select to authenticated using (status = 'published' or public.is_admin());
create policy "admins manage media" on public.media for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "live streams visible" on public.live_streams for select to authenticated using (status in ('live','ended') or public.is_admin());
create policy "admins manage live streams" on public.live_streams for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "published programs visible" on public.programs for select to authenticated using (status = 'published' or public.is_admin());
create policy "admins manage programs" on public.programs for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "viewers read comments" on public.comments;
create policy "viewers read comments" on public.comments for select to authenticated using (
  (media_id is not null and exists (select 1 from public.media m where m.id = media_id and m.status = 'published'))
  or (live_stream_id is not null and exists (select 1 from public.live_streams l where l.id = live_stream_id and l.status in ('live', 'ended')))
  or public.is_admin()
);
drop policy if exists "viewers create own comments" on public.comments;
create policy "viewers create own comments" on public.comments for insert to authenticated with check (
  user_id = auth.uid() and (
    (media_id is not null and exists (select 1 from public.media m where m.id = media_id and m.status = 'published'))
    or (live_stream_id is not null and exists (select 1 from public.live_streams l where l.id = live_stream_id and l.status = 'live'))
  )
);
create policy "admins moderate comments" on public.comments for delete to authenticated using (public.is_admin());
drop policy if exists "likes readable" on public.likes;
create policy "likes readable" on public.likes for select to authenticated using (
  (media_id is not null and exists (select 1 from public.media m where m.id = media_id and m.status = 'published'))
  or (live_stream_id is not null and exists (select 1 from public.live_streams l where l.id = live_stream_id and l.status in ('live', 'ended')))
  or public.is_admin()
);
drop policy if exists "users add own likes" on public.likes;
create policy "users add own likes" on public.likes for insert to authenticated with check (
  user_id = auth.uid() and (
    (media_id is not null and exists (select 1 from public.media m where m.id = media_id and m.status = 'published'))
    or (live_stream_id is not null and exists (select 1 from public.live_streams l where l.id = live_stream_id and l.status in ('live', 'ended')))
  )
);
create policy "users remove own likes" on public.likes for delete to authenticated using (user_id = auth.uid());
create policy "users create promotion requests" on public.promotion_requests for insert to authenticated with check (user_id = auth.uid());
create policy "users read own promotion requests" on public.promotion_requests for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "admins manage promotion requests" on public.promotion_requests for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- IMPORTANT: promote the first administrator through a trusted SQL/admin workflow.
-- After creating the owner's account, run this in the Supabase SQL editor:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOUR_ADMIN_EMAIL');
-- Never expose a public endpoint that lets a user set their own role.


-- Explicit Data API privileges for new Supabase projects (RLS still controls rows).
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.media to authenticated;
grant select, insert, update, delete on public.live_streams to authenticated;
grant select, insert, update, delete on public.programs to authenticated;
grant select, insert, delete on public.comments to authenticated;
grant select, insert, delete on public.likes to authenticated;
grant select, insert, update, delete on public.promotion_requests to authenticated;
