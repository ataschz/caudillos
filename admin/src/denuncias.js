// What players reported in the chat, waiting for a decision.
const safe = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const ROOMS = { m: "Mundo", f: "Facción", g: "Grupo", d: "Carta privada" };
const when = (t) =>
  new Date(t).toLocaleString("es-AR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
const people = (n) => `${n} ${n === 1 ? "persona" : "personas"}`;

/** The names of groups come with a negative number. */
const name = (r) => r.message < 0;

export function reportsPage(list, permanent = false) {
  if (!list.length)
    return `<h3>Denuncias</h3><p class="since">No hay denuncias para revisar.</p>`;
  return `<h3>Denuncias <b>${list.length}</b></h3>${list
    .map(
      (
        r,
      ) => `<article data-message="${r.message}"><small>${ROOMS[r.room]}${r.place ? ` “${safe(r.place)}”` : ""}${name(r) ? ", el nombre" : ""}${r.thread ? ", en un hilo" : ""}, ${when(r.at)}. ${people(r.n)}: ${safe(r.why).split(",").join(", ")}.${r.hidden ? " Ya no se ve." : ""}</small>
      ${r.before.length ? `<div class="before">${r.before.map((m) => `<p><b>${safe(m.user)}</b> ${safe(m.text)}</p>`).join("")}</div>` : ""}
      <p class="said"><b>${safe(r.user ?? "Cuenta borrada")}</b> ${safe(r.text)}</p>
      ${r.record || r.until ? `<small>${[r.record ? `Ya le borraste ${r.record} ${r.record === 1 ? "mensaje" : "mensajes"}.` : "", r.until ? "Ahora no puede escribir." : ""].join(" ")}</small>` : ""}
      <div class="acts"><button data-act="nada">Está bien</button>${r.protected ? "<span>Esta cuenta requiere revisión de un superior.</span>" : `<button data-act="borrar">${name(r) ? "Borrar el nombre" : "Borrar mensaje"}</button><span>Borrar y silenciar</span><button data-act="callar" data-days="1">1 día</button><button data-act="callar" data-days="7">7 días</button>${permanent ? '<button data-act="callar" data-days="36500">Para siempre</button>' : ""}`}</div></article>`,
    )
    .join("")}`;
}
