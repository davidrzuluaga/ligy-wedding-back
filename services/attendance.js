// Reconstruct names from the locked row. Guests supply attendance choices only.
export function attendanceChanges(
  row,
  { members, status, confirmedPasses, notes },
) {
  const people = row.members ?? [];
  if (members.length !== people.length || confirmedPasses > row.passes)
    return null;
  const expectedStatus = confirmedPasses > 0 ? "confirmed" : "declined";
  if (status !== expectedStatus) return null;
  const attending = members.filter((choice) => choice === "confirmed").length;
  if (people.length && attending !== confirmedPasses) return null;

  return {
    status,
    confirmedPasses,
    notes,
    members: people.map(({ name }, index) => ({
      name,
      status: members[index],
    })),
  };
}
