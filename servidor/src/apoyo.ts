import type { SqlStorageValue } from "@cloudflare/workers-types";
import type { Troops } from "./motor";

// Asking friends for goods, or for soldiers to defend a town. The request belongs to the world and its card to the
// chat of a group, which carries nothing but the key of the request: whoever
// cannot read the group never has it. A request tells where its town is because
// its owner chose to, and nothing else of the map.
export const SUPPORT = `
CREATE TABLE IF NOT EXISTS pedido (id TEXT PRIMARY KEY, owner TEXT NOT NULL, town INTEGER NOT NULL, what INTEGER NOT NULL, asked INTEGER NOT NULL, sent INTEGER NOT NULL, gave TEXT NOT NULL, until INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS pedido_owner ON pedido (owner);
CREATE TABLE IF NOT EXISTS apoyo (owner TEXT NOT NULL, at INTEGER NOT NULL, n INTEGER NOT NULL, giver TEXT);
CREATE INDEX IF NOT EXISTS apoyo_owner ON apoyo (owner, at);`;

/** Who gave it. Nobody wrote it down before the tolls counted too. */
export const GIVER = "giver TEXT";

const HOUR = 3_600_000;
const OPEN = 48 * HOUR;
const DAY = 24 * HOUR;
/** What a caudillo may be given in a day, whoever gives it: some hours of what
 * their own towns make, so that more accounts do not give more. */
const HOURS = 6;
const LEAST = 1500;
/** What towns that make so much in an hour may be given in a day. */
export const mostGiven = (made: number) =>
  Math.max(LEAST, Math.floor(made * HOURS));
/** The chat forgets its messages after this long. */
const KEPT = 30 * DAY;
/** Cards that a page may ask for at once. */
const CARDS = 30;
/** What a request is for, when it is not one of the goods. */
export const SOLDIERS = 5;

interface Request {
  asked: number;
  gave: [string, number][];
  id: string;
  owner: string;
  sent: number;
  town: number;
  until: number;
  what: number;
}
/** The request that some carts were for, and what they set out with. */
export interface Plea {
  id: string;
  n: number;
}
/** Carts for a friend, or for their camp outside a town. */
interface Carts {
  depart: number;
  kind: string;
  owner: string;
  trip: {
    cerco?: { n?: number; of?: string };
    gift?: string;
    plea?: Plea;
  };
}
interface Person {
  id: string;
  leader: { faction: number };
  shield: number;
  user: string;
}
interface Place {
  id: number;
  name: string;
  owner: string | null;
  x: number;
  y: number;
}
interface Host<T extends Place> {
  /** Somebody has just given that to another: see cobros.ts. */
  gave: (giver: string, owner: string, now: number) => void;
  haste: () => number;
  /** Whether somebody may help somebody else. */
  helps: (who: string, whom: string) => boolean;
  /** Soldiers leave for the town of a friend. */
  lend: (from: T, to: T, troops: Troops, id: string, now: number) => void;
  /** Those lent to a town that asked for them, there or on their way, and by
   * whom. */
  lent: (town: T) => [owner: string, many: number][];
  /** What the towns of somebody make in an hour. */
  makes: (owner: string) => number;
  names: string[];
  player: (id: string) => Person | undefined;
  refuse: (text: string) => never;
  rows: <R>(query: string, ...values: SqlStorageValue[]) => R[];
  /** The carts leave, and what they carry leaves the town. */
  send: (from: T, to: T, what: number, plea: Plea, now: number) => void;
  /** Who gave something, as it is written down: nobody until the revision has a
   * date. */
  sign: (giver: string) => string | null;
  space: (town: T) => number[];
  /** How much more one person may give another today, in tolls and in help. */
  spare: (giver: string, owner: string, now: number) => number;
  town: (id: number) => T | undefined;
  write: (query: string, ...values: SqlStorageValue[]) => void;
}

const amount = (n: unknown): n is number =>
  Number.isInteger(n) && (n as number) > 0 && (n as number) <= 1e6;

/** Soldiers of the three kinds, if that is what an order has. */
export const readTroops = (list: unknown): Troops | undefined =>
  Array.isArray(list) &&
  list.length === 3 &&
  list.every((n) => Number.isInteger(n) && n >= 0 && n <= 1e6)
    ? (list as Troops)
    : undefined;

export class Support<T extends Place> {
  private readonly host: Host<T>;

  constructor(host: Host<T>) {
    this.host = host;
  }

  private read(where: string, ...values: SqlStorageValue[]) {
    return this.host
      .rows<Omit<Request, "gave"> & { gave: string }>(
        `SELECT * FROM pedido WHERE ${where}`,
        ...values
      )
      .map((r): Request => ({ ...r, gave: JSON.parse(r.gave) }));
  }

  /** The town a request is for, while whoever asked still rules it. */
  private place({ owner, town }: Request) {
    const found = this.host.town(town);
    return found?.owner === owner ? found : undefined;
  }

  private live(request: Request, now: number) {
    return (
      request.until > now &&
      this.sent(request) < request.asked &&
      this.place(request) !== undefined
    );
  }

  /** Goods are gone once they are sent. Soldiers count while they are there. */
  private given(request: Request) {
    const place = this.place(request);
    return request.what === SOLDIERS
      ? ((place && this.host.lent(place)) ?? [])
      : request.gave;
  }
  private sent(request: Request) {
    return request.what === SOLDIERS
      ? this.given(request).reduce((all, [, n]) => all + n, 0)
      : request.sent;
  }

  private openOf(owner: string, now: number) {
    return this.read("owner=? AND until>?", owner, now).filter((r) =>
      this.live(r, now)
    );
  }

  /** How much more somebody may ask for today. What was already asked for
   * counts, or it could be asked for in every town at once. */
  private left(owner: string, open: Request[], made: number, now: number) {
    const most = mostGiven(made);
    const [{ got }] = this.host.rows<{ got: number }>(
      "SELECT COALESCE(SUM(n),0) AS got FROM apoyo WHERE owner=? AND at>?",
      owner,
      now - DAY / this.host.haste()
    );
    const waiting = open
      .filter((r) => r.what !== SOLDIERS)
      .reduce((n, r) => n + r.asked - r.sent, 0);
    return { left: Math.max(0, most - got - waiting), most };
  }

  ask(
    player: Person,
    town: T,
    { n, what }: Record<string, unknown>,
    now: number
  ) {
    const { names, refuse } = this.host;
    const soldiers = what === SOLDIERS;
    const known = Number.isInteger(what) && names[what as number];
    if (!(amount(n) && (known || soldiers))) {
      return refuse("Elegí qué pedir y cuánto.");
    }
    const open = this.openOf(player.id, now);
    if (
      open.some((r) => r.town === town.id && (r.what === SOLDIERS) === soldiers)
    ) {
      refuse(
        `${town.name} ya tiene un pedido abierto${soldiers ? " de soldados" : ""}.`
      );
    }
    if (soldiers) {
      this.open(player.id, town.id, SOLDIERS, n, now);
      return;
    }
    const room = this.host.space(town)[what as number];
    if (n > room) {
      refuse(`En el galpón de ${town.name} entran ${room} más.`);
    }
    const { left } = this.left(
      player.id,
      open,
      this.host.makes(player.id),
      now
    );
    if (n > left) {
      refuse(
        left
          ? `Por hoy podés pedir hasta ${left} más.`
          : "Por hoy ya pediste todo lo que se puede. Probá mañana."
      );
    }
    this.open(player.id, town.id, what as number, n, now);
  }

  private open(
    owner: string,
    town: number,
    what: number,
    n: number,
    now: number
  ) {
    const { write } = this.host;
    write("DELETE FROM pedido WHERE until<?", now - KEPT);
    write("DELETE FROM apoyo WHERE at<?", now - DAY);
    write(
      "INSERT INTO pedido (id,owner,town,what,asked,sent,gave,until) VALUES (?,?,?,?,?,0,'[]',?)",
      crypto.randomUUID(),
      owner,
      town,
      what,
      n,
      now + Math.round(OPEN / this.host.haste())
    );
  }

  give(
    player: Person,
    from: T,
    { n: goods, pedido, troops }: Record<string, unknown>,
    now: number
  ) {
    const { refuse, write } = this.host;
    const soldiers = readTroops(troops);
    const n = soldiers ? soldiers[0] + soldiers[1] + soldiers[2] : goods;
    if (!amount(n)) {
      return refuse("Elegí cuánto mandar.");
    }
    const [request] =
      typeof pedido === "string" ? this.read("id=?", pedido) : [];
    const other = request && this.host.player(request.owner);
    const to = request && this.place(request);
    const fits = (request?.what === SOLDIERS) === (soldiers !== undefined);
    // The same answer for strangers, who should not have the key.
    if (
      !(
        other &&
        to &&
        fits &&
        this.live(request, now) &&
        this.host.helps(player.id, other.id)
      )
    ) {
      return refuse("Ese pedido ya no está.");
    }
    if (other.id === player.id) {
      refuse(
        soldiers
          ? "Ese pedido es tuyo. Mandá tu tropa desde el panel del pueblo."
          : "Ese pedido es tuyo. Mandá las carretas desde el mercado."
      );
    }
    if (player.shield > now) {
      refuse(
        "Mientras dura tu protección de principiante podés pedir ayuda, pero no mandarla."
      );
    }
    const lacks = request.asked - this.sent(request);
    if (n > lacks) {
      refuse(`Ya falta menos: ${lacks}.`);
    }
    if (soldiers) {
      this.host.lend(from, to, soldiers, request.id, now);
      return;
    }
    const spare = this.host.spare(player.id, other.id, now);
    if (n > spare) {
      refuse(
        `Entre peajes y ayuda, hoy a ${other.user} le podés dar hasta ${spare} más.`
      );
    }
    this.host.send(from, to, request.what, { id: request.id, n }, now);
    const gave = new Map(request.gave);
    gave.set(player.id, (gave.get(player.id) ?? 0) + n);
    write(
      "UPDATE pedido SET sent=sent+?, gave=? WHERE id=?",
      n,
      JSON.stringify([...gave]),
      request.id
    );
    write(
      "INSERT INTO apoyo (owner,at,n,giver) VALUES (?,?,?,?)",
      request.owner,
      now,
      n,
      this.host.sign(player.id)
    );
    this.host.gave(player.id, other.id, now);
  }

  /** Carts for a friend that do not get there, or only with a part of what they
   * had: what is missing does not count as help. If nothing gets there, what
   * was asked for is missing again. The carts forget who they were for, so this
   * never counts twice. */
  missed(march: Carts, got = 0) {
    const { depart, kind, owner, trip } = march;
    const { cerco, gift, plea } = trip;
    if (kind === "venta" && gift && plea && got < plea.n) {
      if (got < 1) {
        this.reopen(owner, plea);
      }
      this.ungrant(owner, gift, plea.n, depart, got);
      march.trip = { ...trip, gift: undefined, plea: undefined };
    } else if (kind === "abasto" && cerco?.of && got < (cerco.n ?? 0)) {
      this.ungrant(owner, cerco.of, cerco.n ?? 0, depart, got);
      march.trip = { ...trip, cerco: undefined };
    }
  }

  private reopen(from: string, { id, n }: Plea) {
    const [request] = this.read("id=?", id);
    if (request) {
      const gave = new Map(request.gave);
      gave.set(from, (gave.get(from) ?? 0) - n);
      this.host.write(
        "UPDATE pedido SET sent=sent-?, gave=? WHERE id=?",
        n,
        JSON.stringify([...gave].filter(([, left]) => left > 0)),
        id
      );
    }
  }

  /** Something that nobody asked for, and counts for that day like the rest.
   * What they asked for and is still to come counts too. */
  grant(giver: string, owner: string, n: number, now: number) {
    const { makes, player, refuse } = this.host;
    const open = this.openOf(owner, now);
    const { left } = this.left(owner, open, makes(owner), now);
    if (n > left) {
      const user = player(owner)?.user ?? "";
      refuse(
        left
          ? `Por hoy a ${user} se le pueden mandar hasta ${left} más.`
          : `Por hoy ${user} ya recibió toda la ayuda que se puede.`
      );
    }
    const spare = this.host.spare(giver, owner, now);
    if (n > spare) {
      refuse(
        `Entre peajes y ayuda, hoy a ${player(owner)?.user ?? ""} le podés dar hasta ${spare} más.`
      );
    }
    this.host.write(
      "INSERT INTO apoyo (owner,at,n,giver) VALUES (?,?,?,?)",
      owner,
      now,
      n,
      this.host.sign(giver)
    );
    this.host.gave(giver, owner, now);
  }

  /** Only so much of it got there. What was sent before the givers were written
   * down has none. */
  private ungrant(
    giver: string,
    owner: string,
    n: number,
    at: number,
    got: number
  ) {
    const [row] = this.host.rows<{ rowid: number }>(
      "SELECT rowid FROM apoyo WHERE owner=? AND at=? AND n=? AND (giver=? OR giver IS NULL) ORDER BY giver IS NULL LIMIT 1",
      owner,
      at,
      n,
      giver
    );
    if (row && got >= 1) {
      this.host.write(
        "UPDATE apoyo SET n=? WHERE rowid=?",
        Math.floor(got),
        row.rowid
      );
    } else if (row) {
      this.host.write("DELETE FROM apoyo WHERE rowid=?", row.rowid);
    }
  }

  /** What is on its way still gets there. */
  close(id: string, { pedido }: Record<string, unknown>, now: number) {
    this.host.write(
      "UPDATE pedido SET until=? WHERE id=? AND owner=? AND until>?",
      now,
      typeof pedido === "string" ? pedido : "",
      id,
      now
    );
  }

  /** What some people ask for at this moment, for whoever may help them. */
  openFor(player: Person, owners: string[], now: number) {
    return owners.flatMap((owner) =>
      this.host.helps(player.id, owner)
        ? this.openOf(owner, now).map((request) => ({
            ...this.show(request, now, player),
            user: this.host.player(owner)?.user,
          }))
        : []
    );
  }

  /** The requests whose keys a page has, for those who may help. */
  cards(player: Person, keys: unknown[], now: number) {
    const known = keys
      .slice(0, CARDS)
      .filter((k): k is string => typeof k === "string");
    return this.read(
      "id IN (SELECT value FROM json_each(?))",
      JSON.stringify(known)
    ).flatMap((request) => {
      const other = this.host.player(request.owner);
      if (!(other && this.host.helps(player.id, other.id))) {
        return [];
      }
      return [
        {
          ...this.show(request, now, player),
          mine: other.id === player.id,
          user: other.user,
        },
      ];
    });
  }

  /** Who gave something, as somebody may know it. Help from another faction
   * tells of a pact, so only the two of them read whose it was: the rest see all
   * of it together, without a name. */
  private givers(request: Request, reader: Person) {
    const side = this.host.player(request.owner)?.leader.faction;
    const open: { n: number; user: string }[] = [];
    let hidden = 0;
    for (const [who, n] of this.given(request)) {
      const giver = this.host.player(who);
      if (!giver) {
        continue;
      }
      const isPlain =
        reader.id === request.owner ||
        reader.id === who ||
        giver.leader.faction === side;
      if (isPlain) {
        open.push({ n, user: giver.user });
      } else {
        hidden += n;
      }
    }
    return hidden ? [...open, { n: hidden }] : open;
  }

  private show(request: Request, now: number, reader: Person) {
    const { asked, id, until, what } = request;
    const open = this.live(request, now);
    const place = this.place(request);
    return {
      asked,
      gave: this.givers(request, reader),
      id,
      open,
      place: place?.name ?? "",
      sent: this.sent(request),
      until,
      what,
      // Once it is over there is nowhere to go.
      ...(open && { x: place?.x, y: place?.y }),
    };
  }

  /** What somebody asked for, and how much more they may. `made` is what their
   * towns make in an hour. */
  view(player: Person, made: number, now: number) {
    const open = this.openOf(player.id, now);
    return {
      ...this.left(player.id, open, made, now),
      open: open.map((r) => ({ ...this.show(r, now, player), town: r.town })),
    };
  }

  forget(id: string) {
    this.host.write("DELETE FROM pedido WHERE owner=?", id);
    this.host.write("DELETE FROM apoyo WHERE owner=?", id);
  }
}
