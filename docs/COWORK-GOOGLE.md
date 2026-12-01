Tu vas m'aider à configurer la connexion Gmail + Google Agenda de mon application personnelle « Jarvis » (déjà en ligne sur Vercel, base de données sur Supabase). Utilise mon navigateur. Je suis à côté pour me connecter à mes comptes et valider.

RÈGLES IMPORTANTES
- Ne saisis JAMAIS de carte bancaire et n'active aucun essai payant ni abonnement. Tout ce qu'on fait est gratuit. Si un écran exige un paiement, arrête-toi et demande-moi.
- Quand une page demande de se connecter (Google, Supabase, Vercel), laisse-moi le faire moi-même.
- Les clés secrètes (code secret Google, clé secret Supabase) ne doivent JAMAIS être écrites dans le chat, dans un fichier ou dans une note : copie-les directement d'un site vers les variables d'environnement de Vercel, puis passe à la suite.
- Ne supprime rien, ne modifie aucun autre réglage que ceux décrits ici.
- Si un écran ne correspond pas à ce qui est décrit (l'interface change souvent), cherche l'équivalent ; en cas de doute, demande-moi.
- À la fin de chaque étape, dis-moi en une phrase ce qui a été fait.

ÉTAPE 0 — Retrouver l'adresse de Jarvis
1. Va sur https://vercel.com/dashboard et ouvre le projet « jarvis ».
2. Note l'adresse de production (du type https://jarvis-xxxx.vercel.app). On l'appellera ADRESSE_JARVIS.

ÉTAPE 1 — Projet Google Cloud
1. Va sur https://console.cloud.google.com (avec mon compte Gmail personnel). Accepte les conditions si demandé. Ignore toute proposition d'essai gratuit / de crédits.
2. Crée un nouveau projet nommé « Jarvis » (sélecteur de projet en haut → Nouveau projet), puis sélectionne-le.
3. Menu → « API et services » → « Bibliothèque » : cherche et ACTIVE « Gmail API », puis « Google Calendar API ».

ÉTAPE 2 — Écran de consentement (Google Auth Platform)
1. Menu → « Google Auth Platform » (ou « API et services » → « Écran de consentement OAuth ») → « Commencer ».
2. Nom de l'application : Jarvis. Adresse e-mail d'assistance : mon Gmail. Audience : Externe. Coordonnées : mon Gmail. Accepte et crée.
3. « Audience » → « Utilisateurs test » → ajoute mon adresse Gmail.
4. Demande-moi si je veux « Publier l'application » (sinon Google me demandera de me reconnecter tous les 7 jours). Si je dis oui : « Audience » → « Publier l'application » → confirmer.

ÉTAPE 3 — Identifiants OAuth
1. « Google Auth Platform » → « Clients » → « Créer un client ».
2. Type : « Application Web ». Nom : Jarvis.
3. « URI de redirection autorisés » : ajoute ces deux adresses (remplace ADRESSE_JARVIS) :
   ADRESSE_JARVIS/api/google/callback
   http://localhost:3000/api/google/callback
4. Crée. Garde la fenêtre avec l'« ID client » et le « Code secret du client » ouverte pour l'étape 5.

ÉTAPE 4 — Supabase
1. Va sur https://supabase.com/dashboard et ouvre le projet de Jarvis.
2. « SQL Editor » → « New query » → colle exactement ce code, puis « Run » (résultat attendu : « Success ») :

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

3. « Project Settings » (roue dentée) → « API Keys » : repère la clé « secret » (ou « service_role »). Tu la copieras à l'étape 5.

ÉTAPE 5 — Variables d'environnement sur Vercel
1. Vercel → projet jarvis → « Settings » → « Environment Variables ».
2. Ajoute ces 4 variables (environnements : Production, Preview et Development) :
   - GOOGLE_CLIENT_ID = l'ID client Google (étape 3)
   - GOOGLE_CLIENT_SECRET = le code secret du client Google (étape 3)
   - SUPABASE_SERVICE_ROLE_KEY = la clé secret Supabase (étape 4)
   - TIMEZONE = Europe/London
3. Vérifie que les variables déjà présentes (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, ALLOWED_EMAILS, OPENAI_API_KEY) sont toujours là. Ne les modifie pas.
4. « Deployments » → sur le déploiement le plus récent, menu « ⋯ » → « Redeploy » → confirme. Attends que le statut soit « Ready ».

ÉTAPE 6 — Test
1. Ouvre ADRESSE_JARVIS. Si l'écran de connexion s'affiche, laisse-moi me connecter.
2. En bas du menu de gauche, clique sur « Connecter Google (Gmail + Agenda) ».
3. Laisse-moi choisir mon compte Google et autoriser l'accès. Si Google affiche « Google n'a pas validé cette application », c'est normal pour une appli personnelle : « Paramètres avancés » → « Accéder à Jarvis ».
4. Vérifie qu'un message vert « Google est connecté » apparaît et que le menu de gauche affiche « Gmail & Agenda » avec mon adresse.

À LA FIN
Fais-moi un récapitulatif : ce qui a été fait, ce qui a échoué ou que tu n'as pas pu faire (avec le message d'erreur exact s'il y en a un), et ce qu'il me reste à faire.
