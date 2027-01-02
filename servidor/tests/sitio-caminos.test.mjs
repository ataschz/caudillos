import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  HOUR,
  march,
  nearly,
  open,
  pact,
  RICH,
  RUSH,
  rule,
  sleep,
  told,
  town,
} from "./cerco.mjs";
import { hamlet } from "./guardias.mjs";
import { ways } from "./past.mjs";

// A whole siege with a big river in the middle: everybody who has something to
// do with it goes by the roads and crosses at a pass.

const way = await ways();
const city = (n) => [rule(22, n, 0), rule(22, n, 1)];
/** Places for some towns around a city, none of them next to another. */
function around([x, y], count) {
  const found = [];
  for (let d = 3; d < 12; d++) {
    for (let i = -d; i <= d; i++) {
      for (let j = -d; j <= d; j++) {
        const at = [x + i, y + j];
        const isFree = found.every(
          ([a, b]) => Math.max(Math.abs(a - at[0]), Math.abs(b - at[1])) > 3
        );
        if (
          found.length < count &&
          Math.max(Math.abs(i), Math.abs(j)) === d &&
          isFree &&
          rule(24, ...at)
        ) {
          found.push(at);
        }
      }
    }
  }
  assert.equal(found.length, count);
  return found;
}
/** Santa Fe and Paraná, with the Paraná between them. */
const [home, other] = around(city(2), 2);
const [target, friend] = around(city(3), 2);
/** And far from there, whoever holds a pass. */
const [away] = around(city(9), 1);

/** Every step of a route over a river, and whether there is a pass there. */
function crossed(route) {
  const cells = [];
  for (let n = 3; n < route.length; n += 3) {
    const [a, b, , x, y] = route.slice(n - 3, n + 3);
    const many = Math.max(1, Math.abs(x - a), Math.abs(y - b));
    for (let k = n > 3 ? 1 : 0; k <= many; k++) {
      cells.push([
        Math.round(a + ((x - a) * k) / many),
        Math.round(b + ((y - b) * k) / many),
      ]);
    }
  }
  return cells.flatMap((c, n) =>
    n && rule(601, ...cells[n - 1], ...c)
      ? [rule(600, ...cells[n - 1]) || rule(600, ...c)]
      : []
  );
}
const isByPass = (route) => {
  const over = crossed(route);
  return over.length > 0 && over.every(Boolean);
};
const at = ([x, y]) => ({ x, y });

test("A whole siege goes by the roads and the passes", async (t) => {
  const { ask, camp, edit, until } = await open(t, {
    rows: [
      town(1, 0, [400, 20, 0, 0], { ...RICH, ...at(home) }),
      town(2, 1, [30, 0, 0, 0], { ...RICH, ...at(target) }),
      town(3, 2, [200, 20, 0, 0], { ...RICH, ...at(other) }),
      town(4, 1, [30, 0, 0, 0], { ...RICH, ...at(friend) }),
    ],
  });
  // The army takes as long as the way that there is, and not as the crow flies.
  const sent = await ask(0, { ...besiege(2, [170, 0, 0]), ...at(target) });
  const [army] = sent.marches;
  assert.ok(isByPass(army.route), JSON.stringify(army.route));
  const { cost } = way(home, target, [], 1);
  const least = (cost * rule(12, 2, 2, 0) * 1000) / RUSH;
  assert.ok(army.arrive - army.depart >= least - 5, `${army.arrive} ${least}`);
  await ask(
    0,
    { march: army.id, op: "desviar", ...at(friend) },
    "Hacela volver"
  );
  // Reinforcements are told which way to go.
  const siege = await camp(0, {
    ...besiege(2, [60, 0, 0]),
    ...at(target),
    ruta: { cierre: "esperar", modo: "barata" },
  });
  assert.equal(siege.town, 2);
  const all = await until(
    0,
    (s) => s.cercos[0]?.camps[0].troops[0] >= 225 && !s.marches.length,
    60
  );
  assert.ok(all.cercos[0].cerrado);
  // A chasqui looks for help across the river, and carts bring food.
  for (let n = 0; n < 8; n++) {
    await ask(1, { op: "cerco", que: "pedir", town: 2, user: "Persona2" });
    const { marches } = await ask(1);
    await sleep(HOUR * 1.1);
    const rider = marches.find((m) => m.carta);
    if (rider) {
      assert.ok(isByPass(rider.route), JSON.stringify(rider.route));
      break;
    }
  }
  await until(2, (s) => told(s, "auxilio"), 60);
  const [{ id }] = all.cercos[0].camps;
  await ask(0, { camp: id, food: 500, op: "cerco", que: "vianda", town: 1 });
  const cart = (await ask(0)).marches.find((m) => m.kind === "abasto");
  assert.ok(isByPass(cart.route), JSON.stringify(cart.route));
  await until(0, (s) => told(s, "vianda"), 60);
  // Whoever comes to help fights for it, and loses.
  const help = { ...march(2, [60, 0, 0]), sitio: { hace: "romper" }, town: 3 };
  await ask(2, { ...help, ...at(target) });
  await until(0, (s) => s.reports.some((r) => r.kind === "batalla"), 60);
  await until(0, (s) => s.cercos[0]?.cerrado && !s.cercos[0].peleando, 60);
  // Then it falls, and those who are too many go home by the same roads.
  await edit("UPDATE campamento SET food=1000000", nearly(2, 30), pact(0, 2));
  const won = await until(0, (s) => s.towns.length === 2, 80);
  const back = won.marches.find((m) => m.kind === "vuelta");
  assert.ok(back && isByPass(back.route), JSON.stringify(won.marches));
  const theirs = await ask(1);
  assert.deepEqual(
    theirs.towns.map((x) => x.id),
    [4]
  );
});

// Somebody else holds the pass that everybody would take.
const HOLDER = "persona-3";
const passes = (route) => {
  const found = [];
  for (let n = 0; n < route.length; n += 3) {
    const [a, b, , x = a, y = b] = route.slice(n, n + 6);
    const many = Math.max(1, Math.abs(x - a), Math.abs(y - b));
    for (let k = 0; k <= many; k++) {
      const cell = [
        Math.round(a + ((x - a) * k) / many),
        Math.round(b + ((y - b) * k) / many),
      ];
      if (rule(600, ...cell)) {
        found.push(cell);
      }
    }
  }
  return found;
};
const guard = ([x, y], rest) => [
  "INSERT OR REPLACE INTO post (id,owner,town,kind,name,x,y,troops,food,at,refill,chest,rules,warned,due,passed) VALUES (900,?,5,4,'Paso',?,?,'[20,0,0]',9000,?,0,'[0,0,0,0,0]',?,0,0,'[]')",
  [
    HOLDER,
    x,
    y,
    Date.now(),
    JSON.stringify({
      faction: 1,
      friends: [0, 0],
      named: {},
      rest,
      since: 0,
    }),
  ],
];

/** A siege of whoever lives across the river, with that pass in between. */
async function across(t) {
  const world = await open(t, {
    factions: [2, 3, 1, 1],
    rows: [
      town(1, 0, [400, 20, 0, 0], { ...RICH, ...at(home) }),
      town(2, 1, [30, 0, 0, 0], { ...RICH, ...at(target) }),
      town(3, 2, [60, 20, 0, 0], { ...RICH, ...at(other) }),
      town(4, 1, [30, 0, 0, 0], { ...RICH, ...at(friend) }),
      town(5, 3, [30, 0, 0, 0], { ...at(away) }),
    ],
  });
  const { ask } = world;
  const sent = await ask(0, { ...besiege(2, [170, 0, 0]), ...at(target) });
  const [pass] = passes(sent.marches[0].route);
  assert.ok(pass && !rule(611, ...pass), "a pass that can be closed");
  /** The chasqui of the besieged goes through, whatever they say at the pass. */
  const plead = async () => {
    // Half of them are caught on the way out, and the town has to hold on.
    await world.edit(nearly(2, 95));
    for (let n = 0; n < 16; n++) {
      await ask(1, { op: "cerco", que: "pedir", town: 2, user: "Persona2" });
      if ((await ask(1)).marches.some((m) => m.carta)) {
        break;
      }
      await sleep(HOUR * 1.1);
    }
    await world.until(2, (s) => told(s, "auxilio"), 90);
  };
  /** And nobody stops those who go home. */
  const leave = async (camp) => {
    await ask(0, { camp, op: "cerco", que: "levantar" });
    const [back] = (await ask(0)).marches;
    assert.equal(back.kind, "vuelta");
    assert.ok(isByPass(back.route));
    const safe = await world.until(0, (s) => !s.marches.length, 90);
    // But for those who got lost off the road, they are all there.
    assert.ok(safe.towns[0].troops[0] > 380, `${safe.towns[0].troops}`);
  };
  const camped = async () => {
    const { cercos } = await world.until(
      0,
      (s) => s.cercos[0]?.camps.length,
      90
    );
    await world.edit("UPDATE campamento SET food=1000000");
    return cercos[0].camps[0].id;
  };
  /** More soldiers and food for them. */
  const supply = async (camp, more = {}) => {
    const army = { ...besiege(2, [60, 0, 0]), ...at(target), ...more };
    const cart = { camp, food: 500, op: "cerco", que: "vianda", town: 1 };
    const [men, food] = [await ask(0, army), await ask(0, cart)];
    for (const [{ marches }, kind] of [
      [men, "ataque"],
      [food, "abasto"],
    ]) {
      assert.ok(isByPass(marches.find((m) => m.kind === kind).route));
    }
  };
  return { ...world, camped, leave, pass, plead, supply };
}
const count = (s, kind) => s.reports.filter((r) => r.kind === kind).length;

for (const [name, rest] of [
  ["free", [0, 0]],
  ["with a toll", [10, 2]],
]) {
  test(`A siege over a pass that somebody holds, ${name}`, async (t) => {
    const { camped, edit, leave, pass, plead, supply, until } = await across(t);
    // The one who besieges is already on the way when it gets an owner.
    await edit(guard(pass, rest));
    const camp = await camped();
    await supply(camp);
    const all = await until(
      0,
      (s) => told(s, "vianda") && told(s, "sumados") && !s.marches.length,
      120
    );
    assert.equal(count(all, "peaje") > 0, rest[1] > 0);
    await plead();
    await leave(camp);
  });
}

test("A pass that is closed leaves nobody out there", async (t) => {
  const { camped, edit, leave, pass, plead, supply, until } = await across(t);
  const camp = await camped();
  await supply(camp);
  // They would go by another pass, if they had not been told to come back.
  await edit(guard(pass, [-1, -1]), [
    "UPDATE march SET trip=json_set(trip,'$.way',json(?))",
    [JSON.stringify({ shut: "volver" })],
  ]);
  // Neither more soldiers nor carts get through, and they all come back.
  const all = await until(0, (s) => !s.marches.length, 120);
  const turned = all.reports.filter((r) => r.kind === "cerrado");
  assert.deepEqual(turned.map((r) => r.sitio.food).sort(), [false, true]);
  assert.deepEqual(
    turned.map((r) => r.sitio.place),
    ["Pueblo 2", "Pueblo 2"]
  );
  assert.ok(!(told(all, "vianda") || told(all, "sumados")));
  assert.equal(all.cercos[0].camps[0].id, camp);
  // The besieged hold on, however long it took until here.
  await edit(nearly(2, 95));
  // Unless they were told to fight their way, and then they still know what for.
  await supply(camp, { paso: "fuerza" });
  await until(0, (s) => count(s, "batalla") && told(s, "sumados"), 120);
  await edit(guard(pass, [-1, -1]), nearly(2, 95));
  await plead();
  await until(0, (s) => !s.marches.length, 120);
  await leave(camp);
});

test("A closed pass stops nothing that does not cross it", async (t) => {
  // The besieged live two cells away, on the same bank as everybody else.
  const place = hamlet();
  const { ask, camp, edit, until } = await open(t, {
    factions: [2, 3, 1, 1],
    rows: [
      town(1, 0, [400, 20, 0, 0], { ...RICH, ...at(place.from) }),
      town(2, 1, [30, 0, 0, 0], { ...RICH, ...at(place.far) }),
      town(5, 3, [30, 0, 0, 0], { ...at(place.lair) }),
    ],
  });
  await edit(guard(place.pass, [-1, -1]));
  const army = { ...besiege(2, [170, 0, 0]), ...at(place.far) };
  await camp(0, army);
  const [{ id }] = (await ask(0)).cercos[0].camps;
  await ask(0, { camp: id, food: 500, op: "cerco", que: "vianda", town: 1 });
  await ask(0, { ...army, troops: [60, 0, 0] });
  const all = await until(
    0,
    (s) => told(s, "vianda") && told(s, "sumados") && !s.marches.length,
    120
  );
  for (const kind of ["cerrado", "desvio", "peaje"]) {
    assert.equal(count(all, kind), 0, kind);
  }
});
