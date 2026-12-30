// What players told the team from the chat: an idea or an error.
import { safe } from "./graficos.js";

const KINDS = { idea: "Idea", error: "Error" };
const when = (t) =>
  new Date(t).toLocaleString("es-AR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

const one = (mark) => (n) =>
  `<article><small>${[KINDS[n.kind] ?? "Mensaje", when(n.at), n.version && `versión ${n.version}`, n.device].filter(Boolean).map(safe).join(", ")}</small>
      <p class="said"><b>${safe(n.caudillo)}</b> ${safe(n.text)}</p>
      ${n.seen || !mark ? "" : `<div class="acts"><button data-read="${Number(n.id)}">Marcar como visto</button></div>`}</article>`;

export function notesPage(list, mark = true) {
  const fresh = list.filter((n) => !n.seen),
    seen = list.filter((n) => n.seen);
  return `<h3>Mensajes al equipo${fresh.length ? ` <b>${fresh.length}</b>` : ""}</h3>${
    fresh.length
      ? fresh.map(one(mark)).join("")
      : `<p class="since">No hay mensajes nuevos.</p>`
  }${seen.length ? `<details data-fold="vistos"><summary>Ya vistos: ${seen.length}</summary>${seen.map(one(mark)).join("")}</details>` : ""}`;
}
