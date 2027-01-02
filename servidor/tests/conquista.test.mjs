import assert from "node:assert/strict";
import test from "node:test";
import { CHAPEL } from "../../reglas/mayores.js";
import {
  besiege,
  FEED,
  LONG_AGO,
  loose,
  march,
  nearly,
  open,
  PLACES,
  RICH,
  RUSH,
  rule,
  told,
  town,
  yielding,
} from "./cerco.mjs";
import { landFor } from "./past.mjs";

// Who keeps a town that rose, and what becomes of whoever lost it. See
// servidor/src/conquista.ts.

const count = (troops) => troops[0] + troops[1] + troops[2];
const risen = (s) => s.cercos[0]?.etapa === "alzado";

test("The last town is lost, and its caudillo begins again far away", async (t) => {
  const { ask, camp, heard, jump, until } = await open(t, {
    rings: 1,
    rows: [
      town(1, 0, [300, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 2, [30, 0, 0, 0], RICH),
    ],
    since: LONG_AGO,
  });
  await camp(0, besiege(2, [200, 0, 0]));
  await jump(
    0,
    ...yielding(2),
    // What they give to whoever lives there.
    "UPDATE town SET res='[300000,300000,300000,300000,300000]' WHERE id=1"
  );
  await ask(1);
  await jump(2);
  // With nowhere else to go, its soldiers wait outside.
  let theirs = await until(1, risen, 60);
  const out = theirs.cercos[0].camps.find((c) => c.mio);
  assert.ok(out.afuera && count(out.troops) > 0, JSON.stringify(out));
  await jump(24);
  theirs = await until(1, (s) => told(s, "afuera"), 40);
  assert.deepEqual(theirs.towns, []);
  assert.ok(theirs.fuera, "the page knows that they are out");
  const isLost = ({ body, title }) =>
    title === "Persona0 se quedó con Pueblo 2" && body.includes("último");
  await until(1, () => heard.some(isLost), 10);
  const lost = { x: PLACES[1][0], y: PLACES[1][1] };
  // Like somebody who begins: with a place of their own, and protected.
  await ask(1, { name: "Volver", op: "fundacion", province: landFor(3) });
  const again = await ask(1);
  const [home] = again.towns;
  assert.equal(again.fuera, undefined);
  assert.ok(Math.hypot(home.x - lost.x, home.y - lost.y) >= 30);
  assert.ok(Math.hypot(home.x - PLACES[0][0], home.y - PLACES[0][1]) >= 30);
  assert.ok(again.shield > Date.now(), "a shield");
  const mine = await ask(0);
  assert.deepEqual(
    mine.towns.map((x) => x.id),
    [1, 2]
  );
});

test("Nobody can pay to go in, and the town is on its own", async (t) => {
  const { ask, camp, heard, peek, until } = await open(t, {
    rings: 1,
    rows: [
      town(1, 0, [200, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 1, [30, 0, 0, 0], RICH),
      town(4, 2, [300, 300, 0, 0], RICH),
    ],
  });
  await camp(
    0,
    besiege(2, [170, 0, 0]),
    nearly(2, 30),
    // They have nothing left to give to its people.
    "UPDATE town SET res='[0,0,0,0,0]', levels=json_set(levels,'$[1]',0,'$[2]',0,'$[3]',0,'$[4]',0) WHERE id=1",
    // It has a church, and somebody protects it for a part of what it makes.
    `UPDATE town SET grand='{"${CHAPEL}":2}' WHERE id=2`,
    "INSERT INTO chapel VALUES (2,'persona-1',1,0,1)",
    `INSERT INTO tributo VALUES ('persona-1','persona-2','pacto',0.1,${Date.now()},${Date.now()},NULL,'[0,0,0,0,0]')`
  );
  const chapel = async () => {
    const { tables } = (await peek("respaldo")).data;
    const { grand } = tables.town.find((x) => x.id === 2);
    return [
      tables.chapel.find((c) => c.town === 2)?.owner,
      JSON.parse(grand)[CHAPEL],
      tables.tributo.length,
    ];
  };
  const mine = await until(0, (s) => told(s, "falta"), 40);
  assert.equal(told(mine, "falta").short, "obsequio");
  assert.equal(mine.towns.length, 1);
  const theirs = await ask(1);
  assert.ok(told(theirs, "suelto"));
  assert.deepEqual(
    theirs.towns.map((x) => x.id),
    [3]
  );
  // Their phone rings, and nobody is paid any more to protect them.
  const rang = () => heard.map(({ title }) => title);
  await until(1, () => rang().includes("Pueblo 2 ya no es tuyo"), 10);
  assert.deepEqual(await chapel(), ["", 2, 0]);
  // Whoever comes with a present and a garrison keeps it.
  await ask(
    0,
    { ...march(2, [12, 0, 0]), sitio: { hace: "tomar" } },
    "al menos"
  );
  await ask(2, { ...march(2, [250, 0, 0]), sitio: { hace: "tomar" }, town: 4 });
  const taken = await until(2, (s) => s.towns.length === 2, 40);
  assert.ok(told(taken, "tomado"));
  // The church goes with the town.
  assert.deepEqual(await chapel(), ["persona-2", 2, 0]);
});

test("Two besiege together, and one lets the other have the town", async (t) => {
  const { ask, camp, edit, until } = await open(t, {
    rows: [
      town(1, 0, [200, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 1, [30, 0, 0, 0], RICH),
      town(4, 2, [300, 300, 0, 0], RICH),
    ],
    // They only have twelve hours to settle it, and a test needs some seconds.
    rush: RUSH / 4,
  });
  await camp(0, besiege(2, [170, 0, 0]));
  await ask(2, { ...besiege(2, [100, 0, 0]), town: 4 });
  const waiting = await until(0, (s) => s.cercos[0].camps.length === 2, 20);
  const other = waiting.cercos[0].camps.find((c) => !c.mio);
  assert.ok(other.espera > Date.now());
  assert.ok(told(waiting, "quiere"));
  await ask(2, { camp: other.id, op: "cerco", que: "asaltar" }, "esperan");
  await ask(0, { camp: other.id, op: "cerco", que: "aliar" });
  assert.equal((await ask(0)).pactos.vigentes.length, 1);
  assert.ok(!(await ask(2)).cercos[0].camps.find((c) => c.mio).espera);
  await edit(FEED, nearly(2, 1));
  const mine = await until(0, risen, 120);
  assert.ok(mine);
  await until(0, (s) => s.cercos[0]?.reparto, 160);
  const [{ camps }] = (await ask(0)).cercos;
  await ask(0, {
    camp: camps.find((c) => c.mio).id,
    op: "cerco",
    que: "levantar",
  });
  const taken = await until(2, (s) => s.towns.length === 2, 10);
  assert.ok(told(taken, "sefue") && told(taken, "tomado"));
});

test("A caudillo moves the capital to where they are, once a week", async (t) => {
  const { ask, edit } = await open(t, {
    rows: [
      town(1, 0, [60, 0, 0, 0], RICH),
      town(2, 0, [60, 0, 0, 0], RICH),
      town(3, 0, [60, 0, 0, 0], RICH),
    ],
  });
  await edit(
    "INSERT INTO raiz (town,origin,rank,step,hungry,at) VALUES (2,1,1,99,0,0),(3,1,2,99,0,0)"
  );
  const before = await ask(0);
  assert.equal(before.capital.town, 1);
  await ask(0, { op: "capital", town: 1 }, "ya es tu capital");
  await ask(0, { op: "capital", town: 2 }, "tiene que estar ahí");
  await edit("UPDATE player SET home=2");
  await ask(0, { op: "capital", town: 2 });
  const after = await ask(0);
  assert.equal(after.capital.town, 2);
  assert.ok(after.capital.desde > Date.now());
  const shares = after.towns.map((x) => x.raiz?.share ?? 1);
  assert.equal(shares[1], 1);
  assert.ok(shares[0] < 1 && shares[2] < 1, JSON.stringify(shares));
  await edit("UPDATE player SET home=3");
  await ask(0, { op: "capital", town: 3 }, "hace poco");
});

test("The team sees the towns that go from hand to hand", async (t) => {
  const { edit, peek } = await open(t, {
    rows: [town(1, 0, [0, 0, 0, 0]), town(2, 1, [0, 0, 0, 0])],
  });
  const gives = (loser, winner, at) =>
    `INSERT INTO traspaso (town,name,loser,winner,at) VALUES (1,'Pueblo 1','persona-${loser}','persona-${winner}',${at})`;
  await edit(gives(0, 1, 1), gives(2, 1, 2));
  assert.deepEqual((await peek("traspasos")).data.swaps, []);
  await edit(gives(1, 0, 3));
  const [swap, ...rest] = (await peek("traspasos")).data.swaps;
  assert.equal(rest.length, 0);
  assert.equal(new Set(swap.between).size, 2);
  assert.deepEqual(
    swap.towns.map((h) => h.at),
    [1, 3]
  );
  assert.ok(swap.towns.every((h) => swap.between.includes(h.winner)));
});

test("It sees them too when a town was nobody's in between, or there are three", async (t) => {
  const { edit, peek } = await open(t, { rows: [town(1, 0, [0, 0, 0, 0])] });
  const gives = (id, loser, winner, at) => [
    "INSERT INTO traspaso (town,name,loser,winner,at) VALUES (?1,'Pueblo '||?1,?2,?3,?4)",
    [id, loser, winner, at].map((v, k) =>
      k === 1 || k === 2 ? v && `persona-${v - 1}` : v
    ),
  ];
  const swaps = async () =>
    (await peek("traspasos")).data.swaps.map((s) => [
      s.between.length,
      s.towns.map((h) => h.at),
    ]);
  // The second one lets a town go, and the first one picks it up and loses it.
  await edit(gives(1, 2, null, 1), gives(1, null, 1, 2), gives(1, 1, 2, 3));
  assert.deepEqual(await swaps(), [[2, [2, 3]]]);
  // Each of them gives something to the next one.
  await edit(
    "DELETE FROM traspaso",
    gives(1, 1, 2, 4),
    gives(2, 2, 3, 5),
    gives(3, 3, 1, 6)
  );
  assert.deepEqual(await swaps(), [[3, [4, 5, 6]]]);
});

test("Whoever rules a free town leaves soldiers for the people it has", async (t) => {
  const { ask, edit, peek, until } = await open(t, {
    rows: [
      town(1, 0, [300, 20, 0, 0], RICH),
      town(2, null, [0, 0, 0, 0], RICH),
    ],
  });
  await edit(loose(2), "UPDATE town SET people=200 WHERE id=2");
  const needs = rule(560, 200);
  const enter = (men) => march(2, [men, 0, 0], { sitio: { hace: "tomar" } });
  await ask(0, enter(needs - 1), `al menos ${needs} soldados`);
  await ask(0, enter(needs + 10));
  const mine = await until(0, (s) => s.towns.length === 2, 30);
  const taken = mine.towns.find((x) => x.id === 2);
  assert.equal(taken.troops[0], needs);
  const { tables } = (await peek("respaldo")).data;
  const { people } = tables.town.find((x) => x.id === 2);
  // Those who did not want to stay had already left.
  assert.ok(people > 190, `${people}`);
  assert.equal(told(mine, "tomado").free, true);
  await until(0, (s) => s.towns[0].troops[0] === 300 - needs, 30);
});
