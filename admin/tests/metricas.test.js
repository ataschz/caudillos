import { test } from "node:test";
import assert from "node:assert/strict";
import { curve, onlinePage } from "../src/enlinea.js";
import {
  calendar,
  ceiling,
  lapse,
  played,
  versus,
  weekly,
} from "../src/graficos.js";
import { gone, playersPage, ranking, sheetPage } from "../src/jugadores.js";
import {
  causes,
  funnelPage,
  growthPage,
  healthPage,
  leak,
  originsPage,
  returned,
} from "../src/metricas.js";
import { density, weeks, worldPage } from "../src/mundo.js";

const STEPS = ["cuenta", "caudillo", "pueblo", "obra", "tropa", "ataque"],
  road = (...n) => ({
    back: { due: 0, n: 0 },
    steps: STEPS.map((step, i) => ({ step, n: n[i] ?? 0 })),
  });
const blank = {
  now: Date.parse("2026-12-26T15:00:00Z"),
  today: "2026-12-26",
  month: "2026-11-27",
  start: "2026-10-28",
  ages: [],
  chat: [],
  cohorts: [],
  days: [],
  errors: [],
  faults: { n: null, prior: null },
  funnel: { month: road(), week: road() },
  graphics: [],
  machines: [],
  origins: [],
  people: {
    accounts: 0,
    apart: 0,
    day: 0,
    month: 0,
    monthBefore: 0,
    since: null,
    today: 0,
    week: 0,
    weekBefore: 0,
    yesterday: 0,
  },
  pings: [],
  speed: [],
  tallies: [],
  world: {
    annals: [],
    built: [],
    cells: [],
    cities: [],
    factions: [0, 1, 2, 3, 4].map((faction) => ({
      faction,
      battles: 0,
      cities: 0,
      players: 0,
      size: 0,
      towns: 0,
      troops: 0,
      wins: 0,
    })),
    live: { battles: 0, droughts: 0, marches: 0, offers: 0 },
    rulers: 0,
    since: null,
  },
};
const whole = (m) =>
  [growthPage, funnelPage, worldPage, originsPage, healthPage]
    .map((write) => write(m))
    .join("");
const clean = (html) =>
  assert.ok(
    !/NaN|undefined|Infinity|Invalid/.test(html),
    html.match(/.{60}(NaN|undefined|Infinity|Invalid).{40}/s)?.[0],
  );
const plain = (html) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

test("El calendario incluye los días en que no entró nadie", () => {
  const days = calendar(
    "2026-12-30",
    "2027-01-02",
    [{ day: "2026-12-31", active: 3 }],
    { active: 0 },
  );
  assert.deepEqual(
    days.map((d) => [d.day, d.active]),
    [
      ["2026-12-30", 0],
      ["2026-12-31", 3],
      ["2027-01-01", 0],
      ["2027-01-02", 0],
    ],
  );
});

test("La escala llega siempre a un número redondo", () => {
  assert.deepEqual(
    [0, 3, 5, 9, 11, 37, 41, 100, 1001].map(ceiling),
    [4, 4, 6, 10, 12, 40, 60, 100, 1200],
  );
});

test("El tiempo se lee en horas y en días", () => {
  assert.deepEqual([45, 60, 95, 6010].map(played), [
    "45 min",
    "1 h",
    "1 h 35 min",
    "100 h",
  ]);
  assert.deepEqual([20_000, 5_400_000, 86_400_000 * 2.9].map(lapse), [
    "1 min",
    "1 h",
    "2 días",
  ]);
});

test("Solo se compara con un período que se contó entero", () => {
  const m = { today: "2026-12-26" };
  // The week before began on the 13th; counting since the 20th it takes
  // another week for it to be whole.
  assert.equal(
    weekly(9, 4, m, "2026-12-20"),
    "se podrá comparar desde el 2 ene",
  );
  assert.equal(
    plain(weekly(9, 4, m, "2026-12-13")),
    "+5 contra 4 en los 7 días anteriores",
  );
  assert.equal(
    plain(weekly(30, 40, m, "2026-12-01")),
    "−25 % contra 40 en los 7 días anteriores",
  );
  const never = versus(1, 0, { first: null, from: "2026-12-13", ...m });
  assert.equal(never, "se podrá comparar desde el 8 ene");
});

test("Sin datos cada parte dice qué falta, y nunca un cero inventado", () => {
  const page = whole(blank);
  clean(page);
  const text = plain(page);
  for (const said of [
    "primer día que se mide",
    "Todavía no se registró nadie",
    "Todavía no hubo ninguna",
    "Quién ganó se cuenta desde el 26 dic",
    "Se cuenta desde el 26 dic. Todavía no hay nada",
    "Todavía nadie dio órdenes",
    "Todavía no llegó nadie por un link",
    "Se cuenta desde esta versión del juego",
  ])
    assert.ok(text.includes(said), said);
  assert.ok(!text.includes("contra 0"));
});

test("El regreso espera a que termine el día", () => {
  const list = [
    { day: "2026-12-25", n: 4, d1: 3, d3: 0, d7: 0 },
    { day: "2026-12-24", n: 10, d1: 4, d3: 0, d7: 0 },
    { day: "2026-12-18", n: 6, d1: 2, d3: 3, d7: 1 },
  ];
  assert.deepEqual(returned(list, "2026-12-26", 1), { n: 16, back: 6 });
  assert.deepEqual(returned(list, "2026-12-26", 3), { n: 6, back: 3 });
  assert.deepEqual(returned(list, "2026-12-26", 7), { n: 6, back: 1 });
  const page = growthPage({ ...blank, cohorts: list });
  clean(page);
  assert.ok(plain(page).includes("38 % 6 de 16"));
});

test("El embudo señala dónde se pierde más gente", () => {
  const { steps } = road(100, 90, 85, 40, 30, 32);
  assert.deepEqual(leak(steps), { lost: 45, of: 85, step: "obra" });
  assert.equal(leak(road(5, 5, 5, 5, 5, 5).steps), null);
  const text = plain(
    funnelPage({
      ...blank,
      funnel: {
        month: { back: { due: 80, n: 20 }, steps },
        week: road(),
      },
    }),
  );
  assert.ok(text.includes("45 de 85 no levantan ninguna obra"));
  assert.ok(text.includes("20 de 80 (25 %)"));
  assert.ok(text.includes("Nadie se registró en estos días"));
  // More people attacking than training is not a loss.
  assert.ok(!text.includes("-2"));
});

test("Cada link muestra cuántos llegan, se registran y siguen", () => {
  const page = originsPage({
    origins: [
      { link: "x-video", came: 40, joined: 10, due: 8, stayed: 2 },
      { link: "reddit", came: 3, joined: 1, due: 0, stayed: 0 },
      { link: "<b>", came: 1, joined: 0, due: 0, stayed: 0 },
      { link: "", came: 0, joined: 5, due: 5, stayed: 1 },
    ],
  });
  assert.ok(page.includes("<td>10 · 25 %</td><td>2 de 8 · 25 %</td>"));
  assert.ok(page.includes("<td>faltan días</td>"));
  assert.ok(page.includes("<td>Sin link</td><td>–</td><td>5</td>"));
  assert.ok(page.includes("<td>&lt;b&gt;</td>"));
  clean(page);
});

test("En línea separa a los jugadores de las cuentas de prueba", () => {
  const at = Math.floor(blank.now / 300_000) * 300_000,
    guest = {
      apart: 0,
      began: blank.now - 1_500_000,
      faction: 2,
      last: blank.now,
      mobile: 1,
      name: "Ana",
      where: "mapa",
    };
  const data = {
    now: blank.now,
    span: 3,
    crowd: [
      { at: at - 600_000, n: 6, phones: 2 },
      { at, n: 1, phones: 1 },
    ],
    peak: { since: at - 600_000, at: at - 600_000, n: 6 },
    people: [
      { ...guest, name: "Prueba", apart: 1, where: "" },
      guest,
      { ...guest, name: "<i>", faction: -1, where: "", began: null, mobile: 0 },
    ],
  };
  const page = onlinePage(data),
    text = plain(page);
  clean(page);
  assert.ok(page.includes("<b>2</b><h2>en línea ahora</h2>"));
  assert.ok(text.includes("Pico de hoy: 6 a las 11:50"));
  assert.ok(text.includes("No suma 1 cuenta tuya o de prueba"));
  assert.ok(text.includes("Mirando el mapaCelular · desde hace 25 min"));
  assert.ok(text.includes("Todavía sin caudilloComputadora"));
  assert.ok(page.includes("&lt;i&gt;") && !page.includes("<i>"));
  // What is missing before the first count was not counted; between two, nobody.
  const line = curve(data.crowd, data.now, data.peak.since);
  assert.equal(line.filter(Boolean).length, 3);
  assert.deepEqual(
    line.slice(-3).map((c) => c.n),
    [6, 0, 1],
  );
  const nobody = onlinePage({ ...data, people: [], crowd: [], peak: null });
  clean(nobody);
  assert.ok(plain(nobody).includes("Hoy todavía no entró nadie"));
});

const someone = (name, last, days, more) => ({
  apart: 0,
  battles: 0,
  born: "2026-12-10",
  cities: 0,
  days,
  faction: 1,
  last: blank.now - last * 86_400_000,
  link: "",
  mobile: 0,
  name,
  size: 0,
  towns: 1,
  wins: 0,
  ...more,
});
const folk = {
  month: blank.month,
  now: blank.now,
  since: "2026-12-26",
  today: blank.today,
  players: [
    someone("Poco", 0, [["2026-12-26", 200, 5]]),
    someone("Mucho", 0.1, [
      ["2026-12-26", 30, 9],
      ["2026-12-25", 40, 1],
    ]),
    someone("Viejo", 9, [
      ["2026-12-17", 90, 3],
      ["2026-12-16", 60, 3],
    ]),
    someone("Paso", 9, [["2026-12-17", 5, 0]]),
    someone(
      "Mia",
      0,
      [
        ["2026-12-26", 500, 90],
        ["2026-12-25", 500, 90],
        ["2026-12-24", 500, 90],
      ],
      { apart: 1 },
    ),
  ],
};
test("Los más activos se ordenan por días y después por tiempo", () => {
  const names = (view) => ranking(folk, view).map((p) => p.name);
  assert.deepEqual(names({ span: 7 }), ["Mucho", "Poco", "Mia"]);
  assert.deepEqual(names({ span: 1 }), ["Poco", "Mucho", "Mia"]);
  assert.deepEqual(names({ span: 30, sort: "minutes" }), [
    "Poco",
    "Viejo",
    "Mucho",
    "Paso",
    "Mia",
  ]);
  assert.deepEqual(names({ span: 7, sort: "name", up: true }), [
    "Mucho",
    "Poco",
    "Mia",
  ]);
  assert.deepEqual(names({ span: 30, q: " vIe" }), ["Viejo"]);
  assert.deepEqual(
    gone(folk).map((p) => p.name),
    ["Viejo"],
  );
  const view = { span: 7, sort: "days", q: "", who: "Mucho" };
  const page = playersPage(folk, view);
  clean(page);
  assert.ok(page.includes('id="ficha"'));
  clean(playersPage({ ...folk, players: [] }, view));
});

test("La ficha entiende los pueblos de diez y de dieciséis lugares", () => {
  const more = {
    player: {
      name: "Mucho",
      apart: 0,
      staff: 0,
      chief: { faction: 1, name: "Ana Paz", shield: 0 },
      towns: [
        {
          city: false,
          name: "<Sur>",
          res: [1, 2, 3, 4, 5, 6],
          troops: [3, 1],
          works: [
            [0, 2],
            [1, 3],
            [1, 5],
            [10, 1],
            [77, 1],
          ],
        },
      ],
    },
  };
  const page = sheetPage(folk.players[1], more, folk, true),
    text = plain(page);
  clean(page);
  assert.ok(text.includes("Chacra 3 y 5, Vaquería 1, Obra 77 1"));
  assert.ok(text.includes("Cueros 5 · Bien 5 6"));
  assert.ok(text.includes("12 niveles de obra"));
  assert.ok(page.includes("&lt;Sur&gt;") && !page.includes("<Sur>"));
  assert.ok(page.includes('data-admin="dar"') && !text.includes("@todos"));
  const boss = sheetPage(
    undefined,
    { player: { ...more.player, admin: 1 } },
    folk,
    true,
  );
  assert.ok(boss.includes('data-admin="quitar"') && boss.includes("@todos"));
  clean(sheetPage(undefined, more, folk));
  clean(sheetPage(undefined, { player: null }, folk));
});

test("El país se cuenta por semana y se agrupa en el mapa", () => {
  const annals = [
    { day: "2026-12-26", what: "conquista", n: 2 },
    { day: "2026-12-20", what: "conquista", n: 1 },
    { day: "2026-12-19", what: "conquista", n: 5 },
    { day: "2026-12-12", what: "conquista", n: 9 },
    { day: "2026-12-26", what: "batalla:sola", n: 3 },
    { day: "2026-12-26", what: "batalla:dirigida", n: 1 },
    { day: "2026-12-26", what: "pelea:malon:defensa", n: 3 },
    { day: "2026-12-26", what: "pelea:malon:ataque", n: 1 },
    { day: "2026-12-26", what: "entra:4", n: 1000 },
    { day: "2026-12-26", what: "gasta:4", n: 250 },
    { day: "2026-12-26", what: "gasta:7", n: 1 },
    { day: "2026-12-26", what: "trato:cerrado", n: 4 },
  ];
  assert.deepEqual(weeks(annals, "2026-12-26", "conquista"), [3, 5]);
  const [first] = density([
    [100, 100, 1],
    [101, 102, 1],
    [150, 90, 0],
  ]);
  assert.deepEqual([first.n, first.by], [2, [0, 2, 0, 0, 0]]);
  const page = worldPage({
      ...blank,
      ages: [{ from: 31, size: 40, towns: 2 }],
      chat: [
        { day: "2026-12-26", kind: "m", n: 7, people: 3 },
        { day: "2026-12-26", kind: "g", n: 4, people: 2 },
      ],
      tallies: [
        { what: "orden:marchar", n: 1200, prior: 0 },
        { what: "orden:rara", n: 1, prior: 0 },
      ],
      world: {
        ...blank.world,
        annals,
        built: [{ work: 10, sum: 6, towns: 2, works: 3 }],
        cells: [[100, 100, 1]],
        cities: [["Rosario", -1, 120, 140]],
        factions: blank.world.factions.map((f) =>
          f.faction === 1 ? { ...f, players: 2, towns: 4, size: 40 } : f,
        ),
        since: "2026-12-26",
      },
    }),
    text = plain(page);
  clean(page);
  for (const said of [
    "75 % el pueblo resiste, 3 de 4",
    "Cueros1.000250se gasta el 25 %",
    "Bien 7",
    "Vaquería50 % nivel 2,0",
    "31 días o más20,0",
    "Marchar1.200",
    "rara1",
    "Tratos cerrados4",
    "11 mensajes en 7 días",
  ])
    assert.ok(text.includes(said), said);
});

test("Los errores se juntan por causa, y los de afuera no tapan los del juego", () => {
  const last = blank.now - 60_000,
    errors = [
      ["No se pudo conectar. Revisá tu conexión y volvé a intentarlo.", 38],
      ["unreachable", 19],
      ["Script error.", 17],
      ["Load failed", 9],
      ["undefined is not an object (evaluating 'l.levels')", 8],
      ["Failed to fetch", 6],
      ["Unreachable code should not be executed (evaluating 't(o,K2)')", 4],
      ["Cannot read properties of undefined (reading 'levels')", 3],
      ["WebAssembly.Instance is disallowed on the main thread", 9],
      ["An error occured reading the Blob argument to createImageBitmap", 5],
      ["Algo nuevo", 1],
    ].map(([text, n]) => ({ text, n, last })),
    traces = [
      {
        text: "unreachable",
        version: "2026-12-29 15:00 UTC",
        scene: "pueblo",
        spot: "reglas 212 < <b>.js:1:20",
        browser: "Chrome en celular",
        n: 4,
        last,
      },
    ],
    groups = causes(errors, traces),
    of = (name) => groups.find((g) => g.name === name);
  assert.equal(of("La conexión se cortó").n, 53);
  assert.equal(of("Las reglas se cortaron").n, 23);
  assert.equal(of("Las reglas se cortaron").traces.length, 1);
  assert.equal(of("Faltaba un dato").n, 11);
  assert.equal(of("El navegador no dejó arrancar las reglas").n, 9);
  assert.equal(of("Una imagen no cargó").n, 5);
  assert.equal(of("Otros").n, 1);
  // Nothing is left out of the count.
  assert.equal(
    groups.reduce((n, g) => n + g.n, 0),
    errors.reduce((n, e) => n + e.n, 0),
  );
  const page = healthPage({
      ...blank,
      errors,
      traces,
      faults: { n: 119, prior: 0 },
    }),
    text = plain(page);
  clean(page.replace(/undefined is not|of undefined/g, ""));
  assert.ok(text.includes("Del juego: 49"));
  assert.ok(text.includes("De la conexión o de afuera: 70"));
  assert.ok(text.includes("2026-12-29 15:00 UTC · Chrome en celular"));
  assert.ok(!page.includes("<b>.js"));
});

test("Lo que escriben otros nunca entra como HTML", () => {
  const page = healthPage({
    ...blank,
    errors: [{ text: "<img onerror=x>", n: 2, last: blank.now - 7_200_000 }],
    faults: { n: 2, prior: 0 },
    machines: [{ name: "<script>", fps: 20, cap: 60 }],
    speed: [
      { name: "pueblo:1", n: 5, fps: 50, cap: 60, low: 30, slow: 1 },
      { name: "<b>", n: 5, fps: 50, cap: 60, low: 30, slow: 1 },
    ],
    graphics: [{ name: "1", n: 5 }],
  });
  clean(page);
  assert.ok(page.includes("hace 2 h"));
  assert.ok(!/<img|<script|<b>&|<b><\/td/.test(page));
});
