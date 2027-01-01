import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { origin, site } from "./site.mjs";

// The team may change the name of somebody. They are told when they come back,
// and everybody else reads the new one, also in the world.

const caudillo = {
  emblem: 2,
  faction: 4,
  first: "María",
  last: "Pérez",
  portrait: 6,
  skill: 1,
  story: "",
};

test("Whoever was given another name is told, and the world knows it", async (t) => {
  const { db, mf } = await site(t);
  let cookie = "";
  const call = async (action, body = {}) => {
    const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", cookie, origin },
      method: "POST",
    });
    cookie ||= res.headers.get("set-cookie")?.split(";")[0] ?? "";
    const data = await res.json();
    assert.equal(res.status, 200, `${action}: ${data.error}`);
    return data;
  };
  const password = randomBytes(18).toString("hex");
  await call("register", { name: "Before_1", password });
  assert.equal((await call("session")).renamed, undefined);
  await call("caudillo", { caudillo, caudilloRevision: 0, name: "Before_1" });
  const play = (name) => call("mundo", { name, order: { op: "estado" } });
  const worlds = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const known = async () => {
    const res = await worlds
      .get(worlds.idFromName("virreinato-2"))
      .fetch("https://mundo/respaldo", { body: "{}", method: "POST" });
    return (await res.json()).tables.player.map((p) => p.user);
  };
  await play("Before_1");
  assert.deepEqual(await known(), ["Before_1"]);

  await db
    .prepare(
      'UPDATE "user" SET name=?1, username=lower(?1), "displayUsername"=\'\' WHERE username=?2'
    )
    .bind("After_1", "before_1")
    .run();
  const back = await call("session");
  assert.equal(back.user, "After_1");
  assert.equal(back.renamed, true);
  await play("After_1");
  assert.deepEqual(await known(), ["After_1"]);
});
