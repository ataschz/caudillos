// Everything that goes on and what is left of it, for all the towns at once, and
// the log of what began and ended. It only tells what the server already knows:
// nothing is ordered from here. See docs/registro.md.
import { raisedAt } from "../../reglas/mayores.js";
import { nextAt } from "./mayores.js";
import { craftName } from "./mejoras.js";
import { armOf } from "./unidades.js";

const BARRACKS = 7;

/** What a building makes one after the other, so that only the first goes on.
 * Works have their own turns: two at once, and not of the same place. */
export const lined = (t, kinds) =>
  t.jobs.filter((j) => kinds.includes(j.kind)).sort((a, b) => a.id - b.id);
/** When the last of an order is ready. */
export const endOf = (j) => j.done + (j.qty - 1) * j.each;
/** Batches of troops that a town trains at the same time. */
const rows = (t, kind) => (kind === "tropa" && raisedAt(t, BARRACKS) ? 2 : 1);
/** Whether something else of the same line has to end before. */
export const behind = (t, j) =>
  t.jobs.filter(
    (o) =>
      o.kind === j.kind &&
      o.id < j.id &&
      (j.kind !== "obra" || o.what === j.what),
  ).length >= rows(t, j.kind);
/** What raises a level of a building: its last ones have a list of their own. */
export const isWork = (j) => j.kind === "obra" || j.kind === "mayor";
/** The level that a work brings, after those of the same place before it. */
const levelOf = (t, { id = Infinity, kind, what }) =>
  kind === "mayor"
    ? nextAt(t, what)
    : t.levels[what] +
      1 +
      t.jobs.filter((o) => o.kind === "obra" && o.what === what && o.id < id)
        .length;
/** The things that go on now, for the number of the button. */
export const running = ({ marches, towns }) =>
  marches.length +
  towns.reduce(
    (n, t) => n + t.jobs.length + Number(!!t.espera && !t.espera.why),
    0,
  );

/** Where the log of a work or a march stands. What is not going on any more and
 * nobody closed was cut short. */
export function standing(entry, state, now) {
  if (entry.end !== undefined) return entry.cut ? "cortado" : "terminado";
  if (entry.start > now) return "espera";
  const alive =
    entry.group === "march"
      ? state.marches.some((m) => m.id === entry.id)
      : state.towns.some((t) => t.jobs.some((j) => j.id === entry.id));
  return alive ? "marcha" : "cortado";
}

const TRIPS = {
  abasto: ["Víveres", "a"],
  ataque: ["Ataque", "a"],
  comercio: ["Carretas", "a"],
  fundar: ["Colonos", "a"],
  guardia: ["A cuidar un paso", ""],
  mangrullo: ["A levantar", ""],
  cruce: ["Al cruce", ""],
  persecucion: ["Persecución", ""],
  puesto: ["A levantar", ""],
  refuerzo: ["Tropa", "a"],
  venta: ["Mercadería o ayuda", "a"],
  veta: ["Gente a trabajar", "a"],
};
/** What a march of the log was, and to where. */
export function tripName({ hero, to, troops, type }) {
  const [what, link] = TRIPS[type] ?? [
    troops || hero ? "Tropa de vuelta" : "De vuelta",
    "a",
  ];
  // Nobody has a name for a camp in the middle of the country.
  if (type === "persecucion" || !to)
    return type === "ataque" ? "Ataque a un campamento" : what;
  return [what, link, to].filter(Boolean).join(" ");
}

const TITLE = "En marcha";
/** The window. `on` gives what the board already knows how to draw. */
export function agenda(on) {
  const { clockTag, icons, plural, safe, tile, workTag } = on;
  let page = null, // where it is written, while it is open
    written = "", // and what it says, without the clocks
    failed = "";

  const row = ({ face, goes = "", name, notes, time }) => {
    const body = `${face}<span>${name}${notes
      .filter(Boolean)
      .map((n) => `<small>${n}</small>`)
      .join("")}</span>${time ?? ""}`;
    return goes
      ? `<button class="line" ${goes}>${body}</button>`
      : `<div class="line">${body}</div>`;
  };
  /** The next of an order of several, and what waits for its turn. */
  const turn = (t, j) =>
    behind(t, j)
      ? j.kind === "obra"
        ? "Arranca cuando termine el nivel anterior"
        : "En cola: sigue después de lo anterior"
      : j.qty > 1
        ? `${j.kind === "brecha" ? "La próxima queda cerrada" : "El próximo sale"} en ${clockTag(j.done)}`
        : "";
  const task = (t, j, notes = []) => {
    const [face, name] = on.making(t, j);
    return {
      at: endOf(j),
      face,
      name: isWork(j) ? `${name}, nivel ${levelOf(t, j)}` : name,
      notes: [...notes, turn(t, j), j.sola ? "Empezó sola" : ""],
      time: isWork(j) ? workTag(endOf(j)) : clockTag(endOf(j)),
    };
  };
  const soonest = (list) => list.sort((a, b) => a.at - b.at);
  const part = (title, rows) =>
    rows.length ? `<section><h2>${title}</h2>${rows.join("")}</section>` : "";

  /** What a building is making, in its own window. */
  function line(t, kinds) {
    const all = lined(t, kinds);
    return all.length
      ? `<section class="queue"><h3>En marcha acá</h3>${all.map((j) => row(task(t, j))).join("")}</section>`
      : "";
  }

  const place = (t) => `<b>${safe(t.name)}</b>`;
  const door = (t, site) => `data-town="${t.id}" data-place="${site}"`;
  function works({ towns }) {
    const rows = soonest(
      towns.flatMap((t) =>
        lined(t, ["obra", "mayor", "brecha", "mejora"]).map((j) => ({
          ...task(t, j, [place(t)]),
          goes: door(t, on.siteOf(j)),
        })),
      ),
    ).map(row);
    // The one that waits has no hour: it depends on the crew and on the goods.
    for (const t of towns)
      if (t.espera)
        rows.push(
          row({
            face: icons.wait,
            goes: door(t, t.espera.what),
            name: `${safe(on.titleOf(t, t.espera.what, t.espera.trade))}, nivel ${levelOf(t, t.espera)}`,
            notes: [
              place(t),
              t.espera.why
                ? `No pudo empezar. ${safe(t.espera.why)}`
                : "En espera: empieza sola cuando haya cuadrilla y recursos",
            ],
          }),
        );
    return part("Obras y mejoras", rows);
  }
  const makers = ({ towns }) =>
    part(
      "Tropa y talleres",
      soonest(
        towns.flatMap((t) =>
          lined(t, ["tropa", "lanza", "pieza", "chasqui"]).map((j) => ({
            ...task(t, j, [place(t)]),
            goes: door(t, on.siteOf(j)),
          })),
        ),
      ).map(row),
    );
  /** Loads that leave again and again, and those who are in bed. */
  const others = ({ convoys = [], towns }) =>
    part(
      "También en marcha",
      soonest([
        ...convoys.map((c) => {
          const [from, to] = [c.town, c.target].map((id) =>
            towns.find((t) => t.id === id),
          );
          return {
            at: c.at,
            face: tile("carreta"),
            goes: from && door(from, on.market),
            name: `Envío a ${safe(to?.name ?? "un pueblo que ya no es tuyo")}`,
            notes: [from && place(from), "Sale solo"],
            time: clockTag(c.at),
          };
        }),
        ...towns.flatMap((t) =>
          (t.beds ?? []).map((b) => ({
            at: b.until,
            face: tile("hospital"),
            name: plural(b.n, "herido se repone", "heridos se reponen"),
            notes: [place(t)],
            time: clockTag(b.until),
          })),
        ),
      ]).map(row),
    );

  const COUNTED = {
    chasqui: ["chasqui", "chasquis"],
    lanza: ["lanza", "lanzas"],
    pieza: ["cañón", "cañones"],
  };
  function told(e) {
    if (e.group === "march")
      return [tile(on.faceOf({ ...e, kind: e.type })), safe(tripName(e))];
    if (e.type === "obra" || e.type === "mayor")
      return [icons.work, `${safe(e.name ?? "Obra")}, nivel ${e.level}`];
    if (e.type === "brecha") return [icons.work, "Brechas de la muralla"];
    if (e.type === "mejora")
      return [tile("herreria"), `Mejora: ${craftName(e.what).toLowerCase()}`];
    const [one, many] = COUNTED[e.type] ?? on.soldiers(e.what);
    return [
      tile(
        { chasqui: "chasqui", lanza: "herreria", pieza: "canon" }[e.type] ??
          on.faceOf({
            troops: [2, 3, 4].map((k) => Number(k === armOf(e.what))),
          }),
      ),
      e.qty ? plural(e.qty, one, many) : many[0].toUpperCase() + many.slice(1),
    ];
  }
  function history(state) {
    const { registro } = state,
      now = on.now();
    if (!registro)
      return `<p role="status">${failed ? safe(failed) : "Buscando el registro…"}</p>`;
    const rows = registro
      .map((e) => ({ ...e, how: standing(e, state, now) }))
      .filter((e) => e.how !== "espera")
      .sort((a, b) => (b.end ?? b.start ?? 0) - (a.end ?? a.start ?? 0))
      .map((e) => {
        const [face, name] = told(e),
          march = e.group === "march",
          end = e.end && on.day(e.end);
        const finish = {
          cortado: `${march ? "No llegó" : "No se terminó"}${end ? `: ${end}` : ""}`,
          marcha: "Sigue en marcha",
          terminado: `${march ? "Llegó" : "Terminó"}: ${end}`,
        }[e.how];
        return row({
          face,
          name,
          notes: [
            e.place && `<b>${safe(e.place)}</b>`,
            `${e.start ? `${march ? "Salió" : e.sola ? "Empezó sola" : "Empezó"}: ${on.day(e.start)}. ` : ""}${finish}`,
          ],
        });
      });
    return rows.length
      ? rows.join("")
      : "<p>Todavía no hay nada. Desde ahora queda anotado lo que empieces y lo que termine.</p>";
  }
  function sheet() {
    const state = on.state(),
      now = [
        () => works(state),
        () => makers(state),
        on.traffic,
        () => others(state),
      ]
        .map((task) => on.attempt(task, ""))
        .join("");
    return `${now || "<p>No hay nada en marcha. Podés empezar una obra o entrenar tropa.</p>"}
      <section class="log"><h2>Registro</h2>${on.attempt(() => history(state), "")}</section>`;
  }

  const open = () => {
    const veil = page?.closest("#veil");
    return !!page?.isConnected && !veil?.hidden;
  };
  /** Written again with each piece of news, without taking the keyboard away. */
  function draw() {
    if (!open()) return;
    const all = [...page.querySelectorAll("button")],
      at = all.indexOf(document.activeElement);
    // The clocks go on by themselves. Writing the rest again for nothing could
    // take a row away from under a finger.
    const html = sheet(),
      text = html.replace(/>[^<]*<\/time>/g, "></time>");
    if (text === written) return;
    written = text;
    page.innerHTML = html;
    if (at >= 0)
      page.querySelectorAll("button")[at]?.focus({ preventScroll: true });
  }
  return {
    draw,
    line,
    sheet,
    /** Whether the log is on screen, and has to come with each look. */
    get open() {
      return open();
    },
    async show() {
      failed = written = "";
      on.modal(TITLE, "enmarcha", "<div></div>");
      page = document.querySelector("#dialog.enmarcha > div");
      page.onclick = (e) => {
        const found = e.target.closest("[data-place], [data-go]");
        if (!found) return;
        on.close();
        on.visit(found.dataset);
      };
      draw();
      try {
        await on.ask();
      } catch (err) {
        failed = err.message;
        draw();
      }
    },
  };
}
