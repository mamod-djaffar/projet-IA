import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Déposer une demande · Nova Services",
  description: "Le formulaire de dépôt de demande de Nova Services.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="fr"><body>{children}</body></html>;
}
