import assert from "node:assert/strict";
import test from "node:test";
import { CRAFT_PLACE, JERKY, noWares } from "../../reglas/generos.js";
import {
  besiege,
  HOUR,
  nearest,
  nearly,
  open,
  RICH,
  rule,
  sleep,
  still,
  told,
  town,
} from "./cerco.mjs";

// What a city has when nobody rules it: its militia is there at once, it comes
// back after every fight unless the circle is closed, and who sees it knows.
// And what a town keeps and loses when it goes from one to another.

const city = nearest();
const near = (n) => {
  const [x, y] = [
    [3, 0],
    [0, 3],
    [-3, 0],
    [0, -3],
    [3, 3],
    [-3, 3],
    [3, -3],
    [-3, -3],
  ]
    .map(([a, b]) => [city.x + a, city.y + b])
    .filter((c) => rule(24, ...c))[n];
  return { x, y };
};
const militia = [2, 3, 4].map((k) => rule(25, city.k, k));
/** Cells in a row where there is a craft of the land, and not a salting house. */
function crafts(count) {
  const found = [];
  for (let y = 20; y < 260 && found.length < count; y++) {
    for (let x = 40; x < 160 && found.length < count; x++) {
      const ware = rule(630, rule(13, x, y) % 32) - 1;
      if (ware >= 0 && ware !== JERKY && rule(24, x, y)) {
        found.push({ x, y });
        x += 4;
      } else {
        found.length = 0;
      }
    }
    if (found.length < count) {
      found.length = 0;
    }
  }
  return found;
}
const goal = { x: city.x, y: city.y };
const known = async (ask) => {
  const { milicias } = (await ask(0, { mapa: true, op: "estado" })).map;
  return milicias.find(([k]) => k === city.k);
};
const tables = async (peek) => (await peek("respaldo")).data.tables;
const inCity = async (peek) =>
  JSON.parse(
    (await tables(peek)).town.find((x) => x.city === city.k).troops
  ).slice(0, 3);
const ROWS = [
  // Only those on foot close the streets of a city, and lancers ride.
  town(1, 0, [0, 900, 60, 0], { ...RICH, ...near(0) }),
  town(2, 1, [30, 0, 0, 0], RICH),
];

test("A city that nobody rules any more has its militia at once", async (t) => {
  const { ask, camp, peek, until } = await open(t, { rows: ROWS });
  const siege = await camp(
    0,
    { ...besiege(2, [0, 850, 0]), ...goal },
    `UPDATE town SET owner='persona-1', troops='[5,0,0,0,0]', rest=${Date.now()} WHERE city=${city.k}`,
    // Whoever besieges it cannot give the present, so it is left without owner.
    "UPDATE town SET res='[150000,0,0,0,0]', levels=json_set(levels,'$[1]',0,'$[2]',0,'$[3]',0,'$[4]',0) WHERE id=1"
  );
  await ask(0);
  await camp(0, { ...besiege(2, [0, 1, 0]), ...goal }, nearly(siege.town, 1));
  await until(0, (s) => told(s, "falta"), 60);
  assert.deepEqual(await inCity(peek), militia);
  assert.equal(await known(ask), undefined);
});

test("Without a date nobody is told who is left in a city", async (t) => {
  const { ask, edit } = await open(t, { rows: ROWS, rush: 1, since: null });
  await edit(
    `UPDATE town SET troops='[3,0,0,0,0]', rest=${Date.now()} WHERE city=${city.k}`
  );
  const { map } = await ask(0, { mapa: true, op: "estado" });
  assert.ok(map.towns.some((place) => place[3] === city.k));
  assert.equal("milicias" in map, false);
});

test("The militia of a city comes back, unless its circle is closed", async (t) => {
  const { ask, camp, edit, peek, until } = await open(t, { rows: ROWS });
  const spent = (rest) =>
    `UPDATE town SET troops='[3,0,0,0,0]', rest=${rest} WHERE city=${city.k}`;
  // Half a day goes by in two seconds, so they fell later than that.
  await edit(
    spent(Date.now() + 9e6),
    // And nobody eats at home what they are to take.
    `UPDATE town SET herd=json_set(herd,'$.mules',2000), at=${Date.now() + 9e6} WHERE id=1`
  );
  // Whoever sees it knows who is left, and when the others are back.
  const [, l, f, j, back] = await known(ask);
  assert.deepEqual([l, f, j], [3, 0, 0]);
  assert.ok(back > Date.now());
  // It does not wait for anybody to fight: a camp is enough.
  // They take enough to eat however long it takes to look.
  const riders = { ...besiege(2, [0, 0, 60]), ...goal, viveres: 200 };
  const around = await camp(0, riders, spent(1));
  assert.equal(around.cerrado, false);
  assert.deepEqual(await inCity(peek), militia);
  assert.equal(await known(ask), undefined);
  // With nobody going in, those who fall are not replaced.
  await camp(0, { ...besiege(2, [0, 850, 0]), ...goal });
  await until(0, (s) => s.cercos[0].cerrado, 10);
  await edit(spent(1));
  await sleep(2 * HOUR);
  assert.deepEqual(await known(ask), [city.k, 3, 0, 0, 0]);
  assert.deepEqual(await inCity(peek), [3, 0, 0]);
});

test("Nobody makes anything in a closed town", async (t) => {
  const [home, other] = crafts(2);
  const { ask, camp, edit, peek } = await open(t, {
    rows: [
      town(1, 0, [300, 0, 0, 0], { ...RICH, ...home }),
      town(2, 1, [60, 0, 0, 0], { ...RICH, ...other }),
    ],
  });
  await camp(0, { ...besiege(2, [280, 0, 0]), ...other }, still(2, 90));
  // Six hours that nobody has looked at yet.
  const craft = `UPDATE town SET at=${Date.now() - 6 * 3_600_000}, wares='${JSON.stringify({ stock: noWares() })}', levels=json_set(levels,'$[${CRAFT_PLACE}]',10)`;
  await edit(craft, still(2, 90));
  await ask(0);
  await ask(1);
  const all = (await tables(peek)).town;
  const made = (id) =>
    JSON.parse(all.find((x) => x.id === id).wares).stock.reduce(
      (a, b) => a + b,
      0
    );
  assert.ok(made(1) > 0, "the one who besieges does");
  assert.equal(made(2), 0);
});
