import { GameError, sameSecret } from "./engine";
export function validateTeacherKey(value: string, env: Record<string,string | undefined> = process.env) {
  const required = env.TEACHER_KEY;
  if (!required) throw new GameError(env.VERCEL
    ? "Configure TEACHER_KEY nas variáveis do projeto na Vercel e publique novamente."
    : "Defina TEACHER_KEY no arquivo .env.local e reinicie o servidor. O nome correto é .env.local.", 503);
  if (!sameSecret(required, value)) throw new GameError("Chave do professor incorreta.", 403);
}
export function validateOrigin(origin: string | null, requestUrl: string, host: string | null, env: Record<string,string | undefined> = process.env) {
  if (!origin) return; // API clients still require teacher/session credentials.
  let source: URL;
  try { source = new URL(origin); } catch { throw new GameError("Origem inválida.", 403); }
  const request = new URL(requestUrl);
  const allowed = new Set([request.origin]);
  if (host) allowed.add(`${env.VERCEL ? "https:" : request.protocol}//${host}`);
  if (env.VERCEL) for (const domain of [env.VERCEL_URL, env.VERCEL_PROJECT_PRODUCTION_URL, env.VERCEL_BRANCH_URL]) {
    if (domain) allowed.add(`https://${domain}`);
  }
  if (source.origin !== origin || !allowed.has(source.origin)) throw new GameError("Origem inválida. Acesse o jogo pelo endereço da publicação ou do servidor local.", 403);
}
