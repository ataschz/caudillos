import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

const HOUR = 3_600_000;
const rule = await rules();
const near = (a, b, slack = 1, why = "") =>
  assert.ok(Math.abs(a - b) <= slack, `${why} ${a} ${b}`);
/** The wood that a town gives, with as loyal as it is. */
const reaped = ({ gives, loyalty }) => gives[1] * rule(501, loyalty.value);
/** What a store may have won besides while the machine was slow to answer. */
const since = (then, perHour) =>
  1 + (Math.abs(perHour) * (Date.now() - then)) / HOUR;
const WINTER = 2;
/** The first whole day in the middle of a winter that lasts. */
const cold = () => {
  for (let day = 1; ; day += 0.5) {
    if (
      rule(380, day) === WINTER &&
      rule(380, day - 0.5) === WINTER &&
      rule(381, day) > day + 0.5
    ) {
      return day;
    }
  }
};
function* clearings() {
  for (let y = 60; y < 180; y += 4) {
    for (let x = 40; x < 100; x += 4) {
      if (rule(24, x, y)) {
        yield [x, y];
      }
    }
  }
}
const cells = [...clearings()];
const row = (id, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [5, 7, 7, 5, 3, 8, 8, 1, 0, 5],
    name: `Pueblo ${id}`,
    owner: "persona-0",
    res: [3000, 3000, 3000, 3000, 3000],
    rest: 0,
    troops: [0, 0, 0, 0],
    x: cells[id - 1][0],
    y: cells[id - 1][1],
    ...more,
  },
];
const small = (id) => row(id, { levels: [1, 1, 1, 1, 1, 1, 1, 0, 0, 1] });

async function open(t, rows) {
  const world = await past(t, {
    factions: [1],
    rows,
    warned: true,
    world: "virreinato-2",
  });
  let now = await world.alive({});
  const look = async () => (await now.play(0, { op: "estado" })).data;
  await look();
  return {
    dump: async () => (await now.ask("respaldo")).data.tables,
    edit: async (...queries) => {
      await now.close();
      await world.write(queries.map((q) => [q, []]));
      now = await world.alive({});
    },
    look,
  };
}

test("Whoever was here before is told, and has some days", async (t) => {
  const start = Date.now();
  const { edit, look } = await open(t, [row(1), small(2)]);
  const { reports, towns } = await look();
  const told = reports.filter((r) => r.kind === "lena");
  assert.equal(told.length, 1, "One for all of their towns");
  const from = start + rule(386) * HOUR;
  assert.ok(told[0].from >= from && told[0].from < from + HOUR / 4);
  for (const town of towns) {
    assert.equal(town.warm, told[0].from);
    near(town.rates[1], reaped(town), undefined, "Nothing is burned yet");
  }
  // It is told only once, however many times the world wakes up.
  await edit("UPDATE town SET warm=7 WHERE id=1");
  const again = await look();
  assert.equal(again.reports.filter((r) => r.kind === "lena").length, 1);
  assert.equal(again.towns[0].warm, 7);
});

test("A big town burns wood in the winter, and a small one does not", async (t) => {
  const { edit, look } = await open(t, [row(1), small(2)]);
  const day = cold();
  // Six hours ago nobody looked, and it was already winter.
  const before = Date.now();
  await edit(
    `UPDATE era SET start=${Date.now() - day * 24 * HOUR}`,
    `UPDATE town SET warm=0, at=${Date.now() - 6 * HOUR}, res='[3000,3000,3000,3000,3000]'`
  );
  const [big, tiny] = (await look()).towns;
  const asked = rule(382, WINTER) * (big.people - rule(383));
  assert.ok(big.people > rule(383) && asked > 1);
  near(big.rates[1], reaped(big) - asked);
  near(
    big.res[1],
    3000 + 6 * (reaped(big) - asked),
    since(before, reaped(big))
  );
  assert.ok(asked < 0.1 * big.gives[1], "Only a small part of what it gives");
  assert.ok(tiny.people <= rule(383));
  near(tiny.rates[1], reaped(tiny));
  // The hours that somebody is spared are not asked for later.
  const later = Date.now();
  await edit(
    `UPDATE town SET warm=${Date.now() + HOUR}, at=${Date.now() - 6 * HOUR}, res='[3000,3000,3000,3000,3000]'`
  );
  const [spared] = (await look()).towns;
  near(spared.res[1], 3000 + 6 * reaped(spared), since(later, reaped(spared)));
});

test("Without wood nobody leaves, and nothing that began stops", async (t) => {
  const { edit, look } = await open(t, [row(1)]);
  const [{ people }] = (await look()).towns;
  const now = Date.now();
  await edit(
    `UPDATE era SET start=${now - cold() * 24 * HOUR}`,
    `INSERT INTO job (town,kind,what,qty,start,each,done) VALUES (1,'obra',0,1,${now - 5 * HOUR},${4 * HOUR},${now - HOUR})`,
    // It has no work that gives wood, so it only has what comes on its own.
    `UPDATE town SET warm=0, at=${now - 6 * HOUR}, res='[3000,0,3000,3000,3000]', levels=json_set(levels,'$[2]',0,'$[7]',5)`
  );
  const { reports, towns } = await look();
  const [town] = towns;
  assert.ok(town.rates[1] >= 0 && town.res[1] >= 0);
  assert.ok(town.people >= people);
  assert.equal(town.levels[0], 6);
  assert.equal(reports.filter((r) => r.kind === "partida").length, 0);
});
