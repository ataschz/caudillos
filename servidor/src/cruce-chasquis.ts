import { position, road } from "./cruce-enganches";
import { rule } from "./motor";
import type { March, Player } from "./mundo";
import type { Host } from "./pueblos";

export const WATCH = `
CREATE TABLE IF NOT EXISTS vigilar (owner TEXT NOT NULL, place INTEGER NOT NULL, since INTEGER NOT NULL, PRIMARY KEY(owner,place)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS escolta (offer INTEGER PRIMARY KEY, troops TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS fusiles (owner TEXT PRIMARY KEY, n INTEGER NOT NULL);`;

interface Watch {
  owner: string;
  place: number;
  since: number;
}
interface Stop extends Watch {
  at: number;
}
export interface Mail {
  attempted?: number[];
  held?: string;
  intercepted?: boolean;
  stop?: Stop;
}

export interface MailWorld extends Host {
  forbidden: (a: Player, b: Player, now: number) => boolean;
  marches: () => Map<number, March>;
  message: (m: March) => string | undefined;
  open: (now: number) => boolean;
  place: (
    id: number
  ) => { owner: string | null; x: number; y: number; name: string } | undefined;
  player: (id: string) => Player | undefined;
  refuse: (why: string) => never;
  report: (id: string, now: number, text: string) => void;
  revoke: (m: March) => void;
  save: (m: March) => void;
  shield: (player: Player, now: number) => void;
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
  private known?: Watch[];
  constructor(w: MailWorld) {
    this.w = w;
  }
  drop() {
    this.known = undefined;
  }
  private all() {
    this.known ??= this.w.rows<Watch>(
      "SELECT * FROM vigilar ORDER BY since,place"
    );
    return this.known;
  }
  private legal(m: March, guard: Watch, now: number) {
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
  set(player: Player, place: number, on: unknown, now: number) {
    if (
      !(
        this.w.open(now) &&
        typeof on === "boolean" &&
        this.w.place(place)?.owner === player.id
      )
    ) {
      return this.w.refuse("Elegí un pueblo o un puesto tuyo con guardia.");
    }
    this.w.write(
      on
        ? "INSERT OR IGNORE INTO vigilar VALUES (?,?,?)"
        : "DELETE FROM vigilar WHERE owner=? AND place=?",
      player.id,
      place,
      ...(on ? [now] : [])
    );
    this.drop();
    for (const m of this.w.marches().values()) {
      if (m.kind === "chasqui") {
        this.plan(m, now);
      }
    }
  }
  plan(m: March, now: number) {
    if (
      m.kind !== "chasqui" ||
      m.trip.intercepted ||
      m.trip.held ||
      deadline(m) <= now ||
      m.depart > now ||
      !this.w.open(now)
    ) {
      return;
    }
    const tried = m.trip.attempted ?? [];
    if (tried.length >= rule(582)) {
      return;
    }
    let best: Stop | undefined;
    for (const g of this.all()) {
      if (g.owner === m.owner || tried.includes(g.place)) {
        continue;
      }
      const p = this.w.place(g.place);
      if (!p || p.owner !== g.owner) {
        continue;
      }
      const at = enters(m, p.x, p.y, Math.max(now, g.since));
      if (
        at !== undefined &&
        at < deadline(m) &&
        at < (best?.at ?? Number.POSITIVE_INFINITY) &&
        this.legal(m, g, at)
      ) {
        best = { ...g, at };
      }
    }
    if (best || m.trip.stop) {
      m.trip.stop = best;
      this.w.save(m);
    }
  }
  try(id: number, now: number) {
    const m = this.w.marches().get(id);
    const g = m?.trip.stop;
    if (!(m && g)) {
      return;
    }
    m.trip.stop = undefined;
    if (
      now < deadline(m) &&
      this.legal(m, g, now) &&
      this.all().some(
        (w) => w.owner === g.owner && w.place === g.place && w.since === g.since
      )
    ) {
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
    this.w.save(m);
    this.plan(m, now);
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
      this.w.revoke(m);
    }
    m.trip.held = undefined;
    this.w.save(m);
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
  sender(
    trip: March["trip"],
    label: (x: number, y: number) => string | undefined
  ) {
    const { mail, aim, carta, bid } = trip.sent ?? trip;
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
    const places = this.all()
      .filter(
        (g) => g.owner === owner && this.w.place(g.place)?.owner === owner
      )
      .map((g) => g.place);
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
          to: carta ? this.w.player(carta.who)?.user : undefined,
          x: m.x,
          y: m.y,
          message,
          until: deadline(m),
        },
      ];
    });
    return { places, letters };
  }
  forget(owner: string) {
    this.w.write("DELETE FROM vigilar WHERE owner=?", owner);
    this.w.write("DELETE FROM fusiles WHERE owner=?", owner);
    this.drop();
  }
}
