import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { errands, larder, listed, sieges, unmet } from "../src/sitio.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const NOW = 1e12,
  HOUR = 3_600_000;
const town = (id, more = {}) => ({
  herd: { horses: 0, mules: 80 },
  id,
  name: `Pueblo ${id}`,
  res: [9000, 9000, 9000, 9000, 9000],
  troops: [40, 10, 0, 0, 2],
  x: id,
  y: 0,
  ...more,
});
const camp = (more) => ({
  cansancio: 0,
  faction: 1,
  hero: false,
  id: 7,
  mio: false,
  puede: 0,
  troops: [60, 0, 0, 0, 0],
  user: "Beto",
  ...more,
});
const siege = (more) => ({
  cae: NOW + 48 * HOUR,
  camps: [camp()],
  cerrado: false,
  city: 0,
  cubierto: 0.5,
  desde: NOW - HOUR,
  dueno: "Ata",
  etapa: "cerco",
  fuerza: 60,
  hace: 120,
  place: "Los <Talas>",
  propio: true,
  lealtad: 52.4,
  consigna: { aside: false, sally: false },
  tono: 1,
  town: 1,
  x: 1,
  y: 0,
  ...more,
});
const mine = (more) =>
  camp({
    loot: [0, 0, 0, 0, 0],
    mio: true,
    user: "Ata",
    vicios: 0,
    viveres: { campo: 0, come: 60, food: 600 },
    ...more,
  });
const outer = (more) =>
  siege({
    camps: [mine()],
    consigna: undefined,
    dueno: "Beto",
    guarnicion: 25,
    lealtad: undefined,
    obsequio: [100, 100, 0, 50, 0],
    propio: false,
    town: 9,
    ...more,
  });
/** The panels in front of Ata, of the faction 0. */
function board({
  draft = {},
  friends = [],
  marks = [],
  open = true,
  people,
  ...more
} = {}) {
  const state = {
    hero: { home: 1 },
    revision: { abre: open ? NOW - 1 : NOW + HOUR, desde: NOW - 72 * HOUR },
    towns: [town(1), town(2)],
    ...more,
  };
  const on = {
    clockTag: (t) => `<${(t - NOW) / HOUR} h>`,
    commander: () => "",
    dries: () => !!draft.tasajo,
    draft,
    fmt: (n) => String(Math.floor(n)),
    going: (t) => ({
      all: t.troops,
      allied: 0,
      guns: 1,
      hero: false,
      mounts: 0,
      partida: true,
      troops: [5, 0, 0],
    }),
    guns: () => "",
    has: (t, r) => t.res[r],
    horses: () => "",
    icon: "",
    leads: () => true,
    loot: (goods) => (goods?.some(Boolean) ? `[${goods.join()}]` : ""),
    marks: () => marks,
    muster: () => "TROPA",
    now: () => NOW,
    pace: () => 1,
    pact: (user) => friends.includes(user),
    party: (troops) => `{${troops.join()}}`,
    peace: (user) =>
      friends.includes(user)
        ? { html: `<p>Pacto con ${user}</p>`, stop: draft.traicion !== user }
        : null,
    people: () => people ?? [{ note: "pacto", user: "Ciro" }],
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    rule,
    rush: () => 1,
    safe: (text) => String(text).replace(/</g, "&lt;"),
    side: (n) => `Facción ${n}`,
    slow: () => 1,
    span: (s) => `${s / 3600} horas`,
    stance: () => "",
    state,
    tile: () => "",
    town: () => state.towns[0],
    when: () => "mañana",
  };
  return { draft, state, ...sieges(on) };
}
const free = {
  etapa: "libre",
  guarnicion: 20,
  obsequio: [10, 0, 0, 0, 0],
  quienes: [],
  town: 9,
  until: NOW + 24 * HOUR,
};
const seen = {
  cerrado: true,
  etapa: "cerco",
  quienes: ["Beto", "Ciro"],
  town: 9,
  tropa: 130,
};
const ok = (html) => {
  assert.doesNotMatch(html, /undefined|NaN|null|\[object/);
  return html;
};

test("Qué se le puede mandar a hacer a una tropa según el lugar", () => {
  const ways = (more) => errands({ city: 0, open: true, rule, ...more });
  assert.deepEqual(ways({ open: false }), ["atacar"]);
  assert.deepEqual(ways(), ["atacar", "sitiar"]);
  // Nobody goes against a great city, and the other old ones are besieged.
  assert.deepEqual(ways({ city: 1 }), []);
  assert.deepEqual(ways({ city: 2 }), ["atacar", "sitiar"]);
  assert.deepEqual(ways({ mark: free }), ["atacar", "tomar"]);
  assert.deepEqual(ways({ mark: seen }), ["atacar", "sitiar", "romper"]);
  // Nobody breaks their own circle.
  const alone = { ...seen, quienes: ["Ata"] };
  assert.deepEqual(ways({ mark: alone, mine: true }), ["sitiar"]);
  // To a friend they only go to help.
  assert.deepEqual(ways({ mark: seen, side: true }), ["romper"]);
  assert.deepEqual(ways({ side: true }), []);
});

test("A un pactado que sitia se le puede prestar tropa", () => {
  const go = (more, draft = {}, friends = ["Beto"]) => {
    const it = board({
      draft: { sitio: "reforzar", ...draft },
      friends,
      marks: [seen],
    });
    const task = it.errand({
      city: 0,
      id: 9,
      party: { allied: 0, mounts: 0, troops: [5, 0, 0, 0, 0], ...more },
      seconds: 60,
      t: town(1),
    });
    ok(task.html + task.supplies);
    return { ...it, task };
  };
  const { order, sent, task } = go({});
  // Five are enough: they join those who are there.
  assert.ok(!task.stop && !task.fights);
  assert.equal(task.label, "Mandar refuerzos");
  assert.deepEqual(order("reforzar"), {
    sitio: { a: "Beto", hace: "reforzar" },
  });
  assert.match(sent("reforzar"), /reforzar/);
  assert.ok(go({ hero: true }).task.stop);
  const two = go({}, { aliado: "Ciro" }, ["Beto", "Ciro"]);
  assert.match(two.task.supplies, /name="aliado"/);
  assert.equal(two.order("reforzar").sitio.a, "Ciro");
  // Without a pact there is nobody to lend them to.
  assert.notEqual(go({}, {}, []).task.hace, "reforzar");
  // Those who lent some can send more, or begin on their own account.
  const ways = errands({
    city: 0,
    friends: true,
    lent: true,
    mark: seen,
    open: true,
    rule,
  });
  assert.deepEqual(ways, ["sitiar", "reforzar"]);
});

test("Quien prestó tropa la ve y la hace volver, y no decide nada", () => {
  const guest = camp({ con: "Beto", id: 8, mio: true, user: "Ata" });
  const { alarms, panel } = board({
    cercos: [
      outer({
        camps: [camp(), guest],
        dueno: "Dora",
        guarnicion: undefined,
        obsequio: undefined,
      }),
    ],
  });
  const html = ok(panel(9));
  assert.match(html, /Tu tropa con Beto/);
  assert.match(html, /data-cerco="ver" data-tienda="levantar"/);
  assert.doesNotMatch(html, /Asaltar|Para quedártelo|Negociar|Pelear contra/);
  assert.match(ok(alarms()[0]()), /Tu tropa sitia .* con Beto/);
  // And whoever has them there sees whose they are, and does not fight them.
  const theirs = camp({ con: "Ata", id: 8, user: "Beto" });
  const own = ok(
    board({ cercos: [outer({ camps: [mine(), theirs] })] }).panel(9),
  );
  assert.match(own, /Tropa de Beto/);
  assert.match(own, /Refuerza el campamento de Ata/);
  assert.doesNotMatch(own, /Pelear contra/);
});

test("La comida para acampar se suma a la del viaje", () => {
  const army = {
    allied: 0,
    mounts: 0,
    pace: 1,
    rush: 1,
    troops: [40, 0, 0, 0, 0],
  };
  const near = larder(rule, { ...army, hours: 48, trip: 1 }),
    none = larder(rule, { ...army, hours: 0, trip: 1 });
  assert.equal(near.extra, Math.ceil(40 * rule(7, 2) * 48));
  assert.equal(near.food, near.extra + none.food);
  assert.ok(near.mules > 0 && none.mules === 0);
  // In a world twice as fast they eat twice as much in the same hours.
  const fast = larder(rule, { ...army, hours: 48, pace: 2, trip: 1 });
  assert.equal(fast.extra, near.extra * 2);
  // With dried meat for the way, the food is only to stay, and it weighs less.
  const far = larder(rule, { ...army, hours: 48, trip: 20 }),
    dried = larder(rule, { ...army, hours: 48, jerky: true, trip: 20 });
  assert.equal(dried.food, dried.extra);
  assert.ok(dried.mules < far.mules && far.food > far.extra);
  // Those who go near need nothing for the way.
  assert.ok(!larder(rule, { ...army, hours: 48, jerky: true, trip: 1 }).dried);
  // And the worlds in a rush have shorter hours too.
  const rush = larder(rule, { ...army, hours: 48, pace: 9, rush: 9, trip: 1 });
  assert.equal(rush.extra, near.extra);
});

test("Antes de que se abran los sitios el ataque queda como estaba", () => {
  const { errand, order } = board({ open: false });
  const task = errand({
    city: 0,
    id: 9,
    party: { troops: [5, 0, 0, 0, 0] },
    seconds: 60,
    t: town(1),
  });
  assert.equal(task.hace, "atacar");
  assert.equal(task.html + task.supplies, "");
  assert.deepEqual(order(task.hace), {});
});

test("Sitiar pide treinta soldados y comida, y el botón dice qué hace", () => {
  const party = (n) => ({ allied: 0, mounts: 0, troops: [n, 0, 0, 0, 0] });
  const ask = (n, draft = {}, t = town(1)) => {
    const it = board({ draft: { sitio: "sitiar", ...draft } });
    const task = it.errand({
      city: 0,
      id: 9,
      party: party(n),
      seconds: 3600,
      t,
    });
    ok(task.html + task.supplies);
    return { ...it, task };
  };
  const few = ask(20).task;
  assert.ok(few.stop);
  assert.match(few.supplies, /al menos 30 soldados. Elegiste 20/);
  const good = ask(40);
  assert.ok(!good.task.stop);
  assert.equal(good.task.label, "Salir a sitiar");
  assert.deepEqual(good.order("sitiar"), {
    sitio: { attacks: false, enters: false, fights: false, hace: "sitiar" },
    viveres: 48,
  });
  // With nothing to eat nobody goes.
  assert.ok(
    ask(40, { dura: "24" }, town(1, { res: [10, 0, 0, 0, 0] })).task.stop,
  );
  // With a few mules they take what fits, and the carts bring the rest.
  const light = ask(40, {}, town(1, { herd: { horses: 0, mules: 8 } }));
  assert.ok(!light.task.stop);
  assert.equal(light.order("sitiar").viveres, 6);
  assert.match(light.task.supplies, /Con carretas/);
  const rough = ask(40, { dura: "24", vecino: "pelea" });
  assert.deepEqual(rough.order("sitiar"), {
    sitio: { attacks: true, enters: false, fights: true, hace: "sitiar" },
    viveres: 24,
  });
  assert.equal(
    ask(40, { vecino: "insiste" }).order("sitiar").sitio.fights,
    true,
  );
  assert.match(good.sent("sitiar"), /sitiarlo/);
});

test("La caballería sola no cierra una ciudad, y se avisa antes de mandarla", () => {
  const says = /caballería sola no cierra el cerco.*lanceros van a caballo/;
  const ask = (troops, city = 32, more = {}) => {
    const task = board({ draft: { sitio: "sitiar" }, ...more }).errand({
      city,
      id: 9,
      party: { allied: 0, mounts: 0, troops },
      seconds: 3600,
      t: town(1, { res: [1e6, 0, 0, 0, 0], herd: { horses: 0, mules: 999 } }),
    });
    // They may go all the same: a friend can bring the rest.
    assert.ok(!task.stop);
    return ok(task.supplies);
  };
  assert.match(ask([850, 0, 0, 0, 0]), says);
  assert.match(ask([400, 0, 60, 0, 0]), says);
  assert.doesNotMatch(ask([850, 1, 0, 0, 0]), says);
  assert.doesNotMatch(ask([850, 0, 0, 0, 1]), says);
  assert.doesNotMatch(ask([0, 0, 0, 0, 0]), says);
  // A town is not a city.
  assert.doesNotMatch(ask([850, 0, 0, 0, 0], 0), says);
  // Nor is it said when those who are already there are on foot.
  const walkers = outer({
    camps: [mine({ troops: [0, 90, 0, 0, 0] })],
    city: 32,
  });
  assert.doesNotMatch(ask([850, 0, 0, 0, 0], 32, { cercos: [walkers] }), says);
});

test("A ayudar a otro no se quedan el caudillo ni los cañones", () => {
  const go = (party, draft, own, helps = true) =>
    board({ draft, marks: [seen] }).errand({
      city: 0,
      helps,
      id: 9,
      own,
      party: { allied: 0, mounts: 0, troops: [30, 0, 0, 0, 0], ...party },
      seconds: 60,
      side: true,
      t: town(1),
    });
  const calm = go({});
  assert.equal(calm.hace, "romper");
  assert.equal(calm.label, "Atacar el cerco");
  assert.ok(!go({ hero: true }, {}).stop);
  assert.ok(go({ hero: true }, { entra: true }).stop);
  assert.ok(!go({ hero: true }, { entra: true }, true).stop);
  // Somebody who just fights those outside has nothing to do inside.
  const other = go({ hero: true }, { entra: true }, false, false);
  assert.ok(!other.stop && !/name="entra"/.test(other.supplies));
  // A friend that nobody besieges is not attacked from here.
  const { hace } = board().errand({ id: 9, party: {}, side: true, t: town(1) });
  assert.equal(hace, "atacar");
});

test("El sitiado ve cuánto falta, hasta cuándo aguanta y qué puede hacer", () => {
  const { alarms, panel } = board({ cercos: [siege()] });
  const html = ok(panel(1));
  assert.match(html, /Los &lt;Talas>/);
  assert.match(html, /Faltan 60 soldados para cerrarlo/);
  assert.match(html, /Aguanta por lo menos hasta mañana/);
  assert.match(html, />52</);
  for (const text of [
    "Salir a pelear",
    "Pedir ayuda",
    "Ofrecer un trato",
    "Cuando no estás",
  ])
    assert.ok(html.includes(text), text);
  const [alarm] = alarms();
  assert.match(ok(alarm()), /class="alarm"/);
  assert.match(alarm(), /faltan 60 soldados\. Lealtad 52/);
  const shut = board({ cercos: [siege({ cerrado: true, fuerza: 130 })] });
  assert.match(ok(shut.panel(1)), /No entra ni sale nada/);
  assert.match(board().panel(1), /El sitio terminó/);
});

test("Cada formulario del sitio se abre solo y manda su orden", () => {
  const inside = (draft) => board({ cercos: [siege()], draft });
  assert.match(ok(inside({ tienda: "salir" }).panel(1)), /data-que="salir"/);
  assert.match(ok(inside({ tienda: "pedir" }).panel(1)), /Ciro \(pacto\)/);
  assert.match(ok(inside({ tienda: "trato7" }).panel(1)), /tu producción/);
  const it = inside({ cdias: "5", cpago1: "300", cparte: "0.3" });
  assert.deepEqual(it.submit({ camp: "7", que: "ofrecer" })[0], {
    camp: 7,
    dias: 5,
    op: "cerco",
    pago: [0, 300, 0, 0, 0],
    parte: 0.3,
    que: "ofrecer",
  });
  assert.deepEqual(it.submit({ que: "salir", town: "1" })[0], {
    auxiliares: false,
    caballos: 0,
    canones: 1,
    hero: false,
    op: "cerco",
    partida: true,
    play: true,
    que: "salir",
    town: 1,
    troops: [5, 0, 0],
  });
  // Nobody asks for help from those who are outside.
  const people = [{ user: "Beto" }, { user: "Dora" }];
  const asks = board({ cercos: [siege()], people });
  assert.equal(asks.submit({ que: "pedir", town: "1" })[0].user, "Dora");
  const out = board({ cercos: [outer()], draft: { cfood: "250.7" } });
  assert.deepEqual(out.submit({ camp: "7", que: "vianda" })[0], {
    camp: 7,
    food: 250,
    op: "cerco",
    que: "vianda",
    town: 1,
  });
  assert.deepEqual(out.submit({ camp: "7", que: "asaltar" })[0], {
    camp: 7,
    hero: false,
    op: "cerco",
    play: true,
    que: "asaltar",
  });
});

test("El que sitia ve su comida, su cansancio y qué le falta para quedárselo", () => {
  const { panel } = board({ cercos: [outer()] });
  const html = ok(panel(9));
  assert.match(html, /Les alcanza para 10 horas/);
  assert.match(html, /25 soldados de guarnición/);
  assert.match(html, /El obsequio sale de Pueblo 1/);
  // The number is for its caudillo.
  assert.match(html, /<b>media<\/b>/);
  for (const text of [
    "Asaltar el pueblo",
    "Levantar el sitio",
    "Pedir la rendición",
    "Mandarles comida",
  ])
    assert.ok(html.includes(text), text);
  const fed = mine({ viveres: { campo: 80, come: 60, food: 1 } });
  assert.match(
    ok(board({ cercos: [outer({ camps: [fed] })] }).panel(9)),
    /les alcanza/,
  );
  const poor = { towns: [town(1, { res: [0, 0, 0, 0, 0] })] };
  assert.match(
    board({ cercos: [outer()], ...poor }).panel(9),
    /Juntá todo esto/,
  );
  // Riders on their own do not go for the walls of a city.
  const riders = outer({
    camps: [mine({ troops: [0, 0, 50, 0, 0] })],
    city: 2,
  });
  const ride = board({ cercos: [riders], draft: { tienda: "asaltar" } });
  assert.match(ok(ride.panel(9)), /caballería sola no asalta una ciudad/);
});

test("Varios afuera: un pacto, una pelea o ceder el pueblo", () => {
  const other = camp({ espera: NOW + HOUR, id: 8, user: "Ciro" });
  const two = (more) =>
    board({ cercos: [outer({ camps: [mine(), other], ...more })] });
  const html = ok(two().panel(9));
  assert.match(html, /Hacer un pacto y sitiar juntos/);
  assert.match(html, /Pelear contra Ciro/);
  assert.match(two().alarms()[0](), /Ciro quiere sumarse/);
  const split = two({ etapa: "alzado", reparto: true, until: NOW + 12 * HOUR });
  assert.match(ok(split.panel(9)), /Ceder el pueblo/);
  assert.match(ok(split.alarms()[0]()), /Falta decidir quién entra/);
});

test("Cada uno lee la oferta desde su lado", () => {
  const oferta = {
    dias: 7,
    hasta: NOW + 6 * HOUR,
    id: 5,
    mia: false,
    pago: [500, 0, 0, 0, 0],
    parte: 0.2,
  };
  const inside = board({ cercos: [siege({ camps: [camp({ oferta })] })] });
  assert.match(
    ok(inside.panel(1)),
    /Beto te pide el 20 % de tu producción por 7 días, más un pago/,
  );
  assert.match(inside.alarms()[0](), /Beto te ofrece un trato/);
  const outside = board({ cercos: [outer({ camps: [mine({ oferta })] })] });
  assert.match(ok(outside.panel(9)), /Beto te ofrece el 20 % de su producción/);
  const sent = board({
    cercos: [
      siege({
        camps: [camp({ oferta: { ...oferta, mia: true }, puede: NOW + HOUR })],
      }),
    ],
  }).panel(1);
  assert.match(sent, /Falta que conteste. Vence en <6 h>/);
  assert.match(sent, /data-cerco="retirar" data-camp="7"/);
  assert.deepEqual(board().press({ camp: "7", cerco: "retirar" })[0], {
    camp: 7,
    op: "cerco",
    que: "retirar",
  });
  assert.deepEqual(inside.dates(), [oferta.hasta]);
  assert.match(sent, /otra oferta en <1 h>/);
});

test("Sublevado: el dueño y el que sitia saben cuánto les queda", () => {
  const until = NOW + 24 * HOUR;
  const thrown = mine({ afuera: true, id: 3 });
  const lost = board({
    cercos: [siege({ camps: [camp(), thrown], etapa: "alzado", until })],
  });
  assert.match(ok(lost.panel(1)), /Tenés <24 h> para vencer/);
  assert.match(lost.panel(1), /Atacar el campamento/);
  assert.doesNotMatch(lost.panel(1), /Pedir ayuda|Ofrecer un trato/);
  const won = board({ cercos: [outer({ etapa: "alzado", until })] });
  assert.match(ok(won.panel(9)), /Tus soldados entran en <24 h>/);
  assert.doesNotMatch(won.panel(9), /Asaltar el pueblo/);
});

test("La ficha de un lugar dice si lo sitian o si no tiene dueño", () => {
  const it = board({ marks: [seen] });
  assert.match(ok(it.card(9)), /Lo sitian Beto y Ciro con 130 soldados/);
  assert.ok(it.held(9) && !it.held(1));
  const wild = board({ marks: [free] });
  assert.match(ok(wild.card(9)), /mandá 20 soldados/);
  assert.equal(wild.orphan(9, 0), "No tiene dueño.");
  assert.ok(!wild.held(9));
  assert.equal(board().card(9), "");
  assert.match(board().how(2), /Tiene puerto/);
  assert.equal(board({ open: false }).how(2), "");
  assert.equal(listed(["Ana", "Beto", "Ciro"]), "Ana, Beto y Ciro");
});

test("Contra un cerco de alguien con pacto hay que romperlo antes", () => {
  const go = (draft) =>
    board({ draft, friends: ["Ciro"], marks: [seen] }).errand({
      city: 0,
      id: 9,
      party: { allied: 0, mounts: 0, troops: [30, 0, 0, 0, 0] },
      seconds: 60,
      side: true,
      t: town(1),
    });
  assert.match(go({}).supplies, /Pacto con Ciro/);
  assert.ok(go({}).stop);
  assert.ok(!go({ traicion: "Ciro" }).stop);
});

test("Quien ayuda al sitiado ve cuántos son afuera, y nada de adentro", () => {
  const brief = {
    amigo: true,
    camps: [],
    cerrado: true,
    city: 0,
    desde: NOW,
    dueno: "Beto",
    etapa: "cerco",
    place: "Los <Talas>",
    propio: false,
    quienes: ["Dora", "Ciro"],
    town: 9,
    tropa: 130,
    x: 9,
    y: 0,
  };
  const it = board({ cercos: [brief], marks: [seen] });
  for (const html of [it.panel(9), it.card(9), it.alarms()[0]()]) {
    assert.match(ok(html), /Lo sitian Dora y Ciro con 130 soldados/);
    assert.match(html, /El cerco está cerrado/);
    assert.doesNotMatch(html, /Lealtad|de 120/);
  }
  const risen = { ...brief, etapa: "alzado", until: NOW + HOUR };
  assert.match(ok(board({ cercos: [risen] }).panel(9)), /se sublevó/);
});

test("Solo el dueño sabe a qué hora cae; los demás, más o menos", () => {
  assert.match(
    ok(board({ cercos: [siege({ cerrado: true })] }).panel(1)),
    /por lo menos hasta mañana/,
  );
  const far = (aguanta) =>
    ok(
      board({
        cercos: [outer({ aguanta, cae: undefined, cerrado: true })],
      }).panel(9),
    );
  assert.match(far(0), /menos de un día/);
  assert.match(far(1), /por lo menos un día/);
  assert.match(far(2), /por lo menos dos días/);
});

test("Un trato con uno avisa si otro se queda, antes y después", () => {
  const oferta = {
    dias: 7,
    hasta: NOW + HOUR,
    id: 5,
    mia: false,
    pago: [0, 0, 0, 0, 0],
    parte: 0.2,
  };
  const one = camp({ oferta }),
    two = camp({ id: 8, user: "Ciro" });
  const both = board({ cercos: [siege({ camps: [one, two] })] });
  assert.match(ok(both.panel(1)), /Ciro se queda: el sitio sigue/);
  assert.match(
    both.press({ camp: "7", cerco: "aceptar" })[1],
    /el sitio sigue: Ciro/,
  );
  // Whoever answers says which offer they saw.
  assert.match(both.panel(1), /data-cerco="aceptar"[^>]* data-oferta="5"/);
  for (const cerco of ["aceptar", "rechazar"]) {
    const [order] = both.press({ camp: "7", cerco, oferta: "5" });
    assert.deepEqual(order, { camp: 7, oferta: 5, op: "cerco", que: cerco });
  }
  const alone = board({ cercos: [siege({ camps: [one] })] });
  assert.match(ok(alone.panel(1)), /Se levanta el sitio/);
  assert.match(
    alone.press({ camp: "7", cerco: "aceptar" })[1],
    /El sitio se levanta/,
  );
  const told = { kind: "sitio", que: "acuerdo", side: 1, until: NOW };
  assert.match(
    board().detail({ ...told, quedan: ["Ciro"] }),
    /El sitio sigue: se queda Ciro/,
  );
  assert.match(board().detail(told), /El sitio se levantó/);
});

test("Los que te prestan cuentan para asaltar una ciudad y para acampar", () => {
  const riders = mine({ troops: [0, 0, 60, 0, 0] }),
    infantry = camp({ con: "Ata", id: 8, troops: [0, 30, 0, 0, 0] });
  const storm = (camps) =>
    ok(
      board({
        cercos: [outer({ camps, city: 30, dueno: "" })],
        draft: { tienda: "asaltar" },
      }).panel(9),
    );
  assert.match(storm([riders, infantry]), /data-que="asaltar"/);
  // Nor those who ride, nor those who are with somebody else.
  for (const other of [
    { ...infantry, troops: [0, 0, 30, 0, 0] },
    { ...infantry, troops: [30, 0, 0, 0, 0] },
    { ...infantry, con: "Ciro" },
  ])
    assert.match(storm([riders, other]), /caballería sola no asalta/);
  // Whoever has some with a friend and sends more camps on their own account.
  const guest = mine({ con: "Beto", id: 8, troops: [20, 0, 0, 0, 0] });
  const going = (men) =>
    board({
      cercos: [outer({ camps: [camp(), guest] })],
      draft: { dura: 0, sitio: "sitiar" },
      friends: ["Beto"],
    }).errand({
      city: 0,
      id: 9,
      party: { allied: 0, mounts: 0, troops: [men, 0, 0, 0, 0] },
      seconds: 60,
      t: town(1),
    });
  assert.equal(going(10).stop, false);
  assert.equal(going(9).stop, true);
  assert.match(going(9).supplies, /Con los 20 que tenés ahí serían 29/);
});

test("El formulario del trato dice cuánto se puede pagar y por qué no", () => {
  const form = (pago, more) =>
    ok(
      board({
        cercos: [siege({ camps: [camp({ pago })] })],
        draft: { tienda: "trato7" },
        ...more,
      }).panel(1),
    );
  const html = form({ hasta: 900 });
  assert.match(html, /hasta 900 en total/);
  assert.match(html, /max="900"/);
  const paid = form({ desde: NOW + 48 * HOUR, hasta: 0 });
  assert.match(paid, /Puede haber otro en <48 h>/);
  assert.doesNotMatch(paid, /cpago0/);
  assert.match(form({ hasta: 0, nuevo: true }), /protección de bienvenida/);
});

test("No se ofrece otra salida ni otro asalto mientras hay uno en marcha", () => {
  const inside = board({ cercos: [siege({ salen: true })] }).panel(1);
  assert.match(ok(inside), /Ya hay una salida en marcha/);
  assert.doesNotMatch(inside, /data-tienda="salir"/);
  const out = board({ cercos: [outer({ asalto: true })] }).panel(9);
  assert.match(ok(out), /Ya hay un asalto en marcha/);
  assert.doesNotMatch(out, /data-tienda="asaltar"/);
  // There is nobody to come to terms with in a city of its own.
  const city = board({ cercos: [outer({ city: 2, dueno: undefined })] });
  assert.doesNotMatch(ok(city.panel(9)), /Negociar|rendición/);
});

test("La capital se muda con el caudillo ahí y con una confirmación", () => {
  const capital = { town: 1 };
  const it = board({ capital, hero: { home: 2 } });
  assert.match(ok(it.capital(town(1))), /es tu capital/);
  assert.match(ok(it.capital(town(2))), /Mudar la capital a Pueblo 2/);
  assert.match(
    board({ capital }).capital(town(2)),
    /disabled.*tu caudillo tiene que estar acá/s,
  );
  const sure = board({
    capital,
    draft: { tienda: "capital" },
    hero: { home: 2 },
  });
  assert.match(ok(sure.capital(town(2))), /data-cerco="capital"/);
  assert.deepEqual(sure.press({ cerco: "capital", town: "2" })[0], {
    op: "capital",
    town: 2,
  });
  // The server does not let anybody do it before there are sieges.
  const early = board({ capital, hero: { home: 2 }, open: false });
  assert.equal(early.capital(town(2)), "");
  // Nobody with a single town has to think about it.
  assert.equal(board({ capital, towns: [town(1)] }).capital(town(1)), "");
});

test("Un acuerdo en pie y haber quedado afuera se cuentan", () => {
  const acuerdos = [
    {
      faction: 1,
      tributo: { dio: [5, 0, 0, 0, 0], pago: true, parte: 0.2 },
      until: NOW + HOUR,
      user: "Beto",
    },
  ];
  assert.match(
    ok(board({ acuerdos }).deals()),
    /Le pagás el 20 % de tu producción/,
  );
  assert.equal(board().deals(), "");
  const fuera = { desde: NOW, user: "Beto" };
  assert.match(ok(board({ fuera }).farewell()), /lo tomó Beto/);
  assert.equal(board().farewell(), "");
});

test("De quien no se ve, el sitiado sabe cuántos son y nada más", () => {
  const few = camp({ tropa: 64, troops: undefined });
  const html = ok(board({ cercos: [siege({ camps: [few] })] }).panel(1));
  assert.match(html, /Son 64 soldados/);
  // And whoever goes by without counting them, not even that.
  const far = { ...seen, tropa: undefined };
  assert.match(ok(board({ marks: [far] }).card(9)), /Beto y Ciro\. El cerco/);
});

test("Quien fue llamado a ayudar sabe que puede entrar", () => {
  const friend = {
    ...seen,
    amigo: true,
    camps: [],
    place: "Luján",
    x: 1,
    y: 1,
  };
  const it = board({ cercos: [{ ...friend, llamado: true }], marks: [seen] });
  assert.ok(it.called(9) && !it.called(1));
  assert.match(ok(it.panel(9)), /Te pidieron ayuda/);
  const party = { allied: 0, mounts: 0, troops: [30, 0, 0, 0, 0] };
  const { supplies } = it.errand({ city: 0, id: 9, party, t: town(1) });
  assert.doesNotMatch(supplies, /name="entra"/, "the first thing is to attack");
  it.draft.sitio = "romper";
  const going = it.errand({ city: 0, id: 9, party, t: town(1) });
  assert.match(going.supplies, /name="entra"/);
});

test("Quien ya acampa no ataca desde su casa: manda refuerzos", () => {
  const it = board({
    cercos: [outer()],
    marks: [{ ...seen, quienes: ["Ata"] }],
  });
  const party = { allied: 0, mounts: 0, troops: [5, 0, 0, 0, 0] };
  const out = it.errand({ city: 0, id: 9, party, seconds: 60, t: town(1) });
  assert.deepEqual([out.hace, out.label], ["sitiar", "Mandar refuerzos"]);
  assert.ok(!out.stop, "five are enough to join");
});

test("El obsequio no sale de un pueblo sitiado", () => {
  const rich = town(1);
  const own = siege({ town: 1 });
  const it = board({ cercos: [outer(), own], towns: [rich] });
  assert.match(ok(it.panel(9)), /uno de tus pueblos que no esté sitiado/);
  assert.match(board({ cercos: [outer()] }).panel(9), /El obsequio sale de/);
});

test("Un parte cuenta lo que pasó, y no siempre lo mismo", () => {
  const { detail } = board();
  const say = (que, more) => ok(detail({ kind: "sitio", que, ...more }));
  assert.match(say("golpe", { fell: 8 }), /bajó 8/);
  assert.match(say("golpe", { fell: 0 }), /no bajó/);
  assert.match(
    say("interceptado", { user: "Ciro", what: "propuesta" }),
    /Le proponía un pacto a Ciro/,
  );
  assert.match(say("interceptado", { user: "Ciro" }), /pedirle ayuda a Ciro/);
  assert.match(say("sitiado", { many: 40 }), /Acamparon 40 soldados/);
  assert.match(say("tomado"), /Se fue el 50 %/);
  assert.doesNotMatch(say("tomado", { free: true }), /Se fue/);
  assert.match(say("bond", { reason: "apartado" }), /no puede jugar/);
});

test("Cada parte del sitio que manda el servidor tiene título y se cuenta", () => {
  const src = ["asedio", "asalto", "conquista", "parlamento"]
    .map((f) =>
      readFileSync(
        new URL(`../../servidor/src/${f}.ts`, import.meta.url),
        "utf8",
      ),
    )
    .join("\n");
  const kinds = new Set(
    [...src.matchAll(/\.tell\(\s*[^;]*?,\s*now,\s*"(\w+)"/g)].map((m) => m[1]),
  );
  // Those that the server picks among several.
  for (const que of [
    "abierto",
    "cerrado",
    "levantado",
    "oferta",
    "intimacion",
    "perdido",
    "suelto",
    "roto",
  ])
    kinds.add(que);
  assert.ok(kinds.size > 40, `${kinds.size}`);
  const { detail, headline } = board();
  const deal = { days: 7, paid: [9, 0, 0, 0, 0], share: 0.1 };
  const parte = { afuera: 40, cerrado: true, comida: 100, lealtad: 30 };
  for (const que of kinds)
    for (const side of [0, 1]) {
      const r = {
        deal,
        foe: "Ciro",
        food: 9,
        gift: [1, 0, 0, 0, 0],
        keepers: 20,
        kind: "sitio",
        parte,
        place: "Luján",
        que,
        short: "tropa",
        side,
        to: "Areco",
        troops: [3, 0, 0, 0, 0],
        until: NOW,
        user: "Beto",
        value: 50,
        x: 1,
        y: 1,
      };
      assert.ok(headline(r), `${que} no tiene título`);
      ok(headline(r));
      assert.match(ok(detail(r)), /^<p>[^<]/, que);
    }
  assert.equal(headline({ kind: "batalla" }), undefined);
});

test("A closed pass says what a siege was left without", () => {
  const say = (food) => unmet({ sitio: { food, place: "<Lobos>" } });
  assert.match(say(true), /comida para el campamento en &lt;Lobos&gt;/);
  assert.match(say(false), /Iban al sitio en &lt;Lobos&gt;/);
  assert.equal(unmet({ kind: "cerrado" }), "");
});
