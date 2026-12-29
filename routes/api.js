import { Router } from "express";
import { authRoutes } from "./auth.js";
import { adminRoutes } from "./admin.js";
import { invitationRoutes } from "./invitations.js";
import { boardRoutes } from "./board.js";
import { guestService } from "../services/guests.js";
import { boardService } from "../services/board.js";

export function apiRoutes(data, { password, legacy, deadline }) {
  const api = Router();
  const guests = guestService(data, legacy);
  api.use(authRoutes(password));
  api.use("/admin", adminRoutes(guests));
  api.use("/invite", invitationRoutes(guests, deadline));
  api.use("/board", boardRoutes(boardService(data)));
  return api;
}
