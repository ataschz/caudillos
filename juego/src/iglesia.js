// The Church on the board and on the map. It has no soldiers and nobody can
// attack it: it is visited, it gets alms and it may be given a plot for a
// chapel. The numbers are in reglas/iglesia.blood.
import { clamp, safe } from "./game.js";
import { CHAPEL, raisedAt } from "../../reglas/mayores.js";
import { JESUITS, MISSIONS, phase, STANCES, standing } from "./misiones.js";
import { NOBODY } from "./pano.js";
import mision from "../art/pueblos/mision.webp";
import ruinas from "../art/pueblos/ruinas.webp";

const TONES = ["war", "wary", "even", "friend", "ally"];
const GOODS = [0, 1, 2, 3, 4];
const [ASKED, HELPS] = [0, 1];
const [HEAL, NURSED, WARNED] = [0, 1, 2];
const POSTA = 16,
  RIDER = 6;

/** Those that somebody has seen, over the ground and under the towns. */
export function shrines(chart, s) {
  for (const { x: i, y: j, name, ruins } of chart.missions) {
    const [x, y] = chart.screen(i + 0.5, j + 0.5);
    if (x < -80 || y < -80 || x > innerWidth + 80 || y > innerHeight + 80)
      continue;
    const size = clamp(s * 2.2, 22, 56);
    chart.icon(ruins ? "ruinas" : "mision", NOBODY, x, y, size);
    if (s < 8) continue;
    chart.labels.push({
      text: name,
      x,
      below: y + size * 0.33,
      above: y - size * 0.6 - 14,
      rank: 41,
      look: { bar: "#ece4d2" },
    });
  }
}

/** The panels. `on` gives what the rest of the board already knows how to do. */
export function church(on) {
  const { clockTag, fmt, span, tile } = on;
  const mine = () => on.state.iglesia ?? { value: on.rule(145), capillas: {} };
  const known = () => mine().misiones ?? [];
  const ruined = (id) => on.rule(141, id, 2) === 2;
  const size = (t) => t.levels.slice(0, 10).reduce((a, b) => a + b, 0);
  const hours = (n) => {
    const all = Math.round((n * 10) / on.pace()) / 10;
    return `${String(all).replace(".", ",")} ${all === 1 ? "hora" : "horas"}`;
  };
  const chapel = (t) => mine().capillas?.[t.id];
  const state = (t) => phase(chapel(t), on.now());
  const reach = (t, m) => Math.hypot(m.x - t.x, m.y - t.y);
  /** The one a town deals with: the closest it knows, or has heard of. */
  const closest = (t) =>
    known()
      .filter((m) => !ruined(m.id))
      .sort((a, b) => reach(t, a) - reach(t, b))[0];
  const asked = (t) =>
    !t.city && !chapel(t) && closest(t) && mine().value >= on.rule(146, ASKED);

  /** For the map. */
  const marks = () =>
    known().map(({ id, x, y }) => ({
      id,
      x,
      y,
      name: MISSIONS[id].short,
      ruins: ruined(id),
    }));
  const at = (x, y) => known().find((m) => m.x === x && m.y === y);
  const beside = (x, y) =>
    known().some((m) => Math.abs(m.x - x) <= 1 && Math.abs(m.y - y) <= 1);

  /** What a chapel is good for, in a line for each thing. */
  const gives = () =>
    `<ul class="gives"><li>Si tu caudillo cae herido y se repone en ese pueblo, tarda ${on.rule(150, HEAL) === 0.5 ? "la mitad" : `${Math.round(on.rule(150, HEAL) * 100)} % de lo normal`}.</li>
      <li>Si te atacan ahí, se salva un ${Math.round(on.rule(150, NURSED) * 100)} % más de los que caen. Se reponen en el pueblo.</li>
      <li>Los malones hacia ese pueblo se ven venir ${hours(on.rule(150, WARNED))} antes.</li></ul>`;

  /** Something to do for them: what it is, its price and what stops it. */
  const deed = (que, title, text, price, label, stop, more = "") =>
    `<div class="pact"><h3>${title}</h3>${text}${price}
      <button class="go" data-rite="${que}" ${more} ${stop ? "disabled" : ""}>${label}</button>
      ${stop ? `<p class="why">${stop}</p>` : ""}</div>`;
  const wait = (until, what) =>
    until > on.now() ? `${what} ${clockTag(until)}` : "";

  function visit(id) {
    const t = on.town(),
      place = known().find((m) => m.id === id);
    // Until somebody sees it there is only a rough idea of where it is.
    const goal = place ?? { x: on.rule(141, id, 0), y: on.rule(141, id, 1) };
    const riding = on.state.marches.find(
      (m) => m.kind === "chasqui" && reach(goal, m) < (place ? 1 : 4),
    );
    const every = hours(on.rule(149, 0));
    const text = `<p>${place ? "Un chasqui les lleva tus saludos y vuelve." : "Te hablaron de este lugar, pero nadie tuyo fue. Un chasqui puede buscarlo."} Mejora el trato, una vez cada ${every}.</p>`;
    let stop = "";
    if (riding)
      stop = `Ya hay un chasqui en camino. Vuelve en ${clockTag(riding.arrive)}`;
    else if (place && mine().visit > on.now())
      stop = wait(mine().visit, "Los visitaste hace poco. Vuelve a contar en");
    else if (!t.levels[POSTA])
      stop = `Hace falta una posta en ${safe(t.name)} para tener chasquis.`;
    else if (!t.riders)
      stop = `Entrená un chasqui en la posta de ${safe(t.name)}.`;
    else if (!on.state.riders) stop = "Todos tus chasquis están en camino.";
    else if (reach(t, goal) > on.rule(59, 5))
      stop = `Queda demasiado lejos de ${safe(t.name)} para un chasqui.`;
    const seconds = place ? 2 * on.travel([RIDER], place.x, place.y) : 0;
    return deed(
      "visitar",
      "Visita",
      text,
      "",
      `Mandar un chasqui${seconds ? ` <small>ida y vuelta ${span(seconds)}</small>` : ""}`,
      stop,
      `data-mission="${id}"`,
    );
  }
  function alms(t) {
    const s = size(t),
      price = GOODS.map((r) => on.rule(147, s, r));
    return deed(
      "limosna",
      "Limosna",
      "<p>Comida y plata para los que piden en la puerta. Mejora el trato.</p>",
      on.priceTag(t, price),
      "Dar la limosna",
      !closest(t)
        ? "Primero mandá un chasqui a conocerlos."
        : wait(mine().alms, "Ya diste hace poco. Podés volver a dar en") ||
            on.short(t, price),
    );
  }
  function plot(t) {
    const name = safe(t.name),
      { value } = mine(),
      up = state(t);
    if (up) {
      const cost = on.rule(142, 50, 3) - 50,
        shut = value < on.rule(146, HELPS);
      return `<div class="pact"><h3>${raisedAt(t, CHAPEL) ? "Iglesia" : "Capilla"} en ${name}</h3>
        ${
          up === 1
            ? `<p>La están levantando junto a la plaza. Queda lista en ${clockTag(chapel(t).done)}</p>${gives()}`
            : shut
              ? "<p>Está en pie, pero la Iglesia está ofendida con vos y no ayuda. Mejorá el trato para que vuelva a servir.</p>"
              : gives()
        }
        ${up === 1 ? "" : on.great(t, CHAPEL)}
        ${
          on.draft.raze === t.id
            ? `<div class="recall"><p>Lo que costó no vuelve${raisedAt(t, CHAPEL) ? ", tampoco lo de la iglesia," : ""} y el trato baja ${-cost} puntos.</p><button class="go" data-rite="quitar">Sí, sacarla</button><button class="quiet" data-raze="0">Dejarla</button></div>`
            : `<button class="quiet" data-raze="${t.id}">Sacar la capilla</button>`
        }</div>`;
    }
    if (t.city)
      return `<div class="pact"><h3>Capilla</h3><p>${name} es una ciudad y ya tiene sus iglesias.</p></div>`;
    const price = GOODS.map((r) => on.rule(148, r)),
      need = on.rule(146, ASKED);
    return deed(
      "capilla",
      asked(t) ? `Te piden una parcela en ${name}` : `Una parcela en ${name}`,
      `<p>Es para una capilla junto a la plaza. No ocupa tierra ni frena tus obras, y tarda ${hours(on.rule(149, 2))}. Podés decir que no: no se ofenden.</p>${gives()}`,
      on.priceTag(t, price),
      "Ceder la parcela",
      !closest(t)
        ? "Primero mandá un chasqui a conocerlos."
        : value < need
          ? `Todavía no te la piden. El trato tiene que llegar a ${need} y está en ${value}.`
          : on.short(t, price),
    );
  }
  const scale = (value) =>
    `<div class="bond" role="img" aria-label="${value} de 100"><i style="left:${value}%"></i></div>`;

  /** Everything about a mission, and how the Church stands with somebody. */
  function card(id, { note = "", place = "" } = {}) {
    const m = MISSIONS[id];
    if (!m) return "";
    const ruins = ruined(id),
      { value } = mine(),
      mood = on.rule(143, value),
      t = on.town();
    const top = `<article class="nation"><img src="${ruins ? ruinas : mision}" alt="" width="960" height="400">
      ${on.head(ruins ? "ruinas" : "mision", -1, m.name, m.who, "", "iglesia")}
      ${note}<p>${m.text}</p>`;
    const foot = `<p class="note">La historia de cada lugar sale de trabajos de historiadores y de registros de patrimonio. La ubicación en el mapa es aproximada.</p></article>`;
    if (ruins)
      return `${top}<p>${JESUITS[on.rule(152, on.month())]}</p>${place}${foot}`;
    const others = known()
      .filter((o) => o.id !== id)
      .map(
        (o) =>
          `<button class="name" data-mission="${o.id}">${MISSIONS[o.id].short}</button>`,
      )
      .join(", ");
    return `${top}
      <div class="step stand ${TONES[mood]}"><span>La Iglesia con vos</span><b>${STANCES[mood]}</b></div>${scale(value)}
      <p class="why">Es el mismo trato en todas las misiones. Con el tiempo vuelve al medio. No tiene tropa: no ataca ni la pueden atacar.</p>
      ${others ? `<p>También conocés: ${others}.</p>` : ""}
      <section class="parley"><p>Hablás desde ${safe(t.name)}. Lo que se da sale de su galpón.</p>
      ${chapel(t) || asked(t) ? plot(t) + visit(id) + alms(t) : visit(id) + alms(t) + plot(t)}</section>${place}${foot}`;
  }
  /** The page of its cell. */
  const place = ([x, y]) => card(at(x, y).id);
  /** From the village: whichever this town deals with. */
  const home = () => card(closest(on.town())?.id ?? mine().cerca ?? 1);

  /** A line for the page of a town. */
  function list() {
    const t = on.town(),
      near = closest(t),
      id = near?.id ?? mine().cerca;
    if (!id) return "";
    const mood = on.rule(143, mine().value),
      up = state(t);
    const said = !near
      ? "Te hablaron de este lugar"
      : up === 1
        ? "Levantan la capilla"
        : asked(t)
          ? "Te piden una parcela"
          : `${STANCES[mood]}${up ? ", con capilla" : ""}`;
    return `<section><h3>La Iglesia</h3><button class="line folk ${near ? TONES[mood] : "even"}" data-mission="${id}">${tile("mision")}<span>${MISSIONS[id].name}<small>${said}</small></span>${up === 1 ? clockTag(chapel(t).done) : ""}</button></section>`;
  }
  /** What to know before plundering a town, or that a friend has a chapel. */
  function sacred(town, foe) {
    if (!(on.country.chapels ?? []).includes(town)) return "";
    return foe
      ? `<p class="why trespass">Tiene una capilla. Si lo saqueás, el trato con la Iglesia baja ${50 - on.rule(142, 50, 4)} puntos.</p>`
      : "<p>Tiene una capilla.</p>";
  }
  /** Whose chapels are around a city. */
  function influence(city) {
    const row = (on.country.influence ?? []).find(([id]) => id === city);
    if (!row) return "";
    const { list, first } = standing(row.slice(1));
    return `<div class="step"><span>Capillas cerca</span><b>${list.length ? list.map(({ faction, n }) => `${on.side(faction)} ${n}`).join(", ") : "Ninguna"}</b></div>
      ${first < 0 ? "" : `<p class="why">La Iglesia de esta ciudad está más cerca de ${on.side(first)}. Por ahora no cambia nada en la partida.</p>`}`;
  }

  /** What a report says, or nothing if it is about something else. */
  function headline(r) {
    const m = MISSIONS[r.mission];
    if (r.kind === "mision" && m) return `Tu chasqui volvió de ${m.short}`;
    if (r.kind === "parcela" && m) return "La Iglesia te pide una parcela";
  }
  function detail(r) {
    const m = MISSIONS[r.mission];
    if (r.kind === "batalla")
      return r.chapel
        ? "<p>El pueblo tenía una capilla. La Iglesia se ofendió por el saqueo.</p>"
        : "";
    if (!m) return "";
    const more = `<button class="quiet" data-mission="${r.mission}">Ver ${m.short}</button>`;
    if (r.kind === "mision")
      return `<p>Lo recibieron bien. El trato con la Iglesia mejoró.</p>${more}`;
    if (r.kind === "parcela")
      return `<p>Quieren levantar una capilla en uno de tus pueblos. Podés aceptar o no: no hay apuro.</p>${more}`;
    return "";
  }
  /** When something of theirs is ready, to look again. */
  const dates = () => Object.values(mine().capillas ?? {}).map((c) => c.done);

  return {
    asked,
    at,
    beside,
    card,
    chapel,
    dates,
    detail,
    headline,
    home,
    influence,
    list,
    marks,
    place,
    sacred,
    state,
  };
}
/** What is said after each thing. */
export const SAID = {
  capilla: "Empezaron la capilla.",
  limosna: "Recibieron la limosna.",
  quitar: "Sacaron la capilla.",
  visitar: "Salió el chasqui.",
};
