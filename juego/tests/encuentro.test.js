import { test } from "node:test";
import assert from "node:assert/strict";
import {
  around,
  closest,
  encounters,
  rideKey,
  strength,
} from "../src/encuentro.js";

const at = (key, px, py, more = {}) => ({ key, px, py, x: 5, y: 5, ...more });

test("El dedo elige al jinete más cercano, y un pueblo quieto gana de cerca", () => {
  const two = [at("1", 100, 100), at("2", 112, 100)];
  assert.equal(closest(two, 110, 100).key, "2");
  assert.equal(closest(two, 101, 104).key, "1");
  assert.equal(closest(two, 200, 200), undefined);
  // Con el pueblo igual de cerca se abre el pueblo; con el jinete encima, él.
  assert.equal(closest(two, 106, 100, 6), undefined);
  assert.equal(closest(two, 100, 100, 12).key, "1");
});
test("Los que van juntos salen una sola vez cada uno", () => {
  const all = [
    at("1", 0, 0),
    at("1", 0, 0),
    at("2", 0, 0, { x: 5.4 }),
    at("3", 0, 0, { x: 8 }),
  ];
  assert.deepEqual(
    around(all, 5, 5, "1").map((w) => w.key),
    ["2"],
  );
  assert.equal(around(all, 5, 5).length, 2);
});

test("El aviso dice cuántos vienen, o que falta que los vea un mangrullo", () => {
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  assert.equal(strength(25, plural), "25 hombres.");
  assert.equal(strength(1, plural), "1 hombre.");
  // Quien ya tiene uno en el mapa no lee que le falta tenerlo.
  assert.equal(
    strength(null, plural),
    "Vas a saber cuántos son si los ve un mangrullo tuyo.",
  );
});

const board = ({ armies = [], walkers = [], ...state } = {}) =>
  encounters({
    clockTag: (t) => `<time>${t}</time>`,
    country: { armies },
    day: (t) => `el ${t}`,
    errand: () => "ENCARGO",
    factionOf: (f) => `Facción ${f}`,
    head: (face, faction, title, small) =>
      `<h2 data-face="${face}" data-faction="${faction}">${title}</h2>${small}`,
    journey: () => "VIAJE",
    letter: () => "<button>Escribirle</button>",
    me: () => ({ faction: 3 }),
    name: (x, y) => `Lugar ${x},${y}`,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    state: { marches: [], threats: [], towns: [], ...state },
    visitor: () => "VISITA",
    walkers: () => walkers,
    way: (m) => (m.back ? "vuelve" : "va"),
    where: () => "Buenos Aires",
  });
// id, dos puntos, hora, facción, carreta, nombre y tamaño.
const row = (id, cart, user, size, faction = 1) => [
  ...[id, 0, 0, 0, 0],
  ...[faction, cart, user, size],
];

test("De los ajenos no se dice más de lo que ya se ve", () => {
  const armies = [
    row(7, false, "Ceferina", null),
    row(8, false, "Ceferina", 60),
    row(9, true, "<b>Tito</b>", null),
  ];
  const { card } = board({ armies });
  const unknown = card("7");
  assert.match(unknown, /Jinetes de Ceferina/);
  assert.match(unknown, /no se distingue/);
  assert.match(unknown, /quizás los puedas contar/);
  assert.doesNotMatch(unknown, /Son \d|Ejército de|Atacar|data-form/);
  assert.match(card("8"), /Ejército de Ceferina.*Son 60 personas/s);
  assert.match(card("9"), /Carretas de &lt;b&gt;Tito/);
  for (const key of ["7", "8", "9"]) {
    assert.match(card(key), /A dónde van no se sabe/);
    assert.doesNotMatch(card(key), /<time>/);
  }
});
test("Los propios dicen adónde van y cuánto les falta", () => {
  const { card } = board({
    marches: [
      { id: 1, kind: "ataque", x: 3, y: 4, arrive: 90 },
      { id: 2, kind: "comercio", x: 3, y: 4, arrive: 91 },
      { id: 3, kind: "chasqui", x: 3, y: 4, arrive: 92 },
      { id: 4, kind: "comercio", x: 3, y: 4, arrive: 94, back: true },
    ],
    rides: [{ depart: 1, arrive: 93 }],
  });
  assert.match(card("1"), /Tu tropa.*Van a.*Lugar 3,4.*<time>90/s);
  assert.match(card("2"), /Tus carretas/);
  assert.match(card("4"), /Vuelven a.*Lugar 3,4/s);
  assert.match(card("3"), /Tu chasqui.*ENCARGO/s);
  assert.match(card(rideKey({ depart: 1, arrive: 93 })), /noticias.*<time>93/s);
});
test("El que ya no está se dice, y los que comparten lugar se pueden elegir", () => {
  const walkers = [at("1", 0, 0), at("7", 0, 0)];
  const it = board({
    armies: [row(7, false, "Ceferina", null)],
    marches: [{ id: 1, kind: "ataque", x: 3, y: 4, arrive: 90 }],
    walkers,
  });
  assert.match(it.card("99"), /Ya no se ve/);
  assert.match(it.card("1"), /data-rider="7">Jinetes de Ceferina/);
  assert.match(it.crossing(5, 5), /Pasan por acá.*data-rider="1"/s);
  assert.equal(it.crossing(50, 50), "");
});
