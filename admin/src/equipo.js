import { civs, safe } from "./graficos.js";

export const roles = {
  owner: "Propietario",
  admin: "Administrador",
  moderator: "Moderación",
  player: "Jugador",
  cartero: "Cartero",
};

const actions = {
  session: "Ingreso",
  equipo: "Consulta del equipo",
  admin: "Cambio de administrador",
  moderator: "Cambio de moderación",
  resolver: "Resolución de denuncia",
  denuncias: "Consulta de denuncias",
  recados: "Consulta de mensajes",
  vistos: "Mensajes vistos",
  jugador: "Ficha de jugador",
  anuncio: "Permiso de anuncios",
  apartar: "Cuenta de prueba",
  medalla: "Medalla",
  sospechas: "Consulta de juego limpio",
  fallar: "Revisión de juego limpio",
  sancionar: "Alertas y suspensiones",
  pacto: "Pactos entre cuentas que comparten",
  respaldo: "Respaldo",
  actividad: "Consulta de actividad",
};

export function roster(members, permissions) {
  return `<ul class="roster">${members
    .map(
      ({ name, role }) =>
        `<li><b>${safe(name)}</b> <span>${roles[role]}</span>${
          role === "owner" || (role === "admin" && !permissions.admin)
            ? ""
            : `<button data-remove="${safe(name)}">Retirar rol</button>`
        }</li>`,
    )
    .join("")}</ul>`;
}

export function teamPage(permissions) {
  return `<h2>Equipo</h2>
  <div id="roster"></div>
  <h3>Asignar o cambiar un rol</h3>
  <form class="controls" id="assign">
  <label>Usuario del juego<input name="who" required pattern="[a-zA-Z0-9_]{3,20}" maxlength="20" autocomplete="off"></label>
  <label>Rol<select name="act"><option value="moderator">Moderación</option>${permissions.admin ? '<option value="admin">Administrador</option>' : ""}</select></label>
  <label>Motivo<input name="reason" required maxlength="240"></label>
  <button>Guardar rol</button></form>
  <p class="note">Solo el propietario puede dar o retirar el rol de administrador. Los cambios se aplican también a las sesiones abiertas.</p>`;
}

export function activityPage(role) {
  const personal = role === "moderator";
  return `<h2>${personal ? "Mis decisiones de moderación" : "Actividad del equipo"}</h2>
  <form class="controls" id="filters">
  <label>Fecha en Argentina<input type="date" name="date"></label>
  ${
    personal
      ? ""
      : `<label>Usuario del equipo<input name="actor" maxlength="20" autocomplete="off"></label>
    <label>Acción<select name="action"><option value="">Todas</option>${Object.entries(
      actions,
    )
      .filter(([id]) => id !== "admin" || role === "owner")
      .map(([id, title]) => `<option value="${id}">${title}</option>`)
      .join("")}</select></label>`
  }
  <button>Consultar actividad</button></form>
  <div id="entries" aria-live="polite"></div><button hidden id="older">Ver anteriores</button>`;
}

const when = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  dateStyle: "short",
  timeStyle: "medium",
});
export function entriesPage(entries) {
  return (
    entries
      .map(
        (
          e,
        ) => `<article class="entry"><small>${when.format(e.at)} · ${safe(e.actor)} · ${roles[e.role]}</small>
  <p><b>${safe(Object.hasOwn(actions, e.action) ? actions[e.action] : e.action)}</b> · ${safe(e.result)}${[
    e.target,
    e.detail,
    e.world,
  ]
    .filter(Boolean)
    .map((s) => " · " + safe(s))
    .join("")}</p>
  ${e.reason ? `<p>${safe(e.reason)}</p>` : ""}</article>`,
      )
      .join("") || '<p class="wait">No hay acciones para mostrar.</p>'
  );
}

export function simpleList(players, query = "") {
  const list = players.filter((p) =>
    p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return `<div class="directory">${list.map((p) => `<button data-who="${safe(p.name)}">${safe(p.name)} <small>${safe(civs[p.faction]?.[0] ?? "Sin facción")}</small></button>`).join("") || '<p class="wait">No hay jugadores para mostrar.</p>'}</div>`;
}

export function simpleSheet(more) {
  if (!more) return '<p class="wait">Buscando…</p>';
  const p = more.player;
  if (!p) return '<p class="wait">Esa cuenta ya no existe.</p>';
  return `<div class="sheetof"><header><h3>${safe(p.name)}</h3><small>${p.chief ? safe(p.chief.name) + " · " + safe(civs[p.chief.faction]?.[0] ?? "Sin facción") : "Sin caudillo"}</small><button data-close aria-label="Cerrar">✕</button></header></div>`;
}
