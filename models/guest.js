import { DataTypes as T } from "sequelize";
export function defineGuest(db) {
  return db.define(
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
}
