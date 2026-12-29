import { attendanceChanges } from "./attendance.js";
import { Op, literal, fn, col, where } from "sequelize";
import { randomUUID } from "node:crypto";
import { guestId } from "../validation/guests.js";
const regular = { code: { [Op.notLike]: String.raw`\_\_ORDEN\_%` } };

export function guestService({ db, Guest }, legacy) {
  async function list() {
    return Guest.findAll({
      where: regular,
      raw: true,
      order: [["name", "ASC"]],
    });
  }
  async function create({ members, ...values }) {
    const guest = await Guest.create({
      ...values,
      code: randomUUID(),
      members: members.map((name) => ({ name, status: "pending" })),
    });
    return guest.toJSON();
  }
  function remove(id) {
    return Guest.destroy({ where: { ...regular, id } });
  }
  async function markSent(id, sent) {
    const [count] = await Guest.update(
      { sentAt: sent ? new Date() : null },
      { where: { ...regular, id } },
    );

    return count;
  }
  async function find(token, transaction) {
    const uuid = guestId.safeParse(token).success;
    const matches = uuid ? [{ invitationToken: token }] : [];
    if (legacy) {
      if (uuid) matches.push({ id: token });
      matches.push(where(fn("lower", col("code")), token.toLowerCase()));
    }
    if (!matches.length) return null;
    return Guest.findOne({
      where: { ...regular, [Op.or]: matches },
      transaction,
      lock: !!transaction,
    });
  }

  async function recordOpen(token) {
    const row = await find(token);
    if (!row) return false;
    await Guest.update(
      {
        openedAt: literal("COALESCE(opened_at, NOW())"),
        lastOpenedAt: new Date(),
        openCount: literal("COALESCE(open_count, 0) + 1"),
      },
      { where: { id: row.id } },
    );

    return true;
  }
  function rsvp({ token, members, status, confirmedPasses, notes }) {
    return db.transaction(async (transaction) => {
      const row = await find(token, transaction);
      if (!row) return { status: 404 };
      const changes = attendanceChanges(row, {
        members,
        status,
        confirmedPasses,
        notes,
      });
      if (!changes) return { status: 400 };
      const guest = await row.update(changes, { transaction });
      return { status: 200, guest };
    });
  }
  return { list, create, remove, markSent, find, recordOpen, rsvp };
}
