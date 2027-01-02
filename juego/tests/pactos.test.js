import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { rulebook } from "../src/game.js";
import { branded, diplomacy, idle, objection, route } from "../src/pactos.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const NOW = 1e12,
  HOUR = 3_600_000;
const safe = (text) => String(text).replace(/</g, "&lt;");
const town = (id, x, more = {}) => ({
  id,
  levels: Array.from({ length: 20 }, () => 1),
  riders: 1,
  x,
  y: 0,
  ...more,
});
const PACTS = {
  esperan: [],
  mandadas: [],
  partes: [0.1, 0.2, 0.3],
  pedidos: [],
  peligros: [],
  recibidas: [],
  tope: 12,
  vigentes: [],
};
/** The panels in front of somebody of the faction 0. */
function board({
  draft = {},
  places,
  sworn = [],
  traitors = [],
  ...more
} = {}) {
  const state = {
    marches: [],
    riders: 1,
    towns: [town(1, 0)],
    ...more,
  };
  const on = {
    clockTag: () => "1:00",
    day: () => "hoy",
    draft,
    faction: () => 0,
    fmt: String,
    give: (id) => `<form data-do="mandar">${id}</form>`,
    icon: "",
    loot: (goods) => goods.join(),
    now: () => NOW,
    places: () => places ?? [{ name: "Los Talas", x: 5, y: 0 }],
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    request: (id) => `<i>${id}</i>`,
    rule,
    safe,
    side: (n) => `Facción ${n}`,
    span: (s) => `${s} s`,
    state,
    sworn: (user) => sworn.includes(user),
    tile: () => "",
    traitors: () => traitors,
    travel: () => 60,
  };
  return { draft, on, state, ...diplomacy(on) };
}
const begun = { revision: { abre: NOW + HOUR, desde: NOW - HOUR } },
  open = { revision: { abre: NOW - 1, desde: NOW - 72 * HOUR } };
const mate = (user, more) => ({ faction: 3, since: NOW, user, ...more });

test("Sin fecha de arranque todo queda como antes", () => {
  const { bond, brief, card, gate, panel } = board();
  assert.equal(bond("Beto", 0), "faccion");
  assert.equal(bond("Beto", 1), "");
  assert.equal(
    gate("Beto", 0, () => "ATAQUE"),
    "<p>Es de tu facción. No se atacan entre ustedes.</p>",
  );
  assert.equal(
    gate("Beto", 1, () => "ATAQUE"),
    "ATAQUE",
  );
  assert.equal(card("Beto") + brief() + panel(), "");
});

test("La facción deja de ser un escudo cuando pasan las 72 horas", () => {
  const before = board({ ...begun, pactos: PACTS }),
    after = board({ ...open, pactos: PACTS });
  assert.match(
    before.gate("Beto", 0, () => "ATAQUE"),
    /Todavía no se pueden atacar: falta 1:00/,
  );
  assert.equal(
    after.gate("Beto", 0, () => "ATAQUE"),
    "ATAQUE",
  );
  // They still may help each other.
  assert.ok(after.helps("Beto", 0) && !after.helps("Beto", 1));
  // Nobody lives in a free city of their colour.
  assert.equal(before.bond(null, 0), "");
});

test("Con un pacto no se ataca sin decir antes que se rompe la palabra", () => {
  const pactos = { ...PACTS, vigentes: [mate("Beto")] };
  const calm = board({ ...open, pactos });
  const said = calm.gate("Beto", 3, () => "ATAQUE");
  assert.match(said, /Tienen un pacto/);
  assert.match(said, /data-bond="traicion" data-user="Beto"/);
  assert.ok(!said.includes("ATAQUE"));
  assert.deepEqual(calm.betrayal(), {});
  assert.equal(calm.press({ bond: "traicion", user: "Beto" }), null);
  const sure = calm.gate("Beto", 3, () => "ATAQUE");
  assert.match(sure, /Vas a traicionar a Beto.*a la vista de todos.*ATAQUE/s);
  assert.deepEqual(calm.betrayal(), { traicion: true });
  calm.press({ bond: "no" });
  assert.deepEqual(calm.betrayal(), {});
});

test("Si otra cosa también los une, romper el pacto no alcanza", () => {
  const pactos = { ...PACTS, vigentes: [mate("Beto", { faction: 0 })] };
  for (const { gate } of [
    board({ ...begun, pactos }),
    board({ ...open, pactos, sworn: ["Beto"] }),
  ])
    assert.ok(!/traicion|ATAQUE/.test(gate("Beto", 0, () => "ATAQUE")));
});

test("Se propone desde la ficha, con tributo o sin él", () => {
  const { card, draft, press } = board({ ...begun, pactos: PACTS });
  assert.match(card("Beto"), /data-bond="proponer" data-user="Beto"/);
  press({ bond: "proponer", user: "Beto" });
  assert.match(card("Beto"), /llega en 60 s/);
  assert.match(card("Beto"), /48 horas para contestar/);
  assert.ok(!/Se descuenta cada hora/.test(card("Beto")));
  const [order] = press({ bond: "mandar", parte: "0", user: "Beto" });
  assert.deepEqual(order, {
    op: "pactar",
    parte: undefined,
    que: "proponer",
    town: 1,
    user: "Beto",
  });
  draft.parte = 2;
  assert.match(card("Beto"), /Se descuenta cada hora.*data-parte="2"/s);
  assert.equal(
    press({ bond: "mandar", parte: "2", user: "Beto" })[0].parte,
    0.2,
  );
  // The other towns go on as they were.
  assert.ok(!/fieldset/.test(card("Ceferina")));
});

test("La carta sale del pueblo más cercano que tenga un chasqui libre", () => {
  const state = {
    marches: [{ jinetes: 1, kind: "chasqui", origin: 2 }],
    riders: 1,
    towns: [town(1, 0), town(2, 9)],
  };
  assert.equal(idle(state, state.towns[1]), 0);
  assert.equal(route(state, [{ x: 10, y: 0 }]).town.id, 1);
  // With nobody free, the nearest one, to say what is missing.
  assert.equal(route({ ...state, riders: 0 }, [{ x: 10, y: 0 }]).town.id, 2);
  assert.equal(route(state, []), undefined);
});

test("Dice por qué no se puede proponer", () => {
  const why = (pactos, { far = 5, ...more } = {}) => {
    const state = {
      marches: [],
      pactos: { ...PACTS, ...pactos },
      riders: 1,
      towns: [town(1, 0)],
      ...more,
    };
    const on = { clockTag: () => "1:00", now: NOW, range: 70, rule, safe };
    return objection(
      { ...on, state },
      "Beto",
      route(state, [{ x: far, y: 0 }]),
    );
  };
  assert.equal(why({}), "");
  const dozen = Array.from({ length: 12 }, () => mate("X"));
  assert.match(why({ vigentes: dozen }), /Ya tenés 12 pactos/);
  assert.match(why({ mandadas: dozen.slice(0, 5) }), /5 propuestas/);
  const refusal = [{ until: NOW + HOUR, user: "Beto" }];
  assert.match(why({ esperan: refusal }), /insistir en 1:00/);
  assert.match(why({}, { riders: 0 }), /chasqui libre/);
  assert.match(why({}, { far: 71 }), /demasiado lejos/);
  const bare = town(1, 0, { levels: new Array(20).fill(0) });
  assert.match(why({}, { towns: [bare] }), /una posta/);
});

test("El panel junta lo que tienen, lo que les proponen y los avisos", () => {
  const { alarms, brief, mates, panel } = board({
    ...begun,
    pactos: {
      ...PACTS,
      mandadas: [{ faction: 1, id: 7, parte: 0.1, until: 0, user: "Dora" }],
      pedidos: [{ id: "k", user: "Beto" }],
      peligros: [
        {
          arrive: NOW + 1,
          foe: "Malo",
          id: 1,
          place: "Los Talas",
          user: "Beto",
        },
        {
          arrive: NOW - 1,
          foe: "Ido",
          id: 2,
          place: "Los Talas",
          user: "Beto",
        },
      ],
      recibidas: [
        {
          faction: 2,
          id: 9,
          parte: 0.3,
          until: NOW + HOUR,
          user: "<Ceferina>",
        },
      ],
      vigentes: [
        mate("Beto", {
          tributo: { dio: [5, 0, 0, 0, 0], pago: true, parte: 0.1 },
        }),
      ],
    },
    traitors: [["<Ceferina>", 2]],
  });
  const all = panel();
  assert.match(all, /1 de 12/);
  assert.match(all, /&lt;Ceferina> te pide protección/);
  assert.match(all, /Rompió 2 pactos atacando/);
  assert.match(all, /data-bond="aceptar" data-id="9"/);
  assert.match(all, /Malo marcha hacia Los Talas.*data-post="5,0"/s);
  assert.ok(!all.includes("Ido"));
  assert.match(all, /Le pagás el 10 % de tu producción/);
  assert.match(all, /El chasqui está en camino/);
  assert.match(all, /<i>k<\/i>/);
  assert.match(brief(), /1 pacto con otros caudillos.*1 pedido de ayuda/s);
  assert.equal(alarms().length, 2);
  assert.deepEqual([...mates()], ["Beto"]);
});

test("Terminar un pacto pregunta antes, y avisa que alguien lo lleva", () => {
  const pactos = { ...PACTS, vigentes: [mate("Beto")] };
  const { panel, press } = board({ ...begun, pactos });
  assert.ok(!/data-bond="denunciar"/.test(panel()));
  press({ bond: "denuncia", user: "Beto" });
  assert.match(panel(), /se entera antes.*data-bond="denunciar"/s);
  assert.deepEqual(press({ bond: "denunciar", user: "Beto" })[0], {
    op: "pactar",
    que: "denunciar",
    user: "Beto",
  });
  const over = board({
    ...begun,
    pactos: { ...PACTS, vigentes: [mate("Beto", { denunciado: true })] },
  });
  assert.match(over.panel(), /termina cuando llega/);
});

test("La protección se le pide a uno fuerte de cerca, siempre con tributo", () => {
  const { draft, learn, panel, press } = board({ ...begun, pactos: PACTS });
  assert.ok(!/A quién pedirle/.test(panel()));
  press({ bond: "amparo" });
  assert.match(panel(), /Buscando quién hay cerca/);
  learn({
    pactos: { protectores: [{ bulk: 50, faction: 1, far: 12, user: "Beto" }] },
  });
  // What comes later without them does not take them away.
  learn({ pactos: {} });
  assert.match(panel(), /a 60 leguas o menos.*Beto.*a 12 leguas/s);
  press({ bond: "proponer", user: "Beto" });
  assert.ok(draft.amparo);
  assert.match(panel(), /value="1" checked/);
  assert.ok(!panel().includes("Sin tributo"));
});

test("Quién rompió un pacto se dice igual en todos lados", () => {
  assert.equal(branded([["Beto", 1]], "Beto"), "Rompió un pacto atacando");
  assert.equal(branded([["Beto", 3]], "Beto"), "Rompió 3 pactos atacando");
  assert.equal(branded([["Beto", 1]], "Ata"), "");
  assert.equal(branded(undefined, "Ata"), "");
});

test("Cada parte dice qué pasó, y el que propone se contesta ahí mismo", () => {
  const { detail, headline } = board({
    ...begun,
    pactos: { ...PACTS, recibidas: [{ id: 4, user: "Beto" }] },
  });
  for (const que of [
    "caida",
    "denuncia",
    "firmado",
    "nadie",
    "propuesta",
    "rechazo",
    "terminado",
    "traicion",
    "vencida",
  ]) {
    const r = { kind: "alianza", que, user: "Beto" };
    assert.match(headline(r), /Beto/, que);
    assert.ok(!/undefined|NaN|null/.test(headline(r) + detail(r)), que);
  }
  const offer = { kind: "alianza", parte: 0.2, que: "propuesta", user: "Beto" };
  assert.match(detail({ ...offer, propuesta: 4 }), /20 %.*data-id="4"/s);
  assert.match(detail({ ...offer, propuesta: 5 }), /Ya no espera respuesta/);
  assert.equal(headline({ kind: "batalla" }), undefined);
});

test("Los botones de los pactos no se confunden con los de otros paneles", () => {
  // All panels share one handler, which tells them apart by this word alone.
  const from = new URL("../src/", import.meta.url),
    users = readdirSync(from).filter(
      (f) =>
        f.endsWith(".js") &&
        readFileSync(new URL(f, from), "utf8").includes("data-bond="),
    ),
    desk = readFileSync(new URL("mundo.js", from), "utf8");
  assert.deepEqual(users, ["pactos.js"]);
  assert.match(desk, /else if \(d\.bond\) \{[^]{0,120}pacts\.press\(d\)/);
  assert.ok(
    !/data-pact=/.test(readFileSync(new URL("pactos.js", from), "utf8")),
  );
});

test("Quien tiene protección de bienvenida firma ya y paga después", () => {
  const paying = { dio: [0, 0, 0, 0, 0], espera: NOW + HOUR, parte: 0.1 };
  const show = (pago) =>
    board({
      ...begun,
      pactos: {
        ...PACTS,
        vigentes: [mate("Beto", { tributo: { ...paying, pago } })],
      },
    }).panel();
  assert.match(
    show(true),
    /Le pagás el 10 % de tu producción, desde que termine tu protección de bienvenida, para que te proteja/,
  );
  assert.match(
    show(false),
    /Te paga el 10 % de su producción, desde que termine su protección de bienvenida.*lo que producís en 24 horas/s,
  );
  const draft = { pactar: "Beto", parte: 1 };
  const letter = (shield) =>
    board({ ...begun, draft, pactos: PACTS, shield }).card("Beto");
  assert.match(letter(NOW + 1), /Empezás a pagar cuando termine/);
  assert.ok(!letter(NOW - 1).includes("Empezás a pagar"));
});

test("Si no sé dónde vive, terminar el pacto no lo muestra", () => {
  const { panel, press } = board({
    ...begun,
    pactos: { ...PACTS, vigentes: [mate("Beto")] },
    places: [],
  });
  press({ bond: "denuncia", user: "Beto" });
  assert.match(panel(), /No sabés dónde queda.*el pacto termina ahora/s);
  const [, said] = press({ bond: "denunciar", user: "Beto" });
  assert.equal(said, "El pacto terminó.");
});
