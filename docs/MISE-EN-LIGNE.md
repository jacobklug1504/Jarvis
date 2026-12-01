# Mettre Jarvis en ligne

Résultat : une adresse web (ex. `jarvis-xxx.vercel.app`) qui marche sur ordinateur et téléphone,
avec le même carnet synchronisé partout, protégé par votre email + mot de passe.

## 1. Supabase (base de données) — 5 min

1. Créer un compte sur https://supabase.com (« Start your project », connexion avec GitHub possible).
2. **New project** : nom `jarvis`, choisir un mot de passe de base de données (le noter), région **Europe (London ou Paris)**, plan gratuit.
3. Attendre ~2 min que le projet soit prêt.
4. Menu de gauche **SQL Editor** → **New query** → coller tout le contenu de `supabase/schema.sql` → **Run**. Message attendu : « Success. No rows returned ».
5. **Project Settings** (roue dentée) → **Data API** : copier la **Project URL**.
   Puis **API Keys** : copier la clé **publishable** (ou « anon public »). ⚠️ Jamais la clé `secret` / `service_role`.

## 2. Vercel (hébergement) — 5 min

1. Créer un compte sur https://vercel.com avec **Continue with GitHub**.
2. **Add New… → Project** → importer le dépôt **Jarvis** (autoriser l'accès au dépôt si demandé).
3. Avant de cliquer sur Deploy, ouvrir **Environment Variables** et ajouter :

| Nom | Valeur |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | la Project URL Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | la clé publishable Supabase |
| `ALLOWED_EMAILS` | votre adresse email |
| `OPENAI_API_KEY` | votre clé OpenAI |
| `ANTHROPIC_API_KEY` | (facultatif) votre clé Claude |

4. **Deploy**. Après ~1 min, Vercel affiche l'adresse de votre appli.

## 3. Relier les deux — 1 min

Dans Supabase : **Authentication → URL Configuration** → **Site URL** = l'adresse Vercel (ex. `https://jarvis-xxx.vercel.app`) → Save.

## 4. Créer votre compte

1. Ouvrir l'adresse Vercel → « Première fois ? Créer mon compte » → email + mot de passe.
2. Cliquer sur le lien de confirmation reçu par mail, puis se connecter.
3. Au premier login, le carnet de cet appareil est envoyé dans le cloud.
   👉 Faites ce premier login **depuis le navigateur où se trouve déjà votre carnet** si vous voulez le garder.
4. Sécurité : Supabase → **Authentication → Sign In / Providers** → désactiver **Allow new users to sign up**.

## 5. Sur le téléphone

Ouvrir l'adresse dans Safari (iPhone) ou Chrome (Android), se connecter, puis
**Partager → Sur l'écran d'accueil**. Jarvis s'ouvre alors comme une appli.

## Mises à jour

Chaque modification envoyée sur GitHub (branche `main`) est mise en ligne automatiquement par Vercel en ~1 min.
