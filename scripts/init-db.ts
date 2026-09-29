import { pool } from "../lib/store";
async function main() {
  if (!process.env.DATABASE_URL) throw new Error("Defina DATABASE_URL.");
  const db = await pool();
  await db.end();
  console.log("Tabelas de COMETA preparadas.");
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
