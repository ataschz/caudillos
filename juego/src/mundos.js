// The worlds one can play in. The server says which there are, how fast they go
// and since when people may enter; this browser remembers the last one it was
// in. Each world has its own towns, faction, chat and moment of history.
import { dateOf } from "./cronica.js";
import { civs } from "./game.js";

const KEY = "caudillos-mundo";
/** The one that whoever does not say which means. */
export const MAIN = "uno";

export const isOpen = ({ opens }, now = Date.now()) =>
  opens !== null && opens <= now;
/** The world to go to, or nothing if somebody still has to choose. */
export function chosen(worlds, kept, now) {
  const open = worlds.filter((w) => isOpen(w, now));
  return open.length > 1
    ? (open.find((w) => w.id === kept) ?? null)
    : (open[0] ?? null);
}
export function kept() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
export function keep(id) {
  try {
    localStorage.setItem(KEY, id);
  } catch {}
}
/** The world of a notice somebody touched. It leaves the address. */
export function asked() {
  const url = new URL(location.href),
    id = url.searchParams.get("mundo");
  if (!id) return null;
  url.searchParams.delete("mundo");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  keep(id);
  return id;
}
/** Where a world keeps its own things, new in every season. The first one uses
 * the names from when there was no other. */
export const shelf = (id, store = () => localStorage, season = 1) => {
  const mark = id === MAIN ? "" : `-${id}`;
  const name = (key) => key + (season > 1 ? `-${id}-t${season}` : mark);
  return {
    getItem: (key) => store().getItem(name(key)),
    setItem: (key, value) => store().setItem(name(key), value),
  };
};

const ORDER =
  "primera segunda tercera cuarta quinta sexta séptima octava novena décima".split(
    " ",
  );
/** "segunda temporada", in the middle of a sentence. */
export const seasonName = (n) =>
  ORDER[n - 1] ? `${ORDER[n - 1]} temporada` : `temporada ${n}`;
/** Whether the faction is chosen when arriving. In the first season of the first
 * world it is the one of the account. */
export const elective = ({ id, season = 1 }) => id !== MAIN || season > 1;
/** Whether one may begin close to their faction: in the same seasons. */
export const gathers = elective;

const PLACES = ["primer", "segund", "tercer", "cuart", "quint"];
const FAST = ["", "Velocidad normal", "El doble de rápido"];
const speed = (haste) => FAST[haste] ?? `${haste} veces más rápido`;
const fmt = (n) => n.toLocaleString("es-AR");
const many = (n, one, more) => `${fmt(n)} ${n === 1 ? one : more}`;
const upper = (text) => text[0].toUpperCase() + text.slice(1);
/** "sábado 3 de enero, 21:00", in the time of whoever reads it. */
export const opening = (at) =>
  new Date(at)
    .toLocaleString("es-AR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
    // Some browsers put a comma after the day of the week.
    .replace(/^(\S+),/, "$1");

/** How many caudillos a faction has, beside the others: `sizes` has them all, and
 * the bar is as long as its part of the biggest. */
export function factionSize(sizes, faction) {
  const n = sizes?.[faction];
  if (n === undefined) return "";
  const [most, least] = [Math.max(...sizes), Math.min(...sizes)],
    alone = (v) => sizes.filter((o) => o === v).length === 1,
    rank =
      n === most && alone(n)
        ? ", la más grande"
        : n === least && alone(n)
          ? ", la más chica"
          : "";
  return `<span class="size"><i><i style="width:${most ? Math.round((n / most) * 100) : 0}%"></i></i>${n ? many(n, "caudillo", "caudillos") : "Nadie todavía"}${rank}</span>`;
}

/** What comes after a season, and what goes on to the next one. */
export const nextSeason = (at) =>
  `La próxima temporada empieza el ${opening(at)}. Conservás tu cuenta, tu caudillo, tus mensajes privados y un recuerdo de esta partida. Los pueblos y la tropa no pasan, y la facción se vuelve a elegir.`;

/** What somebody took from a season, in a line. */
export function keepsake(k, worlds) {
  const { cities, faction, hero, place, points, season, towns, world } = k,
    name = worlds.find((w) => w.id === world)?.name ?? "Otro mundo",
    // "Liga del Interior" is the only one that is not "los".
    ending = faction === 1 ? "a" : "os",
    held = [
      towns && many(towns, "pueblo", "pueblos"),
      cities && many(cities, "ciudad histórica", "ciudades históricas"),
    ].filter(Boolean);
  return [
    `${name}, ${seasonName(season)}.`,
    `${civs[faction][0]}${place ? `, ${PLACES[place - 1]}${ending}` : ""}.`,
    `${points ? `Diste ${many(points, "punto", "puntos")}` : "No diste puntos"} y terminaste con ${held.join(" y ")}.`,
    hero ? "Fuiste de los tres que más le dieron a la facción ganadora." : "",
  ]
    .filter(Boolean)
    .join(" ");
}
/** The first time in a season that is not the first: what happened, and what
 * they keep from the one before. */
export function welcome({ id, name, season }, keepsakes, worlds) {
  const last = keepsakes.find((k) => k.world === id && k.season === season - 1);
  return `<p>El mapa volvió a 1810 y todos arrancan de nuevo, sin pueblos ni tropa. Tu caudillo es el mismo.</p>
    ${last ? `<h2>Lo que te llevaste de la anterior</h2><p>${keepsake(last, worlds)}</p>` : ""}
    <p>Elegí tu facción para esta temporada y fundá tu primer pueblo. Una vez fundado, no se puede cambiar.</p>
    <button class="primary" id="begin">Elegir facción y fundar</button>`;
}

/** One world to choose. `sign` is how it goes, if it is open and answered. */
export function door(world, { sign, rule, emblem, here, now, shield }) {
  const { haste, id, name, opens, season = 1 } = world,
    // The days people live, which in a fast world are fewer than its season.
    lasts = Math.round(rule(73) / haste);
  const open = isOpen(world, now) || !!sign;
  const over = sign && sign.day >= rule(73);
  const lines = open
    ? sign
      ? [
          over
            ? `La temporada terminó. La próxima empieza el ${opening(sign.next)}.`
            : `Día ${Math.min(lasts, Math.floor(sign.day / haste) + 1)} de ${lasts}. Van por ${dateOf(rule(70, sign.day))}.`,
          `${many(sign.people, "caudillo", "caudillos")}, ${fmt(sign.online)} en línea.`,
        ]
      : ["No responde. Probá de nuevo en un rato."]
    : [
        opens === null ? "Abre pronto." : `Abre el ${opening(opens)}.`,
        `Dura ${lasts} días.`,
      ];
  const mine = sign && sign.mine !== null && sign.mine !== undefined;
  return `<li${here ? ' aria-current="true"' : ""}>
    <div><h3>${name}</h3><small>${season > 1 ? `${upper(seasonName(season))}. ` : ""}${speed(haste)}</small></div>
    <p>${lines.join("<br>")}</p>
    ${mine ? `<p class="mine">${shield(sign.mine, emblem)}${civs[sign.mine][0]}</p>` : ""}
    ${sign ? `<button data-world="${id}"${mine || here ? ' class="primary"' : ""}>${here ? "Seguir acá" : "Entrar"}</button>` : ""}
  </li>`;
}
export const doors = (worlds, signs, rest) =>
  `<p>Cada mundo tiene sus pueblos, su historia y su charla. Tu cuenta y tu caudillo sirven en todos, y en cada uno podés elegir otra facción.</p>
  <ul class="doors">${worlds
    .map((w) =>
      door(w, {
        ...rest,
        here: w.id === rest.here,
        sign: signs.find((s) => s.id === w.id),
      }),
    )
    .join("")}</ul>`;
