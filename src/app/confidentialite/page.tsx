import type { Metadata } from "next";

// Page publique demandée par Google pour publier l'application (écran de consentement OAuth).

export const metadata: Metadata = { title: "Confidentialité · Jarvis" };

export default function Confidentialite() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 leading-relaxed">
      <h1 className="text-3xl font-bold tracking-tight">Politique de confidentialité</h1>
      <p className="mt-2 text-sm text-muted">Jarvis — application personnelle d&apos;organisation (méthode GTD)</p>

      <h2 className="mt-8 text-xl font-semibold">À qui s&apos;adresse Jarvis</h2>
      <p className="mt-2">
        Jarvis est un outil personnel, utilisé uniquement par son propriétaire. L&apos;accès est réservé aux comptes
        autorisés ; aucune inscription publique n&apos;est ouverte.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Données Google utilisées</h2>
      <p className="mt-2">Avec votre accord explicite, Jarvis accède à :</p>
      <ul className="mt-2 list-disc pl-6">
        <li>Gmail (lecture et préparation de brouillons) pour résumer vos mails, en extraire des tâches et préparer des réponses ;</li>
        <li>l&apos;envoi d&apos;un mail, uniquement après votre confirmation explicite à chaque envoi ;</li>
        <li>Google Agenda (lecture et création d&apos;événements) pour consulter et organiser votre emploi du temps.</li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">Ce que Jarvis ne fait pas</h2>
      <ul className="mt-2 list-disc pl-6">
        <li>Aucune vente, location ou partage de vos données avec des tiers à des fins publicitaires.</li>
        <li>Aucune copie de vos mails dans une base de données : ils sont lus à la demande puis oubliés.</li>
        <li>Aucune utilisation de vos données Google pour entraîner des modèles d&apos;intelligence artificielle.</li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">Stockage et sécurité</h2>
      <p className="mt-2">
        Seuls vos jetons d&apos;accès Google (permettant à Jarvis d&apos;agir pour vous) et votre carnet
        d&apos;organisation sont enregistrés, dans une base de données sécurisée (Supabase, Europe). Les jetons ne sont
        lisibles que par le serveur de l&apos;application. Le contenu nécessaire pour répondre à vos demandes peut être
        transmis au service d&apos;intelligence artificielle choisi (OpenAI ou Anthropic) via leurs API.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Révoquer l&apos;accès</h2>
      <p className="mt-2">
        Vous pouvez à tout moment déconnecter Google depuis Jarvis (bouton en bas du menu) ou depuis{" "}
        <a className="text-accent-text underline" href="https://myaccount.google.com/permissions">
          myaccount.google.com/permissions
        </a>
        . Les jetons sont alors supprimés.
      </p>

      <p className="mt-10 text-sm text-muted">Dernière mise à jour : décembre 2026.</p>
    </main>
  );
}
