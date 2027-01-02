import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  nearest,
  nearly,
  open,
  RICH,
  RUSH,
  rule,
  sleep,
  told,
  town,
} from "./cerco.mjs";

// What sieges have to do with going out to meet somebody on the road, and with
// the end of the season.

const DAY = 86_400_000;
/** Going out to meet somebody opens three days after the revision. */
const LATER = new Date(Date.now() - 4 * DAY).toISOString();

test("An army that goes to a siege is met on the road, wins and camps", async (t) => {
  const { ask, until } = await open(t, {
    rows: [
      town(1, 0, [500, 40, 0, 0], RICH),
      town(3, 1, [30, 0, 60, 0], RICH),
      town(4, 1, [30, 0, 0, 0], RICH),
    ],
    // Nobody goes out to a place that is closer than a second.
    rush: 600,
    since: LATER,
  });
  const sent = await ask(0, besiege(4, [200, 20, 0]));
  const [{ id }] = sent.marches;
  // Until they come out of the fog.
  await sleep((sent.marches[0].arrive - Date.now()) * 0.4);
  await ask(1, {
    march: id,
    op: "cruce",
    orden: "pelear",
    town: 3,
    troops: [0, 0, 10],
  });
  const met = await until(0, (s) => s.cercos.length, 200);
  assert.ok(
    met.reports.some((r) => r.kind === "cruce" && r.text.includes("Ganó")),
    JSON.stringify(met.reports)
  );
  // They go on to do what they had been told.
  const [{ camps }] = met.cercos;
  assert.ok(camps[0].mio && camps[0].troops[0] > 150, JSON.stringify(camps));
});

test("The guard of a town that falls is gone", async (t) => {
  const { ask, camp, peek, until } = await open(t, {
    rows: [
      town(1, 0, [500, 40, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 1, [30, 0, 0, 0], RICH),
    ],
    since: LATER,
  });
  const guards = async () =>
    (await peek("respaldo")).data.tables.vigilar.map((g) => g.place);
  await ask(1, { detener: true, op: "vigilar", town: 2 });
  assert.deepEqual(await guards(), [2]);
  await camp(0, besiege(2, [350, 0, 0]), nearly(2, 30));
  await until(0, (s) => s.towns.length === 2, 80);
  assert.deepEqual(await guards(), []);
});

test("After the last battle of the season every siege is lifted", async (t) => {
  const city = nearest();
  const { ask, camp, edit, until } = await open(t, {
    rows: [town(1, 0, [500, 40, 0, 0], RICH), town(2, 1, [30, 0, 0, 0], RICH)],
  });
  // Also those of a city that belongs to nobody.
  await ask(0, { ...besiege(2, [100, 0, 0]), x: city.x, y: city.y });
  await until(0, (s) => s.cercos.length, 60);
  await camp(0, besiege(2, [300, 0, 0]), nearly(2, 45));
  await edit(
    `UPDATE era SET start=${Math.floor(Date.now() - ((rule(73) + 1) * DAY) / RUSH)}`
  );
  const ended = await until(0, (s) => !s.cercos.length, 20);
  assert.ok(told(ended, "bond"), JSON.stringify(ended.reports));
  assert.deepEqual(
    ended.towns.map((x) => x.id),
    [1]
  );
  const back = await until(0, (s) => !s.marches.length, 60);
  assert.ok(back.towns[0].troops[0] > 480);
  await ask(0, besiege(2, [300, 0, 0]), "guerra");
});
