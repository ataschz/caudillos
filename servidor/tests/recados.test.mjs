import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { endpoint } from "./panel.mjs";
import { site } from "./site.mjs";

const PHONE =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const VERSION = "2026-12-29 23:10 UTC";

async function town(t) {
  const { db, mf } = await site(t, { DOMINIOS_SUERTE: "calma" });
  const call = async (action, body, who, expected = 200) => {
    const { url, from } = endpoint(action, who?.name === "Cartero");
    const res = await mf.dispatchFetch(url, {
      body: JSON.stringify({ name: who?.name ?? "nobody", ...body }),
      headers: {
        "cf-connecting-ip": randomBytes(4).join("."),
        "content-type": "application/json",
        cookie: who?.cookie ?? "",
        origin: from,
        "user-agent": PHONE,
      },
      credentials: "omit",
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const join = async (name, first = "Ana") => {
    const password = randomBytes(18).toString("hex");
    const { cookie } = await call("register", { name, password });
    const who = { cookie, name, password };
    if (first) {
      const caudillo = {
        emblem: 1,
        faction: 1,
        first,
        last: "Funes",
        portrait: 1,
        skill: 1,
        story: "",
      };
      await call("caudillo", { caudillo, caudilloRevision: 0 }, who);
    }
    return who;
  };
  const tell = (who, kind, text, expected, more) =>
    call(
      "recado",
      { note: { kind, text, version: VERSION, ...more } },
      who,
      expected
    );
  return { call, db, join, mf, tell };
}

test("A note carries what the page says and only the team reads it", async (t) => {
  const { call, db, join, mf, tell } = await town(t);
  const [ana, owner, carrier] = await Promise.all([
    join("Rosario"),
    join("Gobierno", "Juan"),
    join("Cartero", "Luz"),
  ]);
  await call(
    "recado",
    { note: { kind: "idea", text: "Hola" } },
    undefined,
    401
  );
  await tell(ana, "idea", "  Un \n puerto\u202e <b>grande</b> @todos ", 200, {
    // Nothing else is taken, whatever the browser says.
    caudillo: "Otro",
    device: "Mi casa",
    place: "120, 85",
  });
  await tell(ana, "error", "No carga el mapa");
  await tell(ana, "error", "Versión rara", 200, { version: "<script>" });

  // Nobody else learns that there is such a list.
  await call("recados", {}, ana, 404);
  await call("recados", {}, carrier, 404);
  await db
    .prepare(
      `INSERT INTO panel_roles SELECT id,'admin','seed',1 FROM "user" WHERE username='gobierno'`
    )
    .run();
  await db
    .prepare(
      `INSERT INTO cartero SELECT id FROM "user" WHERE username='cartero'`
    )
    .run();
  const { notes } = await call("recados", {}, owner);
  assert.deepEqual(
    notes.map(({ at, id, ...n }) => n),
    [
      {
        caudillo: "Ana Funes",
        device: "Chrome en celular",
        kind: "error",
        seen: 0,
        text: "Versión rara",
        version: "",
      },
      {
        caudillo: "Ana Funes",
        device: "Chrome en celular",
        kind: "error",
        seen: 0,
        text: "No carga el mapa",
        version: VERSION,
      },
      {
        caudillo: "Ana Funes",
        device: "",
        kind: "idea",
        seen: 0,
        text: "Un puerto <b>grande</b> @todos",
        version: "",
      },
    ]
  );

  // Who carries them reads and marks them, and nothing else of the panel.
  const seen = await call(
    "recados",
    { seenNotes: [notes[0].id, "x"] },
    carrier
  );
  assert.deepEqual(
    seen.notes.map((n) => [n.text, n.seen]),
    [
      ["No carga el mapa", 0],
      ["Un puerto <b>grande</b> @todos", 0],
      ["Versión rara", 1],
    ]
  );
  for (const door of ["metricas", "jugadores", "denuncias", "respaldo"]) {
    await call(door, {}, carrier, 404);
  }

  // They go away with the account, and after some time.
  await tell(owner, "idea", "Queda");
  await call("delete", { password: ana.password }, ana);
  const left = async () => (await call("recados", {}, owner)).notes.length;
  assert.equal(await left(), 1);
  await db
    .prepare("UPDATE recado SET at=?")
    .bind(Date.now() - 91 * 86_400_000)
    .run();
  const worker = await mf.getWorker();
  await worker.scheduled({ cron: "17 7 * * *" });
  assert.equal(await left(), 0);
});

test("There is an end to how many and how long", async (t) => {
  const { db, join, tell } = await town(t);
  const [ana, nobody] = await Promise.all([
    join("Rosario"),
    join("Recien", null),
  ]);
  for (const text of ["", "   ", "\u202e", "...", undefined, 7, {}]) {
    await tell(ana, "idea", text, 409);
  }
  for (const kind of ["", "queja", undefined, ["idea"]]) {
    await tell(ana, kind, "Hola", 409);
  }
  await tell(nobody, "idea", "Hola", 409);
  await tell(ana, "idea", "x".repeat(900));
  // The same twice is one, also when it was sent again without an answer.
  await Promise.all([1, 2, 3].map(() => tell(ana, "error", "Se cortó")));
  const count = async () =>
    (await db.prepare("SELECT COUNT(*) AS n FROM recado").first()).n;
  assert.equal(await count(), 2);
  const { long } = await db
    .prepare("SELECT MAX(length(text)) AS long FROM recado")
    .first();
  assert.equal(long, 500);
  const many = await Promise.allSettled(
    Array.from({ length: 8 }, (_, n) => tell(ana, "idea", `Idea ${n}`))
  );
  assert.equal(many.filter((m) => m.status === "fulfilled").length, 3);
  assert.equal(await count(), 5);
  await tell(ana, "error", "Se cortó");
  await tell(ana, "idea", "Otra", 409);
  await db.prepare("UPDATE recado SET at=at-86400001").run();
  await tell(ana, "idea", "Otra");
});
