-- EduDz initial database schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'teacher' check (role in ('teacher','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  stage text,
  level text,
  subject text,
  resource_type text,
  source_name text not null,
  source_url text,
  file_url text,
  license text,
  rights_verified boolean not null default false,
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists resources_filters_idx on public.resources(stage,level,subject,resource_type);
create index if not exists resources_title_idx on public.resources using gin(to_tsvector('simple',coalesce(title,'') || ' ' || coalesce(description,'')));

create table if not exists public.ai_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_type text not null,
  input_filename text,
  instruction text,
  status text not null default 'completed',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.resources enable row level security;
alter table public.ai_jobs enable row level security;

create policy "profiles read own" on public.profiles for select using (auth.uid() = id);
create policy "profiles update own" on public.profiles for update using (auth.uid() = id);
create policy "published resources visible" on public.resources for select using (is_published = true);
create policy "users read own ai jobs" on public.ai_jobs for select using (auth.uid() = user_id);

-- Create a private storage bucket named: edudz-files
-- Upload permissions and admin ingestion policies are deliberately kept restrictive
-- until the account roles and moderation workflow are configured.
