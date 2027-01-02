import { rule, type Troops } from "./motor";
import { appetite } from "./provisiones";
import type { Host } from "./pueblos";
import { add, fighters, joined, split, unitsOf, written } from "./unidades";

// Soldiers that a caudillo lends to the town of a friend. They are never among
// the troops of that town, so its owner cannot send them anywhere: they only
// stand with them when somebody attacks. That town feeds those it asked for, and
// whoever sent them goes on paying. Those that nobody asked for eat what they
// brought and go home when it is over. The numbers are in reglas/auxilio.blood.

const HOUR = 3_600_000;

/** What those that nobody asked for had left to eat, and when. */
export const RATIONS = "food REAL";
export const RATIONED = "fed INTEGER NOT NULL DEFAULT 0";
/** Hours that it takes them to go home. */
export const ROAD = "road REAL NOT NULL DEFAULT 0";
export const LENT = `CREATE TABLE IF NOT EXISTS auxilio (id INTEGER PRIMARY KEY AUTOINCREMENT, town INTEGER NOT NULL, owner TEXT NOT NULL, origin INTEGER NOT NULL, troops TEXT NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL, due INTEGER NOT NULL, ${RATIONS}, ${RATIONED}, ${ROAD});`;

/** Some soldiers of one person in the town of another. */
export interface Guest {
  /** When to see again if they have what to eat and somebody pays them. */
  due: number;
  /** When they had that food. */
  fed: number;
  /** What they had left to eat, if they came without being asked. The others
   * live off the town they defend. */
  food: number | null;
  id: number;
  /** The town they came from, which pays them and where they go back to. */
  origin: number;
  owner: string;
  /** Hours that it takes them to go home. */
  road: number;
  since: number;
  /** The town they defend. */
  town: number;
  troops: Troops;
  until: number;
}
/** Those who took part in a battle, with how many they were. */
export type Aid = Pick<Guest, "id" | "origin" | "owner" | "troops">;
/** Why they are leaving. */
export type Why =
  | "ataque"
  | "bando"
  | "comida"
  | "pacto"
  | "pueblo"
  | "rechazo"
  | "sitio"
  | "sueldo"
  | "tranquera"
  | "viveres"
  | "volver";

const total = (list: number[]) => list.reduce((a, b) => a + b, 0);
export const together = (list: { troops: number[] }[]): Troops =>
  list.reduce<Troops>((all, { troops }) => add(all, troops), [0, 0, 0]);

/** Whether nobody asked for them. */
export const offered = ({ food }: Pick<Guest, "food">) => food !== null;
/** What is left of what they brought. */
export const rest = (
  { fed, food, troops }: Pick<Guest, "fed" | "food" | "troops">,
  now: number,
  haste: number
) =>
  Math.max(
    0,
    (food ?? 0) - (appetite(troops) * Math.max(0, now - fed) * haste) / HOUR
  );
/** Until when they can leave without anybody dying on the way. */
export const safeUntil = (
  { road, until }: Pick<Guest, "road" | "until">,
  haste: number
) => until - Math.ceil((Math.max(0, road - rule(342)) * HOUR) / haste);
/** Those who are left after so many hours without anything to eat. */
export const starved = (troops: number[], hours: number): number[] => {
  const left = (n: number) => Math.round(n * rule(343, Math.max(0, hours)));
  return unitsOf(troops) ? joined(split(troops).map(left)) : troops.map(left);
};

/** Shares out between several groups what is left of all of them. Each loses in
 * proportion, and those who do not divide go to whoever was owed the most. */
export function portions(groups: Troops[], left: Troops): Troops[] {
  // Each unit loses its own, and so do the common soldiers of each arm.
  const came = groups.map(split);
  const parts = came.map((g) => g.map(() => 0));
  for (const [kind, here] of split(left).entries()) {
    const all = total(came.map((g) => g[kind]));
    const alive = Math.min(all, here);
    const owed = came.map((g) => (alive * g[kind]) / Math.max(1, all));
    for (const [n, part] of owed.entries()) {
      parts[n][kind] = Math.floor(part);
    }
    const order = owed
      .map((part, n) => [part - Math.floor(part), n])
      .sort(([a], [b]) => b - a);
    const over = Math.round(alive - total(parts.map((p) => p[kind])));
    for (const [, n] of order.slice(0, over)) {
      parts[n][kind] += 1;
    }
  }
  return parts.map(joined);
}

export class Guests {
  private readonly host: Host;
  /** All of them: they are few, and every town is asked about them. */
  private known?: Map<number, Guest>;

  constructor(host: Host) {
    this.host = host;
  }

  /** Forgets what is known, to read it again. */
  drop() {
    this.known = undefined;
  }

  private all() {
    this.known ??= new Map(
      this.host
        .rows<Guest>("SELECT * FROM auxilio ORDER BY id")
        // An army has places for carts and guns, and these take neither.
        .map((g) => [g.id, { ...g, troops: fighters(g.troops) }])
    );
    return this.known;
  }

  find(id: unknown) {
    return this.all().get(id as number);
  }

  in(town: number) {
    return [...this.all().values()].filter((g) => g.town === town);
  }

  /** Those whom a town pays although they are not in it. */
  from(origin: number, owner: string | null) {
    return [...this.all().values()].filter(
      (g) => g.origin === origin && g.owner === owner
    );
  }

  of(owner: string) {
    return [...this.all().values()].filter((g) => g.owner === owner);
  }

  due() {
    let first: { id: number; t: number } | undefined;
    for (const { due, id } of this.all().values()) {
      if (!first || due < first.t) {
        first = { id, t: due };
      }
    }
    return first;
  }

  /** Until when what they brought will last. */
  private lasts(food: number, troops: Troops, now: number) {
    const hours = food / Math.max(1, appetite(troops));
    return now + Math.floor((hours * HOUR) / this.host.haste);
  }

  lodge(guest: Omit<Guest, "due" | "fed" | "id" | "until">) {
    const { food, origin, owner, road, since, town, troops } = guest;
    // Those who were asked for stay for as long as both sides want.
    const until = food === null ? 0 : this.lasts(food, troops, since);
    this.host.write(
      "INSERT INTO auxilio (town,owner,origin,troops,since,until,due,food,fed,road) VALUES (?,?,?,?,?,?,?,?,?,?)",
      town,
      owner,
      origin,
      written(troops),
      since,
      until,
      since + 1,
      food,
      since,
      road
    );
    this.drop();
    return until || undefined;
  }

  /** They go back to another town, which may be farther. Nobody starves for
   * that: they are given what they need for the rest of the way. */
  rehome(guest: Guest, origin: number, farther: number, now: number) {
    const road = guest.road + farther;
    this.host.write("UPDATE auxilio SET road=? WHERE id=?", road, guest.id);
    if (guest.food === null) {
      this.keep({ ...guest, origin, road });
      return;
    }
    const { troops } = guest;
    const food = rest(guest, now, this.host.haste) + appetite(troops) * farther;
    const until = this.lasts(food, troops, now);
    this.keep({ ...guest, due: now + 1, fed: now, food, origin, road, until });
  }

  /** Some of them fell, so what they brought lasts longer. */
  thin(guest: Guest, troops: Troops, now: number) {
    if (guest.food === null) {
      this.keep({ ...guest, troops });
      return;
    }
    const food = rest(guest, now, this.host.haste);
    const until = this.lasts(food, troops, now);
    this.keep({ ...guest, fed: now, food, troops, until });
  }

  keep(guest: Guest) {
    const { due, fed, food, id, origin, troops, until } = guest;
    this.host.write(
      "UPDATE auxilio SET origin=?, troops=?, until=?, due=?, food=?, fed=? WHERE id=?",
      origin,
      written(troops),
      until,
      due,
      food,
      fed,
      id
    );
    this.all().set(id, guest);
  }

  leave(id: number) {
    this.host.write("DELETE FROM auxilio WHERE id=?", id);
    this.all().delete(id);
  }
}
