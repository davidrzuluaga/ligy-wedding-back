import { Router } from "express";
import { requireAdmin } from "../middleware/security.js";
import { adminController } from "../controllers/admin.js";

export function adminRoutes(guests) {
  const router = Router();
  const controller = adminController(guests);
  router.use(requireAdmin);
  router.route("/guests").get(controller.list).post(controller.create);
  router
    .route("/guests/:id")
    .patch(controller.markSent)
    .delete(controller.remove);
  return router;
}
