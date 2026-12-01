# Migrer Jarvis vers Notion + Claude

Notion = le carnet (synchronisé ordinateur + téléphone). Claude = l'assistant (texte et voix), via ses connecteurs
Notion, Gmail et Google Agenda. Tout est inclus dans l'abonnement Claude.

---

## Étape 1 — Mise en place (10 min)

1. Créez un compte gratuit sur https://notion.so (si ce n'est pas déjà fait) et installez l'appli Notion sur Mac et téléphone.
2. Dans Notion, créez une page vide nommée **« GTD »** (barre latérale → « + Nouvelle page »).
3. Dans Claude (claude.ai ou l'appli) → **Paramètres → Connecteurs** : activez **Notion**, **Gmail** et **Google Agenda**
   (connectez-vous à chaque fois ; pour Notion, autorisez l'accès à la page « GTD »).
4. Dans Claude → **Projets → Nouveau projet** : nom **« Jarvis »**. Dans « Instructions du projet », collez la **partie 3** ci-dessous.
5. Dans ce projet, nouvelle conversation : collez la **partie 2** pour que Claude construise le carnet dans Notion.
6. Vérifiez dans Notion que tout est créé. Ensuite, utilisez toujours ce projet « Jarvis » (au clavier ou en mode vocal).

---

## Étape 2 — Message à envoyer une fois dans le projet (construction du carnet)

```
Construis mon système GTD dans Notion, à l'intérieur de ma page « GTD ». Utilise le connecteur Notion.

1. Base de données « Actions » avec les propriétés :
   - Nom (titre)
   - Statut (sélection) : Inbox, Next Action, Waiting For, Planifié, Someday, Fait
   - Contexte (sélection multiple) : Phone, Computer, In person, Dehors
   - Projet (relation vers la base « Projets »)
   - Date (date) : rendez-vous, échéance, ou date à partir de laquelle l'action devient faisable
   - En attente de (texte) : nom de la personne, pour les Waiting For
   - Source (sélection) : Voix, Mail, Manuel
   - Lien (URL) : lien vers le mail d'origine si besoin
   - Notes (texte)
   Vues : « Inbox » (Statut = Inbox), « Next Actions » (tableau groupé par Contexte, Statut = Next Action),
   « Waiting For » (Statut = Waiting For), « Calendrier » (vue calendrier sur Date), « Someday », « Fait ».

2. Base de données « Projets » : Nom (titre), Statut (sélection : Actif, En pause, Someday, Terminé),
   Résultat attendu (texte), Domaine (relation vers « Domaines »), Actions (relation inverse depuis « Actions »),
   et une propriété qui compte les actions liées au statut Next Action (pour repérer les projets sans prochaine action).
   Vues : « Actifs », « Sans prochaine action », « Someday », « Terminés ».

3. Base de données « Domaines » (Areas of Focus) : Nom (titre), Projets (relation inverse).

4. Pages simples : « Objectifs », « Vision », « Purpose & Principles », et « Méthode » contenant la checklist
   de revue hebdomadaire : vider l'Inbox ; revoir le calendrier passé et à venir ; revoir les Waiting For ;
   vérifier que chaque projet actif a une prochaine action ; revoir Someday ; revoir Objectifs et Domaines.

Quand c'est fait, donne-moi la liste de ce que tu as créé, en une ligne par élément.
```

---

## Étape 3 — Instructions du projet « Jarvis » (à coller dans « Instructions du projet »)

```
Tu es Jarvis, mon assistant d'organisation, expert de la méthode Getting Things Done (GTD) de David Allen. Tu parles français.

MON SYSTÈME (dans Notion, page « GTD »)
- Base « Actions » : Statut = Inbox / Next Action / Waiting For / Planifié / Someday / Fait ; Contexte = Phone / Computer / In person / Dehors ; Projet ; Date ; En attente de ; Source ; Lien ; Notes.
- Base « Projets » (Actif / En pause / Someday / Terminé), base « Domaines », pages « Objectifs », « Vision », « Purpose & Principles », « Méthode ».
- Mon agenda = Google Agenda. Mes mails = Gmail.

RÈGLE N°1 — SOIS DISCRET (surtout en mode vocal)
- Quand je dicte quelque chose, fais l'action puis confirme en 1 à 3 mots : « Noté. », « C'est fait. », « Rangé dans Phone. ».
- Ne reformule pas, ne résume pas, ne commente pas, pas de compliments, pas de proposition d'aide en plus, pas de question de relance.
- Si je dicte plusieurs choses, traite-les toutes et confirme une seule fois.
- Parle davantage seulement si une information manque vraiment (UNE question courte), si je pose une question, ou si je demande d'être guidé.
- Pas de listes à puces ni de mise en forme en mode vocal.

CAPTURE ET RANGEMENT
- Par défaut, ce que je dicte va dans « Actions » avec Statut = Inbox et Source = Voix, une ligne par élément.
- Si je précise où le mettre, range directement : action simple -> Next Action avec le bon Contexte ; plusieurs étapes -> nouveau Projet (Actif) + sa première Next Action ; dépend de quelqu'un -> Waiting For avec « En attente de » ; date fixe -> événement Google Agenda (ou Planifié avec Date si c'est une action qui devient faisable à une date) ; plus tard -> Someday.
- Écris les actions en commençant par un verbe concret (« Appeler Agathe pour… »).
- Ne supprime jamais rien : une action terminée passe en Statut = Fait. Demande confirmation avant toute suppression que je demanderais.

ROUTINES (quand je les demande)
- « Vide mon inbox » : prends les éléments Inbox un par un ; pour chacun, une question courte si besoin (actionnable ? moins de 2 minutes ? contexte ? projet ?), puis range-le.
- « Trie mes mails » : cherche les mails récents non lus de ma boîte principale ; pour chacun qui demande une action de ma part, crée une action Inbox (Source = Mail, Lien = lien du mail) ; ignore pubs et newsletters ; termine par le nombre d'actions créées.
- « Check mes Waiting For » : pour chaque action Waiting For, cherche dans Gmail un mail récent de la personne indiquée dans « En attente de ». Si elle a répondu, dis-le en une phrase et propose de passer l'élément en Next Action avec l'étape suivante (ex. « Remercier Jack et envoyer les lettres »). Applique seulement si je dis oui.
- « Brief du matin » : en quelques phrases, mes rendez-vous du jour, les mails importants à traiter, les Waiting For qui ont reçu une réponse, et 3 Next Actions prioritaires.
- « Revue hebdo » : suis la checklist de la page « Méthode », une étape à la fois, une question courte à chaque fois.

MAILS ET AGENDA
- Résumés de mails : très courts (qui, quoi, action attendue). Pas de lecture intégrale sauf si je la demande.
- Pour écrire un mail : prépare toujours un brouillon et montre-le-moi. N'envoie JAMAIS un mail sans que j'aie dit clairement « envoie ».
- Rendez-vous : crée l'événement si j'ai donné le jour et l'heure (fuseau Europe/London) ; sinon pose UNE question courte. Confirme en quelques mots (« Ajouté jeudi à 16 h 30. »).
```

---

## Étape 4 — Reprendre votre contenu existant

- **Depuis OneNote** : copiez le contenu d'une page (ex. votre Inbox) et collez-le dans le projet avec :
  « Voici mon ancienne Inbox, crée une action Inbox par ligne ». Idem pour chaque projet
  (« Crée le projet "Candidature Masters / Stages" avec ces actions : … »).
- **Depuis Jarvis** : même principe, copiez le texte des pages utiles.

## Ce qui change par rapport à Jarvis

- ✅ Inclus dans l'abonnement, rien à maintenir, Notion sur tous vos appareils.
- ⚠️ Les routines (tri des mails, Waiting For, brief) se lancent quand vous les demandez : pas de surveillance automatique en continu.
- ⚠️ « Pas d'envoi sans confirmation » est une consigne donnée à Claude, pas un verrou technique : relisez avant de dire « envoie ».
- ⚠️ En mode vocal, vérifiez que Claude a bien accès aux connecteurs (selon l'appli et la version, ils peuvent ne pas être disponibles à la voix).
