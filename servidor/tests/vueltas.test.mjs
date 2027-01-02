import assert from "node:assert/strict";
import test, { describe } from "node:test";
import {
  bale,
  CLOTH,
  CRAFT_PLACE,
  dealWorth,
  FIRST_WARE,
  IMPORTS,
  noWares,
  TOBACCO,
  WARES,
} from "../../reglas/generos.js";
import {
  around,
  arrive,
  at,
  near,
  open,
  row,
  rule,
  stock,
  sum,
} from "./region.mjs";

// What nobody may get out of the wares of the regions: nothing of them before
// their day, never more out of a deal than what may be given away with anything
// else, and no arms but those that were there.

const HOUR = 3_600_000;
const GOLD = 2;
const FORGE = 17;
const PARK = 19;
const CANNON = 3.5;
const [BUENOS_AIRES, SANTA_FE, CORRIENTES, CORDOBA, SALTA] = [1, 2, 4, 5, 8];
const levels = (place, level) =>
  `UPDATE town SET levels=json_set(levels,'$[${place}]',${level})`;
/** Sixty men and their families, and nobody owed. */
const FOLK = [10, 10, 5, 5, 5, 5, 50, 60, 3, 2];
const PEOPLED = [
  "UPDATE town SET folk=?, people=?",
  [JSON.stringify([...FOLK, ...FOLK.map(() => 0)]), sum(FOLK)],
];
const held = (state, id) => at(state, id).wares.stock;
/** An army that gets there now, and a garrison close to a town. */
const march = (owner, origin, troops, [fx, fy], [x, y]) => [
  "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive) VALUES (?,'ataque',?,?,?,?,?,?,0,'[0,0,0,0,0]','',0,?,?)",
  [
    `persona-${owner}`,
    origin,
    x,
    y,
    fx,
    fy,
    JSON.stringify(troops),
    Date.now() - HOUR,
    Date.now() - 500,
  ],
];
const battleOf = ({ reports }) => reports.find((r) => r.kind === "batalla");

describe("Before the day", { concurrency: 2 }, () => {
  test("A battle leaves no arms to anybody", async (t) => {
    const [a, b] = around(SANTA_FE, 2);
    const { ask, edit } = await open(t, [
      row(1, 0, a, { troops: [80, 30, 0, 0] }),
      row(2, 1, b, { troops: [0, 40, 0, 0] }),
    ]);
    await edit(levels(FORGE, 10), march(0, 1, [70, 30, 0, 0], a, b));
    for (const n of [0, 1]) {
      const state = await ask(n);
      const fight = battleOf(state);
      assert.ok(fight, "There was no battle");
      assert.equal(fight.arms, undefined);
      assert.equal(fight.generos, undefined);
      await edit(arrive());
      const after = await ask(n);
      assert.ok(held(after, n + 1).every((v) => v === 0));
    }
  });

  test("None of the new orders is obeyed", async (t) => {
    const [a, b, c] = around(CORRIENTES, 3);
    const { answer, ask, edit } = await open(t, [
      row(1, 0, a),
      row(2, 0, b),
      row(3, 1, c),
    ]);
    // Even if somehow there were something to send or to work in.
    await edit(
      levels(CRAFT_PLACE, 3),
      "UPDATE town SET herd=json_set(herd,'$.mules',200)",
      ...[1, 2, 3].map((id) => stock(id, new Array(WARES.length).fill(500)))
    );
    const [x, y] = c;
    const ware = FIRST_WARE + TOBACCO;
    const load = {
      generos: bale(TOBACCO, 50),
      goods: [0, 100, 0, 0, 0],
      to: 2,
    };
    const trade = { city: BUENOS_AIRES, count: 10, op: "comerciar" };
    const orders = [
      ...["abrir", "cerrar", "tasajo", "vender"].map((que) => ({
        op: "oficio",
        que,
      })),
      { op: "construir", what: CRAFT_PLACE },
      { ...load, op: "enviar" },
      { ...load, every: 4, op: "programar" },
      { ask: GOLD, asked: 50, give: ware, given: 10, op: "ofrecer", to: 0 },
      { ask: ware, asked: 10, give: GOLD, given: 50, op: "ofrecer", to: 0 },
      { ...trade, ware: TOBACCO },
      { ...trade, paga: GOLD, ware: IMPORTS },
      { amount: 100, city: BUENOS_AIRES, give: 4, op: "comerciar", oro: true },
      {
        hero: false,
        kind: "ataque",
        op: "marchar",
        tasajo: true,
        troops: [10, 0, 0],
        x,
        y,
      },
      { op: "pactar", que: "proponer", tipo: "paz", user: "Persona1" },
    ];
    const before = held(await ask(0), 1);
    for (const order of orders) {
      const { data, status } = await answer(0, { town: 1, ...order });
      assert.equal(status, 409, JSON.stringify(order));
      assert.ok(data.error, JSON.stringify(order));
    }
    const state = await ask(0);
    for (const [which, n] of held(state, 1).entries()) {
      near(n, before[which], 1);
    }
    assert.deepEqual([state.marches, state.offers], [[], []]);
  });
});

describe("From one to another and back", { concurrency: 2 }, () => {
  test("A deal lets through three quarters at most, whatever it is about", async (t) => {
    const [a, b] = around(SANTA_FE, 2);
    const { ask, edit } = await open(t, [row(1, 0, a), row(2, 1, b)], {
      days: 20,
    });
    const most = rule(50);
    assert.equal(most, 2);
    await edit(stock(1, new Array(WARES.length).fill(2000)));
    const given = 20;
    const deals = [...WARES.keys()].map((which) => {
      const worth = dealWorth(rule, which);
      const offer = (n, asked) => ({
        ask: GOLD,
        asked,
        give: FIRST_WARE + which,
        given,
        op: "ofrecer",
        to: 0,
        town: n + 1,
      });
      const [least, top] = [(given * worth) / most, given * worth * most];
      assert.ok((top - least) / top <= 0.75, WARES[which].name);
      return { least, offer, top, which };
    });
    for (const { least, offer, top } of deals) {
      await ask(0, offer(0, top + 1), "a uno");
      await ask(0, offer(0, least - 1), "a uno");
    }
    /** Somebody offers some wares and the other takes them all. */
    const change = async (from, some, asked) => {
      for (const deal of some) {
        await ask(from, deal.offer(from, asked(deal)));
      }
      const { offers } = await ask(from);
      assert.equal(offers.length, some.length);
      for (const { id } of offers) {
        await ask(1 - from, { offer: id, op: "aceptar", town: 2 - from });
      }
      await edit(arrive());
      await ask(0);
      await edit(arrive());
    };
    // What one gives for it is what the other loses, and it comes back.
    for (const some of [deals.slice(0, 4), deals.slice(4)]) {
      await change(0, some, ({ top }) => top);
      const got = held(await ask(1), 2);
      // Their neighbours have spent some of it.
      const back = noWares();
      for (const { which } of some) {
        near(got[which], given);
        back[which] = given + 5;
      }
      await edit(stock(2, back));
      await change(1, some, ({ least }) => least);
      await edit(stock(2, noWares()));
    }
  });

  test("What the army of one loses never arms that of the other for free", () => {
    // Everything that both could save out of each rifle, in gold, against what
    // the soldier costs where arms cost what they always did.
    const saved = rule(638, 10) + rule(639, 6);
    assert.ok(saved < 1);
    const cost = (kind) => sum([0, 1, 2, 3, 4].map((r) => rule(8, kind, r, 2)));
    const worth = rule(633, IMPORTS);
    assert.ok(saved * rule(636, 3) * worth < cost(3) / 2);
    // Of a cannon half are left for whoever wins, and no more arms besides.
    assert.ok(rule(639, 6) * rule(636, CANNON) * worth < cost(CANNON) / 2);
  });
});

describe("Arms and clothes that go around", { concurrency: 2 }, () => {
  test("Whoever defends an outpost gets what the report says", async (t) => {
    const [a, b] = around(SANTA_FE, 2, 7);
    const post = around(SANTA_FE, 1, 4)[0];
    const { ask, edit } = await open(
      t,
      [
        row(1, 0, a, { troops: [0, 40, 0, 0] }),
        row(2, 1, b, { troops: [20, 0, 0, 0] }),
      ],
      { days: 20 }
    );
    const now = Date.now();
    await edit(
      levels(FORGE, 10),
      stock(1, noWares()),
      stock(2, noWares()),
      [
        "INSERT INTO post (id,owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules) VALUES (1,'persona-1',1,?,?,'El Alto',2,'[90,20,0]',9000,?,?,0,0,'null')",
        [...post, now, now + 90 * HOUR],
      ],
      march(0, 1, [0, 40, 0, 0], a, post)
    );
    const state = await ask(1);
    const fight = battleOf(state);
    assert.ok(fight?.won, JSON.stringify(state.reports));
    assert.ok(fight.arms.seized > 0);
    assert.equal(
      held(state, 2)[IMPORTS],
      fight.arms.seized + (fight.arms.mended ?? 0)
    );
    // Whoever attacked only gets what their own smithy could save.
    const other = await ask(0);
    const lost = battleOf(other);
    assert.equal(lost.arms?.seized ?? 0, 0);
    await edit(arrive());
    assert.equal(held(await ask(0), 1)[IMPORTS], lost.arms?.mended ?? 0);
  });

  test("The rifles of those who help are won by whoever beats them, and mended at home", async (t) => {
    const [a, b] = around(SANTA_FE, 2);
    const far = around(CORDOBA, 1)[0];
    const { ask, edit } = await open(
      t,
      [
        row(1, 0, a, { troops: [200, 0, 0, 0] }),
        row(2, 1, b, { troops: [1, 0, 0, 0] }),
        row(3, 2, far, { troops: [5, 0, 0, 0] }),
      ],
      { days: 20, factions: [2, 3, 3] }
    );
    const now = Date.now();
    await edit(
      levels(FORGE, 10),
      ...[1, 2, 3].map((id) => stock(id, noWares())),
      [
        "INSERT INTO auxilio (id,town,owner,origin,troops,since,until,due) VALUES (1,2,'persona-2',3,'[0,40,0]',?,?,?)",
        [now - 1000, now + 40 * HOUR, now + HOUR],
      ],
      march(0, 1, [200, 0, 0, 0], a, b)
    );
    const fight = battleOf(await ask(0));
    assert.ok(fight?.won);
    assert.ok(fight.arms.seized > 0, JSON.stringify(fight.arms));
    const host = battleOf(await ask(1));
    assert.equal(host.arms, undefined);
    const lender = await ask(2);
    const told = lender.reports.find((r) => r.que === "batalla");
    assert.ok(told.arms.mended > 0);
    assert.equal(held(lender, 3)[IMPORTS], told.arms.mended);
    // Between both there is less than what was lost.
    assert.ok(told.arms.mended + fight.arms.seized < 40);
  });

  test("The carts that leave on their own leave something to wear", async (t) => {
    const [a, b] = around(SANTA_FE, 2);
    const { ask, edit } = await open(
      t,
      [row(1, 0, a, { troops: [30, 0, 0, 0] }), row(2, 0, b)],
      { days: 20 }
    );
    await edit(stock(1, bale(CLOTH, 100)));
    const plan = {
      every: 4,
      generos: bale(CLOTH, 500),
      goods: [0, 0, 0, 0, 0],
      op: "programar",
      to: 2,
      town: 1,
    };
    const state = await ask(0, plan);
    await edit(`UPDATE convoy SET at=${Date.now() - 500}`);
    const later = await ask(0);
    const sent = [...state.marches, ...later.marches];
    assert.ok(sent.length > 0);
    // A cloth for each soldier is what they wear out in five days.
    near(held(later, 1)[CLOTH], 30, 1);
  });
});

describe("The first week", { concurrency: 2 }, () => {
  test("Soldiers, cannons and the smithy cost what they always did, far from any port", async (t) => {
    const { ask, edit, turn } = await open(
      t,
      [row(1, 0, around(SALTA, 1)[0], { troops: [200, 0, 0, 0] })],
      { days: 0.1 }
    );
    const price = (op, a, b) => [0, 1, 2, 3, 4].map((r) => rule(op, a, b, r));
    const soldier = (kind) => [0, 1, 2, 3, 4].map((r) => rule(8, kind, r, 2));
    const orders = [
      [{ count: 1, op: "entrenar", what: 2 }, soldier(2)],
      [{ count: 1, op: "entrenar", what: 3 }, soldier(3)],
      [{ count: 1, op: "piezas" }, soldier(CANNON)],
      [{ op: "mejorar", what: 0 }, price(260, 0, 1)],
    ];
    const spend = async (order) => {
      await edit(
        "DELETE FROM job",
        PEOPLED,
        "UPDATE town SET res='[20000,20000,20000,20000,20000]', herd=json_set(herd,'$.horses',50)",
        `UPDATE town SET at=${Date.now()}`
      );
      const before = at(await ask(0), 1);
      const after = at(await ask(0, { town: 1, ...order }), 1);
      assert.ok(after.wares.stock.every((v) => v === 0));
      return before.res.map((v, r) => v - after.res[r]);
    };
    await edit(levels(FORGE, 10), levels(PARK, 5));
    for (const days of [0.1, 6.9]) {
      await turn(days);
      const { region } = at(await ask(0), 1);
      assert.ok(region.far > 0.9, String(region.far));
      for (const [order, usual] of orders) {
        for (const [r, paid] of (await spend(order)).entries()) {
          near(paid, usual[r], 3);
        }
      }
    }
    // And when it ends they pay for it.
    await turn(7.1);
    for (const [order, usual] of orders) {
      const paid = await spend(order);
      assert.ok(paid[GOLD] > usual[GOLD] + 30, JSON.stringify([order, paid]));
    }
  });
});
