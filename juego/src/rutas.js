// By which way somebody goes: up to three to choose from, with what each one
// takes, pays and crosses, where to go by, and what to do if it is closed. The
// server finds the same way again, so only the choice is sent. What was chosen
// for a destination is there the next time. It stays in this device.
import { bookLink } from "./ayuda.js";
import { ANYWHERE, along, crossings, reached, stops, wild } from "./caminos.js";
import { safe } from "./game.js";

const KEY = "caudillos-rutas",
  MOST = 40,
  NEAR = 3;
export const MODES = {
  corta: "La más corta",
  barata: "La que menos paga",
  aliada: "Por tierra de aliados",
};
const SHUT = {
  otra: "Toman otro, o vuelven",
  esperar: "Esperan hasta que abran",
  volver: "Vuelven",
};

const read = (store) => {
  try {
    const kept = JSON.parse(store().getItem(KEY));
    return new Map(Array.isArray(kept) ? kept : []);
  } catch {
    return new Map();
  }
};
const list = (names) => names.join(", ").replace(/, ([^,]*)$/, " y $1");

/** Places with a name that are not much out of the way, in order. */
export function onTheWay(from, to, cities) {
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    whole = far(from, to);
  return [...cities, ...stops]
    .map((s) => ({ s, go: far(from, s), rest: far(s, to) }))
    .filter(
      ({ go, rest }) => go > 0 && rest > 0 && go + rest < whole * 1.35 + 12,
    )
    .sort((a, b) => a.go - a.rest - (b.go - b.rest))
    .map(({ s }) => s);
}

/** What a report says of those who did not get there. */
export function strayed({ ill, kind, lost }) {
  if (kind !== "rezagados") return "";
  return `<p>${[
    ill &&
      `${ill === 1 ? "1 se enfermó y lo llevan" : `${ill} se enfermaron y los llevan`} al hospital de tu pueblo`,
    lost &&
      `${lost === 1 ? "1 se perdió y vuelve solo" : `${lost} se perdieron y vuelven solos`}`,
  ]
    .filter(Boolean)
    .join(". ")}. Por el camino no se pierde nadie.</p>`;
}

/** Only so many places can be kept off at once: those next to where they are
 * going, as in servidor/src/rutas.ts. */
const nearest = (spots, { x, y }) =>
  spots
    .map((spot) => ({ far: Math.hypot(spot[0] - x, spot[1] - y), spot }))
    .sort(
      (a, b) => a.far - b.far || a.spot[0] - b.spot[0] || a.spot[1] - b.spot[1],
    )
    .slice(0, 300)
    .map(({ spot }) => spot);

/** The places to go by with one more, in the order in which they get to them. */
export const through = (route, por, spot) =>
  [...por, spot].sort((a, b) => along(route, a) - along(route, b));

/** What a report says of carts that leave on their own, and of a way that could
 * not be done. */
export function rerouted(r, { name, span }) {
  const place = (spot) => safe(name(...spot) || spot.join(", "));
  const why = {
    oro: "No les alcanzó el oro para el peaje",
    peaje: "Les pedían peaje",
  }[r.why];
  if (r.kind === "desvio")
    return `<p>${why ?? `${safe(r.user)} no los dejó pasar`}. Fueron por otro camino, sin pasar por ${list(r.por.map(place))}.</p>`;
  if (r.kind === "cerrado" && why)
    return `<p>${why} a ${safe(r.user)}, y no había otro camino.</p>`;
  if (r.kind === "demora" && r.cause !== undefined)
    return `<p>${r.cause ? `${safe(r.cause)} ` : ""}Lo intenta de nuevo en la próxima vuelta. Si no querés esperar, cancelalo en el mercado.</p>`;
  if (r.kind === "demora")
    return `<p>Tarda más que las ${r.every} horas entre un envío y el otro. Cada uno va a salir recién cuando el anterior termine el viaje. Si querés, programalo más espaciado.</p>`;
  if (r.kind === "envios")
    return `<p>Ahora los ríos grandes se cruzan solo por un paso, y a campo abierto las carretas van más lento. Así quedan:</p>${r.lista
      .map(
        ({ every, from, lasts, late, over, to }) =>
          `<div class="line"><span>De ${safe(from)} a ${safe(to)}<small>${over.length ? `Cruza por ${list([...new Set(over.map(place))])}` : "No cruza ningún río grande"}</small>${late ? `<small class="why">Tarda más que las ${every} horas que elegiste: cada uno sale cuando el anterior termina el viaje.</small>` : ""}</span><b>${span(lasts / 1000)}</b></div>`,
      )
      .join("")}<p>${bookLink("caminos", "Más en la cartilla")}</p>`;
  return "";
}

export function routes(on, store = () => localStorage) {
  const kept = read(store);
  const key = ({ t, x, y }) => `${t.id}:${x},${y}`;
  /** What was chosen for a destination, now or the last time. */
  const chosen = (trip) => {
    const { ruta } = on.draft;
    return ruta?.key === key(trip) ? ruta : (kept.get(key(trip)) ?? {});
  };
  const change = (more) => {
    const trip = on.trip();
    if (!trip) return;
    on.draft.ruta = { ...chosen(trip), ...more, key: key(trip) };
  };

  /** What the search of a way needs, for somebody who goes to a place. */
  const voyage = (trip, { modo = "corta", por = [] } = chosen(trip)) => ({
    // Nobody keeps off the places that they were told to go by.
    around: on
      .avoided(trip, modo === "barata")
      .filter(([x, y]) => !por.some(([a, b]) => a === x && b === y)),
    shy: modo === "aliada" ? nearest(on.strangers(), trip) : [],
    via: por,
    who: on.revised() ? trip.who : ANYWHERE,
  });

  /** What there is to say about a way: whom it meets and what it crosses. */
  function told(trip, way) {
    const rule = on.rule,
      met = on
        .barriers(trip.trade)
        .filter(
          (p) =>
            !(p.x === trip.x && p.y === trip.y) &&
            reached(rule, way, p.x, p.y) >= 0,
        );
    const near = new Map();
    for (const [x, y, name] of on.neighbours())
      for (let n = 0; n < way.route.length; n += 3)
        if (
          Math.max(
            Math.abs(way.route[n] - x),
            Math.abs(way.route[n + 1] - y),
          ) <= NEAR
        ) {
          near.set(name, n);
          break;
        }
    return {
      met,
      near: [...near].sort((a, b) => a[1] - b[1]).map(([name]) => name),
      over: crossings(rule, way),
      out: wild(rule, way),
    };
  }
  /** The ways that really differ, the chosen one among them. */
  function options(trip) {
    const now = chosen(trip),
      modes = [
        "corta",
        ...(on.barriers(trip.trade).length ? ["barata"] : []),
        ...(on.mates().size ? ["aliada"] : []),
      ],
      seen = new Map();
    for (const modo of modes) {
      const way = on.find(trip, voyage(trip, { ...now, modo })),
        cells = way.route.filter((_, n) => n % 3 < 2).join();
      if (!seen.has(cells) || modo === (now.modo ?? "corta"))
        seen.set(cells, { modo, way });
    }
    return [...seen.values()].slice(0, on.rule(607));
  }

  const paid = (met, trade) => {
    const fees = met.filter((p) => p.asks > 0).slice(0, on.rule(60, 5));
    return fees.length
      ? `Paga ${list(fees.map((p) => on.toll(p.asks, trade)))}`
      : "Sin peajes";
  };
  const few = (names) =>
    names.length > 3
      ? `${names.slice(0, 3).join(", ")} y ${names.length - 3} más`
      : list(names);
  /** Soldiers who will not get there, in words. It is drawn by lot, so this is
   * what usually happens. */
  function lost({ men = 0 }, out, seconds) {
    const likely = on.rule(604, men, (seconds * out * on.pace()) / 3600),
      n = Math.round(likely);
    if (!n && men > 1 && likely >= 0.01)
      return `En ese tramo puede quedar atrás 1 soldado: pasa ${Math.round(likely * 100)} de cada 100 veces.`;
    return n && men > 1
      ? `En ese tramo se ${n === 1 ? "queda atrás 1 soldado" : `quedan atrás unos ${n} soldados`}, entre enfermos y perdidos.`
      : "";
  }

  function picker(trip, now) {
    const por = now.por ?? [],
      named = (spot) => on.name(spot[0], spot[1]) || `${spot[0]}, ${spot[1]}`,
      all = onTheWay(
        [trip.t.x, trip.t.y],
        [trip.x, trip.y],
        on.cities(),
      ).filter(([x, y]) => !por.some(([a, b]) => a === x && b === y));
    return `<div class="vias">${por
      .map(
        (spot, n) =>
          `<button type="button" class="quiet" data-via="${n}" aria-label="No pasar por ${safe(named(spot))}">${safe(named(spot))} ×</button>`,
      )
      .join("")}${
      por.length < on.rule(606) && all.length
        ? `<select name="via" aria-label="Pasar por"><option value="">${por.length ? "Y por…" : "Pasar por…"}</option>${all
            .map(
              ([x, y, kind, name]) =>
                `<option value="${x},${y}">${safe(name ?? kind)}</option>`,
            )
            .join("")}</select>`
        : ""
    }</div>`;
  }

  /** The ways to get there, for the form on screen. */
  function chooser() {
    const trip = on.trip();
    // Nobody chose the way until the revision.
    if (!trip || trip.free || !on.revised()) return "";
    const now = chosen(trip),
      modo = now.modo ?? "corta",
      found = options(trip),
      // One of the choices may be the same way today.
      mine = found.find((o) => o.modo === modo) ?? found[0];
    const rows = found.map(({ modo: id, way }) => {
      const { met, near, over, out } = told(trip, way),
        seconds = on.seconds(trip, way),
        details = [
          paid(met, trip.trade),
          over.length &&
            `Cruza ${few([...new Set(over.map((s) => s[4] || s[3]))])}`,
          near.length && `Cerca de ${few(near)}`,
          out > 0.05 && `${Math.round(out * 100)} % fuera del camino`,
        ].filter(Boolean);
      return {
        id,
        over,
        out,
        seconds,
        html: `<label><input type="radio" name="modo" value="${id}" ${id === mine.modo ? "checked" : ""}><span><b>${MODES[id]}<time>${on.span(seconds)}</time></b><small>${safe(details.join(". "))}.</small></span></label>`,
      };
    });
    const taken = rows[found.indexOf(mine)],
      passes = taken.over.map((s) => s[3]);
    const title = passes.length
      ? `Van por ${few(passes)}`
      : taken.out > 0.5
        ? "Van campo traviesa"
        : "Van por el camino";
    const open = on.draft.ruta?.key === key(trip) || rows.length > 1;
    return `<details class="pass route" ${open ? "open" : ""}><summary>${safe(title)}</summary>
      <fieldset class="lanes"><legend>Por dónde</legend>${rows.map((r) => r.html).join("")}</fieldset>
      ${picker(trip, now)}
      <label class="shut"><span>Si les cierran el paso</span><select name="cierre">${Object.entries(
        SHUT,
      )
        .map(
          ([id, text]) =>
            `<option value="${id}" ${id === (now.cierre ?? "otra") ? "selected" : ""}>${text}</option>`,
        )
        .join("")}</select></label>
      ${lost(trip, taken.out, taken.seconds) && `<p class="why">${lost(trip, taken.out, taken.seconds)}</p>`}
      <p>${bookLink("caminos", "Más en la cartilla")}</p></details>`;
  }

  return {
    chooser,
    chosen,
    voyage,
    /** One of the fields of the form. Says whether it was one of these. */
    write(name, value) {
      if (name === "modo" || name === "cierre") change({ [name]: value });
      else if (name === "via") {
        const spot = value.split(",").map(Number);
        const trip = on.trip();
        if (value && trip) change({ por: [...(chosen(trip).por ?? []), spot] });
      } else return false;
      return true;
    },
    /** Takes away one of the places to go by. */
    drop(n) {
      const trip = on.trip();
      if (trip)
        change({ por: (chosen(trip).por ?? []).filter((_, k) => k !== n) });
    },
    /** What goes with the order, and how to keep it once it was accepted. */
    take() {
      const trip = on.trip();
      if (!trip || trip.free || !on.revised()) return;
      const { cierre, modo, por } = chosen(trip),
        ruta = {
          ...(modo && modo !== "corta" && { modo }),
          ...(cierre && cierre !== "otra" && { cierre }),
          ...(por?.length && { por }),
        },
        id = key(trip);
      return {
        ruta,
        keep() {
          if (!kept.has(id) && !Object.keys(ruta).length) return;
          kept.delete(id);
          if (Object.keys(ruta).length) kept.set(id, ruta);
          for (const old of [...kept.keys()].slice(0, -MOST)) kept.delete(old);
          try {
            store().setItem(KEY, JSON.stringify([...kept]));
          } catch {
            // It lasts until the game is closed.
          }
        },
      };
    },
  };
}
