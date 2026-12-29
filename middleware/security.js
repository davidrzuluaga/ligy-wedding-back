import { rateLimit } from "express-rate-limit";
import { z } from "zod";
export const limit = (n, minutes = 1) =>
  rateLimit({
    windowMs: minutes * 60000,
    limit: n,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  });

export const loginLimit = () =>
  rateLimit({ windowMs: 900000, limit: 6, skipSuccessfulRequests: true });
export const requireAdmin = (req, res, next) =>
  req.session.admin === true ? next() : res.sendStatus(401);
export const checkOrigin = (origin) => (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    req.method !== "GET" &&
    (req.get("origin") !== origin || !req.is("application/json"))
  ) {
    return res.sendStatus(403);
  }
  next();
};
export const handleError = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof z.ZodError || err.status === 400)
    return res.sendStatus(400);
  if (err.status === 413) return res.sendStatus(413);
  console.error("API request failed", err.name);
  res.sendStatus(500);
};
