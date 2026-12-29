import { timingSafeEqual, createHash } from "node:crypto";
import { z } from "zod";
const digest = (value) => createHash("sha256").update(value).digest();

export function authController(password) {
  async function login(req, res, next) {
    const input = z.string().max(512).parse(req.body?.password);
    if (!timingSafeEqual(digest(input), digest(password)))
      return res.sendStatus(401);
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.admin = true;
      req.session.save((error) => (error ? next(error) : res.sendStatus(204)));
    });
  }
  function logout(req, res, next) {
    req.session.destroy((err) =>
      err
        ? next(err)
        : res.clearCookie("wedding.sid", { path: "/api" }).sendStatus(204),
    );
  }
  return { login, logout };
}
