import { z } from "zod";
const name = z.string().trim().min(1).max(200);
const creation = z
  .strictObject({
    name,
    phone: z.string().max(50).optional(),
    passes: z.int().min(1).max(100),
    members: z.array(name).max(100).default([]),
  })
  .refine(({ members, passes }) => members.length <= passes);
const lookup = z.strictObject({ token: z.string().trim().min(1).max(128) });
const choice = z.enum(["confirmed", "declined"]);
const reply = lookup.extend({
  status: choice,
  confirmedPasses: z.int().nonnegative(),
  members: z.array(choice).max(100),
  notes: z.string().max(4000),
});
export const guestId = z.uuid();
export const delivery = z.strictObject({ sent: z.boolean() });
export { creation, lookup, reply };
