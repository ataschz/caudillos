// The players of the last thirty days: the most active, those who stopped
// coming and the page of each one.
import {
  between,
  calendar,
  ceiling,
  civs,
  count,
  fmt,
  played,
  safe,
  share,
  shift,
  since,
  when,
} from "./graficos.js";
import { FIRST_MEDAL, isMedal, MEDALS } from "../../reglas/medallas.js";
import { FIRST_UNIT } from "../../reglas/unidades.js";
import { GOODS, WORKS } from "./nombres.js";

const DAY = 86_400_000,
  FEW = 20;
export const SPANS = [
  [1, "Hoy"],
  [7, "7 días"],
  [30, "30 días"],
];
/** The columns, with what they sort by. Totals do not depend on the span. */
const HEADS = [
  ["name", "Jugador"],
  ["days", "Días"],
  ["minutes", "Tiempo"],
  ["orders", "Órdenes"],
  ["battles", "Batallas"],
  ["towns", "Pueblos"],
  ["last", "Última vez"],
  ["born", "Desde"],
  ["link", "Llegó por"],
];

/** How many soldiers an army has. From FIRST_UNIT on it says how many of those
 * are of each unit, and they are not added twice. */
const headsOf = (troops) =>
  troops.slice(0, FIRST_UNIT).reduce((a, b) => a + b, 0);

/** What each one did in the last days, those who did not come left out. */
export function ranking(data, { span = 7, sort = "days", up = false, q = "" }) {
  const from = shift(data.today, 1 - span),
    text = q.trim().toLowerCase();
  const list = data.players
    .map((p) => {
      const mine = p.days.filter(([day]) => day >= from);
      return {
        ...p,
        history: p.days,
        days: mine.length,
        minutes: mine.reduce((n, [, m]) => n + m, 0),
        orders: mine.reduce((n, [, , o]) => n + o, 0),
      };
    })
    .filter((p) => p.days && p.name.toLowerCase().includes(text));
  const by = (a, b, key) =>
    typeof a[key] === "string"
      ? b[key].localeCompare(a[key], "es")
      : b[key] - a[key];
  return list.sort(
    (a, b) =>
      a.apart - b.apart ||
      (up ? -1 : 1) * by(a, b, sort) ||
      by(a, b, "minutes") ||
      by(a, b, "last"),
  );
}
/** Those who played a lot and have not been back for three days. */
export const gone = (data) =>
  data.players
    .map((p) => ({ ...p, minutes: p.days.reduce((n, [, m]) => n + m, 0) }))
    .filter(
      (p) =>
        !p.apart &&
        data.now - p.last >= 3 * DAY &&
        (p.days.length >= 3 || p.minutes >= 120),
    )
    .sort((a, b) => b.minutes - a.minutes);

/** The last thirty days of somebody in a few strokes. */
function strip(history, today) {
  const mine = new Map(history.map(([day, m]) => [day, m])),
    most = Math.max(30, ...mine.values());
  return `<svg class="strip" viewBox="0 0 90 20" aria-hidden="true">${Array.from(
    { length: 30 },
    (_, i) => {
      const m = mine.get(shift(today, i - 29)) ?? 0,
        h = m ? Math.max(3, (20 * m) / most) : 1;
      return `<rect x="${i * 3}" y="${20 - h}" width="2" height="${h}"${m ? "" : ' class="none"'}/>`;
    },
  ).join("")}</svg>`;
}

function row(p, data, open) {
  const nation = p.faction < 0 ? "Sin caudillo" : civs[p.faction][0],
    fights = p.battles
      ? `${fmt(p.battles)} · ${share(p.wins, p.battles)}`
      : "–",
    lands =
      p.towns + p.cities
        ? fmt(p.towns) +
          (p.cities ? ` + ${count(p.cities, "ciudad", "ciudades")}` : "")
        : "–";
  return `<tr${p.apart ? ' class="apart"' : ""}><td><div class="who"><i class="f${p.faction}"></i><div><button data-who="${safe(p.name)}" aria-expanded="${open}">${safe(p.name)}</button><small>${nation}${p.apart ? " · no suma" : ""}</small></div>${strip(p.history, data.today)}</div></td>
    <td>${fmt(p.days)}</td><td>${played(p.minutes)}</td><td>${fmt(p.orders)}</td><td>${fights}</td><td>${lands}</td><td>${since(data.now - p.last)}</td><td>${when(p.born)}</td><td>${p.link ? safe(p.link) : "–"}</td></tr>${open ? `<tr class="sheetrow"><td colspan="${HEADS.length}"><div id="ficha"></div></td></tr>` : ""}`;
}

/** The table alone, to write it again while somebody types. */
export function rankingTable(data, view) {
  const list = ranking(data, view),
    shown = view.all || view.q ? list : list.slice(0, FEW),
    // Somebody opened from elsewhere may be below or out of these days.
    here = shown.some((p) => p.name === view.who);
  if (!list.length)
    return `${view.who ? '<div id="ficha"></div>' : ""}<p class="wait">${view.q ? "Nadie con ese nombre jugó en estos días." : "Nadie jugó en estos días."}</p>`;
  return `${view.who && !here ? '<div id="ficha"></div>' : ""}<div class="sheet rank"><table><thead><tr>${HEADS.map(
    ([key, name]) =>
      `<th scope="col"${view.sort === key ? ` aria-sort="${view.up ? "ascending" : "descending"}"` : ""}><button data-sort="${key}">${name}</button></th>`,
  ).join("")}</tr></thead><tbody>${shown
    .map((p) => row(p, data, p.name === view.who))
    .join("")}</tbody></table></div>
    ${shown.length < list.length ? `<p><button data-all>Ver los ${fmt(list.length)}</button></p>` : ""}`;
}

export function playersPage(data, view) {
  const lost = gone(data);
  return `<h2>Los más activos</h2>
    <div class="tools"><div class="seg" role="group" aria-label="Período">${SPANS.map(
      ([n, name]) =>
        `<button data-span="${n}" aria-pressed="${view.span === n}">${name}</button>`,
    ).join(
      "",
    )}</div><input type="search" placeholder="Buscar jugador" aria-label="Buscar jugador" value="${safe(view.q)}"></div>
    <div id="rank">${rankingTable(data, view)}</div>
    <p class="note">Ordenados por días jugados y, a igual cantidad, por tiempo. El tiempo corre con el juego a la vista. Las barritas son los últimos 30 días. Batallas (con cuántas ganó) y pueblos son en total: las batallas anteriores al ${data.since ? when(data.since) : "día en que se empezó a contar"} salen de los partes que cada uno conservaba, hasta 40.</p>
    <h3>Dejaron de venir</h3>
    ${
      lost.length
        ? `<ul class="gone">${lost
            .slice(0, 12)
            .map(
              (p) =>
                `<li><i class="f${p.faction}"></i><div><button data-who="${safe(p.name)}">${safe(p.name)}</button><small>${count(p.days.length, "día", "días")} · ${played(p.minutes)}</small></div><span>${since(data.now - p.last)}</span></li>`,
            )
            .join("")}</ul>`
        : `<p class="wait">Nadie, por ahora.</p>`
    }
    <p class="note">Jugaron tres días o más de dos horas en los últimos 30 días y hace tres días o más que no entran.${lost.length > 12 ? ` Son ${fmt(lost.length)}; acá van los 12 que más jugaron.` : ""}</p>`;
}

const plural = (n) => count(n, "nivel", "niveles");
/** The medal of who gives a hand, and which one. Everybody sees it next to their
 * name. */
function medal(p) {
  const none = p.medal === null,
    kind = isMedal(p.medalKind) ? p.medalKind : FIRST_MEDAL;
  return `<form class="medal"><label class="kind">Medalla<select name="kind">${Object.entries(
    MEDALS,
  )
    .map(
      ([key, name]) =>
        `<option value="${key}"${key === kind ? " selected" : ""}>${name}</option>`,
    )
    .join(
      "",
    )}</select></label><label>Qué hizo<input name="merit" maxlength="80" autocomplete="off" placeholder="hizo la interfaz del juego" value="${safe(p.medal ?? "")}"></label><button>${none ? "Dar la medalla" : "Cambiar la medalla"}</button>${none ? "" : `<button type="button" data-medal="quitar">Sacar la medalla</button>`}</form>
    <p class="note">${none ? "No tiene medalla." : `Todos leen: «${MEDALS[kind]}${p.medal && `: ${safe(p.medal)}`}».`} Es solo de honor y dura entre temporadas. El texto es opcional.</p>`;
}
/** The page of one player: when they came and what they have built. */
export function sheetPage(mine, more, data, owner = false) {
  if (!more) return `<p class="wait">Buscando…</p>`;
  if (!more.player) return `<p class="wait">Esa cuenta ya no existe.</p>`;
  const { player: p } = more,
    protectedRole = p.panelRole === "owner" || p.panelRole === "admin",
    editable = owner || !protectedRole,
    days = calendar(
      shift(data.today, -29),
      data.today,
      (mine?.days ?? []).map(([day, minutes, orders]) => ({
        day,
        minutes,
        orders,
      })),
      { minutes: 0, orders: 0 },
    ),
    top = ceiling(Math.max(...days.map((d) => d.minutes))),
    total = days.reduce((n, d) => n + d.minutes, 0),
    came = days.filter((d) => d.minutes).length;
  return `<div class="sheetof"><header><h3>${safe(p.name)}</h3><small>${p.chief ? `${safe(p.chief.name)}, ${civs[p.chief.faction]?.[0] ?? ""}` : "Todavía no creó su caudillo"}</small>
      ${p.staff || !editable ? "" : `<button data-apart="${p.apart ? "contar" : "apartar"}">${p.apart ? "Contar esta cuenta" : "No contar esta cuenta"}</button>`}${owner && !protectedRole ? `<button data-admin="${p.admin ? "quitar" : "dar"}">${p.admin ? "Retirar permiso de anuncios" : "Permitir anuncios"}</button>` : ""}<button data-close aria-label="Cerrar">✕</button></header>
    ${p.staff ? `<p class="note">Cuenta excluida de las estadísticas.</p>` : p.apart ? `<p class="note">Es una cuenta de prueba: no suma en ningún número.</p>` : ""}
    ${p.admin || protectedRole ? `<p class="note">Puede escribir @todos o @all para llamar a todos donde esté.</p>` : ""}
    ${!editable || p.medal === undefined ? "" : medal(p)}
    <p>${mine ? `Juega desde el ${when(mine.born)}, hace ${count(between(mine.born, data.today), "día", "días")}. En los últimos 30 días entró ${came} y jugó ${played(total)}${came ? `, ${played(Math.round(total / came))} por día` : ""}.` : "No jugó en los últimos 30 días."}</p>
    ${
      mine
        ? `<div class="mini" role="img" aria-label="Minutos por día">${days
            .map(
              (d) =>
                `<div data-tip="${when(d.day)}\n${d.minutes ? `${played(d.minutes)}, ${count(d.orders, "orden", "órdenes")}` : "no entró"}"><i style="height:${(100 * d.minutes) / top}%"></i></div>`,
            )
            .join(
              "",
            )}</div><div class="dates"><span>${when(days[0].day)}</span><span>hasta ${played(top)} por día</span><span>hoy</span></div>`
        : ""
    }
    ${
      p.towns.length
        ? `<div class="lands">${p.towns
            .map((t) => {
              const troops = headsOf(t.troops),
                levels = new Map();
              for (const [work, level] of t.works)
                levels.set(work, [...(levels.get(work) ?? []), level]);
              return `<article><h4>${safe(t.name)}</h4><small>${t.city ? "Ciudad tomada" : plural(t.works.reduce((n, [, l]) => n + l, 0)) + " de obra"} · ${fmt(t.people ?? 0)} en el pueblo${t.folk?.length ? `, ${fmt(t.folk[7])} hombres para reclutar` : ""} · ${fmt(troops)} en tropas</small>
                <p>${[...levels].map(([w, l]) => `${WORKS[w] ?? `Obra ${w}`} <b>${l.join(" y ")}</b>`).join(", ")}</p>
                <small>${t.res.map((n, r) => `${GOODS[r] ?? `Bien ${r}`} ${fmt(n)}`).join(" · ")}</small></article>`;
            })
            .join("")}</div>`
        : `<p>No tiene ningún pueblo.</p>`
    }</div>`;
}
