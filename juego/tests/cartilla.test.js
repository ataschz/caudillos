// The Cartilla explains every mechanic, so it may not say a number that the
// game does not use. Here every page of docs/cartilla is read with the rules.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { LANDS, PLACES } from "../../reglas/lugares.js";
import { counters } from "../../reglas/negocios.js";
import { site, worlds } from "../portada/cartilla.js";
import { latePage, news } from "../portada/imprenta.js";
import { dayIn } from "../portada/dias.js";
import { bookLink, PAGE_OF } from "../src/ayuda.js";
import { CAPITULOS } from "../src/capitulos.js";
import { addressOf, pageIn } from "../src/cartilla.js";
import { byHour } from "../src/cuenta.js";
import { rulebook } from "../src/game.js";
import {
  begun,
  DOORS,
  LANDING,
  OUTSIDE,
  figure,
  lasting,
  reader,
  search,
  together,
} from "../src/hojas.js";
import { cover, hits } from "../src/indice.js";
import { levelOf, placeOf, situation, WORKS } from "../src/situacion.js";
import {
  cartilla,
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
  assert.match(
    wrong(sheet("Algo.").replace("De prueba.", "Mirá [esto](prueba)."))[0],
    /«resumen» va sin enlaces/,
  );
  assert.deepEqual(wrong(sheet("Son {fijo dos} bandos.")), []);
  assert.deepEqual(handwritten("1. Tocá el cuartel."), []);
  // History writes its years, and nothing else.
  assert.deepEqual(handwritten("En 1820, 300 hombres.", "De dónde sale"), [
    "300",
  ]);
});
test("Tampoco pasa con letras, ni con una cuenta que no pregunta nada", () => {
  const words =
    "diecisiete|diecinueve|veintidós|treinta|doscientos|trescientas|quinientos|novecientos|docena|media docena|quinta parte|décima parte|décimo|cuádruple|media hora|hora y media|mitades|duplica".split(
      "|",
    );
  for (const word of words)
    assert.notDeepEqual(handwritten(`Son ${word} más.`), [], word);
  for (const count of ["{min(50)}", "{max(1, 2) | horas}", "{n}", "{2 * 3}"])
    assert.match(
      wrong(sheet(`Cuesta ${count} de oro.`)).join("\n"),
      /no le pregunta a nadie/,
      count,
    );
  for (const text of ["Medio pueblo mira.", "El segundo paso.", "Un quintal."])
    assert.deepEqual(handwritten(text), [], text);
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
test("Una página que espera a la revisión dice a qué, y no cualquier cosa", () => {
  const waits = (rige) =>
    compile("prueba", sheet("Algo.", "", `rige: ${rige}\n`));
  for (const rige of ["revision", "pelea"])
    assert.deepEqual(waits(rige).wrong, []);
  assert.match(waits("mañana").wrong[0], /«rige» es revision o pelea/);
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
const late = [
  compile("prueba", sheet("Algo.", "\n::: desde 20\n\nUna sorpresa.\n\n:::\n")),
  compile("secreto", sheet("Un misterio.", "", "desde: 12\n")),
];
test("Lo que todavía no llegó no se cuenta", () => {
  const on = (day) => {
    const book = reader({ pages: begun(late, (when) => when <= day), rule });
    return book.list().map((p) => [p.id, /sorpresa/.test(book.text(p))]);
  };
  assert.deepEqual(on(11), [["prueba", false]]);
  assert.deepEqual(on(12), [
    ["prueba", false],
    ["secreto", false],
  ]);
  assert.deepEqual(on(20), [
    ["prueba", true],
    ["secreto", false],
  ]);
  // An open page may not say the name of one that is still to come.
  const link = sheet("Mirá [esto](secreto).");
  assert.match(
    faults([compile("otra", link), late[1]], rule).join("\n"),
    /«secreto» todavía no llegó/,
  );
});

// By the hour ------------------------------------------------------------------
test("Lo que es por hora o por día es más en un mundo más rápido", () => {
  const in2 = (id) => {
    const book = (pace) => reader({ pages: all, rule, paces: [pace] });
    return [1, 2].map((pace) => book(pace).text(at(id)));
  };
  const both = (id, what, n) => {
    const [slow, fast] = in2(id);
    assert.ok(slow.includes(what(figure(n))), `${id}: ${what(figure(n))}`);
    assert.ok(fast.includes(what(figure(2 * n))), `${id}: ${figure(2 * n)}`);
  };
  both("campo", (n) => `1 ${n} `, rule(3, 0, 1));
  both("trabajo", (n) => n, rule(87, 0));
  both("comercio-ciudades", (n) => `Junta por hora ${n}`, rule(214, 60));
  both(
    "respeto",
    (n) => `y peleando ${n}`,
    constant("reglas/respeto", "QUOTA", 1),
  );
  // A share of something is the same one, whatever the world.
  const share = sheet("Cada animal come {regla(272) | por hora} por hora.");
  assert.notEqual(read(share), read(share, { paces: [2] }));
  // And a siege goes by our clock in all of them.
  const fixed = sheet(
    "{rige pelea} Baja {regla(565, 3) | por hora fija} por hora.",
  );
  assert.equal(read(fixed), read(fixed, { paces: [2] }));
  assert.deepEqual(wrong(fixed), []);
  const page = compile("prueba", share),
    html = reader({ pages: [page], rule, paces: [1, 2] }).body(page),
    n = rule(272);
  assert.ok(html.includes(`data-x1="${figure(n)}" data-x2="${figure(2 * n)}"`));
});
test("Una tasa sin su filtro no pasa", () => {
  const says = (numbers) =>
    assert.match(wrong(sheet(numbers)).join("\n"), /agregale «por hora»/);
  says("Cobra {regla(28, 3)} por día.");
  says("Da {regla(3, 0, 1)}.");
  says("| Nivel | Da por hora |\n| --- | --- |\n| Uno | {regla(4, 1)} |");
  says("| Qué | Cuánto |\n| --- | --- |\n| Por día | {regla(4, 1)} |");
  says(
    "Por hora, cada uno:\n\n| Qué | Da |\n| --- | --- |\n| A | {regla(4, 1)} |",
  );
  assert.deepEqual(wrong(sheet("Cobra {regla(28, 3) | por día} por día.")), []);
});
test("El tope de la ayuda es por día del mundo, y no se duplica", () => {
  const text = (pace) =>
      reader({ pages: all, rule, paces: [pace] }).text(at("ayuda")),
    hours = constant("servidor/apoyo", "HOURS");
  // In half the time the town makes twice as much: the same in all.
  for (const pace of [1, 2])
    assert.match(
      text(pace),
      new RegExp(
        `cada ${lasting(86400 / pace, 3600)}.* en ${lasting((hours * 3600) / pace, 3600)}`,
      ),
    );
});
test("Ninguna página adelanta un capítulo de la Crónica", () => {
  // As they are on the first day. What the great cities go through later waits
  // for its own day: see the card of each of them, further down.
  const today = begun(all, (when) => rule(...of(when)) <= 0),
    book = reader({ pages: today, rule });
  const names = CAPITULOS.flatMap(({ titulo }, n) =>
    rule(72, n) > 0 ? [titulo] : [],
  );
  assert.ok(names.length > 25);
  // And the events that are behind some of those names.
  names.push(
    "Ejército de los Andes",
    "San Lorenzo",
    "batalla de Salta",
    "batalla de Tucumán",
    "Artigas",
    "Mazorca",
    "Obligado",
    "Urquiza",
    "Asamblea",
  );
  for (const page of today) {
    const text = `${page.titulo} ${page.resumen} ${page.buscar} ${book.text(page)}`;
    for (const name of names)
      assert.ok(!text.includes(name), `${page.id}.md dice «${name}»`);
  }
});

/** What is asked in "regla(72, 19)". */
const of = (when) => (when === "0" ? [72, 0] : when.match(/\d+/g).map(Number));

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
test("Los pozos se pagan por la chacra del centro, aunque haya otra mejor", () => {
  const t = town({ 1: 2, 10: 6 }),
    mine = situation({ leader, many: false, town: t }),
    text = reader({ pages: all, rule, mine }).text(at("sequias"));
  assert.equal(levelOf(t, 1), 6);
  assert.equal(mine.center(1), 2);
  assert.deepEqual([rule(38, 2, 1), rule(38, 2, 3)], [80, 110]);
  assert.match(
    text,
    /chacra del centro en nivel 2, los pozos te cuestan 80 de madera y 110 de piedra/,
  );
});
test("De oro se esconde menos si hay negocios", () => {
  // Galpón 8, and thirty levels of shops.
  const levels = { 5: 8 },
    shops = PLACES.flatMap((p, n) => (p?.shop ? [n] : []));
  for (const n of shops.slice(0, 3)) levels[n] = 10;
  const t = town(levels);
  assert.equal(counters(t.levels), 30);
  const mine = situation({ leader, many: false, town: t }),
    book = reader({ pages: all, rule, mine });
  const gold = figure(Math.floor(rule(5, 8) * rule(306, 30)));
  assert.deepEqual([figure(rule(5, 8)), gold], ["1.250", "687"]);
  for (const id of ["galpon", "defender"])
    assert.match(
      book.text(at(id)),
      new RegExp(`${gold} de oro y ${figure(rule(5, 8))} de cada un[ao]`),
      id,
    );
});
test("Lo que da una obra es por hora del reloj, como en la barra", () => {
  const say = (n) => String(Math.round(n));
  assert.equal(byHour(say, 70, 1), "70 por hora");
  assert.equal(byHour(say, 70, 2), "140 por hora");
  assert.equal(byHour(say, 10, 2, 3), "20 cueros y 60 de carne por hora");
});
test("Cada botón que nombra la página de la charla existe", () => {
  const source = readFileSync(
    new URL("../src/estante.js", import.meta.url),
    "utf8",
  );
  const text = reader({ pages: all, rule }).body(at("charla"));
  assert.match(text, /tocá <b>Copiar enlace<\/b>/);
  assert.ok(source.includes("Copiar enlace</button>"));
});
test("Con un pueblo abierto todas las páginas se leen enteras", () => {
  for (const levels of [
    {},
    Object.fromEntries(PLACES.map((_, n) => [n, 10])),
  ]) {
    const mine = situation({ leader, many: true, town: town(levels) }),
      book = reader({ pages: all, rule, mine, paces: [2] });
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
          assert.ok(
            { ...DOORS, ...LANDING, ...OUTSIDE, ...WORKS }[door],
            `${page.id}: ${door}`,
          );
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
const template = readFileSync(
  new URL("../portada/cartilla.html", import.meta.url),
  "utf8",
);
/** The site as it would be built with some pages. */
function built(some, places = worlds()) {
  const kept = [],
    files = site(template, (text) => `/assets/${kept.push(text)}.json`, {
      all: some,
      places,
      rule,
    });
  return { files: new Map(files), kept };
}
test("Las páginas públicas solo cuentan las reglas", () => {
  const { files } = built(all);
  assert.equal(files.size, all.length + 1);
  for (const [name, html] of files)
    assert.doesNotMatch(
      html,
      /\{(?!&quot;|")|undefined|NaN|data-ir|class="tuyo"|\[\[[a-z]/,
      name,
    );
});
test("Lo de más adelante no viaja en el juego ni en las páginas", () => {
  const secret = /misterio|sorpresa|secreto|desde|when/;
  const { files, kept } = built(late);
  assert.deepEqual(
    [...files.keys()],
    ["cartilla.html", "cartilla/prueba.html"],
  );
  for (const text of [...files.values(), ...kept])
    assert.doesNotMatch(text.slice(text.indexOf("<body")), secret);
  const asks = (html) => html.includes("&quot;mas&quot;:true");
  assert.ok([...files.values()].every(asks));
  assert.ok(![...built([at("gente")]).files.values()].some(asks));
  // The game gets the same, and only the server has it all.
  const plugin = cartilla({ read: () => late, sheet: "una hoja" }),
    load = (id) => plugin.load(plugin.resolveId(id));
  assert.doesNotMatch(load("virtual:cartilla"), secret);
  assert.match(load("virtual:cartilla"), /MORE = true/);
  assert.match(load("virtual:cartilla-entera"), /misterio[^]*una hoja/);
  const calm = cartilla({ read: () => [at("gente")] });
  assert.match(calm.load("\0virtual:cartilla"), /MORE = false/);
  assert.match(calm.load("\0virtual:cartilla-entera"), /PAGES = \[\]/);
});
test("El servidor no dice nada de lo que falta, y lo da cuando llega", () => {
  const on = {
      groups: GROUPS,
      pages: late,
      places: [{ id: "uno", name: "Mundo 1", pace: 1, since: 0 }],
      rule,
    },
    ask = (day, page, want = "hoja") => news(on, day, { page, want });
  // The same answer as for a page that does not exist.
  for (const page of ["secreto", "no-existe", "prueba", ""])
    assert.equal(ask(11.9, page), null, page);
  for (const want of ["hojas", "buscar"])
    assert.equal(ask(11.9, "", want), null);
  assert.equal(latePage(template, on, [11.9, 0], "secreto"), null);

  assert.match(ask(12, "secreto"), /misterio/);
  assert.match(ask(12, ""), /cartilla\/secreto/);
  assert.equal(ask(12, "prueba"), null);
  assert.equal(ask(12, "no-existe"), null);
  const given = ask(12, "", "hojas");
  assert.match(given, /misterio/);
  // Nor does what came say that there is more, or when.
  assert.doesNotMatch(given, /sorpresa|desde|when/);
  assert.deepEqual(
    JSON.parse(ask(20, "", "buscar")).map((e) => e.id),
    ["prueba", "secreto"],
  );
  assert.match(ask(20, "prueba"), /sorpresa/);
  // Its address begins to work as soon as it came to one of the worlds.
  const html = latePage(template, on, [3, 12], "secreto");
  assert.match(html, /misterio[^]*<\/html>/);
  assert.doesNotMatch(html, /\[\[[a-z]|sorpresa/);
  assert.equal(latePage(template, on, [90], "no-existe"), null);
  // In the game they go with the rest.
  const open = begun(late, () => false);
  assert.deepEqual(
    together(open, JSON.parse(given)).map((p) => p.id),
    ["prueba", "secreto"],
  );
});
test("El Mundo 2 aparece cuando tiene fecha, con sus tiempos", () => {
  const one = worlds('"vars": { "DOMINIOS_DOBLE": "" }'),
    two = worlds('"DOMINIOS_DOBLE": "2027-02-01T21:00:00-03:00"');
  assert.deepEqual(
    one.map((w) => w.id),
    ["uno"],
  );
  assert.deepEqual([two[1].id, two[1].pace], ["doble", 2]);
  const { files } = built(all, two);
  assert.match(files.get("cartilla/campo.html"), /data-x2=/);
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
