import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OUTER, PLACES } from "../../reglas/lugares.js";
import { rulebook } from "../src/game.js";
import {
  arriving,
  brigade,
  callable,
  callUp,
  cramped,
  fallen,
  household,
  jobsFor,
  ledger,
  LIFE,
  mended,
  peonsFor,
  reaped,
  recruitable,
  relief,
  roomAt,
  shortages,
} from "../src/poblacion.js";

const module = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module),
  sums = ledger(module);
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} ${b}`);
const [LADS, MEN] = [5, 7];
/** Fifty women, thirty men and forty who are too young or too old. */
const FOLK = [10, 10, 5, 5, 5, 5, 50, 30, 3, 2];
const total = (list) => list.reduce((a, b) => a + b, 0);
/** Works of level 2 for the four goods, which need 24 villagers. */
const town = (more = {}) => {
  const folk = more.folk ?? FOLK;
  return {
    id: 1,
    name: "Rincón",
    land: [0, 1, 2, 3, 4, 4],
    levels: [3, 2, 2, 2, 2, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    gives: [100, 80, 60, 80, 0],
    meat: 0,
    sky: 1,
    res: [500, 500, 500, 500, 500],
    hands: [0, 0, 0, 0, 0],
    people: total(folk),
    troops: [10, 4, 2, 0],
    mouths: 16,
    wagons: 0,
    rations: 0,
    wages: 0,
    room: 200,
    calm: 0,
    barred: 0,
    jobs: [],
    ...more,
    // The server also sends the part of a person each group is owed.
    folk: [...folk, ...new Array(10).fill(0)],
  };
};
const but = (changes) => FOLK.map((n, g) => changes[g] ?? n);
const BREAD = rule(88),
  DUTY = rule(130);

test("Las cuentas del pueblo cierran", () => {
  const s = sums(town());
  assert.equal(s.people, 125);
  // Neither the thirty youngest nor the five oldest work.
  assert.deepEqual(
    [s.able, s.needed, s.covered, s.idle, s.share],
    [90, 24, 24, 66, 1],
  );
  assert.deepEqual(s.gross, [100, 80, 60, 80, 0]);
  const eaten = 10 * rule(7, 2) + 4 * rule(7, 3) + 2 * rule(7, 4);
  near(s.eaten.people, (95 + 30 * rule(131)) * BREAD);
  assert.equal(s.eaten.troops, eaten);
  assert.equal(s.paid.troops, 18);
  assert.equal(s.paid.peons, 24 * rule(87, 0));
  near(s.duties, 125 * DUTY);
  near(s.net[0], 100 - s.eaten.people - eaten);
  near(s.net[2], 60 + 125 * DUTY - 24 - 18);
});
test("Conchabar rinde más, cuesta oro y no puede con quien no está", () => {
  const t = town();
  assert.equal(jobsFor(rule, t, 0), 4);
  assert.equal(peonsFor(rule, t, 0), 6);
  assert.equal(jobsFor(rule, t, 4), 0);
  const s = sums(t, { hands: [4, 0, 0, 0, 0] });
  assert.equal(s.gross[0], 150);
  assert.equal(s.paid.hands, 4 * rule(87, 1));
  assert.equal(s.idle, 62);
  // Children do not count, however many there are.
  const few = town({ folk: [40, 40, 0, 0, 0, 0, 26, 0, 9, 9] });
  assert.equal(sums(few, { hands: [4, 0, 0, 0, 0] }).hands[0], 2);
  // Asking what would happen changes nothing.
  assert.deepEqual(t, town());
});
test("Sin oro el peón trabaja a media fuerza y nunca a cero", () => {
  const s = sums(town({ res: [500, 500, 0, 500, 500], wages: 90 }));
  assert.equal(s.honest, 0);
  assert.equal(s.share, rule(85, 24 * rule(132), 24));
  assert.ok(s.share > 0.5);
});
test("Reclutar saca hombres y se sabe qué se pierde", () => {
  const t = town();
  assert.equal(recruitable(rule, t, 2), 30);
  // A cart takes a family, and there have to be enough of every age.
  assert.equal(recruitable(rule, t, 5), 5);
  assert.equal(recruitable(rule, town({ folk: but({ [MEN]: 2 }) }), 5), 0);
  const s = sums(t, { recruits: [30, 0, 0, 0] });
  assert.deepEqual([s.people, s.able, s.share], [95, 60, 1]);
  assert.equal(s.paid.troops, 18 + 30);
  const cart = sums(t, { recruits: [0, 0, 0, 1] });
  assert.equal(cart.people, 125 - rule(89, 5));
  const women = town({ folk: but({ 6: 10 }) });
  const less = sums(women, { recruits: [30, 0, 0, 0] });
  assert.deepEqual([less.covered, less.share], [20, rule(85, 20, 24)]);
  assert.equal(less.gross[1], 80 * less.share);
  // Those who are still training will have to be paid too.
  const training = town({ jobs: [{ kind: "tropa", what: 4, qty: 3 }] });
  assert.equal(sums(training).paid.troops, 18);
  assert.equal(sums(training, { training: true }).paid.troops, 24);
});
test("A los muchachos solo se los puede llamar cuando no quedan hombres", () => {
  assert.equal(callable(town()), 0);
  const t = town({ folk: but({ [MEN]: 0 }) });
  assert.equal(callable(t), 5);
  const s = sums(t, { lads: true, recruits: [3, 0, 0, 0] });
  assert.deepEqual([s.people, s.able], [92, 57]);
  assert.equal(t.folk[LADS], 5);
});
test("Llega gente mientras haya lugar y qué comer", () => {
  const come = (more) => {
    const t = town({ troops: [0, 0, 0, 0], ...more });
    return arriving(rule, t, sums(t)).come;
  };
  // With no bread to spare nor soldiers, the pace is the usual one.
  const even = { rations: 60 };
  assert.equal(come({ ...even, draw: [0, 0, 0, 0] }), rule(83, 200));
  assert.equal(come({ room: 141 }), 0);
  assert.equal(come({ room: 143 }), 2);
  assert.equal(come({ rations: 90 }), 0);
  // Those who are needed to work the land always come.
  const few = [0, 0, 0, 0, 0, 0, 22, 0, 0, 0];
  assert.equal(come({ rations: 90, folk: few }), 2);
  assert.equal(come({ rations: 200, res: [0, 0, 9, 0, 0] }), 0);
  assert.ok(roomAt(rule, town(), 6, 4) > roomAt(rule, town(), 6, 3));
});
test("El buen nombre, el alimento y la tropa traen gente", () => {
  const at = (more) => {
    const t = town(more);
    return arriving(rule, t, sums(t));
  };
  const none = { rations: 60, troops: [0, 0, 0, 0], room: 400 };
  const plain = at(none).come;
  assert.ok(at({ ...none, draw: [0.15, 0.1, 0.15, 0.2] }).come > plain);
  assert.ok(at({ ...none, draw: [-0.15, 0, -0.15, -0.2] }).come < plain);
  assert.ok(at({ room: 400 }).come > plain, "bread to spare and soldiers");
  // More women, more children, but none where nobody fits.
  const [some, more] = [30, 60].map(
    (women) => at({ room: 400, folk: but({ 6: women }) }).born,
  );
  assert.ok(some > 0 && more > some);
  assert.equal(at({ room: 141 }).born, 0);
  // The panel says how much each thing does, and what to do about it.
  const { census } = panels();
  const text = words(census(town({ room: 400, draw: [-0.03, 0.1, 0, 0.2] })));
  assert.match(text, /Llegan \d+ personas por hora y nacen \d+ chicos/);
  assert.match(text, /Qué trae gente Hoy crece más rápido/);
  assert.match(text, /Tu nombre en las ciudades .+? \+20 %/);
  assert.match(text, /Trato con la Iglesia .+? −3 %/);
  assert.match(text, /Pueblos originarios .+? 0 %/);
  assert.doesNotMatch(text, /Misión/);
  // From the day when it counts, a Guaraní town has a row of its own.
  const by = town({ room: 400, draw: [-0.03, 0, 0, 0, 0.1], region: {} });
  const near = words(census(by));
  assert.match(near, /Trato con la Iglesia .+? −3 %/);
  assert.match(near, /Misión cercana .+? \+10 %/);
  assert.ok(at({ ...none, draw: [0, 0, 0, 0, 0.1] }).come > plain);
});
test("Avisa lo que se gasta de más y cuánto dura", () => {
  assert.deepEqual(shortages(sums(town()), [500, 0, 500]), []);
  // Fifty more than what comes in.
  const [gold, ...rest] = shortages(
    sums(town({ wages: 60 + 125 * DUTY - 42 + 50 })),
    [500, 0, 500],
  );
  assert.deepEqual([gold.good, gold.hours, rest.length], [2, 10, 0]);
});

const panels = (t, { at = 1000, pace = 1, reports, shield = 0 } = {}) =>
  household({
    clockTag: (at) => `<time>${at}</time>`,
    day: () => 0,
    fmt: (n) => String(Math.floor(n)),
    goods: ["alimento", "madera", "oro", "piedra", "cueros"],
    has: (o, r) => o.res[r],
    icon: "",
    now: () => at,
    pace: () => pace,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    rule: () => rule,
    safe: (text) => text.replaceAll("<", "&lt;"),
    span: (s) => `${Math.round(s / 3600)} h`,
    state: () => ({ reports, shield }),
    sums: () => sums,
    tile: () => "",
    wares: ["Alimento", "Madera", "Oro", "Piedra", "Cueros"],
    works: [0, 1, 2, 3, 4].map(() => ({
      the: "las obras",
      at: "en las obras",
      many: true,
    })),
  });
const words = (html) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,])/g, "$1");

test("Antes de reclutar dice lo que cuesta y lo que se pierde", () => {
  const t = town(),
    { toll } = panels();
  assert.equal(
    words(toll(t, 2, 1)),
    "En el pueblo quedan 29 hombres de 18 a 49 años. Come 2 de alimento y cobra 1 de oro por hora.",
  );
  assert.match(
    words(toll(t, 2, 29)),
    /queda un hombre de 18 a 49 años\. Comen/,
  );
  assert.match(words(toll(t, 2, 30)), /no quedan hombres de 18 a 49 años/);
  assert.match(
    words(toll(town({ folk: but({ 6: 10 }) }), 2, 30)),
    /Van a faltar 4 peones: el pueblo va a producir un \d+ % menos/,
  );
  assert.match(
    words(toll(town({ folk: but({ 6: 0 }), hands: [4, 0, 0, 0, 0] }), 2, 14)),
    /2 conchabados dejan su trabajo/,
  );
  assert.match(
    words(toll(town({ wages: 68 }), 4, 4)),
    // The four of them also stop buying in the shops.
    /El oro va a quedar en −10 por hora/,
  );
});
test("La milicia trae su ropa, y la cuenta no le cobra a nadie por ella", () => {
  const t = (jobs = []) => town({ jobs, region: { spare: 0 } });
  const shame = (...of) => sums(...of).wares.disgrace,
    train = (what) => [{ kind: "tropa", qty: 6, what }];
  const now = shame(t());
  assert.ok(now > 0);
  near(shame(t(train(20)), { training: true }), now);
  near(shame(t(train(2)), { training: true }), now + 6 * rule(87, 2) * 0.5);
  near(
    shame(t(), { plain: 6, recruits: [6, 0, 0, 0], unpaid: 6 * rule(87, 2) }),
    now,
  );
});
test("La pirámide muestra a todos y marca a la tropa entre los hombres", () => {
  const html = panels().census(town()),
    text = words(html);
  assert.match(text, /141 habitantes en Rincón\. Hay lugar para 200\./);
  // The oldest go on top, the women first and then the men.
  assert.match(
    text,
    /Mujeres Años Hombres 3 50 y más 2 50 18 a 49 46, 16 en la tropa 5 14 a 17 5 5 10 a 13 5 10 0 a 9 10 /,
  );
  assert.match(text, /16 están en la tropa/);
  assert.match(text, /Peones[^.]+\. 24 de 24/);
  assert.match(
    text,
    /Pueden trabajar 50 mujeres, 30 hombres y 10 de 14 a 17 años/,
  );
  assert.doesNotMatch(text, /las mujeres sostienen/);
  assert.match(html, /<caption>.+<\/caption>/);
  assert.equal(html.match(/<th scope="row">/g).length, 5);
  const war = town({ folk: but({ [MEN]: 2 }) });
  assert.match(words(panels().census(war)), /las mujeres sostienen el campo/);
  // The carts of settlers are not soldiers.
  const cart = town({ mouths: 17, wagons: 1 });
  assert.match(words(panels().census(cart)), /16 están en la tropa/);
});
test("Nadie carga con una leva que no hizo", () => {
  const HOUR = 3.6e6,
    levy = rule(128) * HOUR,
    says = (barred, pace) =>
      words(panels(undefined, { pace }).census(town({ barred })));
  // The server keeps until when, but not why: both causes are told.
  const either = says(1000 + levy);
  assert.match(either, /No viene nadie a vivir hasta dentro de \d+\./);
  assert.match(either, /mandar gente a fundar.+llamar a los muchachos/);
  assert.match(either, /Si no confirmaste una leva, es por la fundación/);
  // The levy never lasts this long, so it can only be the other one.
  for (const text of [
    says(1000 + levy + HOUR),
    says(1000 + levy / 2 + HOUR, 2),
  ]) {
    assert.match(text, /Porque mandaste gente a fundar, no viene nadie/);
    assert.doesNotMatch(text, /confirmaste una leva/);
  }
  assert.doesNotMatch(says(0), /no viene nadie a vivir/i);
});
test("Mientras no viene nadie, La gente lo dice arriba y una sola vez", () => {
  const says = (more) => words(panels().census(town(more))),
    times = (text) => text.match(/hasta dentro de 5000/g).length;
  const calm = says({ barred: 5000 });
  assert.match(calm, /Por ahora no viene gente No viene nadie a vivir hasta/);
  assert.match(calm, /Crece Por ahora no viene nadie\. Arriba dice/);
  assert.equal(times(calm), 1);
  // When peons are missing it is already the first thing it tells.
  const short = says({ barred: 5000, folk: but({ 6: 0, 7: 0 }) });
  assert.match(short, /Faltan \d+ peones.+No viene nadie a vivir hasta/);
  assert.doesNotMatch(short, /Por ahora no viene gente/);
  assert.doesNotMatch(says({}), /Por ahora no viene/);
});
test("La leva sale solo si se confirmó, en ese pueblo y con otro toque", () => {
  const draft = {},
    press = (what, more = {}) =>
      callUp({ do: what, count: "3" }, { draft, least: 14, town: 1, ...more });
  const order = {
    count: 3,
    leva: 14,
    op: "entrenar",
    segura: true,
    town: 1,
    what: 2,
  };
  assert.equal(press("leva"), undefined, "Nobody asked for it");
  assert.equal(press("llamar"), undefined);
  assert.equal(draft.sure, 1);
  // The second half of a double tap lands where the first button was.
  assert.equal(press("leva", { taps: 2 }), undefined);
  assert.equal(press("leva", { town: 2 }), undefined);
  assert.deepEqual(press("leva", { taps: 1 }), order);
  assert.equal(press("noleva"), undefined);
  assert.equal(press("leva"), undefined, "They said no");
});
test("Los heridos se nombran aparte de la tropa", () => {
  const beds = [
      { n: 2, until: 5000 },
      { n: 1, until: 6000 },
    ],
    home = panels(),
    text = words(home.census(town({ beds })));
  assert.match(text, /13 están en la tropa, también en camino o entrenando\./);
  assert.match(text, /3 están heridos y se están curando\./);
  assert.match(text, /46, 13 en la tropa y 3 heridos/);
  assert.equal(home.serving(town({ beds })), "13 en la tropa y 3 heridos");
  assert.equal(home.serving(town()), "16 en la tropa");
  // Nobody else is left in the troops, and one of them is in bed.
  const last = town({ beds: [beds[1]], mouths: 1, troops: [0, 0, 0, 0] });
  assert.equal(home.serving(last), "1 herido");
  assert.match(words(home.census(last)), /1 está herido y se está curando\./);
  assert.doesNotMatch(words(home.census(last)), /en la tropa/);
});
test("La gente dice cuántos vecinos cayeron defendiendo y cuándo vuelven", () => {
  const DAY = 864e5,
    at = 30 * DAY;
  const fight = (more = {}) => ({
    at: at - DAY,
    kind: "batalla",
    militia: { dead: 9, hurt: 8, out: 17 },
    side: 1,
    x: 5,
    y: 6,
    ...more,
  });
  const says = (reports, beds = []) =>
    words(
      panels(null, { at, reports }).census(
        town({ beds, mouths: 24, x: 5, y: 6 }),
      ),
    );
  const beds = [
    { folk: 8, n: 8, until: at + 500 },
    { n: 2, until: at + 900 },
  ];
  const text = says([fight()], beds);
  assert.match(text, /Cayeron vecinos defendiendo el pueblo/);
  assert.match(text, /En los últimos 7 días murieron 9: ya no cuentan/);
  // The soldiers in bed are not neighbours, and have their own time.
  assert.ok(
    text.includes(
      `8 están heridos y no trabajan: vuelven todos en ${at + 500}.`,
    ),
    text,
  );
  assert.match(
    says([fight({ militia: { dead: 1 } })]),
    /murió uno: ya no cuenta /,
  );
  assert.doesNotMatch(says([fight()]), /no trabajan: vuelven/);
  // Neither other towns, attacks, old battles nor wounded soldiers count.
  const others = [
    fight({ x: 7 }),
    fight({ side: 0 }),
    fight({ at: at - 8 * DAY }),
    fight({ militia: undefined }),
    { at, kind: "venta" },
  ];
  assert.doesNotMatch(says(others, beds.slice(1)), /Cayeron vecinos/);
  assert.doesNotMatch(says(undefined), /Cayeron vecinos/);
});
test("Después de una batalla dice que faltan hombres y que vuelven de a poco", () => {
  // As many people as before, with families where the fallen were.
  const usual = Array.from({ length: 10 }, (_, g) => rule(125, g, 200)),
    all = (lost) =>
      town({
        folk: usual.with(MEN, usual[MEN] - lost).with(6, usual[6] + lost),
        mouths: 0,
        troops: [0, 0, 0, 0],
      });
  const home = panels(),
    says = (t) => words(home.census(t));
  assert.equal(fallen(rule, all(0)), 0);
  assert.doesNotMatch(says(all(0)), /se repone de las bajas/);
  assert.equal(all(12).people, all(0).people);
  assert.match(
    says(all(12)),
    /Sin las bajas, entre 200 habitantes habría unos 48 hombres de 18 a 49 años\. Hay 36, contando la tropa: faltan 12\./,
  );
  assert.match(says(all(1)), /contando la tropa: falta uno\./);
  // Why it is slow today, and until when, by the rules themselves.
  let hours = 0;
  for (const { folk, hour, people } of later(all(12))) {
    hours = hour;
    if (!fallen(rule, { ...all(12), folk, people })) break;
  }
  assert.equal(mended(all(12), sums), hours);
  assert.ok(hours > 1 && hours < 1000, String(hours));
  assert.match(
    says(all(12)),
    /van lento porque el pueblo está lleno.+ se completan en unas? /,
  );
  assert.match(
    says({ ...all(12), room: 400 }),
    /las familias que llegan son de todas las edades/,
  );
  assert.match(
    says({ ...all(12), barred: 5000 }),
    /no se reponen: no viene nadie hasta dentro de 5000\./,
  );
  const hungry = says({
    ...all(12),
    gives: [0, 80, 60, 80, 0],
    res: [0, 500, 500, 500, 500],
  });
  assert.match(hungry, /no se reponen porque no queda alimento/);
  assert.doesNotMatch(hungry, /se completan en/);
  // Those who are away or in bed are not missing.
  const away = town({
    folk: usual.with(MEN, 0),
    mouths: usual[MEN],
    troops: [usual[MEN], 0, 0, 0],
  });
  assert.equal(fallen(rule, away), 0);
  // The barracks does not promise that houses alone bring them back.
  assert.match(home.nobody(away), /Con más casas viene más gente\./);
  assert.match(home.nobody(all(usual[MEN])), /se reponen de a poco\./);
});
test("Un pueblo que crece no dice que le falten hombres", () => {
  const small = town({
    folk: Array.from({ length: 10 }, (_, g) => rule(125, g, 60)),
    gives: [900, 80, 900, 80, 0],
    mouths: 0,
    room: 400,
    troops: [0, 0, 0, 0],
  });
  let grown = small.people;
  for (const { folk, people } of later(small)) {
    assert.equal(fallen(rule, { ...small, folk, people }), 0);
    grown = people;
  }
  assert.ok(grown > 300, String(grown));
});
test("La leva dice todo lo que cuesta antes de confirmar", () => {
  const { lastResort } = panels();
  const ask = {
    afford: 50,
    count: 2,
    least: 14,
    price: "110 de alimento",
    sure: false,
    time: "4 min",
  };
  assert.equal(lastResort(town(), ask), "");
  const t = town({ folk: but({ [MEN]: 0 }) });
  const html = lastResort(t, ask),
    text = words(html);
  assert.match(text, /muchachos de 14 a 17\. Hay 5\./);
  assert.match(text, /Solo van de lanceros y tardan el doble/);
  assert.match(text, /El trato con la Iglesia baja 10 puntos/);
  assert.match(text, /Tu respeto baja \d+\./);
  assert.match(text, /Por 48 horas no viene nadie.+110 de alimento/);
  assert.match(lastResort(t, { ...ask, afford: 0 }), /disabled/);
  assert.doesNotMatch(html, /data-do="leva"|<img/);
  const sure = lastResort(t, { ...ask, count: 9, sure: true });
  assert.match(words(sure), /Se van 5 muchachos a la guerra\. No se puede/);
  assert.match(sure, /data-do="leva"/);
  // What it costs is told again, once and next to how many go.
  const [, box] = sure.match(/<div class="toll">(.+?)<div class="sure">/s);
  assert.match(
    words(box),
    /Se van 5 muchachos.+Iglesia baja 10 puntos.+respeto baja \d+.+Por 48 horas no viene nadie.+tarda varios días/,
  );
  assert.equal(sure.match(/Iglesia baja/g).length, 1);
  // Nor when there are none left, or this world does not allow it.
  assert.equal(lastResort(town({ folk: but({ 5: 0, 7: 0 }) }), ask), "");
  assert.equal(lastResort(t, { ...ask, least: undefined }), "");
});
test("El detalle de un recurso dice cuándo el galpón está lleno", () => {
  const { account } = panels(),
    limit = rule(4, town().levels[5]),
    says = (kept) =>
      words(account(town({ res: [500, kept, 500, 500, 500] }), 1));
  assert.match(says(limit), /El galpón está lleno: lo que entra se pierde\./);
  assert.match(says(limit - 100), /El galpón se llena en /);
  assert.doesNotMatch(says(limit - 100), /está lleno/);
});
test("El desglose del oro y del alimento dice lo que entra y lo que se paga", () => {
  const t = town({ hands: [4, 0, 0, 0, 0] }),
    { account, crew } = panels();
  const gold = words(account(t, 2));
  assert.match(gold, /Dan las obras \+60/);
  assert.match(gold, /Compras e impuestos.+\+50/);
  assert.match(
    gold,
    /Cobran los peones −24 Cobran los conchabados −16 Cobra la tropa −18 Queda por hora \+1248 por día \+52/,
  );
  const food = words(account(t, 0));
  assert.match(
    food,
    /Dan las obras \+100 Suman los conchabados \+50 Come el pueblo −33 Come la tropa −\d+/,
  );
  assert.match(words(crew(t, 0)), /Peones en las obras.+ 6 de 6/);
  assert.match(
    words(crew(t, 0)),
    /4 de 4 Dan 50 de alimento más por hora\. Cobran 16 de oro/,
  );
  assert.equal(crew(t, 4), "");
  // A world that goes faster says what comes in by the hour of the clock.
  assert.match(words(panels(t, { pace: 4 }).account(t, 2)), /por día \+208/);
});
test("Antes de conchabar dice cuánta gente sobra", () => {
  const { crew, census } = panels();
  // Ninety can work and the works need twenty-four.
  const some = crew(town(), 0);
  assert.match(
    words(some),
    /De 141 habitantes, 90 pueden trabajar\. Las obras piden 24 peones: sobran 66 para conchabar\./,
  );
  assert.doesNotMatch(some, /disabled|class="mark"|data-site/);
  // Those already asked for elsewhere leave less for this one.
  const elsewhere = crew(town({ hands: [0, 64, 0, 0, 0] }), 0);
  assert.match(words(elsewhere), /en otras obras ya pediste 64\./);
  assert.match(words(elsewhere), /alcanza la gente de hoy: 2\./);
  assert.match(elsewhere, /--reach:0\.5/);
  // With nobody left it cannot be raised, but it can be lowered.
  const folk = [0, 0, 0, 0, 0, 0, 22, 0, 0, 0];
  const none = crew(town({ folk, hands: [3, 0, 0, 0, 0] }), 0);
  assert.match(words(none), /no queda nadie para conchabar\./);
  assert.match(words(none), /Hoy no trabaja ninguno\. Empiezan solos/);
  assert.match(none, /<input type="range"[^>]+disabled/);
  assert.match(none, /data-hire="1" disabled/);
  assert.doesNotMatch(none, /data-hire="-1" disabled/);
  // The houses help when it is room that is missing.
  assert.doesNotMatch(none, /data-site="6"/);
  const full = town({ folk, room: 38 });
  assert.match(
    words(crew(full, 0)),
    /Está lleno\..+Un nivel más da lugar a \d+ personas: unas \d+ pueden trabajar\./,
  );
  assert.match(crew(full, 0), /data-site="6"/);
  // Who has something to do comes first when looking at the people.
  const all = words(census(town({ hands: [4, 0, 0, 0, 0] })));
  assert.match(all, /Trabajan 28 Peones.+Sin tarea 62.+Mujeres Años/);
});
test("Lo que dice cada obra ya descuenta los peones que faltan", () => {
  // With everybody at work, a level gives all it can.
  assert.equal(reaped(sums, town()), 1);
  // Twelve who can work for the 24 that are needed.
  const few = town({ folk: [10, 10, 0, 0, 0, 0, 12, 0, 3, 2] }),
    left = reaped(sums, few);
  assert.ok(left < 0.7 && left > 0.25, String(left));
  // The panel of the good and that of the work say the same.
  sums(few).gross.forEach((n, r) => near(n, few.gives[r] * left));
  const { account } = panels();
  assert.match(
    words(account(few, 0)),
    new RegExp(`Dan las obras \\+${Math.round(few.gives[0] * left)} `),
  );
  // One more level asks for three more peons, who are not there either.
  const next = few.levels.with(1, few.levels[1] + 1);
  near(reaped(sums, few, next), 0.25 + (0.75 * 12) / 27);
  // Hired hands are told apart, and change nothing of it.
  near(reaped(sums, { ...few, hands: [4, 0, 0, 0, 0] }), left);
});
/** The town as the rules leave it after so many hours, one after the other. */
function* later(t) {
  const { exports: e } = new WebAssembly.Instance(module),
    page = e.memory.grow(1) * 65_536,
    works = [...t.levels.slice(1, 5), 0];
  let { folk, people, res } = t;
  for (let hour = 0; hour < 200; hour++) {
    const a = new Float64Array(e.memory.buffer, page, LIFE);
    a.fill(0);
    a.set([...t.gives, ...works, ...t.hands, ...res, t.meat, t.sky, t.room]);
    a.set([rule(4, 3), people, t.mouths, ...t.troops.slice(0, 3)], 23);
    a.set([t.rations, t.wages, hour ? 1 : 0, 1], 29);
    a.set(folk, 64);
    e.live(page, LIFE);
    folk = [...a.slice(64, 84)];
    people = a[24];
    res = [...a.slice(15, 20)];
    yield { able: a[84], folk, hour, needed: a[55], people };
  }
}
/** The hours that they take to bring the peons. */
function waited(t) {
  for (const { able, hour, needed } of later(t))
    if (able >= needed) return hour;
  return Infinity;
}
test("Cuando faltan peones dice cuánto tardan, o que hacen falta casas", () => {
  const folk = [8, 8, 2, 2, 2, 2, 12, 0, 2, 2],
    levels = town().levels.map((l, n) => (n && n < 5 ? 4 : l)),
    lacking = town({ folk, levels, gives: [400, 80, 160, 80, 0] });
  // There is room for more than enough: they are on their way.
  for (const room of [160, 200, 300]) {
    const t = { ...lacking, room },
      hours = relief(t, sums);
    assert.equal(cramped(rule, t, sums), false);
    assert.ok(hours > 0);
    assert.equal(hours, waited(t), `with room for ${room}`);
  }
  assert.match(
    words(panels().census(lacking)),
    /se completan en (una hora|unas \d+ horas)\./,
  );
  assert.equal(panels().counsel(lacking), undefined);
  assert.equal(panels().missing(town()), 0);
  // Not even full would it have them: only houses bring them.
  const small = { ...lacking, room: 70 };
  const { asks, census, counsel, missing } = panels();
  assert.equal(cramped(rule, small, sums), true);
  assert.equal(missing(small), brigade(sums, small).missing);
  const [site, why] = counsel(small);
  assert.equal(site, 6);
  assert.match(why, /^Faltan? .+ rinde menos\. Ampliá las casas para/);
  assert.match(words(census(small)), /Ampliá las casas/);
  assert.match(census(small), /data-site="6"/);
  assert.doesNotMatch(words(census(lacking)), /Ampliá las casas/);
  // They are already being made, there is nobody missing, or no more fit.
  const building = { jobs: [{ kind: "obra", what: 6, qty: 1 }] };
  assert.equal(counsel({ ...small, ...building }), undefined);
  assert.equal(counsel(town()), undefined);
  assert.equal(counsel({ ...small, levels: levels.with(6, 10) }), undefined);
  // Before ordering, what another level asks for.
  const ask = (t) =>
    words(asks(t, t.levels, t.levels.with(1, t.levels[1] + 1))).trim();
  assert.match(ask(town()), /^Pide 3 peones más: te sobran \d+\.$/);
  assert.match(
    ask(small),
    /^Pide 3 peones más y ya faltan? .+: todo el pueblo va a rendir un \d+ % menos\.$/,
  );
  const { left } = brigade(sums, town());
  assert.match(
    ask(town({ hands: [left, 0, 0, 0, 0] })),
    /^Pide 3 peones más: 3 conchabados dejan su trabajo\.$/,
  );
  // The houses ask for nobody.
  assert.equal(asks(town(), town().levels, town().levels.with(6, 4)), "");
});
test("Las afueras piden menos peones, y los paneles lo saben", () => {
  const land = [0, 1, 2, 3, 4, 4, 1, 1, 0, 4, 0, 2, 3, 2],
    levels = PLACES.map((_, n) => town().levels[n] ?? 0),
    near = town({ land, levels }),
    [wood, , farm] = OUTER,
    far = { ...near, levels: levels.with(farm, 4).with(wood, 3) };
  assert.equal(sums(near).needed, 24);
  assert.equal(sums(far).needed, 24 + 2 * 7);
  assert.equal(peonsFor(rule, far, 0), 3 * 2 + 2 * 4);
  const all = [0, 1, 2, 3, 4].map((r) => peonsFor(rule, far, r));
  assert.equal(total(all), sums(far).needed);
  // As many may be hired there as anywhere else.
  assert.equal(jobsFor(rule, far, 0), 2 * 6);
  const ask = (n) =>
    words(panels().asks(near, levels, levels.with(n, levels[n] + 1)));
  assert.match(ask(1), /Pide 3 peones más/);
  assert.match(ask(farm), /Pide 2 peones más/);
});
test("Cada nivel de casas da más lugar que el anterior", () => {
  const room = (level) => roomAt(rule, town(), 6, level),
    more = Array.from({ length: 10 }, (_, n) => room(n + 1) - room(n));
  assert.deepEqual(more, [40, 42, 44, 46, 48, 50, 52, 54, 56, 58]);
});
test("Si solo faltan hombres, dice lo que tardan de verdad", () => {
  // A full town of 400 that lost some men, and has bread and gold to spare.
  const home = Array.from({ length: 10 }, (_, g) => rule(125, g, 400)),
    at = (lost, more = {}) =>
      town({
        folk: home.map((n, g) => n - (lost[g] ?? 0)),
        gives: [900, 80, 900, 80, 0],
        mouths: 0,
        res: [900, 900, 900, 900, 900],
        room: 400,
        troops: [0, 0, 0, 0],
        ...more,
      });
  const says = (t) => words(panels().census(t));
  const pace = (t) => arriving(rule, t, sums(t));
  for (const lost of [
    { [MEN]: 40 },
    { [LADS]: 15 },
    { [LADS]: 15, [MEN]: 40 },
    { 0: 20, 6: 30, [MEN]: 40 },
  ]) {
    const t = at(lost),
      { come } = pace(t),
      people = [...later(t)].map((h) => h.people);
    // Over a few hours, since it is whole people who come.
    const hours = lost[6] ? 2 : 20,
      real = (people[hours] - people[0]) / hours;
    assert.ok(Math.abs(come - real) <= 0.1 * real + 0.05, `${come} ${real}`);
  }
  // The sixteen or so an hour of before were families, and none is missing.
  assert.ok(rule(83, 400) >= 16 && pace(at({ [MEN]: 40 })).come < 1);
  assert.match(
    says(at({ [MEN]: 40 })),
    /Solo faltan hombres, y llegan de a poco: unos 23 por día, mientras haya/,
  );
  assert.match(says(at({ [LADS]: 15 })), /Solo faltan muchachos, y/);
  assert.match(
    says(at({ [LADS]: 9, [MEN]: 9 })),
    /Solo faltan hombres y muchachos, y/,
  );
  assert.match(says(at({ 6: 40, [MEN]: 40 })), /Llegan \d+ personas por hora/);
  // Soldiers are men of the place too: with them away, none is missing.
  const army = at({ [MEN]: 40 }, { mouths: 40, troops: [40, 0, 0, 0] });
  assert.match(says(army), /Está lleno\./);
  // Nor does the time until the peons are there promise too much.
  const works = [3, 14, 14, 14, 14, 3, 3, 3, ...new Array(9).fill(0)],
    short = at({ [MEN]: 90 }, { levels: works });
  const hours = relief(short, sums);
  assert.equal(hours, waited(short));
  assert.ok(hours > 20, String(hours));
  assert.match(
    says(short),
    new RegExp(
      `se completan en ${hours < 48 ? `unas ${hours} horas` : `unos ${Math.round(hours / 24)} días`}\\.`,
    ),
  );
});
test("La alarma respeta los días de gracia y no molesta de más", () => {
  const poor = { wages: 118 },
    { alarm } = panels();
  assert.equal(alarm(town()), "");
  assert.match(
    words(alarm(town(poor))),
    /no alcanza el oro.*se acaba en 10 h\. Cuando no quede, paran los conchabados/,
  );
  // With stores for many days it can wait, except while there is time to change.
  const rich = town({ ...poor, res: [9000, 0, 9000, 0, 0] });
  assert.equal(alarm(rich), "");
  assert.match(
    words(alarm({ ...rich, calm: 5000 })),
    /Hasta dentro de 5000 nadie se va ni pasa hambre/,
  );
  assert.match(alarm({ ...town(poor), name: "<b>" }, true), /&lt;b>/);
  // Hunger is told two days before.
  const hungry = town({ rations: 90, res: [1800, 0, 9000, 0, 0] });
  assert.match(
    words(alarm(hungry)),
    /no alcanza el alimento.*se acaba en 3\d h.*morir de hambre/,
  );
  // With both, it says how long each one lasts, and what is already going on.
  const both = town({ rations: 90, wages: 118, res: [900, 0, 0, 0, 0] });
  assert.match(
    words(alarm(both)),
    /el alimento ni el oro.*Ya no queda oro\. Por eso paran.*El alimento se acaba en \d+ h\./,
  );
});
test("La gente empieza por lo único que hay que hacer", () => {
  const first = (t) => {
    const html = panels().census(town(t)),
      at = html.indexOf('<section class="verdict');
    return html.slice(at, html.indexOf("</section>", at));
  };
  // Everybody is there: what to do with the rest.
  const fine = first();
  assert.match(words(fine), /Está todo cubierto.+sobran 66 personas/);
  assert.match(fine, /data-site="1"/);
  // Nobody is left over.
  const folk = [10, 10, 0, 0, 0, 0, 24, 0, 3, 2];
  assert.match(words(first({ folk })), /no sobra nadie/);
  // Only houses would bring them, and the button is there once.
  const few = [8, 8, 2, 2, 2, 2, 12, 0, 2, 2],
    levels = town().levels.map((l, n) => (n && n < 5 ? 4 : l)),
    small = { folk: few, levels, gives: [400, 80, 160, 80, 0], room: 70 };
  assert.match(words(first(small)), /Faltan \d+ peones.+Ampliá las casas/);
  const whole = panels().census(town(small));
  assert.equal(whole.split('class="houses"').length, 2);
  // They are on their way.
  assert.match(
    words(first({ ...small, room: 200 })),
    /No tenés que hacer nada.+se completan en/,
  );
  // Nobody comes without food.
  const hungry = first({
    ...small,
    room: 200,
    gives: [0, 0, 0, 0, 0],
    res: [0, 500, 500, 500, 500],
  });
  assert.match(words(hungry), /no queda alimento/);
  assert.match(hungry, /data-good="0"/);
  // All there, and without pay.
  const unpaid = first({ res: [500, 500, 0, 500, 500], wages: 90 });
  assert.match(words(unpaid), /No hay oro para los peones/);
  assert.match(unpaid, /data-good="2"/);
});

test("El resumen y los conchabados muestran unidades enteras al bajar el rendimiento", () => {
  const t = town({
    gives: [100, 80, 251.3247, 251.3247, 0],
    hands: [0, 0, 4, 4, 0],
  });
  const { account, crew } = panels(t);
  for (const r of [2, 3]) {
    const summary = words(account(t, r));
    const hired = words(crew(t, r));
    assert.match(summary, /Dan las obras \+251 Suman los conchabados \+126/);
    assert.match(hired, /Dan 126 de/);
    assert.doesNotMatch(summary + hired, /\d[.,]\d/);
  }
});
