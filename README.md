# Jarvis

Carnet **Getting Things Done** (sections → pages), entièrement modifiable, au design moderne (mode sombre automatique),
avec un **mode conversation vocale** : on parle, l'IA répond à voix haute et organise le carnet.

## Démarrer

1. Installer [Node.js](https://nodejs.org) (version 20 ou plus).
2. Dans ce dossier :
   ```bash
   npm install
   cp .env.example .env.local   # puis remplir les clés API
   npm run dev
   ```
3. Ouvrir http://localhost:3000

Clés à obtenir :
- **OpenAI** (moteur par défaut) : https://platform.openai.com/api-keys → `OPENAI_API_KEY`
- **Claude** (moteur alternatif) : https://console.anthropic.com → `ANTHROPIC_API_KEY`

Pensez à fixer un plafond de dépense mensuel sur chaque compte.

## Changer de moteur vocal

- Dans l'appli : menu déroulant du panneau de conversation (« OpenAI Realtime » / « Claude (3 étapes) »).
- Par défaut : `NEXT_PUBLIC_VOICE_PROVIDER=openai` ou `claude` dans `.env.local`.

| Moteur | Fonctionnement | Clés nécessaires |
|---|---|---|
| OpenAI Realtime | Voix → voix en direct (WebRTC), comme ChatGPT | `OPENAI_API_KEY` |
| Claude (3 étapes) | Reconnaissance vocale du navigateur → Claude → synthèse vocale | `ANTHROPIC_API_KEY` (+ `OPENAI_API_KEY` pour une voix naturelle, sinon voix du navigateur) |

## Architecture

```
src/
  lib/gtd/          Données du carnet (sections, pages), stockage, conversions texte/HTML
  lib/voice/
    tools.ts        Outils de l'IA (définis une fois, convertis pour OpenAI et Claude)
    executor.ts     Exécution des outils sur le carnet (commun aux deux moteurs)
    prompt.ts       Instructions de l'assistant GTD (communes)
    openai-realtime.ts   Moteur OpenAI
    claude-pipeline.ts   Moteur Claude
    index.ts        Sélection du moteur
  app/api/
    realtime/session    Relais WebRTC vers OpenAI (la clé reste côté serveur)
    claude/turn         Un tour de conversation avec Claude
    tts                 Synthèse vocale
  components/       Interface (ruban, colonnes sections/pages, éditeur, panneau vocal)
```

Ajouter un moteur = implémenter l'interface `VoiceProvider` (`lib/voice/types.ts`).

## Feuille de route

- [x] Carnet GTD modifiable, design moderne, ordinateur et mobile (installable sur l'écran d'accueil)
- [x] Conversation vocale, moteurs OpenAI / Claude interchangeables
- [x] Synchronisation cloud (ordinateur ↔ téléphone) avec connexion sécurisée — voir [docs/MISE-EN-LIGNE.md](docs/MISE-EN-LIGNE.md)
- [x] Gmail + Google Agenda (lecture, brouillons, envoi après confirmation, événements) — voir [docs/GOOGLE.md](docs/GOOGLE.md)
- [ ] Outlook (mail universitaire) + calendrier Outlook
- [ ] Import du carnet OneNote existant
