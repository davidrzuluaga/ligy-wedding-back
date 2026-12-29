import { createConnection } from "./db.js";
import { migrate } from "./migrations/index.js";

const url = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;
if (!url) throw Error("Configure MIGRATION_DATABASE_URL or DATABASE_URL");
const db = createConnection(url);
try {
  const names = await migrate(db);
  console.log(
    names.length ? "Applied " + names.join(", ") : "Database up to date",
  );
} catch (error) {
  console.error(
    "Migration failed",
    error.original?.code || error.name,
    error.original?.message,
  );
  process.exitCode = 1;
} finally {
  await db.close();
}
