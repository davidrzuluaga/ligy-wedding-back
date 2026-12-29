import { DataTypes as T } from "sequelize";

export function defineProgress(db) {
  return db.define(
    "Progress",
    {
      id: { type: T.TEXT, primaryKey: true },
      stage: { type: T.TEXT, allowNull: false },
      passedOrder: T.INTEGER,
      verifiedAt: T.DATE,
      acceptedAt: T.DATE,
    },
    { tableName: "caballero_progress", underscored: true, createdAt: false },
  );
}
