import { intercept } from "../../reglas/alcance.js";
import { FIXED } from "../../reglas/lugares.js";
import { type Army, army, barrage, GUNS, kept, teams } from "./artilleria";
import { portions, together } from "./auxilio";
import { type Trip, travel, type Voyage } from "./camino";
import { Guards, type Mail, type MailWorld } from "./cruce-chasquis";
import { delay, position, remaining } from "./cruce-enganches";
import { bringHerd, type Drove, lendMules } from "./establo";
import { credit } from "./generos";
import { walkers } from "./montados";
import { type Allied, reckon, rule, type Troops, withMore } from "./motor";
import type { March, Player, Post, Town } from "./mundo";
import { type Eye, sees } from "./niebla";
import { headcount } from "./poblacion";
import { appetite, outfit } from "./provisiones";
import { readWay } from "./rutas";
import { type Hurt, rescued } from "./salud";
import {
  add,
  count,
  creedOf,
  drawn,
  fighters,
  firearms,
  herded,
  less,
  sum,
  unitsOf,
} from "./unidades";
import {
  deliverFood,
  type Market,
  type Supplies,
  sendFood,
  storeFood,
} from "./viveres";

const HOUR = 3_600_000;
const cart = (m: March) => ["venta", "comercio", "abasto"].includes(m.kind);
const armed = (m: March) =>
  sum(m.troops.slice(0, 3)) + m.hero + m.troops[GUNS] + (m.trip.allied ?? 0);
/** Since there are units, lancers ride too. */
const riders = (m: March) =>
  count(fighters(m.troops)) -
  walkers(m.troops, m.trip.mounts) +
  (m.trip.allied ?? 0);
/** A column can only chase when enough of it rides: a stray lancer does not. */
export const chases = (group: March[], attack: March) =>
  sum(group.map(riders)) >= armed(attack) * rule(688);
const civilians = (m: March) => m.trip.camp?.folk ?? m.trip.crew;
const canFight = (m: March) => armed(m) || civilians(m) || m.troops[3];

// Count only those who can fight, with guns at their usual value.
const force = (m: March) =>
  armed(m) +
  (rule(317) - 1) * m.troops[GUNS] +
  headcount(civilians(m) ?? []) +
  m.troops[3];

function capacity(winner: March) {
  let free =
    sum(winner.troops.slice(0, 3).map((n, i) => n * rule(11, i + 2))) +
    winner.hero * rule(11, 4);
  return (n: number) => {
    const amount = Math.min(Math.floor(n), free);
    free -= amount;
    return amount;
  };
}

type Order = Record<string, unknown>;
export interface Orders extends Mail, Supplies {
  bounty?: { goods: number[]; horses: number; mules: number };
  cut?: { id: number; raid: boolean; warn?: number };
  delays?: number;
  fedAt?: number;
  flee?: boolean;
  fromPost?: number;
  guard?: boolean;
  raids?: number[];
  rifles?: number;
  seized?: { horses: number; mules: number };
  sorties?: string[];
  spoils?: number[];
}
export interface World extends MailWorld, Market {
  ally: (id: string, n?: number) => Allied | undefined;
  back: (a: Player, m: March, now: number) => void;
  bandit: (id: string, x: number, y: number, now: number) => void;
  camped: (t: Town) => number[];
  cart: (
    a: Player,
    from: March,
    town: Town,
    load: { loot: March["loot"]; trip: Drove },
    now: number
  ) => void;
  challenge: (a: Player, b: Player, now: number) => void;
  cut: (m: March, left: Troops) => void;
  eyes: (owner: string, now: number) => Eye[];
  fallen: (
    a: Player,
    m: March,
    losses: number[],
    won: boolean,
    now: number
  ) => { hurt?: Hurt; loose?: Hurt; saved: number[] };
  farewell: (m: March, n: number, now: number) => void;
  home: (a: Player, m: March, now: number) => void;
  hometown: (a: Player, origin: number, now: number) => Town | undefined;
  isBesieged: (town: Town) => boolean;
  leave: (
    a: Player,
    t: Town,
    hero: boolean,
    party: boolean,
    now: number
  ) => void;
  mud: (troops: Army, hero: boolean, mounts: number, way: Trip) => number;
  muster: (
    a: Player,
    t: Town,
    order: Order,
    now: number
  ) => { troops: Army; party: boolean };
  pace: (
    a: Player,
    t: Pick<Town, "x" | "y">,
    troops: Army,
    hero: boolean,
    mounts: number,
    now: number
  ) => number;
  pact: (a: string, b: string) => boolean;
  picked: (town: Town, order: { troops: unknown }) => Army;
  prepare: (m: March, now: number) => March;
  ration: (p: Post) => void;
  saddle: (town: Town, troops: Army, n: unknown) => number;
  save: (m: March) => void;
  saveTown: (t: Town) => void;
  send: (
    m: Omit<March, "id" | "arrive" | "depart" | "foeplay">,
    pace: number,
    now: number,
    way: { route: number[]; lasts: number; mud: number }
  ) => number;
  spare: (town: Town, troops: Army) => unknown;
  station: (id: number, owner: string, now: number) => Post | undefined;
  voyage: (
    m: Pick<March, "owner" | "kind" | "x" | "y" | "trip" | "troops">,
    now: number
  ) => Voyage;
  wounded: (a: Player, m: March, now: number) => void;
}
export class Crossings {
  readonly guards: Guards;
  private readonly w: World;
  constructor(world: World) {
    this.w = world;
    this.guards = new Guards(world);
  }
  herd(trip?: Orders & { horses?: number; mules?: number }) {
    return {
      horses: (trip?.horses ?? 0) + (trip?.seized?.horses ?? 0),
      mules: (trip?.mules ?? 0) + (trip?.seized?.mules ?? 0),
    };
  }
  carried(trip?: Orders) {
    if (!trip) {
      return;
    }
    const {
      cut,
      flee,
      fromPost,
      guard,
      seized,
      rifles,
      spoils,
      bounty,
      delays,
      sorties,
      raids,
    } = trip;
    return {
      cut,
      flee,
      fromPost,
      guard,
      seized,
      rifles,
      spoils,
      bounty,
      delays,
      sorties,
      raids,
    };
  }
  label(trip: Orders) {
    return trip.cut && (trip.cut.raid ? "hostigar" : "pelear");
  }
  due() {
    let first: { id: number; t: number } | undefined;
    for (const { id, trip } of this.w.marches().values()) {
      const t = trip.stop?.at ?? trip.cut?.warn;
      if (t !== undefined && (!first || t < first.t)) {
        first = { id, t };
      }
    }
    return first;
  }
  act(id: number, now: number) {
    const m = this.w.marches().get(id);
    if (m?.trip.stop) {
      this.guards.try(id, now);
    } else if (m?.trip.cut) {
      this.warn(m, now);
    }
  }
  view(player: Player | undefined, now: number) {
    if (!player) {
      return;
    }
    if (!this.w.open(now)) {
      return;
    }
    return {
      ...this.guards.view(player.id, now),
      rifles: this.rifles(player.id),
    };
  }
  private rifles(owner: string) {
    return (
      this.w.rows<{ n: number }>(
        "SELECT n FROM fusiles WHERE owner=?",
        owner
      )[0]?.n ?? 0
    );
  }
  storeRifles(owner: string, n = 0) {
    if (n) {
      this.w.write(
        "INSERT INTO fusiles VALUES (?,?) ON CONFLICT(owner) DO UPDATE SET n=n+excluded.n",
        owner,
        n
      );
    }
  }
  useRifles(owner: string, n: number) {
    const used = Math.min(n, this.rifles(owner));
    this.storeRifles(owner, -used);
    return used;
  }
  /** It tells whether anything changed. */
  order(player: Player, order: Order, mine: () => Town, now: number) {
    if (!this.w.open(now)) {
      return this.w.refuse("Todavía no se puede salir al cruce.");
    }
    const id = typeof order.march === "number" ? order.march : 0;
    if (order.op === "vigilar") {
      let key = 0;
      if (order.post === undefined) {
        key = mine().id;
      } else if (typeof order.post === "number" && order.post > 0) {
        key = -order.post;
      }
      return this.guards.set(player, key, order.detener, now);
    }
    if (order.op === "chasquidetenido") {
      this.guards.decide(player, id, order.retener, now);
      return true;
    }
    const target = this.w.marches().get(id);
    if (order.op === "alcruzarse") {
      if (
        !target ||
        target.owner !== player.id ||
        target.kind === "chasqui" ||
        target.kind === "vuelta" ||
        cart(target) ||
        typeof order.volver !== "boolean"
      ) {
        return this.w.refuse("Elegí una columna tuya en marcha.");
      }
      target.trip.flee = order.volver;
      this.w.save(target);
      return true;
    }
    if (!(target && this.visible(player, target, now))) {
      return this.w.refuse("Ya no ves esa columna.");
    }
    const foe = this.w.player(target.owner);
    if (!foe) {
      return this.w.refuse("Ya no ves esa columna.");
    }
    this.w.challenge(player, foe, now);
    const sent = target.trip.sorties ?? [];
    if (sent.filter((owner) => owner === player.id).length >= rule(592)) {
      return this.w.refuse("Ya agotaste los cruces contra ese viaje.");
    }
    this.dispatch(player, mine, order, target, now);
    target.trip.sorties = [...sent, player.id];
    this.w.save(target);
    return true;
  }
  private dispatch(
    player: Player,
    mine: () => Town,
    order: Order,
    target: March,
    now: number
  ) {
    const post =
      typeof order.post === "number" && Number.isSafeInteger(order.post)
        ? this.w.station(order.post, player.id, now)
        : undefined;
    if (order.post !== undefined && !post) {
      return this.w.refuse("Elegí un puesto tuyo con guardia disponible.");
    }
    const town = post ? this.w.hometown(player, post.town, now) : mine();
    if (!town) {
      return this.w.refuse("Te falta un pueblo.");
    }
    this.launch(player, town, order, target, now, post);
  }
  private visible(player: Player, m: March, now: number) {
    if (
      m.owner === player.id ||
      m.kind === "chasqui" ||
      m.arrive <= now ||
      m.depart > now ||
      !(canFight(m) || cart(m))
    ) {
      return false;
    }
    const { x, y } = position(m, now);
    return sees(this.w.eyes(player.id, now), x, y);
  }
  private detachment(post: Post, order: Order) {
    const list = order.troops;
    if (
      !Array.isArray(list) ||
      list.length !== 3 ||
      !list.every(
        (n, i) => Number.isSafeInteger(n) && n >= 0 && n <= post.troops[i]
      ) ||
      !sum(list) ||
      order.hero ||
      order.caballos ||
      order.canones ||
      order.partida
    ) {
      return this.w.refuse("Elegí tropa de esa guardia.");
    }
    if (sum(list) >= count(post.troops)) {
      return this.w.refuse("Dejá al menos un soldado de guardia.");
    }
    const troops = drawn(post.troops, list, order.unidades);
    if (!troops) {
      return this.w.refuse("Elegí tropa de esa guardia.");
    }
    return { troops: army(troops), party: false };
  }
  restore(player: Player, m: March, now: number) {
    const p = this.w.station(m.trip.fromPost ?? 0, player.id, now);
    m.trip.fromPost = undefined;
    if (
      !(p && count(p.troops)) ||
      m.x !== p.x ||
      m.y !== p.y ||
      count(p.troops) + count(m.troops) > rule(55, p.kind, 1)
    ) {
      this.w.home(player, m, now);
      return;
    }
    p.troops = add(p.troops, m.troops);
    storeFood(p, m.trip.food);
    this.stow(p, m);
    this.w.ration(p);
  }
  stow(p: Post, m: March) {
    p.chest = p.chest.map((n, i) => n + m.loot[i]) as Post["chest"];
    const { horses, mules } = this.herd(m.trip);
    const { spoils = m.trip.wares ?? [], rifles = 0 } = m.trip;
    if (horses || mules || sum(spoils) || rifles) {
      const stock = p.botin;
      p.botin = {
        horses: (stock?.horses ?? 0) + horses,
        mules: (stock?.mules ?? 0) + mules,
        rifles: (stock?.rifles ?? 0) + rifles,
        wares: spoils.length
          ? spoils.map((n, i) => n + (stock?.wares?.[i] ?? 0))
          : stock?.wares,
      };
    }
  }
  private launch(
    player: Player,
    town: Town,
    order: Order,
    target: March,
    now: number,
    post?: Post
  ) {
    const raid = order.orden === "hostigar";
    if (!raid && order.orden !== "pelear") {
      return this.w.refuse("Elegí pelear u hostigar.");
    }
    const source = post ?? town;
    const { troops, party } = post
      ? this.detachment(post, order)
      : this.w.muster(player, town, order, now);
    const hero = order.hero === true;
    const mounts = post ? 0 : this.w.saddle(town, troops, order.caballos);
    if (raid && (troops[GUNS] || walkers(troops, mounts) > 0)) {
      return this.w.refuse("Solo podés hostigar con tropa a caballo.");
    }
    const pace = this.w.pace(player, source, troops, hero, mounts, now);
    const choice = readWay(order);
    const goal = {
      kind: "cruce" as const,
      owner: player.id,
      troops,
      trip: choice,
    };
    const ms = (pace * 1000) / this.w.haste;
    const spot = intercept(
      remaining(target, now),
      now,
      target.arrive,
      (x, y, until) => {
        if (Math.hypot(x - source.x, y - source.y) * 0.5 * ms > until - now) {
          return;
        }
        const way = travel(
          [source.x, source.y],
          [x, y],
          this.w.voyage({ ...goal, x, y }, now)
        );
        if (!way.route.length) {
          return;
        }
        const mud = this.w.mud(troops, hero, mounts, way);
        return { ms: way.cost * ms * mud, way: { ...way, mud } };
      }
    );
    if (!spot) {
      return this.w.refuse("No los alcanzás antes de que lleguen.");
    }
    const { x, y, at, way } = spot;
    const lasts = at - now;
    const load = this.pack(
      player,
      town,
      post,
      troops,
      hero,
      party,
      mounts,
      (lasts * this.w.haste + way.cost * pace * 1000) / HOUR,
      now
    );
    const cut = { id: target.id, raid };
    const id = this.w.send(
      {
        ...goal,
        fx: source.x,
        fy: source.y,
        hero: Number(hero),
        loot: [0, 0, 0, 0, 0],
        name: "",
        origin: town.id,
        play: 0,
        trip: { ...choice, ...load, fromPost: post?.id, cut, mounts, party },
        x,
        y,
      },
      pace,
      now,
      { lasts, mud: way.mud, route: way.route }
    );
    const sent = this.w.marches().get(id);
    if (sent) {
      this.warn(sent, now);
    }
  }
  private pack(
    player: Player,
    town: Town,
    post: Post | undefined,
    troops: Army,
    hero: boolean,
    party: boolean,
    mounts: number,
    hours: number,
    now: number
  ) {
    const load = outfit(troops, hours, false, { mounts });
    if (post) {
      if (load.mules) {
        return this.w.refuse(
          "Para ir tan lejos hacen falta mulas. Salí desde un pueblo."
        );
      }
      load.food = rule(290, appetite(troops), hours);
      if (post.food <= load.food) {
        return this.w.refuse("Faltan víveres en el puesto.");
      }
      post.food -= load.food;
      post.troops = less(post.troops, troops);
      this.w.ration(post);
      this.w.shield(player, now);
    } else {
      const stop = lendMules(town, load.mules ?? 0);
      if (stop) {
        return this.w.refuse(stop);
      }
      if (town.res[0] < (load.food ?? 0)) {
        return this.w.refuse("Faltan víveres para ir y volver.");
      }
      town.res[0] -= load.food ?? 0;
      town.troops = less(town.troops, troops);
      this.w.leave(player, town, hero, party, now);
    }
    return load;
  }
  warn(m: March, now: number) {
    const cut = m.trip.cut;
    if (!cut) {
      return;
    }
    const target = this.w.marches().get(cut.id);
    cut.warn = undefined;
    if (target) {
      const p = position(m, now),
        q = position(target, now);
      if (
        sees(this.w.eyes(target.owner, now), p.x, p.y) ||
        Math.hypot(p.x - q.x, p.y - q.y) <= rule(53, 3)
      ) {
        this.w.report(
          target.owner,
          now,
          `${this.w.player(m.owner)?.user} te sale al cruce. Revisá la orden de tu columna.`
        );
      } else {
        const step = Math.max(1000, Math.ceil((m.arrive - m.depart) / 32));
        const eyes = this.w.eyes(target.owner, now);
        for (let at = now + step; at < m.arrive; at += step) {
          const a = position(m, at),
            b = position(target, at);
          if (
            sees(eyes, a.x, a.y) ||
            Math.hypot(a.x - b.x, a.y - b.y) <= rule(53, 3)
          ) {
            cut.warn = at;
            break;
          }
        }
      }
    }
    this.w.save(m);
  }
  choice(order: Order) {
    return { ...readWay(order), escolta: order.escolta };
  }
  cancel(run: string) {
    this.w.write("DELETE FROM guardia_fija WHERE run=?", run);
  }
  schedule(town: Town, run: string, choice: unknown, now: number) {
    const troops = this.escort(town, choice, now).slice(0, 3);
    const previous = this.plan(town.owner, run);
    if (count(troops)) {
      this.w.write(
        "INSERT OR REPLACE INTO guardia_fija (run,owner,troops) VALUES (?,?,?)",
        run,
        town.owner,
        JSON.stringify(troops)
      );
    } else if (previous) {
      this.cancel(run);
    }
    return troops.some((n, i) => n !== (previous?.[i] ?? 0));
  }
  plan(owner: string | null, run: string) {
    return this.w.rows<{ troops: number[] }>(
      "SELECT troops FROM guardia_fija WHERE owner=? AND run=?",
      owner,
      run
    )[0]?.troops;
  }
  fixed(town: Town, run: string, now: number) {
    const troops = this.w.open(now) && this.plan(town.owner, run);
    if (!troops) {
      return;
    }
    const party = this.w.camped(town);
    if (troops.some((n, i) => n > town.troops[i] - (party[i] ?? 0))) {
      this.notice(town, run, now, "tropa");
      return;
    }
    return troops;
  }
  private notice(town: Town, run: string, now: number, what: string) {
    if (
      town.owner &&
      this.w.rows(
        "UPDATE guardia_fija SET warned=1 WHERE run=? AND owner=? AND warned=0 RETURNING run",
        run,
        town.owner
      ).length
    ) {
      this.w.report(
        town.owner,
        now,
        `La carreta de ${town.name} salió sin escolta por falta de ${what}.`
      );
    }
  }
  sendFood(
    player: Player,
    town: Town,
    order: Order,
    now: number,
    began?: number
  ) {
    if (began === undefined) {
      return this.w.refuse("Todavía no podés mandar víveres a una columna.");
    }
    sendFood(
      this.w,
      player,
      town,
      order,
      now,
      this.escort(town, order.escolta, now, true)
    );
  }
  deliverFood(cart: March, now: number) {
    deliverFood(this.w, cart, now);
  }
  escort(town: Town, choice: unknown, now: number, supply = false) {
    if (choice === undefined) {
      return army([]);
    }
    if (
      !((supply || this.w.open(now)) && Array.isArray(choice)) ||
      choice.length !== 3 ||
      !choice.every((n) => Number.isSafeInteger(n) && n >= 0)
    ) {
      return this.w.refuse("Elegí la escolta.");
    }
    const troops = this.w.picked(town, { troops: choice });
    this.w.spare(town, troops);
    return troops;
  }
  provision(town: Town, m: March, reserve = 0) {
    const food = rule(
      290,
      appetite(m.troops),
      (2 * (m.arrive - m.depart) * this.w.haste) / HOUR
    );
    if (food + reserve > town.res[0]) {
      if (m.trip.run) {
        m.troops = army([]);
        this.w.save(m);
        this.notice(town, m.trip.run, m.depart, "alimento");
        return;
      }
      return this.w.refuse("Falta alimento para la escolta.");
    }
    if (m.trip.run) {
      this.w.write(
        "UPDATE guardia_fija SET warned=0 WHERE run=? AND warned=1",
        m.trip.run
      );
    }
    town.res[0] -= food;
    town.troops = less(town.troops, m.troops);
    this.w.saveTown(town);
    m.trip.guard = true;
    m.trip.food = food;
    this.w.save(m);
  }
  unhitch(m: March, now: number, x = m.x, y = m.y) {
    if (!m.trip.guard) {
      return;
    }
    const owner = this.w.player(m.owner);
    if (owner && count(m.troops)) {
      this.w.home(
        owner,
        {
          ...m,
          x,
          y,
          trip: { food: m.trip.food, ...m.trip.seized, rifles: m.trip.rifles },
          loot: [0, 0, 0, 0, 0],
        },
        now
      );
    }
    m.troops = army([]);
    m.trip.guard = undefined;
    m.trip.rifles = undefined;
    m.trip.seized = undefined;
    m.trip.food = undefined;
  }
  private convoy(target: March, player: Player, now: number) {
    const p = position(target, now);
    return [...this.w.marches().values()].filter((m) => {
      if (
        m.id === target.id ||
        !armed(m) ||
        cart(m) ||
        m.kind === "chasqui" ||
        m.trip.flee ||
        m.depart > now ||
        m.arrive <= now ||
        m.x !== target.x ||
        m.y !== target.y ||
        (m.owner !== target.owner && !this.w.pact(target.owner, m.owner))
      ) {
        return false;
      }
      const other = this.w.player(m.owner);
      if (!other || this.w.forbidden(player, other, now)) {
        return false;
      }
      const q = position(m, now);
      return (
        Math.round(p.x) === Math.round(q.x) &&
        Math.round(p.y) === Math.round(q.y)
      );
    });
  }
  meet(player: Player, attack: March, now: number) {
    const cut = attack.trip.cut;
    const raw = cut && this.w.marches().get(cut.id);
    const owner = raw && this.w.player(raw.owner);
    const p = raw && position(raw, now);
    if (
      !(cut && raw && owner && p) ||
      raw.arrive <= now ||
      Math.round(p.x) !== attack.x ||
      Math.round(p.y) !== attack.y ||
      !this.w.open(now) ||
      this.w.forbidden(player, owner, now)
    ) {
      this.w.report(
        player.id,
        now,
        "No encontraron a la columna. Vuelven a casa."
      );
      this.w.home(player, attack, now);
      return;
    }
    this.resolve(player, attack, owner, raw, cut.raid, now);
  }
  private resolve(
    player: Player,
    attack: March,
    owner: Player,
    raw: March,
    harass: boolean,
    now: number
  ) {
    const target = this.w.prepare(raw, now);
    const tell = (text: string) =>
      this.w.report(owner.id, now, `${player.user} te salió al cruce. ${text}`);
    if (target.trip.flee && target.kind !== "vuelta" && !cart(target)) {
      tell("Tu columna pegó la vuelta.");
      this.w.report(player.id, now, "La columna pegó la vuelta.");
      this.w.back(owner, target, now);
      this.w.home(player, attack, now);
      return;
    }
    if (cart(target)) {
      this.w.bandit(player.id, attack.x, attack.y, now);
    }
    const group = [
      target,
      ...this.convoy(target, player, now).map((m) => this.w.prepare(m, now)),
    ];
    const mutual =
      target.trip.cut &&
      this.w.marches().get(target.trip.cut.id)?.owner === player.id;
    const raid =
      !mutual &&
      harass &&
      !(chases(group, attack) && Math.random() < rule(585));
    const battle = !raid && group.some(canFight);
    const scale = Math.min(
      1,
      force(attack) / Math.max(1, sum(group.map(force)))
    );
    const defender = group.find((m) => armed(m)) ?? target;
    const before = this.goods(defender);
    const casualties = raid ? this.volley(attack, group, now) : 0;
    const original = {
      horses: target.trip.horses ?? 0,
      mules: target.trip.mules ?? 0,
    };
    const won = !battle || this.fight(attack, group, defender, now);
    const loot = raid
      ? this.harass(attack, target, scale, now)
      : this.prize(attack, won ? target : defender, won);
    if (!won && cart(defender)) {
      this.separate(target, original);
    } else if (!won) {
      this.trackBounty(defender, before);
    }
    const result = this.outcome(raid, battle, won, casualties);
    tell(`${result} ${loot}`);
    this.w.report(
      player.id,
      now,
      `Le saliste al cruce a ${owner.user}. ${result} ${loot}`
    );
    this.resume(group, owner, battle, won, result, scale, now);
    this.w.home(player, attack, now);
  }
  private outcome(
    raid: boolean,
    battle: boolean,
    won: boolean,
    casualties: number
  ) {
    let result = "Los carreteros entregaron la carga sin pelear.";
    if (raid) {
      result = casualties
        ? `La infantería respondió al hostigamiento. Bajas a caballo: ${casualties}.`
        : "Hubo hostigamiento.";
    }
    if (battle) {
      result = won ? "Ganó el atacante." : "Ganó la columna.";
    }
    return result;
  }
  private goods(m: March) {
    return {
      goods: [...m.loot],
      horses: m.trip.horses ?? 0,
      mules: m.trip.mules ?? 0,
    };
  }
  private trackBounty(m: March, before: ReturnType<Crossings["goods"]>) {
    const previous = m.trip.bounty;
    const after = this.goods(m);
    m.trip.bounty = {
      goods: after.goods.map(
        (v, i) => v - before.goods[i] + (previous?.goods[i] ?? 0)
      ),
      horses: after.horses - before.horses + (previous?.horses ?? 0),
      mules: after.mules - before.mules + (previous?.mules ?? 0),
    };
  }
  // Loot from defending a column belongs to its home, never to its host.
  unload(player: Player, m: March, now: number) {
    const { bounty, spoils } = m.trip;
    if (!(bounty || spoils)) {
      return;
    }
    const town = this.w.hometown(player, m.origin, now);
    if (!town) {
      return;
    }
    const loot = m.loot.map((n, i) =>
      Math.min(n, bounty?.goods[i] ?? 0)
    ) as March["loot"];
    const horses = Math.min(bounty?.horses ?? 0, m.trip.horses ?? 0);
    const mules = Math.min(bounty?.mules ?? 0, m.trip.mules ?? 0);
    for (const [i, n] of loot.entries()) {
      m.loot[i] -= n;
    }
    if (horses) {
      m.trip.horses = (m.trip.horses ?? 0) - horses;
    }
    if (mules) {
      m.trip.mules = (m.trip.mules ?? 0) - mules;
    }
    m.trip.bounty = undefined;
    m.trip.spoils = undefined;
    if (this.w.isBesieged(town)) {
      if (sum(loot) + horses + mules + sum(spoils ?? [])) {
        this.w.cart(
          player,
          m,
          town,
          { loot, trip: { horses, mules, wares: spoils } },
          now
        );
      }
      return;
    }
    for (const [i, n] of loot.entries()) {
      town.res[i] += n;
    }
    bringHerd(town, { horses, mules });
    credit(town, spoils);
    this.w.saveTown(town);
  }
  /** Riflemen answer whoever harasses them, no matter who goes with them. */
  private volley(a: March, group: March[], now: number) {
    if (!group.some((m) => m.troops[1])) {
      return 0;
    }
    const count = sum(a.troops.slice(0, 3));
    const n = Math.floor(count * rule(593) + Math.random());
    if (!n) {
      return 0;
    }
    const losses = rescued(fighters(a.troops), n);
    const left = less(fighters<Troops>(a.troops), losses);
    const player = this.w.player(a.owner);
    if (player) {
      this.w.fallen(player, a, losses, false, now);
    }
    if (a.trip.party) {
      this.w.cut(a, left);
    }
    a.troops = army(left);
    return n;
  }
  private slow(m: March, now: number, ms: number, halt: boolean) {
    const spent = m.trip.delays ?? 0;
    const left = Math.round((rule(591) * 60_000) / this.w.haste) - spent;
    const added = Math.min(left, Math.round(ms));
    if (added <= 0) {
      return;
    }
    if (!halt && m.trip.pace) {
      m.trip.pace *= 1 + added / (m.arrive - now);
    }
    m.trip.delays = spent + added;
    m.trip.delayedAt = now;
    delay(m, now, added, halt);
  }
  private separate(target: March, original: { horses: number; mules: number }) {
    const { horses = 0, mules = 0, seized } = target.trip;
    target.trip.seized = {
      horses: horses - original.horses + (seized?.horses ?? 0),
      mules: mules - original.mules + (seized?.mules ?? 0),
    };
    Object.assign(target.trip, original);
  }
  private resume(
    group: March[],
    owner: Player,
    battle: boolean,
    won: boolean,
    result: string,
    scale: number,
    now: number
  ) {
    const [target] = group;
    for (const m of group) {
      const friend = this.w.player(m.owner);
      if (!friend) {
        continue;
      }
      if (!battle && m !== target) {
        continue;
      }
      if (friend.id !== owner.id) {
        this.w.report(
          friend.id,
          now,
          `Peleaste junto a ${owner.user}. ${result}`
        );
      }

      if (battle && won) {
        m.trip.offered = undefined;
      }
      if (battle && won && m.trip.guard) {
        const { x, y } = position(m, now);
        this.unhitch(m, now, x, y);
      }
      if (battle && won && !cart(m) && m.kind !== "vuelta") {
        this.w.back(friend, m, now);
        continue;
      }
      if (battle) {
        this.slow(m, now, (scale * rule(587) * 60_000) / this.w.haste, true);
      }
      this.continueMarch(m, friend, now);
    }
  }
  private continueMarch(m: March, friend: Player, now: number) {
    if (this.hungry(m, now)) {
      this.w.report(
        friend.id,
        now,
        "Se vuelven porque no alcanzan los víveres."
      );
      m.trip.offered = undefined;
      this.w.back(friend, m, now);
    } else if (cart(m) || canFight(m)) {
      this.w.save(m);
    } else {
      this.w.back(friend, m, now);
    }
  }
  private hungry(m: March, now: number) {
    return (
      m.kind !== "vuelta" &&
      !cart(m) &&
      m.trip.food !== undefined &&
      m.trip.food <
        (appetite(m.troops, m.trip) * (m.arrive - now) * this.w.haste) / HOUR
    );
  }
  private fight(a: March, group: March[], defender: March, now: number) {
    const [b] = group;
    const leader = (m: March) => this.w.player(m.owner)?.leader;
    const combine = (i: number) => sum(group.map((m) => m.troops[i] ?? 0));
    const men = group.map((m) => fighters<Troops>(m.troops));
    const foe = together(men.map((troops) => ({ troops })));
    const ally = this.w.ally(a.owner, a.trip.allied);
    const helpers = group.map((m) => this.w.ally(m.owner, m.trip.allied));
    const allied = sum(helpers.map((h) => h?.n ?? 0));
    const militia = sum(
      group.map((m) => headcount(civilians(m) ?? []) + m.troops[3])
    );
    const setup = withMore(
      [
        rule(361, a.x, a.y),
        leader(a)?.faction ?? 0,
        leader(a)?.skill ?? 0,
        a.hero,
        a.troops[0],
        a.troops[1],
        a.troops[2] + (ally?.n ?? 0),
        leader(b)?.faction ?? 0,
        leader(b)?.skill ?? 0,
        b.hero,
        foe[0],
        foe[1],
        foe[2] + allied,
        0,
        ...new Array(FIXED).fill(0),
      ],
      {
        guns: [a.troops[GUNS], combine(GUNS)],
        kits: [a.trip.kit, b.trip.kit],
        militia,
        moat: 0,
        creeds: [creedOf(leader(a)?.faction), creedOf(leader(b)?.faction)],
        // Lancers bring their own horses, and riflemen get off theirs.
        riding: 0,
        units: [unitsOf(a.troops), unitsOf(foe)],
        allied: [
          ally,
          { n: allied, hold: sum(helpers.map((h) => h?.hold ?? 0)) },
        ],
      }
    );
    const result = reckon(setup);
    const guns = kept(
      barrage({ sent: a.troops[GUNS], foe: combine(GUNS) }, result, false),
      result.won
    );
    const winner = result.won ? a : defender;
    const aftermath = (
      m: March,
      left: Troops,
      hero: boolean,
      won: boolean,
      n: number,
      guns: number
    ) => {
      const player = this.w.player(m.owner);
      if (!player) {
        return;
      }
      const losses = less(fighters(m.troops), left).map((n) => Math.max(0, n));
      const {
        hurt,
        loose,
        saved = [],
      } = this.w.fallen(player, { ...m, x: a.x, y: a.y }, losses, won, now);
      if (!won) {
        const share = rule(590);
        const rifles = Math.floor((firearms(losses) - firearms(saved)) * share);
        const carried = m.trip.rifles ?? 0;
        const recovered = Math.floor(carried * share);
        m.trip.rifles = carried - recovered || undefined;
        winner.trip.rifles = (winner.trip.rifles ?? 0) + rifles + recovered;
        winner.trip.horses =
          (winner.trip.horses ?? 0) + rule(278, herded(losses) - herded(saved));
      }
      if (m.hero && !hero) {
        this.w.wounded(player, m, now);
      }
      if (m.trip.party) {
        this.w.cut(m, left);
      }
      m.hero = Number(hero);
      const carts = m.troops[3];
      m.troops = army(left, guns);
      m.troops[3] = carts;
      if (m.trip.allied) {
        this.w.farewell(m, n, now);
      }
      this.w.report(
        m.owner,
        now,
        `Bajas en el cruce: ${count(losses)}. Heridos que vuelven: ${hurt?.n ?? 0}.${loose ? ` Dispersos que se juntan otra vez: ${loose.n}.` : ""}`
      );
    };
    aftermath(
      a,
      result.left,
      result.hero,
      result.won,
      result.allied[0],
      guns[0]
    );
    const stand = portions(men, result.foe);
    const totals = [allied, combine(GUNS)];
    const rest = [result.allied[1], guns[1]];
    for (const [j, m] of group.entries()) {
      const share = [helpers[j]?.n ?? 0, m.troops[GUNS]].map((v, k) => {
        const left =
          j === group.length - 1
            ? rest[k]
            : Math.min(v, Math.round((v * rest[k]) / Math.max(1, totals[k])));
        totals[k] -= v;
        rest[k] -= left;
        return left;
      });
      aftermath(
        m,
        stand[j],
        j ? !!m.hero : result.foeHero,
        !result.won,
        share[0],
        share[1]
      );
    }
    return result.won;
  }
  private harass(a: March, b: March, scale: number, now: number) {
    const raids = (b.trip.raids ?? []).filter(
      (t) => now - t < (rule(583) * HOUR) / this.w.haste
    );
    const part = rule(584, raids.length);
    b.trip.raids = [...raids, now];
    this.slow(
      b,
      now,
      (scale * (b.arrive - now) * rule(586)) / (1 + raids.length),
      false
    );
    const limit = capacity(a);
    const take = (v = 0) => limit(v * part);
    const provisions = take(b.trip.food);
    if (b.trip.food !== undefined) {
      b.trip.food -= provisions;
    }
    const cargo = take(b.loot[0]);
    b.loot[0] -= cargo;
    a.loot[0] += provisions + cargo;
    const animals = this.animals(a, b, take);
    return `Botín: ${provisions + cargo} de alimento. ${animals}`;
  }
  private animals(a: March, b: March, take: (v: number) => number) {
    const shift = (key: "horses" | "mules" | "mounts", reserve = 0) => {
      const many = take(Math.max(0, (b.trip[key] ?? 0) - reserve));
      if (many) {
        b.trip[key] = (b.trip[key] ?? 0) - many;
      }
      return many;
    };
    const horses = shift("horses") + shift("mounts");
    const mules = shift("mules", teams(b.troops));
    a.trip.horses = (a.trip.horses ?? 0) + horses;
    a.trip.mules = (a.trip.mules ?? 0) + mules;
    return `Caballos: ${horses}. Mulas: ${mules}.`;
  }
  private plunder(winner: March, loser: March, take: (n: number) => number) {
    let total = 0;
    for (const stock of [loser.trip.wares, loser.trip.spoils]) {
      if (!stock) {
        continue;
      }
      winner.trip.spoils ??= stock.map(() => 0);
      const load = winner.trip.spoils;
      for (const [k, v] of stock.entries()) {
        const n = take(v);
        stock[k] -= n;
        load[k] = (load[k] ?? 0) + n;
        total += n;
      }
    }
    return total;
  }
  private prize(a: March, b: March, won: boolean) {
    const winner = won ? a : b;
    const loser = won ? b : a;
    const take = capacity(winner);
    const animals = this.animals(
      winner,
      loser,
      cart(loser) ? take : Math.floor
    );
    const food = (cart(loser) ? take : Math.floor)(loser.trip.food ?? 0);
    if (loser.trip.food !== undefined) {
      loser.trip.food -= food;
    }
    const goods = loser.loot.map((n, k) => {
      const taken = take(n);
      loser.loot[k] -= taken;
      winner.loot[k] += taken;
      return taken;
    });
    const extra = this.plunder(winner, loser, take);
    // An escort never gives the other side's supplies to its customer.
    if (cart(winner)) {
      winner.trip.food = (winner.trip.food ?? 0) + food;
    } else {
      winner.loot[0] += food;
    }
    return `Botín: ${sum(goods) + extra + food} de carga. ${animals} Fusiles: ${winner.trip.rifles ?? 0}.`;
  }
}
