import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHAPEL } from "../../reglas/mayores.js";
import { GREAT } from "../../reglas/metropolis.js";
import {
  besiege,
  HOUR,
  LONG_AGO,
  march,
  nearly,
  open,
  PLACES,
  RICH,
  rule,
  sleep,
  still,
  told,
  town,
  yielding,
} from "./cerco.mjs";
import { landed } from "./past.mjs";

// What nobody can do to a siege: open a circle for nothing, put off the end,
// catch a camp empty or take one of the great cities. And what becomes of the
// wares of the regions.

const [DEPOT, DITCH] = [5, 33];
const sum = (list) => list.reduce((a, b) => a + b, 0);
const source = (name) =>
  readFileSync(new URL(`../src/${name}.ts`, import.meta.url), "utf8");
const TWO = [
  town(1, 0, [300, 20, 0, 0], RICH),
  town(2, 1, [100, 0, 0, 0], RICH),
];
const sally = (troops, play = false) => ({
  op: "cerco",
  play,
  que: "salir",
  town: 2,
  troops,
});
const tables = async (peek) => (await peek("respaldo")).data.tables;

test("A town with its circle closed knows every order there is", () => {
  const body = source("mundo").split("private obey(")[1].split("\n  }\n")[0];
  const orders = [...body.matchAll(/case "(\w+)":/g)].map((m) => m[1]);
  assert.ok(orders.length > 50, String(orders.length));
  const list = source("asedio").split("const ORDERS")[1].split("\n};")[0];
  const known = [...list.matchAll(/^ {2}(\w+): (?:true|false),$/gm)].map(
    (m) => m[1]
  );
  const missing = orders.filter((o) => !known.includes(o));
  assert.deepEqual(missing, [], "say in ORDERS of asedio.ts what each one is");
});

test("A handful who go out do not open the circle", async (t) => {
  const { ask, camp, until } = await open(t, { rows: TWO });
  const siege = await camp(0, besiege(2, [280, 0, 0]));
  assert.ok(siege.cerrado);
  await ask(1, { op: "viveres", town: 2, march: 1, food: 20 }, "cerco cerrado");
  const held = await ask(1, sally([1, 0, 0], true));
  const [theirs] = held.cercos;
  assert.ok(theirs.cerrado && theirs.salen && !theirs.peleando);
  await ask(1, sally([1, 0, 0]), "Ya va tropa");
  // Until they fall, nothing goes in or out either.
  await ask(1, { ...march(1, [5, 0, 0]), town: 2 }, "cerco cerrado");
  const after = await until(
    1,
    (s) => s.reports.some((r) => r.won === false),
    60
  );
  assert.ok(after.cercos[0].cerrado && !after.cercos[0].salen);
});

test("A camp that is about to go for the walls is not empty", async (t) => {
  const { ask, camp, edit, jump, peek, until } = await open(t, {
    rows: [...TWO, town(3, 2, [300, 200, 0, 0], RICH)],
    since: LONG_AGO,
  });
  const { camps } = await camp(0, besiege(2, [280, 0, 0]));
  const [{ id }] = camps;
  // Two whole hours go by before they leave for the walls.
  await jump(0, still(2, 90));
  const storm = { camp: id, op: "cerco", play: true, que: "asaltar" };
  const going = (await ask(0, storm)).cercos[0];
  assert.ok(going.asalto && going.cerrado);
  assert.equal(sum(going.camps[0].troops), 280);
  await ask(0, storm, "Ya hay un asalto");
  // Somebody gets there first, and finds all of them.
  const way = { sitio: { hace: "romper" }, town: 3 };
  await ask(2, { ...march(2, [60, 0, 0]), ...way });
  await edit(landed());
  const met = await until(2, (s) => s.reports.some((r) => r.won === false), 40);
  const fight = met.reports.find((r) => r.won === false);
  // All of them, but for how tired they are.
  assert.ok(fight.foe[0] > 240, JSON.stringify(fight.foe));
  const { battle, campamento } = await tables(peek);
  const out = battle.filter((b) => b.owner === "persona-0");
  const all = [...campamento, ...out].map((b) => sum(JSON.parse(b.troops)));
  assert.ok(sum(all) <= 280, JSON.stringify(all));
});

test("Somebody who leaves the game in the middle of a siege leaves nothing", async (t) => {
  const rows = [...TWO, town(3, 2, [60, 0, 0, 0], RICH)];
  const first = await open(t, { rows });
  await first.camp(0, besiege(2, [280, 0, 0]));
  await first.ask(1, sally([50, 0, 0], true));
  await first.peek("olvidar", { id: "persona-1" });
  const mine = await first.until(
    0,
    (s) => !(s.cercos.length || s.marches.length),
    60
  );
  assert.equal(mine.towns[0].troops[0], 300, "everybody is back");
  let left = await tables(first.peek);
  assert.deepEqual([left.battle, left.sitio, left.campamento], [[], [], []]);
  // And the same if it is whoever was going to attack.
  const second = await open(t, { rows });
  const { camps } = await second.camp(0, besiege(2, [280, 0, 0]));
  await second.ask(0, {
    camp: camps[0].id,
    op: "cerco",
    play: true,
    que: "asaltar",
  });
  await second.peek("olvidar", { id: "persona-0" });
  await sleep(20 * HOUR);
  const free = await second.ask(1);
  assert.deepEqual(free.cercos, []);
  assert.equal(free.towns[0].troops[0], 100);
  left = await tables(second.peek);
  assert.deepEqual([left.battle, left.sitio, left.campamento], [[], [], []]);
});

test("No town rises before its circle has been closed for long enough", async (t) => {
  const { ask, camp, edit, jump, until } = await open(t, {
    rows: TWO,
    since: LONG_AGO,
  });
  const few = await camp(0, besiege(2, [60, 0, 0]), nearly(2, 0));
  assert.equal(few.cerrado, false);
  await jump(4);
  const held = (await ask(1)).cercos[0];
  assert.equal(held.etapa, "cerco", "an open circle does not take it");
  await ask(0, besiege(2, [200, 0, 0]));
  await edit(landed());
  await until(0, (s) => s.cercos[0].cerrado, 20);
  const { cercos, now } = await ask(1);
  const hours = (cercos[0].cae - now) / 3_600_000;
  assert.ok(hours > 11 && hours < 13, `${hours}`);
  await jump(11);
  assert.equal((await ask(1)).cercos[0].etapa, "cerco", "not yet");
  await jump(2);
  await until(0, (s) => s.cercos[0].etapa === "alzado");
});

test("Nobody besieges or takes one of the great cities", async (t) => {
  const { ask, edit, peek, until } = await open(t, { rows: TWO });
  const at = (city) => ({ x: rule(22, city, 0), y: rule(22, city, 1) });
  assert.equal(GREAT.length, 14);
  for (const city of GREAT) {
    for (const hace of ["sitiar", "tomar", "romper", undefined]) {
      await ask(
        0,
        {
          ...march(2, [100, 0, 0]),
          ...at(city),
          sitio: hace && { hace },
        },
        "metrópoli"
      );
    }
  }
  assert.deepEqual((await ask(0)).marches, []);
  // Nor does an army that was already going there.
  for (const hace of ["sitiar", "tomar"]) {
    await ask(0, besiege(2, [100, 0, 0]));
    const { x, y } = at(GREAT[1]);
    await edit(
      `UPDATE march SET x=${x}, y=${y}, trip=json_set(trip,'$.cerco.hace','${hace}')`
    );
    await until(0, (s) => !s.marches.length, 60);
  }
  const { campamento, sitio, town: towns } = await tables(peek);
  assert.deepEqual([campamento, sitio], [[], []]);
  assert.ok(towns.every((c) => !(GREAT.includes(c.city) && c.owner)));
});

test("Wares stay out of a closed town, and whoever takes it keeps them", async (t) => {
  const wares = (stock) => `wares='${JSON.stringify({ stock })}'`;
  const { ask, camp, edit, jump, peek, until } = await open(t, {
    rows: [...TWO, town(3, 2, [60, 0, 0, 0], RICH)],
    since: LONG_AGO,
  });
  const plenty = [5000, 5000, 5000, 0, 0, 0, 300];
  const { camps } = await camp(
    0,
    besiege(2, [280, 0, 0]),
    `UPDATE town SET ${wares(plenty)} WHERE id IN (2,3)`,
    still(2, 90)
  );
  const grip = async () => {
    const [{ mood }] = (await tables(peek)).town.filter((x) => x.id === 2);
    return JSON.parse(mood).siege.grip;
  };
  // Three vices hold it up, and do nothing else for its loyalty.
  await sleep(1.5 * HOUR);
  await ask(1);
  const calm = await grip();
  await jump(
    0,
    `UPDATE town SET ${wares([0, 0, 0, 0, 0, 0, 300])} WHERE id=2`,
    nearly(2, 90)
  );
  const start = (await ask(1)).cercos[0].lealtad;
  await jump(6);
  const { lealtad } = (await ask(1)).cercos[0];
  const bare = await grip();
  assert.ok(Math.abs(calm / bare - 0.7) < 1e-6, `${calm} ${bare}`);
  const lost = (start - lealtad) / 6;
  assert.ok(
    lost > 0 && lost <= bare * 1.35,
    `${lost} an hour, and not ${bare}`
  );
  // What is sent there stays with those outside. So do the animals.
  const generos = [100, 0, 0, 0, 0, 0, 0];
  const trip = { mules: 2, wares: generos };
  const [x, y] = PLACES[1];
  await edit(still(2, 90), [
    "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,depart,arrive,play,name,trip) VALUES ('persona-2','abasto',3,?1,?2,?1,?2,'[0,0,0,0,0]',0,'[0,50,0,0,0]',?3,?3,0,'',?4)",
    [x, y, Date.now(), JSON.stringify(trip)],
  ]);
  const caught = await until(0, (s) => told(s, "captura"), 30);
  assert.deepEqual(caught.cercos[0].camps[0].loot, [
    0,
    50,
    0,
    0,
    0,
    0,
    0,
    ...generos,
  ]);
  const kept = (await tables(peek)).campamento[0];
  assert.equal(JSON.parse(kept.trip).mules > 0, true);
  // They are not a way to pay for peace.
  const pago = [0, 0, 0, 0, 0, 0, 0, 100];
  const offer = { camp: camps[0].id, dias: 7, op: "cerco", parte: 0 };
  await ask(1, { ...offer, pago, que: "ofrecer" }, "Elegí cuánto se paga");
  // Whoever goes in finds what there was.
  await jump(
    0,
    ...yielding(2),
    // What they give to whoever lives there.
    "UPDATE town SET res='[300000,300000,300000,300000,300000]' WHERE id=1"
  );
  await ask(1);
  await jump(2);
  await until(0, (s) => s.cercos[0].etapa === "alzado");
  await jump(24);
  const won = await until(0, (s) => s.towns.length === 2, 90);
  assert.ok(won.towns.find((x) => x.id === 2).wares.stock[6] >= 299);
});

test("Walls ask for more people, a vault pays and a town keeps its great works", async (t) => {
  const { ask, camp, edit, peek, until } = await open(t, { rows: TWO });
  const { camps, hace } = await camp(0, besiege(2, [280, 0, 0]));
  const grand = { [CHAPEL]: 3, [DEPOT]: 5, [DITCH]: 5 };
  const levels = [CHAPEL, DEPOT, DITCH]
    .map((place) => `'$[${place}]',10`)
    .join();
  await edit(
    `UPDATE town SET grand='${JSON.stringify(grand)}', levels=json_set(levels,${levels}) WHERE id=2`,
    still(2, 90)
  );
  const [held] = (await until(0, (s) => s.cercos[0].hace > hace * 1.5, 10))
    .cercos;
  assert.ok(Math.abs(held.hace / hace - 1.6) < 0.05, `${held.hace} ${hace}`);
  const offer = { camp: camps[0].id, dias: 7, op: "cerco", parte: 0 };
  const pago = [0, 500, 0, 0, 0];
  await edit(still(2, 90), "UPDATE town SET res='[150000,600,9000,9000,9000]'");
  // They may pay with everything they have, also with what is in the vault.
  await ask(1, { ...offer, pago, que: "ofrecer" });
  // It changes hands with all its works.
  await edit(nearly(2, 1), "UPDATE campamento SET food=1000000");
  await until(0, (s) => s.towns.length === 2, 90);
  const [taken] = (await tables(peek)).town.filter((x) => x.id === 2);
  assert.deepEqual(JSON.parse(taken.grand), grand);
});
