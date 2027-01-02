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
  const { cost } = way(home, target);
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
