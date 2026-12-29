import { profiles } from "../helpers/challenges.js";
export function boardService({ db, Progress }) {
  async function board(transaction) {
    const rows = await Progress.findAll({ transaction, raw: true });
    const result = {};
    for (const { id } of profiles) {
      const row = rows.find((r) => r.id === id);
      result[id] = {
        id,
        stage: row?.stage ?? "locked",
        passedOrder: row?.passedOrder ?? null,
        oathSigned: row?.stage === "accepted",
        verifiedAt: row?.verifiedAt ?? null,
        acceptedAt: row?.acceptedAt ?? null,
        updatedAt: row?.updatedAt,
      };
    }
    return result;
  }

  function advance({ id }, accept) {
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
      const { stage, passedOrder, verifiedAt, acceptedAt } = item;
      await Progress.upsert(
        { id, stage, passedOrder, verifiedAt, acceptedAt },
        { transaction },
      );
      return item;
    });
  }
  return { board, advance };
}
