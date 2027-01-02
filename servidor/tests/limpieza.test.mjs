import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { landFor } from "./past.mjs";
import { site } from "./site.mjs";

const OLD = "virreinato-1";
const NEW = "virreinato-2";
const seat = (n) => ({
  caudillo: {
    emblem: 0,
    faction: n % 5,
    first: "Ñata",
    last: "Sosa",
    portrait: 0,
    skill: 1,
  },
  id: `persona-${n}`,
  user: `Persona${n}`,
});

test("The world left behind is emptied, and never another one", async (t) => {
  const { db, mf } = await site(t, { DOMINIOS_SUERTE: "calma" });
  const all = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const ask = (name, action, body = {}) =>
    all.get(all.idFromName(name)).fetch(`https://mundo/${action}`, {
      body: JSON.stringify(body),
      method: "POST",
    });
  const order = (n) => ({
    name: "Posta",
    op: "fundacion",
    province: landFor(n),
  });
  const people = async (name) =>
    (await (await ask(name, "respaldo")).json()).tables.player.length;
  const night = async () => {
    await (await mf.getWorker()).scheduled({ cron: "17 7 * * *" });
    await new Promise((resolve) => setTimeout(resolve, 1500));
  };

  await ask(OLD, "orden", { order: order(1), seat: seat(1) });
  assert.equal(await people(OLD), 1);
  // Nobody in the new one: something is wrong, and nothing is touched.
  await night();
  assert.equal(await people(OLD), 1);

  await db
    .prepare(
      `INSERT INTO "user" (id,name,username,email,emailVerified,createdAt,updatedAt) VALUES ('persona-2','Persona2','persona2','p@x',0,0,0)`
    )
    .run();
  await ask(NEW, "orden", { order: order(2), seat: seat(2) });
  await night();
  assert.equal(await people(NEW), 1);
  await assert.rejects(people(OLD), "it has nothing left");
  assert.equal((await ask(NEW, "vaciar")).status, 409);
  assert.equal(await people(NEW), 1);
});

test("Only the accounts of the checks are deleted", async (t) => {
  const { db } = await site(t);
  const people = [
    ["a", "Prueba0a1b2c", '{"first":"Prueba","last":"Prueba"}'],
    ["b", "Pruebaffffff", null],
    ["c", "Prueba0a1b2d", '{"first":"Juan","last":"Prueba"}'],
    ["d", "Prueba", '{"first":"Prueba","last":"Prueba"}'],
    ["e", "PruebaFacund", '{"first":"Prueba","last":"Prueba"}'],
  ];
  for (const [id, name, caudillo] of people) {
    await db
      .prepare(
        `INSERT INTO "user" (id,name,email,emailVerified,createdAt,updatedAt) VALUES (?,?,?,0,0,0)`
      )
      .bind(id, name, `${id}@x`)
      .run();
    await db
      .prepare("INSERT INTO player (user_id,caudillo) VALUES (?,?)")
      .bind(id, caudillo)
      .run();
  }
  const file = await readFile("migrations/0009_cuentas_de_prueba.sql", "utf8");
  await db.prepare(file).run();
  const { results } = await db
    .prepare('SELECT id FROM "user" ORDER BY id')
    .all();
  assert.deepEqual(
    results.map((r) => r.id),
    ["c", "d", "e"]
  );
  const left = await db.prepare("SELECT COUNT(*) AS n FROM player").first();
  assert.equal(left.n, 3);
});
