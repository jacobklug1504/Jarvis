Tu vas configurer mon système d'organisation GTD (Getting Things Done) dans Notion, piloté ensuite par Claude. Utilise mon navigateur, l'appli Notion et, si tu y as accès, le connecteur Notion. Je suis à côté pour me connecter et valider.

RÈGLES IMPORTANTES
- Aucune carte bancaire, aucun essai payant, aucun abonnement : on utilise Notion en version gratuite. Si un écran exige un paiement, arrête-toi et demande-moi.
- Quand une page demande de se connecter (Notion, Claude, Google), laisse-moi le faire moi-même.
- Ne supprime RIEN, ni dans Notion, ni dans OneNote, ni ailleurs. Dans OneNote, tu ne fais que lire.
- Ne saisis aucun mot de passe ni aucune clé.
- Si l'interface ne correspond pas à ce qui est décrit, cherche l'équivalent ; en cas de doute, demande-moi.
- Après chaque étape, dis-moi en une phrase ce qui a été fait.

ÉTAPE 1 — Notion
1. Ouvre https://www.notion.so (ou l'appli Notion). Si je n'ai pas de compte ou ne suis pas connecté, laisse-moi faire.
2. Dans mon espace de travail, crée une page vide nommée « GTD » (barre latérale → « + » / « Nouvelle page »). S'il en existe déjà une avec ce nom, demande-moi s'il faut l'utiliser.

ÉTAPE 2 — Connecteurs Claude
1. Ouvre https://claude.ai → Paramètres → Connecteurs.
2. Vérifie que Notion, Gmail et Google Agenda sont connectés. Pour chacun qui ne l'est pas, clique sur « Connecter » et laisse-moi m'authentifier. Pour Notion, autorise l'accès à la page « GTD » (ou à tout l'espace si c'est le seul choix).

ÉTAPE 3 — Construire le carnet dans la page « GTD »
Crée les éléments suivants À L'INTÉRIEUR de la page « GTD ». Utilise le connecteur Notion si tu l'as ; sinon, fais-le directement dans l'interface de Notion (commande « /base de données » ou « /database », puis ajoute les propriétés une par une).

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

Vérification : ouvre chaque base et chaque vue, et contrôle que les propriétés, les options des sélections et les filtres correspondent exactement. Corrige si besoin.

ÉTAPE 4 — Reprendre mon contenu OneNote (lecture seule)
1. Demande-moi d'abord si je veux transférer mon contenu maintenant. Si non, passe à l'étape 5.
2. Ouvre l'appli OneNote, carnet « JK ». Pour chaque section, lis les pages (sans rien modifier) et recrée le contenu dans Notion :
   - INBOX -> une ligne dans « Actions » par élément, Statut = Inbox, Source = Manuel.
   - NEXT ACTIONS (pages PHONE, COMPUTER, IN PERSON) -> Statut = Next Action, Contexte = Phone / Computer / In person selon la page.
   - PROJECTS -> une fiche dans « Projets » par page (Statut = Actif). Chaque ligne de tâche de la page devient une action liée au projet (Statut = Next Action ; « En attente… » -> Waiting For). Le reste du texte (notes, tableaux, annexes) va dans le contenu de la fiche projet.
   - WAITING FOR -> Statut = Waiting For, « En attente de » = la personne si elle est identifiable.
   - CALENDAR -> pour chaque élément avec une date : Statut = Planifié et Date remplie. NE crée PAS d'événements dans Google Agenda : note-les et je déciderai.
   - SOMEDAY -> Statut = Someday.
   - AREA OF FOCUS -> fiches dans « Domaines ».
   - GOAL AND OBJECTIVES, VISION, PURPOSE AND PRINCIPLES, METHOD -> copie le texte dans les pages Notion correspondantes (« Objectifs », « Vision », « Purpose & Principles », « Méthode » : ajoute-le sous la checklist existante).
3. Garde l'orthographe d'origine, ne reformule pas. En cas de doute sur où ranger un élément, mets-le dans l'Inbox.
4. À la fin, compare le nombre d'éléments par section entre OneNote et Notion, et signale tout écart.

ÉTAPE 5 — Projet Claude « Jarvis »
1. Sur https://claude.ai → « Projets » → « Nouveau projet ». Nom : Jarvis. Description : Mon assistant GTD (Notion + Gmail + Agenda).
2. Dans « Instructions du projet » (ou « Définir les instructions »), colle exactement le texte entre les lignes ===== ci-dessous, puis enregistre.

=====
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
=====

ÉTAPE 6 — Test
1. Dans le projet « Jarvis », nouvelle conversation, écris : « Note : tester Jarvis demain ».
2. Vérifie que Claude répond très brièvement et qu'une action « Tester Jarvis demain » (ou équivalent) apparaît dans la vue « Inbox » de Notion, Statut = Inbox, Source = Voix ou Manuel.
3. Écris ensuite : « Brief du matin ». Vérifie que Claude arrive à lire mon agenda et mes mails (s'il ne peut pas, note le message).
4. Passe l'action de test en Statut = Fait (ne la supprime pas).

À LA FIN
Fais-moi un récapitulatif : ce qui a été créé dans Notion, combien d'éléments ont été transférés depuis OneNote (par section), ce qui a échoué ou n'a pas pu être fait (message d'erreur exact), et ce qu'il me reste à faire.
