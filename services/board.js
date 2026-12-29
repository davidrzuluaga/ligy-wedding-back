import { Op } from "sequelize";
import { profiles } from "../helpers/challenges.js";
export function boardService({ db, Guest }) {
  async function board(transaction) {
    const rows = await Guest.findAll({
      where: { code: { [Op.in]: profiles.map((p) => p.dbCode) } },
      transaction,
    });
    const result = {};
    for (const { id, dbCode } of profiles) {
      const row = rows.find((r) => r.code === dbCode);
      let info = {};
      try {
        info = JSON.parse(row?.notes || "{}") || {};
      } catch {
        /* legacy plain notes */
      }
      const stage =
        row?.status === "confirmed"
          ? "accepted"
          : info.stage === "verified"
            ? "verified"
            : "locked";
      result[id] = {
        id,
        stage,
        passedOrder: Number(info.passedOrder) || null,
        oathSigned: stage === "accepted",
        verifiedAt: info.verifiedAt || null,
        acceptedAt: info.acceptedAt || null,
        updatedAt: row?.updatedAt,
      };
    }
    return result;
  }

  function advance({ id, dbId, dbCode }, accept) {
    return db.transaction(async (transaction) => {
      await db.query("SELECT pg_advisory_xact_lock(31012027)", { transaction });
      const all = await board(transaction);
      const item = all[id];
      const now = new Date().toISOString();
      if (item.stage === "locked") {
        item.passedOrder =
          Math.max(...Object.values(all).map((p) => p.passedOrder || 0)) + 1;
        item.verifiedAt = now;
        item.stage = "verified";
      }
      if (accept) {
        item.stage = "accepted";
        item.oathSigned = true;
        item.acceptedAt ||= now;
      }
      item.updatedAt = now;
      await Guest.upsert(
        {
          id: dbId,
          code: dbCode,
          name: "[ORDEN] " + id,
          passes: 1,
          status: item.oathSigned ? "confirmed" : "pending",
          confirmedPasses: item.oathSigned ? 1 : 0,
          notes: JSON.stringify(item),
        },
        {
          transaction,
          fields: ["status", "confirmedPasses", "notes", "updatedAt"],
        },
      );
      return item;
    });
  }
  return { board, advance };
}
