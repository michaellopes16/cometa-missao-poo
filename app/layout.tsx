import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "COMETA | Missão POO",
  description:
    "Uma aventura multiplayer para aprender orientação a objetos com tabuleiro, cartas e minijogos.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
