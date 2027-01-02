import assert from "node:assert/strict";
import { describe, it as test } from "node:test";
import { past, revised, rules, seat } from "./past.mjs";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const rule = await rules();
const [FAMINE, EPIDEMIC, MUTINY, FAIR] = [1, 2, 3, 4];
const [TOLD, ON] = [0, 1];
/** Paraná, one of the smallest. */
const CITY = 3;
const [X, Y] = [rule(22, CITY, 0), rule(22, CITY, 1)];
const sum = (list) => list.reduce((a, b) => a + b, 0);
const militia = [2, 3, 4].map((k) => rule(25, CITY, k));

/** Free cells next to the city, some way apart. */
const cells = [];
for (let far = 4; cells.length < 4; far++) {
  for (const [x, y] of [
    [X - far, Y],
    [X, Y - far],
    [X + far, Y],
  ]) {
    if (
      rule(24, x, y) &&
      cells.every(([a, b]) => Math.hypot(a - x, b - y) > 3)
    ) {
      cells.push([x, y]);
    }
  }
}

const town = (id, owner, [x, y], troops, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 5, 5, 5, 5, 8, 8, 0, 0, 8],
    name: `Pueblo ${id}`,
    owner: owner === null ? null : `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops,
    x,
    y,
    ...more,
  },
];

/** 0 and 1 are enemies and live next to the city. 2 lives far away. */
async function open(
  t,
  {
    bindings = {},
    factions = [2, 3, 3],
    ruler = null,
    troops = [0, 0, 0, 0],
  } = {}
) {
  const { alive, write } = await past(t, {
    factions,
    rows: [
      town(1, 0, cells[0], [60, 40, 20, 0]),
      town(2, 1, cells[1], [10, 0, 0, 0]),
      town(3, 2, [X, Y + 60], [5, 0, 0, 0]),
      town(4, ruler, [X, Y], ruler === null ? [...militia, 0] : troops, {
        city: CITY,
        name: "Paraná",
        rest: Date.now(),
      }),
    ],
    world: "virreinato-2",
  });
  let world = await alive(bindings);
  const reopen = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(bindings);
  };
  const ask = async (n, order = { op: "estado" }, refused = undefined) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  await ask(0);
  // A season that is halfway, and nobody with the shelter of a newcomer.
  await reopen(
    `UPDATE era SET start=${Date.now() - 40 * DAY}`,
    "UPDATE player SET shield=0, home=(SELECT min(id) FROM town WHERE owner=player.id)"
  );
  return {
    ask,
    reopen,
    world: (action, body) => world.ask(action, body),
  };
}
/** Something that happens to the city, written on the disk. */
const crisis = (kind, stage, since, until, got = 0) =>
  `INSERT INTO crisis (id,city,kind,since,until,need,got,stage) VALUES (9,${CITY},${kind},${Math.round(since)},${Math.round(until)},${rule(164, kind, CITY)},${got},${stage})`;
/** Whatever is on its way gets there. */
const arrive = () =>
  `UPDATE march SET depart=${Date.now() - HOUR}, arrive=${Date.now() - 500}`;
const news = ({ reports }, stage) =>
  reports.filter((r) => r.kind === "ciudad" && (!stage || r.stage === stage));
const at = (state, id) => state.towns.find((o) => o.id === id);

// Each one opens its own world several times, and most of that is waiting.
describe("The cities", { concurrency: 4 }, () => {
  test("A world that was already going on gets no surprise", async (t) => {
    const { ask, reopen } = await open(t, {
      bindings: { DOMINIOS_SUERTE: "" },
    });
    assert.deepEqual((await ask(0)).ciudades, []);
    // The first draw comes a day later, and it only announces something.
    const draw = Date.now() - 1000;
    await reopen(`UPDATE azar SET at=${draw}, seed=77, n=0`);
    let [first, ...more] = (await ask(0)).ciudades;
    assert.deepEqual(more, []);
    assert.deepEqual([first.stage, first.got, first.mine], [TOLD, 0, 0]);
    assert.equal(first.since, draw + DAY);
    const hours = (first.until - first.since) / HOUR;
    assert.ok(hours >= rule(162, first.kind, 0));
    assert.ok(hours <= rule(162, first.kind, 1));
    assert.equal(first.need, rule(164, first.kind, first.city));
    // Everybody reads the same, however many times they look.
    for (const n of [0, 1, 2, 2, 1]) {
      assert.deepEqual((await ask(n)).ciudades, [first]);
    }
    // It begins and it ends on its own.
    await reopen(
      `UPDATE crisis SET since=${Date.now() - 500}, until=${Date.now() + HOUR}`
    );
    [first] = (await ask(1)).ciudades;
    assert.equal(first.stage, ON);
    await reopen(`UPDATE crisis SET until=${Date.now() - 500}`);
    assert.deepEqual((await ask(1)).ciudades, []);
    // The next one is another draw, never in the same city or beside it.
    await reopen(`UPDATE azar SET at=${Date.now() - 1000}`);
    const [second] = (await ask(0)).ciudades;
    assert.ok(second);
    assert.notEqual(second.city, first.city);
  });

  test("Only the clock and the secret of the world choose", async (t) => {
    const pick = async (looks, back) => {
      const { ask, reopen } = await open(t, {
        bindings: { DOMINIOS_SUERTE: "" },
      });
      for (const n of looks) {
        await ask(n);
      }
      // One of them is looked at in time and the other one much later.
      await reopen(`UPDATE azar SET at=${Date.now() - back}, seed=4321, n=3`);
      const [{ city, kind, since, until }] = (await ask(looks[0])).ciudades;
      return [city, kind, until - since];
    };
    const [one, other] = await Promise.all([
      pick([0], 1000),
      pick([2, 1, 0, 1, 2, 0], 5 * HOUR),
    ]);
    assert.deepEqual(one, other);
  });

  test("Nothing begins in Caseros, and a long sleep brings no crowd", async (t) => {
    const { ask, reopen } = await open(t, {
      bindings: { DOMINIOS_SUERTE: "" },
    });
    // It would begin on the first of the last three days.
    await reopen(
      `UPDATE era SET start=${Date.now() - 86.5 * DAY}`,
      `UPDATE azar SET at=${Date.now() - 1000}`
    );
    assert.deepEqual((await ask(0)).ciudades, []);
    // After weeks with other code it begins again as if it was new.
    await reopen(
      `UPDATE era SET start=${Date.now() - 40 * DAY}`,
      `UPDATE azar SET at=${Date.now() - 20 * DAY}`
    );
    assert.deepEqual((await ask(0)).ciudades, []);
  });

  test("In a world twice as fast everything takes half", async (t) => {
    const { ask, reopen } = await open(t, {
      bindings: { DOMINIOS_PRISA: "2", DOMINIOS_SUERTE: "" },
    });
    const draw = Date.now() - 1000;
    await reopen(`UPDATE azar SET at=${draw}, seed=77, n=0`);
    const [{ kind, since, until }] = (await ask(0)).ciudades;
    assert.equal(since, draw + DAY / 2);
    const hours = ((until - since) * 2) / HOUR;
    assert.ok(hours >= rule(162, kind, 0) && hours <= rule(162, kind, 1));
  });

  test("An unclaimed city can repel an army without a caudillo", async (t) => {
    const { ask, reopen } = await open(t);
    await ask(0, {
      hero: false,
      kind: "ataque",
      op: "marchar",
      play: false,
      town: 1,
      troops: [10, 0, 0],
      x: X,
      y: Y,
    });
    await reopen(arrive());
    const state = await ask(0);
    const fight = state.reports.find((r) => r.kind === "batalla");
    assert.equal(fight.won, false);
    assert.equal(fight.freeCity, true);
    assert.equal(fight.foeName, "Milicia de la ciudad");
    assert.deepEqual(fight.foe, militia);
    assert.equal(state.marches[0].kind, "vuelta");
    assert.equal(state.marches[0].troops[0], 1);
    assert.equal(at(state, 4), undefined);
  });

  test("A mutiny weakens the militia that a caudillo finds", async (t) => {
    const { ask, reopen } = await open(t);
    const attack = async (kind) => {
      await reopen(
        "DELETE FROM crisis",
        "DELETE FROM march",
        "DELETE FROM report",
        `UPDATE town SET owner=NULL, rest=0, troops='${JSON.stringify([...militia, 0])}' WHERE id=4`,
        "UPDATE town SET troops='[60,40,20,0]' WHERE id=1",
        ...(kind ? [crisis(kind, ON, Date.now() - HOUR, Date.now() + DAY)] : [])
      );
      await ask(0, {
        hero: false,
        kind: "ataque",
        op: "marchar",
        play: false,
        town: 1,
        troops: [45, 30, 15],
        x: X,
        y: Y,
      });
      await reopen(arrive());
      const { reports } = await ask(0);
      return reports.find((r) => r.kind === "batalla");
    };
    const usual = await attack(0);
    assert.deepEqual(usual.foe, militia);
    assert.equal(usual.crisis, undefined);
    const weak = await attack(MUTINY);
    assert.deepEqual(
      weak.foe,
      militia.map((n) => rule(163, MUTINY, n))
    );
    assert.ok(sum(weak.foe) < sum(militia));
    assert.equal(weak.crisis, MUTINY);
    // The attacker is not told how many stayed away.
    assert.equal(weak.apart, undefined);
  });

  test("Whoever loses a city in trouble does not lose those who did not fight", async (t) => {
    const troops = [10, 5, 0, 0, 0];
    const { ask, reopen } = await open(t, { ruler: 1, troops });
    const now = Date.now();
    await reopen(crisis(MUTINY, ON, now - HOUR, now + DAY));
    assert.deepEqual(at(await ask(1), 4).troops, troops);
    await ask(0, {
      hero: false,
      kind: "ataque",
      op: "marchar",
      play: false,
      town: 1,
      troops: [45, 30, 15],
      x: X,
      y: Y,
    });
    await reopen(arrive());
    const winner = await ask(0);
    const loser = await ask(1);
    const [battle] = loser.reports.filter((r) => r.kind === "batalla");
    const fought = troops.slice(0, 3).map((n) => rule(163, MUTINY, n));
    assert.deepEqual(battle.foe, fought);
    assert.deepEqual(
      battle.apart,
      fought.map((n, k) => troops[k] - n)
    );
    assert.ok(battle.conquered);
    // They are on their way to the town that is left.
    const [home] = loser.marches;
    assert.equal(home.kind, "vuelta");
    assert.deepEqual(home.troops, [...battle.apart, 0, 0]);
    assert.deepEqual([home.x, home.y], cells[1]);
    // It goes on under another caudillo.
    assert.equal(at(winner, 4).city, CITY);
    assert.deepEqual(
      [winner.ciudades[0].stage, winner.ciudades[0].until],
      [ON, now + DAY]
    );
  });

  test("All the food of whoever takes a city goes in, if there is room or not", async (t) => {
    const food = 60_000;
    const { ask, reopen } = await open(t, {
      bindings: revised(1),
      ruler: 1,
      troops: [1, 0, 0, 0],
    });
    const order = { hero: false, kind: "ataque", op: "marchar", play: false };
    const troops = [60, 40, 20];
    await ask(0, { ...order, town: 1, troops, x: X, y: Y });
    await reopen(
      arrive(),
      `UPDATE march SET trip=json_set(trip,'$.food',${food},'$.light',null)`
    );
    const city = at(await ask(0), 4);
    assert.ok(city, "they took it");
    // They ate some of it on the way.
    const room = rule(4, city.levels[5]);
    assert.ok(room < food / 2, `${room}`);
    assert.ok(city.res[0] > food * 0.9, `${city.res[0]}`);
  });

  test("Whoever gets to a city that is being lost goes back whole", async (t) => {
    const { ask, reopen, world } = await open(t, {
      ruler: 1,
      troops: [10, 5, 0, 0, 0],
    });
    await reopen(
      `UPDATE town SET troops='[20,6,4,0,0]' WHERE id=2`,
      `UPDATE town SET herd=json_set(herd,'$.horses',9) WHERE id=2`,
      // Three outlaws follow the caudillo.
      `INSERT INTO respeto VALUES ('persona-1',100,100,${Date.now()},0,0,'{"0":3}',2,1,0,'[]')`
    );
    const [camp] = (await ask(1)).towns;
    assert.deepEqual(camp.troops, [20, 6, 4, 0, 0]);
    await ask(0, {
      hero: false,
      kind: "ataque",
      op: "marchar",
      play: true,
      town: 1,
      troops: [45, 30, 15],
      x: X,
      y: Y,
    });
    await reopen(arrive());
    const [fight] = (await ask(0)).battles;
    await world("entrar", { id: fight.id, seat: seat(0, 2) });
    // Now it has begun, and help comes from the other town.
    await ask(1, {
      caballos: 5,
      hero: true,
      kind: "refuerzo",
      op: "marchar",
      town: 2,
      troops: [8, 2, 1],
      x: X,
      y: Y,
    });
    const sent = [11, 2, 1, 0, 0];
    assert.deepEqual((await ask(1)).marches[0].troops, sent);
    await reopen(arrive());
    let state = await ask(1);
    assert.deepEqual(at(state, 4).troops, sent);
    const { data } = await world("resultado", {
      id: fight.id,
      outcome: {
        allied: [0, 0],
        foe: [0, 0, 0],
        foeHero: false,
        guns: [0, 0],
        hero: false,
        left: [30, 20, 10],
        militia: 0,
        riding: 0,
        won: true,
      },
    });
    assert.ok(!data?.error, JSON.stringify(data));
    state = await ask(1);
    // The city is lost with those who fought, and nobody else.
    assert.equal(at(state, 4), undefined);
    const [home] = state.marches;
    assert.equal(home.kind, "vuelta");
    assert.deepEqual(home.troops, sent);
    const told = state.reports.filter((r) => r.kind === "tarde");
    assert.equal(told.length, 1);
    assert.equal(told[0].place, "Paraná");
    assert.deepEqual(told[0].troops, sent);
    const city = at(await ask(0), 4);
    assert.deepEqual(city.troops.slice(0, 3), [30, 20, 10]);
    await reopen(arrive());
    state = await ask(1);
    const [own] = state.towns;
    assert.deepEqual(own.troops, [20, 6, 4, 0, 0]);
    const { tables } = (await world("respaldo")).data;
    const row = (id) => tables.town.find((o) => o.id === id);
    // Nothing happened to the caudillo, who did not fight.
    const chief = tables.player.find((o) => o.id === "persona-1");
    assert.deepEqual([chief.home, chief.healed], [2, 0]);
    assert.equal(JSON.parse(row(2).herd).horses, 9);
    // The three are still of the party.
    assert.deepEqual(
      [tables.respeto[0].men, tables.respeto[0].town],
      ['{"0":3}', 2]
    );
  });

  test("A whole garrison falls with its city, but not the help that came late", async (t) => {
    const all = [100, 60, 20];
    const { ask, reopen, world } = await open(t, {
      ruler: 1,
      troops: [...all, 0, 0],
    });
    await ask(0, {
      hero: false,
      kind: "ataque",
      op: "marchar",
      play: true,
      town: 1,
      troops: [45, 30, 15],
      x: X,
      y: Y,
    });
    await reopen(arrive());
    const [fight] = (await ask(0)).battles;
    await world("entrar", { id: fight.id, seat: seat(0, 2) });
    // All of them go out, however many they are.
    assert.ok(sum(all) > 110);
    assert.deepEqual(at(await ask(1), 4).troops.slice(0, 3), [0, 0, 0]);
    // Help comes when it has begun.
    await ask(1, {
      hero: false,
      kind: "refuerzo",
      op: "marchar",
      town: 2,
      troops: [6, 0, 0],
      x: X,
      y: Y,
    });
    await reopen(arrive());
    await ask(1);
    const { data } = await world("resultado", {
      id: fight.id,
      outcome: {
        allied: [0, 0],
        // The comandancia fell while some were still fighting.
        foe: [34, 21, 5],
        foeHero: false,
        guns: [0, 0],
        hero: false,
        left: [30, 20, 10],
        militia: 0,
        riding: 0,
        won: true,
      },
    });
    assert.ok(!data?.error, JSON.stringify(data));
    const state = await ask(1);
    assert.equal(at(state, 4), undefined);
    const [home, ...more] = state.marches;
    assert.deepEqual(more, []);
    assert.equal(home.kind, "vuelta");
    // Those who fought are lost, and nobody comes from nowhere.
    assert.deepEqual(home.troops, [6, 0, 0, 0, 0]);
    const told = (kind) => state.reports.find((r) => r.kind === kind)?.troops;
    assert.deepEqual(told("sobra"), undefined);
    assert.deepEqual(told("tarde"), [6, 0, 0, 0, 0]);
    assert.deepEqual(
      at(await ask(0), 4).troops.slice(0, 3),
      [30, 20, 10],
      "and none of them is left for whoever took it"
    );
  });

  test("Whoever gets to a city that was already lost is told so", async (t) => {
    const { ask, reopen } = await open(t, {
      ruler: 1,
      troops: [10, 5, 0, 0, 0],
    });
    await ask(1, {
      hero: false,
      kind: "refuerzo",
      op: "marchar",
      town: 2,
      troops: [6, 0, 0],
      x: X,
      y: Y,
    });
    await reopen("UPDATE town SET owner='persona-0' WHERE id=4", arrive());
    const state = await ask(1);
    const [told] = state.reports;
    assert.deepEqual([told.kind, told.place], ["tarde", "Paraná"]);
    assert.deepEqual(told.troops, [6, 0, 0, 0, 0]);
    assert.equal(state.marches[0].kind, "vuelta");
    assert.deepEqual(state.marches[0].troops, [6, 0, 0, 0, 0]);
  });

  test("An army at the gates of a city its own side takes is told, and nothing is lost", async (t) => {
    // 0 and 1 are of the same faction, and nobody rules the city.
    const { ask, reopen, world } = await open(t, { factions: [3, 3, 2] });
    await reopen(
      "UPDATE town SET troops='[60,40,20,0,2]', herd=json_set(herd,'$.horses',30,'$.mules',20) WHERE id=1",
      "UPDATE town SET troops='[60,40,20,0,0]' WHERE id=2",
      `INSERT INTO respeto VALUES ('persona-0',100,100,${Date.now()},0,0,'{"0":3}',1,1,0,'[]')`,
      `INSERT INTO auxiliares VALUES ('persona-0',1,8,8,1,${Date.now()},${Date.now() + DAY})`,
      `INSERT INTO bond (owner,nation,value,at,gift,swap,until,base,spears) VALUES ('persona-0',1,80,${Date.now()},0,0,${Date.now() + 10 * DAY},45,0)`
    );
    const before = at(await ask(0), 1);
    await ask(0, {
      auxiliares: true,
      caballos: 6,
      canones: 2,
      hero: true,
      kind: "ataque",
      op: "marchar",
      play: true,
      town: 1,
      troops: [30, 10, 5],
      x: X,
      y: Y,
    });
    const strike = { hero: false, kind: "ataque", op: "marchar", x: X, y: Y };
    await ask(1, { ...strike, play: false, town: 2, troops: [45, 30, 15] });
    const row = async (table, owner) =>
      (await world("respaldo")).data.tables[table].find(
        (o) => o.owner === `persona-${owner}`
      );
    // They also carry what an army that comes from far away does.
    await reopen(
      arrive(),
      `UPDATE march SET arrive=arrive-1000, loot='[1,2,3,4,5]', trip=json_set(trip,'$.food',300,'$.mules',9) WHERE owner='persona-0'`
    );
    const state = await ask(0);
    assert.ok(at(await ask(1), 4), "the other one took the city");
    assert.deepEqual(state.battles, []);
    const [told, ...more] = state.reports;
    assert.deepEqual(more, []);
    assert.deepEqual(
      [told.kind, told.place, told.reason, told.taken],
      ["protegido", "Paraná", "faccion", "espera"]
    );
    const sent = [33, 10, 5, 0, 2];
    assert.deepEqual(told.troops, sent);
    const home = await row("march", 0);
    assert.equal(home.kind, "vuelta");
    assert.deepEqual(JSON.parse(home.troops), sent);
    assert.equal(home.hero, 1);
    assert.deepEqual(JSON.parse(home.loot), [1, 2, 3, 4, 5]);
    const { allied, food, mounts, mules, party } = JSON.parse(home.trip);
    assert.deepEqual(
      { allied, mounts, mules, party },
      { allied: 8, mounts: 6, mules: 9, party: true }
    );
    // Of the food, all but what they ate in the hour they walked.
    const { each } = state.marches[0].viveres;
    assert.ok(Math.abs(300 - each - food) < 1, `${food} left, ${each} an hour`);
    // And all of it is in its town again.
    await reopen(arrive());
    const back = at(await ask(0), 1);
    assert.deepEqual(back.troops, before.troops);
    assert.equal(back.herd.horses, before.herd.horses);
    assert.equal((await row("auxiliares", 0)).town, 1);
    const { men, town: camp } = await row("respeto", 0);
    assert.deepEqual([men, camp], ['{"0":3}', 1]);
  });

  test("An army on its way to a city its own side takes is told that it changed hands", async (t) => {
    const { ask, reopen } = await open(t, { factions: [3, 3, 2] });
    await reopen("UPDATE town SET troops='[60,40,20,0,0]' WHERE id=2");
    const strike = { hero: false, kind: "ataque", op: "marchar", x: X, y: Y };
    await ask(0, { ...strike, play: true, town: 1, troops: [30, 10, 5] });
    await ask(1, { ...strike, play: false, town: 2, troops: [45, 30, 15] });
    const late = `UPDATE march SET arrive=${Date.now() + DAY} WHERE owner='persona-0'`;
    await reopen(arrive(), late);
    assert.ok(at(await ask(1), 4), "the other one took the city");
    const [going] = (await ask(0)).marches;
    assert.equal(going.kind, "ataque");
    await reopen(arrive());
    const { marches, reports } = await ask(0);
    assert.deepEqual(
      [reports[0].kind, reports[0].reason, reports[0].taken],
      ["protegido", "faccion", "viaje"]
    );
    assert.deepEqual(marches[0].troops, [30, 10, 5, 0, 0]);
  });

  test("A famine is seen in the harvest and takes nobody away", async (t) => {
    const { ask, reopen } = await open(t, { ruler: 1, troops: [8, 0, 0, 0] });
    const before = at(await ask(1), 4);
    assert.equal(before.sky, 1);
    const now = Date.now();
    // Announced, it changes nothing. It began three hours ago with an empty store.
    await reopen(crisis(FAMINE, TOLD, now + HOUR, now + DAY));
    let state = await ask(1);
    assert.equal(at(state, 4).sky, 1);
    assert.equal(at(state, 4).calm, before.calm);
    await reopen(
      `UPDATE crisis SET since=${now - 30 * HOUR}, until=${now + 5 * HOUR}, stage=1`,
      `UPDATE town SET calm=0, at=${now - 29 * HOUR}, res='[0,0,0,0,0]', levels='[8,0,0,0,0,8,8,0,0,8,0,0,0,0,0,0,0]' WHERE id=4`
    );
    state = await ask(1);
    const city = at(state, 4);
    assert.equal(city.sky, rule(162, FAMINE, 3));
    assert.equal(city.calm, now + 5 * HOUR + DAY);
    assert.deepEqual(city.troops, before.troops);
    assert.ok(city.people >= before.people);
    assert.deepEqual(
      state.reports.filter((r) => r.kind === "partida"),
      []
    );
  });

  test("In an epidemic the works slow down and nobody arrives", async (t) => {
    const { ask, reopen } = await open(t, { ruler: 1, troops: [8, 0, 0, 0] });
    const before = at(await ask(1), 4);
    const now = Date.now();
    await reopen(
      crisis(EPIDEMIC, ON, now - 10 * HOUR, now + 5 * HOUR),
      `UPDATE town SET dug='{}', at=${now - 9 * HOUR} WHERE id=4`
    );
    const city = at(await ask(1), 4);
    const factor = rule(162, EPIDEMIC, 4);
    for (const [r, amount] of before.gives.entries()) {
      if (r !== 2 && r !== 3) {
        assert.equal(city.gives[r], Math.floor(amount * factor));
        continue;
      }
      // These two works decline continuously during the nine hours.
      const place = r + 1;
      const level = city.levels[place];
      const drop = 1 - rule(398, level, 1);
      const duration = rule(397, X, Y, place) * rule(398, level) * DAY;
      const wear = (city.at - (now - 9 * HOUR)) / duration;
      const full = amount / (1 - before.minas[place][0] * drop);
      const expected = full * (1 - wear * drop) * factor;
      assert.ok(Math.abs(city.minas[place][0] - wear) < 1e-10);
      assert.ok(
        Math.abs(city.gives[r] - expected) < 1e-8,
        `${city.gives[r]} vs ${expected}`
      );
    }
    assert.equal(city.barred, now + 5 * HOUR);
    assert.equal(city.people, before.people);
    // Those who live somewhere else are not affected.
    assert.equal(at(await ask(1), 2).barred, 0);
  });

  test("Whoever helps ends it sooner and gets thanks, and nothing else", async (t) => {
    const { ask, reopen } = await open(t, { ruler: 1, troops: [8, 0, 0, 0] });
    const now = Date.now();
    const need = rule(164, FAMINE, CITY);
    await reopen(crisis(FAMINE, TOLD, now + 20 * HOUR, now + 50 * HOUR));
    const help = (amount, more = {}) => ({
      amount,
      event: 9,
      op: "socorrer",
      town: 1,
      ...more,
    });
    await ask(0, help(10), "por lo menos 50");
    await ask(0, help(2.5), "por lo menos");
    await ask(0, help(500, { event: 8 }), "Eso ya terminó");
    await ask(0, help(500, { op: "feriar" }), "no hace falta");
    await ask(0, help(500, { town: 4 }), "no es tuyo");
    // Nobody can send more than what is missing.
    let state = await ask(0, help(9000));
    const [cart] = state.marches;
    assert.deepEqual([cart.kind, cart.loot], ["abasto", [need, 0, 0, 0, 0]]);
    assert.equal(at(state, 1).res[0] < 9000 - need + 50, true);
    // It can be called back, with everything.
    state = await ask(0, { march: cart.id, op: "volver" });
    assert.deepEqual(
      state.marches.map((m) => [m.kind, m.loot[0], m.x, m.y]),
      [["comercio", need, ...cells[0]]]
    );
    await reopen("DELETE FROM march");
    await ask(0, help(600));
    await reopen(arrive());
    state = await ask(0);
    assert.deepEqual(
      [state.ciudades[0].got, state.ciudades[0].mine],
      [600, 600]
    );
    const [thanks] = news(state, "gracias");
    assert.deepEqual([thanks.loot[0], thanks.rest], [600, 0]);
    assert.deepEqual(state.marches, []);
    assert.equal((await ask(2)).ciudades[0].mine, 0);
    // The ruler gives from the store of the city, without a cart.
    const store = at(await ask(1), 4).res[0];
    state = await ask(1, help(400, { town: 4 }));
    assert.equal(state.marches.length, 0);
    assert.equal(state.ciudades[0].got, 1000);
    assert.ok(at(state, 4).res[0] <= store - 390);
    // Two loads for the same: what is not needed comes back.
    await ask(0, help(need));
    await ask(1, help(need, { town: 2 }));
    await reopen(arrive());
    state = await ask(0);
    const other = await ask(1);
    const [event] = state.ciudades;
    assert.equal(event.got, need);
    // It is still felt for a few hours.
    assert.equal(event.until, event.since + rule(160, 3) * HOUR);
    const back = [...state.marches, ...other.marches];
    assert.deepEqual(
      back.map((m) => [m.kind, m.loot[0]]),
      [["comercio", need - 1000]]
    );
    await ask(0, help(100), "Ya juntaron");
    // The end is told to whoever rules it, to those who helped and to those nearby.
    await reopen(
      `UPDATE crisis SET stage=1, since=${Date.now() - DAY}, until=${Date.now() - 500}`
    );
    const end = [];
    for (const n of [0, 1, 2]) {
      end.push(news(await ask(n), "termina").map((r) => [r.role, r.cut]));
    }
    assert.deepEqual(end, [[["ayudo", true]], [["manda", true]], []]);
  });

  test("Help that comes too late goes back", async (t) => {
    const { ask, reopen } = await open(t);
    const now = Date.now();
    const help = { amount: 700, event: 9, op: "socorrer", town: 1 };
    await reopen(crisis(MUTINY, ON, now - HOUR, now + 60_000));
    await ask(0, help, "cuando ya terminó");
    assert.equal(at(await ask(0), 1).res[2] >= 9000, true);
    await reopen(`UPDATE crisis SET until=${now + DAY}`);
    let state = await ask(0, help);
    // In a mutiny it is gold, and no more than what they are owed.
    assert.deepEqual(state.marches[0].loot, [0, 0, 600, 0, 0]);
    // Others ended it in the meantime.
    await reopen("UPDATE crisis SET stage=2, until=since", arrive());
    state = await ask(0);
    assert.deepEqual(
      state.marches.map((m) => [m.kind, m.loot[2]]),
      [["comercio", 600]]
    );
    assert.deepEqual(
      news(state, "tarde").map((r) => r.rest),
      [600]
    );
  });

  test("At a fair goods are worth more, and come back in the carts", async (t) => {
    const { ask, reopen } = await open(t, { ruler: 1, troops: [8, 0, 0, 0] });
    const now = Date.now();
    await reopen(crisis(FAIR, TOLD, now + 20 * HOUR, now + 40 * HOUR));
    const trade = { amount: 1000, event: 9, give: 4, op: "feriar", take: 1 };
    await ask(0, { ...trade, town: 1 }, "antes de que abra");
    await ask(0, { ...trade, op: "socorrer", town: 1 }, "no hace falta");
    const city = at(await ask(1), 4);
    await reopen(`UPDATE crisis SET stage=1, since=${now - HOUR}`);
    await ask(0, { ...trade, take: 4, town: 1 }, "Elegí qué cambiar");
    await ask(1, { ...trade, town: 4 }, "La feria es acá");
    await ask(0, { ...trade, amount: 90_000, town: 1 }, "Tus carretas");
    await ask(0, { ...trade, town: 1 });
    await reopen(arrive());
    const state = await ask(0);
    assert.deepEqual(
      state.marches.map((m) => [m.kind, m.loot]),
      [["comercio", [0, 950, 0, 0, 0]]]
    );
    assert.equal(news(state, "cambio").length, 1);
    // In the city itself it is enough to go to its market.
    await reopen(`UPDATE town SET res='[1000,0,0,0,5000]' WHERE id=4`);
    const after = await ask(1, {
      amount: 1000,
      give: 4,
      op: "cambiar",
      take: 3,
      town: 4,
    });
    assert.ok(at(after, 4).res[3] >= 950, String(at(after, 4).res[3]));
    assert.ok(city);
  });

  test("What everybody hears does not tell who rules a city or defends it", async (t) => {
    const { ask, reopen } = await open(t, { ruler: 1, troops: [33, 0, 0, 0] });
    const now = Date.now();
    await reopen(crisis(FAMINE, ON, now - HOUR, now + DAY));
    const { ciudades } = await ask(2);
    assert.deepEqual(Object.keys(ciudades[0]).sort(), [
      "city",
      "got",
      "id",
      "kind",
      "mine",
      "need",
      "since",
      "stage",
      "until",
    ]);
    // It asks for the same as if nobody ruled it.
    assert.equal(ciudades[0].need, rule(164, FAMINE, CITY));
  });

  test("Whoever leaves is forgotten, and what they gave stays given", async (t) => {
    const { ask, reopen, world } = await open(t);
    const now = Date.now();
    await reopen(crisis(FAMINE, ON, now - HOUR, now + DAY));
    await ask(0, { amount: 300, event: 9, op: "socorrer", town: 1 });
    await reopen(arrive());
    assert.equal((await ask(0)).ciudades[0].mine, 300);
    const { status } = await world("olvidar", { id: "persona-0" });
    assert.equal(status, 200);
    // The disk would refuse this if anything of theirs was left.
    await reopen(
      "CREATE TABLE prueba (n INTEGER CHECK (n=0))",
      "INSERT INTO prueba SELECT count(*) FROM socorro WHERE owner='persona-0'"
    );
    assert.equal((await ask(1)).ciudades[0].got, 300);
  });
});
