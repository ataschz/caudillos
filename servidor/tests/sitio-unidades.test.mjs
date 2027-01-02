import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  march,
  nearly,
  open,
  pact,
  RICH,
  RUSH,
  told,
  town,
} from "./cerco.mjs";
import { rule, SORTS, some } from "./unidades.mjs";

// A siege with the militia and the units of every land on both sides. Every
// soldier is counted by what he is, before and after: nobody is lost, made up
// or turned into somebody else. See servidor/src/unidades.ts.

const [LANCERS, RIFLES, RIDERS] = [0, 1, 2];
const [BLANDENGUE, MONTONERO, CORRENTINO, INFANTE] = [23, 24, 25, 26];
const [CAZADOR, LLANERO, GRANADERO, GAUCHO] = [27, 28, 29, 30];
const GROUPS = 3 + SORTS;
const armOf = (unit) => rule(670, 20 + unit) - 2;
const total = (list) => list.reduce((a, b) => a + b, 0);
const none = () => new Array(GROUPS).fill(0);

/** An army with so many common ones of each arm, and so many of each unit. */
function host(common, units = {}) {
  const list = some(units);
  const men = [...common];
  for (const [unit, n] of list.entries()) {
    men[armOf(unit)] += n;
  }
  return [...men, 0, 0, ...list];
}
/** The same people as groups: the common ones of each arm, and each unit. */
function groups(troops) {
  const units = Array.from({ length: SORTS }, (_, n) => troops[5 + n] ?? 0);
  const common = troops.slice(0, 3);
  for (const [unit, n] of units.entries()) {
    common[armOf(unit)] -= n;
  }
  assert.ok(
    common.every((n) => n >= 0),
    `more of a unit than of its arm: ${JSON.stringify(troops)}`
  );
  return [...common, ...units];
}
const all = (armies) =>
  armies
    .map((a) => groups(typeof a === "string" ? JSON.parse(a) : a))
    .reduce((a, b) => a.map((n, k) => n + b[k]), none());
/** What an order says to send them. */
const order = (army) => ({ troops: army.slice(0, 3), unidades: army.slice(5) });
const tables = async (peek) => (await peek("respaldo")).data.tables;
const inTown = (t, id) => all([t.town.find((x) => x.id === id).troops]);
const campOf = (t, n) =>
  all(
    t.campamento.filter((c) => c.owner === `persona-${n}`).map((c) => c.troops)
  );
const onTheWay = (t, n) =>
  all(t.march.filter((m) => m.owner === `persona-${n}`).map((m) => m.troops));
const inBed = (t, id) =>
  all(t.herido.filter((h) => h.town === id).map((h) => h.troops));
const plus = (...lists) => lists.reduce((a, b) => a.map((n, k) => n + b[k]));
const atMost = (now, before, why) =>
  assert.ok(
    now.every((n, k) => n <= before[k]),
    `${why}: ${JSON.stringify([before, now])}`
  );
/** After a march: on a long way one or two may be left behind. */
const arrived = (now, before, why) => {
  atMost(now, before, why);
  assert.ok(
    total(before) - total(now) <= 2,
    `${why}: ${JSON.stringify([before, now])}`
  );
};
const battles = (t, n) =>
  t.report
    .filter((r) => r.owner === `persona-${n}`)
    .map((r) => JSON.parse(r.data))
    .filter((d) => d.sent);

/** What goes to besiege, and what stays at home. */
const SENT = host([60, 50, 10], {
  20: 40,
  21: 30,
  [CAZADOR]: 30,
  [CORRENTINO]: 20,
  [GRANADERO]: 15,
  [INFANTE]: 25,
  [LLANERO]: 12,
});
const STAY = host([20, 5, 0], { 20: 10, [CAZADOR]: 3, [INFANTE]: 2 });
const whole = (a, b) => a.map((n, k) => n + b[k]);
/** What is inside. */
const HELD = host([3, 6, 0], {
  20: 12,
  21: 8,
  22: 2,
  [BLANDENGUE]: 6,
  [GAUCHO]: 5,
  [MONTONERO]: 4,
});

test("A whole siege: camp, circle, assault, fall and a new garrison", async (t) => {
  const { ask, edit, peek, until } = await open(t, {
    rows: [
      town(1, 0, whole(SENT, STAY), RICH),
      town(2, 1, HELD, RICH),
      town(3, 1, [10, 0, 0, 0], RICH),
    ],
  });
  await ask(0, { ...besiege(2, []), ...order(SENT) });
  await until(0, (s) => s.cercos[0]?.cerrado);
  // A busy machine takes days of that clock to look at all of this.
  await edit("UPDATE campamento SET food=1000000", nearly(2, 95));
  let now = await tables(peek);
  const camp = campOf(now, 0);
  arrived(camp, groups(SENT), "those who were sent camp");
  assert.deepEqual(inTown(now, 1), groups(STAY), "and the others stay");
  assert.deepEqual(inTown(now, 2), groups(HELD));

  // The assault. Nobody who fought is missing from what both are told.
  const [{ id }] = (await ask(0)).cercos[0].camps;
  await ask(0, { camp: id, op: "cerco", que: "asaltar" });
  await until(0, (s) => s.reports.some((r) => r.won !== undefined));
  now = await tables(peek);
  const [battle] = battles(now, 0);
  const fell = (from, to) => groups(from).map((n, k) => n - groups(to)[k]);
  const lost = fell(battle.sent, battle.left);
  assert.ok(lost.every((n) => n >= 0) && total(lost) > 0);
  assert.deepEqual(
    plus(campOf(now, 0), lost),
    camp,
    "whoever did not fall is back in the camp"
  );
  atMost(
    plus(inTown(now, 1), inBed(now, 1)),
    plus(groups(STAY), lost),
    "home and its beds"
  );
  // On a busy machine some desert between the order and the assault.
  const foe = groups(battle.foe);
  atMost(foe, groups(HELD), "nobody else defended");
  assert.ok(total(foe) > total(groups(HELD)) / 3, JSON.stringify(foe));
  assert.ok(total(foe.slice(3)) > total(foe) / 2, "the units defended too");
  atMost(plus(inTown(now, 2), inBed(now, 2)), groups(HELD), "inside");

  const camped = campOf(now, 0);
  // Another garrison, and the town rises: they go to the town that is left.
  // And those outside go in: some stay, the others go home.
  await edit(
    ["UPDATE town SET troops=? WHERE id=2", [JSON.stringify(HELD)]],
    ["UPDATE town SET troops=? WHERE id=1", [JSON.stringify(STAY)]],
    "DELETE FROM herido",
    nearly(2, 1)
  );
  await until(
    0,
    (s) => s.towns.some((x) => x.id === 2) && !s.marches.length,
    80
  );
  await until(1, (s) => told(s, "sublevado") && !s.marches.length, 40);
  now = await tables(peek);
  const stay = inTown(now, 2);
  assert.ok(total(stay) >= 20, JSON.stringify(stay));
  assert.equal(stay[LANCERS] + stay[RIDERS], 0, "the riders are not left");
  assert.ok(stay[RIFLES] > 0);
  const back = inTown(now, 1).map((n, k) => n - groups(STAY)[k]);
  arrived(plus(stay, back), camped, "nobody was lost on the way in or back");
  const out = inTown(now, 3).map((n, k) => n - (k ? 0 : 10));
  atMost(out, groups(HELD), "some deserted");
  assert.ok(total(out) > 15, JSON.stringify(out));
  for (const unit of [BLANDENGUE, GAUCHO, MONTONERO]) {
    assert.ok(out[3 + unit - 20] > 0, `${unit} went with the others`);
  }
});

test("A capitulation: everybody goes home as they came", async (t) => {
  const { ask, edit, peek, until } = await open(t, {
    rows: [town(1, 0, whole(SENT, STAY), RICH), town(2, 1, HELD, RICH)],
  });
  await ask(0, { ...besiege(2, []), ...order(SENT) });
  await until(0, (s) => s.cercos[0]?.cerrado);
  await edit("UPDATE campamento SET food=1000000", nearly(2, 95));
  const [{ id }] = (await ask(0)).cercos[0].camps;
  const pago = [0, 0, 0, 0, 0];
  await ask(1, {
    camp: id,
    dias: 7,
    op: "cerco",
    pago,
    parte: 0.2,
    que: "ofrecer",
  });
  await ask(0, { camp: id, op: "cerco", que: "aceptar" });
  await until(0, (s) => !(s.marches.length || s.cercos.length), 40);
  const now = await tables(peek);
  assert.deepEqual(now.campamento, []);
  arrived(
    plus(inTown(now, 1), inBed(now, 1)),
    plus(groups(SENT), groups(STAY)),
    "back at home"
  );
  assert.deepEqual(inTown(now, 2), groups(HELD));
});

test("The garrison comes out, and a friend gets in", async (t) => {
  const few = host([10, 10, 0], { 20: 8, [CAZADOR]: 6, [CORRENTINO]: 6 });
  const help = host([60, 60, 10], {
    21: 20,
    [BLANDENGUE]: 15,
    [GAUCHO]: 10,
    [INFANTE]: 15,
  });
  const { ask, edit, peek, until } = await open(t, {
    rows: [
      town(1, 0, whole(few, STAY), RICH),
      town(2, 1, HELD, RICH),
      town(3, 2, help, RICH),
    ],
  });
  await ask(0, { ...besiege(2, []), ...order(few) });
  await until(0, (s) => s.cercos.length);
  await edit("UPDATE campamento SET food=1000000");
  // Out they go, all of them, and whoever is left comes back in.
  await ask(1, { op: "cerco", que: "salir", town: 2, ...order(HELD) });
  await until(1, (s) => s.reports.some((r) => r.won !== undefined));
  let now = await tables(peek);
  const [sally] = battles(now, 1);
  assert.deepEqual(groups(sally.sent), groups(HELD));
  // The tired ones do not fight, and each unit has its share of them.
  atMost(groups(sally.foe), groups(few), "those who camp");
  assert.ok(total(groups(sally.foe)) >= 36, JSON.stringify(sally.foe));
  const back = plus(inTown(now, 2), inBed(now, 2));
  atMost(groups(sally.left), back, "those who are left are inside");
  atMost(back, groups(HELD), "and nobody else");
  const beaten = plus(
    campOf(now, 0),
    onTheWay(now, 0),
    inTown(now, 1),
    inBed(now, 1)
  );
  atMost(beaten, plus(groups(few), groups(STAY)), "those who besieged");
  atMost(plus(groups(sally.foeLeft), groups(STAY)), beaten, "and are left");

  // Those who besiege come back, and this time it is a friend who gets in.
  await until(0, (s) => !(s.marches.length || s.cercos.length), 40);
  await edit(
    ["UPDATE town SET troops=? WHERE id=1", [JSON.stringify(whole(few, STAY))]],
    "DELETE FROM herido",
    pact(1, 2)
  );
  await ask(0, { ...besiege(2, []), ...order(few) });
  await until(0, (s) => s.cercos.length);
  await ask(2, {
    ...march(2, []),
    ...order(help),
    sitio: { enters: true, hace: "romper" },
    town: 3,
  });
  await until(1, (s) => told(s, "roto") && !s.cercos.length, 40);
  await until(2, (s) => !s.marches.length, 40);
  now = await tables(peek);
  const [relief] = battles(now, 2);
  assert.ok(relief.won);
  arrived(groups(relief.sent), groups(help), "the friend");
  // One of them may go home with the mules.
  const lent = all(now.auxilio.map((g) => g.troops));
  arrived(lent, groups(relief.left), "they are in as what they are");
  assert.deepEqual(lent.slice(3), groups(relief.left).slice(3));
});

test("The thrown out wait outside, and try to get back in", async (t) => {
  const few = host([10, 10, 0], { 20: 8, [CAZADOR]: 4 });
  // Slower, or the day they have may be over before anybody looks.
  const { ask, edit, peek, until } = await open(t, {
    rows: [town(1, 0, whole(SENT, STAY), RICH), town(2, 1, HELD, RICH)],
    rush: RUSH / 4,
  });
  await ask(0, { ...besiege(2, []), ...order(SENT) });
  await until(0, (s) => s.cercos[0]?.cerrado, 120);
  await edit("UPDATE campamento SET food=1000000", nearly(2, 1));
  await until(1, (s) => s.cercos[0]?.etapa === "alzado", 160);
  let now = await tables(peek);
  const out = campOf(now, 1);
  atMost(out, groups(HELD), "outside");
  // How many desert is luck.
  assert.ok(total(out.slice(3)) > 10, JSON.stringify(out));
  // Hunger left few of those who besiege.
  await edit([
    "UPDATE campamento SET troops=? WHERE owner='persona-0'",
    [JSON.stringify(few)],
  ]);
  await ask(1, { op: "cerco", que: "salir", town: 2, troops: [0, 0, 0] });
  await until(1, (s) => s.reports.some((r) => r.won !== undefined), 160);
  now = await tables(peek);
  const [battle] = battles(now, 1);
  assert.deepEqual(groups(battle.sent), out, "all of them, as they are");
  atMost(
    groups(battle.left),
    plus(campOf(now, 1), inTown(now, 2)),
    "and they are somewhere"
  );
});
