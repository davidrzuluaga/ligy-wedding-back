import { Router } from "express";
import { limit } from "../middleware/security.js";
import { boardController } from "../controllers/board.js";

export function boardRoutes(service) {
  const router = Router();
  const controller = boardController(service);
  router.get("/", limit(60), controller.list);
  router.post("/:id", limit(15, 5), controller.submit);
  return router;
}
