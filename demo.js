// Local only. No production credentials or connection strings are read.
import { randomUUID } from "node:crypto";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import Postgres from "embedded-postgres";
import { migrate } from "./migrations/index.js";
import { database, createConnection } from "./db.js";
import { createApp } from "./app.js";

const port = 54000 + Math.floor(Math.random() * 1000);
const dbPassword = randomUUID();
const pg = new Postgres({
  databaseDir: await mkdtemp(tmpdir() + "/wedding-demo-"),
  port,
  user: "postgres",
  password: dbPassword,
  persistent: false,
  autoRehydrateSymlinks: true,
  onLog: () => {},
});
await pg.initialise();
await pg.start();
const client = pg.getPgClient();
await client.connect();
const owner = createConnection(
  "postgres://postgres:" + dbPassword + "@127.0.0.1:" + port + "/postgres",
);
await migrate(owner);
await owner.close();
await client.query(
  "CREATE ROLE wedding_app LOGIN PASSWORD '" +
    dbPassword +
    "' IN ROLE wedding_api",
);
await client.end();
const data = database(
  "postgres://wedding_app:" + dbPassword + "@127.0.0.1:" + port + "/postgres",
);
const password = randomUUID();
const demo = await data.Guest.create({
  name: "Familia Demo",
  passes: 2,
  code: randomUUID(),
});
const origin = "http://localhost:5173";
const app = createApp(data, { password, origin, secret: randomUUID() });
const server = app.listen(3001, "127.0.0.1", () => {
  console.log(
    "Temporary local database. All demo changes disappear on shutdown.",
  );
  console.log("Demo invitation", origin + "/#token=" + demo.invitationToken);
  console.log("Demo admin password", password);
});
for (const signal of ["SIGTERM", "SIGINT"])
  process.once(signal, () =>
    server.close(async () => {
      await data.close();
      await pg.stop();
    }),
  );
