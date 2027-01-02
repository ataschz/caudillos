import { bale, JERKY } from "../../reglas/generos.js";
import { catchUp, column, roomFor, SUPPLY_CART } from "../../reglas/viveres.js";
import type { Army } from "./artilleria";
import { travel } from "./camino";
import type { World } from "./cruce";
import { position, remaining } from "./cruce-enganches";
import { rule } from "./motor";
import type { March, Player, Town } from "./mundo";
import { appetite, leftover } from "./provisiones";

export interface Supplies {
  changedRoad?: number;
  follow?: { id: number; dried: boolean };
}

export interface Market {
  cartPace: (
    player: Player,
    town: Town,
    now: number
  ) => { pace: number; weather: number };
  loadCart: (town: Town, n: number, dried: boolean) => void;
}

function space(m: March, now: number, haste: number) {
  const each = appetite(m.troops, m.trip);
  const left = leftover(m, now, haste) ?? 0;
  const fits = roomFor(rule, m.troops, { ...m.trip, each }, left);
  return { left, fits };
}

export function sendFood(
  w: World,
  player: Player,
  town: Town,
  order: Record<string, unknown>,
  now: number,
  troops: Army
) {
  const { food, march } = order;
  const m = typeof march === "number" ? w.marches().get(march) : undefined;
  if (
    !m ||
    m.owner !== player.id ||
    m.depart > now ||
    m.arrive <= now ||
    !column(m)
  ) {
    return w.refuse("Elegí una columna tuya en marcha.");
  }
  if (typeof food !== "number" || !Number.isSafeInteger(food) || food < 1) {
    return w.refuse("Elegí cuántos víveres mandar.");
  }
  const { pace, weather } = w.cartPace(player, town, now);
  const ms = (pace * weather * 1000) / w.haste;
  const spot = catchUp(
    remaining(m, now),
    now,
    m.arrive,
    (x, y) => rule(58, x, y),
    (x, y, until) => {
      if (Math.hypot(x - town.x, y - town.y) * ms * 0.5 > until - now) {
        return;
      }
      const goal = {
        kind: "abasto" as const,
        owner: player.id,
        x,
        y,
        troops,
        trip: {},
      };
      const way = travel([town.x, town.y], [x, y], {
        ...w.voyage(goal, now),
        who: SUPPLY_CART,
      });
      if (way.isLost || !way.route.length) {
        return;
      }
      const mud = w.mud(troops, false, 0, way);
      return { ms: way.cost * ms * mud, way: { route: way.route, mud } };
    }
  );
  if (!spot) {
    return w.refuse("No la alcanzás por camino antes de que llegue.");
  }
  if (!space(m, spot.at, w.haste).fits) {
    return w.refuse("A la columna no le van a caber más víveres.");
  }
  const dried = !!m.trip.dried;
  w.loadCart(town, food, dried);
  w.send(
    {
      owner: player.id,
      origin: town.id,
      fx: town.x,
      fy: town.y,
      x: spot.x,
      y: spot.y,
      kind: "abasto",
      hero: 0,
      play: 0,
      name: "tu columna",
      troops,
      loot: [dried ? 0 : food, 0, 0, 0, 0],
      trip: {
        follow: { id: m.id, dried },
        wares: dried ? bale(JERKY, food) : undefined,
      },
    },
    pace,
    now,
    { ...spot.way, lasts: spot.at - now }
  );
}

function missed(m: March | undefined, cart: March, now: number) {
  if (!m || m.owner !== cart.owner || !column(m) || m.arrive <= now) {
    return "La columna ya llegó o dejó de marchar.";
  }
  if ((m.trip.changedRoad ?? 0) >= cart.depart || cart.trip.changedRoad) {
    return "Cambió el camino.";
  }
  const p = position(m, now);
  if (!rule(58, Math.round(p.x), Math.round(p.y))) {
    return "La columna salió del camino.";
  }
  if (Math.round(p.x) !== cart.x || Math.round(p.y) !== cart.y) {
    return "No coincidieron en el lugar del encuentro.";
  }
}

// Always send the cart home, even when nothing fits or the column is gone.
export function deliverFood(w: World, cart: March, now: number) {
  const follow = cart.trip.follow;
  if (!follow) {
    return;
  }
  const m = w.marches().get(follow.id);
  const tell = (text: string) => w.report(cart.owner, now, text);
  const reason = missed(m, cart, now);
  if (reason || !m) {
    tell(`${reason} La carreta vuelve con lo que lleva.`);
    return;
  }
  const { left, fits } = space(m, now, w.haste);
  const { dried } = follow;
  const load = dried ? (cart.trip.wares?.[JERKY] ?? 0) : cart.loot[0];
  const given = Math.min(fits, load);
  if (!given) {
    tell(
      load
        ? "La columna ya no tiene lugar. La carga vuelve al pueblo."
        : "La carreta llegó sin víveres y vuelve al pueblo."
    );
    return;
  }
  if (dried && cart.trip.wares) {
    cart.trip.wares[JERKY] -= given;
  } else {
    cart.loot[0] -= given;
  }
  // Settle the food paid by the town before the column starts feeding itself.
  if (m.trip.food === undefined) {
    const player = w.player(m.owner);
    if (player) {
      w.hometown(player, m.origin, now);
    }
  }
  m.trip.food = left + given * (dried ? rule(639, 4) : 1);
  m.trip.fedAt = now;
  w.save(m);
  tell(
    `La columna recibió ${given} de ${dried ? "tasajo" : "alimento"}. ${given < load ? `Vuelven ${load - given} al pueblo.` : "La carreta vuelve vacía."}`
  );
}
