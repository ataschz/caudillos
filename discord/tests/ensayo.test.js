import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { preview, rehearse, remote } from "../ensayo.js";

const said = (more) => ({
  choices: [
    {
      message: {
        content: JSON.stringify({
          contestar: true,
          sabe: true,
          texto: "Sí.\n::warning::hola",
          pregunta: "",
          ...more,
        }),
      },
    },
  ],
  usage: { neurons: 40 },
});
const find = async () => ({
  pages: [{ id: "campo", title: "El campo", text: "Da cueros." }],
  world: "Mundo 1",
  worlds: ["Mundo 1"],
});
const setup = (run, more) => {
  const lines = [];
  const done = rehearse({
    run,
    find,
    guide: "La guía.",
    questions: [{ dice: "¿una?" }, { dice: "¿dos?" }],
    pause: 0,
    say: (line) => lines.push(line),
    ...more,
  });
  return { done, text: () => lines.join("\n") };
};

test("Muestra pregunta, respuesta, neuronas y tiempo de cada modelo", async () => {
  const { done, text } = setup(async () => said());
  assert.deepEqual(await done, { spent: 160, whole: true });
  assert.match(
    text(),
    /# @cf\/zai-org.+\n\nP: ¿una\?\n   campo\nR: Sí\. \/ ::w/,
  );
  assert.match(text(), /40\.0 neuronas, \d+\.\d s/);
  assert.match(text(), /2 respuestas, 0 fallas, 80\.0 neuronas/);
  assert.doesNotMatch(text(), /^::/m);
});

test("Muestra qué páginas leería sin preguntarle a nadie", async () => {
  const lines = [];
  const mean = await preview({
    find,
    guide: "La guía.",
    questions: [{ dice: "¿una?" }],
    say: (line) => lines.push(line),
  });
  assert.ok(mean > 1000);
  assert.match(
    lines.join("\n"),
    /P: ¿una\?\n   campo; \d+ letras, \d+ neuronas/,
  );
});

test("Se corta antes de pasar el tope", async () => {
  let calls = 0;
  const run = async () => {
    calls++;
    return said();
  };
  const { done, text } = setup(run, { top: 100 });
  const { spent, whole } = await done;
  assert.ok(spent <= 100 && !whole && calls < 4);
  assert.match(text(), /Se corta acá/);
});

test("Sin permiso lo dice con el código, y no muestra nada más", async () => {
  const seen = [];
  const get = async (url, init) => {
    seen.push([url, Object.keys(JSON.parse(init.body))]);
    const errors = [{ code: 10000, message: "secreto de la-cuenta" }];
    return new Response(JSON.stringify({ errors }), { status: 500 });
  };
  const { done, text } = setup(remote("http://localhost", get));
  await assert.rejects(done, (cause) => {
    assert.match(cause.message, /no deja usar.+HTTP 500, código 10000/);
    assert.doesNotMatch(cause.message, /secreto|la-cuenta/);
    return true;
  });
  assert.deepEqual(seen, [["http://localhost", ["model", "input"]]]);
  assert.doesNotMatch(text(), /secreto|la-cuenta/);
});

test("Un modelo que la cuenta no puede usar no frena a los otros", async () => {
  const { done, text } = setup(async (model) => {
    if (model.includes("glm")) return said();
    throw Object.assign(new Error("HTTP 403, código 5018"), { denied: true });
  });
  assert.deepEqual(await done, { spent: 80, whole: true });
  assert.match(text(), /no está disponible en esta cuenta \(HTTP 403/);
});

test("Si falla una pregunta sigue con las otras", async () => {
  let calls = 0;
  const { done, text } = setup(async () => {
    if (calls++ === 0) throw new Error("HTTP 500, código 3040");
    return said({ sabe: false, texto: "No sé." });
  });
  await done;
  assert.match(text(), /falló: HTTP 500, código 3040/);
  assert.match(text(), /R: No sé\. Lo dejo anotado/);
});

test("Las preguntas del ensayo no llevan datos de nadie", async () => {
  const text = await readFile(
    new URL("../bot/preguntas.json", import.meta.url),
    "utf8",
  );
  const questions = JSON.parse(text);
  assert.ok(questions.length >= 20);
  assert.ok(questions.every((q) => q.dice));
  assert.doesNotMatch(text, /<[@#]|\d{15}|https?:/);
});
