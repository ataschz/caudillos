// The Cartilla and the general revision: what is not there yet says so, and what
// comes out of the rules of the regions and of the great cities is what the game
// does. The rest of it is tested in cartilla.test.js.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LOTS, OUTSKIRTS, PLACES } from "../../reglas/lugares.js";
import { GREAT, TIMES, timeOf } from "../../reglas/metropolis.js";
import { site, stageAt, worlds } from "../portada/cartilla.js";
import { news } from "../portada/imprenta.js";
import { rulebook } from "../src/game.js";
import { begun, DOORS, LANDING, reader } from "../src/hojas.js";
import { cover } from "../src/indice.js";
import { COME, ruled, visible } from "../src/rige.js";
import { OWN, situation, WORKS } from "../src/situacion.js";
import { compile, faults, GROUPS, pages } from "../tools/cartilla.mjs";
import { FIXED, unlisted } from "../tools/fijos.js";

const rule = rulebook(
    new WebAssembly.Module(
      readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
    ),
  ),
  all = pages(),
  at = (id) => all.find((p) => p.id === id);
const sheet = (says, { head = "", how = "1. Probá." } = {}) => `---
titulo: Prueba
grupo: pueblo
resumen: De prueba.
${head}---

## Qué es

Algo.

## Cómo hago

### Cómo probar

${how}

## Números

${says}
`;
const read = (text, on = {}) => {
  const page = compile("prueba", text);
  return reader({ pages: [page], rule, ...on }).text(page);
};
const wrong = (text) => faults([compile("prueba", text)], rule).join("\n");
const count = reader({ pages: [], rule }).count;
/** The book as it is on a day of the season. */
const onDay = (day, on = {}) => {
  const some = begun(all, (when) => count(when) <= day);
  return reader({ pages: some, rule, ...on });
};

// What is not there yet ------------------------------------------------------------
test("Lo que espera se lee cuando llega, y lo que termina deja de leerse", () => {
  const text = sheet(
    "{rige revision} Lo nuevo.\n\n{hasta revision} Lo viejo.\n\n{rige pelea} La pelea.\n\n{hasta pelea} La calma.\n\n- Siempre\n  - {rige revision} Adentro\n- {hasta revision} Afuera\n  - Colgado\n\n| A | B |\n| --- | --- |\n| {rige pelea} Uno | Dos |\n| Tres | Cuatro |\n",
  ).replaceAll(
    /Uno|Dos|Tres|Cuatro/g,
    (n) => ({ Uno: "Oro", Dos: "Plata", Tres: "Cal", Cuatro: "Sal" })[n],
  );
  assert.equal(wrong(text), "");
  const says = (stage) =>
    ["nuevo", "viejo", "pelea", "calma", "Adentro", "Afuera", "Colgado"]
      .concat("Plata", "Sal", "Siempre")
      .filter((word) => read(text, { stage }).includes(word))
      .join(" ");
  assert.equal(says("no"), "viejo calma Afuera Colgado Sal Siempre");
  assert.equal(says("rige"), "nuevo calma Adentro Sal Siempre");
  assert.equal(says("abierta"), "nuevo pelea Adentro Plata Sal Siempre");
});
test("Una página que espera lo dice arriba, sin fecha, hasta que rige", () => {
  for (const page of all) {
    const said = (stage) =>
      reader({ pages: all, rule, stage })
        .text(page)
        .includes("Todavía no rige");
    for (const stage of Object.keys(COME))
      assert.equal(
        said(stage),
        !!page.rige && !COME[stage].includes(page.rige),
        `${page.id}, ${stage}`,
      );
  }
  const pacts = reader({ pages: all, rule, stage: "no" }).text(at("pactos"));
  assert.match(pacts, /^Todavía no rige\. Así va a ser/);
  // Nothing of it says when: neither a day nor a month.
  const sign = pacts.slice(0, pacts.indexOf("Qué es"));
  assert.doesNotMatch(sign, /\d|enero|febrero|marzo|día|semana/);
});
test("La tapa lo avisa al lado del nombre, y esconde lo que no es una página", () => {
  const shown = (stage) =>
    visible(cover(reader({ pages: all, rule, stage }), GROUPS));
  const entry = (html, id) =>
    html.split("<li>").find((li) => li.includes(`data-cartilla="${id}"`));
  assert.match(entry(shown("no"), "generos"), /Todavía no rige/);
  assert.doesNotMatch(entry(shown("no"), "fundar"), /Todavía no rige/);
  assert.doesNotMatch(shown("abierta"), /Todavía no rige/);
  // A recipe of a page that is already there.
  const one = "tratos#como-cambiar-generos";
  assert.ok(!shown("no").includes(one));
  assert.ok(shown("rige").includes(one));
});
test("Antes de la revisión ninguna página de siempre cuenta lo nuevo", () => {
  const book = reader({ pages: all, rule, stage: "no" }),
    later =
      /metr[óo]poli|(?<!\p{L})(?:pactos?|tributos?|lealtad|obras? mayor(?:es)?|géneros?|efectos de ultramar|tasajo|sitiar|sitiado|hostigar|salir al cruce|sumar escolta)(?!\p{L})/iu;
  for (const page of all.filter((p) => !p.rige))
    assert.doesNotMatch(book.text(page), later, page.id);
  // And what stops being true is said only until then.
  const text = (id, stage) => reader({ pages: all, rule, stage }).text(at(id));
  for (const stage of ["no", "rige"])
    assert.match(
      text("ciudades", stage),
      /se conquistan ganándole a su guarnición/,
    );
  assert.doesNotMatch(text("ciudades", "abierta"), /ganándole a su guarnición/);
  assert.match(text("ciudades", "rige"), /son metrópolis/);
  assert.match(text("defender", "rige"), /Un pueblo nunca se pierde/);
  assert.match(text("defender", "abierta"), /se pierde en un sitio/);
  // The cards of the great cities also tell of the sieges of those years.
  for (const page of all.filter(
    (p) => p.rige !== "pelea" && p.id !== "metropolis-hoy",
  ))
    assert.doesNotMatch(
      reader({ pages: all, rule, stage: "rige" }).text(page),
      /(?<!\p{L})(?:siti(?:a|á)\p{L}*|sublev\p{L}*|obsequio y la)(?!\p{L})/iu,
      page.id,
    );
  assert.match(text("atacar", "rige"), /Tampoco a los de tu facción/);
  assert.doesNotMatch(text("atacar", "abierta"), /Tampoco a los de tu facción/);
});
test("Un soldado cuesta lo que cobra el servidor ese día, antes y después", () => {
  const PORTENOS = 0,
    WOOD = 1,
    mine = { level: () => 1, values: { faccion: PORTENOS } },
    text = sheet("Un fusilero cuesta {precio(fusilero)}."),
    wood = (stage) => /(\d+) de madera/.exec(read(text, { mine, stage }))?.[1],
    [before, now] = [
      rule(8, 3, WOOD, PORTENOS),
      rule(673, 3, WOOD, PORTENOS, -1, -1),
    ];
  assert.notEqual(before, now);
  assert.equal(wood("no"), String(before));
  assert.equal(wood("rige"), String(now));
  // A page that may be open that day has both, and shows one.
  const page = compile("prueba", text),
    html = reader({ both: true, mine, pages: [page], rule, stage: "no" }).body(
      page,
    );
  for (const n of [before, now]) assert.ok(html.includes(`${n} de madera`));
  assert.ok(
    visible(html).includes(`${before} de madera`) &&
      !visible(html).includes(`${now} de madera`),
  );
  // Nobody else pays anything else.
  const others = reader({ both: true, pages: [page], rule, stage: "no" });
  assert.equal(others.say("precio(fusilero)"), "80 de alimento y 70 de madera");
});
test("Una página nueva que explica algo de la revisión no pasa sin decirlo", () => {
  for (const says of [
    "Comprá yerba en una metrópoli.",
    "El pueblo te tiene lealtad.",
    "Hacé un pacto.",
    "Cuesta {regla(531, 0)} de oro.",
    "- Algo\n  - Cada género",
    "| Qué | Cuánto |\n| --- | --- |\n| Las obras mayores | Sí |",
  ]) {
    assert.match(wrong(sheet(says)), /es de la revisión/, says);
    assert.equal(wrong(sheet(says, { head: "rige: revision\n" })), "", says);
  }
  assert.match(
    wrong(sheet("Salí a hostigar.", { head: "rige: revision\n" })),
    /rige: pelea/,
  );
  assert.equal(wrong(sheet("Salí a hostigar.", { head: "rige: pelea\n" })), "");
  assert.equal(wrong(sheet("{rige revision} Hacé un pacto.")), "");
  // What a mark says goes for all that hangs from it, and no further.
  const tree = (after) =>
    `::: arbol\n- {rige revision} Nuevo\n  - Un pacto\n${after}\n:::`;
  assert.equal(wrong(sheet(tree("- Otro"))), "");
  assert.match(wrong(sheet(tree("- Otro pacto"))), /es de la revisión/);
  assert.match(
    wrong(sheet("{rige revision} Nuevo.\n\nUn pacto.")),
    /es de la revisión/,
  );
  // The page already says it: twice would hide it.
  assert.match(
    wrong(sheet("{rige revision} Algo.", { head: "rige: revision\n" })),
    /la página entera ya dice/,
  );
});
test("Las páginas que esperan son las que tienen que esperar", () => {
  const waits = (what) =>
    all.flatMap((p) => (p.rige === what ? [p.id] : [])).sort();
  for (const id of ["lealtad", "sequias", "pactos", "generos", "metropolis"])
    assert.ok(waits("revision").includes(id), id);
  for (const id of ["obras-mayores", "obras-mayores-tabla", "metropolis-hoy"])
    assert.ok(waits("revision").includes(id), id);
  for (const id of ["caminos", "pasos"])
    assert.ok(waits("revision").includes(id), id);
  assert.ok(waits("pelea").includes("cruce"));
});
test("El sitio se escribe con lo de hoy, y trae lo demás escondido", () => {
  const template = readFileSync(
    new URL("../portada/cartilla.html", import.meta.url),
    "utf8",
  );
  const built = (stage) =>
    new Map(
      site(template, () => "/assets/a.json", {
        all,
        places: worlds(),
        rule,
        stage,
      }),
    );
  const before = built("no"),
    file = (id) => before.get(`cartilla/${id}.html`);
  assert.match(
    file("generos"),
    /<p class="aun" data-hasta="revision"><b>Todavía no rige/,
  );
  assert.match(file("ciudades"), /data-rige="revision" hidden>Las más grandes/);
  assert.match(
    built("rige").get("cartilla/generos.html"),
    /<p class="aun" data-hasta="revision" hidden>/,
  );
  // Without a date, before it and after it.
  const dated = (day) => `"DOMINIOS_REVISION": "${day}"`;
  assert.equal(stageAt(dated("")), "no");
  assert.equal(stageAt(dated("2027-01-20T21:00:00-03:00"), 0), "no");
  assert.equal(stageAt(dated("2027-01-20T21:00:00-03:00"), 3e12), "rige");
  for (const html of before.values())
    assert.match(html, /href="\/login\?cronica">Leer la Crónica/);
});
test("Lo que se esconde se saca entero, con lo que tiene adentro", () => {
  const html =
    '<ul><li data-rige="revision"><span>A</span><ul><li>B</li></ul></li><li>C</li></ul>';
  assert.equal(visible(ruled(html, "no")), "<ul><li>C</li></ul>");
  assert.equal(visible(ruled(ruled(html, "no"), "rige")), html);
});

// The regions ------------------------------------------------------------------------
test("Dice qué género da cada tierra, y es el de las reglas", () => {
  // As docs/generos.md tells it, by hand.
  const made = {
    Aguardiente: "Catamarca, Mendoza y San Juan",
    Coca: "La Paz",
    Tabaco: "Corrientes, Salta y Tucumán",
    Tasajo: "Banda Oriental, Buenos Aires, Entre Ríos y Santa Fe",
    Tejidos: "Córdoba, San Luis y Santiago del Estero",
    Yerba: "Paraguay y Rio Grande do Sul",
  };
  const html = reader({ pages: all, rule }).body(at("generos")),
    rows = new Map(
      [...html.matchAll(/<tr><td>([^<]+)<\/td><td>([^<]+)<\/td><td>/g)].map(
        ([, ware, lands]) => [ware, lands],
      ),
    );
  for (const [ware, lands] of Object.entries(made))
    assert.equal(rows.get(ware), lands, ware);
  assert.match(
    rows.get("Efectos de ultramar"),
    /entran por .*Buenos Aires.*Montevideo.*Valparaíso/,
  );
  // The drawing says the same, with words.
  const map = /<svg class="regiones"[^]*?<\/svg>/.exec(html)[0];
  for (const [ware, lands] of Object.entries(made))
    for (const land of lands.split(/, | y /))
      assert.ok(
        map.includes(`<title>${land}: ${ware.toLowerCase()}</title>`),
        land,
      );
  assert.match(map, /role="img" aria-label="Mapa/);
  // And the tree, which writes them where they belong.
  const tree = reader({ pages: all, rule }).text(at("arbol-generos"));
  assert.ok(tree.includes(`Tabaco, en ${made.Tabaco}`));
});

// The great cities -----------------------------------------------------------------------
const CITIES = JSON.parse(
  /CITY_NAMES = (\[[^\]]*\])/
    .exec(
      readFileSync(
        new URL("../../servidor/src/mundo.ts", import.meta.url),
        "utf8",
      ),
    )[1]
    .replace(/,\s*\]$/, "]"),
);
const cards = (html) =>
  [...html.matchAll(/<summary>([^<]+): ([^<]+)<\/summary>([^]*?)<\/details>/g)]
    .map(([, city, title, inside]) => ({
      city: CITIES.indexOf(city) + 1,
      inside,
      title,
    }))
    .filter(({ city }) => city);
test("Cada día hay una ficha por metrópoli, la de su época y ninguna más", () => {
  for (let day = 0; day < rule(73); day++) {
    const book = onDay(day),
      got = cards(book.body(book.page("metropolis-hoy"))),
      chapter = rule(71, day) - 1;
    assert.deepEqual(
      got.map(({ city }) => city),
      [...GREAT],
      `día ${day}`,
    );
    for (const { city, inside, title } of got) {
      const { buys, row, sells, shut } = timeOf(rule, city, chapter),
        line = (what) =>
          new RegExp(`<b>${what} por día:</b> ([^<]*)`).exec(inside)?.[1];
      assert.equal(title, TIMES[row][0], `${CITIES[city - 1]}, día ${day}`);
      assert.equal(/Está cerrada/.test(inside), !!shut);
      if (shut) continue;
      for (const [what, wares] of [
        ["Vende", sells],
        ["Compra", buys],
      ])
        assert.equal(
          [...line(what).matchAll(/\([\d.,]+\)/g)].length,
          wares.length,
          `${CITIES[city - 1]}, día ${day}: ${line(what)}`,
        );
    }
  }
});
test("Las fichas con números a mano: Buenos Aires y Salta", () => {
  const card = (day, name) => {
    const book = onDay(day);
    return cards(book.body(book.page("metropolis-hoy"))).find(
      ({ city }) => CITIES[city - 1] === name,
    ).inside;
  };
  assert.match(
    card(0, "Buenos Aires"),
    /Vende por día:<\/b> yerba \(200\) y efectos de ultramar \(40\)\./,
  );
  // Its fair of mules only opens in the chapter of the day 49.
  assert.doesNotMatch(card(48, "Salta"), /Vende[^<]*<\/b>[^<]*mulas/);
  assert.match(card(49, "Salta"), /Vende[^<]*<\/b>[^<]*mulas/);
});
test("Una época que no llegó no viaja, ni deja ver que existe", () => {
  const bare = (pages) => JSON.stringify(pages);
  const still = bare(begun(all, () => false));
  for (const [title, why] of TIMES) {
    assert.ok(!still.includes(why), title);
  }
  // Who has no answer from the server reads where else to look.
  assert.match(still, /recargá con conexión/);
  const on = {
      groups: GROUPS,
      pages: all,
      places: [{ id: "uno", name: "Mundo 1", pace: 1, since: 0 }],
      rule,
      stage: "abierta",
    },
    ask = (day) => news(on, day, { page: "metropolis-hoy", want: "hoja" });
  // The cover is the same one, so nobody has to fetch it again.
  assert.equal(news(on, 0, { want: "hoja" }), null);
  for (const day of [0, 30, 48, 49, 89]) {
    const chapter = rule(71, day) - 1,
      html = ask(day),
      said = new Set(
        GREAT.map((city) => TIMES[timeOf(rule, city, chapter).row][1]),
      );
    for (const [, why] of TIMES)
      assert.equal(html.includes(why), said.has(why), `día ${day}: ${why}`);
    assert.doesNotMatch(html, /recargá con conexión|regla\(|until|when/);
  }
});

// Whoever reads --------------------------------------------------------------------------
const town = {
  id: 1,
  land: [0, 1, 2, 3, 4, 0, 3, 4, 1, 2, 3, 0, 4, 1],
  levels: PLACES.map((_, n) => (n ? 3 : 7)),
  loyalty: { aim: 72, causes: [], slots: [], value: 65 },
  name: "San Telmo",
  region: {
    far: 0.5,
    free: 0,
    help: { city: GREAT[0], kind: 1, part: 0.08 },
    port: GREAT[0],
  },
  troops: { 2: 30, 3: 5, 4: 12 },
  wares: { stock: [12, 0, 0, 0, 3, 0, 0] },
  x: 0,
  y: 0,
};
const world = {
  city: (n) => CITIES[n - 1],
  fame: (n) => (n === GREAT[0] ? 55 : 0),
  free: 2,
  guarded: true,
  moving: 1,
  now: 10,
  pacts: { asked: 1, have: 2, most: 3 },
  posts: [1, 3],
  raising: false,
};
const who = (more = {}) =>
  situation({
    leader: { faction: 3, skill: 1 },
    many: false,
    rule,
    town,
    world: { ...world, ...more },
  });
test("«Lo tuyo» habla del pueblo de quien lee, y solo con la partida abierta", () => {
  const mine = reader({ mine: who(), pages: all, rule }),
    guest = reader({ pages: all, rule });
  const says = {
    caminos: /Tenés 1 viaje en camino, y hay 2 chasquis libres en este pueblo/,
    cruce: /tenés 47 soldados, 12 jinetes.*protección de bienvenida/,
    generos: /Tenés guardado 12 de tabaco y 3 de tejidos/,
    lealtad: /La lealtad está en 65 y sube hasta 72/,
    metropolis: /Te ayuda .*Tu reputación ya cuenta para el favor de/,
    "obras-mayores": /Te falta la comandancia en nivel 10: la tenés en 7/,
    pactos: /Tenés 2 pactos, de 3 que podés tener.*espera una propuesta/,
    pasos: /podés tener 3 puestos o guardias, y tenés 1/,
    sequias: /los pozos te cuestan/,
  };
  for (const [id, words] of Object.entries(says)) {
    assert.match(mine.text(at(id)), words, id);
    assert.match(mine.body(at(id)), /<aside class="tuyo"><b>Lo tuyo/, id);
    assert.doesNotMatch(guest.body(at(id)), /Lo tuyo|class="tuyo"/, id);
  }
  // The trees say it too.
  for (const id of ["lealtad", "generos", "metropolis", "guerra", "diplomacia"])
    assert.match(mine.body(at(`arbol-${id}`)), /class="tuyo"/, id);
});
test("A quien no tiene nada se lo dice con un «no»", () => {
  const mine = reader({
      mine: who({
        free: 0,
        moving: 0,
        pacts: { asked: 0, have: 0, most: 3 },
        posts: [0, 3],
      }),
      pages: all,
      rule,
    }),
    says = {
      caminos: /No tenés a nadie en camino, y no hay ningún chasqui libre/,
      pactos: /No tenés ningún pacto, de 3 que podés tener/,
      pasos: /podés tener 3 puestos o guardias, y todavía no tenés ninguno/,
    };
  for (const [id, words] of Object.entries(says))
    assert.match(mine.text(at(id)), words, id);
});
test("Lo que el mundo no dio todavía no deja un cuadro vacío", () => {
  const early = situation({
      leader: { faction: 3, skill: 1 },
      many: false,
      rule,
      town: { ...town, loyalty: undefined, region: undefined },
      world: { ...world, pacts: undefined, posts: undefined },
    }),
    book = reader({ mine: early, pages: all, rule });
  for (const id of ["lealtad", "generos", "metropolis", "pactos", "pasos"])
    assert.doesNotMatch(book.body(at(id)), /class="tuyo"/, id);
  // In a battle there is no world to ask about.
  const fight = reader({
    mine: situation({
      leader: { faction: 3, skill: 1 },
      many: false,
      rule,
      town,
    }),
    pages: all,
    rule,
  });
  assert.doesNotMatch(fight.body(at("cruce")), /class="tuyo"/);
});
test("Un nombre no puede meter nada en la página", () => {
  const html = reader({
    mine: who({ city: () => "<img src=x onerror=alert(1)>" }),
    pages: all,
    rule,
  }).body(at("metropolis"));
  assert.doesNotMatch(html, /<img/);
});
test("Cada valor de «Lo tuyo» se usa, y ninguna página pide otro", () => {
  const used = new Set(
    all.flatMap((p) =>
      p.sections.flatMap((s) =>
        s.parts.flatMap(({ html, mine }) =>
          [...html.matchAll(/\{(mis?_\w+)\}/g)].map(([, name]) => {
            assert.ok(mine, `${p.id}: {${name}} va adentro de «::: tuyo»`);
            return name;
          }),
        ),
      ),
    ),
  );
  assert.deepEqual([...used].sort(), [...OWN].sort());
});

// Recipes and fixed numbers -----------------------------------------------------------------
test("Cada receta tiene un botón que lleva a donde se hace", () => {
  const without = all.flatMap((page) => {
    const how = page.sections
      .find((s) => s.name === "Cómo hago")
      .parts.map((p) => p.html)
      .join("");
    return how
      .split("<h3 ")
      .slice(1)
      .flatMap((one) => {
        const id = `${page.id}#${/^id="([^"]+)"/.exec(one)[1]}`;
        return /\{(?:ir|[Pp]ide)\s/.test(one) ? [] : [id];
      });
  });
  assert.deepEqual(without, []);
});
test("Lo que se hace sin pueblo o sin entrar tiene botón solo para quien le sirve", () => {
  const doors = (on) => {
    const book = reader({ pages: all, rule, ...on });
    return all
      .flatMap((p) => [
        ...book
          .body(p)
          .matchAll(/data-ir="(faccion|fundar)"|href="(\/login#\w+)"/g),
      ])
      .map(([, door, link]) => door ?? link);
  };
  assert.deepEqual(doors({}), []);
  assert.deepEqual(doors({ mine: who() }), []);
  assert.deepEqual(doors({ homeless: true }).sort(), ["faccion", "fundar"]);
  assert.deepEqual(doors({ outside: true }), ["/login#recuperar"]);
  const accounts = readFileSync(
    new URL("../src/accounts.js", import.meta.url),
    "utf8",
  );
  assert.match(accounts, /location\.hash === "#recuperar"/);
});
test("Cada botón lleva a algún lado, también los del menú", () => {
  const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8"),
    go = main.slice(main.indexOf("  go(where) {"));
  for (const door of [
    "cronica",
    "marcador",
    "menu",
    "practica",
    ...Object.keys(LANDING),
  ]) {
    assert.ok(DOORS[door] ?? LANDING[door]);
    assert.match(go.slice(0, 700), new RegExp(`${door}: \\(\\) =>`), door);
  }
  for (const door of Object.keys(DOORS)) assert.ok(!WORKS[door], door);
});
test("Los números sin regla están en un solo lugar, y uno nuevo avisa", () => {
  assert.deepEqual(unlisted(all), []);
  const more = [...all, compile("prueba", sheet("Son {fijo siete} cosas."))];
  assert.match(unlisted(more)[0], /^prueba.md: \{fijo siete\} es nuevo/);
  const less = all.filter((p) => p.id !== "leva");
  assert.match(unlisted(less)[0], /leva/);
  // What can be proved is.
  const proofs = new Set(Object.values(FIXED).flatMap(Object.values));
  let proved = 0;
  for (const proof of proofs) {
    if (typeof proof === "string") continue;
    proved++;
    assert.ok(proof.why);
    if (proof.test) assert.ok(proof.test(rule), proof.why);
    else
      assert.match(
        readFileSync(
          new URL(`../../${proof.in.path}`, import.meta.url),
          "utf8",
        ),
        proof.says,
        proof.why,
      );
  }
  assert.ok(proved >= 7);
  assert.equal(OUTSKIRTS < LOTS, true);
});
