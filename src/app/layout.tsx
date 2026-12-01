import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GTD Vocal",
  description: "Mon carnet Getting Things Done, pilotable à la voix",
  appleWebApp: { capable: true, title: "GTD Vocal", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#7719aa",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="antialiased">{children}</body>
    </html>
  );
}
