import assert from "node:assert/strict";
import test, { describe } from "node:test";
import {
  bale,
  CLOTH,
  CRAFT_PLACE,
  FIRST_WARE,
  IMPORTS,
  JERKY,
  noWares,
  TOBACCO,
  YERBA,
} from "../../reglas/generos.js";
import { RIDERS, RIFLES } from "../../reglas/metropolis.js";
import { past, revised, rules, settled, still } from "./past.mjs";

// What each region makes, on the compiled worker: who was here before, the craft
// of the land, what arms and clothes cost, and how all of it travels.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const GOLD = 2;
const PLENTY = 20_000;
const rule = await rules();
const near = (a, b, by = 1) =>
  assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const sum = (list) => list.reduce((a, b) => a + b, 0);

/** Free cells of the province of a city, the closest first. */
function lots(city, many) {
  const [x, y] = [rule(22, city, 0), rule(22, city, 1)];
  const home = rule(13, x, y) % 32;
  const found = [];
  for (let n = 4; found.length < many && n < 20; n++) {
    for (const [a, b] of [
      [x - n, y],
      [x, y - n],
      [x + n, y],
      [x, y + n],
    ]) {
      if (rule(24, a, b) && rule(13, a, b) % 32 === home) {
        found.push([a, b]);
      }
    }
  }
  assert.ok(found.length >= many, `no room near ${city}`);
  return found;
}
const [CORRIENTES, CORDOBA, SALTA, BUENOS_AIRES, SANTA_FE, SANTIAGO] = [
  4, 5, 8, 1, 2, 6,
];

const row = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 4, 4, 4, 4, 9, 8, 8, 0, 8],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(PLENTY),
    rest: 0,
    troops: [20, 0, 0, 0],
    x,
    y,
    ...more,
  },
];
/** An army in which so many are of a unit, by what the rules call it. They are
 * counted in their arm too. */
function army(common, units = {}) {
  const all = [...common, 0, 0, ...new Array(11).fill(0)];
  for (const [kind, n] of Object.entries(units)) {
    all[rule(670, Number(kind)) - 2] += n;
    all[5 + Number(kind) - 20] += n;
  }
  return all;
}
const [LANCES, MUSKETS, CAZADOR, GRANADERO, GAUCHO] = [20, 21, 27, 29, 30];
/** A world that began some days ago: after a week they ask for clothes. */
async function open(
  t,
  rows,
  { bindings: more = {}, days = 20, factions = [2, 2] } = {}
) {
  const bindings = { ...revised(days), ...more };
  const { alive, write } = await past(t, {
    factions,
    rows,
    world: "virreinato-2",
  });
  let world = await alive(bindings);
  const edit = async (...queries) => {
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
  const first = await ask(0);
  await edit(
    `UPDATE era SET start=${Date.now() - days * DAY}`,
    "UPDATE player SET shield=0"
  );
  return { ask, edit, first };
}
/** Leaves something in the store of a town, and its craft at some level. Without
 * `hours` to go by, nothing in it changes by itself. */
const stock = (id, load, { dry, hours, level = 0 } = {}) => [
  `UPDATE town SET at=?, wares=?, levels=json_set(levels,'$[${CRAFT_PLACE}]',?) WHERE id=?`,
  [
    hours ? Date.now() - hours * HOUR : settled(),
    JSON.stringify({ dry, stock: load }),
    level,
    id,
  ],
];
const arrive = () =>
  `UPDATE march SET depart=${Date.now() - HOUR}, arrive=${Date.now() - 500}`;
const at = ({ towns }, id) => towns.find((o) => o.id === id);

describe("What each region makes", { concurrency: 2 }, () => {
  test("Whoever was here before loses nothing, and has a week", async (t) => {
    const { ask, edit, first } = await open(
      t,
      [row(1, 0, lots(CORRIENTES, 1)[0])],
      { days: 2 }
    );
    const [town] = first.towns;
    assert.deepEqual(town.wares.stock, noWares());
    assert.equal(town.levels[CRAFT_PLACE], 0);
    assert.deepEqual(
      town.res.map((v) => Math.round(v / 100)),
      [200, 200, 200, 200, 200]
    );
    await edit(still());
    const [now] = (await ask(0)).towns;
    near(now.region.free, Date.now() + 5 * DAY, 60_000);
    assert.equal(now.region.disgrace, 0);
    // In those days arms cost what they always did.
    const after = at(
      await ask(0, { count: 2, op: "entrenar", town: 1, what: 3 }),
      1
    );
    assert.deepEqual(
      now.res.map((v, r) => v - after.res[r]),
      now.res.map((_, r) => rule(8, 3, r, 2) * 2)
    );
  });

  test("The craft of the land takes people and gives what is made there", async (t) => {
    const [north] = lots(CORRIENTES, 1);
    const { ask, edit } = await open(t, [
      row(1, 0, north),
      row(2, 1, lots(BUENOS_AIRES, 1)[0]),
      row(3, 0, lots(CORDOBA, 1)[0]),
    ]);
    // On the plains it is the Saladero.
    await ask(1, { op: "construir", town: 2, what: CRAFT_PLACE });
    await ask(0, { op: "construir", town: 1, what: CRAFT_PLACE });
    await edit(
      "DELETE FROM job",
      stock(1, noWares(), { hours: 10, level: 5 }),
      stock(3, noWares(), { hours: 10, level: 10 })
    );
    let state = await ask(0);
    const [one, three] = [at(state, 1), at(state, 3)];
    assert.equal(rule(631, 5, TOBACCO), 120);
    // Some of it is smoked there, and loyalty moves it a little.
    const made = one.wares.stock[TOBACCO];
    assert.ok(made > 900 && made < 1400, String(made));
    assert.equal(one.region.vices, 1);
    const woven = three.wares.stock[CLOTH];
    assert.ok(woven > 200 && woven < 360, String(woven));
    // Shut, its people go back to the country and nothing comes of it.
    state = await ask(0, { op: "oficio", que: "cerrar", town: 1 });
    assert.ok(at(state, 1).region.flow[TOBACCO] < 0);
    await ask(0, { op: "oficio", que: "tasajo", town: 1 }, "no se hace tasajo");
    state = await ask(0, { op: "oficio", que: "abrir", town: 1 });
    assert.ok(at(state, 1).region.flow[TOBACCO] > 0);
  });

  test("However many times somebody looks, it is the same", async (t) => {
    const [a, b] = lots(CORRIENTES, 2);
    const { ask, edit } = await open(t, [row(1, 0, a), row(2, 1, b)]);
    const some = [3, 10, 0, 0, 2, 0, 0];
    const since = Date.now() - 30 * HOUR;
    await edit(
      stock(1, some, { level: 3 }),
      stock(2, some, { level: 3 }),
      `UPDATE town SET at=${since}, hands='[0,0,0,0,0]'`
    );
    for (let n = 0; n < 6; n++) {
      await edit("UPDATE town SET name=name WHERE id=1");
      await ask(0);
    }
    const [often] = (await ask(0)).towns;
    const [once] = (await ask(1)).towns;
    for (const [n, v] of often.wares.stock.entries()) {
      near(v, once.wares.stock[n], 0.5);
    }
    assert.equal(often.region.vices, once.region.vices);
  });
});

describe("Arms and clothes", { concurrency: 2 }, () => {
  test("Far from the port they cost more, and the store pays for it", async (t) => {
    const { ask, edit } = await open(t, [
      row(1, 0, lots(SALTA, 1)[0]),
      row(2, 1, lots(BUENOS_AIRES, 1)[0]),
    ]);
    await edit(still());
    const price = [0, 1, 2, 3, 4].map((r) => rule(8, 3, r, 2));
    const spends = async (n, id) => {
      const before = at(await ask(n), id);
      const state = await ask(n, {
        count: 1,
        op: "entrenar",
        town: id,
        what: 3,
      });
      const after = at(state, id);
      return {
        gold: before.res[GOLD] - after.res[GOLD],
        region: before.region,
        wares: before.wares.stock.map((v, k) => v - after.wares.stock[k]),
      };
    };
    const far = await spends(0, 1);
    assert.ok(far.region.far > 0.9, String(far.region.far));
    near(
      far.gold,
      price[GOLD] + sum(price) * (far.region.far + far.region.shame)
    );
    // Close to an open port only the clothes are missing.
    const close = await spends(1, 2);
    assert.equal(close.region.far, 0);
    near(close.gold, price[GOLD] + sum(price) * 0.5);
    // A rifle that was brought back from the road has nothing to pay.
    await edit("INSERT INTO fusiles VALUES ('persona-0',1)");
    const mine = await spends(0, 1);
    near(mine.gold, sum(price) * mine.region.shame);
    assert.equal((await ask(0)).cruce.rifles, 0);
    // With both in the store there is nothing to add.
    await edit(
      stock(1, [0, 0, 0, 0, 50, 0, 50]),
      stock(2, [0, 0, 0, 0, 50, 0, 50])
    );
    const full = await spends(0, 1);
    assert.equal(full.gold, price[GOLD]);
    assert.deepEqual(full.wares, [0, 0, 0, 0, 1, 0, 1]);
    const spared = await spends(1, 2);
    assert.deepEqual(spared.wares, [0, 0, 0, 0, 1, 0, 0]);
  });

  test("Each unit pays for its arms and its clothes, and only once", async (t) => {
    const MENDOZA = 11;
    const { ask, edit } = await open(t, [
      row(1, 0, lots(CORDOBA, 1)[0]),
      row(2, 0, lots(SALTA, 1)[0]),
      row(3, 0, lots(MENDOZA, 1)[0]),
    ]);
    await edit("UPDATE town SET people=200, herd=json_set(herd,'$.horses',30)");
    const spends = async (id, what, count = 2) => {
      const before = at(await ask(0), id);
      const after = at(
        await ask(0, { count, op: "entrenar", town: id, what }),
        id
      );
      // A great city close by makes some arm cheaper, with its units.
      const { kind, part } = before.region.help;
      const isHelped = kind === { 3: RIFLES, 4: RIDERS }[rule(670, what)];
      const each = [0, 1, 2, 3, 4].map(
        (r) =>
          rule(673, what, r, 2, before.x, before.y) * (isHelped ? 1 - part : 1)
      );
      return {
        // What was paid above the price of the list, for each one.
        extra: (before.res[GOLD] - after.res[GOLD]) / count - each[GOLD],
        region: before.region,
        wares: before.wares.stock.map((v, k) =>
          Math.round(v - after.wares.stock[k])
        ),
        whole: sum(each),
      };
    };
    // The list does not know where the port is, so the only surcharge is the
    // one of the region: a rifle pays it, and a lance or a horse do not.
    const rifles = await spends(1, CAZADOR);
    const { far, shame } = rifles.region;
    assert.ok(far > 0.1 && shame === 0.5, JSON.stringify(rifles.region));
    near(rifles.extra, rifles.whole * (far + shame), 1);
    const lance = await spends(1, 2);
    near(lance.extra, lance.whole * shame, 1);
    // The militia has its clothes and its old rifles.
    for (const what of [LANCES, MUSKETS]) {
      const { extra } = await spends(1, what);
      near(extra, 0, 1);
    }
    const gaucho = await spends(2, GAUCHO);
    assert.ok(gaucho.region.far > 0.9);
    near(gaucho.extra, 0, 1);
    // With everything in the store nobody pays more than the list.
    const plenty = [0, 0, 0, 0, 50, 0, 50];
    await edit(
      "DELETE FROM job",
      stock(1, plenty),
      stock(2, plenty),
      stock(3, plenty)
    );
    const full = await spends(1, CAZADOR);
    near(full.extra, 0, 1);
    assert.deepEqual(full.wares, [0, 0, 0, 0, 2, 0, 2]);
    const fancy = await spends(3, GRANADERO);
    near(fancy.extra, 0, 1);
    assert.equal(fancy.wares[CLOTH], 4);
    assert.deepEqual((await spends(1, MUSKETS)).wares, noWares());
  });

  test("The militia wears no cloth, at home or away", async (t) => {
    const troops = army([10, 4, 0], {
      [CAZADOR]: 3,
      [LANCES]: 8,
      [MUSKETS]: 5,
    });
    const [home, other] = lots(SANTA_FE, 2);
    const { ask, edit } = await open(t, [
      row(1, 0, home, { troops }),
      row(2, 0, other),
    ]);
    const line = 10 * rule(87, 2) + 7 * rule(87, 3);
    const [bare] = (await ask(0)).towns;
    assert.equal(bare.region.naked, 1);
    near(bare.region.disgrace, line * 0.5, 0.01);
    const wears = (town) => -town.region.flow[CLOTH] * rule(639, 1);
    await edit(stock(1, bale(CLOTH, 50)));
    const [dressed] = (await ask(0)).towns;
    near(wears(dressed), 17, 0.01);
    near(dressed.region.disgrace, 0, 0.001);
    // Some of each on the way, and it is still the same people.
    const state = await ask(0, {
      hero: false,
      kind: "refuerzo",
      op: "marchar",
      town: 1,
      troops: [6, 6, 0],
      unidades: [4, 3, 0, 0, 0, 0, 0, 2, 0, 0, 0],
      x: other[0],
      y: other[1],
    });
    near(wears(at(state, 1)), 17, 0.01);
    // Only militia at home, and nothing is missing.
    await edit(
      "DELETE FROM march",
      [
        "UPDATE town SET troops=? WHERE id=1",
        [JSON.stringify(army([0, 0, 0], { [LANCES]: 8 }))],
      ],
      stock(1, noWares())
    );
    const [alone] = (await ask(0)).towns;
    near(alone.region.naked, 0, 0.001);
    near(alone.region.disgrace, 0, 0.001);
  });

  test("A cloth lasts five days on a soldier, and without it they ask for more", async (t) => {
    const { ask, edit } = await open(t, [row(1, 0, lots(SANTA_FE, 1)[0])]);
    const [bare] = (await ask(0)).towns;
    assert.equal(bare.region.naked, 1);
    near(bare.region.disgrace, 20 * rule(87, 2) * 0.5, 0.01);
    await edit(stock(1, bale(CLOTH, 50), { hours: 24 }));
    const [town] = (await ask(0)).towns;
    assert.equal(town.region.disgrace, 0);
    near(town.wares.stock[CLOTH], 50 - (20 * 24) / 120, 0.05);
  });

  test("The Saladero dries the meat, and an army eats it", async (t) => {
    const { ask, edit } = await open(t, [
      row(1, 0, lots(SANTA_FE, 1)[0], { troops: [30, 0, 0, 0] }),
    ]);
    await edit(
      stock(1, bale(JERKY, 3000)),
      "UPDATE town SET res='[0,5000,5000,5000,5000]', herd=json_set(herd,'$.mules',200) WHERE id=1"
    );
    const go = (more) => ({
      hero: false,
      kind: "ataque",
      op: "marchar",
      town: 1,
      troops: [10, 0, 0],
      x: rule(22, SANTIAGO, 0),
      y: rule(22, SANTIAGO, 1),
      ...more,
    });
    await ask(0, go(), "alimento");
    const state = await ask(0, go({ tasajo: true }));
    const [march] = state.marches;
    assert.ok(march.viveres.dried > 0);
    assert.equal(
      3000 - at(state, 1).wares.stock[JERKY],
      Math.ceil(march.viveres.food / 3)
    );
    // Whatever they did not eat goes back as what it was.
    const home = await ask(0, { march: march.id, op: "volver" });
    await edit(arrive());
    const back = at(await ask(0), 1);
    assert.ok(home.marches[0].viveres.dried);
    assert.ok(back.wares.stock[JERKY] > at(state, 1).wares.stock[JERKY]);
  });
});

describe("How it travels", { concurrency: 2 }, () => {
  test("Between towns of one's own, and in a deal with somebody else", async (t) => {
    const [a, b, c] = lots(SANTA_FE, 3);
    const { ask, edit } = await open(t, [
      row(1, 0, a),
      row(2, 0, b),
      row(3, 1, c),
    ]);
    await edit(stock(1, [500, 0, 90, 0, 0, 0, 0]), still());
    let state = await ask(0, {
      generos: [100, 0, 0, 0, 0, 0, 0],
      goods: [0, 200, 0, 0, 0],
      op: "enviar",
      to: 2,
      town: 1,
    });
    assert.equal(at(state, 1).wares.stock[TOBACCO], 400);
    assert.deepEqual(state.marches[0].generos, bale(TOBACCO, 100));
    await edit(arrive());
    state = await ask(0);
    assert.equal(at(state, 2).wares.stock[TOBACCO], 100);

    // Who needs it may pay up to twice what a vice counts as.
    const offer = {
      ask: GOLD,
      asked: 500,
      give: FIRST_WARE + TOBACCO,
      given: 50,
      op: "ofrecer",
      to: 0,
      town: 1,
    };
    await ask(
      0,
      { ...offer, asked: 501 },
      "2 a uno, contando cada unidad de tabaco como 5"
    );
    state = await ask(0, offer);
    assert.equal(at(state, 1).wares.stock[TOBACCO], 350);
    const seen = await ask(1);
    await ask(1, { offer: seen.offers[0].id, op: "aceptar", town: 3 });
    await edit(arrive());
    assert.equal(at(await ask(1), 3).wares.stock[TOBACCO], 50);
    // Withdrawn, it comes back.
    state = await ask(0, { ...offer, give: FIRST_WARE + YERBA, given: 60 });
    assert.equal(at(state, 1).wares.stock[YERBA], 30);
    state = await ask(0, { offer: state.offers[0].id, op: "retirar" });
    assert.equal(at(state, 1).wares.stock[YERBA], 90);
  });

  test("A plunder takes some, and the winner keeps some of the arms", async (t) => {
    const [x, y] = lots(SANTA_FE, 1)[0];
    const { ask, edit } = await open(
      t,
      [
        row(1, 0, [x, y], { troops: [90, 0, 0, 0] }),
        row(2, 1, [x, y - 8], {
          levels: [6, 1, 1, 1, 1, 1, 6, 1, 0, 0],
          res: [0, 0, 0, 0, 0],
          troops: [0, 10, 0, 0],
        }),
      ],
      { factions: [2, 3] }
    );
    await edit(stock(2, [400, 0, 0, 0, 0, 0, 0]), still());
    await ask(0, {
      hero: false,
      kind: "ataque",
      op: "marchar",
      town: 1,
      troops: [90, 0, 0],
      x,
      y: y - 8,
    });
    await edit(arrive());
    let state = await ask(0);
    const fight = state.reports.find((r) => r.kind === "batalla");
    assert.ok(fight?.won, JSON.stringify(state.reports));
    assert.ok(fight.generos[TOBACCO] > 0);
    // A part of those of the dead: the wounded keep theirs.
    assert.ok(fight.arms.seized > 0 && fight.arms.seized <= 3);
    const lost = (await ask(1)).towns[0].wares.stock[TOBACCO];
    assert.equal(lost, 400 - fight.generos[TOBACCO]);
    await edit(arrive());
    state = await ask(0);
    assert.equal(at(state, 1).wares.stock[TOBACCO], fight.generos[TOBACCO]);
    assert.equal(at(state, 1).wares.stock[IMPORTS], fight.arms.seized);
  });

  for (const [kind, some] of [
    [CAZADOR, true],
    [MUSKETS, false],
  ]) {
    test(`The arms of those who fell, with the unit ${kind}`, async (t) => {
      const [x, y] = lots(SANTA_FE, 1)[0];
      const { ask, edit } = await open(
        t,
        [
          row(1, 0, [x, y], { troops: [90, 0, 0, 0] }),
          row(2, 1, [x, y - 8], {
            levels: [6, 1, 1, 1, 1, 1, 6, 1, 0, 0],
            troops: army([0, 0, 0], { [kind]: 20 }),
          }),
        ],
        { factions: [2, 3] }
      );
      await ask(0, {
        hero: false,
        kind: "ataque",
        op: "marchar",
        town: 1,
        troops: [90, 0, 0],
        x,
        y: y - 8,
      });
      await edit(arrive());
      const state = await ask(0);
      const fight = state.reports.find((r) => r.kind === "batalla");
      assert.ok(fight?.won, JSON.stringify(state.reports));
      assert.ok(sum(fight.foe.slice(0, 3)) > sum(fight.foeLeft.slice(0, 3)));
      if (some) {
        assert.ok(fight.arms.seized > 0 && fight.arms.seized <= 6);
      } else {
        assert.equal(fight.arms, undefined);
      }
    });
  }

  test("Raiders leave with cattle, and take none of it", async (t) => {
    const [x, y] = lots(SANTA_FE, 1)[0];
    const { ask, edit } = await open(t, [
      row(1, 0, [x, y], { troops: [0, 2, 0, 0] }),
    ]);
    await edit(stock(1, bale(TOBACCO, 400)), [
      "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,'~p1.0','ataque',0,?,?,?,?,'[30,0,40,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
      [x, y, x, y + 6, Date.now() - 9000, Date.now()],
    ]);
    const state = await ask(0);
    const fight = state.reports.find((r) => r.kind === "batalla");
    assert.ok(fight?.raid && !fight.won, JSON.stringify(state.reports));
    assert.ok(sum(fight.loot) > 0);
    assert.equal(fight.generos, undefined);
    assert.equal(fight.arms, undefined);
    assert.equal(at(state, 1).wares.stock[TOBACCO], 400);
  });

  test("What is stolen on the road changes hands a single time", async (t) => {
    const [x, y] = lots(SANTA_FE, 1)[0];
    const none = { troops: [0, 0, 0, 0] };
    const { ask, edit } = await open(
      t,
      [
        row(1, 0, [x, y], { troops: [3, 0, 0, 0] }),
        row(2, 1, [x, y - 4], none),
        row(3, 1, [x, y + 4], none),
      ],
      // Ten days at that pace, where the cart takes long enough to be caught.
      { bindings: { DOMINIOS_PRISA: "100" }, days: 0.1, factions: [2, 3] }
    );
    const sent = bale(IMPORTS, 200);
    await edit(stock(2, sent), stock(1, noWares()), stock(3, noWares()));
    await ask(1, {
      generos: sent,
      goods: [0, 0, 0, 0, 0],
      op: "enviar",
      to: 3,
      town: 2,
    });
    const held = async (n, id) => at(await ask(n), id).wares.stock[IMPORTS];
    assert.equal(await held(1, 2), 0);

    const [[cart]] = (await ask(0, { mapa: true, op: "estado" })).map.armies;
    await ask(0, {
      march: cart,
      op: "cruce",
      orden: "pelear",
      town: 1,
      troops: [3, 0, 0],
    });
    // Nobody defends the carts, so they give what three lancers can carry.
    const taken = 3 * rule(11, 2);
    assert.ok(taken < 200);
    const until = async (n) => {
      for (const end = Date.now() + 60_000; Date.now() < end; ) {
        const { marches } = await ask(n);
        if (!marches.length) {
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      assert.fail("They never got there");
    };
    await Promise.all([until(0), until(1)]);
    // Also for whoever looks again, and once the world wakes up.
    for (const _ of [1, 2]) {
      assert.equal(await held(0, 1), taken);
      assert.equal(await held(1, 3), 200 - taken);
      assert.equal(await held(1, 2), 0);
      await edit("UPDATE town SET name=name");
    }
  });

  test("A tribute is paid in goods, and never in any of these", async (t) => {
    const [a, b] = lots(SANTA_FE, 2);
    const { ask, edit } = await open(t, [row(1, 0, a), row(2, 1, b)], {
      factions: [2, 3],
    });
    const ago = Date.now() - 2 * HOUR;
    await edit(
      stock(1, bale(IMPORTS, 300), { hours: 2 }),
      stock(2, noWares()),
      "UPDATE town SET res='[500,500,500,500,500]', troops='[0,0,0,0]'",
      `INSERT INTO tributo VALUES ('persona-0','persona-1','prueba',0.3,${ago},${ago},NULL,'[0,0,0,0,0]')`
    );
    const payer = at(await ask(0), 1);
    const payee = at(await ask(1), 2);
    // They do not keep all the wood that they made.
    assert.ok(payer.res[1] < 500 + 2 * payer.rates[1] - 20, `${payer.res}`);
    assert.equal(payer.wares.stock[IMPORTS], 300);
    assert.deepEqual(payee.wares.stock, noWares());
  });
});
