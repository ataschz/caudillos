import test from "node:test";
import assert from "node:assert/strict";
import { crossroads } from "../src/cruce.js";
import { attach } from "../src/unidades.js";

const state = {};
const subject = crossroads({
  state: () => state,
  country: () => ({
    armies: [[3, 1, 1, 1, 0, 1, 1, "Alguien", null, 999, "carreta"]],
  }),
  draft: () => ({ envio_0: 2 }),
  spare: () => [2, 0, 0],
  town: () => ({ name: "Puesto" }),
  troops: () => "",
  clock: () => "un rato",
  rule: () => 2,
});
test("Solo aparece para lo que se ve y al abrir el cruce", () => {
  assert.equal(subject.challenge("3"), "");
  state.cruce = {
    places: [1, -3],
    letters: [{ id: 7, user: "<b>", message: "<script>", x: 1, y: 2 }],
  };
  assert.equal(subject.challenge("9"), "");
  assert.match(subject.challenge("3"), /Pelear.*Hostigar/s);
  assert.match(subject.challenge("3"), /bandidaje/);
  assert.match(subject.guard(-3), /checked/);
  assert.match(subject.guard(-3), /data-cartilla="cruce"/);
  assert.match(subject.challenge("3"), /data-cartilla="cruce"/);
  assert.doesNotMatch(subject.letters(), /<script>|<b>/);
  assert.match(subject.letters(), /Dejarlo seguir.*Retenerlo/s);
  assert.deepEqual(subject.action({ retener: "7" }), {
    op: "chasquidetenido",
    march: 7,
    retener: true,
  });
  assert.deepEqual(subject.chosen("envio"), { escolta: [2, 0, 0] });
  assert.deepEqual(subject.chosen("oferta"), {});
  assert.match(subject.escort({}, "envio"), /Lanceros/);
  assert.doesNotMatch(subject.escort({}, "envio"), /Fusileros/);
  assert.match(subject.answer({ id: 12, kind: "refuerzo" }), /Que vuelvan/);
  assert.equal(subject.answer({ id: 13, kind: "venta" }), "");
});

test("El recado nombra el pueblo y avisa que el dueño pierde el chasqui", () => {
  state.cruce = {
    places: [],
    letters: [
      {
        id: 1,
        to: "Los <Talas>",
        user: "De lejos",
        message: "Va a espiar.",
        x: 20,
        y: 10,
      },
    ],
  };
  assert.match(subject.letters(), /Va a Los &lt;Talas&gt; \(20, 10\)/);
  assert.match(subject.letters(), /pierde el chasqui/);
  delete state.cruce.letters[0].to;
  assert.match(subject.letters(), /Va a \(20, 10\)/);
});

test("Al elegir una columna podés salir desde una guardia libre", () => {
  state.cruce = { places: [], letters: [] };
  const post = {
    name: "El paso",
    food: 123,
    troops: [1, 0, 2],
    kind: 4,
    x: 10,
    y: 15,
    id: 8,
  };
  state.posts = [
    post,
    { ...post, id: 9, kind: 2 },
    { ...post, id: 10, busy: true },
    { ...post, id: 11, kind: 1 },
    { ...post, id: 12, troops: [0, 0, 1] },
  ];
  const html = subject.challenge("3");
  assert.match(html, /data-salida="8".*salida8_2.*Hostigar a caballo/s);
  assert.match(html, /data-salida="9"/);
  assert.doesNotMatch(html, /data-salida="1[012]"/);
  assert.match(html, /Dejá al menos un soldado.*Quedan 123.*sin comida/s);
});

test("De una guardia con unidades se elige cuántos van de cada una", () => {
  const draft = { salida8_1: 1, salida8_u6: 1, salida8_u7: 5 };
  const units = Array.from({ length: 11 }, (_, n) => ({ 6: 2, 7: 1 })[n] ?? 0);
  const post = { food: 9, id: 8, kind: 2, name: "El paso", x: 1, y: 1 };
  const own = crossroads({
    state: () => ({
      cruce: {},
      posts: [{ ...post, troops: attach([0, 5, 0], units) }],
    }),
    country: () => ({
      armies: [[3, 1, 1, 1, 0, 1, 1, "Alguien", null, 999, "ataque"]],
    }),
    draft: () => draft,
    town: () => ({ name: "Casa" }),
    troops: () => "",
    rule: () => 2,
  });
  const html = own.challenge("3");
  assert.match(html, /Infantes montados.*salida8_u6.*de 2/s);
  assert.match(html, /salida8_1.*de 2.*salida8_u7.*de 1/s);
  const { troops, unidades } = own.detached(8);
  assert.deepEqual([...troops], [0, 3, 0]);
  assert.deepEqual([unidades[6], unidades[7]], [1, 1]);
  assert.deepEqual(own.detached(77), { troops: [0, 0, 0] });
});
