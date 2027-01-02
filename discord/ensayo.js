// Asks the models what players ask, with the same words the bot would use, to
// read the answers before anybody else does. It says nothing in Discord.
//   node discord/ensayo.js            every model
//   node discord/ensayo.js glm        those with that in the name
//   node discord/ensayo.js paginas    only which pages it would read, and what
//                                     it would cost: it asks nobody
//   node discord/ensayo.js paginas "¿cómo fundo?"
// The Cartilla is the one of this folder, published or not.
// ENSAYO_URL   where bot/ensayo is running, with:
//   bun x wrangler dev --config bot/ensayo/wrangler.jsonc
// It asks through a Worker, as the bot does.
// What it prints can be read by anybody: of a failure it only tells the numbers.
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import {
  MODEL,
  MODELS,
  briefing,
  clean,
  guess,
  request,
  think,
  topic,
} from "./bot/pensar.js";
import { library, sheets, signed } from "./bot/cartilla.js";
import { SAY } from "./bot/ronda.js";

/** Neurons for the whole rehearsal. */
const TOP = 6000;
/** Some models allow 20 questions a minute. */
const PAUSE = 3200;
const ME = "0";

const local = (name) => readFile(new URL(name, import.meta.url), "utf8");

/** The models, through the Worker in bot/ensayo. */
export const remote = (url, get = fetch) =>
  async function run(model, input) {
    const res = await get(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, input }),
    }).catch(() => {
      throw new Error("no hubo conexión");
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.result) return data.result;
    const codes = (data?.errors ?? [])
      .map((e) => Number(e.code))
      .filter(Number.isFinite);
    const failure = new Error(
      `HTTP ${res.status}, código ${codes.join(", ") || "ninguno"}`,
    );
    failure.denied = codes.includes(10000);
    // Nothing free is left today.
    failure.over = codes.includes(4006);
    throw failure;
  };

/** A question of preguntas.json as the bot would find it: what it reads for it
 * and what the model is asked. */
async function prepare({ dice, lugar = "#general", antes = [] }, on) {
  const messages = [...antes, `<@${ME}> ${dice}`].map((content, n) => ({
    id: String(n),
    author: { id: "1" },
    content,
  }));
  const { asked, before } = topic({ messages, me: ME, title: lugar });
  const found = await on.find(asked, before);
  const said = briefing({ place: lugar, messages, me: ME, now: on.now });
  return {
    found,
    input: (model) => request(model, on.guide, sheets(found), said),
  };
}

/** Says which pages each question takes, without asking any model. */
export async function preview({
  find,
  guide,
  questions,
  now = Date.now(),
  say = console.log,
}) {
  let sum = 0;
  for (const question of questions) {
    const { found, input } = await prepare(question, { find, guide, now });
    const asked = input(MODEL);
    const letters = asked.messages.reduce((n, m) => n + m.content.length, 0);
    sum += letters;
    say(`\nP: ${question.dice}`);
    say(
      `   ${found.pages.map((p) => p.id).join(", ") || "(ninguna página)"}; ${letters} letras, ${guess(MODEL, asked)} neuronas como mucho`,
    );
  }
  const mean = Math.round(sum / questions.length);
  say(`\n${questions.length} preguntas, ${mean} letras cada una.`);
  return mean;
}

/** Asks each question to each model, and stops before going over `top`. */
export async function rehearse({
  run,
  find,
  guide,
  questions,
  models = Object.keys(MODELS),
  top = TOP,
  pause = PAUSE,
  now = Date.now(),
  say = console.log,
}) {
  let spent = 0;
  let worked = false;
  for (const model of models) {
    let sum = 0;
    let given = 0;
    let bad = 0;
    say(`\n# ${model}`);
    for (const question of questions) {
      const { dice, lugar = "#general" } = question;
      const { found, input: ask } = await prepare(question, {
        find,
        guide,
        now,
      });
      const input = ask(model);
      const most = guess(model, input);
      if (spent + most > top) {
        say(`\nSe corta acá: con otra pregunta podría pasar de ${top}.`);
        say(`Total: ${spent.toFixed(1)} neuronas.`);
        return { spent, whole: false };
      }
      const from = performance.now();
      let cost = most;
      let result;
      try {
        const { neurons, read } = await think(run, model, input);
        cost = neurons ?? most;
        const { answers, knows, page, text } = read();
        const last = knows
          ? ""
          : ` ${lugar === "#general" ? SAY.noted : SAY.stays}`;
        const whole = signed(clean(text), knows ? page : "", found.pages);
        result = answers ? whole + last : "(no contesta)";
        given++;
        worked = true;
      } catch (cause) {
        if (cause.denied && !worked)
          throw new Error(
            `La cuenta no deja usar Workers AI (${cause.message}).`,
          );
        // The token is good for the others: it is this one that asks for more.
        if (cause.denied) {
          say(
            `\nEste modelo no está disponible en esta cuenta (${cause.message}).`,
          );
          break;
        }
        if (cause.over)
          throw new Error(
            `La cuenta ya usó las neuronas gratis de hoy (${cause.message}).`,
          );
        result = `(falló: ${cause.message})`;
        bad++;
      }
      spent += cost;
      sum += cost;
      const seconds = ((performance.now() - from) / 1000).toFixed(1);
      // The marks at the start keep any line from being an order for GitHub.
      say(`\nP: ${dice}`);
      say(
        `   ${found.pages.map((p) => p.id).join(", ") || "(ninguna página)"}`,
      );
      say(`R: ${result.replaceAll(/\s*[\r\n]+\s*/g, " / ")}`);
      say(`   ${cost.toFixed(1)} neuronas, ${seconds} s`);
      await new Promise((done) => setTimeout(done, pause));
    }
    say(
      `\n${model}: ${given} respuestas, ${bad} fallas, ${sum.toFixed(1)} neuronas.`,
    );
  }
  say(`\nTotal: ${spent.toFixed(1)} neuronas.`);
  return { spent, whole: true };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const url = process.env.ENSAYO_URL;
  const [only = "", one] = process.argv.slice(2);
  try {
    const { site } = await import("./sitio.js");
    const find = library({ get: site() });
    const [guide, listed] = await Promise.all([
      local("./bot/guia.md"),
      local("./bot/preguntas.json").then(JSON.parse),
    ]);
    const questions = one ? [{ dice: one }] : listed;
    if (only === "paginas") await preview({ find, guide, questions });
    else {
      if (!url) throw new Error("Falta ENSAYO_URL.");
      const models = Object.keys(MODELS).filter((name) => name.includes(only));
      if (!models.length) throw new Error("No conozco ese modelo.");
      await rehearse({ run: remote(url), find, guide, questions, models });
    }
  } catch (cause) {
    console.error(cause.message);
    process.exit(1);
  }
}
