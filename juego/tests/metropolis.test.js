import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LIQUOR, YERBA } from "../../reglas/generos.js";
import {
  CHANGE,
  GREAT,
  MULE_FAIR,
  timeOf,
  TIMES,
} from "../../reglas/metropolis.js";
import { rulebook } from "../src/game.js";
import { HORSE } from "../src/establo.js";
import { FIRST_WARE, WARE_KINDS } from "../src/generos.js";
import { metropolises } from "../src/metropolis.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const plain = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,:])/g, "$1")
    .trim();
const [CAPITAL, MENDOZA, SANTA_FE] = [1, 12, 2];
function board({
  carts = 3000,
  chapter = 0,
  draft = {},
  favor = {},
  has = 9000,
  help,
  lonja = [],
  over = false,
} = {}) {
  const t = {
    id: 1,
    levels: new Array(10).fill(3),
    name: "Villa <b>",
    region: { help },
    x: rule(22, CAPITAL, 0) + 4,
    y: rule(22, CAPITAL, 1),
  };
  const on = metropolises({
    carts: () => carts,
    draft,
    extra: () => 0,
    fleet: () => 3000,
    fmt: (n) => String(Math.floor(n)),
    goods: [],
    has: () => has,
    icon: () => "",
    loot: (list) => (list ?? []).join(),
    moved: () => "",
    name: (n) => `Ciudad ${n}`,
    over: () => over,
    passage: () => "",
    rule,
    safe: (text) => String(text).replaceAll("<", "&lt;"),
    side: (f) => `Bando ${f}`,
    span: (s) => `${s} s`,
    state: { metropolis: { chapter, favor, lonja } },
    tile: () => "",
    town: () => t,
    travel: () => 60,
    wares: ["Alimento", "Madera", "Oro", "Piedra", "Cueros"],
  });
  return { ...on, t };
}

test("Cada metrópoli se cuenta entera en todos los capítulos, sin decir lo que viene", () => {
  for (let chapter = 0; rule(74, chapter); chapter++) {
    const { card } = board({ chapter });
    for (const city of GREAT) {
      const html = card(city);
      assert.doesNotMatch(html, /undefined|NaN|\[object|—/, `${city}`);
      const told = TIMES.filter(([, why]) => html.includes(why));
      assert.equal(new Set(told.map(([, why]) => why)).size, 1, `${city}`);
    }
  }
  assert.equal(board().card(SANTA_FE), "");
});

test("La ficha dice qué compra, qué vende y a quién favorece", () => {
  const favor = { [CAPITAL]: { faction: 2, sums: [40, 0, 310, 0, 90] } };
  const text = plain(board({ favor }).card(CAPITAL));
  assert.match(text, /nadie la ataca ni la gobierna/);
  assert.match(text, /Vende.*Yerba.*Efectos.*Compra.*Aguardiente/);
  assert.match(text, /Bando 2, 310. Bando 4, 90. Bando 0, 40/);
  assert.match(plain(board().card(CAPITAL)), /De nadie/);
});

test("Dice cuánto ayuda al pueblo que está cerca", () => {
  const help = { city: CAPITAL, kind: CHANGE, most: 0.08, part: 0.044 };
  assert.match(
    plain(board({ help }).card(CAPITAL)),
    /está cerca. Cambiás en tu mercado con 4 % más. Con la mejor reputación, 8 %/,
  );
  assert.match(
    plain(board({ help }).card(MENDOZA)),
    /A 40 leguas en línea recta ya no llega/,
  );
});

test("En Salta la feria ayuda con dos cosas, cada una con lo suyo", () => {
  const SALTA = 8,
    chapter = 24;
  const most = rule(644, MULE_FAIR);
  const help = { city: SALTA, kind: MULE_FAIR, most, part: most / 2 };
  assert.match(
    plain(board({ chapter, help }).card(SALTA)),
    /mulas 13 % más baratas y te dan 8 % más de oro por lo que vendés. Con la mejor reputación, 25 % y 15 %/,
  );
  assert.match(
    plain(board({ chapter }).card(SALTA)),
    /comprás mulas 25 % más baratas y te dan 15 % más de oro/,
  );
});

test("Cerrada, no ofrece nada de lo que el servidor rechaza", () => {
  let shut = 0;
  for (let chapter = 0; rule(74, chapter); chapter++) {
    const on = board({ chapter, draft: { cuanto: 200 } });
    for (const city of GREAT) {
      const time = timeOf(rule, city, chapter),
        html = on.card(city);
      assert.equal(on.isShut(city), time.shut);
      assert.equal(on.hasDroves(city), time.droves);
      assert.equal(/Está cerrada/.test(plain(html)), time.shut);
      if (!time.shut) continue;
      shut++;
      assert.doesNotMatch(html, /data-form|<h3>(Vende|Compra)/);
      assert.ok(on.check(city));
    }
  }
  assert.ok(shut > 10, String(shut));
  const { summary, t } = board({ chapter: 20 });
  assert.match(plain(summary(t)), /Cerrada en estos años/);
  // Any other city is always open.
  assert.equal(board().isShut(SANTA_FE), false);
  assert.equal(board().hasDroves(SANTA_FE), true);
});

test("Dice quién no cuenta para el favor", () => {
  assert.match(
    plain(board().card(CAPITAL)),
    /desde 40 y sin contar a quien tiene protección de bienvenida/,
  );
});

test("No deja mandar lo que no se puede, y dice por qué", () => {
  const sell = (cuanto, more) =>
    board({ draft: { cuanto, trato: `v${LIQUOR}` }, ...more });
  assert.equal(sell(10).check(CAPITAL), "");
  assert.match(sell(0).check(CAPITAL), /Elegí cuánto/);
  assert.match(sell(301).check(CAPITAL), /te compran 300 más/);
  assert.match(sell(10, { has: 4 }).check(CAPITAL), /tenés 4/);
  assert.match(sell(10, { carts: 5 }).check(CAPITAL), /entran 5/);
  const gone = [{ buys: true, city: CAPITAL, left: 0, ware: LIQUOR }];
  assert.match(sell(10, { lonja: gone }).check(CAPITAL), /Por hoy/);
  assert.match(plain(sell(10, { over: true }).card(CAPITAL)), /terminó/);
});

test("La orden lleva lo que el servidor espera", () => {
  const { order, t } = board({ draft: { cuanto: 20, trato: `v${LIQUOR}` } });
  const [sent] = order(CAPITAL);
  assert.deepEqual(
    { ...sent, paga: undefined, paso: undefined },
    {
      city: CAPITAL,
      count: 20,
      op: "comerciar",
      paga: undefined,
      paso: undefined,
      town: t.id,
      ware: LIQUOR,
    },
  );
  // Plain goods are sold for gold.
  const [hides] = board({ draft: { cuanto: 200, trato: "o4" } }).order(CAPITAL);
  assert.equal(hides.oro, true);
  assert.equal(hides.give, 4);
});

test("En la guerra, Corrientes cambia yerba por caballos y mulas", () => {
  const CORRIENTES = 4,
    draft = { cuanto: 10, trato: `c${YERBA}` },
    buy = (more) => board({ chapter: 24, draft, ...more });
  const text = plain(buy().card(CORRIENTES));
  assert.match(text, /caballos y mulas.*oro cueros caballos mulas tasajo/);
  assert.doesNotMatch(
    plain(buy({ chapter: 23 }).card(CORRIENTES)),
    /caballos|mulas/,
  );
  draft.paga = HORSE;
  const horses = Math.ceil(
    (10 * rule(646, CORRIENTES, YERBA, 24, rule(202))) / rule(331, HORSE),
  );
  const html = plain(buy().card(CORRIENTES));
  assert.match(html, new RegExp(`Pagás ${horses} oro`));
  assert.equal(buy().order(CORRIENTES)[0].paga, HORSE);
  assert.match(
    buy({ has: horses - 1 }).check(CORRIENTES),
    new RegExp(`Hacen falta ${horses} caballos, y`),
  );
  // They walk: the carts only need room for the yerba.
  assert.equal(buy({ carts: 10 }).check(CORRIENTES), "");
  assert.match(buy({ carts: 9 }).check(CORRIENTES), /9/);
});

test("Junto al oficio dice quién paga más cerca", () => {
  const { buyers, summary, t } = board();
  assert.match(plain(buyers(t, LIQUOR)), /Dónde se vende cerca Ciudad 1/);
  assert.match(summary(t), /Villa &lt;b/);
  assert.equal(board({ chapter: 20 }).buyers(t, LIQUOR).includes("NaN"), false);
});

test("Los partes dicen qué se vendió y qué pasó con una ciudad gobernada", () => {
  const { detail, headline } = board();
  const load = new Array(FIRST_WARE + WARE_KINDS.length).fill(0);
  load[FIRST_WARE + LIQUOR] = 5;
  const sold = {
    gave: load,
    kind: "comercio",
    loot: [0, 0, 9],
    place: "<i>",
    stage: "trato",
  };
  assert.equal(headline(sold), "Vendiste géneros en &lt;i>");
  assert.match(headline({ ...sold, gave: [], loot: load }), /Compraste/);
  assert.match(headline({ ...sold, stage: "cambio" }), /cambiaron los tiempos/);
  const gone = { kind: "metropoli", left: "Salta", place: "Villa" };
  assert.match(headline(gone), /nadie la gobierna/);
  assert.match(plain(detail(gone)), /se mudó a Villa/);
});
