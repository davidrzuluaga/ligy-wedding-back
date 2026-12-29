import { readFile, readdir } from "node:fs/promises";
import { QueryTypes } from "sequelize";

export async function migrate(db) {
  const dir = new URL("./", import.meta.url);
  const files = (await readdir(dir))
    .filter((name) => /^\d+-.+\.sql$/.test(name))
    .sort();
  return db.transaction(async (transaction) => {
    const run = (sql, options = {}) =>
      db.query(sql, { transaction, ...options });
    await run("SET LOCAL lock_timeout = '10s'");
    await run("SELECT pg_advisory_xact_lock(31012028)");
    await run(`CREATE TABLE IF NOT EXISTS public.wedding_migrations (
      name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`);
    const applied = await run("SELECT name FROM public.wedding_migrations", {
      type: QueryTypes.SELECT,
    });
    const pending = files.filter(
      (name) => !applied.some((row) => row.name === name),
    );
    for (const name of pending) {
      await run(await readFile(new URL(name, dir), "utf8"));
      await run("INSERT INTO public.wedding_migrations(name) VALUES ($1)", {
        bind: [name],
      });
    }
    return pending;
  });
}
