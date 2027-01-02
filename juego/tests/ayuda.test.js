// The answers to what people ask the most. Their numbers come from the rules,
// and what is said in words is compared here with what the rules do.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ask, points } from "../src/ayuda.js";
import { formerStops, stopAt, stops } from "../src/caminos.js";
import { rulebook } from "../src/game.js";
import { scoreSheet } from "../src/marcador.js";
import { NATIONS, raids } from "../src/naciones.js";
import { household } from "../src/poblacion.js";
import { outposts, PUESTO } from "../src/puestos.js";
import { NOBODY_YET, respect } from "../src/respeto.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const words = (html) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,:])/g, "$1");
const fmt = (n) => new Intl.NumberFormat("es-AR").format(Math.floor(n));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** The answer to a question, as it is read. */
function answer(html, question) {
  const [, body] = html.split(`<summary>${question}</summary>`);
  assert(body, question);
  const text = words(body.split("</details>")[0]);
  assert.doesNotMatch(text, /undefined|NaN|Infinity|[—–]/);
  return text;
}
const base = {
  clockTag: () => "",
  draft: {},
  fmt,
  now: () => 1000,
  pace: () => 1,
  plural,
  rule,
  safe: (s) => s,
  span: (s) => `${s / 3600} horas`,
  tile: () => "",
};

test("Una pregunta queda abierta como la dejaron", () => {
  assert.match(ask("¿Qué?", "Eso"), /^<details class="tuck ask"><summary>/);
  const own = { key: "a", draft: { a: true } };
  assert.match(ask("¿Qué?", "Eso", own), /data-fold="a" open>/);
  assert.doesNotMatch(ask("¿Qué?", "Eso", { ...own, draft: {} }), / open/);
  assert.equal(points([["A", "b."], false]), "<ul><li><b>A.</b> b.</li></ul>");
});

test("Por qué crece la población, con los topes de las reglas", () => {
  const says = (pace) => {
    const sums = () => ({
      ...{ able: 40, clerks: 0, covered: 20, idle: 5, needed: 20, share: 1 },
      ...{ cold: 0, burnt: 0, honest: 1, hands: [0, 0, 0, 0, 0] },
      net: [50, 5, 5, 5, 5],
      eaten: { animals: 0, camp: 0, people: 20, troops: 0 },
      paid: { hands: 0, peons: 0, troops: 0 },
    });
    const t = {
      ...{ barred: 0, calm: 0, id: 1, jobs: [], mouths: 0, name: "Pueblo" },
      ...{ people: 60, room: 400, warm: 0 },
      folk: [9, 9, 3, 3, 3, 3, 14, 14, 1, 1],
      hands: [0, 0, 0, 0, 0],
      land: [0, 1, 2, 3, 4, 4],
      levels: Array(28).fill(1),
      res: [500, 500, 500, 500, 500],
      troops: [0, 0, 0, 0],
    };
    const { census } = household({
      ...base,
      day: () => 0,
      draft: () => ({}),
      goods: ["", "", "", "", ""],
      has: () => 0,
      icon: "",
      pace: () => pace,
      rule: () => rule,
      state: () => ({ shield: 0 }),
      sums: () => sums,
      wares: ["", "", "", "", ""],
      works: Array(5).fill({ the: "", at: "" }),
    });
    return answer(census(t), "¿Por qué crece la población?");
  };
  const text = says(1);
  assert.match(text, /Con lugar para 400, el ritmo normal es de 16 por hora/);
  assert.match(text, /de sobra, hasta 15 % más.*pueblo, hasta 10 %/);
  assert.match(text, /Una capilla, 10 %.*ciudades, hasta 20 %.*hasta 15 %/);
  assert.match(text, /leña, llega hasta un 20 % menos.*por 48 horas/);
  assert.match(says(2), /es de 32 por hora.*por 24 horas/);
  // One soldier for every five is as good as it gets, and one for six is not.
  assert.equal(rule(134, 5, 20, 100), rule(134, 5, 90, 100));
  assert(rule(134, 5, 16, 100) < rule(134, 5, 20, 100));
  // What takes from the pace takes as much as it may add.
  assert.equal(rule(134, 0, 0), -rule(134, 0, 100));
  assert(Math.abs(rule(134, 3, 0, 10) + rule(134, 3, 100, 10)) < 1e-9);
  assert.equal(rule(134, 2, -90, 0), -rule(134, 2, 90, 0));
});

test("Los malones: quién los manda, cuándo avisan y qué se puede hacer", () => {
  const says = (n, pace = 1, state = undefined) =>
    answer(
      raids({ ...base, pace: () => pace, state }, n),
      "¿Cómo funcionan los malones?",
    );
  const text = says(1);
  assert.match(text, /a 50 leguas o menos/);
  assert.match(text, /Cada 16 a 32 horas.*al menos 8 horas antes, o 12 si/);
  assert.match(text, /paz por 5 días.*hasta 3 de respeto/);
  assert.match(
    says(1, 2),
    /Cada 8 a 16 horas.*al menos 4 horas antes, o 6.*por 2,5 días/,
  );
  // Since the revision droughts come on their own, and the rest more apart.
  const later = { revision: { desde: 1 } };
  assert.match(says(1, 1, later), /Cada 21 a 43 horas.*o 12 si/);
  assert.match(says(1, 2, later), /Cada 10 a 21 horas/);
  for (let n = 1; n < NATIONS.length; n++) {
    const will = (value, treaty = 0) => rule(100, n, value, treaty);
    const said = says(n);
    assert.equal(will(-100, 1), 0, "a treaty is peace");
    // From 25 on they are friends.
    assert.equal(will(rule(108, 2)), 0);
    assert.equal(rule(99, rule(108, 2)), 3);
    if (/no manda/.test(said)) assert.equal(will(-100), 0);
    else if (/solo manda/.test(said)) assert(!will(-40) && will(-60) > 0);
    else assert(/mientras no haya tratado/.test(said) && will(0) > 0);
  }
});

test("La Coalición se explica antes, mientras dura y nunca después", () => {
  const board = {
    caudillos: [],
    facciones: [0, 1, 2, 3, 4].map((faction) => ({
      ...{ cities: 0, daily: 0, faction, points: 0 },
    })),
  };
  const sheet = (day, pace = 1, restaurador) =>
    scoreSheet(
      { ...board, restaurador },
      { day, pace, rule },
      {
        ...{ banner: () => "", mine: 3, user: "Ana" },
      },
    );
  const question = "¿Qué es la Coalición?";
  const before = answer(sheet(60), question);
  assert.match(before, /Desde el día 63,5 de la temporada, que dura 90\./);
  assert.match(before, /Faltan 3 días y 12 horas/);
  assert.match(answer(sheet(60, 2), question), /día 31,8 .* que dura 45\./);
  const now = answer(sheet(70, 1, { coalicion: 2, faction: 0 }), question);
  assert.match(now, /Ya se puede entrar.*tocar Sumarme/);
  assert(!sheet(91).includes(question));
});

test("Cada parada del camino dice qué es y lo que pide un puesto", () => {
  const on = (isRevised) =>
    outposts({
      ...base,
      known: () => [],
      revised: () => isRevised,
      state: {},
    });
  const [old, camp] = [on(false), on(true)];
  for (const [at, list] of [
    [old, formerStops],
    [camp, stops],
  ])
    for (const stop of list) {
      const [x, y, , name] = stop;
      assert.equal(stopAt(x, y, at === old), stop);
      // What is promised can be done there, and nobody camps on it. Until the
      // revision there are outposts on the roads and nowhere else.
      const isPass = at === camp && rule(600, x, y) > 0;
      assert(rule(58, x, y) === 1 || isPass, name);
      assert.equal(rule(15, x, y, Number(at === old)), 0, name);
      const html = at.stop(stop);
      assert.match(words(html), /^ ?Es una? .+\./);
      assert.match(words(html), /Acá podés levantar un puesto/);
      assert.equal(/apostar tropa/.test(html), isPass);
      const text = answer(html, "¿Para qué sirve este lugar?");
      assert.match(text, /a 2 leguas o menos.*nivel 4.*de 8 a 45 soldados/);
      assert.match(text, /500 de madera, 100 de oro y 350 de piedra/);
    }
  assert.equal(rule(55, PUESTO, 4), 45);
  const [posta, ford] = [0, 1].map((k) => stops.find((s) => s[2] === k));
  assert.match(camp.stop(posta), /Es una posta/);
  assert.match(camp.stop(ford), /Es un vado.*se cruzan solo por/);
  const river = formerStops.find((s) => s[2] === 1);
  assert.match(
    words(old.stop(river)),
    /^ ?Es un cruce de río de los caminos viejos\. Acá podés/,
  );
  const bare = stops.find((s) => !rule(600, s[0], s[1]));
  assert.doesNotMatch(camp.stop(bare), /solo por/);
});

test("El respeto se explica arriba, y no se confunde con la reputación", () => {
  const card = (pace) =>
    respect({
      ...base,
      face: () => "",
      leader: () => "Ana Paz",
      merit: () => "",
      pace: () => pace,
      skill: () => "",
      state: { respeto: NOBODY_YET, towns: [] },
      status: () => "",
    }).card();
  const html = card(1),
    up = answer(html, "¿Cómo se gana respeto?"),
    down = answer(html, "¿Cómo se pierde?");
  assert(html.indexOf("¿Cómo se gana") < html.indexOf("Su partida"));
  assert.match(up, /vecino \+3 .*malón \+3 .*crisis hasta \+3 .*presente \+2/);
  assert.match(up, /Cabildo \+2 .*limosna \+1 .*6 puntos por día.*hasta 3/);
  assert.match(up, /La reputación en una ciudad es otra cosa/);
  assert.match(down, /tratado −15 .*muchachos −5 .*capilla −5 /);
  assert.match(down, /un punto cada 48 horas/);
  // A fair battle: half of the other, on either side.
  assert.equal(rule(238, 10, 5, 1), 1);
  assert.equal(rule(238, 10, 4, 1), 0);
  assert.equal(rule(238, 5, 10, 0), 1);
  assert.equal(rule(238, 4, 10, 0), 0);
});
