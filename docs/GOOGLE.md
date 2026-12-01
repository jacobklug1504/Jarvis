# Connecter Gmail et Google Agenda

Environ 10 minutes, à faire une seule fois. Remplacez `VOTRE-APP.vercel.app` par l'adresse de votre Jarvis.

## 1. Projet Google Cloud

1. https://console.cloud.google.com → en haut, sélecteur de projet → **Nouveau projet** → nom `Jarvis` → Créer, puis sélectionnez-le.
2. Menu ☰ → **API et services → Bibliothèque** : activez **Gmail API**, puis **Google Calendar API**.

## 2. Écran de consentement

1. Menu ☰ → **Google Auth Platform** (ou « Écran de consentement OAuth ») → **Commencer**.
2. Nom de l'appli : `Jarvis` · e-mail d'assistance : votre Gmail · Audience : **Externe** · e-mail de contact : votre Gmail → Créer.
3. **Audience → Utilisateurs test → Ajouter des utilisateurs** : votre adresse Gmail.

> En mode « Test », Google demande de reconnecter le compte tous les 7 jours.
> Pour éviter ça : **Audience → Publier l'application**. Google affichera alors un écran
> « Google n'a pas validé cette application » lors de la connexion : cliquez sur
> **Paramètres avancés → Accéder à Jarvis**. C'est normal pour une appli personnelle.

## 3. Identifiants

1. **Google Auth Platform → Clients → Créer un client** → type **Application Web**, nom `Jarvis`.
2. **URI de redirection autorisés** → ajoutez :
   - `https://VOTRE-APP.vercel.app/api/google/callback`
   - `http://localhost:3000/api/google/callback` (pour la version locale)
3. Créer → copiez l'**ID client** et le **Code secret du client**.

## 4. Supabase

1. **SQL Editor → New query** → collez le contenu de `supabase/google.sql` → **Run**.
2. **Project Settings → API Keys** → copiez la clé **secret** (ou `service_role`). ⚠️ Ne la partagez jamais.

## 5. Vercel

1. Votre projet → **Settings → Environment Variables** → ajoutez :

| Nom | Valeur |
|---|---|
| `GOOGLE_CLIENT_ID` | l'ID client Google |
| `GOOGLE_CLIENT_SECRET` | le code secret Google |
| `SUPABASE_SERVICE_ROLE_KEY` | la clé secret Supabase |
| `TIMEZONE` | `Europe/London` |

2. **Deployments** → sur le dernier déploiement, menu **⋯ → Redeploy** (les nouvelles variables ne sont prises en compte qu'après).

## 6. Dans Jarvis

En bas du menu de gauche : **Connecter Google (Gmail + Agenda)** → choisissez votre compte → autorisez.
Vous revenez sur Jarvis avec « Google est connecté ».

Essayez : « Quels sont mes mails non lus ? », « Qu'est-ce que j'ai demain ? »,
« Mets un rendez-vous opticien jeudi à 16 h 30 », « Réponds à Joseph que c'est d'accord ».
