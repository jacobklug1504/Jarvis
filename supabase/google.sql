-- Connexion Google (Gmail + Agenda). À coller une fois dans Supabase : SQL Editor -> New query -> Run.
-- Les jetons Google ne sont lisibles QUE par le serveur de l'appli (aucune règle d'accès côté navigateur).

create table if not exists public.google_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  refresh_token text not null,
  access_token text,
  expires_at timestamptz,
  scopes text,
  updated_at timestamptz not null default now()
);

alter table public.google_accounts enable row level security;
-- Volontairement aucune « policy » : le navigateur ne peut ni lire ni écrire cette table.

-- Droits : seul le serveur (service_role) accède à cette table.
grant all on table public.google_accounts to service_role;
revoke all on table public.google_accounts from anon, authenticated;
