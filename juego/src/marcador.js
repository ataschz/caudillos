// The score of the season: how many points each faction gathered with its cities,
// how long is left and who gave the most. The server counts and Blood says what
// each city is worth. It is only asked for when somebody opens it.
import { ask, bookLink, points as list } from "./ayuda.js";
import { REIGN, THEM } from "./epoca.js";
import { civs, safe } from "./game.js";
import { insignia } from "./insignia.js";
import { nextSeason } from "./mundos.js";
import { edgeOf } from "./unidades.js";

const number = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const fmt = (n) => number.format(n);
const few = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
const plural = (n, one, many) => `${few.format(n)} ${n === 1 ? one : many}`;
const TIMES = { 2: "el doble", 3: "el triple" };

/** How long some days are, in words and without seconds. */
export function lasting(days) {
  const hours = Math.floor(days * 24);
  if (hours < 1) return "menos de una hora";
  const [d, h] = [Math.floor(hours / 24), hours % 24];
  return [
    d && plural(d, "día", "días"),
    // Far away, the hours say nothing.
    h && d < 4 && plural(h, "hora", "horas"),
  ]
    .filter(Boolean)
    .join(" y ");
}
/** What the rules say about the season, in real days of this world. */
export function calendar({ day, pace = 1, rule }) {
  const end = rule(73),
    last = rule(72, rule(71, end) - 1),
    weights = [];
  for (let city = 1; rule(28, city); city++) weights.push(rule(28, city));
  return {
    caseros: (last - day) / pace,
    end: (end - day) / pace,
    final: (end - last) / pace,
    // When somebody takes the place of Rosas.
    reign: (rule(80, 0, 1) - day) / pace,
    now: rule(80, day),
    least: Math.min(...weights) * pace,
    most: Math.max(...weights) * pace,
    times: rule(76, last),
  };
}
/** Those with the same points share their place. */
export const places = (list) =>
  list.map((f) => 1 + list.filter((o) => o.points > f.points).length);

/** Who holds the place of Rosas and who stands against them. */
function restorer(power, c, mine, allies) {
  const title = "<h2>El Restaurador</h2>";
  if (c.now !== REIGN || !power)
    return c.reign > 0
      ? `${title}<p>En ${lasting(c.reign)}, la facción que vaya primera va a ocupar el lugar de Rosas: se queda con la aduana, y las otras cuatro se pueden unir en su contra.</p>`
      : "";
  const { coalicion, faction } = power,
    who = `<b>${civs[faction][0]}</b>`,
    size =
      coalicion > 1
        ? `Son ${fmt(coalicion)} caudillos.`
        : allies
          ? "Por ahora no se sumó nadie más."
          : coalicion
            ? "Por ahora hay un solo caudillo."
            : "Todavía no se sumó nadie.";
  if (faction === mine)
    return `${title}<p>${who}: el lugar de Rosas es de tu facción. Con la aduana, la pulpería les da un 15&nbsp;% más. Las otras facciones se pueden unir contra ustedes en la Coalición. ${size}</p>`;
  return `${title}<p>${who}: van primeros y tienen la aduana. A los suyos la pulpería les da un 15&nbsp;% más, y al resto un 15&nbsp;% menos.</p>
    <div class="pact"><p>${
      allies
        ? `<b>Estás en la Coalición.</b> ${size} No se atacan entre ustedes, y si le sacás una ciudad al Restaurador se te suman voluntarios.`
        : `<b>La Coalición.</b> ${size} Quienes entran no se atacan entre sí, y al sacarle una ciudad al Restaurador se les suman voluntarios. No se sale mientras esa facción siga primera.`
    }</p>${allies ? "" : '<button class="primary" data-swear>Sumarme</button>'}</div>`;
}
/** What the Coalition is, before and while there is one. */
function pact(c, pace, rule) {
  if (c.end <= 0) return "";
  return ask(
    "¿Qué es la Coalición?",
    `<p>Es la unión de caudillos de distintas facciones contra el Restaurador, que es la facción que va primera en este marcador.</p>
    ${list([
      [
        "Cuándo",
        `Desde el día ${few.format(rule(80, 0, 1) / pace)} de la temporada, que dura ${few.format(rule(73) / pace)}. ${c.now === REIGN ? "Ya se puede entrar." : `Faltan ${lasting(c.reign)}.`}`,
      ],
      [
        "Cómo se entra",
        "Se suma cada caudillo por su cuenta, no la facción entera. Hay que tener un pueblo y tocar Sumarme, acá en el Marcador. Los de la facción que va primera no pueden.",
      ],
      [
        "Qué cambia",
        "Quienes entran no se atacan entre sí, aunque sean de otra facción. Y al que le saca una ciudad al Restaurador se le suman voluntarios.",
      ],
      [
        "Qué no cambia",
        "Los puntos siguen siendo de cada facción, y gana la que más junta.",
      ],
      [
        "Hasta cuándo",
        "No se sale mientras esa facción siga primera. Si pasa a ir primera otra, hay que sumarse de nuevo.",
      ],
    ])}`,
    { page: "restaurador" },
  );
}
const GIFTS = [
  "de alimento",
  "de madera",
  "de oro",
  "de piedra",
  "más rápido al entrenar",
  "más rápido al marchar",
];
/** What the faction of whoever looks has on its side: its own, and what its
 * cities add up to. It never tells which cities they are. */
function gains(mine, boosts, rule) {
  if (!(mine >= 0 && boosts)) return "";
  const all = boosts.flatMap((n, gift) =>
    n > 0 && GIFTS[gift]
      ? [`<li><b>+${few.format(n * 100)} %</b> ${GIFTS[gift]}</li>`]
      : [],
  );
  const own = edgeOf(mine, rule, civs[mine][1]);
  return `<h2>Las ventajas de tu facción</h2>
    <p>De siempre: ${own[0].toLowerCase()}${own.slice(1)}</p>
    ${all.length ? `<p>Por las ciudades que gobierna, para todos:</p><ul class="gains">${all.join("")}</ul>` : "<p>Cuando gobierne ciudades históricas, cada una le suma algo a toda la facción.</p>"}`;
}
/** The whole panel. `mine` is the faction of whoever looks, `user` who they
 * are and `banner` draws the shield of a faction. */
export function scoreSheet(
  { caudillos, facciones, final, restaurador },
  era,
  { banner, mine, user, allies, boosts },
) {
  const c = calendar(era),
    pace = era.pace ?? 1,
    rank = places(facciones),
    times = TIMES[c.times] ?? `${c.times} veces más`;
  const left =
    c.end <= 0
      ? `<p class='left'><b>La temporada terminó.</b> ${facciones[0].points ? `La victoria fue para ${THEM[facciones[0].faction]}. ` : ""}El marcador ya no cambia.</p>${era.next ? `<p>${nextSeason(era.next)}</p>` : ""}${final ? '<button class="primary" data-ending>Leer el final</button>' : ""}`
      : `<dl class="left"><div><dt>${c.caseros > 0 ? "Caseros empieza en" : "Caseros"}</dt><dd>${c.caseros > 0 ? lasting(c.caseros) : "Ya empezó"}</dd></div><div><dt>La temporada termina en</dt><dd>${lasting(c.end)}</dd></div></dl>`;
  const rows = facciones
    .map(
      ({ cities, daily, faction, points }, n) =>
        `<tr${faction === mine ? ' class="mine"' : ""}><td>${rank[n]}</td><th scope="row"><span>${banner(faction)}<span>${civs[faction][0]}${faction === mine ? "<small>Tu facción</small>" : ""}</span></span></th><td><b>${fmt(points)}</b></td><td>${fmt(cities)}</td><td>${daily ? "+" + fmt(daily * pace) : "0"}</td></tr>`,
    )
    .join("");
  const best = caudillos
    .map(
      ({ faction, points, user: name }) =>
        `<li${name === user ? ' class="mine"' : ""}>${banner(faction)}<span>${safe(name)}${insignia(name)}<small>${civs[faction][0]}</small></span><b>${fmt(points)}</b></li>`,
    )
    .join("");
  return `${left}
    <table><thead><tr><th scope="col"><span class="unseen">Puesto</span></th><th scope="col">Facción</th><th scope="col">Puntos</th><th scope="col">Ciudades</th><th scope="col">Por día</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="how">Cada ciudad histórica le da a la facción que la gobierna de ${few.format(c.least)} a ${few.format(c.most)} puntos por día, según su importancia. ${c.final === 1 ? "El último día" : `Los últimos ${plural(c.final, "día", "días")}`}, desde Caseros, ${c.final === 1 ? "vale" : "valen"} ${times}. ${bookLink("marcador", "Más en la cartilla")}</p>
    ${gains(mine, boosts, era.rule)}
    ${restorer(restaurador, c, mine, allies)}
    ${pact(c, pace, era.rule)}
    <h2>Los que más puntos dieron</h2>
    ${best ? `<ol>${best}</ol>` : "<p>Todavía nadie sumó. Gobernar una ciudad histórica te pone en esta lista.</p>"}`;
}

/** `ask()` brings the score, and `era()` the moment of the world on screen.
 * `swear()` joins the Coalition and brings it again. */
export function scoreboard({ ask, banner, era, me, modal, swear, tell }) {
  let asked = 0;
  return {
    async open() {
      const mine = ++asked;
      modal(
        "Marcador",
        "marcador",
        '<div><p role="status">Contando los puntos…</p></div>',
      );
      const sheet = document.querySelector("#dialog"),
        waiting = sheet.lastElementChild;
      const fill = async (bring) => {
        let html;
        try {
          html = scoreSheet(await bring(), era(), { banner, ...me() });
        } catch (err) {
          html = `<p>${safe(err.message)}</p>`;
        }
        // Somebody closed it, or opened something else, while it was coming.
        if (mine !== asked || !waiting.isConnected || !sheet.contains(waiting))
          return;
        waiting.innerHTML = html;
        const join = waiting.querySelector("[data-swear]"),
          read = waiting.querySelector("[data-ending]");
        if (join)
          join.onclick = () => {
            join.disabled = true;
            return fill(swear);
          };
        if (read) read.onclick = tell;
      };
      await fill(ask);
    },
  };
}
