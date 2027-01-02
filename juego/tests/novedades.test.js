import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { GREAT } from "../../reglas/metropolis.js";
import { rulebook } from "../src/game.js";
import { WORDS } from "../src/hojas.js";
import {
  TRUCE,
  UPDATES,
  dateOf,
  lastSeen,
  later,
  pending,
  published,
} from "../src/novedades.js";
import { revisionIn } from "../tools/fecha.js";

const KEY = "caudillos-novedades";
/** The browser's memory, as a player would have it. */
function memory(seen) {
  const kept = new Map(seen === undefined ? [] : [[KEY, seen]]);
  const box = {
    getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => kept.set(k, String(v)),
  };
  return Object.assign(() => box, { kept });
}
const list = [
  { id: "2027-01-10-2", title: "C", items: [] },
  { id: "2027-01-10", title: "B", items: [] },
  { id: "2026-12-27", title: "A", items: [] },
];

test("Quien ya jugaba ve lo último una sola vez", () => {
  const store = memory();
  assert.equal(pending(list, { veteran: true, store }), list[0]);
  assert.equal(lastSeen(store), list[0].id);
  assert.equal(pending(list, { veteran: true, store }), null);
});
test("Una actualización nueva se muestra aunque se haya visto la anterior", () => {
  for (const seen of ["2026-12-27", "2027-01-10"])
    assert.equal(
      pending(list, { veteran: true, store: memory(seen) }),
      list[0],
    );
});
test("Para quien recién llega no hay nada nuevo, ni después de fundar", () => {
  const store = memory();
  assert.equal(pending(list, { veteran: false, store }), null);
  assert.equal(pending(list, { veteran: true, store }), null);
  // The next one does reach them.
  const next = [{ id: "2027-02-01", title: "D", items: [] }, ...list];
  assert.equal(pending(next, { veteran: true, store }), next[0]);
});
test("Si el navegador no recuerda, no se abre sola", () => {
  const refuses = () => {
    throw new Error("SecurityError");
  };
  const full = () => ({ getItem: () => null, setItem: refuses });
  const forgets = () => ({ getItem: () => null, setItem() {} });
  for (const store of [refuses, full, forgets, () => null])
    for (const veteran of [true, false])
      assert.equal(pending(list, { veteran, store }), null);
});
test("Un dato roto cuenta como no haber visto nada", () => {
  for (const junk of ["", "null", "zzz", "{}", "2026-12"]) {
    assert.equal(lastSeen(memory(junk)), "");
    assert.equal(
      pending(list, { veteran: true, store: memory(junk) }),
      list[0],
    );
  }
});
test("Volver a una versión anterior del juego no repite ni borra", () => {
  const store = memory("2027-03-01");
  assert.equal(pending(list, { veteran: true, store }), null);
  assert.equal(lastSeen(store), "2027-03-01");
  assert.equal(pending([], { veteran: true, store: memory() }), null);
});
test("La décima del día viene después de la novena", () => {
  const updates = ["2026-12-28-10", "2026-12-28-9", "2026-12-28"].map((id) => ({
    id,
  }));
  const store = memory("2026-12-28-9");
  assert.equal(pending(updates, { veteran: true, store }), updates[0]);
  assert.equal(pending(updates, { veteran: true, store }), null);
  assert(later("2026-12-29", "2026-12-28-10") > 0);
  assert(later("", "2026-12-28") < 0);
});
test("Una carta se ve una vez, aunque ya haya algo más nuevo", () => {
  const letter = { id: "2027-01-10", letter: {} },
    updates = [{ id: "2027-01-12" }, letter, { id: "2026-12-27" }];
  const store = memory("2026-12-27");
  assert.equal(pending(updates, { veteran: true, store }), letter);
  assert.equal(pending(updates, { veteran: true, store }), updates[0]);
  assert.equal(pending(updates, { veteran: true, store }), null);
  // Whoever has just arrived has nobody to thank yet.
  const fresh = memory();
  assert.equal(pending(updates, { veteran: false, store: fresh }), null);
  assert.equal(pending(updates, { veteran: true, store: fresh }), null);
});
test("Con un ataque o una batalla encima, la carta espera sin perderse", () => {
  const letter = { id: "2027-01-10", letter: {} },
    updates = [letter, { id: "2026-12-27" }];
  const store = memory("2026-12-27");
  const at = (peace) => pending(updates, { veteran: true, store, peace });
  assert.equal(at(false), null);
  assert.equal(lastSeen(store), "2026-12-27");
  assert.equal(at(true), letter);
  assert.equal(at(true), null);
  // What is not a letter does not wait.
  assert.equal(
    pending(list, { veteran: true, store: memory(), peace: false }),
    list[0],
  );
});
test("La fecha se lee", () => {
  assert.equal(dateOf("2026-12-27"), "27 de diciembre");
  assert.equal(dateOf("2027-01-03-2"), "3 de enero");
});
const BEGINS = Date.parse("2027-02-10T21:00:00-03:00");
test("Sin fecha nadie se entera de la revisión", () => {
  assert.equal(published(0), UPDATES);
  assert.equal(published(revisionIn('{ "DOMINIOS_REVISION": "" }')), UPDATES);
  assert.equal(published(revisionIn("{}")), UPDATES);
});
test("Con fecha hay que decir qué día se publica", () => {
  assert.throws(() => published(BEGINS, ""), /ANNOUNCED/);
  // The settings as they are today have to be enough to build the game.
  assert.ok(published(revisionIn()).length);
});
test("La revisión se cuenta con su fecha, una sola vez y en su lugar", () => {
  const settings =
      '"vars": { "DOMINIOS_REVISION": "2027-02-10T21:00:00-03:00" }',
    all = published(revisionIn(settings), "2027-02-01");
  assert.equal(all.length, UPDATES.length + 1);
  assert.equal(all[0].id, "2027-02-01");
  assert.match(all[0].title, /miércoles 10 de febrero$/);
  const told = JSON.stringify(all[0]);
  assert.match(told, /Empieza el miércoles 10 de febrero, a las 21/);
  assert.match(
    told,
    /Los sitios se abren después, el sábado 13 de febrero a las 21/,
  );
  // Whoever had seen everything until then gets to see it.
  const store = memory(UPDATES[0].id);
  assert.equal(pending(all, { veteran: true, store }), all[0]);
  // What comes later goes on top of it.
  const before = published(BEGINS, "2026-12-27-90");
  assert.deepEqual(
    before.map((u) => u.id),
    before
      .map((u) => u.id)
      .sort(later)
      .reverse(),
  );
  const at = (hour) =>
    published(Date.parse(`2027-02-10T${hour}:00-03:00`), "2027-02-01")[0]
      .items[0].title;
  assert.match(at("01:00"), /, a la 1$/);
  assert.match(at("00:00"), /, a las 0$/);
  assert.match(at("20:30"), /, a las 20:30$/);
});
test("Los sitios se abren cuando dicen las reglas", () => {
  const rule = rulebook(
    new WebAssembly.Module(
      readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
    ),
  );
  assert.equal(TRUCE, rule(530));
  // And these are written as words.
  const [{ items }] = published(BEGINS, "2027-02-01"),
    about = (title) => items.find((it) => it.title.includes(title)),
    works = about("Obras mayores"),
    [more, , last] = [0, 1, 2].map((n) => rule(725, n));
  assert.equal(
    works.title,
    `Obras mayores, del nivel ${last + 1} al ${last + more}`,
  );
  assert.match(works.text, new RegExp(`Con la comandancia en ${last},`));
  assert.match(works.text, new RegExp(`crecer ${WORDS[more]} niveles más`));
  assert.match(works.text, rule(725, 1) === 1 ? /Es una a la vez/ : /^$/);
  const cities = about("que nadie ataca");
  assert.equal(cities.title.toLowerCase().split(" ")[0], WORDS[GREAT.length]);
  assert.match(cities.text, new RegExp(`y otras ${WORDS[GREAT.length - 3]} `));
  const others = items.filter(
    (it) => it !== works && it !== cities && it !== items[0],
  );
  for (const { title, text } of others)
    assert.doesNotMatch(
      text.replace("de 0 a 100", "").replace("llegue a 0", ""),
      /\b\d+\b(?! de )/,
      title,
    );
});
test("Cada cosa de la revisión lleva a una página que existe", () => {
  const [{ items }] = published(BEGINS, "2027-02-01");
  for (const { title, more } of items) {
    assert.ok(more?.length, title);
    for (const [says, page] of more) {
      assert.ok(says, title);
      if (!page) continue;
      const file = new URL(`../../docs/cartilla/${page}.md`, import.meta.url);
      assert.ok(existsSync(file), `${title}: ${page}`);
    }
  }
});
test("Lo publicado está completo, en orden y con archivos livianos", () => {
  const all = published(BEGINS, "2027-02-01"),
    ids = all.map((u) => u.id);
  assert.deepEqual(ids, [...new Set(ids)].sort(later).reverse());
  for (const { id, title, items } of all) {
    assert.match(id, /^\d{4}-\d\d-\d\d(-\d+)?$/);
    assert(title && items.length);
    for (const it of items) {
      assert(it.title && it.text, id);
      // They go inside the page and inside attributes as they are.
      assert.doesNotMatch(it.title + it.text + (it.alt ?? ""), /["<>&]/);
      if (it.link) assert.match(it.link[1], /^https:\/\/[^"<>\s]+$/);
      if (!it.video && !it.poster) continue;
      assert(it.alt && it.poster, it.title);
      const at = (f) => new URL("../public/" + f, import.meta.url);
      for (const [file, most] of [
        [it.video, 900_000],
        [it.poster, 60_000],
      ].filter(([file]) => file)) {
        assert(existsSync(at(file)), file);
        assert(statSync(at(file)).size <= most, file + " pesa de más");
      }
      if (!it.video) continue;
      const film = readFileSync(at(it.video)).toString("latin1");
      assert(film.includes("avc1"), it.video + " no es H.264");
      assert(!film.includes("mp4a"), it.video + " tiene sonido");
      // The index goes first, so that it starts without reading it whole.
      assert(film.indexOf("moov") < film.indexOf("mdat"), it.video);
    }
  }
});
