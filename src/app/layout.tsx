import { Metadata, Viewport } from "next";
import "../../styles/global.css";

export const metadata: Metadata = {
  title: "DOTENDI — Montage vidéo automatique",
  description: "Montage vidéo automatique, local : coupes, sous-titres, zooms, scènes et export MP4.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Pas de maximumScale : le zoom reste possible sur téléphone (accessibilité).
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="bg-background">{children}</body>
    </html>
  );
}
