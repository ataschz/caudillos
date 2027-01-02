import { position, road } from "./cruce-enganches";
import { type Watch, WatchGrid } from "./cruce-guardias";
import { rule } from "./motor";
import type { March, Player } from "./mundo";
import type { Host } from "./pueblos";

export const WATCH = `
CREATE TABLE IF NOT EXISTS vigilar (owner TEXT NOT NULL, place INTEGER NOT NULL, since INTEGER NOT NULL, PRIMARY KEY(owner,place)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS escolta (offer INTEGER PRIMARY KEY, troops TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS guardia_fija (run TEXT PRIMARY KEY, owner TEXT NOT NULL, troops TEXT NOT NULL, warned INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS fusiles (owner TEXT PRIMARY KEY, n INTEGER NOT NULL);`;

interface Stop extends Pick<Watch, "owner" | "place" | "since"> {
  at: number;
}
export interface Mail {
  attempted?: number[];
  held?: string;
  intercepted?: boolean;
  passedGuards?: number[];
  stop?: Stop;
}

export interface MailWorld extends Host {
  blockOrder: (m: March) => void;
  forbidden: (a: Player, b: Player, now: number) => boolean;
  marches: () => Map<number, March>;
  message: (m: March) => string | undefined;
  open: (now: number) => boolean;
  place: (
    id: number,
    allowEmpty?: boolean
  ) => { owner: string | null; x: number; y: number; name: string } | undefined;
  player: (id: string) => Player | undefined;
  refuse: (why: string) => never;
  report: (id: string, now: number, text: string) => void;
  shield: (player: Player, now: number) => void;
  townName: (x: number, y: number) => string | undefined;
}

// The original delivery time is also the deadline to decide. A silent guard
// lets the rider pass. Neither reading nor releasing changes any travel times.
export const deadline = (m: March) =>
  m.trip.carta?.at ?? m.trip.aim?.at ?? Math.round((m.depart + m.arrive) / 2);

function enters(m: March, x: number, y: number, now: number) {
  const route = road(m);
  const radius = rule(580);
  const here = position(m, now);
  if (Math.hypot(here.x - x, here.y - y) <= radius) {
    return now;
  }
  for (let i = 3; i < route.length; i += 3) {
    const [a, b, t, u, v, s] = route.slice(i - 3, i + 3);
    const at = (f: number) =>
      Math.ceil(
        m.depart + ((t + f * (s - t)) / 10_000) * (m.arrive - m.depart)
      );
    if (at(1) < now) {
      continue;
    }
    const dx = u - a,
      dy = v - b,
      len = dx * dx + dy * dy;
    if (!len) {
      continue;
    }
    const dot = (x - a) * dx + (y - b) * dy;
    const square =
      dot * dot - len * ((x - a) ** 2 + (y - b) ** 2 - radius * radius);
    if (square < 0) {
      continue;
    }
    const k = Math.max(0, (dot - Math.sqrt(square)) / len);
    if (k <= 1 && dot + Math.sqrt(square) >= 0 && at(k) >= now) {
      return at(k);
    }
  }
}

export class Guards {
  private readonly w: MailWorld;
  private known?: WatchGrid;
  private readonly changed = new Map<string, number>();
  constructor(w: MailWorld) {
    this.w = w;
  }
  drop() {
    this.known = undefined;
  }
  private all() {
    this.known ??= new WatchGrid(
      rule(580),
      this.w.rows<Watch>(
        `SELECT v.*,t.x,t.y FROM vigilar v JOIN town t ON t.id=v.place AND t.owner=v.owner
      UNION ALL SELECT v.*,p.x,p.y FROM vigilar v JOIN post p ON p.id=-v.place AND p.owner=v.owner
      ORDER BY since,place`
      )
    );
    return this.known;
  }
  private legal(m: March, guard: Stop, now: number) {
    const a = this.w.player(guard.owner),
      b = this.w.player(m.owner);
    return (
      a &&
      b &&
      this.w.open(now) &&
      !this.w.forbidden(a, b, now) &&
      this.w.place(guard.place)?.owner === a.id
    );
  }
  /** It tells whether anything changed. */
  set(player: Player, place: number, on: unknown, now: number) {
    const p = this.w.place(place, on === false);
    if (
      !(this.w.open(now) && typeof on === "boolean" && p?.owner === player.id)
    ) {
      return this.w.refuse("Elegí un pueblo o un puesto tuyo con guardia.");
    }
    const grid = this.all();
    if ((grid.get(place)?.owner === player.id) === on) {
      return false;
    }
    if (now - (this.changed.get(player.id) ?? 0) < rule(594) * 1000) {
      return this.w.refuse("Esperá un momento antes de cambiar la guardia.");
    }
    this.changed.set(player.id, now);
    this.w.write(
      on
        ? "INSERT OR REPLACE INTO vigilar VALUES (?,?,?)"
        : "DELETE FROM vigilar WHERE owner=? AND place=?",
      player.id,
      place,
      ...(on ? [now] : [])
    );
    const guard = { owner: player.id, place, since: now, x: p.x, y: p.y };
    if (on) {
      grid.add(guard);
    } else {
      grid.remove(place);
    }
    this.adjust(guard, on, now);
    return true;
  }
  private adjust(guard: Watch, on: boolean, now: number) {
    for (const m of this.w.marches().values()) {
      if (m.kind !== "chasqui") {
        continue;
      }
      if (on) {
        this.plan(m, now, guard);
      } else if (m.trip.stop?.place === guard.place) {
        this.plan(m, now);
      }
    }
  }
  move(place: number, x: number, y: number, now: number) {
    const grid = this.all();
    const g = grid.get(place);
    if (!g) {
      return;
    }
    const relocated = { ...g, x, y, since: now };
    grid.remove(place);
    this.adjust(g, false, now);
    this.w.write(
      "UPDATE vigilar SET since=? WHERE owner=? AND place=?",
      now,
      g.owner,
      place
    );
    grid.add(relocated);
    this.adjust(relocated, true, now);
  }
  // These are the roster's own objects. No route changed, so don't recheck tolls.
  private remember(m: March) {
    this.w.write(
      "UPDATE march SET trip=? WHERE id=?",
      JSON.stringify(m.trip),
      m.id
    );
  }
  private candidate(m: March, g: Watch, now: number, until: number) {
    if (
      g.owner === m.owner ||
      m.trip.attempted?.includes(g.place) ||
      m.trip.passedGuards?.includes(g.place)
    ) {
      return;
    }
    const at = enters(m, g.x, g.y, Math.max(now, m.depart, g.since));
    if (at !== undefined && at < until) {
      return { at, place: g.place, owner: g.owner, since: g.since };
    }
  }
  plan(m: March, now: number, added?: Watch) {
    if (
      m.kind !== "chasqui" ||
      m.trip.intercepted ||
      m.trip.held ||
      deadline(m) <= now ||
      !this.w.open(now) ||
      (m.trip.attempted?.length ?? 0) >= rule(582)
    ) {
      return;
    }
    let best = added ? m.trip.stop : undefined;
    const options = added ? [added] : this.all().near(road(m));
    for (const g of options) {
      best = this.candidate(m, g, now, best?.at ?? deadline(m)) ?? best;
    }
    if (best !== m.trip.stop) {
      m.trip.stop = best;
      this.remember(m);
    }
  }
  try(id: number, now: number) {
    const m = this.w.marches().get(id);
    const g = m?.trip.stop;
    if (!(m && g)) {
      return;
    }
    m.trip.stop = undefined;
    const guard = this.all().get(g.place);
    if (
      guard?.owner === g.owner &&
      guard.since === g.since &&
      now < deadline(m) &&
      (m.trip.attempted?.length ?? 0) < rule(582)
    ) {
      if (this.legal(m, g, now)) {
        this.roll(m, g, now);
      } else {
        m.trip.passedGuards = [...(m.trip.passedGuards ?? []), g.place];
      }
    }
    this.remember(m);
    this.plan(m, now);
  }
  private roll(m: March, g: Stop, now: number) {
    m.trip.attempted = [...(m.trip.attempted ?? []), g.place];
    if (Math.random() < rule(581)) {
      m.trip.held = g.owner;
      this.w.report(
        g.owner,
        now,
        "Detuviste un chasqui. Leé el mensaje y decidí si lo dejás seguir."
      );
    }
  }
  decide(player: Player, id: number, keep: unknown, now: number) {
    const m = this.w.marches().get(id);
    if (
      !m ||
      m.trip.held !== player.id ||
      now >= deadline(m) ||
      typeof keep !== "boolean"
    ) {
      return this.w.refuse("Ese chasqui ya siguió.");
    }
    if (keep) {
      const owner = this.w.player(m.owner);
      if (
        !(this.w.open(now) && owner) ||
        this.w.forbidden(player, owner, now)
      ) {
        return this.w.refuse("No podés retener a ese chasqui.");
      }
      this.w.shield(player, now);
      m.trip.intercepted = true;
      this.w.blockOrder(m);
    }
    m.trip.held = undefined;
    this.remember(m);
    this.plan(m, now);
  }
  private words(m: March) {
    const { carta, aim, bid } = m.trip;
    if (carta?.what === "denuncia") {
      return "Denuncia el pacto.";
    }
    if (carta) {
      const share = this.w.rows<{ share: number }>(
        "SELECT share FROM propuesta WHERE id=?",
        carta.id ?? 0
      )[0]?.share;
      return share
        ? `Pide protección a cambio del ${Math.round(share * 100)} % de su producción.`
        : "Propone un pacto.";
    }
    if (bid) {
      if (bid.way) {
        return "Lleva una orden de cambiar de camino.";
      }
      return `Mandá la tropa a (${bid.x}, ${bid.y}).`;
    }
    if (aim) {
      return aim.manner === "espiar" ? "Va a espiar." : "Va de visita.";
    }
    return "Va a mirar la zona.";
  }
  errand(trip: March["trip"]) {
    if (trip.intercepted || trip.word?.blocked) {
      return;
    }
    return trip.word ?? trip.aim ?? trip.carta;
  }
  sender(
    trip: March["trip"],
    label: (x: number, y: number) => string | undefined
  ) {
    const { mail, aim, carta, bid } = trip;
    return {
      mail,
      jinetes: trip.riders,
      mira: (aim ?? trip.picture)?.manner,
      carta: carta && { que: carta.what, user: this.w.player(carta.who)?.user },
      orden: bid && {
        x: bid.x,
        y: bid.y,
        to: label(bid.x, bid.y),
        way: bid.way,
      },
    };
  }
  view(owner: string, now: number) {
    const places = this.all().places(owner);
    const letters = [...this.w.marches().values()].flatMap((m) => {
      if (m.trip.held !== owner || now >= deadline(m)) {
        return [];
      }
      const { carta } = m.trip;
      const message = this.w.message(m) ?? this.words(m);
      return [
        {
          id: m.id,
          user: this.w.player(m.owner)?.user,
          to: carta
            ? this.w.player(carta.who)?.user
            : this.w.townName(m.x, m.y),
          x: m.x,
          y: m.y,
          message,
          until: deadline(m),
        },
      ];
    });
    return { places, letters };
  }
  remove(place: number) {
    this.w.write("DELETE FROM vigilar WHERE place=?", place);
    this.known?.remove(place);
  }
  forget(owner: string) {
    this.changed.delete(owner);
    this.w.write("DELETE FROM vigilar WHERE owner=?", owner);
    this.w.write("DELETE FROM guardia_fija WHERE owner=?", owner);
    this.w.write("DELETE FROM fusiles WHERE owner=?", owner);
    this.drop();
  }
}
