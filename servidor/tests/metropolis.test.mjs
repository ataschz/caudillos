import assert from "node:assert/strict";
import test, { describe } from "node:test";
import {
  bale,
  CLOTH,
  FIRST_WARE,
  IMPORTS,
  LIQUOR,
  noWares,
  TOBACCO,
  WARES,
} from "../../reglas/generos.js";
import {
  chapterOf,
  GREAT,
  isMetropolis,
  PERKS,
  RIFLES,
  TIMES,
  timeOf,
} from "../../reglas/metropolis.js";
import { past, revised, rules, settled, still } from "./past.mjs";

// The fourteen great cities, on the compiled worker: what they buy and sell,
// how their times change, whom they favour, and that nobody rules them.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const GOLD = 2;
const HIDES = 4;
const [BUENOS_AIRES, SALTA, SANTA_FE, MENDOZA] = [1, 8, 2, 12];
const SANTIAGO = 7;
const CHAPTERS = 35;
/** Years and dashes, which the game does not show. */
const SURPRISE = /\d|—/;
const rule = await rules();
const near = (a, b, by = 1) =>
  assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const seat = (city) => [rule(22, city, 0), rule(22, city, 1)];
/** Free cells around a city, the closest first. */
function around(city, many, from = 4) {
  const [x, y] = seat(city);
  const found = [];
  for (let n = from; found.length < many; n++) {
    for (const [a, b] of [
      [x - n, y],
      [x, y - n],
      [x, y + n],
      [x + n, y],
    ]) {
      if (rule(24, a, b)) {
        found.push([a, b]);
      }
    }
  }
  return found;
}
const row = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 4, 4, 4, 4, 10, 8, 8, 0, 10],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(20_000),
    rest: 0,
    troops: [20, 0, 0, 0],
    x,
    y,
    ...more,
  },
];
const ruled = (city, owner, more = {}) =>
  row(city, owner, seat(city), { city, name: `Ciudad ${city}`, ...more });

async function open(t, rows, { days = 2, factions = [2, 2] } = {}) {
  const { alive, write } = await past(t, {
    factions,
    rows,
    world: "virreinato-2",
  });
  let world = await alive(revised(days));
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(revised(days));
  };
  const ask = async (n, order = { op: "estado" }, refused = undefined) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const jump = (day) => `UPDATE era SET start=${Date.now() - day * DAY}`;
  const first = await ask(0);
  await edit(jump(days), "UPDATE player SET shield=0");
  return { ask, edit, first, jump };
}
const stock = (id, load) => [
  "UPDATE town SET wares=? WHERE id=?",
  [JSON.stringify({ stock: load }), id],
];
const arrive = () =>
  `UPDATE march SET depart=${Date.now() - HOUR}, arrive=${Date.now() - 500}`;
/** What a city thinks of somebody, which does not fade while a test looks. */
const fame = (n, city, value) =>
  `INSERT OR REPLACE INTO fama (owner,city,value,peak,at,room,aid) VALUES ('persona-${n}',${city},${value},${value},${settled()},6,0)`;
const at = ({ towns }, id) => towns.find((o) => o.id === id);

describe("In the rules", () => {
  test("There are words for every time, and for every help", () => {
    assert.equal(TIMES.length, rule(653));
    for (const [title, why] of TIMES) {
      assert.ok(title && why.endsWith("."), title);
      assert.doesNotMatch(title + why, SURPRISE);
    }
    for (const city of GREAT) {
      assert.ok(isMetropolis(rule, city));
      for (let chapter = 0; chapter < CHAPTERS; chapter++) {
        const { perk, row: said } = timeOf(rule, city, chapter);
        assert.ok(TIMES[said], `${city} in ${chapter}`);
        assert.ok(perk in PERKS);
      }
    }
    assert.equal(chapterOf(0), 0);
    assert.equal(chapterOf(1), 0);
    assert.equal(chapterOf(3), 2);
  });

  test("Nobody makes gold by going round and round", () => {
    // From gold to something, and from it to gold again, in any two cities, for
    // any name and in any two times of the season.
    const times = Array.from({ length: CHAPTERS }, (_, c) => c);
    const everywhere = GREAT.flatMap((city) =>
      times.flatMap((c) => [10, 30, 60, 90, 100].map((name) => [city, c, name]))
    );
    for (const [ware, { name: what }] of WARES.entries()) {
      // With gold, or with hides that were bought with it at the best there is.
      const costs = everywhere.map(([city, c, name]) => {
        const hides = rule(647, city, ware, c, HIDES) * rule(652, 2);
        const coin = Math.max(rule(647, city, ware, c, GOLD), hides);
        return (
          rule(646, city, ware, c, name) / coin || Number.POSITIVE_INFINITY
        );
      });
      const pays = everywhere.map(([city, c, name]) =>
        rule(645, city, ware, c, name, 9)
      );
      assert.ok(Math.max(...pays) < Math.min(...costs), what);
    }
    // Plain goods: to gold and back, always with less.
    assert.ok(rule(652, 2) ** 2 < 1);
    for (const [city, c, name] of everywhere) {
      assert.ok(rule(650, city, c, name) <= rule(652, 2));
    }
    // Mules, with the help of a city, against whoever pays the most for them.
    const help = Math.max(rule(644, 4), rule(644, 10));
    const mule = Math.ceil(rule(335, 6, 100) * (1 - help));
    assert.ok(rule(336, 6, 100) < mule, String(mule));
    assert.ok(rule(336, 5, 100) < rule(335, 5, 100));
  });

  test("In the first week there is nothing that one has to buy", () => {
    // Nobody is asked for clothes nor for arms: see generos.test.mjs. And no
    // work, soldier or improvement has a price in wares.
    assert.equal(rule(639, 5), 7);
  });
});

describe("In the world", { concurrency: 2 }, () => {
  test("Carts take what one region makes and come back with gold", async (t) => {
    const { ask, edit, jump } = await open(t, [
      row(1, 0, around(BUENOS_AIRES, 1)[0]),
    ]);
    await edit(stock(1, bale(LIQUOR, 400)), still());
    const sell = {
      city: BUENOS_AIRES,
      count: 100,
      op: "comerciar",
      town: 1,
      ware: LIQUOR,
    };
    await ask(0, { ...sell, ware: TOBACCO }, "faltan");
    await ask(0, { ...sell, count: 301 }, "más");
    let state = await ask(0, sell);
    assert.equal(at(state, 1).wares.stock[LIQUOR], 300);
    const before = at(state, 1).res[GOLD];
    const [march] = state.marches;
    assert.deepEqual(march.generos, bale(LIQUOR, 100));
    assert.equal(march.para.trade.ware, LIQUOR);
    // What is on its way counts for today.
    await ask(0, { ...sell, count: 201 }, "200 más");
    await edit(arrive());
    state = await ask(0);
    const told = state.reports.find((r) => r.stage === "trato");
    const gold = told.loot[GOLD];
    const each = rule(645, BUENOS_AIRES, LIQUOR, 0, rule(202), 0);
    near(gold, Math.floor(100 * each), 1);
    assert.equal(told.gave[FIRST_WARE + LIQUOR], 100);
    await edit(arrive());
    assert.equal(at(await ask(0), 1).res[GOLD], before + gold);

    // And it buys what came by sea, until a blockade shuts the port.
    const buy = { ...sell, count: 10, paga: GOLD, ware: IMPORTS };
    state = await ask(0, buy);
    await edit(arrive());
    state = await ask(0);
    assert.equal(state.reports[0].loot[FIRST_WARE + IMPORTS], 10);
    await edit(arrive());
    assert.equal(at(await ask(0), 1).wares.stock[IMPORTS], 10);
    state = await ask(0, buy);
    const paid = state.marches[0].loot[GOLD];
    assert.ok(paid > 300);
    // Times change while they are on their way: everything goes back.
    await edit(jump(rule(72, 20) + 0.2), arrive());
    state = await ask(0);
    assert.equal(state.reports[0].stage, "cambio");
    assert.equal(state.reports[0].loot[GOLD], paid);
    await ask(0, buy, "no venden");
  });

  test("Nobody attacks them, and whoever ruled one takes it all home", async (t) => {
    const [x, y] = around(SANTA_FE, 1)[0];
    const { ask, edit, first } = await open(
      t,
      [
        row(1, 0, [x, y], { troops: [40, 0, 0, 0] }),
        ruled(SALTA, 0, { troops: [12, 3, 0, 0] }),
        // Somebody with nothing else.
        ruled(MENDOZA, 1, { troops: [9, 0, 0, 0] }),
      ],
      { factions: [2, 3] }
    );
    assert.deepEqual(
      first.towns.map((o) => o.city),
      [0]
    );
    assert.deepEqual(first.towns[0].troops.slice(0, 2), [52, 3]);
    const told = first.reports.find((r) => r.kind === "metropoli");
    assert.equal(told.left, `Ciudad ${SALTA}`);
    assert.equal(told.place, "Pueblo 1");
    // They are known there, and have a house.
    assert.ok(first.comercio.fama[SALTA][0] >= 80);
    assert.ok(first.comercio.casas.some((c) => c.city === SALTA));
    const other = await ask(1);
    assert.equal(other.towns.length, 1);
    assert.equal(other.towns[0].city, 0);
    assert.equal(other.towns[0].troops[0], 9);
    assert.ok(
      Math.hypot(
        other.towns[0].x - seat(MENDOZA)[0],
        other.towns[0].y - seat(MENDOZA)[1]
      ) < 25
    );
    // It happens only once, and the city is still there.
    await edit("UPDATE town SET name=name");
    const again = await ask(0);
    assert.equal(again.reports.filter((r) => r.kind === "metropoli").length, 1);
    for (const city of [SALTA, BUENOS_AIRES]) {
      const [a, b] = seat(city);
      await ask(
        0,
        {
          hero: false,
          kind: "ataque",
          op: "marchar",
          town: 1,
          troops: [5, 0, 0],
          x: a,
          y: b,
        },
        "metrópoli"
      );
    }
  });

  test("An army that was on its way to one of them goes home whole", async (t) => {
    const { ask, edit } = await open(t, [
      row(1, 0, around(SANTA_FE, 1)[0], { troops: [40, 0, 0, 0] }),
    ]);
    const [x, y] = seat(BUENOS_AIRES);
    const march = {
      arrive: Date.now() - 500,
      depart: Date.now() - HOUR,
      foeplay: 0,
      fx: at(await ask(0), 1).x,
      fy: at(await ask(0), 1).y,
      hero: 0,
      kind: "ataque",
      loot: "[0,0,0,0,0]",
      name: "",
      origin: 1,
      owner: "persona-0",
      play: 0,
      troops: "[30,0,0,0]",
      x,
      y,
    };
    await edit([
      `INSERT INTO march (${Object.keys(march)}) VALUES (${Object.keys(march).map(() => "?")})`,
      Object.values(march),
    ]);
    const { marches, reports } = await ask(0);
    assert.equal(reports[0].kind, "protegido");
    assert.equal(reports[0].reason, "metropoli");
    assert.equal(marches[0].kind, "vuelta");
    assert.equal(marches[0].troops[0], 30);
  });

  test("It favours the faction with the best names, and its points go to them", async (t) => {
    const { ask, edit } = await open(
      t,
      [
        row(1, 0, around(BUENOS_AIRES, 2)[0]),
        row(2, 1, around(BUENOS_AIRES, 2)[1]),
      ],
      { factions: [2, 3] }
    );
    await edit(
      fame(0, BUENOS_AIRES, 50),
      fame(1, BUENOS_AIRES, 51),
      stock(1, bale(LIQUOR, 320))
    );
    // Names are added up when one of them changes.
    await ask(0, {
      city: BUENOS_AIRES,
      count: 300,
      op: "comerciar",
      town: 1,
      ware: LIQUOR,
    });
    await edit(arrive());
    const { comercio, metropolis } = await ask(0);
    const liked = metropolis.favor[BUENOS_AIRES];
    assert.ok(comercio.fama[BUENOS_AIRES][0] > 51);
    assert.equal(liked.faction, 2);
    near(liked.sums[2], comercio.fama[BUENOS_AIRES][0], 1);
    near(liked.sums[3], 51, 1);
    await edit(`UPDATE era SET start=start-${5 * DAY}`);
    const { marcador } = await ask(0, { marcador: true, op: "estado" });
    const mine = marcador.facciones.find((f) => f.faction === 2);
    assert.equal(mine.daily, rule(75, BUENOS_AIRES, 0, 1));
    assert.ok(!JSON.stringify(metropolis).includes("persona"));
  });

  test("The closest one helps, and only what it says", async (t) => {
    const { ask, edit } = await open(t, [
      row(1, 0, around(BUENOS_AIRES, 1)[0]),
      row(2, 1, around(SANTA_FE, 1)[0]),
    ]);
    await edit(fame(0, BUENOS_AIRES, 100), still());
    const order = { amount: 1000, give: 1, op: "cambiar", take: GOLD };
    const before = await ask(0);
    const { help } = at(before, 1).region;
    assert.equal(help.city, BUENOS_AIRES);
    near(help.part, rule(644, 1), 0.001);
    const got =
      at(await ask(0, { ...order, town: 1 }), 1).res[GOLD] -
      at(before, 1).res[GOLD];
    near(got, 1000 * rule(20, 10) * (1 + help.part), 1);
    // And nobody gets wares for nothing.
    assert.deepEqual(at(before, 1).wares.stock, noWares());
    assert.equal(at(before, 1).wares.stock[CLOTH], 0);
  });

  test("The factory of Tucumán makes every firearm cheaper, and nothing else", async (t) => {
    const TUCUMAN = 7;
    const { ask, edit, jump } = await open(t, [
      row(1, 0, around(TUCUMAN, 1)[0], { troops: [60, 0, 0, 0] }),
    ]);
    const chapter = 7;
    await edit(
      jump(rule(72, chapter) + 0.1),
      fame(0, TUCUMAN, 100),
      "UPDATE town SET levels=json_set(levels,'$[19]',3)",
      still()
    );
    const state = await ask(0);
    // In the first week nobody asks for anything else.
    const { help } = at(state, 1).region;
    assert.deepEqual([help.city, help.kind], [TUCUMAN, RIFLES]);
    near(help.part, rule(644, RIFLES), 0.001);
    const spent = async (order) => {
      const before = at(await ask(0), 1).res;
      const after = at(await ask(0, { town: 1, ...order }), 1).res;
      return before.map((v, r) => v - after[r]);
    };
    // Plus zero, because there are things that they do not ask for.
    const costs = (kind, less) =>
      [0, 1, 2, 3, 4].map(
        (r) => Math.ceil(rule(8, kind, r, 2) * (1 - less) - 1e-6) + 0
      );
    const train = (what) => spent({ count: 1, op: "entrenar", what });
    assert.deepEqual(await train(3), costs(3, help.part));
    assert.deepEqual(await train(2), costs(2, 0));
    assert.deepEqual(
      await spent({ count: 1, op: "piezas" }),
      costs(3.5, help.part)
    );
  });

  test("One hurries the council and the smith, and another its wounded", async (t) => {
    const [hurried, healed] = [5, 16];
    const [x, y] = around(healed, 1)[0];
    const { ask, edit } = await open(t, [
      row(1, 0, around(hurried, 1)[0]),
      row(2, 1, [x, y], { troops: [40, 0, 0, 0] }),
    ]);
    const now = Date.now();
    await edit(
      fame(0, hurried, 100),
      fame(1, healed, 100),
      `UPDATE asunto SET at=${now}`,
      "UPDATE town SET levels=json_set(levels,'$[17]',4,'$[18]',5)",
      [
        "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,'~p1.0','ataque',0,?,?,?,?,'[6,0,14,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
        [x, y, x, y + 6, now - 9000, now],
      ]
    );
    const state = await ask(0, { count: 1, op: "lanzas", town: 1 });
    const { help } = at(state, 1).region;
    assert.equal(help.city, hurried);
    // Part of what it can, in the time that it goes through.
    const { share } = timeOf(rule, hurried, 0);
    near(help.part, rule(644, 2) * share, 0.001);
    near(state.cabildo.next, now + rule(289, 0) * HOUR * (1 - help.part), 5);
    const [job] = at(state, 1).jobs;
    near(job.each, rule(252, 4) * 1000 * (1 - help.part), 5);

    const other = await ask(1);
    const sooner = at(other, 2).region.help;
    assert.equal(sooner.city, healed);
    near(sooner.part, rule(644, 7) * timeOf(rule, healed, 0).share, 0.001);
    const { at: when, hurt } = other.reports.find((r) => r.kind === "batalla");
    assert.ok(hurt.n > 0);
    near(hurt.until - when, rule(267, 5) * 1000 * (1 - sooner.part), 5000);
  });

  test("More people come to live by a Guaraní town, and by no other mission", async (t) => {
    const missions = Array.from({ length: rule(140) }, (_, n) =>
      [0, 1].map((k) => rule(141, n + 1, k))
    );
    const calls = rule(654, 1);
    const alone = around(SANTIAGO, 40).find(([x, y]) =>
      missions.every(([a, b]) => Math.hypot(a - x, b - y) > calls + 4)
    );
    // San Carlos is open too, but its neighbours are not Guaraní.
    const [[x, y], itati] = [missions[0], missions[5]];
    assert.deepEqual(
      missions.flatMap((_, n) => (rule(141, n + 1, 3) ? [n + 1] : [])),
      [6, 7]
    );
    const [u, v] = [-6, 6, -7, 7]
      .flatMap((n) => [
        [itati[0], itati[1] + n],
        [itati[0] + n, itati[1]],
      ])
      .find((spot) => rule(24, ...spot));
    const { ask, edit } = await open(t, [
      row(1, 0, [u, v]),
      row(2, 1, alone),
      row(3, 1, [x, y - 6]),
    ]);
    await edit(
      `UPDATE town SET at=${Date.now() - HOUR}, people=100, folk='[]', troops='[0,0,0,0]'`
    );
    const [close, far] = await Promise.all([ask(0), ask(1)]);
    const [by, other] = [at(close, 1), at(far, 2)];
    near(by.draw[4], rule(654), 1e-9);
    assert.deepEqual([other.draw[4], at(far, 3).draw[4]], [0, 0]);
    // The Church has its own, which is the same everywhere.
    assert.equal(by.draw[0], other.draw[0]);
    assert.ok(by.people > other.people, `${by.people}, ${other.people}`);
  });
});
