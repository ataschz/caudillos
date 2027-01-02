import { bale, JERKY } from "../../reglas/generos.js";
import {
  access,
  catchUp,
  column,
  roomFor,
  SUPPLY_CART,
} from "../../reglas/viveres.js";
import type { Army } from "./artilleria";
import { travel } from "./camino";
import type { World } from "./cruce";
import { position, remaining } from "./cruce-enganches";
import { jerkyBack } from "./generos";
import { rule } from "./motor";
import type { March, Player, Post, Town } from "./mundo";
import { appetite, leftover, salted } from "./provisiones";
import { add, count, spared, tidy } from "./unidades";

export interface Supplies {
  changedRoad?: number;
  delayedAt?: number;
  follow?: { id: number; dried: boolean };
  starved?: number[];
  surplus?: boolean;
}

export function supplyTrip(
  kind: March["kind"],
  load: Supplies
): Supplies | undefined {
  if (kind === "vuelta" && load.starved) {
    return { starved: load.starved };
  }
  if (kind === "abasto" && load.follow) {
    return { follow: load.follow };
  }
  if (kind === "comercio" && (load.surplus || load.follow)) {
    return { surplus: true };
  }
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
  if (m.trip.food === undefined) {
    return w.refuse(
      "Esa tropa come de tu pueblo, aunque salga con lo puesto. No necesita víveres."
    );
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
    rule,
    town,
    ms,
    (x, y) => {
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
    return w.refuse(
      "No la alcanzás a tiempo. La carreta necesita un camino a una legua o menos del pueblo y del encuentro."
    );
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
  if (Math.round(p.x) === cart.x && Math.round(p.y) === cart.y) {
    return;
  }
  if (cart.trip.delayedAt) {
    return "Una pelea demoró a la carreta.";
  }
  if ((m.trip.delayedAt ?? 0) >= cart.depart) {
    return "Una pelea demoró a la columna.";
  }
  if (!access(rule, Math.round(p.x), Math.round(p.y))) {
    return "La columna se alejó del camino.";
  }
  return "No coincidieron en el lugar del encuentro.";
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
  if (reason || !m || m.trip.food === undefined) {
    tell(
      `${reason ?? "Esa tropa come de su pueblo."} La carreta vuelve con lo que lleva.`
    );
    return;
  }
  // Food can save the hungry, never bring back those who already died.
  const fed = m.trip.offered ? w.prepare(m, now) : m;
  if (!column(fed)) {
    tell("Ya no queda tropa. La carreta vuelve con lo que lleva.");
    return;
  }
  const { left, fits } = space(fed, now, w.haste);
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
  fed.trip.light = undefined;
  const meat = dried ? given * rule(639, 4) : 0;
  // What they had left first, which may be of both kinds.
  fed.trip.dried = salted({ ...fed.trip, food: left }) + meat || undefined;
  fed.trip.food = left + (meat || given);
  fed.trip.fedAt = now;
  w.save(fed);
  tell(
    `La columna recibió ${given} de ${dried ? "tasajo" : "alimento"}. ${given < load ? `Vuelven ${load - given} al pueblo.` : "La carreta vuelve vacía."}`
  );
}

// Only count deaths from hunger, even if a fight follows the delivery.
export function recordHunger(m: March, fed: March) {
  if (m.trip.offered && count(fed.troops) < count(m.troops)) {
    const dead = spared(m.troops, fed.troops);
    const { starved } = m.trip;
    fed.trip.starved = tidy(starved ? add(dead, starved) : dead);
  }
}

// A full post keeps the excess in its chest for the next cart.
export function storeFood(post: Post, food = 0) {
  if (food <= 0) {
    return;
  }
  const stock = Math.min(food, Math.max(0, rule(55, post.kind, 3) - post.food));
  post.food += stock;
  post.chest[0] += food - stock;
  post.warned = 0;
}

// A host that asked for troops feeds them. Send their supplies back separately.
export function spareFood(trip: March["trip"]) {
  const meat = salted(trip);
  const bales = jerkyBack(meat);
  const fresh = Math.floor((trip.food ?? 0) - meat);
  if (!trip.offered && bales + fresh > 0) {
    return {
      loot: [fresh, 0, 0, 0, 0] as March["loot"],
      trip: { surplus: true, wares: bales ? bale(JERKY, bales) : undefined },
    };
  }
}
