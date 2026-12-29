import test from "node:test";
import assert from "node:assert/strict";
import { attendanceChanges } from "./services/attendance.js";

const party = { passes: 2, members: [{ name: "A" }, { name: "B" }] };
const reply = {
  members: ["confirmed", "declined"],
  confirmedPasses: 1,
  status: "confirmed",
  notes: "OK",
};

test("partial attendance preserves the guest list and ignores extra fields", () => {
  const result = attendanceChanges(party, { ...reply, passes: 20 });
  assert.deepEqual(result, {
    ...reply,
    members: [
      { name: "A", status: "confirmed" },
      { name: "B", status: "declined" },
    ],
  });
});
test("inconsistent responses cannot update an invitation", () => {
  for (const change of [
    { members: [] },
    { confirmedPasses: 2 },
    { status: "declined" },
  ])
    assert.equal(attendanceChanges(party, { ...reply, ...change }), null);
});
test("unnamed parties may decline or use up to their allocation", () => {
  for (const count of [0, 1, 2, 3]) {
    const result = attendanceChanges(
      { passes: 2 },
      {
        members: [],
        confirmedPasses: count,
        status: count ? "confirmed" : "declined",
      },
    );
    assert.equal(Boolean(result), count <= 2);
  }
});
