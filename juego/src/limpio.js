// What the player reads when a program seems to play for them: the warnings,
// how many count, and the suspension. It never says what gave them away.
import { safe } from "./game.js";

const day = (t) =>
  new Date(t).toLocaleDateString("es-AR", { day: "numeric", month: "long" });
const moment = (t) =>
  new Date(t).toLocaleString("es-AR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
const days = (n) => `${n} ${n === 1 ? "día" : "días"}`;

/** «2 de 5 alertas», and those that wait for the team. */
export const tally = ({ count, limit, pending }) =>
  `${count} de ${limit} alertas${pending ? `, y ${pending} en revisión` : ""}`;
/** Something to read that they have not read. */
export const unread = (fair) => !!fair?.alerts.some((a) => a.fresh);

const STATES = {
  abierta: "Cuenta",
  desestimada: "Desestimada: no cuenta",
  disputa: "En revisión: no cuenta hasta que el equipo la mire",
  mantenida: "El equipo la revisó y sigue contando",
};
const RULE =
  "<p>Caudillos se juega a mano. No se permiten bots, scripts, extensiones ni una IA que miren el juego y decidan, o que den órdenes por vos.</p>";

const alert = (a) => `<article data-alert="${Number(a.id)}">
  <b>Alerta del ${moment(a.at)}</b>
  <small>${STATES[a.state] ?? ""}${a.state === "desestimada" ? "" : `. Vence el ${day(a.valid)}`}.</small>
  ${a.said ? `<p>Dijiste: ${safe(a.said)}</p>` : ""}
  ${a.note ? `<p>El equipo respondió: ${safe(a.note)}</p>` : ""}
  ${
    a.open
      ? `<label>Contanos qué pasó<textarea maxlength="1000" rows="3">${safe(a.said ?? "")}</textarea></label>
  <div class="links"><button data-fair="desestimar">Pedir que se desestime</button><button data-fair="responder">Solo responder</button></div>
  <small>Tenés tiempo hasta el ${day(a.open)}.</small>`
      : ""
  }</article>`;

export function warnings(fair) {
  return `<div class="fair">
  <p>Detectamos órdenes de tu cuenta que quizá dio un programa. Podemos equivocarnos: si jugás a mano, pedí que se desestime y lo mira una persona del equipo.</p>
  <p class="tally">Tenés <b>${tally(fair)}</b>. Con ${fair.limit}, el equipo puede suspender tu cuenta por ${days(fair.days)}.</p>
  ${RULE}
  ${fair.alerts.map(alert).join("")}
  <button class="primary" id="fair-done">Entendido</button></div>`;
}

export function suspension({ ban }) {
  const { answer, appeal } = ban;
  return `<div class="fair">
  <p>Tu cuenta está suspendida hasta el <b>${moment(ban.until)}</b>.</p>
  <p>Motivo: ${safe(ban.reason)}</p>
  <p>Tus pueblos siguen en el mapa y nada se borra. Cuando termine, volvés a entrar como siempre.</p>
  ${
    appeal
      ? `<article><b>Tu apelación</b><p>${safe(appeal)}</p><p>${answer ? `El equipo respondió: ${safe(answer)}` : "La va a leer una persona del equipo. La respuesta aparece acá."}</p></article>`
      : `<article data-alert="0"><label>Si creés que es un error, contanos por qué<textarea maxlength="1000" rows="4"></textarea></label><button class="primary" data-fair="apelar">Apelar</button><small>Se puede una sola vez por suspensión.</small></article>`
  }</div>`;
}
