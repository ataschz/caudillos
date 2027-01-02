import binary from "../../reglas/engine.wasm";
import file from "../../reglas/engine.wasm?url&inline";
import { UNITS } from "../../reglas/unidades.js";

// The same Blood engine the browsers run. Here it prices the world and referees
// its battles, so nothing a browser says about them has to be believed.
const AUX = 9600;
/** The buffers for so many bodies beyond the usual 248, as reglas/aforo.blood
 * reads them and the game.js of the browser makes them. */
const layout = (more: number) => ({
  aux: more ? 15_848 + 25 * more : AUX,
  /** Where the identifiers of an order go. */
  ids: more ? 15_600 + 24 * more : IDS,
  /** Where the field keeps, after PARTED, those who already left it. */
  tail: 8184 + 33 * more,
  world: more ? 11_498 + 36 * more : 8192,
});
/** Everybody who goes to a battle, by its setup: leaders, troops, neighbours and
 * guns of both. */
const MEN = [3, 4, 5, 6, 9, 10, 11, 12, 33, 40, 41];
const bodies = (setup: number[]) =>
  MEN.reduce((n, slot) => n + (setup[slot] ?? 0), 0);
/** Room for the paths, as in the game.js of the browser: a slot per soldier. It
 * changes how long a step takes and never what happens in it. */
const grid = (slots: number) => 20_480 * (3 + slots) + 2 + 2 * slots;
const slotsFor = (soldiers: number) => Math.min(248, Math.max(24, soldiers));
const IDS = 9001;
/** Where the militia of a settlement goes in the setup of a battle, and where
 * reckon leaves how many are left. See reglas/milicia.blood. */
const CALLED = 33;
const STANDING = 34;
/** What each side carries: its arms and its clothing. See herreria.blood. */
const KIT = 35;
export type Kit = [arms: number, clothes: number];
/** The same for the guns of each side. See reglas/artilleria.blood. */
const GUNS = 40;
const SERVED = 42;
const CANNON = 3.5;
/** The lancers of the attack who ride, and those left. See montados.blood. */
const RIDING = 44;
const RODE = 45;
/** Level of the ditch and the palisade of the town. See reglas/zanja.blood. */
const ENCLOSED = 46;
/** Riders of an allied nation on each side, with how many left they turn back
 * and how many are alive in the end. See reglas/auxiliares.blood. */
const FRIENDS = 47;
const HOLD = 49;
const ALIVE = 51;
/** The doctrine of each side, how many of each unit it brings, counted among the
 * others too, and how many are left. See reglas/unidades.blood. */
const CREED = 53;
const MUSTERED = 55;
const REMAINED = 77;
const SORTS = UNITS.length;
/** Slot 11 of a soldier of the unit n is this less n, from 1. */
const OF_UNIT = -10;
/** With nobody of any unit an army is as long as always. */
const enlisted = (troops: Troops, units: number[]): Troops =>
  (units.some(Boolean) ? [...troops, 0, 0, ...units] : troops) as Troops;
/** Those of each side who already left the field, after its tail. */
const PARTED = 4;
export interface Allied {
  /** With how many of them left they turn back. */
  hold: number;
  /** How many there are, counted among the riders too. */
  n: number;
}
/** Its place in a town. */
export const MOAT = 33;
/** What slot 11 of a soldier says of a neighbour and of a lancer who rides. */
const LEVY = -1;
const LIGHT = -2;
/** And of a rider of an allied nation, who stays or who turns back. */
const ALLIED = -3;
const LEAVING = -4;

type Call = (...values: number[]) => number;
const engine = () =>
  new WebAssembly.Instance(binary).exports as unknown as Record<
    string,
    Call
  > & {
    memory: WebAssembly.Memory;
  };

let mark = "";
/** The version a browser with this same engine says it has: accounts.js works
 * it out in the same way. */
export async function version() {
  // Kept as text: a promise belongs to the room that made it.
  mark ||= await fingerprint();
  return mark;
}
async function fingerprint() {
  const bytes = Uint8Array.from(atob(file.split(",")[1]), (c) =>
    c.charCodeAt(0)
  );
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest).slice(0, 8), (n) =>
    n.toString(16).padStart(2, "0")
  ).join("");
}

let shared: ReturnType<typeof engine> | undefined;
let page = 0;
export function rule(op: number, a = 0, b = 0, c = 0, d = 0, e = 0) {
  shared ??= engine();
  return shared.rule(op, a, b, c, d, e);
}

/** As much as caminos.blood asks for, and where it reads and writes. */
const WAYS = 348_000;
const ZONES = 339_264;
const SHY = 340_000;
const TRAIL = 340_800;
/** More than these are not looked at: the numbers of each list end there. The
 * browser counts the same. */
export const MOST_ZONES = 300;
let ways = 0;
/** The easiest way between two cells for those who go: 0 warriors, 1 people on
 * foot or on horseback, 2 carts. It goes around some places if possible, and
 * keeps off others if that is not much longer. Every step is the number of a cell
 * and what it cost to get there. Nothing if there is no way. */
export function way(
  from: [number, number],
  to: [number, number],
  around: [number, number][],
  shy: [number, number][],
  who: number
): [number, number][] {
  shared ??= engine();
  ways ||= shared.memory.grow(Math.ceil((WAYS * 8) / 65_536)) * 65_536;
  const buffer = new Float64Array(shared.memory.buffer, ways, WAYS);
  for (const [start, list] of [
    [ZONES, around.slice(0, MOST_ZONES)],
    [SHY, shy.slice(0, MOST_ZONES)],
  ] as const) {
    buffer.set([list.length, ...list.flat()], start);
  }
  shared.way(ways, WAYS, ...from, ...to, who);
  return Array.from({ length: buffer[TRAIL] }, (_, n) => [
    buffer[TRAIL + 1 + n * 2],
    buffer[TRAIL + 2 + n * 2],
  ]);
}

/** Numbers with which reglas/poblacion.blood describes a settlement. */
const LIFE = 172;
let homes = 0;
/** Lets some hours go by in a settlement. */
export function live(household: number[]): number[] {
  shared ??= engine();
  homes ||= shared.memory.grow(1) * 65_536;
  const list = new Float64Array(shared.memory.buffer, homes, LIFE);
  list.fill(0);
  list.set(household);
  shared.live(homes, LIFE);
  return [...list];
}

export type Order = [number, number[], number, number, number, number];
export type Turn = [number, Order][];
export type Troops = [number, number, number];
export interface Outcome {
  /** Riders of an allied nation still alive on each side, wherever they are.
   * They are not counted among the troops. */
  allied: [number, number];
  foe: Troops;
  foeHero: boolean;
  /** Guns of each side that still have who serves them. */
  guns: [number, number];
  hero: boolean;
  left: Troops;
  /** How many are left of the neighbours who came out. */
  militia: number;
  /** Of the lancers who are left of the attack, how many are on horseback. */
  riding: number;
  won: boolean;
}
/** The setup of a battle with whatever came later: the neighbours who defend
 * their town, what each side carries, the guns of both, who rides and the
 * works around the town. */
export function withMore(
  setup: number[],
  {
    allied = [],
    creeds = [],
    guns: [ours, theirs],
    kits,
    militia,
    moat,
    riding,
    units = [],
  }: {
    /** Of the attack and of the defence. */
    allied?: (Allied | undefined)[];
    creeds?: number[];
    guns: number[];
    kits: (Kit | undefined)[];
    militia: number;
    moat: number;
    riding: number;
    units?: (number[] | undefined)[];
  }
) {
  const more = [
    [CALLED, militia],
    ...kits.flatMap((kit, side) =>
      (kit ?? []).map((level, n) => [KIT + side * 2 + n, level])
    ),
    [GUNS, ours],
    [GUNS + 1, theirs],
    [RIDING, riding],
    [ENCLOSED, moat],
    ...allied.map((some, side) => [FRIENDS + side, some?.n ?? 0]),
    ...allied.map((some, side) => [HOLD + side, some?.hold ?? 0]),
    ...creeds.map((creed, side) => [CREED + side, creed]),
    ...units.flatMap((some, side) =>
      (some ?? []).map((n, unit) => [MUSTERED + side * SORTS + unit, n])
    ),
  ].filter(([, n]) => n);
  if (!more.length) {
    return setup;
  }
  const last = more.at(-1)?.[0] ?? 0;
  const all = [...setup, ...new Array(last + 1 - setup.length).fill(0)];
  for (const [slot, n] of more) {
    all[slot] = n;
  }
  return all;
}
/** A battle nobody came to lead: strength on paper and three rolls of luck. */
export function reckon(setup: number[]): Outcome {
  shared ??= engine();
  page ||= shared.memory.grow(Math.ceil((AUX * 8) / 65_536)) * 65_536;
  const aux = new Float64Array(shared.memory.buffer, page, AUX);
  // Most setups are shorter, and must not find what the last one left.
  aux.fill(0, IDS, IDS + REMAINED + 2 * SORTS);
  aux.set(setup, IDS);
  shared.reckon(page, AUX, Math.random(), Math.random(), Math.random());
  const [won, l, f, j, hero, fl, ff, fj, foeHero] = aux.subarray(IDS + 24);
  const [mine, theirs] = [0, 1].map((side) => {
    const at = IDS + REMAINED + side * SORTS;
    return [...aux.subarray(at, at + SORTS)];
  });
  return {
    allied: [aux[IDS + ALIVE], aux[IDS + ALIVE + 1]],
    foe: enlisted([fl, ff, fj], theirs),
    foeHero: foeHero > 0,
    guns: [aux[IDS + SERVED], aux[IDS + SERVED + 1]],
    hero: hero > 0,
    left: enlisted([l, f, j], mine),
    militia: aux[IDS + STANDING],
    riding: aux[IDS + RODE],
    won: won > 0,
  };
}
/** How many turns go by between two times that a room is written down. */
export const SAVE_EVERY = 50;
/** The last turn that a room could have reached without being written again. */
export const beforeSaving = (turn: number) =>
  (Math.floor(turn / SAVE_EVERY) + 1) * SAVE_EVERY - 1;
export const TAKE = 8;
export const LEAVE = 9;
export const SURRENDER = 7;
export const command = (op: number): Order => [op, [], 0, 0, 0, 0];

const whole = (n: unknown, max: number): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;

/** What a browser may order, with the highest value of its fourth number. The
 * command, 8 and 9, only comes from the server. To allow another, add it here. */
const ALLOWED: ReadonlyMap<unknown, number> = new Map([
  [1, 14],
  [2, 14],
  [3, 14],
  [4, 14],
  [5, 14],
  [6, 14],
  [SURRENDER, 14],
  [10, 0],
  [11, 3],
  [12, 2],
]);

/** The highest identifier that anybody could ask for. Which ones there are, and
 * whose, is for the engine to say. */
const LAST = 1e6;
/** Complete order from a browser, or null when any part is out of range. */
export function readOrder(value: unknown): Order | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const [op, ids = [], target = 0, kind = 0, x = 0, z = 0] = value;
  const most = ALLOWED.get(op);
  if (
    !(
      most !== undefined &&
      Array.isArray(ids) &&
      ids.every((id) => whole(id, LAST)) &&
      whole(target, LAST) &&
      whole(kind, most) &&
      Number.isFinite(x) &&
      Number.isFinite(z)
    )
  ) {
    return null;
  }
  return [op, ids, target, kind, x, z];
}

/** Two people with a base each, instead of two armies that meet. */
export interface Match {
  factions: [number, number];
  map: number;
  skills: [number, number];
}
export class Field {
  readonly w: Float64Array;
  private readonly aux: Float64Array;
  private readonly at: number;
  private readonly ways: number;
  private readonly size: number;
  private readonly blood = engine();
  private readonly room: ReturnType<typeof layout>;

  constructor(setup: number[] | Match) {
    const { memory } = this.blood;
    this.room = layout(Array.isArray(setup) ? rule(26, bodies(setup)) : 0);
    const { room } = this;
    const pages = (bytes: number) =>
      memory.grow(Math.ceil(bytes / 65_536)) * 65_536;
    this.at = pages((room.world + room.aux) * 8);
    const aux = this.at + room.world * 8;
    // Where there is a barracks, more will come.
    let soldiers = 64;
    if (Array.isArray(setup)) {
      new Float64Array(memory.buffer, aux, room.aux).set(setup, IDS);
      this.blood.deploy(this.at, room.world, aux, room.aux);
      const w = new Float64Array(memory.buffer, this.at, room.world);
      soldiers = 0;
      for (let i = 32; i < w[0]; i += 24) {
        soldiers += Number(w[i] > 1 && w[i] <= 4);
      }
    } else {
      // The same arguments as joinField, in the main.js of the browser.
      const { factions, map, skills } = setup;
      const ground = rule(220, map);
      const [one, two] = factions;
      this.blood.start(this.at, room.world, one, ground, two, ...skills);
    }
    this.size = grid(slotsFor(soldiers));
    this.ways = pages(this.size * 2);
    // Asking for memory moves the rest, so the views come last.
    this.w = new Float64Array(memory.buffer, this.at, room.world);
    this.aux = new Float64Array(memory.buffer, aux, room.aux);
  }

  get over() {
    return this.w[2] !== 0;
  }

  step() {
    const { room } = this;
    const aux = this.at + room.world * 8;
    this.blood.advance(
      this.at,
      room.world,
      aux,
      room.aux,
      this.ways,
      this.size,
      0.05
    );
  }

  /** One turn: the orders it carries and then two steps of the engine. */
  turn(orders: Turn) {
    const { room } = this;
    const aux = this.at + room.world * 8;
    for (const [team, [op, all, target, kind, x, z]] of orders) {
      const ids = all.slice(0, room.aux - room.ids);
      this.aux.set(ids, room.ids);
      this.blood.issue(
        this.at,
        room.world,
        aux,
        room.aux,
        team,
        op,
        ids.length,
        target,
        kind,
        x,
        z
      );
    }
    this.step();
    this.step();
  }

  /** Lets the lieutenants in command finish on their own. */
  finish() {
    for (let n = 0; n < 9700 && !this.over; n++) {
      this.step();
    }
  }

  outcome(): Outcome {
    const count = (team: number, hero: boolean): Troops => [
      this.count(2, team),
      this.count(3, team),
      this.count(4, team) - Number(hero),
    ];
    const hero = this.leader(0);
    const foeHero = this.leader(1);
    const militia = this.marked(2, LEVY);
    const foe = count(1, foeHero);
    foe[0] -= militia;
    // Lancers on horseback are lancers again.
    const riding = this.marked(4, LIGHT);
    const left = count(0, hero);
    const allied: [number, number] = [0, 0];
    for (const side of [0, 1]) {
      const here = this.marked(4, ALLIED, side) + this.marked(4, LEAVING, side);
      (side ? foe : left)[2] -= here;
      allied[side] = here + this.w[this.room.tail + PARTED + side];
    }
    left[0] += riding;
    left[2] -= riding;
    const units = [0, 1].map((side) =>
      UNITS.map((_, unit) =>
        [2, 3, 4].reduce(
          (n, kind) => n + this.marked(kind, OF_UNIT - 1 - unit, side),
          0
        )
      )
    );
    return {
      allied,
      foe: enlisted(foe, units[1]),
      foeHero,
      guns: [this.count(CANNON, 0), this.count(CANNON, 1)],
      hero,
      left: enlisted(left, units[0]),
      militia,
      riding,
      won: this.w[2] === 1,
    };
  }

  hash() {
    let h = 2_166_136_261;
    const { buffer, byteOffset } = this.w;
    for (const n of new Uint32Array(buffer, byteOffset, this.w.length * 2)) {
      // biome-ignore lint/suspicious/noBitwiseOperators: FNV hash shared with the browser.
      h = Math.imul(h ^ n, 16_777_619);
    }
    // biome-ignore lint/suspicious/noBitwiseOperators: Unsigned like the browser's.
    return h >>> 0;
  }

  private count(kind: number, team: number) {
    return this.blood.command(this.at, this.room.world, 12, kind, team, 0, 0);
  }

  /** Soldiers of a kind who are not of the line, by what slot 11 says. */
  private marked(kind: number, mark: number, team?: number) {
    let n = 0;
    for (let i = 32; i < this.w[0]; i += 24) {
      n += Number(
        this.w[i] === kind &&
          this.w[i + 11] === mark &&
          (team === undefined || this.w[i + 1] === team)
      );
    }
    return n;
  }

  private leader(team: number) {
    const generation = this.w[14 + 12 * team];
    for (let i = 32; generation && i < this.w[0]; i += 24) {
      if (this.w[i] === 4 && this.w[i + 19] === generation) {
        return this.w[i + 1] === team;
      }
    }
    return false;
  }
}
