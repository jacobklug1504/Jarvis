import type { MetadataRoute } from "next";

// Permet d'installer l'appli sur le téléphone (« Ajouter à l'écran d'accueil »).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GTD Vocal",
    short_name: "GTD",
    description: "Mon carnet Getting Things Done, pilotable à la voix",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#7719aa",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
