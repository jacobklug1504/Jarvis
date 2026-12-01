Suite de la configuration de « Jarvis » (https://jarvis-theta-mocha.vercel.app). Mêmes règles que la dernière fois : aucune carte bancaire ni essai payant, je me connecte moi-même aux comptes, aucune clé secrète écrite dans le chat ou un fichier, ne rien supprimer, demander en cas de doute, une phrase de compte rendu après chaque étape.

ÉTAPE 1 — Créer les tables du carnet dans Supabase (corrige « Hors ligne, nouvel essai… »)
1. https://supabase.com/dashboard → projet « jarvis » (réf. fnnsbrydkwcfnwvtvgvw) → « SQL Editor » → « New query ».
2. Colle exactement le code ci-dessous, puis « Run ». Résultat attendu : « Success ». (Le script peut être relancé sans risque.)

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

3. Lance aussi ce correctif pour la table Google (sans risque si déjà fait) :

grant all on table public.google_accounts to service_role;
revoke all on table public.google_accounts from anon, authenticated;

4. Ouvre https://jarvis-theta-mocha.vercel.app , recharge la page (Cmd + R). Sous mon adresse e-mail en bas du menu de gauche, vérifie que l'état est « Synchronisé » (et non « Hors ligne »). Sinon, survole l'icône du nuage et note le message affiché.

ÉTAPE 2 — Tester la connexion Google
1. Dans Jarvis, si « Gmail & Agenda » n'est pas déjà affiché en bas du menu, clique sur « Connecter Google (Gmail + Agenda) ».
2. Laisse-moi choisir mon compte et autoriser (si « application non validée » : « Paramètres avancés » → « Accéder à Jarvis »).
3. Vérifie le message vert « Google est connecté » et l'entrée « Gmail & Agenda » avec l'adresse.
4. En cas de retour avec une erreur : Vercel → projet jarvis → « Logs », filtre sur /api/google/callback, et note le message d'erreur exact.

ÉTAPE 3 — Préparer la publication de l'appli Google (évite la reconnexion tous les 7 jours)
1. https://console.cloud.google.com → projet « Jarvis » → « Google Auth Platform » → « Branding ».
2. Page d'accueil de l'application : https://jarvis-theta-mocha.vercel.app
3. Lien vers les règles de confidentialité : https://jarvis-theta-mocha.vercel.app/confidentialite
4. Enregistre. Puis « Audience » → « Publier l'application » → confirme.
5. Si Google exige une vérification de propriété du domaine, une validation officielle de l'application, ou toute démarche payante : ARRÊTE-TOI et dis-le-moi (on restera en mode Test).
6. Si la publication réussit : dans Jarvis, déconnecte Google (icône en bas du menu) puis reconnecte-le, pour obtenir un accès qui n'expire plus.

À LA FIN
Récapitulatif : ce qui a été fait, ce qui a échoué (message d'erreur exact) et ce qu'il me reste à faire.
