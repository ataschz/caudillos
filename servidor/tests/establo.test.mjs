import assert from "node:assert/strict";
import test from "node:test";
import { PLACES } from "../../reglas/lugares.js";
import { dry, past, rules } from "./past.mjs";

const HOUR = 3_600_000;
const PLENTY = [9000, 9000, 9000, 9000, 9000];
const STABLE = 32;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
const LEVELS = [5, 3, 2, 2, 1, 6, 4, 6, 0, 5];

/** Free cells near each other. */
const cells = [];
for (let y = 60; cells.length < 6; y += 4) {
  for (let x = 40; x < 100; x += 4) {
    if (rule(24, x, y) && dry(rule, x, y, 8)) {
      cells.push([x, y]);
    }
  }
}
const row = (id, owner, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: PLENTY,
    rest: 0,
    troops: [0, 0, 0, 0],
    x: cells[id - 1][0],
    y: cells[id - 1][1],
    ...more,
  },
];

async function open(t, rows, haste = 1) {
  const world = await past(t, {
    // Nobody of the Litoral, who would get some of the fallen back.
    factions: [2, 4],
    rows,
    world: "virreinato-2",
  });
  const bindings = { DOMINIOS_PRISA: String(haste) };
  let now = await world.alive(bindings);
  const edit = async (...queries) => {
    await now.close();
    await world.write(queries.map((q) => [q, []]));
    now = await world.alive(bindings);
  };
  const ask = async (order, refused, n = 0) => {
    const { data, status } = await now.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const look = (n) => ask({ op: "estado" }, undefined, n);
  const wait = async (what, n) => {
    for (const end = Date.now() + 25_000; Date.now() < end; ) {
      const state = await look(n);
      if (what(state)) {
        return state;
      }
      await sleep(40);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  await look();
  return { ask, edit, look, wait };
}

const count = ({ herd: { horses, mares, mules } }) => [mares, horses, mules];
const herd = (mares, horses, mules, plan = [2, 1, 1]) =>
  `herd='${JSON.stringify({ horses, mares, mules, owed: [0, 0, 0, 0], plan })}'`;
/** The levels of a town with an establo. */
const barn = (level) => `levels=json_set(levels, '$[${STABLE}]', ${level})`;

test("Whoever was playing gets a herd by the size of the army", async (t) => {
  const { edit, look } = await open(t, [
    row(1, 0),
    row(2, 0, { troops: [30, 0, 20, 0] }),
    row(3, 0, { troops: [0, 0, 300, 0] }),
  ]);
  const { towns } = await look();
  const gift = (riders, food) =>
    [0, 1, 2].map((k) => rule(277, k, riders, food));
  assert.deepEqual(count(towns[0]), gift(0, 0));
  assert.deepEqual(count(towns[0]), [4, 3, 2]);
  assert.deepEqual(
    count(towns[1]),
    gift(20, 30 * rule(7, 2) + 20 * rule(7, 4))
  );
  assert.deepEqual(count(towns[2]), [16, 20, 30]);
  assert.deepEqual(towns[1].troops, [30, 0, 20, 0, 0]);
  assert.equal(towns[0].levels.length, PLACES.length);

  // And it is given only once.
  await edit(`UPDATE town SET ${herd(1, 1, 1)} WHERE id=1`);
  assert.deepEqual(count((await look()).towns[0]), [1, 1, 1]);
});

test("A town that was founded with carts keeps its land and its works", async (t) => {
  const { edit, look } = await open(t, [row(1, 0), row(2, 0)]);
  const own = [4, 4, 0, 4, 2, 4],
    works = [5, 3, 2, 2, 1, 6, 4, 6, 0, 5, 7, 0, 3, 0, 1, 2, 4];
  const was = (await look()).towns[0];
  // As they were before the establo: places up to the posta, and no herd.
  await edit(
    "UPDATE town SET levels=json('[5,3,2,2,1,6,4,6,0,5,0,0,0,0,0,0,0]')",
    `UPDATE town SET land='${JSON.stringify(own)}', levels='${JSON.stringify(works)}' WHERE id=2`,
    "ALTER TABLE town DROP COLUMN herd"
  );
  const [home, colony] = (await look()).towns;
  assert.deepEqual(home.land, was.land);
  // What is beyond it now does not change what it had.
  assert.deepEqual(colony.land.slice(0, own.length), own);
  assert.deepEqual(colony.levels.slice(0, works.length), works);
  assert.equal(colony.levels.length, PLACES.length);
  assert.ok(colony.levels.slice(works.length).every((n) => n === 0));
  assert.deepEqual(count(colony), [4, 3, 2]);
});

test("A new town begins with a few animals and may build an establo", async (t) => {
  const { ask, edit, look, wait } = await open(t, [row(1, 0)], 2000);
  const { towns } = await ask(
    { name: "Villa Nueva", op: "fundacion", province: 10 },
    undefined,
    1
  );
  assert.deepEqual(count(towns[0]).slice(0, 1), [0]);
  assert.equal(towns[0].herd.mules, 2);

  await ask({ op: "construir", town: 1, what: STABLE + 9 }, "no existe");
  await edit(`UPDATE town SET ${herd(0, 0, 0)} WHERE id=1`);
  await ask({ op: "criar", plan: [4, 0, 0], town: 1 }, "hace falta un Establo");
  await ask({ op: "construir", town: 1, what: STABLE });
  const [town] = (await wait((s) => s.towns[0].levels[STABLE])).towns;
  assert.ok(town.herd.mares >= rule(276), `${town.herd.mares}`);
  assert.equal((await look()).towns[0].levels[STABLE], 1);
});

test("Mares give what the player asked for", async (t) => {
  const { ask, edit, look } = await open(t, [row(1, 0)]);
  const begin = (plan) =>
    `UPDATE town SET ${barn(4)}, at=${Date.now() - 48 * HOUR}, ${herd(20, 0, 0, plan)} WHERE id=1`;
  await edit(begin([0, 0, 4]));
  const [mules] = (await look()).towns;
  const born = Math.floor(48 * rule(273, 20));
  assert.ok(Math.abs(mules.herd.mules - born) <= 1, `${mules.herd.mules}`);
  assert.equal(mules.herd.mares, 20);

  await edit(begin([0, 4, 0]));
  const [horses] = (await look()).towns;
  assert.ok(horses.herd.horses >= born - 1, `${horses.herd.horses}`);
  assert.equal(horses.herd.mules, 0);

  await ask({ op: "criar", plan: [1, 1, 1], town: 1 }, "crías");
  await ask({ op: "criar", plan: [5, -1, 0], town: 1 }, "crías");
  await ask({ op: "criar", plan: [1, 3, 0], town: 1 });
  assert.deepEqual((await look()).towns[0].herd.plan, [1, 3, 0]);
});

test("Every rider takes a horse, and leaves it on going away", async (t) => {
  const { ask, edit, look } = await open(t, [row(1, 0)]);
  await edit(
    `UPDATE town SET ${herd(0, 6, 0)}, people=100, folk='${JSON.stringify(
      Array.from({ length: 10 }, (_, g) => rule(126, g, 100, 0))
    )}' WHERE id=1`
  );
  const train = (n, refused) =>
    ask({ count: n, op: "entrenar", town: 1, what: 4 }, refused);
  await train(8, "Te faltan 2 caballos");
  await train(7, "Te falta un caballo.");
  assert.equal((await look()).towns[0].herd.horses, 6);
  assert.equal((await train(4)).towns[0].herd.horses, 2);
  await edit("DELETE FROM job", "UPDATE town SET troops='[0,0,4,0]'");
  const { towns } = await ask({
    op: "licenciar",
    town: 1,
    troops: [0, 0, 3],
  });
  assert.equal(towns[0].herd.horses, 5);
});

test("Animals can be slaughtered for hides and food", async (t) => {
  const { ask, edit, look } = await open(t, [row(1, 0)]);
  await edit(
    `UPDATE town SET ${herd(5, 0, 3)}, res='[100,100,100,100,100]' WHERE id=1`
  );
  const kill = (animal, n, refused) =>
    ask({ animal, count: n, op: "faenar", town: 1 }, refused);
  await kill(0, 6, "tantos animales");
  await kill(0, 0, "tantos animales");
  await kill(0, -1, "tantos animales");
  await kill(7, 1, "tantos animales");
  await kill("mares", 1, "tantos animales");
  await kill(0, 5);
  const [town] = (await look()).towns;
  assert.deepEqual([town.herd.mares, town.herd.mules], [0, 3]);
  assert.ok(town.res[4] >= 100 + rule(279, 5), `${town.res[4]}`);
  assert.ok(town.res[0] >= 95 + rule(279, 5), `${town.res[0]}`);
});

test("Hungry animals die little by little, and it is told", async (t) => {
  const { edit, look } = await open(t, [row(1, 0)]);
  await edit(
    `UPDATE town SET ${herd(200, 200, 200)}, calm=0, res='[0,900,900,900,900]', troops='[60,60,0,0]', at=${Date.now() - 20 * HOUR} WHERE id=1`,
    "UPDATE player SET shield=0"
  );
  const { reports, towns } = await look();
  const left = count(towns[0]);
  assert.ok(
    left.every((n) => n < 200 && n > 100),
    `${left}`
  );
  const { animals } = reports.find((r) => r.kind === "partida");
  assert.deepEqual(
    animals,
    left.map((n) => 200 - n)
  );
});

test("Whoever wins keeps half of the horses of the fallen", async (t) => {
  const state = (troops, mine) =>
    `UPDATE town SET ${herd(0, 0, 0)}, troops='${JSON.stringify(troops)}' WHERE id=${mine}`;
  const { ask, edit, wait } = await open(t, [row(1, 0), row(2, 1)], 2000);
  const attack = (x, y) => ({
    hero: false,
    kind: "ataque",
    op: "marchar",
    town: 1,
    troops: [40, 40, 10],
    x,
    y,
  });
  await edit(
    state([40, 40, 10, 0], 1),
    state([0, 0, 6, 0], 2),
    "UPDATE player SET shield=0"
  );
  const [x, y] = cells[1];
  await ask(attack(x, y));
  const after = await wait((s) => s.reports.some((r) => r.kind === "batalla"));
  const told = after.reports.find((r) => r.kind === "batalla");
  assert.equal(told.won, true);
  const fallen = told.sent[2] - told.left[2] + told.foe[2] - told.foeLeft[2];
  assert.equal(told.horses, rule(278, fallen));
  assert.ok(told.horses > 0);
  const home = await wait((s) => !s.marches.length);
  assert.ok(home.towns[0].herd.horses >= told.horses);
});

test("A town that holds catches the horses, and what nobody takes back", async (t) => {
  const { ask, edit, wait } = await open(t, [row(1, 0), row(2, 1)], 2000);
  await edit(
    `UPDATE town SET ${herd(0, 0, 0)}, troops='[0,0,4,0]' WHERE id=1`,
    `UPDATE town SET ${herd(0, 0, 0)}, troops='[60,60,0,0]' WHERE id=2`,
    "UPDATE player SET shield=0"
  );
  const [x, y] = cells[1];
  await ask({
    hero: false,
    kind: "ataque",
    op: "marchar",
    town: 1,
    troops: [0, 0, 4],
    x,
    y,
  });
  const held = await wait(
    (s) => s.reports.some((r) => r.kind === "batalla"),
    1
  );
  const told = held.reports.find((r) => r.kind === "batalla");
  assert.deepEqual([told.won, told.horses], [true, 2]);
  assert.ok(held.towns[0].herd.horses >= 2);
});
