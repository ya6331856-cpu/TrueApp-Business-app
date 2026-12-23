-- TrueApp Business: profiles, stories, blocks and per-user chat deletion.
-- Applied to the TrueApp Business Supabase project on 2026-12-23.

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint user_blocks_pkey primary key (blocker_id, blocked_user_id),
  constraint user_blocks_not_self check (blocker_id <> blocked_user_id)
);
create table if not exists public.conversation_hides (
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint conversation_hides_pkey primary key (user_id, conversation_id)
);
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_url text not null,
  media_type text not null check (media_type in ('image','video')),
  caption text check (caption is null or char_length(caption) <= 300),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);
create table if not exists public.story_views (
  story_id uuid not null references public.stories(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  constraint story_views_pkey primary key (story_id, viewer_id)
);
create index if not exists stories_active_created_idx on public.stories (expires_at, created_at desc);
create index if not exists stories_user_created_idx on public.stories (user_id, created_at desc);
create index if not exists story_views_viewer_idx on public.story_views (viewer_id);

alter table public.user_blocks enable row level security;
alter table public.conversation_hides enable row level security;
alter table public.stories enable row level security;
alter table public.story_views enable row level security;

drop policy if exists profiles_read_own on public.profiles;
drop policy if exists profiles_read_authenticated on public.profiles;
create policy profiles_read_authenticated on public.profiles for select to authenticated using (true);
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = (select auth.uid()));

drop policy if exists user_blocks_read_participants on public.user_blocks;
create policy user_blocks_read_participants on public.user_blocks for select to authenticated
  using (blocker_id = (select auth.uid()) or blocked_user_id = (select auth.uid()));
drop policy if exists user_blocks_create_own on public.user_blocks;
create policy user_blocks_create_own on public.user_blocks for insert to authenticated
  with check (blocker_id = (select auth.uid()) and blocker_id <> blocked_user_id);
drop policy if exists user_blocks_remove_own on public.user_blocks;
create policy user_blocks_remove_own on public.user_blocks for delete to authenticated
  using (blocker_id = (select auth.uid()));

drop policy if exists conversation_hides_read_own on public.conversation_hides;
create policy conversation_hides_read_own on public.conversation_hides for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists conversation_hides_insert_own on public.conversation_hides;
create policy conversation_hides_insert_own on public.conversation_hides for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists conversation_hides_delete_own on public.conversation_hides;
create policy conversation_hides_delete_own on public.conversation_hides for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists stories_read_active on public.stories;
create policy stories_read_active on public.stories for select to authenticated using (
  expires_at > now() and not exists (
    select 1 from public.user_blocks ub
    where (ub.blocker_id = (select auth.uid()) and ub.blocked_user_id = stories.user_id)
       or (ub.blocker_id = stories.user_id and ub.blocked_user_id = (select auth.uid()))
  )
);
drop policy if exists stories_insert_own on public.stories;
create policy stories_insert_own on public.stories for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists stories_delete_own on public.stories;
create policy stories_delete_own on public.stories for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists story_views_read_participant on public.story_views;
create policy story_views_read_participant on public.story_views for select to authenticated using (
  viewer_id = (select auth.uid()) or exists (
    select 1 from public.stories s where s.id = story_views.story_id and s.user_id = (select auth.uid())
  )
);
drop policy if exists story_views_insert_own on public.story_views;
create policy story_views_insert_own on public.story_views for insert to authenticated with check (
  viewer_id = (select auth.uid()) and exists (
    select 1 from public.stories s where s.id = story_views.story_id and s.expires_at > now()
  )
);

drop policy if exists messages_participant_send on public.messages;
create policy messages_participant_send on public.messages for insert to authenticated with check (
  sender_id = (select auth.uid()) and exists (
    select 1 from public.conversations c join public.businesses b on b.id = c.business_id
    where c.id = messages.conversation_id and c.status = 'open'
      and (c.created_by = (select auth.uid()) or b.owner_id = (select auth.uid()))
      and not exists (
        select 1 from public.user_blocks ub
        where (ub.blocker_id = (select auth.uid()) and ub.blocked_user_id = case when c.created_by = (select auth.uid()) then b.owner_id else c.created_by end)
           or (ub.blocker_id = case when c.created_by = (select auth.uid()) then b.owner_id else c.created_by end and ub.blocked_user_id = (select auth.uid()))
      )
  )
);

update storage.buckets
set allowed_mime_types = array['image/jpeg','image/png','image/webp','video/mp4'],
    file_size_limit = 20971520
where id = 'business-assets';
