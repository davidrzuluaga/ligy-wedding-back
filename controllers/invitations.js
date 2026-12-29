import { lookup, reply } from "../validation/guests.js";
function publicView(g) {
  const { name, passes, confirmedPasses, members, status, notes } = g;
  return { name, passes, confirmedPasses, members, status, notes };
}

export function invitationController(guests, deadline) {
  return {
    async get(req, res) {
      const guest = await guests.find(lookup.parse(req.body).token);
      if (!guest) return res.sendStatus(404);
      res.json(publicView(guest));
    },
    async open(req, res) {
      const found = await guests.recordOpen(lookup.parse(req.body).token);
      res.sendStatus(found ? 204 : 404);
    },
    async rsvp(req, res) {
      if (Date.now() >= deadline) return res.sendStatus(403);
      const result = await guests.rsvp(reply.parse(req.body));
      if (!result.guest) return res.sendStatus(result.status);
      res.json(publicView(result.guest));
    },
  };
}
