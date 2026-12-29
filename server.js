import { database } from "./db.js";
import { createApp } from "./app.js";

const {
  DATABASE_URL,
  ADMIN_PASSWORD,
  SESSION_SECRET,
  APP_ORIGIN,
  NODE_ENV,
  PORT = 3001,
  HOST = "127.0.0.1",
  TRUST_PROXY_HOPS = "0",
} = process.env;
const production = NODE_ENV === "production";
if (
  !DATABASE_URL ||
  !APP_ORIGIN ||
  new URL(APP_ORIGIN).origin !== APP_ORIGIN ||
  !ADMIN_PASSWORD ||
  ADMIN_PASSWORD.length < 16 ||
  ADMIN_PASSWORD.length > 512 ||
  !SESSION_SECRET ||
  SESSION_SECRET.length < 32 ||
  !/^\d+$/.test(TRUST_PROXY_HOPS)
)
  throw Error("Check the API configuration against .env.example");
if (
  production &&
  (!APP_ORIGIN.startsWith("https://") ||
    new URL(DATABASE_URL).searchParams.get("sslmode") !== "verify-full")
) {
  throw Error("Production requires HTTPS and PostgreSQL sslmode=verify-full");
}
const data = database(DATABASE_URL);
await data.Guest.findOne();
const app = createApp(data, {
  password: ADMIN_PASSWORD,
  secret: SESSION_SECRET,
  origin: APP_ORIGIN,
  production,
  proxy: Number(TRUST_PROXY_HOPS),
  legacy: process.env.ALLOW_LEGACY_LINKS === "true",
});
const server = app.listen(Number(PORT), HOST, () =>
  console.log("Wedding API listening on port", PORT),
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.once(signal, () => server.close(() => data.close()));
