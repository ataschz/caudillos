import assert from "node:assert/strict";
import { past, rules } from "./past.mjs";
import { listens, phone } from "./telefono.mjs";

// What the tests of sieges share: some neighbours in a row, with the revision
// already going on, and a clock that runs fast.

/** An hour of the clock takes 200 ms, and the world goes at its normal pace. */
export const RUSH = 18_000;
export const HOUR = 3_600_000 / RUSH;
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const rule = await rules();
/** Sieges begin some days after the revision does, also where an hour takes an
 * hour. */
export const LONG_AGO = new Date(Date.now() - 30 * 86_400_000).toISOString();

/** Free cells on dry land, in a row. */
function cells(count, apart = 5) {
  const [x, y] = [rule(22, 1, 0), rule(22, 1, 1)];
  const found = [];
  for (let n = 4; found.length < count && n < 200; n++) {
    const cell = [y, y + 1, y - 1]
      .map((b) => [x - n, b])
      .find((c) => rule(24, ...c));
    if (cell) {
      found.push(cell);
      n += apart;
    }
  }
  assert.equal(found.length, count);
  return found;
}
export const PLACES = cells(5);

/** The closest city to where these tests are that is not a capital. */
export function nearest() {
  const all = Array.from({ length: 40 }, (_, k) => k + 1)
    .map((k) => ({ k, x: rule(22, k, 0), y: rule(22, k, 1) }))
    .filter((c) => c.x > 0 && !rule(640, c.k));
  const far = (c) => Math.hypot(c.x - PLACES[0][0], c.y - PLACES[0][1]);
  return all.sort((a, b) => far(a) - far(b))[0];
}

export const town = (id, owner, troops, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 2, 2, 2, 2, 9, 4, 2, 0, 6],
    name: `Pueblo ${id}`,
    owner: owner === null ? null : `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops,
    x: PLACES[id - 1][0],
    y: PLACES[id - 1][1],
    ...more,
  },
];
/** Whoever besieges has to feed those who stayed home, and to give presents. */
export const RICH = { levels: [8, 14, 14, 14, 14, 14, 4, 2, 0, 6] };
/** Nobody in the camps worries about food. */
export const FEED = "UPDATE campamento SET food=1000000";
export const mood = (id, value) =>
  `UPDATE town SET mood=json_set(mood,'$.value',${value}) WHERE id=${id}`;
/** The siege of a town begins again from the loyalty that it has now, so that a
 * test does not have to wait for two days. */
export const nearly = (id, value) =>
  `UPDATE town SET mood=json_set(mood,'$.value',${value},'$.siege.from',${value},'$.siege.began',${Date.now()}) WHERE id=${id}`;
/** It gives in as soon as an hour goes by: nobody is loyal any more, and its
 * circle has been closed for long enough. */
export const yielding = (id) => [
  nearly(id, 1),
  `UPDATE sitio SET state=json_set(state,'$.shut',12) WHERE town=${id}`,
];
/** Its loyalty stays as it is, however long the test takes. A town that held out
 * for two days would fall in ten seconds, and a busy machine needs more. Nor
 * does it fall at once while the world wakes up: it holds out from far above. */
export const still = (id, value) =>
  `UPDATE town SET mood=json_set(mood,'$.value',${value},'$.siege.from',${AGES},'$.siege.began',${Date.now() + AGES}) WHERE id=${id}`;
const AGES = 9e8;
const steady = () =>
  `UPDATE town SET mood=json_set(mood,'$.siege.from',${AGES},'$.siege.began',${Date.now() + AGES}) WHERE json_extract(mood,'$.siege') IS NOT NULL`;
export const pact = (a, b) =>
  `INSERT INTO alianza (a,b,since) VALUES ('persona-${a}','persona-${b}',${Date.now()})`;

/** With VER=1 it tells how it goes, for whoever is writing one of these. */
const started = Date.now();
const note = (...what) =>
  process.env.VER &&
  console.error(((Date.now() - started) / HOUR).toFixed(1), ...what);
const brief = (state) =>
  JSON.stringify([
    state.cercos?.map((c) => [
      c.town,
      c.etapa,
      c.cerrado,
      c.cubierto,
      c.lealtad,
      c.camps.map((k) => [k.user, k.troops, k.viveres?.food]),
    ]),
    state.towns.map((x) => [x.id, x.loyalty?.value, x.troops]),
    state.marches.map((x) => [x.kind, x.troops]),
    state.reports.slice(0, 5).map((r) => r.que ?? r.kind),
  ]);

/** A place where people of a town are at work. */
const CREW = 3;
/** From an hour that takes an hour to one that goes by `pace` times as fast: what
 * that took does not turn into days, and whoever is at work sends their next
 * load when it would be at the new one. */
const fresh = (now, pace) => [
  `UPDATE post SET due=${now}+max(0,due-${now})/${pace}, warned=${now}+max(0,warned-${now})/${pace} WHERE kind=${CREW}`,
  `UPDATE town SET at=max(at,${now})`,
  `UPDATE campamento SET at=${now}`,
  `UPDATE sitio SET due=${now}, state=json_set(state,'$.seen',${now})`,
];

/** `since` is null for a world where the revision has no date. `rings` says who
 * of them has a phone, and `heard` keeps what it was told. */
export async function open(
  t,
  {
    env = {},
    factions = [2, 3, 1],
    loyal = 60,
    rings,
    rows,
    rush = RUSH,
    since,
  }
) {
  const { alive, write } = await past(t, {
    factions,
    rows,
    world: "virreinato-2",
  });
  // Nobody catches the chasquis of a closed town, unless the test wants it.
  const bindings = {
    DOMINIOS_CHASQUI: "pasa",
    DOMINIOS_PRISA: String(rush),
    ...env,
  };
  if (since !== null) {
    bindings.DOMINIOS_REVISION = since ?? LONG_AGO;
  }
  const heard = [];
  const own = rings === undefined ? undefined : phone(rings);
  const wake = async () => {
    const world = await alive(
      bindings,
      own &&
        (async (request) => {
          heard.push(own.read(Buffer.from(await request.arrayBuffer())));
          return new Response(null, { status: 201 });
        })
    );
    if (own) {
      await listens(world.db, `persona-${rings}`, own);
    }
    return world;
  };
  let world = await wake();
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await wake();
  };
  /** So many hours go by at once for those who are besieged, one after another,
   * as if nobody had looked. From the first time on, an hour takes an hour, so
   * that what a busy machine takes is next to nothing. */
  const jump = async (hours, ...queries) => {
    bindings.DOMINIOS_PRISA = "1";
    const ms = Math.round(hours * 3_600_000);
    const back = (column, path) =>
      `${column}=json_set(${column},'$.${path}',json_extract(${column},'$.${path}')-${ms})`;
    await edit(
      `UPDATE town SET at=at-${ms}, ${back("mood", "siege.began")} WHERE id IN (SELECT town FROM sitio)`,
      `UPDATE campamento SET at=at-${ms}`,
      `UPDATE sitio SET due=due-${ms}, since=since-${ms}, until=max(0,until-${ms}), ${back("state", "seen")}`,
      ...queries
    );
  };
  /** Gives some orders while an hour takes an hour, and whoever is on the way
   * leaves only then, when something else has changed. */
  const before = async (orders, ...queries) => {
    bindings.DOMINIOS_PRISA = "1";
    await edit();
    await orders();
    bindings.DOMINIOS_PRISA = String(rush);
    const now = Date.now();
    await edit(
      `UPDATE march SET depart=${now}, arrive=${now}+(arrive-depart)/${rush}`,
      ...fresh(now, rush),
      ...queries
    );
  };
  const ask = async (n, order = { op: "estado" }, refused = undefined) => {
    const { data, status } = await world.play(n, order);
    if (order.op !== "estado") {
      note(n, JSON.stringify(order), status, data.error ?? "");
    }
    assert.equal(
      status,
      refused ? 409 : 200,
      JSON.stringify([order, data.error])
    );
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  /** Waits until something is so, as somebody sees it. The hours are about what
   * it should take. A busy machine has three times as many, and never less than
   * a minute: only what does not happen takes that long. */
  const until = async (n, isSo, hours = 30, order = undefined) => {
    let state;
    let last;
    const end = Date.now() + Math.max(60_000, 3 * hours * HOUR);
    while (Date.now() < end) {
      state = await ask(n, order);
      const now = brief(state);
      if (now !== last) {
        note(n, now);
        last = now;
      }
      if (isSo(state)) {
        return state;
      }
      await sleep(HOUR / 4);
    }
    return assert.fail(`It never happened: ${isSo} ${brief(state)}`);
  };
  for (const n of factions.keys()) {
    await ask(n);
  }
  await edit(
    "UPDATE player SET home=(SELECT coalesce(min(id),0) FROM town WHERE owner=player.id)",
    `UPDATE town SET at=${Date.now()}, riders=6, res='[150000,9000,9000,9000,9000]', mood='{"value":${loyal}}', herd=json_set(herd,'$.mules',300,'$.horses',30)`
  );
  /** Somebody camps around a town, with food for as long as it takes. The town
   * holds out for as long too, unless the test says something else. They get
   * there while an hour takes an hour, so nobody is hungry nor tired before. */
  const camp = async (n, order, ...queries) => {
    const pace = bindings.DOMINIOS_PRISA;
    bindings.DOMINIOS_PRISA = "1";
    await edit();
    await ask(n, order);
    const there = Date.now();
    await edit(
      `UPDATE march SET depart=depart+${there}-arrive, arrive=${there} WHERE id=(SELECT max(id) FROM march WHERE owner='persona-${n}')`
    );
    await until(n, (s) => s.cercos?.some((c) => c.camps.some((k) => k.mio)));
    bindings.DOMINIOS_PRISA = pace;
    await edit(...fresh(Date.now(), Number(pace)), FEED, steady(), ...queries);
    return (await ask(n)).cercos[0];
  };
  return {
    ask,
    before,
    camp,
    edit,
    heard,
    jump,
    peek: (...a) => world.ask(...a),
    until,
  };
}
/** Nobody rules a town any more, as when it rose and nobody went in. */
export const loose = (id) => {
  const [x, y] = PLACES[id - 1];
  const state = {
    closed: false,
    cover: 0,
    forage: 0,
    force: 0,
    need: 0,
    place: { host: null, x, y },
    told: [],
    worn: 0,
  };
  const until = Date.now() + 9e8;
  return [
    "INSERT INTO sitio (town,stage,since,until,due,state) VALUES (?1,'libre',?2,?3,?3,?4)",
    [id, Date.now(), until, JSON.stringify(state)],
  ];
};
export const march = (id, troops, more = {}) => ({
  kind: "ataque",
  op: "marchar",
  town: 1,
  troops,
  x: PLACES[id - 1][0],
  y: PLACES[id - 1][1],
  ...more,
});
export const besiege = (id, troops, more = {}) =>
  march(id, troops, { sitio: { hace: "sitiar" }, viveres: 6, ...more });
/** Answers the offer that somebody sees in a camp. */
export const reply = async (ask, n, camp, que = "aceptar") => {
  const camps = (await ask(n)).cercos.flatMap((c) => c.camps);
  const { oferta } = camps.find((c) => c.id === camp);
  return ask(n, { camp, oferta: oferta.id, op: "cerco", que });
};
/** An army that is about to get somewhere, whatever is on the way. */
export const arriving = (kind, from, to, troops, more = {}) => {
  const { hero = 0, loot = [0, 0, 0, 0, 0], owner, trip = {} } = more;
  const now = Date.now();
  return [
    "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,depart,arrive,play,name,trip) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,0,'',?13)",
    [
      `persona-${owner}`,
      kind,
      from,
      ...PLACES[to - 1],
      ...PLACES[from - 1],
      JSON.stringify(troops),
      hero,
      JSON.stringify(loot),
      now - 1000,
      now,
      JSON.stringify(trip),
    ],
  ];
};
export const told = (state, que) => state.reports.find((r) => r.que === que);
