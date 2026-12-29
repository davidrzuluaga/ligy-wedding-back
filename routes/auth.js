import { Router } from "express";
import { loginLimit } from "../middleware/security.js";
import { authController } from "../controllers/auth.js";

export function authRoutes(password) {
  const router = Router();
  const controller = authController(password);
  router.post("/login", loginLimit(), controller.login);
  router.post("/logout", controller.logout);
  return router;
}
