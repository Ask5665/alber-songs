-- Run this in Supabase SQL editor
create table if not exists public.songs (
  id uuid primary key,
  title text not null,
  artist text not null,
  album text,
  audio_url text not null,
  cover_url text,
  duration text,
  created_at timestamptz default now()
);

alter table public.songs enable row level security;

-- Optional permissive read policy for public catalog
create policy if not exists "public can read songs"
on public.songs for select
to anon
using (true);

-- writes use service role key from server route (bypasses RLS)
