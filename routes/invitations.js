import { Router } from "express";
import { limit } from "../middleware/security.js";
import { invitationController } from "../controllers/invitations.js";

export function invitationRoutes(guests, deadline) {
  const router = Router();
  const controller = invitationController(guests, deadline);
  router.use(limit(40, 5));
  router.post("/", controller.get);
  router.post("/open", controller.open);
  router.post("/rsvp", controller.rsvp);
  return router;
}
