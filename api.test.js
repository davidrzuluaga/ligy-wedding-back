import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import Postgres from "embedded-postgres";
import request from "supertest";
import { migrate } from "./migrations/index.js";
import { database, createConnection } from "./db.js";
import { createApp } from "./app.js";
import { profiles } from "./helpers/challenges.js";

test("Express with PostgreSQL, RLS and persisted sessions", async (t) => {
  const port = 54000 + Math.floor(Math.random() * 1000);
  const password = randomUUID();
  const pg = new Postgres({
    databaseDir: await mkdtemp(tmpdir() + "/wedding-"),
    port,
    user: "postgres",
    password,
    persistent: false,
    autoRehydrateSymlinks: true,
    onLog: () => {},
  });
  await pg.initialise();
  await pg.start();
  const client = pg.getPgClient();
  await client.connect();
  let data, owner;
  t.after(async () => {
    await data?.close();
    await owner?.close();
    await client.end();
    await pg.stop();
  });
  await client.query(
    "CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE wedding_app LOGIN PASSWORD '" +
      password +
      "'",
  );
  owner = createConnection(
    "postgres://postgres:" + password + "@127.0.0.1:" + port + "/postgres",
  );
  await client.query(`CREATE TABLE guests(
    id uuid PRIMARY KEY,code text NOT NULL UNIQUE,name text NOT NULL,phone text,
    passes integer NOT NULL DEFAULT 1,confirmed_passes integer NOT NULL DEFAULT 0,
    status text NOT NULL DEFAULT 'pending',dietary_preference text,dietary_notes text,notes text,
    created_at timestamptz NOT NULL,updated_at timestamptz NOT NULL);
    GRANT ALL ON guests TO anon;
    CREATE POLICY "Permitir lectura publica de invitados" ON guests TO anon USING(true);
    INSERT INTO guests(id,name,code,created_at,updated_at,notes) VALUES
    (gen_random_uuid(),'Legacy','old-code',now(),now(),NULL),
    (gen_random_uuid(),'Board','__ORDEN_MEJIA__',now(),now(),'{"stage":"verified","passedOrder":1}');`);
  assert.equal((await migrate(owner)).length, 3);
  assert.deepEqual(await migrate(owner), []);
  await client.query("GRANT wedding_api TO wedding_app");
  await client.query("SET ROLE anon");
  await assert.rejects(client.query("SELECT * FROM guests"), { code: "42501" });
  await client.query("RESET ROLE");
  data = database(
    "postgres://wedding_app:" + password + "@127.0.0.1:" + port + "/postgres",
  );
  assert.equal((await data.Progress.findByPk("mejia")).passedOrder, 1);
  const origin = "http://localhost:5173";
  const opts = { password, origin, secret: randomUUID(), deadline: Infinity };
  const app = createApp(data, opts);
  const agent = request.agent(app).set("Origin", origin);
  const admin = "/api/admin/guests";
  const invite = "/api/invite";
  await agent.get(admin).expect(401);
  await agent.post(admin).send({}).expect(401);
  await request(app).post("/api/login").send({ password }).expect(403);
  await agent.post("/api/login").send({ password: "bad" }).expect(401);
  await agent.post("/api/login").send({ password }).expect(204);
  const created = (
    await agent
      .post(admin)
      .send({ name: "Test", phone: "123", passes: 2, members: ["A", "B"] })
      .expect(201)
  ).body;
  const token = created.code;
  await agent
    .patch(admin + "/" + created.id)
    .send({ sent: true })
    .expect(204);
  await agent.post(invite).send({ token: "old-code" }).expect(404);
  await agent.post(invite).send({ token: created.id }).expect(404);
  const guest = request.agent(app).set("Origin", origin);
  const result = (await guest.post(invite).send({ token }).expect(200)).body;
  assert.equal(result.phone, undefined);
  assert.equal(result.id, undefined);
  await guest
    .post(invite + "/open")
    .send({ token })
    .expect(204);
  const reply = {
    token,
    status: "confirmed",
    confirmedPasses: 1,
    members: ["confirmed", "declined"],
    notes: "Hola",
  };
  const rsvp = invite + "/rsvp";
  await guest
    .post(rsvp)
    .send({ ...reply, passes: 5 })
    .expect(400);
  await guest
    .post(rsvp)
    .send({ ...reply, confirmedPasses: 3 })
    .expect(400);
  await guest.post(rsvp).send(reply).expect(200);
  await request(createApp(data, { ...opts, deadline: 0 }))
    .post(rsvp)
    .set("Origin", origin)
    .send(reply)
    .expect(403);
  const legacy = request
    .agent(createApp(data, { ...opts, legacy: true }))
    .set("Origin", origin);
  await legacy.post(invite).send({ token: "OLD-CODE" }).expect(200);
  const p = profiles[0],
    route = "/api/board/" + p.id;
  await guest.post(route).send({ accept: true }).expect(403);
  await guest.post(route).send({ answer: p.acceptedKeywords[0] }).expect(200);
  await guest.post(route).send({ accept: true }).expect(200);
  assert.equal((await guest.get("/api/board")).body[p.id].stage, "accepted");
  await legacy.post(invite).send({ token: p.dbCode }).expect(404);
  const rows = (await agent.get(admin).expect(200)).body;
  assert.equal(rows.length, 2);
  assert.equal(rows[1].openCount, 1);
  assert.equal(rows[1].members[0].name, "A");
  assert.equal(rows[1].notes, "Hola");
  await agent
    .delete(admin + "/" + created.id)
    .send({})
    .expect(204);
  await agent.post("/api/logout").send({}).expect(204);
  await agent.get(admin).expect(401);
});
