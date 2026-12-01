-- Schéma de la base Jarvis (à coller une fois dans Supabase : SQL Editor -> New query -> Run).
-- Chaque utilisateur ne voit et ne modifie que ses propres données (Row Level Security).

create table if not exists public.sections (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  kind text not null default 'custom',
  color text not null default '#64748b',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.pages (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  section_id uuid not null references public.sections (id) on delete cascade,
  title text not null default '',
  content text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists sections_user_idx on public.sections (user_id);
create index if not exists pages_user_idx on public.pages (user_id);
create index if not exists pages_section_idx on public.pages (section_id);

alter table public.sections enable row level security;
alter table public.pages enable row level security;

drop policy if exists "sections: propriétaire uniquement" on public.sections;
create policy "sections: propriétaire uniquement" on public.sections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "pages: propriétaire uniquement" on public.pages;
create policy "pages: propriétaire uniquement" on public.pages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Droits d'accès (les projets Supabase récents ne les donnent plus automatiquement).
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.sections, public.pages to authenticated;
grant all on public.sections, public.pages to service_role;
revoke all on public.sections, public.pages from anon;

-- Synchronisation en temps réel entre appareils (ordinateur <-> téléphone).
alter table public.sections replica identity full;
alter table public.pages replica identity full;
do $$
begin
  alter publication supabase_realtime add table public.sections;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.pages;
exception when duplicate_object then null;
end $$;
