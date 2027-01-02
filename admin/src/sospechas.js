// Accounts that may be run by a program, waiting for somebody to look at them.
import { civs } from "../../juego/src/game.js";
import { count, fmt, safe } from "./graficos.js";
import { ORDERS } from "./nombres.js";

const SIGNS = {
  cliente: "Dice ser una herramienta y no un navegador",
  distinto: "Juega mucho más que quienes entraron cuando entró",
  navegador: "Lo que dice su navegador no cierra",
  reaccion: "Contesta más rápido de lo que se puede leer",
  regular: "Espera siempre lo mismo entre una orden y otra",
  sinentrada: "Da órdenes sin que nadie toque nada",
  sininterfaz: "Da órdenes sin pasar por el juego",
  sinmover: "Hace clic sin mover el mouse",
  sinpausa: "Pasa días sin parar a dormir",
  sintetica: "Un programa hace clic por esa persona",
  webdriver: "El navegador dice que lo maneja un programa",
};
/** Alike ones are worth less together: each group counts as one reason. */
const FAMILIES = {
  declarada: "lo dice solo",
  entrada: "cómo hace clic",
  horario: "horario",
  interfaz: "sin nadie",
  resto: "comparación",
  ritmo: "ritmo",
};
const VERDICTS = { persona: "Juega a mano", programa: "Es un programa" };
const when = (t, seconds) =>
  new Date(t).toLocaleString("es-AR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: seconds ? "2-digit" : undefined,
    hour12: false,
  });

const proof = (p) =>
  `<li><b>${safe(SIGNS[p.signal] ?? p.signal)}</b> <small>${[count(p.n, "vez", "veces"), `${fmt(p.points)} puntos`, FAMILIES[p.family] ?? p.family, `del ${when(p.first)} al ${when(p.last)}`].map(safe).join(", ")}</small></li>`;

/** The same order may show more than one thing: it is written once. */
function orders(proofs) {
  const all = new Map(
    proofs.flatMap((p) => p.sample).map((o) => [o.join(" "), o]),
  );
  return [...all.values()].sort((a, b) => a[0] - b[0]);
}

function ties(list) {
  const on = (kind) =>
    list
      .filter((t) => t.kind === kind)
      .map((t) => safe(t.name))
      .join(", ");
  const [device, network] = [on("equipo"), on("red")];
  return `${device ? `<p>Comparte equipo con ${device}.</p>` : ""}${network ? `<p>Comparte red con ${network}.</p>` : ""}${device || network ? "<small>Por sí solo no es una falta: pueden ser hermanos, o vecinos con el mismo proveedor.</small>" : ""}`;
}

const ALERTS = {
  abierta: "Cuenta",
  cumplida: "Ya se usó en una suspensión",
  desestimada: "Desestimada",
  disputa: "Pide que se desestime",
  mantenida: "Revisada, sigue contando",
};
const field = (label) =>
  `<input name="nota" maxlength="300" placeholder="${label}" aria-label="${label}">`;
const signs = (found) =>
  Object.entries(found)
    .map(([signal, n]) => `${safe(SIGNS[signal] ?? signal)} (${fmt(n)})`)
    .join(", ");

/** A warning, with what the player said and what can be done. */
const alert = (
  a,
) => `<article data-sanction="${a.id}"><small>Alerta a ${safe(a.name)} del ${when(a.at)}, con ${a.score} de 100. ${ALERTS[a.state] ?? safe(a.state)}. ${a.seen ? `La leyó el ${when(a.seen)}` : "Todavía no la leyó"}.</small>
    <p>${signs(a.signs)}</p>
    ${a.said ? `<p class="before">${safe(a.said)}</p>` : ""}
    ${a.staff ? `<p><b>${safe(a.staff)}</b>, el ${when(a.decided)}.${a.note ? ` ${safe(a.note)}` : ""}</p>` : ""}
    ${a.state === "cumplida" || a.state === "desestimada" ? "" : `<div class="acts">${field("Respuesta, la lee el jugador")}<button data-punish="desestimar">Desestimar</button>${a.state === "disputa" ? '<button data-punish="mantener">Mantener</button>' : ""}</div>`}</article>`;

const ban = (
  b,
) => `<article data-sanction="${b.id}"><small>Suspensión de ${count(b.days, "día", "días")}, del ${when(b.started)} al ${when(b.until)}. La puso ${safe(b.staff)}.</small>
    <p class="said"><b>${safe(b.name)}</b></p><p>${safe(b.reason)}</p>
    ${b.appeal ? `<p class="before">Apeló el ${when(b.appealed)}: ${safe(b.appeal)}</p>` : ""}
    ${b.answer ? `<p>${safe(b.answerer)} respondió: ${safe(b.answer)}</p>` : ""}
    ${b.lifted ? `<p>La levantó ${safe(b.lifter)} el ${when(b.lifted)}. ${safe(b.why)}</p>` : ""}
    ${b.active ? `<div class="acts">${field("Por qué, la apelación la lee el jugador")}<button data-punish="levantar">Levantar</button>${b.appeal && !b.answer ? '<button data-punish="rechazar">Rechazar la apelación</button>' : ""}</div>` : ""}</article>`;

/** Without a name, for any account. */
const suspend = (lengths, who, usual = 3) =>
  `<div class="acts" data-sanction="0"${who ? ` data-who="${safe(who)}"` : ""}>${who ? "" : '<input name="who" maxlength="20" placeholder="Nombre de jugador" aria-label="Nombre de jugador" autocapitalize="off" spellcheck="false">'}${field("Motivo, lo lee el jugador")}<select name="days" aria-label="Por cuánto">${lengths.map((n) => `<option value="${n}"${n === usual ? " selected" : ""}>${count(n, "día", "días")}</option>`).join("")}</select><button data-punish="suspender">Suspender</button></div>`;

/** What is known of one account, among all. */
function record(name, { alerts, bans, lengths, limit }) {
  const mine = alerts.filter((a) => a.name === name),
    counts = mine.filter(
      (a) => a.state === "abierta" || a.state === "mantenida",
    ),
    past = bans.filter((b) => b.name === name && !b.lifted),
    steps = lengths.filter((n) => n > 1);
  return {
    active: past.some((b) => b.active),
    counts: counts.length,
    full: counts.length >= limit,
    usual: steps[Math.min(past.length, steps.length - 1)],
  };
}

function one(c, all) {
  const r = record(c.name, all);
  const sample = orders(c.proofs),
    closed = c.state === "confirmado" || c.state === "descartado";
  return `<article data-suspect="${safe(c.name)}"><small>${c.score} de 100, desde el ${when(c.opened)}. En la última semana, ${count(c.orders, "orden", "órdenes")} en ${count(c.days, "día", "días")}.</small>
      <p class="said"><b>${safe(c.caudillo ?? c.name)}</b> ${safe(c.name)}</p>
      ${c.proofs.length ? `<ul>${c.proofs.map(proof).join("")}</ul>` : ""}
      ${r.counts ? `<p>${r.full ? "<b>Llegó al límite.</b> " : ""}Tiene ${r.counts} de ${all.limit} alertas.</p>` : ""}
      ${ties(c.ties)}
      ${sample.length ? `<details data-fold="ordenes ${safe(c.name)}"><summary>Algunas de sus órdenes</summary><ol>${sample.map(([at, op]) => `<li>${when(at, true)} ${safe(ORDERS[op] ?? op)}</li>`).join("")}</ol></details>` : ""}
      ${c.verdicts.map((v) => `<p><b>${VERDICTS[v.verdict] ?? safe(v.verdict)}</b>, dijo ${safe(v.staff)} el ${when(v.at)}.${v.note ? ` ${safe(v.note)}` : ""}</p>`).join("")}
      <div class="acts"><input data-note="${safe(c.name)}" maxlength="300" placeholder="Por qué" aria-label="Por qué, sobre ${safe(c.name)}">${closed && c.state === "confirmado" ? "" : '<button data-verdict="programa">Es un programa</button>'}${c.state === "descartado" ? "" : '<button data-verdict="persona">Juega a mano</button>'}</div>${r.active ? "<p><b>Suspendida ahora.</b></p>" : suspend(all.lengths, c.name, r.usual)}</article>`;
}

const person = (p) =>
  `<li><b>${safe(p.caudillo ?? p.name)}</b> ${safe(p.name)} <small>${[civs[p.faction]?.[0] ?? "sin caudillo", `entró el ${when(p.joined)}`, `${fmt(p.minutes)} min y ${count(p.orders, "orden", "órdenes")} en la última semana`].map(safe).join(", ")}</small></li>`;

/** Two accounts that share something and signed a pact or came to terms in a
 * siege, and what one pays to the other. Whoever surrendered pays without a
 * pact. */
const between = (p) =>
  `<b>${p.siege ? "Trato de un sitio" : p.pact === false ? "Tributo" : "Pacto"} entre ${p.between.map(safe).join(" y ")}</b>`;
const pays = ({ tribute: t }) =>
  t
    ? `${safe(t.payer)} paga el ${Math.round(t.share * 100)} % de su producción: ${fmt(t.took)} recursos hasta ahora`
    : "";
const pact = (p) =>
  `<li>${between(p)} <small>desde el ${when(p.since)}${p.siege ? `. Pagos de una vez: ${fmt(p.siege)} recursos en total` : ""}${p.tribute ? `. ${pays(p)}` : ""}</small></li>`;

/** The same as an alert, for somebody of the team to look at. */
const signed = (
  p,
) => `<article data-pact="${p.id}"><small>Comparten ${p.device ? "equipo" : "red"}${p.world ? `, en ${safe(p.world)}` : ""}. Desde el ${when(p.since)}, visto hasta el ${when(p.last)}.</small>
    <p class="said">${between(p)}</p>
    ${p.tribute ? `<p>${pays(p)}.</p>` : ""}
    ${p.decided ? `<p>Lo miró <b>${safe(p.staff)}</b> el ${when(p.decided)}.${p.note ? ` ${safe(p.note)}` : ""}</p>` : `<div class="acts">${field("Qué viste, lo lee solo el equipo")}<button data-looked>Ya lo miré</button></div>`}</article>`;

/** Accounts behind one device or one network, whether there is a case or not. */
function shared(kind, name, list) {
  // Those with a pact inside go first: an account of one's own gains from it.
  const groups = list
      .filter((g) => g.kind === kind)
      .sort((a, b) => !!b.pacts?.length - !!a.pacts?.length),
    signed = groups.filter((g) => g.pacts?.length).length;
  return groups.length
    ? `<details data-fold="comparten ${kind}"><summary>${name}: ${count(groups.length, "grupo", "grupos")}${signed ? `, ${count(signed, "con un pacto o un trato adentro", "con pactos o tratos adentro")}` : ""}</summary>${groups.map((g) => `<article><ul>${g.people.map(person).join("")}</ul>${g.pacts?.length ? `<ul>${g.pacts.map(pact).join("")}</ul>` : ""}</article>`).join("")}</details>`
    : "";
}

const fold = (id, name, list, write) =>
  list.length
    ? `<details data-fold="${id}"><summary>${name}: ${list.length}</summary>${list.map(write).join("")}</details>`
    : "";

/** Two or three people who passed towns to each other more than once. */
const swap = ({ between, towns }) =>
  `<article><p class="said"><b>${between.map(safe).join(" y ")}</b></p><ul>${towns.map((t) => `<li>${safe(t.name)} pasó a ${safe(t.winner)} <small>el ${when(t.at)}</small></li>`).join("")}</ul></article>`;

/** Somebody who left in the outposts of another all that one may in a day. */
const toll = ({ days, owner, payer }) =>
  `<article><p class="said"><b>${safe(payer)}</b> le pagó a <b>${safe(owner)}</b></p><ul>${days.map(({ at, n }) => `<li>${fmt(n)} recursos <small>el ${when(at)}</small></li>`).join("")}</ul></article>`;

const NONE = {
  alerts: [],
  bans: [],
  lengths: [],
  limit: 0,
  pacts: [],
  together: [],
  tolled: [],
  traded: [],
};
export function suspectsPage(data) {
  // The page may be newer than the server.
  const all = { ...NONE, ...data };
  const { alerts, bans, cases, lengths, on, pacts, together, tolled, traded } =
    all;
  const write = (c) => one(c, all),
    asks = alerts.filter((a) => a.state === "disputa"),
    others = alerts.filter((a) => a.state !== "disputa"),
    isAppeal = (b) => b.active && b.appeal && !b.answer,
    appeals = bans.filter(isAppeal),
    running = bans.filter((b) => b.active && !isAppeal(b)),
    over = bans.filter((b) => !b.active),
    fresh = pacts.filter((p) => !p.decided),
    todo = asks.length + appeals.length,
    news = todo + fresh.length;
  const of = (...states) => cases.filter((c) => states.includes(c.state)),
    waiting = of("cola");
  return `<h3>Juego limpio${waiting.length + news ? ` <b>${waiting.length + news}</b>` : ""}</h3>
    <p class="since">${on ? "Cuentas que quizá maneja un programa. Las alertas le llegan solas al jugador. Suspender lo decidís vos, queda anotado y se puede levantar." : "El registro está apagado."}</p>
    ${todo ? `<h4>Esperan una respuesta</h4>${asks.map(alert).join("")}${appeals.map(ban).join("")}` : ""}
    ${fresh.length ? `<h4>Pactos entre cuentas que comparten</h4><p class="since">Quizá alguien pactó con una cuenta propia, o quizá son hermanos. Los jugadores no reciben ningún aviso.</p>${fresh.map(signed).join("")}` : ""}
    ${waiting.length ? waiting.map(write).join("") : on ? '<p class="since">No hay nadie para revisar.</p>' : ""}
    ${fold("observados", "Con alguna señal, sin alcanzar para revisar", of("observacion"), write)}${fold("resueltos", "Ya revisados", of("confirmado", "descartado"), write)}${fold(
      "pactos",
      "Pactos ya mirados",
      pacts.filter((p) => p.decided),
      signed,
    )}${fold("suspendidas", "Suspendidas ahora", running, ban)}${fold("alertas", "Alertas mandadas", others, alert)}${fold("terminadas", "Suspensiones terminadas", over, ban)}
    <details data-fold="suspender"><summary>Suspender otra cuenta</summary>${suspend(lengths)}</details>
    ${together.length ? `<h3>Cuentas que comparten</h3><p class="since">Por sí solo no es una falta: pueden ser hermanos, o vecinos con el mismo proveedor. Lo que dice algo es lo que hacen entre ellas en el juego. Una red con más de doce cuentas no aparece.</p>` : ""}
    ${traded.length ? `<h3>Pueblos que van y vienen</h3><p class="since">Las mismas personas se sacaron pueblos más de una vez, entre dos o en ronda entre tres. Puede ser una guerra larga, o alguien que se los pasa.</p>${fold("traspasos", "Entre quiénes", traded, swap)}` : ""}
    ${tolled.length ? `<h3>Peajes que llegan al tope</h3><p class="since">Alguien le dejó a otra persona, en un día, todo lo que se puede entre peajes y ayuda. Desde ahí cruza gratis hasta el otro día. Puede ser un comerciante con mucho viaje, o alguien que le pasa recursos. Son los últimos 30 días.</p>${fold("peajes", "Quién a quién", tolled, toll)}` : ""}
    ${shared("equipo", "El mismo equipo", together)}${shared("red", "La misma red", together)}`;
}
