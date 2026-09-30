import type { Metadata } from "next";
import "./globals.css";
import LanguageProvider from '@/components/LanguageProvider';
export const metadata: Metadata = {
  title: "Missão COMETA | Jogo de conhecimento",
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
