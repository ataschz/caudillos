import assert from "node:assert/strict";
import test from "node:test";
import { at, open, oldRow as row, town } from "./niebla.mjs";
import { rules, seat, ways } from "./past.mjs";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
const way = await ways();
const SIGHT = rule(53, 0, 0);
const CLOSE = rule(53, 3);
const MANGRULLO = 1;
const PUESTO = 2;

test("What nobody has seen is not in the answer", async (t) => {
  // The second one is out of sight, but near enough to be remembered.
  const [a, b, c, lost] = row(0, 14, 45, Math.floor(rule(49, 3, 1)) - 2);
  const [ax, ay] = a;
  const { ask, look, raw } = await open(t, {
    factions: [2, 3, 4, 2],
    haste: 3000,
    rows: [
      town(1, 0, a),
      town(2, 1, b),
      town(3, 2, c),
      town(4, 3, lost),
      // These left before there were roads, and arrive when they were going to.
      [
        "march",
        {
          arrive: Date.now() + 3_600_000,
          depart: Date.now() - 1000,
          fx: ax,
          fy: ay,
          hero: 0,
          kind: "refuerzo",
          loot: [0, 0, 0, 0, 0],
          name: "",
          origin: 1,
          owner: "persona-0",
          play: 0,
          troops: [1, 0, 0, 0],
          x: ax,
          y: ay,
        },
      ],
    ],
  });
  const hidden = (state) => {
    const text = JSON.stringify(state);
    for (const name of ["Persona2", "Persona3", "Pueblo 3", "Pueblo 4"]) {
      assert.ok(!text.includes(name), name);
    }
    // The numbers of their own loyalty may look like a place.
    const towns = state.towns?.map(({ loyalty: _, ...rest }) => rest);
    const plain = JSON.stringify({ ...state, towns });
    assert.ok(!plain.includes(String(c)), "not even the place");
    assert.ok(!text.includes(String(lost)));
  };
  let state = await look(0);
  hidden(state);
  assert.equal(at(state, a)[9], 0, "seen now");
  const old = at(state, b);
  assert.deepEqual([old[5], old[6]], ["Pueblo 2", "Persona1"]);
  assert.ok(old[9] > 0 && old[9] <= state.now, "seen some time ago");
  assert.deepEqual(state.map.sight, [[ax, ay, SIGHT]]);
  assert.equal(state.map.towns.filter((p) => p[3]).length, 36, "all cities");
  const [slow] = state.marches;
  assert.equal(slow.route, undefined);
  assert.ok(slow.arrive - state.now > 3_500_000);

  // Nothing can be learnt by asking.
  const attack = {
    hero: false,
    kind: "ataque",
    op: "marchar",
    play: false,
    town: 1,
    troops: [5, 0, 0],
  };
  const nobody = "Ahí no ves a nadie";
  await ask(0, { ...attack, x: c[0], y: c[1] }, nobody);
  await ask(0, { ...attack, x: c[0] + 1, y: c[1] }, nobody);
  const send = { op: "enviar", res: [10, 0, 0, 0, 0], town: 1 };
  const deal = { ask: 1, asked: 100, give: 0, given: 100, op: "ofrecer" };
  await ask(0, { ...send, to: 3 }, "otro asentamiento tuyo");
  await ask(0, { ...deal, to: 3, town: 1 }, "otro caudillo");
  await ask(0, { ...deal, to: 999, town: 1 }, "otro caudillo");

  // A friend offers something from far away: from whom, but not from where.
  await ask(3, { ...deal, town: 4 });
  state = await look(0);
  for (const offer of state.offers) {
    assert.deepEqual([offer.town, offer.x, offer.y], [0, null, null]);
    assert.ok(offer.far > 0);
  }

  hidden({ ...state, offers: [] });
  assert.equal(state.offers.length, 1);

  // Who has just arrived only knows where the cities are.
  const { data, status } = await raw("orden", {
    order: { mapa: true, op: "estado" },
    seat: { ...seat(9), id: "persona-9" },
  });
  assert.equal(status, 200);
  assert.ok(
    data.map.towns.every((p) => p[3] > 0 && p[6] === "" && p[9] === -1)
  );
  assert.ok(!JSON.stringify(data).includes("Persona0"));
});

test("A camp that was sacked is empty for everybody", async (t) => {
  const [a] = row(0);
  const camps = [];
  for (let y = 0; y < rule(23, 1); y++) {
    for (let x = 0; x < rule(23, 0); x++) {
      if (rule(15, x, y)) {
        camps.push([x, y, Math.hypot(x - a[0], y - a[1])]);
      }
    }
  }
  camps.sort((p, q) => p[2] - q[2]);
  const near = camps.find(([, , far]) => far <= SIGHT);
  const [gone, back, full] = camps.filter(([, , far]) => far > SIGHT + 5);
  const { ask, edit, look } = await open(t, {
    factions: [2, 3],
    haste: 1,
    rows: [town(1, 0, a), town(2, 1, [a[0] + 60, a[1]])],
  });
  const hour = 3_600_000;
  const sack = ([x, y], until) => [
    "INSERT INTO band (x,y,until) VALUES (?,?,?)",
    [x, y, until],
  ];
  await edit([
    sack(gone, Date.now() + hour),
    sack(back, Date.now() - hour),
    ...(near ? [sack(near, Date.now() + hour)] : []),
  ]);

  // In sight or not, and nothing about who did it.
  const empty = [gone, ...(near ? [near] : [])].map(([x, y]) => [x, y]).sort();
  for (const n of [0, 1]) {
    const { map } = await look(n);
    assert.deepEqual(map.cleared.sort(), empty);
  }
  const attack = {
    hero: false,
    kind: "ataque",
    op: "marchar",
    play: false,
    town: 1,
    troops: [5, 0, 0],
  };
  const refusal = "ya lo saquearon";
  await ask(0, { ...attack, x: gone[0], y: gone[1] }, refusal);
  if (near) {
    await ask(0, { ...attack, x: near[0], y: near[1] }, refusal);
  }
  let state = await ask(0, { ...attack, x: back[0], y: back[1] });
  assert.equal(state.marches.length, 1, "they came back");
  state = await ask(0, { ...attack, x: full[0], y: full[1] });
  assert.equal(state.marches.length, 2);
  assert.equal(state.towns[0].troops[0], 30, "only those two left");
});

test("Places are remembered as they were when somebody went by", async (t) => {
  const [a, b, c] = row(0, 30, 33);
  const { ask, edit, look, wait } = await open(t, {
    factions: [2, 3, 4],
    haste: 600,
    riders: 2,
    rows: [town(1, 0, a), town(2, 1, b), town(3, 2, [c[0] + 5, c[1]])],
  });
  let state = await look(0);
  assert.equal(at(state, b), undefined);
  assert.equal(state.riders, 2);

  // A chasqui goes, looks and tells when he is back.
  const go = { op: "chasqui", town: 1, x: b[0], y: b[1] };
  await ask(0, { ...go, x: a[0], y: a[1] }, "nada que ver");
  await ask(0, { ...go, x: a[0] + rule(59, 5) + 1 }, "demasiado lejos");
  state = await ask(0, go);
  assert.equal(state.riders, 1);
  await ask(0, go, "Ya hay un chasqui");
  const [ride] = state.marches;
  assert.equal(ride.kind, "chasqui");
  assert.deepEqual(ride.route.slice(0, 3), [...a, 0]);
  assert.deepEqual(ride.route.slice(-3), [...a, 10_000]);
  const { cost } = way(a, b);
  assert.equal(
    ride.arrive - ride.depart,
    2 * Math.round((cost * rule(12, 6, 2, 1) * 1000) / 600)
  );
  const middle = (ride.arrive + ride.depart) / 2;
  await sleep(middle - state.now + 100);
  assert.equal(at(await look(0), b), undefined, "he is still on his way");
  state = await wait(0, (s) => !s.marches.length);
  const seen = at(state, b);
  assert.deepEqual(seen.slice(3, 7), [0, 3, "Pueblo 2", "Persona1"]);
  assert.ok(Math.abs(seen[9] - middle) < 400, "when he was there");
  assert.equal(state.riders, 2);

  // It falls, and nobody goes to tell.
  await edit([
    "UPDATE town SET owner='persona-2', name='Otro nombre' WHERE id=2",
  ]);
  const later = await look(0);
  assert.deepEqual(at(later, b), seen);
  assert.ok(!JSON.stringify(later).includes("Otro nombre"));

  // The mail goes again and again, until told to stop.
  await ask(0, { ...go, correo: true });
  state = await wait(0, (s) => at(s, b)[6] === "Persona2");
  assert.equal(at(state, b)[5], "Otro nombre");
  const [next] = state.marches;
  assert.equal(next.mail, true);
  assert.ok(next.depart > state.now, "he rests before going again");
  state = await ask(0, { march: next.id, op: "volver" });
  assert.deepEqual(state.marches, []);
  // Halfway back is as far as it was.
  state = await ask(0, go);
  await sleep(300);
  state = await ask(0, { march: state.marches[0].id, op: "volver" });
  assert.equal(state.marches.length, 1);
  assert.ok(state.marches[0].arrive - state.now < 2000);
  await wait(0, (s) => !s.marches.length);

  // An empty cell is not remembered as a town.
  await edit(["DELETE FROM town WHERE id=2"]);
  assert.equal(at(await look(0), b)[5], "Otro nombre");
  await ask(0, go);
  state = await wait(0, (s) => !s.marches.length);
  assert.equal(at(state, b), undefined);
});

test("News of an army come with a chasqui or with the army", async (t) => {
  const [a, b, c] = row(0, 25, 50);
  const lone = [b[0], b[1] + 1];
  const { ask, edit, look, wait } = await open(t, {
    factions: [2, 3, 2],
    haste: 1500,
    riders: 1,
    rows: [town(1, 0, a), town(2, 0, c), town(3, 1, lone)],
  });
  await edit(["DELETE FROM known"]);
  assert.ok(Math.hypot(lone[0] - b[0], lone[1] - b[1]) <= CLOSE);
  const march = {
    hero: false,
    kind: "refuerzo",
    op: "marchar",
    play: false,
    town: 1,
    troops: [5, 0, 0],
    x: c[0],
    y: c[1],
  };
  let state = await ask(0, march);
  const { arrive } = state.marches[0];
  assert.equal(at(await look(0), lone), undefined);
  state = await wait(0, (s) => s.rides.length);
  assert.equal(at(state, lone), undefined, "somebody is riding with it");
  assert.equal(state.riders, 0);
  state = await wait(0, (s) => at(s, lone));
  assert.ok(state.now < arrive, "before the army");
  assert.equal(state.riders, 1);
  assert.deepEqual(state.rides, []);
  await wait(0, (s) => !s.marches.length);

  // Without chasquis they tell it themselves.
  await edit(["DELETE FROM known", "UPDATE town SET riders=0"]);
  state = await ask(0, march);
  const second = state.marches[0].arrive;
  state = await wait(0, (s) => at(s, lone));
  assert.ok(state.now >= second);
  assert.ok(at(state, lone)[9] < second, "but it was before");
});

test("A mangrullo sees while its people eat", async (t) => {
  const [a, b] = row(0, 20);
  // Any place with nobody and no bandits will do.
  const post = [4, 5, 6, 7, 8]
    .map((n) => [b[0], b[1] + n])
    .find((cell) => rule(13, ...cell) % 32 && !rule(15, ...cell));
  const { ask, edit, look, wait } = await open(t, {
    factions: [2, 3],
    haste: 3000,
    rows: [town(1, 0, a), town(2, 1, b, { troops: [200, 100, 50, 0] })],
  });
  await edit(["DELETE FROM known"]);
  const order = {
    food: 200,
    kind: "mangrullo",
    name: "Del Sauce",
    op: "levantar",
    town: 1,
    troops: [2, 0, 0],
    x: post[0],
    y: post[1],
  };
  await ask(0, { ...order, kind: "castillo" }, "No sabemos");
  await ask(0, { ...order, troops: [1, 0, 0] }, "entre 2 y");
  await ask(0, { ...order, troops: [20, 0, 0] }, "soldados");
  await ask(0, { ...order, food: 1 }, "víveres para un día");
  await ask(0, { ...order, x: a[0], y: a[1] }, "Ahí no hay lugar");
  let state = await ask(0, order);
  const [out] = state.marches;
  assert.equal(out.kind, "mangrullo");
  assert.deepEqual(state.limits.mangrullo, [1, 1]);
  assert.equal(state.towns[0].troops[0], 38);
  assert.equal(
    state.towns[0].carts,
    rule(21, 3) - 200 - rule(54, MANGRULLO, 1) - rule(54, MANGRULLO, 0)
  );
  await ask(0, { ...order, x: post[0] + 2 }, "No podés mantener otro");
  assert.equal(at(await look(0), b), undefined);
  state = await wait(0, (s) => s.posts.length);
  assert.equal(state.reports[0].kind, "levantado");
  const [tower] = state.posts;
  assert.deepEqual(
    [tower.name, tower.troops, tower.busy, tower.town],
    ["Del Sauce", [2, 0, 0], false, 1]
  );
  // Live, and with a wide view.
  assert.equal(at(state, b)[9], 0);
  assert.ok(
    state.map.sight.some(
      ([x, y, r]) => x === post[0] && y === post[1] && r === rule(53, MANGRULLO)
    )
  );
  await edit(["UPDATE town SET name='Con otro nombre' WHERE id=2"]);
  assert.equal(at(await look(0), b)[5], "Con otro nombre");

  // More provisions, once and every time.
  await ask(0, { food: 100, op: "abastecer", post: 99, town: 1 }, "no es tuyo");
  state = await ask(0, {
    food: 150,
    op: "abastecer",
    post: tower.id,
    repetir: true,
    town: 1,
  });
  assert.equal(state.posts[0].refill, 150);
  assert.equal(state.marches[0].kind, "abasto");
  // They can turn round, and go again.
  state = await ask(0, { march: state.marches[0].id, op: "volver" });
  assert.deepEqual(
    [state.marches[0].kind, state.marches[0].loot[0], state.marches[0].x],
    ["comercio", 150, a[0]]
  );
  await ask(
    0,
    { march: state.marches[0].id, op: "volver" },
    "Ya están volviendo"
  );
  assert.equal(state.posts[0].refill, 150);
  state = await ask(0, { food: 150, op: "abastecer", post: tower.id, town: 1 });
  const { food } = state.posts[0];
  state = await wait(0, (s) => !s.marches.length);
  assert.ok(state.posts[0].food > food + 100);
  // When they are about to run short somebody leaves on their own.
  await edit([
    ["UPDATE post SET food=5, at=?, due=?, warned=0", [Date.now(), Date.now()]],
  ]);
  state = await wait(0, (s) => s.posts[0].food > 100);
  assert.ok(!state.reports.some((r) => r.kind === "escasez"));

  // Without anything to eat they go home and the tower is left alone.
  await edit([
    [
      "UPDATE post SET food=2, at=?, due=?, warned=0, refill=0",
      [Date.now(), Date.now()],
    ],
  ]);
  state = await wait(0, (s) => s.reports.some((r) => r.kind === "abandono"));
  assert.ok(state.reports.some((r) => r.kind === "escasez"));
  assert.deepEqual(state.posts[0].troops, [0, 0, 0]);
  const blind = at(state, b);
  assert.ok(blind[9] > 0, "only remembered from now on");
  state = await wait(0, (s) => !s.marches.length);
  assert.equal(state.towns[0].troops[0], 40);

  // It costs nothing to go back to a tower that is still standing.
  const wood = state.towns[0].res[1];
  state = await ask(0, order);
  assert.ok(wood - state.towns[0].res[1] < 50);
  state = await wait(0, (s) => s.posts[0]?.troops[0] === 2);

  // It can be seen, attacked and burnt.
  await edit([
    [
      "UPDATE town SET levels=? WHERE id=2",
      [JSON.stringify([3, 1, 1, 1, 1, 0, 0, 3, 0, 3, ...new Array(7).fill(0)])],
    ],
  ]);
  state = await look(1);
  const target = state.map.posts.find((p) => p[2] === post[0]);
  assert.deepEqual(target.slice(1, 8), [
    MANGRULLO,
    ...post,
    2,
    "Del Sauce",
    "Persona0",
    0,
  ]);
  await ask(1, {
    hero: false,
    kind: "ataque",
    op: "marchar",
    play: false,
    town: 2,
    troops: [60, 30, 0],
    x: post[0],
    y: post[1],
  });
  state = await look(0);
  assert.equal(state.alarms.length, 1);
  assert.deepEqual(
    [state.alarms[0].place, state.alarms[0].user],
    ["Del Sauce", "Persona1"]
  );
  await wait(1, (s) =>
    s.reports.some((r) => r.kind === "batalla" && r.post === MANGRULLO && r.won)
  );
  state = await look(0);
  assert.deepEqual(state.posts, []);
  const [told] = state.reports;
  assert.deepEqual(
    [told.kind, told.side, told.won, told.place, told.post],
    ["batalla", 1, false, "Del Sauce", MANGRULLO]
  );

  // And taken down.
  state = await ask(0, order);
  state = await wait(0, (s) => s.posts.length);
  state = await ask(0, { op: "desarmar", post: state.posts[0].id });
  assert.deepEqual(state.posts, []);
  assert.equal(state.marches[0].kind, "vuelta");
});

test("Settlers find out on arrival, and threats do not tell where they come from", async (t) => {
  const [a, b] = row(0, 28);
  const { ask, edit, look, wait } = await open(t, {
    factions: [2, 3],
    haste: 3000,
    rows: [
      town(1, 0, a, { troops: [40, 20, 10, 1] }),
      town(2, 1, b, { troops: [200, 100, 50, 0] }),
    ],
  });
  await edit(["DELETE FROM known"]);
  const go = { kind: "fundar", name: "Nuevo", op: "marchar", town: 1 };
  let state = await ask(0, { ...go, x: b[0], y: b[1] });
  assert.equal(state.marches[0].kind, "fundar");
  state = await wait(0, (s) => s.reports.some((r) => r.kind === "ocupado"));
  assert.equal(state.towns.length, 1);
  state = await wait(0, (s) => !s.marches.length);
  assert.equal(state.towns[0].troops[3], 1, "nothing is lost");
  // They saw who was there.
  assert.equal(at(state, b)[6], "Persona1");
  await ask(0, { ...go, x: b[0], y: b[1] }, "Ahí no se puede fundar");

  await edit(["DELETE FROM known"]);
  const [ax, ay] = a;
  await edit([
    [
      "INSERT INTO known (owner,data) VALUES ('persona-1',?)",
      [
        JSON.stringify({
          news: [],
          posts: {},
          towns: {
            [`${ax},${ay}`]: {
              at: Date.now(),
              what: [1, ax, ay, 0, 2, "Pueblo 1", "Persona0", 12, 0],
            },
          },
        }),
      ],
    ],
  ]);
  await ask(1, {
    hero: false,
    kind: "ataque",
    op: "marchar",
    play: false,
    town: 2,
    troops: [5, 0, 0],
    x: ax,
    y: ay,
  });
  state = await look(0);
  const [threat] = state.threats;
  assert.equal(threat.user, "Persona1");
  assert.equal(threat.unseen, true);
  assert.deepEqual(
    [threat.from, threat.fx, threat.fy, threat.depart, threat.route],
    ["", ax, ay, 0, undefined]
  );
  assert.ok(!JSON.stringify(state).includes(String(b)));

  // When they get near they are on the map, and only then. On a busy machine
  // they may have got near already.
  const near = ([, x, y]) => Math.hypot(x - ax, y - ay) <= SIGHT + 0.01;
  assert.ok(state.map.armies.every(near));
  state = await wait(0, (s) => {
    assert.ok(s.map.armies.every(near));
    return s.map.armies.length;
  });
  const [army] = state.map.armies;
  assert.equal(army[7], "Persona1");
});

test("A chasqui takes new orders to an army", async (t) => {
  const [a, b, c] = row(0, 24, 25);
  const other = [c[0], c[1] + 5];
  const { ask, edit, look, wait } = await open(t, {
    factions: [2, 3, 4],
    haste: 1500,
    riders: 2,
    rows: [town(1, 0, a), town(2, 1, b), town(3, 2, other)],
  });
  const seen = (id, [x, y], who, faction) => [
    `${x},${y}`,
    {
      at: Date.now(),
      what: [id, x, y, 0, faction, `Pueblo ${id}`, who, 12, 0],
    },
  ];
  const known = {
    news: [],
    posts: {},
    towns: Object.fromEntries([
      seen(2, b, "Persona1", 3),
      seen(3, other, "Persona2", 4),
    ]),
  };
  await edit([
    "DELETE FROM known",
    [
      "INSERT INTO known (owner,data) VALUES ('persona-0',?)",
      [JSON.stringify(known)],
    ],
  ]);
  let state = await ask(0, {
    // With only what they need to get there they could not turn.
    demas: true,
    hero: false,
    kind: "ataque",
    op: "marchar",
    play: false,
    town: 1,
    troops: [20, 0, 0],
    x: b[0],
    y: b[1],
  });
  const [army] = state.marches;
  const turn = { march: army.id, op: "desviar", x: other[0], y: other[1] };
  await ask(1, turn, "ya llegó");
  await ask(0, { ...turn, x: b[0], y: b[1] }, "Ya van para ahí");
  await ask(0, { ...turn, x: a[0], y: a[1] + 3 }, "Ahí no");
  state = await ask(0, turn);
  assert.equal(state.riders, 1, "somebody rides after them");
  const bearer = state.marches.find((m) => m.kind === "chasqui");
  assert.deepEqual(bearer.orden, { to: "Pueblo 3", x: other[0], y: other[1] });
  let sent = state.marches.find((m) => m.id === army.id);
  assert.deepEqual([sent.x, sent.y], b, "they do not know yet");
  assert.equal(sent.word.to, "Pueblo 3");
  assert.ok(sent.word.at > state.now && sent.word.at < army.arrive);
  await ask(0, turn, "otra orden");
  state = await wait(0, (s) => !s.marches.find((m) => m.id === army.id)?.word);
  sent = state.marches.find((m) => m.id === army.id);
  assert.deepEqual([sent.x, sent.y], other);
  assert.deepEqual(sent.route.slice(-3), [...other, 10_000]);
  assert.equal(sent.depart, army.depart);
  state = await wait(0, (s) => s.reports.some((r) => r.kind === "batalla"));
  assert.equal(
    state.reports.find((r) => r.kind === "batalla").place,
    "Pueblo 3"
  );
  assert.equal(at(await look(0), b)[6], "Persona1");
});

/** Five minutes later. */
const ALONG = "UPDATE march SET depart=depart-300000, arrive=arrive-300000";
/** Some time later, also for the orders that are on their way. */
const later = (ms) => [
  `UPDATE march SET depart=depart-?1, arrive=arrive-?1,
   trip=iif(json_extract(trip,'$.word') IS NULL, trip, json_set(trip,'$.word.at',json_extract(trip,'$.word.at')-?1))`,
  [ms],
];

test("The order goes back with whoever was taking it", async (t) => {
  const [a, b, c] = row(0, 24, 25);
  const other = [c[0], c[1] + 5];
  const { ask, edit, look, wait } = await open(t, {
    factions: [2, 3, 4],
    haste: 4,
    riders: 3,
    rows: [town(1, 0, a), town(2, 1, b), town(3, 2, other)],
  });
  const seen = (id, [x, y], who, faction) => [
    `${x},${y}`,
    {
      at: Date.now(),
      what: [id, x, y, 0, faction, `Pueblo ${id}`, who, 12, 0],
    },
  ];
  const towns = Object.fromEntries([
    seen(2, b, "Persona1", 3),
    seen(3, other, "Persona2", 4),
  ]);
  await edit([
    "DELETE FROM known",
    [
      "INSERT INTO known (owner,data) VALUES ('persona-0',?)",
      [JSON.stringify({ news: [], posts: {}, towns })],
    ],
  ]);
  const attack = {
    demas: true,
    hero: false,
    kind: "ataque",
    op: "marchar",
    play: false,
    town: 1,
    troops: [10, 0, 0],
    x: b[0],
    y: b[1],
  };
  await ask(0, attack);
  await ask(0, attack);
  await edit([ALONG]);
  let state = await look(0);
  const [one, two] = state.marches.map((m) => m.id);
  const turn = (march) => ({ march, op: "desviar", x: other[0], y: other[1] });
  const find = (id) => state.marches.find((m) => m.id === id);
  const bearers = () => state.marches.filter((m) => m.orden);
  const back = (march) => ({ march, op: "volver" });

  // Two orders for the same place: each one goes back with its own chasqui.
  state = await ask(0, turn(one));
  const [first] = bearers();
  state = await ask(0, turn(two));
  const second = bearers().find((m) => m.id !== first.id);
  await ask(1, back(first.id), "no es tuya");
  // Far enough from home for the way back to last as long as the test does.
  await edit([later(60_000)]);
  state = await ask(0, back(first.id));
  assert.equal(find(one).word, undefined, "nobody tells them anything");
  assert.deepEqual([find(one).x, find(one).y], b);
  assert.equal(find(two).word.to, "Pueblo 3", "the other order goes on");
  assert.deepEqual(
    bearers().map((m) => m.id),
    [second.id]
  );
  // Once is enough.
  const called = state.marches.find(
    (m) => m.kind === "chasqui" && m.x === m.fx && m.y === m.fy
  );
  await ask(0, back(called.id), "Ya está volviendo");

  // And another one can take a new order, which is not of the first.
  state = await ask(0, turn(one));
  assert.equal(find(one).word.to, "Pueblo 3");
  await ask(0, back(called.id), "Ya está volviendo");
  assert.equal(
    (await look(0)).marches.find((m) => m.id === one).word.to,
    "Pueblo 3"
  );

  // One that left before orders knew whose they were. He would get there at the
  // very moment of the other order, but that one already has its own chasqui.
  await edit([
    [
      "UPDATE march SET arrive=?-depart, trip=json_remove(trip,'$.bid.march') WHERE id=?",
      [2 * find(one).word.at, second.id],
    ],
  ]);
  state = await ask(0, back(second.id));
  assert.equal(find(two).word, undefined);
  assert.equal(find(one).word.to, "Pueblo 3");

  // Too late: the army has the order, or is about to.
  const [third] = bearers();
  const { arrive, depart } = third;
  await edit([later(Math.ceil((arrive + depart) / 2 - Date.now()))]);
  await ask(0, back(third.id), "Ya está volviendo");
  state = await wait(0, (s) => !s.marches.find((m) => m.id === one)?.word);
  assert.deepEqual([find(one).x, find(one).y], other, "they were told");
});

test("Calling back the bearer of an order to nobody does no harm", async (t) => {
  const [a, b] = row(0, 24);
  const { ask, edit } = await open(t, {
    factions: [2, 3],
    haste: 4,
    riders: 2,
    rows: [town(1, 0, a), town(2, 1, b)],
  });
  await edit([
    "DELETE FROM known",
    "UPDATE player SET shield=0",
    [
      "INSERT INTO known (owner,data) VALUES ('persona-0',?)",
      [
        JSON.stringify({
          news: [],
          posts: {},
          towns: Object.fromEntries(
            [b, [b[0], b[1] + 5]].map(([x, y], n) => [
              `${x},${y}`,
              {
                at: Date.now(),
                what: [n + 2, x, y, 0, 3, "Un pueblo", "Persona1", 12, 0],
              },
            ])
          ),
        }),
      ],
    ],
  ]);
  let state = await ask(0, {
    demas: true,
    hero: false,
    kind: "ataque",
    op: "marchar",
    play: false,
    town: 1,
    troops: [10, 0, 0],
    x: b[0],
    y: b[1],
  });
  const [army] = state.marches;
  await edit([ALONG]);
  state = await ask(0, {
    march: army.id,
    op: "desviar",
    x: b[0],
    y: b[1] + 5,
  });
  const bearer = state.marches.find((m) => m.orden);
  // They were called back in the meantime, so nobody waits for the order.
  await ask(0, { march: army.id, op: "volver" });
  state = await ask(0, { march: bearer.id, op: "volver" });
  assert.deepEqual(state.marches.map((m) => m.kind).sort(), [
    "chasqui",
    "vuelta",
  ]);
  assert.ok(state.marches.every((m) => !(m.word || m.orden)));
  assert.equal(state.riders, 1, "he is still on his way home");
});

test("Whoever leaves is forgotten by everybody", async (t) => {
  const [a, b] = row(0, 14);
  const { look, raw } = await open(t, {
    factions: [2, 3],
    haste: 1,
    rows: [town(1, 0, a), town(2, 1, b)],
  });
  assert.equal(at(await look(0), b)[6], "Persona1");
  assert.equal((await raw("olvidar", { id: "persona-1" })).status, 200);
  assert.ok(!JSON.stringify(await look(0)).includes("Persona1"));
  const { data } = await raw("respaldo");
  assert.ok(!JSON.stringify(data).includes("Persona1"));
});

test("Only from a mangrullo can an army be counted", async (t) => {
  const [a, b] = row(0, 6);
  const post = (kind) => [
    "INSERT INTO post (id,owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules) VALUES (1,'persona-0',?,?,?,'El Alto',1,'[8,0,0]',900,?,?,0,0,'null')",
    [kind, a[0], a[1] + 4, Date.now(), Date.now() + 3_600_000],
  ];
  const { edit, look, ask } = await open(t, {
    factions: [2, 3],
    haste: 10,
    rows: [town(1, 0, a), town(2, 1, b)],
  });
  const attack = (x, y) => ({
    hero: false,
    kind: "ataque",
    op: "marchar",
    play: false,
    town: 2,
    troops: [20, 5, 0],
    x,
    y,
  });
  await edit([post(PUESTO)]);
  await ask(1, attack(...a));
  await ask(1, attack(a[0], a[1] + 4));
  let state = await look(0);
  // They see them come, and who they are, but not how many.
  assert.deepEqual(
    state.map.armies.map((m) => m[8]),
    [null, null]
  );
  assert.deepEqual(
    [state.threats[0].size, state.alarms[0].size, state.alarms[0].user],
    [null, null, "Persona1"]
  );
  // With a mangrullo in the town, on the road too.
  await edit([
    [
      "UPDATE town SET levels=? WHERE id=1",
      [JSON.stringify([3, 1, 1, 1, 1, 0, 0, 0, 1, 3])],
    ],
  ]);
  state = await look(0);
  assert.deepEqual(
    state.map.armies.map((m) => m[8]),
    [25, 25]
  );
  assert.deepEqual([state.threats[0].size, state.alarms[0].size], [25, 25]);
  // Where there are no soldiers there is no number.
  await edit(["UPDATE town SET riders=1 WHERE id=2"]);
  await edit([
    [
      `INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip)
       SELECT owner,'chasqui',origin,x,y,fx,fy,'[0,0,0,0]',0,loot,'',0,depart,arrive,json_object('route',json_extract(trip,'$.route')) FROM march LIMIT 1`,
      [],
    ],
  ]);
  const crowd = (await look(0)).map.armies;
  assert.deepEqual(crowd.map((m) => m[8]).sort(), [25, 25, null]);
  await edit(["DELETE FROM march WHERE kind='chasqui'"]);
  // And the one on the map counts those who go after it.
  await edit([
    "UPDATE town SET levels='[3,1,1,1,1,0,0,0,0,3]' WHERE id=1",
    "DELETE FROM post",
    post(MANGRULLO),
  ]);
  state = await look(0);
  assert.equal(state.alarms[0].size, 25);
  assert.deepEqual(
    state.map.armies.map((m) => m[8]),
    [25, 25]
  );
  // So does the warning for a town that has none, from the one on the map.
  assert.equal(state.threats[0].size, 25);
  // With nobody in it, or too far away to see them, there is no number.
  await edit(["UPDATE post SET troops='[0,0,0]'"]);
  assert.equal((await look(0)).threats[0].size, null);
  await edit(["UPDATE post SET troops='[8,0,0]', y=y+30"]);
  state = await look(0);
  assert.deepEqual(
    state.map.armies.map((m) => m[8]),
    [null, null]
  );
  assert.equal(state.threats[0].size, null);
});
