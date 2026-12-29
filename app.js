import express from "express";
import helmet from "helmet";
import session from "express-session";
import { apiRoutes } from "./routes/api.js";
import { checkOrigin, handleError } from "./middleware/security.js";
export function createApp(
  data,
  {
    password,
    secret,
    origin,
    production = false,
    proxy = 0,
    legacy = false,
    deadline = Date.parse("2027-01-04T00:00:00-05:00"),
  },
) {
  const app = express();
  app.set("trust proxy", proxy);

  app.use(helmet(), checkOrigin(origin), express.json({ limit: "32kb" }));
  app.use(
    session({
      name: "wedding.sid",
      secret,
      store: data.store,
      resave: false,
      saveUninitialized: false,
      cookie: {
        path: "/api",
        secure: production,
        sameSite: "strict",
        httpOnly: true,
        maxAge: 4 * 3600000,
      },
    }),
  );

  app.use("/api", apiRoutes(data, { password, legacy, deadline }));
  app.use(handleError);
  return app;
}
