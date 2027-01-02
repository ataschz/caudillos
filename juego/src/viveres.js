import { FIRST_WARE, JERKY } from "../../reglas/generos.js";
import { catchUp, column, roomFor, SUPPLY_CART } from "../../reglas/viveres.js";
import { routeOf, whereabouts } from "./caminos.js";
import { safe } from "./game.js";
import { room } from "./mercado.js";
import { appetite } from "./provisiones.js";

// Keep only travel times while this column is on screen.
const estimates = new WeakMap();
function estimate(on, m, t, now) {
  const ms = on.cartMs(t);
  const key = [t.id, t.x, t.y, ms, on.weather, m.arrive, m.depart].join("/");
  let saved = estimates.get(m);
  if (saved?.key !== key || saved.ways !== on.ways || saved.route !== m.route) {
    saved = { key, ways: on.ways, route: m.route, rides: new Map() };
    estimates.set(m, saved);
  }
  if (saved.miss <= now) return;
  const { x, y, passed } = whereabouts(m, now);
  const fraction = (now - m.depart) / (m.arrive - m.depart);
  const route = [
    x,
    y,
    0,
    ...routeOf(m)
      .slice(passed)
      .map((v, n) =>
        n % 3 === 2 ? Math.round((v - 10000 * fraction) / (1 - fraction)) : v,
      ),
  ];
  const { rule } = on;
  const spot = catchUp(route, now, m.arrive, rule, t, ms, (a, b) => {
    const cell = a + "," + b;
    if (!saved.rides.has(cell)) {
      const way = on.ways([t.x, t.y], [a, b], { who: SUPPLY_CART });
      saved.rides.set(
        cell,
        way.route.length && !way.isLost
          ? { ms: on.seconds(t, way) * 1000, way: null }
          : undefined,
      );
    }
    return saved.rides.get(cell);
  });
  if (!spot) {
    saved.miss = now;
    return;
  }
  const {
    dried,
    mules,
    each = appetite(rule, m.troops, m.montados, m.auxiliares),
    food = 0,
  } = m.viveres ?? {};
  const hours = ((spot.at - (m.comieron ?? m.depart)) * on.pace()) / 3600000;
  return {
    at: spot.at,
    fits: roomFor(
      rule,
      m.troops,
      { each, mules, dried },
      Math.max(0, food - hours * each),
    ),
  };
}

export function supplies(on, m) {
  const { draft, state, rule, cross } = on;
  if (
    !state.revision?.desde ||
    !column(m) ||
    m.viveres?.food === undefined ||
    m.arrive <= on.now ||
    m.depart > on.now
  )
    return "";
  const open = draft.reponer === m.id;
  const toggle = `<button class="quiet" data-reponer="${open ? 0 : m.id}">${open ? "Cerrar víveres" : "Mandar víveres"}</button>`;
  if (!open) return toggle;
  const t = state.towns.find((o) => o.id === Number(draft.desde)) ?? on.town;
  const dried = m.viveres?.dried;
  const kind = dried ? "tasajo" : "alimento";
  const max = Math.min(
    room(rule, t),
    Math.floor(on.has(t, dried ? FIRST_WARE + JERKY : 0)),
  );
  const siege = state.cercos?.find((s) => s.town === t.id);
  const spot = estimate(on, m, t, on.now);
  const stop =
    siege?.etapa === "alzado"
      ? "Ese pueblo se sublevó. Elegí otro."
      : siege?.cerrado
        ? "No salen víveres con el cerco cerrado. Elegí otro pueblo."
        : !spot
          ? "No la alcanzás a tiempo. El pueblo y el encuentro tienen que quedar a una legua o menos del camino."
          : !spot.fits
            ? "No le van a caber más víveres."
            : !max
              ? `Necesitás ${kind} y carretas libres en el mercado.`
              : "";
  const select = `<label><span>Desde</span><select name="desde" class="wide">${state.towns.map((o) => `<option value="${o.id}" ${o.id === t.id ? "selected" : ""}>${safe(o.name)}</option>`).join("")}</select></label>`;
  return `${toggle}<form class="army" data-form="viveres" data-march="${m.id}">${select}
  ${
    stop
      ? `<p class="why">${stop}</p>`
      : `<p>Al llegar en ${on.clock(spot.at)}, le van a caber unos ${spot.fits} de ${kind}. Lo que sobre vuelve al pueblo.</p>
  <label><span>${dried ? "Tasajo" : "Alimento"}</span><input type="number" inputmode="numeric" name="carga" required min="1" max="${max}" value="${Math.min(max, draft.carga ?? spot.fits)}"><small>de ${max}</small></label>
  ${cross.escort(t, "viveres", true)}
  <p>Si la columna se desvía o no coinciden, la carreta vuelve con lo que lleva.</p>
  <button class="go">Mandar víveres</button>`
  }</form>`;
}
