-- ============================================================
-- QuestAcademic — Initial Schema Migration
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ─── PROFILES ────────────────────────────────────────────────
-- Extends Supabase auth.users with RPG data
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  full_name    text not null default '',
  avatar_url   text,
  current_level integer not null default 1,
  total_xp     integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

-- ─── CAMPAIGNS ───────────────────────────────────────────────
create table if not exists public.campaigns (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  course_name  text not null,
  course_code  text not null default '',
  description  text not null default '',
  total_quests integer not null default 0,
  completed_quests integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index idx_campaigns_user_id on public.campaigns(user_id);

create trigger campaigns_updated_at
  before update on public.campaigns
  for each row execute procedure public.set_updated_at();

-- ─── QUESTS ──────────────────────────────────────────────────
create type public.quest_type_enum as enum ('assignment', 'exam', 'reading', 'project', 'quiz');
create type public.quest_status_enum as enum ('locked', 'available', 'completed');

create table if not exists public.quests (
  id           uuid primary key default gen_random_uuid(),
  campaign_id  uuid not null references public.campaigns(id) on delete cascade,
  title        text not null,
  quest_type   public.quest_type_enum not null default 'assignment',
  description  text not null default '',
  due_date     date,
  xp_reward    integer not null default 100,
  status       public.quest_status_enum not null default 'locked',
  order_index  integer not null default 0,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index idx_quests_campaign_id on public.quests(campaign_id);
create index idx_quests_status on public.quests(status);

create trigger quests_updated_at
  before update on public.quests
  for each row execute procedure public.set_updated_at();

-- ─── XP LEVEL FORMULA ────────────────────────────────────────
-- Level = floor(1 + sqrt(total_xp / 100))
-- Level 1: 0 XP, Level 2: 100 XP, Level 5: 1600 XP, Level 10: 8100 XP
create or replace function public.xp_to_level(xp integer)
returns integer language sql immutable as $$
  select greatest(1, floor(1 + sqrt(xp::numeric / 100))::integer);
$$;

-- ─── COMPLETE QUEST FUNCTION ─────────────────────────────────
-- Called when a user marks a quest complete. Handles:
-- 1. Setting quest status + completed_at
-- 2. Unlocking the next quest in sequence
-- 3. Awarding XP to the profile
-- 4. Updating campaign completed_quests count
create or replace function public.complete_quest(
  p_quest_id  uuid,
  p_user_id   uuid
)
returns jsonb language plpgsql security definer as $$
declare
  v_quest        public.quests%rowtype;
  v_campaign     public.campaigns%rowtype;
  v_next_quest   public.quests%rowtype;
  v_new_xp       integer;
  v_new_level    integer;
  v_old_level    integer;
  v_leveled_up   boolean := false;
begin
  -- Fetch and validate quest
  select * into v_quest from public.quests where id = p_quest_id;
  if not found then
    raise exception 'Quest not found';
  end if;

  -- Validate ownership via campaign
  select * into v_campaign
    from public.campaigns
    where id = v_quest.campaign_id and user_id = p_user_id;
  if not found then
    raise exception 'Unauthorized';
  end if;

  -- Idempotency check
  if v_quest.status = 'completed' then
    return jsonb_build_object('already_completed', true);
  end if;

  if v_quest.status = 'locked' then
    raise exception 'Quest is still locked';
  end if;

  -- 1. Mark quest complete
  update public.quests
    set status = 'completed', completed_at = now()
    where id = p_quest_id;

  -- 2. Unlock next quest
  select * into v_next_quest
    from public.quests
    where campaign_id = v_quest.campaign_id
      and order_index = v_quest.order_index + 1
      and status = 'locked';

  if found then
    update public.quests
      set status = 'available'
      where id = v_next_quest.id;
  end if;

  -- 3. Award XP
  select total_xp, current_level into v_new_xp, v_old_level
    from public.profiles where id = p_user_id;

  v_new_xp    := v_new_xp + v_quest.xp_reward;
  v_new_level := public.xp_to_level(v_new_xp);
  v_leveled_up := v_new_level > v_old_level;

  update public.profiles
    set total_xp = v_new_xp, current_level = v_new_level
    where id = p_user_id;

  -- 4. Update campaign counter
  update public.campaigns
    set completed_quests = completed_quests + 1
    where id = v_campaign.id;

  return jsonb_build_object(
    'xp_awarded',    v_quest.xp_reward,
    'new_total_xp',  v_new_xp,
    'new_level',     v_new_level,
    'leveled_up',    v_leveled_up,
    'next_quest_id', v_next_quest.id
  );
end;
$$;

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────
alter table public.profiles  enable row level security;
alter table public.campaigns enable row level security;
alter table public.quests    enable row level security;

-- Profiles: users can only see and edit their own profile
create policy "profiles: select own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles: update own"
  on public.profiles for update
  using (auth.uid() = id);

-- Campaigns: full CRUD for own campaigns
create policy "campaigns: select own"
  on public.campaigns for select
  using (auth.uid() = user_id);

create policy "campaigns: insert own"
  on public.campaigns for insert
  with check (auth.uid() = user_id);

create policy "campaigns: update own"
  on public.campaigns for update
  using (auth.uid() = user_id);

create policy "campaigns: delete own"
  on public.campaigns for delete
  using (auth.uid() = user_id);

-- Quests: accessible via campaign ownership
create policy "quests: select via campaign"
  on public.quests for select
  using (
    exists (
      select 1 from public.campaigns
      where campaigns.id = quests.campaign_id
        and campaigns.user_id = auth.uid()
    )
  );

create policy "quests: insert via campaign"
  on public.quests for insert
  with check (
    exists (
      select 1 from public.campaigns
      where campaigns.id = quests.campaign_id
        and campaigns.user_id = auth.uid()
    )
  );

create policy "quests: update via campaign"
  on public.quests for update
  using (
    exists (
      select 1 from public.campaigns
      where campaigns.id = quests.campaign_id
        and campaigns.user_id = auth.uid()
    )
  );

create policy "quests: delete via campaign"
  on public.quests for delete
  using (
    exists (
      select 1 from public.campaigns
      where campaigns.id = quests.campaign_id
        and campaigns.user_id = auth.uid()
    )
  );

-- ─── STORAGE BUCKET ──────────────────────────────────────────
-- Run separately if bucket doesn't exist:
-- insert into storage.buckets (id, name, public) values ('syllabi', 'syllabi', false);
--
-- create policy "syllabi: upload own"
--   on storage.objects for insert
--   with check (bucket_id = 'syllabi' and auth.uid()::text = (storage.foldername(name))[1]);
--
-- create policy "syllabi: read own"
--   on storage.objects for select
--   using (bucket_id = 'syllabi' and auth.uid()::text = (storage.foldername(name))[1]);
