import assert from "node:assert/strict";
import test, { describe } from "node:test";
import { open, row, town } from "./niebla.mjs";
import { revised } from "./past.mjs";
import "./workers.mjs";

// Chasquis who look at a town of somebody else, on the compiled worker: what
// they bring, what never leaves the server and what the owner hears.

const { spyOn, visitTo } = await import("../src/miradas.ts");
const HASTE = 8000;
const HOUR = 3_600_000;
const [HOME, THEIRS, FRIEND, FAR] = row(0, 6, 3, 40);
const sum = (list) => list.reduce((a, b) => a + b, 0);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Numbers that are nowhere else, so they are easy to find if they get out.
const LEVELS = [7, 3, 4, 2, 5, 6, 8, 3, 0, 2];
const STAFF = [37, 11, 9, 0];
const RES = [23_457, 23_458, 23_459, 23_461, 23_462];
const STORES = RES.map((n) => String(n).slice(0, 3));

/** Persona0 next to Persona1, of another faction, and Persona2, of their own. */
async function neighbours(t, theirs = {}, haste = HASTE, riders = 3, env = {}) {
  const all = await open(t, {
    env,
    factions: [2, 3, 2, 3],
    haste,
    riders,
    rows: [
      town(1, 0, HOME),
      town(2, 1, THEIRS, {
        levels: LEVELS,
        res: RES,
        troops: STAFF,
        ...theirs,
      }),
      town(3, 2, FRIEND, { levels: LEVELS, res: RES, troops: STAFF }),
      town(4, 3, FAR, { levels: LEVELS, res: RES, troops: STAFF }),
    ],
  });
  const send = ([x, y], modo, more = {}, refused = undefined) =>
    all.ask(0, { modo, op: "chasqui", town: 1, x, y, ...more }, refused);
  /** Sends them and waits for what they tell. */
  const trip = async (cell, modo, more) => {
    const { reports } = await send(cell, modo, more);
    const last = Math.max(0, ...reports.map((r) => r.id));
    const state = await all.wait(0, (s) => !s.marches.length);
    return {
      state,
      told: state.reports.find((r) => r.kind === "mirada" && r.id > last),
    };
  };
  return { ...all, send, trip };
}
const about = ({ reports }, kind) => reports.filter((r) => r.kind === kind);

test("On the sly nobody learns a level nor how many soldiers", () => {
  const place = {
    land: [0, 1, 2, 3, 4, 4],
    levels: [...LEVELS, 4, 0, 6, 0, 0, 0, 2],
    mood: { value: 45.2 },
    shops: [0, 0, 0, 0],
  };
  for (let guard = 0; guard < 300; guard += 7) {
    for (const n of [1, 2, 3]) {
      const seen = spyOn(place, guard, n, 0.999);
      assert.deepEqual(Object.keys(seen), [
        "guardia",
        "lealtad",
        "negocios",
        "obras",
      ]);
      assert.equal(seen.lealtad, 1, "only whether it is high or low");
      const [low, high] = seen.guardia;
      assert.ok(low <= guard && guard < high && high - low >= 5);
      assert.deepEqual(
        seen.obras,
        [0, 1, 2, 3, 4, 5, 6, 7, 9, 11],
        "one of each, and none that is not there"
      );
      assert.deepEqual(spyOn(place, guard, n, 0), { why: "descubierto" });
    }
  }
  // Whoever has the same works with other levels looks the same.
  const taller = { ...place, levels: place.levels.map((n) => n && n + 1) };
  assert.deepEqual(spyOn(taller, 41, 3, 0.999), spyOn(place, 59, 3, 0.999));
  assert.deepEqual(visitTo(place).obras[0], [0, 7]);
  assert.equal(visitTo(place).guardia, undefined);
  assert.equal(visitTo(place).lealtad, 45.2);
});

describe("Chasquis in the town of somebody else", { concurrency: 4 }, () => {
  test("What they saw waits until they are back, and says no more", async (t) => {
    const { edit, look, send, trip, wait } = await neighbours(
      t,
      {},
      HASTE,
      3,
      revised(2)
    );
    const hides = (state) => {
      const all = JSON.stringify(state);
      assert.ok(!all.includes(JSON.stringify(LEVELS).slice(0, -1)), "levels");
      assert.ok(!all.includes(JSON.stringify(STAFF).slice(0, -3)), "soldiers");
      for (const n of STORES) {
        assert.ok(!new RegExp(`\\b${n}\\d\\d\\b`).test(all), "goods");
      }
    };
    let good;
    let bad;
    for (let n = 0; n < 40 && !(good && bad); n++) {
      const before = about(await look(1), "intruso").length;
      const sent = await send(THEIRS, "espiar", { cuantos: 3 });
      const { arrive, depart, id } = sent.marches[0];
      assert.equal(sent.marches[0].mira, "espiar");
      assert.equal(sent.marches[0].jinetes, 3);
      assert.equal(sent.riders, 0, "all three are away");
      const old = about(sent, "mirada").length;
      await sleep((arrive - depart) * 0.7);
      const back = await look(0);
      if (back.marches.length) {
        // Whether they were caught cannot be told until they are home.
        assert.deepEqual(back.marches[0], { ...sent.marches[0], id });
        assert.equal(about(back, "mirada").length, old);
      }
      hides(back);
      const state = await wait(0, (s) => !s.marches.length);
      hides(state);
      const [told] = about(state, "mirada");
      const caught = about(await look(1), "intruso").length - before;
      assert.equal(told.user, "Persona1");
      assert.equal(told.place, "Pueblo 2");
      assert.ok(told.when > depart && told.when < arrive);
      const known = Object.keys(told).sort();
      const plain = ["at", "id", "kind", "manner", "n", "place", "seen"];
      const more = ["user", "when", "x", "y"];
      if (told.why) {
        assert.equal(told.why, "descubierto");
        assert.equal(caught, 1, "the owner knows");
        const [heard] = about(await look(1), "intruso");
        assert.equal(heard.user, "Persona0");
        assert.equal(heard.place, "Pueblo 2");
        assert.deepEqual(known, [...plain, ...more, "why"].sort());
        bad = told;
      } else {
        assert.equal(caught, 0, "the owner does not know");
        assert.deepEqual(
          known,
          [...plain, ...more, "guardia", "lealtad", "negocios", "obras"].sort()
        );
        assert.deepEqual(told.guardia, [40, 60]);
        assert.ok(told.obras.every((work) => work in LEVELS || work > 9));
        assert.ok([0, 1, 2].includes(told.lealtad), "only a band");
        assert.ok(!told.obras.includes(8), "there is no mangrullo");
        good = told;
      }
      await edit(["DELETE FROM mirada"]);
    }
    assert.ok(good && bad, "both things happen");
    // Alone he says much less.
    let alone;
    while (!alone?.guardia) {
      alone = (await trip(THEIRS, "espiar")).told;
      await edit(["DELETE FROM mirada"]);
    }
    assert.equal(alone.n, 1);
    assert.deepEqual(alone.guardia, [10, 60]);
  });

  test("A guest sees every level, if the owner wants to", async (t) => {
    const { ask, look, send, trip } = await neighbours(t);
    const { told } = await trip(FRIEND, "visitar", { cuantos: 3 });
    assert.equal(told.n, 1, "one is enough");
    assert.equal(told.guardia, undefined);
    assert.equal(told.lealtad, undefined, "until the revision there is none");
    assert.deepEqual(told.obras.slice(0, 2), [
      [0, LEVELS[0]],
      [1, LEVELS[1]],
    ]);
    assert.equal(told.obras.length, LEVELS.filter(Boolean).length);
    const [heard] = about(await look(2), "visitante");
    assert.equal(heard.user, "Persona0");
    assert.deepEqual((await look(2)).visitas, {
      aliados: true,
      espera: [],
      invitan: [],
      salvo: [],
    });

    await ask(2, { aliados: false, op: "visitas" });
    await send(FRIEND, "visitar", {}, "no recibe visitas");
    // Somebody of another faction only comes if they were told to.
    await send(THEIRS, "visitar", {}, "no recibe visitas");
    await ask(1, { op: "visitas", salvo: ["nadie"] }, "No conocemos");
    await ask(1, { aliados: true, op: "visitas", salvo: ["persona0"] });
    assert.deepEqual((await look(1)).visitas.salvo, ["Persona0"]);
    assert.deepEqual((await look(0)).visitas.invitan, ["Persona1"]);
    const other = await trip(THEIRS, "visitar");
    assert.deepEqual(other.told.obras[0], [0, LEVELS[0]]);
  });

  test("Since the revision a guest also knows how loyal it is", async (t) => {
    const all = await neighbours(t, {}, HASTE, 3, revised(2));
    await all.ask(1, { aliados: true, op: "visitas", salvo: ["persona0"] });
    const { told } = await all.trip(THEIRS, "visitar");
    assert.ok(told.lealtad > 2, `${told.lealtad}`);
  });

  test("Doors that close in time stay closed", async (t) => {
    // Slow enough for the door to close before he arrives, however busy it is.
    const { arrive, ask, look, send } = await neighbours(t, {}, 1);
    await send(FRIEND, "visitar");
    await ask(2, { aliados: false, op: "visitas" });
    const [told] = about(await arrive(0, (s) => !s.marches.length), "mirada");
    assert.equal(told.why, "cerrado");
    assert.equal(told.obras, undefined);
    assert.equal(about(await look(2), "visitante").length, 0);
  });

  test("Who cannot be spied on, and how often", async (t) => {
    // Slow enough to be called back before he arrives, on a busy machine too.
    const { ask, edit, look, send, wait } = await neighbours(t, {}, 100);
    await send(FRIEND, "espiar", {}, "de tu lado");
    await send(FAR, "espiar", {}, "no conocés a nadie");
    await send(THEIRS, "robar", {}, "no conocés a nadie");
    await send(THEIRS, "espiar", { cuantos: 4 }, "de 1 a 3");
    await send(THEIRS, "espiar", { cuantos: 0 }, "de 1 a 3");

    // It never becomes a regular run.
    const sent = await send(THEIRS, "espiar", { correo: true, cuantos: 2 });
    assert.equal(sent.marches[0].mail, undefined);
    assert.equal(sent.riders, 1);
    const [[user, until]] = sent.visitas.espera;
    assert.equal(user, "Persona1");
    assert.ok(until > sent.now);
    await send(THEIRS, "espiar", {}, "Ya hay un chasqui");
    // Called back in time: he saw nothing and may go again.
    const home = await ask(0, { march: sent.marches[0].id, op: "volver" });
    assert.deepEqual(home.visitas.espera, []);
    assert.equal(home.riders, 1, "both are still on their way");
    const state = await wait(0, (s) => !s.marches.length);
    assert.equal(about(state, "mirada").length, 0);
    assert.equal(about(await look(1), "intruso").length, 0);

    // Those who begin, on both sides.
    const soon = Date.now() + 100 * HOUR;
    const shelter = (who, to) => [
      "UPDATE player SET shield=? WHERE id=?",
      [to, who],
    ];
    await edit([shelter("persona-1", soon)], 400);
    await send(THEIRS, "espiar", {}, "recién empieza");
    await edit([shelter("persona-1", 0), shelter("persona-0", soon)], 400);
    await send(THEIRS, "espiar", {}, "tengas protección");
    await edit([shelter("persona-0", 0), "UPDATE town SET riders=1"], 400);
    await send(THEIRS, "espiar", { cuantos: 2 }, "un solo chasqui");
    await send(THEIRS, "espiar");
    const back = await wait(0, (s) => !s.marches.length);
    assert.equal(about(back, "mirada").length, 1);
    await send(THEIRS, "espiar", {}, "Hace poco");
  });

  test("What nobody knew at home is found out there", async (t) => {
    const { arrive, ask, edit, send, trip, wait } = await neighbours(t);
    // From far away it is known as it was when somebody went by.
    await ask(0, { op: "chasqui", town: 1, x: FAR[0], y: FAR[1] });
    const first = await wait(0, (s) => !s.marches.length);
    assert.equal(about(first, "mirada").length, 0, "he only looked");
    await edit([
      ["UPDATE player SET shield=? WHERE id='persona-3'", [Date.now() + 1e9]],
    ]);
    const shy = await trip(FAR, "espiar");
    assert.equal(shy.told.why, "protegido");
    assert.equal(shy.told.obras, undefined);
    // Now slowly, so the town changes hands before he gets there.
    await edit(["DELETE FROM mirada"], 1);
    await send(FAR, "espiar");
    await edit(["UPDATE town SET owner='persona-1' WHERE id=4"]);
    const [told] = about(await arrive(0, (s) => !s.marches.length), "mirada");
    assert.equal(told.why, "nadie");
    assert.equal(sum(Object.values(told).filter(Array.isArray).flat()), 0);
  });
});
