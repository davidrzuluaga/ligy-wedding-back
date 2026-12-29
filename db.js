import { Sequelize } from "sequelize";
import pg from "pg";
import session from "express-session";
import connect from "connect-pg-simple";

import { defineGuest } from "./models/guest.js";
import { defineProgress } from "./models/progress.js";

// Sequelize's Postgres adapter does not forward enableChannelBinding.
class PostgresClient extends pg.Client {
  constructor(config) {
    super({ ...config, enableChannelBinding: true });
  }
}

export function createConnection(url) {
  const parsed = new URL(url);
  const ssl = parsed.searchParams.get("sslmode");
  return new Sequelize(
    parsed.pathname.slice(1),
    decodeURIComponent(parsed.username),
    decodeURIComponent(parsed.password),
    {
      dialect: "postgres",
      host: parsed.hostname,
      port: Number(parsed.port || 5432),
      logging: false,
      dialectModule: { ...pg, Client: PostgresClient },
      dialectOptions: {
        connectionTimeoutMillis: 15000,
        ssl: ssl && ssl !== "disable" ? { rejectUnauthorized: true } : false,
      },
    },
  );
}

export function database(url) {
  const db = createConnection(url);
  const Guest = defineGuest(db);
  const Progress = defineProgress(db);
  const Store = connect(session);
  const pool = new pg.Pool({
    connectionString: url,
    enableChannelBinding: true,
    max: 3,
  });
  const store = new Store({
    pool,
    tableName: "wedding_sessions",
    disableTouch: true,
  });
  return {
    db,
    Guest,
    Progress,
    store,
    async close() {
      await store.close();
      await pool.end();
      await db.close();
    },
  };
}
