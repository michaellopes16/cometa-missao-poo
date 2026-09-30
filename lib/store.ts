import { Pool, PoolClient } from "pg";
import { promises as fs } from "node:fs";
import path from "node:path";
import { Room } from "./types";
import { GameError, ensureRoom } from "./engine";
const g = globalThis as unknown as {
  gamePool?: Pool;
  gameInit?: Promise<void>;
  gameLock?: Promise<unknown>;
};
const directory = path.join(process.cwd(), ".data");
export function local() {
  if (process.env.DATABASE_URL) return false;
  if (process.env.VERCEL || (process.env.NODE_ENV === "production" && process.env.LOCAL_GAME_STORE !== "1"))
    throw new GameError(
      process.env.VERCEL ? "Configure DATABASE_URL com PostgreSQL nas variáveis da Vercel para abrir salas." : "Defina LOCAL_GAME_STORE=1 em .env.local para testar sem banco e reinicie o servidor.",
      503,
    );
  return true;
}
export async function pool() {
  g.gamePool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 4,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 10000,
  });
  if (!g.gameInit) {
    g.gameInit = g.gamePool
      .query(
        "CREATE TABLE IF NOT EXISTS cometa_rooms(code text PRIMARY KEY, state jsonb NOT NULL, expires_at timestamptz NOT NULL); CREATE TABLE IF NOT EXISTS cometa_limits(key text PRIMARY KEY, count int NOT NULL, expires_at timestamptz NOT NULL); CREATE TABLE IF NOT EXISTS cometa_teachers(id text PRIMARY KEY, email text UNIQUE NOT NULL, state jsonb NOT NULL); CREATE INDEX IF NOT EXISTS cometa_teacher_sessions_idx ON cometa_teachers USING gin ((state->'sessions'))",
      )
      .then(() => {})
      .catch((e) => {
        g.gameInit = undefined;
        throw e;
      });
  }
  await g.gameInit;
  return g.gamePool;
}
// Existing rooms keep progress and badges when the former six circuits become three.
function normalizeRoutes(room:Room) {
 ensureRoom(room);
 for(const p of room.players) {
  p.route=p.route%3;
  if(p.initialRoute!==undefined)p.initialRoute%=3;
  if(p.pendingMove)p.pendingMove.route%=3;
 }
}
async function lock<T>(fn: () => Promise<T>): Promise<T> {
  const before = g.gameLock ?? Promise.resolve();
  const current = before.catch(() => {}).then(fn);
  g.gameLock = current.catch(() => {});
  return current;
}
export async function create(r: Room) {
  if (local())
    return lock(async () => {
      await fs.mkdir(directory, { recursive: true });
      await fs.writeFile(
        path.join(directory, r.code + ".json"),
        JSON.stringify(r),
        { flag: "wx", mode: 0o600 },
      );
    });
  const p = await pool();
  await p.query("INSERT INTO cometa_rooms VALUES ($1,$2,$3)", [
    r.code,
    JSON.stringify(r),
    new Date(r.expires),
  ]);
  await p.query("DELETE FROM cometa_rooms WHERE expires_at < now()");
  await p.query("DELETE FROM cometa_limits WHERE expires_at < now()");
}
export async function withRoom<T>(
  code: string,
  fn: (r: Room, client?: PoolClient) => T | Promise<T>,
): Promise<T> {
  if (!/^[A-F0-9]{8}$/.test(code))
    throw new GameError("Código de sala inválido.");
  if (local())
    return lock(async () => {
      const file = path.join(directory, code + ".json");
      let room: Room;
      try {
        room = JSON.parse(await fs.readFile(file, "utf8"));
      } catch {
        throw new GameError("Sala não encontrada. Confira o código.", 404);
      }
      normalizeRoutes(room);
      const result = await fn(room);
      room.version++;
      await fs.writeFile(file + ".tmp", JSON.stringify(room), { mode: 0o600 });
      await fs.rename(file + ".tmp", file);
      return result;
    });
  const p = await pool(),
    c = await p.connect();
  try {
    await c.query("BEGIN");
    const result = await c.query(
      "SELECT state FROM cometa_rooms WHERE code=$1 FOR UPDATE",
      [code],
    );
    if (!result.rows.length)
      throw new GameError("Sala não encontrada. Confira o código.", 404);
    const room = result.rows[0].state as Room;
    normalizeRoutes(room);
    const response = await fn(room,c);
    room.version++;
    await c.query("UPDATE cometa_rooms SET state=$2 WHERE code=$1", [
      code,
      JSON.stringify(room),
    ]);
    await c.query("COMMIT");
    return response;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
const limits = new Map<string, { count: number; expires: number }>();
export async function rateLimit(key: string, max = 80, window = 60000) {
  if (local()) {
    const now = Date.now();
    if (limits.size > 1000)
      for (const [k, v] of limits) if (v.expires < now) limits.delete(k);
    const a = limits.get(key);
    if (!a || a.expires < now) {
      limits.set(key, { count: 1, expires: now + window });
      return;
    }
    if (++a.count > max)
      throw new GameError("Muitas tentativas. Aguarde um minuto.", 429);
    return;
  }
  const p = await pool();
  const result = await p.query(
    "INSERT INTO cometa_limits(key,count,expires_at) VALUES ($1,1,$2) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN cometa_limits.expires_at < now() THEN 1 ELSE cometa_limits.count+1 END, expires_at=CASE WHEN cometa_limits.expires_at < now() THEN EXCLUDED.expires_at ELSE cometa_limits.expires_at END RETURNING count",
    [key, new Date(Date.now() + window)],
  );
  if (result.rows[0].count > max)
    throw new GameError("Muitas tentativas. Aguarde um instante.", 429);
}
