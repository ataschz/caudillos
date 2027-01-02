import assert from "node:assert/strict";
import test from "node:test";
import { BREACHES, MOAT } from "../../reglas/mayores.js";
import {
  besiege,
  HOUR,
  nearly,
  open,
  RICH,
  rule,
  sleep,
  town,
} from "./cerco.mjs";

// The walls of adobe in a siege, from the first shot to the last stone: the
// numbers are in reglas/mayores.blood and reglas/sitio.blood.

const LEVELS = RICH.levels.concat(new Array(MOAT - 10).fill(0), 10);
const WALLS = { [BREACHES]: 1, [MOAT]: 2 };
const MEND = { op: "mayor", que: "reparar", town: 2 };

test("Guns open breaches before they bring the ditch down, and nobody closes them until they go", async (t) => {
  const { ask, camp, edit, until } = await open(t, {
    rows: [town(1, 0, [300, 20, 0, 0], RICH), town(2, 1, [10, 0, 0, 0], RICH)],
  });
  const guns = rule(550, 2);
  await edit(
    `UPDATE town SET troops='[300,20,0,0,${guns}]' WHERE id=1`,
    `UPDATE town SET levels='${JSON.stringify(LEVELS)}', grand='${JSON.stringify(WALLS)}', res='[150000,9000,9000,9000,9000]' WHERE id=2`
  );
  await ask(1, MEND);
  // It is still going on when they get there, and would be over in an hour.
  await edit("UPDATE job SET done=done+1e9 WHERE kind='brecha'");
  await camp(
    0,
    besiege(2, [300, 0, 0], { canones: guns }),
    nearly(2, 100),
    `UPDATE job SET start=${Date.now()}, done=${Date.now()}+${Math.round(HOUR)} WHERE kind='brecha'`
  );
  const theirs = (state) => state.towns.find((x) => x.id === 2);
  const began = theirs(await ask(1));
  assert.deepEqual(began.grand, WALLS);
  assert.equal(began.levels[MOAT], 10);
  // The first blow is for the walls, although its time to be mended went by.
  const hit = theirs(
    await until(1, (s) => theirs(s).grand[BREACHES] === 2, rule(550, 3) + 6)
  );
  assert.equal(hit.levels[MOAT], 10);
  assert.ok(hit.jobs.some((j) => j.kind === "brecha"));
  await ask(1, MEND, "Con el pueblo sitiado");
  // With nothing left of them, the next one is for the ditch.
  const down = theirs(
    await until(1, (s) => theirs(s).levels[MOAT] === 9, rule(550, 3) + 6)
  );
  assert.deepEqual(down.grand, { ...WALLS, [BREACHES]: 2 });
  // They go, and the work that was waiting is over. The other breach stays.
  const [{ camps }] = (await ask(0)).cercos;
  await ask(0, { camp: camps[0].id, op: "cerco", que: "levantar" });
  await until(1, (s) => theirs(s).grand[BREACHES] === 1, 20);
  await sleep(2 * HOUR);
  const after = theirs(await ask(1));
  assert.deepEqual(after.grand, WALLS);
  assert.ok(!after.jobs.some((j) => j.kind === "brecha"));
  await ask(1, MEND);
});
