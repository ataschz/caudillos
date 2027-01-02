import assert from "node:assert/strict";
import test, { describe } from "node:test";
import {
  bale,
  CLOTH,
  CRAFT_PLACE,
  FIRST_WARE,
  IMPORTS,
  JERKY,
  LIQUOR,
  YERBA,
} from "../../reglas/generos.js";
import { PLACES } from "../../reglas/lugares.js";
import { GREAT, timeOf } from "../../reglas/metropolis.js";
import { STALLS } from "../../reglas/negocios.js";
import {
  around,
  arrive,
  at,
  dayOf,
  fame,
  near,
  open,
  row,
  rule,
  ruled,
  seat,
  stock,
  sum,
} from "./region.mjs";

// The day when the great cities stop being ruled, with everything that may be
// going on around them, and what they do once they are free.

const HOUR = 3_600_000;
const GOLD = 2;
const MULE = 6;
const [FAMINE, FAIR] = [1, 4];
const [BUENOS_AIRES, SANTA_FE, PARANA] = [1, 2, 3];
const [CORDOBA, TUCUMAN, SALTA, MENDOZA, POTOSI] = [5, 7, 8, 12, 19];
const crisis = (id, city, kind, since, until) =>
  `INSERT INTO crisis (id,city,kind,since,until,need,got,stage) VALUES (${id},${city},${kind},${Math.round(since)},${Math.round(until)},${rule(164, kind, city)},0,1)`;
/** What is said where there is no fair. */
const NO_ANIMALS = /cerrada|no hay feria/;
const marchOf = (state, id) => state.marches.find((m) => m.id === id);
const spotOf = ({ x, y }) => [x, y];

describe("The day of the change", { concurrency: 2 }, () => {
  test("The carts of others get to the city, and not to whoever ruled it", async (t) => {
    const [home] = around(CORDOBA, 1);
    const now = Date.now();
    const { ask, edit, turn } = await open(t, [
      row(1, 0, home, { troops: [5, 0, 0, 0] }),
      row(2, 1, around(SANTA_FE, 1)[0]),
      ruled(CORDOBA, 1),
      ruled(TUCUMAN, 1),
    ]);
    await edit(
      crisis(8, CORDOBA, FAIR, now - HOUR, now + 90 * HOUR),
      crisis(9, TUCUMAN, FAMINE, now - HOUR, now + 90 * HOUR)
    );
    const wanted = [0, 1, 2, 3, 4].find((r) => rule(201, CORDOBA, r));
    const sold = [0, 1, 2, 3, 4].find((r) => r !== 0);
    await ask(0, {
      amount: 200,
      city: CORDOBA,
      give: wanted,
      op: "comerciar",
      town: 1,
    });
    await ask(0, {
      amount: 200,
      event: 8,
      give: sold,
      op: "feriar",
      take: 0,
      town: 1,
    });
    let state = await ask(0, {
      amount: 300,
      event: 9,
      op: "socorrer",
      town: 1,
    });
    const sent = state.marches.map(({ id }) => id);
    assert.equal(sent.length, 3);
    const before = sent.map((id) => spotOf(marchOf(state, id)));
    await turn(0.01);
    state = await ask(0);
    assert.deepEqual(
      sent.map((id) => spotOf(marchOf(state, id))),
      before
    );
    await edit(arrive());
    state = await ask(0);
    // Each of them did what it went for.
    assert.ok(state.reports.some((r) => r.stage === "trato"));
    assert.ok(
      state.reports.some((r) => r.kind === "ciudad" && r.stage === "cambio")
    );
    assert.ok(state.comercio.fama[TUCUMAN][0] > rule(202));
    const other = await ask(1);
    assert.deepEqual(
      other.towns.map(({ id }) => id),
      [2]
    );
    // Nobody left anything in the town of whoever ruled them.
    assert.ok(!other.reports.some((r) => r.kind === "llegada"));
  });

  test("Nobody remembers who ruled it", async (t) => {
    const { ask, edit, turn } = await open(t, [
      row(1, 0, around(CORDOBA, 1)[0]),
      row(2, 1, around(SANTA_FE, 1)[0]),
      ruled(CORDOBA, 1),
    ]);
    const see = async () => {
      const { map } = await ask(0, { mapa: true, op: "estado" });
      return map.towns.find((o) => o[3] === CORDOBA);
    };
    assert.ok((await see()).includes("Persona1"));
    // They move away, and remember what they saw.
    const [x, y] = around(MENDOZA, 1)[0];
    await edit(`UPDATE town SET x=${x}, y=${y} WHERE id=1`);
    assert.ok((await see()).includes("Persona1"));
    await turn(0.01);
    const seen = await see();
    assert.ok(!seen.includes("Persona1"), JSON.stringify(seen));
    assert.equal(seen[4], -1);
    const { map } = await ask(0, { mapa: true, op: "estado" });
    assert.ok(!JSON.stringify(map).includes("Persona1"));
  });

  test("Whoever ruled three gets a house in each, and may still open theirs", async (t) => {
    const mine = [CORDOBA, TUCUMAN, SALTA];
    const { ask, edit, turn } = await open(t, [
      row(1, 0, around(PARANA, 1)[0]),
      ...mine.map((city) => ruled(city, 0, { troops: [4, 0, 0, 0] })),
    ]);
    await turn(0.01, fame(0, PARANA, 80));
    let state = await ask(0);
    assert.deepEqual(
      state.towns.map(({ id }) => id),
      [1]
    );
    assert.equal(at(state, 1).troops[0], 20 + 3 * 4);
    const gifts = state.comercio.casas.filter((h) => h.gift);
    assert.deepEqual(
      gifts.map((h) => h.city).sort((a, b) => a - b),
      mine
    );
    assert.equal(state.reports.filter((r) => r.kind === "metropoli").length, 3);
    // The first one that they pay for costs what the first one costs.
    await edit("UPDATE town SET at=at, res='[9000,9000,9000,9000,9000]'");
    state = await ask(0, { city: PARANA, op: "abrircasa", town: 1 });
    for (const [r, left] of at(state, 1).res.entries()) {
      near(left, 9000 - rule(213, 1, r), 5);
    }
    assert.equal(state.comercio.casas.length, 4);
    // Shutting one of those gives nothing back, and opening it again is paid.
    state = await ask(0, { city: SALTA, op: "cerrarcasa" });
    assert.equal(state.comercio.casas.length, 3);
  });

  test("A battle that was waiting ends there, and everybody goes home", async (t) => {
    const [x, y] = seat(CORDOBA);
    const { ask, edit, turn } = await open(t, [
      row(1, 0, around(CORDOBA, 1)[0], { troops: [60, 0, 0, 0] }),
      row(2, 1, around(SANTA_FE, 1)[0], { troops: [1, 0, 0, 0] }),
      ruled(CORDOBA, 1, { troops: [30, 0, 0, 0] }),
    ]);
    await ask(0, {
      hero: false,
      kind: "ataque",
      op: "marchar",
      play: true,
      town: 1,
      troops: [50, 0, 0],
      x,
      y,
    });
    await edit(arrive());
    assert.equal((await ask(0)).battles.length, 1);
    await turn(0.01);
    const state = await ask(0);
    assert.deepEqual(state.battles, []);
    const told = state.reports.find((r) => r.kind === "protegido");
    assert.equal(told.reason, "metropoli");
    assert.ok(!state.reports.some((r) => r.kind === "batalla"));
    assert.equal(state.marches[0].kind, "vuelta");
    assert.equal(state.marches[0].troops[0], 50);
    await edit(arrive());
    assert.equal(at(await ask(0), 1).troops[0], 60);
    const other = await ask(1);
    assert.equal(other.towns.length, 1);
    assert.equal(at(other, 2).troops[0], 31);
  });

  test("Nobody wins or loses a soldier", async (t) => {
    const soon = Date.now() + 90 * HOUR;
    const [home, base] = [around(CORDOBA, 1, 8)[0], around(SANTA_FE, 1, 8)[0]];
    const { ask, edit, turn } = await open(
      t,
      [
        row(1, 0, home, { troops: [60, 10, 5, 0] }),
        row(2, 1, base, { troops: [7, 3, 0, 0] }),
        ruled(CORDOBA, 1, { troops: [31, 22, 13, 0, 2] }),
        ruled(TUCUMAN, 1, { troops: [17, 0, 9, 0] }),
        // Those of a city may belong to somebody with nothing else.
        ruled(SALTA, 2, { troops: [41, 0, 0, 0] }),
      ],
      { factions: [2, 2, 3] }
    );
    const lent = (id, town, owner, origin, troops) =>
      `INSERT INTO auxilio (id,town,owner,origin,troops,since,until,due,food,fed) VALUES (${id},${town},'persona-${owner}',${origin},'[${troops}]',${Date.now()},0,${soon},5000,${Date.now()})`;
    await edit(
      // Friends in the city, soldiers of the city with a friend, some of them on
      // the road and others that are still learning.
      lent(1, CORDOBA, 0, 1, [11, 0, 0]),
      lent(2, 1, 1, CORDOBA, [6, 4, 0]),
      `INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive) VALUES ('persona-1','vuelta',${TUCUMAN},${seat(TUCUMAN)},${base},'[8,0,0]',0,'[0,0,0,0,0]','',0,${Date.now()},${soon})`,
      `INSERT INTO job (town,kind,what,qty,start,each,done) VALUES (${CORDOBA},'tropa',0,5,${soon},${HOUR},${soon + HOUR})`
    );
    /** Everybody in arms in the whole world, by whose they are. */
    const count = async () => {
      const [towns, others, learning] = await edit(
        "SELECT owner, city, troops FROM town",
        "SELECT owner, troops FROM march UNION ALL SELECT owner, troops FROM auxilio UNION ALL SELECT owner, troops FROM post UNION ALL SELECT owner, troops FROM battle",
        "SELECT owner, qty FROM job JOIN town ON town.id=job.town WHERE kind='tropa'"
      );
      const all = {};
      const more = (who, n) => {
        all[who] = (all[who] ?? 0) + n;
      };
      for (const { city, owner, troops } of [...towns, ...others]) {
        more(owner ?? city, sum(JSON.parse(troops)));
      }
      for (const { owner, qty } of learning) {
        more(owner, qty);
      }
      return all;
    };
    await ask(0);
    const before = await count();
    assert.equal(before["persona-1"], 10 + 68 + 26 + 10 + 8 + 5);
    await turn(0.01);
    const rulers = [CORDOBA, TUCUMAN, SALTA];
    for (const n of [0, 1, 2]) {
      assert.ok((await ask(n)).towns.every(({ city }) => !city));
    }
    const after = await count();
    // Each city stays with the neighbours that guard it whenever nobody rules
    // it. They are of nobody, and nobody takes them along.
    for (const city of rulers) {
      const guard = sum([2, 3, 4].map((k) => rule(25, city, k)));
      assert.equal(after[city], guard);
      delete after[city];
    }
    assert.deepEqual(after, before);
  });

  test("Put off and begun again, it happens again", async (t) => {
    const { ask, edit, turn } = await open(
      t,
      [
        row(1, 0, around(SANTA_FE, 1)[0]),
        row(2, 1, around(MENDOZA, 1)[0]),
        ruled(CORDOBA, 0),
      ],
      { days: 1, factions: [2, 3] }
    );
    await edit(fame(1, CORDOBA, 90));
    assert.equal((await ask(0)).towns.length, 1);
    // There is no date any more, and somebody takes it.
    await turn(
      undefined,
      `UPDATE town SET owner='persona-1' WHERE city=${CORDOBA}`
    );
    let state = await ask(1);
    assert.equal(state.towns.length, 2);
    assert.equal(state.metropolis, undefined);
    await turn(0.01);
    state = await ask(1);
    assert.equal(state.towns.length, 1);
    assert.equal(state.reports.filter((r) => r.kind === "metropoli").length, 1);
    // And the names count from the start.
    assert.equal(state.metropolis.favor[CORDOBA].faction, 3);
  });
});

/** A town with the Saladero in a place for shops, as it was until that day. */
const salted = (id, { open = true, shop = 4, ...levels }) => [
  `UPDATE town SET at=${Date.now()}, shops=?, levels=? WHERE id=?`,
  [
    JSON.stringify([0, open ? shop : -shop, 0, 0]),
    JSON.stringify(PLACES.map((_, n) => levels[n] ?? LEVELS[n] ?? 0)),
    id,
  ],
];
const LEVELS = [8, 9, 4, 4, 4, 10, 8, 8, 0, 10];
const [FREE, STALL] = STALLS;

describe("The Saladero of the plains", { concurrency: 2 }, () => {
  test("Without a date it is a shop, as always", async (t) => {
    const [home] = around(SANTA_FE, 1);
    const { ask, edit } = await open(t, [row(1, 0, home)]);
    await edit(salted(1, { [STALL]: 5 }));
    const town = at(await ask(0), 1);
    assert.deepEqual(town.shops, [0, 4, 0, 0]);
    assert.deepEqual([town.levels[STALL], town.levels[CRAFT_PLACE]], [5, 0]);
    await ask(
      0,
      { op: "construir", town: 1, what: CRAFT_PLACE },
      "se actualizó"
    );
    await ask(0, { op: "oficio", que: "tasajo", town: 1 }, "se actualizó");
    const other = { op: "construir", town: 1, trade: 4, what: FREE };
    await ask(0, other, "ya está en el pueblo");
    await ask(0, { op: "negocio", que: "dejar", town: 1, what: STALL });
    await ask(0, other);
  });

  test("It goes to a place of its own as it was, and leaves the other", async (t) => {
    const homes = around(SANTA_FE, 4);
    const north = around(CORDOBA, 1)[0];
    const { ask, edit, turn } = await open(t, [
      row(1, 0, homes[0]),
      row(2, 0, homes[1]),
      row(3, 0, homes[2]),
      row(4, 0, homes[3]),
      row(5, 0, north),
    ]);
    await edit(
      salted(1, { [STALL]: 5 }),
      salted(2, { [STALL]: 3, open: false }),
      salted(3, { shop: 0 }),
      salted(4, { [STALL]: 2 }),
      salted(5, { [STALL]: 5 })
    );
    // One is being opened, and another waits for its next level.
    await ask(0, { op: "construir", town: 3, trade: 4, what: STALL });
    for (const what of [1, 2]) {
      await ask(0, { op: "construir", town: 4, what });
    }
    await ask(0, { espera: true, op: "construir", town: 4, what: STALL });
    const before = await ask(0);
    assert.equal(at(before, 4).espera.what, STALL);
    // Loyalty begins that day too. With this much they work as they always did.
    const PLAIN = 60;
    assert.equal(rule(501, PLAIN), 1);
    await turn(0.01, `UPDATE town SET mood='{"value":${PLAIN}}'`);
    const after = await ask(0);
    const places = (state, id) => {
      const { levels, shops } = at(state, id);
      return [shops[1], levels[STALL], levels[CRAFT_PLACE]];
    };
    assert.deepEqual(places(after, 1), [0, 0, 5]);
    assert.deepEqual(places(after, 2), [0, 0, 3]);
    assert.equal(at(after, 2).wares.shut, 1);
    assert.deepEqual(places(after, 3), [0, 0, 0]);
    assert.deepEqual(places(after, 4), [0, 0, 2]);
    // Where they weave, it is one more shop.
    assert.deepEqual(places(after, 5), [4, 5, 0]);
    for (const id of [1, 2, 5]) {
      const [was, is] = [at(before, id), at(after, id)];
      near(is.loyalty.value, PLAIN, 0.1);
      for (const r of [0, GOLD]) {
        near(is.rates[r], was.rates[r], 0.5);
      }
    }
    assert.ok(at(after, 1).rates[GOLD] > at(after, 2).rates[GOLD] + 50);
    assert.equal(at(after, 3).jobs[0].what, CRAFT_PLACE);
    assert.equal(at(after, 4).espera.what, CRAFT_PLACE);
    await edit(`UPDATE job SET start=1, done=${Date.now() - 1000}`);
    const built = await ask(0);
    assert.equal(at(built, 3).levels[CRAFT_PLACE], 1);
    assert.equal(at(built, 4).jobs[0].what, CRAFT_PLACE);

    // The place that it left takes another shop, and never a second Saladero.
    const shop = (trade) => ({ op: "construir", town: 1, trade, what: STALL });
    await ask(0, shop(4), "su propio lugar");
    await ask(0, shop(5));
    await ask(0, { op: "construir", town: 1, what: CRAFT_PLACE });
    // It closes, opens and dries the meat where it is now.
    await ask(0, { op: "oficio", que: "abrir", town: 2 });
    const open2 = at(await ask(0, { op: "oficio", que: "tasajo", town: 2 }), 2);
    assert.ok(open2.region.flow[JERKY] > 5, String(open2.region.flow[JERKY]));

    // Put off it goes on as it is, and it does not move twice.
    await turn();
    const kept = await ask(0);
    assert.deepEqual(places(kept, 2), [0, 0, 3]);
    near(at(kept, 2).rates[0], open2.rates[0], 1);
    await ask(
      0,
      { op: "construir", town: 2, trade: 4, what: STALL },
      "su propio lugar"
    );
    await turn(0.01);
    assert.deepEqual(places(await ask(0), 2), [0, 0, 3]);
  });
});

describe("Without a date", { concurrency: 2 }, () => {
  test("Nobody is told who wears cloth, nor written down when they arrive", async (t) => {
    const [home] = around(SANTA_FE, 1);
    const { ask, edit, turn } = await open(t, [row(1, 0, home)], {
      factions: [3, 3, 3],
    });
    const province = rule(13, ...home) % 32;
    const begin = { name: "El Ombú", op: "fundacion", province };
    const arrivals = async () => {
      const [found] = await edit("SELECT owner FROM llegada");
      return found.map(({ owner }) => owner);
    };
    await ask(0);
    await ask(1, begin);
    const before = await ask(0);
    assert.ok(!("clad" in at(before, 1)));
    assert.equal(at(before, 1).region, undefined);
    assert.deepEqual(await arrivals(), []);

    // With one, those who came before have a week from that day, and whoever
    // comes later, from when they do.
    await turn(2);
    await ask(2, begin);
    assert.deepEqual(await arrivals(), ["persona-2"]);
    const DAY = 24 * HOUR;
    for (const [n, left] of [5, 5, 7].entries()) {
      const [town] = (await ask(n)).towns;
      assert.equal(town.clad, 0);
      near(town.region.free, Date.now() + left * DAY, 120_000);
    }
  });
});

describe("Whom they favour", { concurrency: 2 }, () => {
  test("Only well known people who are not new nor suspended", async (t) => {
    const { answer, ask, edit, turn, world } = await open(t, [
      row(1, 0, around(CORDOBA, 1)[0]),
      row(2, 1, around(MENDOZA, 1)[0]),
    ]);
    const until = Date.now() + 5 * HOUR;
    await turn(
      0.01,
      fame(0, CORDOBA, 80),
      fame(1, CORDOBA, 60),
      fame(1, MENDOZA, rule(657) - 1),
      fame(1, TUCUMAN, 90),
      `UPDATE player SET shield=${until} WHERE id='persona-1'`
    );
    const favour = async (city) => (await ask(0)).metropolis.favor[city];
    assert.equal((await favour(CORDOBA)).faction, 2);
    assert.equal((await favour(MENDOZA)).faction, -1);
    // Whoever has just begun does not count until the shelter is over.
    assert.equal((await favour(TUCUMAN)).faction, -1);
    await edit(
      `UPDATE player SET shield=${Date.now() - 1000} WHERE id='persona-1'`,
      `UPDATE favor SET next=${Date.now() - 500} WHERE next>0`
    );
    assert.equal((await favour(TUCUMAN)).faction, 3);
    near((await favour(CORDOBA)).sums[3], 60);

    // Somebody is suspended, and then forgiven.
    const aside = (apartados) => world("apartados", { apartados });
    await aside([{ id: "persona-0", until }]);
    assert.equal((await favour(CORDOBA)).faction, 3);
    await aside([]);
    assert.equal((await favour(CORDOBA)).faction, 2);

    // Whoever changes sides takes their name along.
    const { data, status } = await answer(0, { op: "estado" }, 4);
    assert.equal(status, 200);
    assert.equal(data.metropolis.favor[CORDOBA].faction, 4);
    assert.equal(data.metropolis.favor[CORDOBA].sums[2], 0);
  });
});

/** Orders to trade in a city, for so much that nothing ever leaves: if it is
 * open, something else stops them. */
function errands(city, { buys }) {
  const give = [0, 1, 2, 3, 4].find((r) => rule(201, city, r));
  const some = [{ amount: 1e6, give }];
  return buys.length ? [...some, { count: 1e5, ware: buys[0] }] : some;
}
/** The animal that changes hands in a city, if any does. */
const beastOf = (city) => rule(333, city) || (rule(334, city) ? MULE : 0);

describe("What is shut is shut", { concurrency: 2 }, () => {
  test("The orders are refused when the card says so, and only then", async (t) => {
    const { answer, ask, edit, jump } = await open(
      t,
      [row(1, 0, around(CORDOBA, 1)[0], { troops: [1, 0, 0, 0] })],
      { days: 1 }
    );
    await edit(...GREAT.map((city) => fame(0, city, 90)));
    const refusal = async (order) => {
      const { data, status } = await answer(0, { town: 1, ...order });
      assert.equal(status, 409, JSON.stringify(order));
      return data.error;
    };
    const visit = async (city, chapter) => {
      const time = timeOf(rule, city, chapter);
      for (const order of errands(city, time)) {
        const error = await refusal({ ...order, city, op: "comerciar" });
        assert.equal(error.includes("cerrada"), time.shut, error);
      }
      const animal = beastOf(city);
      if (animal) {
        const drove = { animal, city, count: 1000, op: "comerciar" };
        const error = await refusal(drove);
        assert.equal(NO_ANIMALS.test(error), !time.droves, error);
      }
      if (time.shut) {
        assert.ok(
          (await refusal({ city, op: "abrircasa" })).includes("cerrada")
        );
      }
      return Number(time.shut);
    };
    let shut = 0;
    // At the beginning, when the army of the north comes and goes, and with
    // Montevideo in the hands of the enemy.
    for (const chapter of [2, 4, 20]) {
      await edit(jump(dayOf(chapter) + 0.1));
      assert.equal((await ask(0)).metropolis.chapter, chapter);
      for (const city of GREAT) {
        shut += await visit(city, chapter);
      }
    }
    assert.ok(shut >= 4, String(shut));
  });

  test("Carts that find it shut bring everything back, and those of a house wait", async (t) => {
    const { ask, edit, jump } = await open(
      t,
      [row(1, 0, around(CORDOBA, 1)[0])],
      { day: dayOf(3) + 0.5, days: 1 }
    );
    assert.equal(timeOf(rule, POTOSI, 3).shut, false);
    const now = Date.now();
    await edit(
      stock(1, bale(LIQUOR, 100)),
      fame(0, POTOSI, 80),
      `INSERT INTO casa (id,owner,city,tier,done,told,stock,at,town,every,next,pass,why,seen,took,paid,shut,ruler) VALUES (7,'persona-0',${POTOSI},1,${now - 9 * HOUR},1,400,${now},1,4,${now + 9 * HOUR},'paga','',0,0,0,0,'')`
    );
    const state = await ask(0, {
      city: POTOSI,
      count: 50,
      op: "comerciar",
      town: 1,
      ware: LIQUOR,
    });
    near(at(state, 1).wares.stock[LIQUOR], 50);
    await edit(
      jump(dayOf(4) + 0.1),
      arrive(),
      `UPDATE casa SET next=${Date.now() - 500}`
    );
    const later = await ask(0);
    assert.equal(later.reports[0].stage, "cambio");
    assert.equal(later.comercio.casas[0].why, "cerrada");
    assert.equal(later.marches.length, 1);
    await edit(arrive());
    near(at(await ask(0), 1).wares.stock[LIQUOR], 100, 1.5);
  });
});

describe("Yerba for the war", { concurrency: 2 }, () => {
  const CORRIENTES = 4;
  const order = (paga) => ({
    city: CORRIENTES,
    count: 10,
    op: "comerciar",
    paga,
    town: 1,
    ware: YERBA,
  });
  const herd = [
    "UPDATE town SET herd=?",
    [
      JSON.stringify({
        horses: 40,
        mares: 0,
        mules: 20,
        owed: [0, 0, 0, 0],
        plan: [2, 1, 1],
      }),
    ],
  ];
  const mine = (state) => at(state, 1).herd;

  test("Corrientes takes horses and mules for it, and only then", async (t) => {
    const { ask, edit, jump } = await open(
      t,
      [row(1, 0, around(CORRIENTES, 1)[0])],
      { day: 60, days: 20 }
    );
    await edit(herd);
    const HORSE = 5;
    await ask(0, order(HORSE), "no acepta eso");
    await edit(jump(dayOf(24) + 0.1), herd);
    const price = rule(646, CORRIENTES, YERBA, 24, rule(202));
    for (const [kind, name] of [
      [HORSE, "horses"],
      [MULE, "mules"],
    ]) {
      const before = await ask(0);
      const cost = Math.ceil((10 * price) / rule(331, kind) - 1e-6);
      const left = (state) =>
        state.metropolis.lonja.find((l) => l.ware === YERBA)?.left ??
        rule(648, CORRIENTES, YERBA, 24, 0);
      const sent = await ask(0, order(kind));
      assert.equal(mine(before)[name] - mine(sent)[name], cost);
      assert.deepEqual(
        at(sent, 1).res.map(Math.floor),
        at(before, 1).res.map(Math.floor)
      );
      assert.equal(left(before) - left(sent), 10);
      await edit(arrive());
      const { marches, reports } = await ask(0);
      // One animal pays for several, and nothing is left to bring back.
      assert.equal(reports[0].stage, "trato");
      assert.equal(reports[0].gave[kind], cost);
      assert.equal(reports[0].loot[FIRST_WARE + YERBA], 10);
      assert.equal(marches.length, 1);
      await edit(arrive());
      const home = await ask(0);
      assert.equal(mine(home)[name], mine(sent)[name]);
      near(
        at(home, 1).wares.stock[YERBA] - at(before, 1).wares.stock[YERBA],
        10,
        1
      );
    }
  });

  test("If times change on the way, the animals come back", async (t) => {
    const { ask, edit } = await open(t, [row(1, 0, around(CORRIENTES, 1)[0])], {
      day: dayOf(24) + 0.1,
      days: 20,
    });
    await edit(herd);
    const sent = await ask(0, order(MULE));
    assert.ok(mine(sent).mules < 20);
    // It is as if they had got to a place where there is none.
    await edit(
      `UPDATE march SET trip=json_set(trip,'$.trade.city',${CORDOBA})`,
      arrive()
    );
    const { reports } = await ask(0);
    assert.equal(reports[0].stage, "cambio");
    assert.equal(reports[0].loot[MULE], 20 - mine(sent).mules);
    await edit(arrive());
    const home = await ask(0);
    assert.deepEqual([mine(home).mules, mine(home).horses], [20, 40]);
  });
});

describe("Going round and round", { concurrency: 2 }, () => {
  /** Buys with all the help there is, sells where they pay the most, and tells
   * the gold that was spent and the gold that came back. */
  const loop = async (world, buy, sell) => {
    const { ask, edit } = world;
    let state = await ask(0, { op: "comerciar", ...buy });
    const spent = sum(state.marches[0].loot);
    await edit(arrive());
    await ask(0);
    await edit(arrive());
    await ask(0);
    await ask(0, { op: "comerciar", ...sell });
    await edit(arrive());
    state = await ask(0);
    const [told] = state.reports;
    assert.equal(told.stage, "trato");
    await edit(arrive());
    await ask(0);
    return { back: told.loot[GOLD], spent };
  };

  test("Cloth from Córdoba to where it is paid the most", async (t) => {
    const chapter = 24;
    // With a great name everywhere, next to where they help to sell.
    const buyers = GREAT.filter((city) => {
      const time = timeOf(rule, city, chapter);
      return !time.shut && time.buys.includes(CLOTH);
    });
    const best = buyers.sort(
      (a, b) =>
        rule(645, b, CLOTH, chapter, 100, 0) -
        rule(645, a, CLOTH, chapter, 100, 0)
    )[0];
    const world = await open(t, [row(1, 0, around(CORDOBA, 1)[0])], {
      day: dayOf(chapter) + 0.1,
      days: 1,
    });
    await world.edit(fame(0, CORDOBA, 100), fame(0, best, 100));
    const trip = { count: 4, town: 1, ware: CLOTH };
    const { back, spent } = await loop(
      world,
      { ...trip, city: CORDOBA, paga: GOLD },
      { ...trip, city: best }
    );
    assert.ok(back > 0 && back < spent, `${spent} to ${back}`);
  });

  test("Mules from the fair of Salta to Potosí", async (t) => {
    const chapter = 24;
    const world = await open(
      t,
      [row(1, 0, around(SALTA, 1)[0], { res: new Array(5).fill(30_000) })],
      { day: dayOf(chapter) + 0.1, days: 1 }
    );
    await world.edit(fame(0, SALTA, 100), fame(0, POTOSI, 100));
    const { help } = at(await world.ask(0), 1).region;
    assert.ok(help.part > 0);
    const trip = { animal: MULE, count: 3, town: 1 };
    const { back, spent } = await loop(
      world,
      { ...trip, city: SALTA },
      { ...trip, city: POTOSI }
    );
    assert.ok(back > 0 && back < spent, `${spent} to ${back}`);
  });

  test("What comes by sea is only worth it in a deal or in arms", () => {
    for (const city of GREAT) {
      for (let chapter = 0; chapter < 35; chapter++) {
        assert.equal(rule(645, city, IMPORTS, chapter, 100, 9), 0);
      }
    }
    assert.ok(rule(646, BUENOS_AIRES, IMPORTS, 0, 100) > 40);
  });
});
