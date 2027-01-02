// The Cartilla explains every mechanic, so it may not say a number that the
// game does not use. Here every page of docs/cartilla is read with the rules.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { LANDS, PLACES } from "../../reglas/lugares.js";
import { dressed, leaves, worlds } from "../portada/cartilla.js";
import { dayIn, due } from "../portada/lector.js";
import { bookLink, PAGE_OF } from "../src/ayuda.js";
import { addressOf, pageIn } from "../src/cartilla.js";
import { rulebook } from "../src/game.js";
import { DOORS, figure, lasting, reader, search } from "../src/hojas.js";
import { cover, hits } from "../src/indice.js";
import { levelOf, placeOf, situation, WORKS } from "../src/situacion.js";
import {
  compile,
  constant,
  faults,
  GROUPS,
  handwritten,
  pages,
} from "../tools/cartilla.mjs";

const rule = rulebook(
    new WebAssembly.Module(
      readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
    ),
  ),
  all = pages(),
  at = (id) => all.find((p) => p.id === id);
const sheet = (numbers, more = "", head = "") => `---
titulo: Prueba
grupo: pueblo
resumen: De prueba.
${head}---

## Qué es

Algo.

## Cómo hago

### Cómo probar

1. Probá.

## Números

${numbers}
${more}`;
const read = (text, on = {}) => {
  const page = compile("prueba", text);
  return reader({ pages: [page], rule, ...on }).text(page);
};
const wrong = (text, by = rule) => faults([compile("prueba", text)], by);

test("Ninguna página dice un número que las reglas no dan", () => {
  assert.deepEqual(faults(all, rule), []);
  assert.ok(all.length > 50);
});
test("Un número escrito a mano no pasa", () => {
  assert.match(
    wrong(sheet("Cuesta 50 de oro."))[0],
    /«50» está escrito a mano/,
  );
  assert.match(wrong(sheet("Rinde el doble."))[0], /«doble»/);
  assert.match(
    wrong(sheet("Cuesta {50} de oro."))[0],
    /no le pregunta a nadie/,
  );
  assert.match(
    wrong(
      sheet("Algo.", "", "buscar: nada\n").replace("De prueba", "Son 3"),
    )[0],
    /«3»/,
  );
  assert.deepEqual(wrong(sheet("Son {fijo dos} bandos.")), []);
  assert.deepEqual(handwritten("1. Tocá el cuartel."), []);
  // History writes its years, and nothing else.
  assert.deepEqual(handwritten("En 1820, 300 hombres.", "De dónde sale"), [
    "300",
  ]);
});
test("Si cambia una regla cambia lo que se lee, y si la sacan lo avisa", () => {
  const text = sheet("Guarda {regla(4, 5)}.");
  assert.match(read(text), new RegExp(`Guarda ${figure(rule(4, 5))}\\.`));
  const other = (...a) => (a[0] === 4 ? 123 : rule(...a));
  assert.match(read(text, { rule: other }), /Guarda 123\./);
  const gone = (...a) => (a[0] === 4 ? 0 : rule(...a));
  assert.match(wrong(text, gone)[0], /revisá que la regla exista/);
});
test("Lo que no se entiende dice en qué renglón está", () => {
  const says = (numbers, what) =>
    assert.match(wrong(sheet(numbers)).join("\n"), what);
  says("{regla(4, }", /No se entiende la cuenta/);
  says("{tesoro}", /No se conoce «tesoro»/);
  says("{regla(4, 5) | leguas}", /No se sabe decir/);
  says("[Ver](no-existe)", /no hay una página «no-existe»/);
  says("{ir nowhere}", /No se sabe cómo ir/);
  says("{codigo(servidor/apoyo, NADA)}", /^prueba.md:19: No está NADA/m);
  says("::: arbol\n- Algo", /falta cerrar el bloque/);
  says("Algo — algo.", /guiones largos/);
});
test("Los números del código salen del código", () => {
  assert.equal(constant("servidor/mundos", "DAY"), 86_400_000);
  assert.equal(constant("servidor/mundos", "REST"), 7 * 86_400_000);
  assert.throws(() => constant("servidor/mundos", "NO_ESTA"));
  assert.throws(() => constant("../secreto", "X"));
});
test("Los tiempos son los del mundo que se juega", () => {
  const text = sheet("Dura {regla(73) | dias}. Avisa {fijo | no}.").replace(
    " Avisa {fijo | no}.",
    "",
  );
  const days = rule(73);
  assert.match(read(text), new RegExp(`Dura ${days} días`));
  assert.match(read(text, { paces: [2] }), new RegExp(`Dura ${days / 2} días`));
  const still = text.replace("| dias", "| dias fijos");
  assert.match(read(still, { paces: [2] }), new RegExp(`Dura ${days} días`));
  // With several worlds it keeps how long it is in each.
  const page = compile("prueba", text),
    html = reader({ pages: [page], rule, paces: [1, 2] }).body(page);
  assert.ok(html.includes(`data-x1="${days} días" data-x2="${days / 2} días"`));
  assert.equal(lasting(3600), "1 hora");
  assert.equal(lasting(5400), "1 hora y 30 minutos");
  assert.equal(lasting(119.6), "2 minutos");
  assert.equal(lasting(86400 * 3), "3 días");
});
test("Lo que todavía no llegó no se cuenta", () => {
  const text = sheet("Algo.", "\n::: desde 12\n\nUn secreto.\n\n:::\n");
  assert.doesNotMatch(read(text, { day: 11 }), /secreto/);
  assert.match(read(text, { day: 12 }), /secreto/);
  const late = compile("prueba", sheet("Algo.", "", "desde: 12\n"));
  const on = (day) => reader({ pages: [late], rule, day });
  assert.equal(on(11).page("prueba"), undefined);
  assert.deepEqual(on(11).entries(), []);
  assert.deepEqual(on(11).recipes(), []);
  assert.equal(on(12).page("prueba"), late);
});

// Somebody's town --------------------------------------------------------------
const town = (levels) => ({
  id: 1,
  name: "San Telmo",
  land: [0, 1, 2, 3, 4, 0, 3, 4, 1, 2, 3, 0, 4, 1],
  levels: PLACES.map((_, n) => levels[n] ?? 0),
});
const leader = { faction: 3, skill: 1 };
test("Con la cuenta abierta dice qué tenés y qué te falta", () => {
  const text = sheet(
      "{Pide mercado 4}\n\n::: tuyo\n\nGuardás {regla(4, nivel(galpon))}.\n\n:::",
    ),
    mine = (levels) => ({
      mine: situation({ leader, many: false, town: town(levels) }),
    });
  const plain = read(text);
  assert.match(plain, /Mercado en nivel 4/);
  assert.doesNotMatch(plain, /tenés|falta|Guardás/);
  assert.match(read(text, mine({})), /Mercado en nivel 4 te falta/);
  assert.match(read(text, mine({ 9: 3 })), /tenés 3/);
  const two = situation({ leader, many: true, town: town({}) });
  assert.match(read(text, { mine: two }), /Lo tuyo, en San Telmo/);
  assert.match(read(text, mine({ 9: 4 })), /ya lo tenés/);
  assert.ok(read(text, mine({ 5: 6 })).includes(figure(rule(4, 6))));
  // The marks are words, not only a colour.
  const page = compile("prueba", text);
  assert.match(
    reader({ pages: [page], rule, ...mine({}) }).body(page),
    /<em class="no">te falta<\/em>/,
  );
});
test("De varias chacras cuenta la mejor, y las afueras van al final", () => {
  const t = town({ 1: 2, 10: 5 });
  assert.equal(levelOf(t, 1), 5);
  assert.equal(placeOf(t, 1), 10);
  assert.equal(placeOf(town({}), 1), 1);
  const dry = { ...town({}), land: Array(14).fill(0) };
  assert.equal(placeOf(dry, 10), undefined);
  assert.deepEqual(
    situation({ leader, many: true, town: t }).town,
    "San Telmo",
  );
});
test("Con un pueblo abierto todas las páginas se leen enteras", () => {
  for (const levels of [
    {},
    Object.fromEntries(PLACES.map((_, n) => [n, 10])),
  ]) {
    const mine = situation({ leader, many: true, town: town(levels) }),
      book = reader({ pages: all, rule, mine, paces: [2], day: Infinity });
    for (const page of all)
      assert.doesNotMatch(book.text(page), /undefined|NaN|Infinity|\{|\}/);
  }
});

// What there is ------------------------------------------------------------------
test("El árbol de obras tiene todas las obras, con el nivel que piden", () => {
  const book = reader({ pages: all, rule }),
    text = book.text(at("arbol-obras")).toLowerCase(),
    html = book.body(at("arbol-obras"));
  for (const [name, [n, called]] of Object.entries(WORKS)) {
    assert.ok(text.includes(called.replace(/^\S+ /, "")), name);
    if (!n) continue;
    // Whoever is above in the tree says the level that the rules ask for.
    const list = html.slice(html.indexOf("arbol")),
      upTo = list.toLowerCase().indexOf(called.replace(/^\S+ /, "")),
      asked = [
        ...list.slice(0, upTo).matchAll(/[Cc]omandancia en nivel (\d+)/g),
      ].at(-1)[1];
    assert.equal(Number(asked), Math.max(1, rule(19, n)), name);
  }
});
test("Quién le gana a quién, como en las reglas", () => {
  const text = reader({ pages: all, rule }).text(at("arbol-tropas"));
  assert.match(text, /Lancero : le gana al jinete|Lancero: le gana al jinete/);
  assert.ok(rule(77, 2, 4) > 1);
  assert.ok(rule(77, 3, 2) > 1);
  assert.equal(rule(77, 4, 3), 1);
});
test("Cada obra y cada «?» tiene su página", () => {
  const works = new Set([
    ...PLACES.flatMap((p) => (p && "work" in p ? [p.work] : [])),
    ...LANDS,
  ]);
  for (const n of works) assert.ok(at(PAGE_OF[n]), String(n));
  const src = new URL("../src/", import.meta.url);
  let found = 0;
  for (const file of readdirSync(src).filter((f) => f.endsWith(".js"))) {
    const code = readFileSync(new URL(file, src), "utf8");
    for (const [, id] of code
      .matchAll(/bookLink\(\s*"([\w-]+)"|\bpage: "([\w-]+)"/g)
      .map(([, a, b]) => [0, a ?? b])) {
      found++;
      assert.ok(at(id), `${file}: ${id}`);
    }
    // Every question that unfolds says where there is more.
    if (
      file !== "ayuda.js" &&
      /import \{[^}]*\bask\b[^}]*\} from "\.\/ayuda/.test(code)
    )
      assert.match(code, /page: "/, file);
  }
  assert.ok(found > 15, String(found));
  assert.match(bookLink("", "Todo"), /href="\/cartilla" /);
  assert.match(bookLink("gente"), /href="\/cartilla\/gente".*aria-label/);
});
test("Lo que decía un «?» sigue estando", () => {
  const entries = reader({ pages: all, rule }).entries(),
    first = (asked) => search(entries, asked)[0]?.id;
  assert.equal(first("coalicion"), "restaurador");
  assert.equal(first("malones"), "malones");
  assert.equal(first("respeto"), "respeto");
  assert.equal(first("puesto de avanzada"), "puestos");
  assert.ok(
    search(entries, "crece la poblacion").some((e) => e.id === "gente"),
  );
});
test("La búsqueda no pide acentos ni palabras justas", () => {
  const entries = reader({ pages: all, rule }).entries(),
    ids = (asked) => search(entries, asked).map((e) => e.id);
  assert.equal(ids("HERRERIA")[0], "herreria");
  assert.ok(ids("jinetes").includes("tropa"));
  assert.deepEqual(ids("xyzzy"), []);
  assert.deepEqual(ids("  "), []);
  assert.match(hits([]), /No hay nada/);
});
test("La tapa muestra todas las páginas, las recetas y las palabras", () => {
  const book = reader({ pages: all, rule }),
    html = cover(book, GROUPS);
  for (const page of all) assert.ok(html.includes(`"/cartilla/${page.id}"`));
  assert.ok(book.recipes().length >= all.length);
  for (const r of book.recipes())
    assert.ok(html.includes(`/cartilla/${r.page.id}#${r.id}"`), r.id);
  assert.ok(book.words().length > 20);
  assert.doesNotMatch(html, /\{/);
  const words = book.words().map((w) => w.word.toLowerCase());
  assert.equal(new Set(words).size, words.length);
});
test("No nombra a otros jugadores ni promete otra pantalla", () => {
  for (const page of all)
    for (const s of page.sections)
      for (const { html } of s.parts)
        for (const [, door] of html.matchAll(/\{ir ([\w-]+)\}/g))
          assert.ok(DOORS[door] || WORKS[door], `${page.id}: ${door}`);
});

// Addresses ------------------------------------------------------------------------
test("Un enlace de la charla abre la página sin salir del juego", () => {
  const here = "http://localhost:5900/login",
    page = (address) => pageIn(address, here);
  assert.equal(page("https://caudillos.xyz/cartilla/fundar"), "fundar");
  assert.equal(page("https://www.caudillos.xyz/cartilla/fundar/"), "fundar");
  assert.equal(page("/cartilla/obras#como-mejorar"), "obras#como-mejorar");
  assert.equal(page("https://caudillos.xyz/cartilla"), "");
  assert.equal(page("https://caudillos.xyz/cartillas"), null);
  assert.equal(page("https://caudillos.xyz/novedades"), null);
  assert.equal(page("https://otro.sitio/cartilla/fundar"), null);
  assert.equal(page("javascript:alert(1)"), null);
  assert.equal(addressOf("fundar"), "https://caudillos.xyz/cartilla/fundar");
  assert.equal(addressOf(""), "https://caudillos.xyz/cartilla");
});

// The public pages -------------------------------------------------------------------
test("Las páginas públicas solo cuentan las reglas", () => {
  const made = leaves({ pages: all, rule });
  assert.equal(made.pages.length, all.length + 1);
  for (const { body, path } of made.pages) {
    assert.doesNotMatch(
      body.now,
      /\{|undefined|NaN|data-ir|class="tuyo"/,
      path,
    );
    assert.deepEqual(body.later, []);
  }
});
test("Lo de más adelante viaja aparte, y recién ese día", () => {
  const secret = compile("secreto", sheet("Un misterio.", "", "desde: 12\n")),
    known = compile(
      "prueba",
      sheet("Algo.", "\n::: desde 20\n\nUna sorpresa.\n\n:::\n"),
    ),
    places = [{ name: "Mundo 1", pace: 1, rest: 7, since: 0 }],
    made = leaves({ pages: [known, secret], places, rule }),
    kept = [],
    keep = (text) => `/assets/${kept.push(text)}`,
    template = readFileSync(
      new URL("../portada/cartilla.html", import.meta.url),
      "utf8",
    );
  const first = made.pages.map((leaf) => dressed(template, leaf, made, keep));
  for (const html of first) {
    assert.doesNotMatch(html, /misterio|sorpresa|\[\[[a-z]/);
  }
  assert.match(first[2], /noindex/);
  assert.doesNotMatch(first[1], /noindex/);
  assert.match(first[2], /todavía no llegó/);
  assert.ok(kept.some((text) => text.includes("misterio")));
  const [[day, html]] = made.pages[1].body.later;
  assert.equal(day, 20);
  assert.match(html, /sorpresa/);
  assert.equal(
    due(
      [
        [12, "a"],
        [20, "b"],
      ],
      11,
    ),
    undefined,
  );
  assert.equal(
    due(
      [
        [12, "a"],
        [20, "b"],
      ],
      13,
    ),
    "a",
  );
});
test("El Mundo 2 aparece cuando tiene fecha, con sus tiempos", () => {
  const one = worlds('"vars": { "DOMINIOS_DOBLE": "" }'),
    two = worlds('"DOMINIOS_DOBLE": "2027-02-01T21:00:00-03:00"');
  assert.deepEqual(
    one.map((w) => w.name),
    ["Mundo 1"],
  );
  assert.equal(two[1].pace, 2);
  const made = leaves({ pages: all, places: two, rule });
  assert.match(made.pages[1].body.now + made.pages[4].body.now, /data-x2=/);
  // The same calendar that the server keeps.
  const w = { ...two[1], long: rule(73) },
    DAY = 86_400_000;
  assert.equal(dayIn(w, w.since - 1), 0);
  assert.equal(dayIn(w, w.since + 3 * DAY), 6);
  assert.equal(dayIn(w, w.since + (rule(73) / 2 + 7 + 1) * DAY), 2);
});
test("La guía para escribir páginas está, y con su ejemplo", () => {
  const folder = new URL("../../docs/cartilla/", import.meta.url);
  assert.ok(existsSync(new URL("LEEME.md", folder)));
  assert.ok(at("cabildo"));
});
