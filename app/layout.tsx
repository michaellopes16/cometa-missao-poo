import type { Metadata } from "next";
import "./globals.css";
import LanguageProvider from '@/components/LanguageProvider';
export const metadata: Metadata = {
  title: "Missão COMETA | Jogo de conhecimento",
  icons: {icon:[{url:"/favicon.ico"},{url:"/brand/icon-32.png",sizes:"32x32",type:"image/png"}],apple:"/brand/icon-180.png"},
  manifest:"/manifest.webmanifest",
  description:
    "Uma aventura multiplayer para diferentes disciplinas, com tabuleiro, cartas, insígnias e minijogos.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body><LanguageProvider>{children}</LanguageProvider></body>
    </html>
  );
}
