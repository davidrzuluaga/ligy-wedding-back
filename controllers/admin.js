import { creation, guestId, delivery } from "../validation/guests.js";
const adminView = ({ invitationToken, code, ...fields }) => ({
  ...fields,
  code: invitationToken,
});

export function adminController(guests) {
  return {
    async list(req, res) {
      res.json((await guests.list()).map(adminView));
    },
    async create(req, res) {
      const input = creation.parse(req.body);
      const guest = await guests.create(input);
      res.status(201).json(adminView(guest));
    },
    async remove(req, res) {
      const removed = await guests.remove(guestId.parse(req.params.id));
      res.sendStatus(removed ? 204 : 404);
    },
    async markSent(req, res) {
      const { sent } = delivery.parse(req.body);
      const changed = await guests.markSent(guestId.parse(req.params.id), sent);
      res.sendStatus(changed ? 204 : 404);
    },
  };
}
