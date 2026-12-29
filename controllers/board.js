import { z } from "zod";
import { profiles, validateCaballeroAnswer } from "../helpers/challenges.js";
export function boardController(service) {
  return {
    async list(req, res) {
      res.json(await service.board());
    },
    async submit(req, res) {
      const profile = profiles.find((p) => p.id === req.params.id);
      if (!profile) return res.sendStatus(404);
      const { id, personalNote } = profile;
      const action = z
        .union([
          z.strictObject({ answer: z.string().min(1).max(160) }),
          z.strictObject({ accept: z.literal(true) }),
        ])
        .parse(req.body);
      if (
        action.accept
          ? !req.session.knights?.includes(id)
          : !validateCaballeroAnswer(profile, action.answer).valid
      ) {
        return res.sendStatus(403);
      }

      const entry = await service.advance(profile, action.accept);
      req.session.knights = [...new Set([...(req.session.knights || []), id])];
      res.json({ entry, personalNote });
    },
  };
}
