import assert from "node:assert/strict";
import test from "node:test";
import { ford, open, reinforce, send, told, town } from "./guardias.mjs";

// Until the revision has a date, the world keeps the same as ever, and not even
// a mark that nobody reads yet. Once there is one it does, for those who are on
// their way that day. `node simulacion/igual.mjs` looks at everything else.

const AGO = 600_000;
/** Somebody shuts a place, and everybody has just got there after ten minutes on
 * the road. */
const shut = (x, y, share) => [
  [
    "INSERT INTO post (owner,town,kind,name,x,y,troops,food,at,refill,warned,due,rules) VALUES ('persona-1',3,2,'El Cerrojo',?,?,'[5,0,0]',90000,?,0,0,?,?)",
    [
      x,
      y,
      Date.now(),
      Date.now() + 9e7,
      JSON.stringify({
        faction: 3,
        friends: [0, 0],
        named: {},
        rest: [-1, -1],
        since: 0,
      }),
    ],
  ],
  `UPDATE march SET depart=${Date.now() - AGO}, arrive=${Date.now() - AGO + Math.round((0.9 * AGO) / (share / 10_000))}`,
];

for (const [when, date, isMarked] of [
  ["Without a date nothing new is written down", "", false],
  [
    "With a date to come it is, for those on their way",
    new Date(Date.now() + 864e5).toISOString(),
    true,
  ],
]) {
  test(when, async (t) => {
    const { ask, edit, raw, wait } = await open(t, ford, {
      // So slow that nobody gets anywhere while this is asked.
      env: { DOMINIOS_PRISA: "0.1", DOMINIOS_REVISION: date },
      more: [town(4, 2, ford.beside)],
    });
    const rows = async (table) => (await raw("respaldo")).data.tables[table];
    const tripOf = ({ trip }) =>
      typeof trip === "string" ? JSON.parse(trip) : trip;

    // Help, and carts that come back before they get there.
    await ask(1, { n: 300, op: "pedir", town: 3, what: 1 });
    const [{ id: pedido }] = (await ask(1, { op: "estado" })).apoyo.open;
    const help = (n) => ({ n, op: "apoyar", pedido, town: 4 });
    await ask(2, help(100));
    const { marches } = await ask(2, help(200));
    assert.deepEqual(
      (await rows("apoyo")).map(({ giver, n }) => [n, giver]),
      [100, 200].map((n) => [n, isMarked ? "persona-2" : null])
    );
    const { id } = marches.find((m) => m.loot[1] === 200);
    await ask(2, { march: id, op: "volver" });
    assert.deepEqual(
      (await rows("apoyo")).map((a) => a.n),
      [100]
    );
    const home = (await rows("march")).find((m) => m.kind === "comercio");
    assert.equal(tripOf(home).homeward, isMarked || undefined);

    // Carts that find the way shut go back too, and soldiers fight.
    const carts = (await ask(0, send())).marches[0];
    const n = carts.route.findIndex((share, k) => k % 3 === 2 && share > 5000);
    await ask(0, reinforce({ paso: "fuerza" }));
    await edit(...shut(...carts.route.slice(n - 2, n + 1)));
    await wait(0, (s) => ["batalla", "cerrado"].every((kind) => told(kind)(s)));
    const left = (await rows("march")).filter((m) => m.owner === "persona-0");
    assert.deepEqual(
      left.map((m) => [
        m.kind,
        tripOf(m).homeward,
        tripOf(m).since !== undefined,
      ]),
      [
        ["comercio", isMarked || undefined, false],
        ["refuerzo", undefined, isMarked],
      ]
    );
  });
}
