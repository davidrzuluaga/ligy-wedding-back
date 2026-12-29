import { Sequelize, DataTypes as T } from "sequelize";
import pg from "pg";
import session from "express-session";
import connect from "connect-pg-simple";

export function database(url) {
  const db = new Sequelize(url, { logging: false, dialect: "postgres" });
  const Guest = db.define(
    "Guest",
    {
      id: { type: T.UUID, primaryKey: true, defaultValue: T.UUIDV4 },
      invitationToken: { type: T.UUID, defaultValue: T.UUIDV4 },
      code: T.TEXT,
      name: T.TEXT,
      phone: T.TEXT,
      passes: T.INTEGER,
      confirmedPasses: T.INTEGER,
      members: T.JSONB,
      status: T.TEXT,
      dietaryPreference: T.TEXT,
      dietaryNotes: T.TEXT,
      notes: T.TEXT,
      sentAt: T.DATE,
      openedAt: T.DATE,
      lastOpenedAt: T.DATE,
      openCount: T.INTEGER,
    },
    { tableName: "guests", underscored: true, createdAt: false },
  );
  const Store = connect(session);
  const pool = new pg.Pool({ connectionString: url, max: 3 });
  const store = new Store({
    pool,
    tableName: "wedding_sessions",
    disableTouch: true,
  });
  return {
    db,
    Guest,
    store,
    async close() {
      await store.close();
      await pool.end();
      await db.close();
    },
  };
}
