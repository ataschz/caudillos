// Keep the five numeric slots stable for saves from Dominios.
import { start } from "./motor.js";
export const civs = [
  [
    "Unitarios porteños",
    "Caballería con un 35 % más de ataque.",
    "Buenos Aires",
    "Juan Lavalle",
    4,
    "Coracero de Lavalle",
    7,
    "Academia militar",
  ],
  [
    "Liga del Interior",
    "Fusileros con un 35 % más de ataque.",
    "Córdoba",
    "José María Paz",
    3,
    "Fusilero veterano",
    7,
    "Maestranza",
  ],
  [
    "Federales bonaerenses",
    "Producción de alimentos un 50 % más rápida.",
    "Buenos Aires",
    "Juan Manuel de Rosas",
    4,
    "Colorado del Monte",
    9,
    "Saladero",
  ],
  [
    "Federales del Litoral",
    "Marcha +15 %, madera +20 % y edificios defensivos, cuarteles y casas con un 35 % más de vida.",
    "Santa Fe",
    "Estanislao López",
    2,
    "Lancero del Litoral",
    7,
    "Astillero fluvial",
  ],
  [
    "Federales del Interior",
    "Los lanceros cuestan 20 alimentos menos. Extracción de oro +20 %.",
    "La Rioja",
    "Facundo Quiroga",
    2,
    "Montonero",
    7,
    "Campamento montonero",
  ],
];
/** Name, what it does in a practice battle and what it does in the world. */
export const skills = [
  ["Sin habilidad", "Partida de la primera Alpha", ""],
  [
    "Logística",
    "Empezás con 100 de madera extra.",
    "Tus pueblos producen un 10 % más de madera.",
  ],
  [
    "Veteranía",
    "Tus soldados tienen un 15 % más de vida.",
    "En las batallas donde está tu caudillo, tus soldados tienen un 15 % más de vida.",
  ],
  [
    "Baqueano",
    "Todas tus unidades se mueven un 10 % más rápido.",
    "El ejército donde va tu caudillo marcha y pelea un 10 % más rápido. Tus chasquis también van más rápido.",
  ],
];
export const maps = [
  ["Paso del Salado", "Dos puentes cruzan el río. Protegé los accesos."],
  ["Llanura del Litoral", "Praderas abiertas y abundantes bosques."],
  ["Sierras de Córdoba", "Dos pasos estrechos entre las sierras."],
  ["Lagunas del Sur", "Dos lagunas dejan un corredor central rico en oro."],
];
export const names = [
  "",
  "Peón",
  "Lancero",
  "Fusilero",
  "Jinete",
  "Comandancia",
  "Casa",
  "Cuartel",
  "Mangrullo",
  "Granja",
  "Frutales",
  "Monte",
  "Veta de oro",
  "Cantera",
  "Movilización",
  "Galpón",
  "Pulpería",
];
// The rules number it between a rifleman and a rider.
names[3.5] = "Cañón";
names[17] = "Palo a pique";
export function unitName(kind, faction) {
  const c = civs[faction];
  if (c && kind === c[4]) return c[5];
  if (c && kind === c[6]) return c[7];
  return names[kind];
}
export const resources = ["Alimento", "Madera", "Oro", "Piedra"];
/** What the settlements of the world keep. A battle has no use for hides. */
export const wares = [...resources, "Cueros"];
export const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
/** The rules of the persistent world, straight from Blood. */
export function rulebook(module) {
  const { rule } = start(module);
  return (op, a = 0, b = 0, c = 0, d = 0, e = 0) => rule(op, a, b, c, d, e);
}
// Every rule of the match lives in the Blood engine. This class only shares its
// memory with the interface and turns numbers into friendlier calls.
const WORLD = 8192,
  EVENTS = 6000,
  // Where the setup of a battle goes.
  SETUP = 9001,
  LOST = 45;
/** The buffers for so many bodies beyond the usual 248, as reglas/aforo.blood
 * reads them: how long they are, where the identifiers of an order go, where what
 * there was before the step is, and what each side knows of the other. */
const layout = (more) => ({
  world: more ? 11498 + 36 * more : WORLD,
  aux: more ? 15848 + 25 * more : 9600,
  ids: more ? 15600 + 24 * more : SETUP,
  before: more ? 9600 : 0,
  bodies: 6000 + 24 * more,
  most: 248 + more,
  seen: 7936 + 32 * more,
  met: 8184 + 33 * more,
});
/** Everybody who goes to a battle, by its setup: leaders, troops, neighbours and
 * guns of both. */
const MEN = [3, 4, 5, 6, 9, 10, 11, 12, 33, 40, 41];
export const bodies = (setup) =>
  MEN.reduce((n, slot) => n + (setup[slot] || 0), 0);
/** Room for the paths, in numbers of 16 bits: see reglas/routes.blood. With a
 * slot for each soldier, nobody loses the way that another one still needs. It
 * changes how long a step takes and never what happens in it. */
const grid = (slots) => 160 * 128 * (3 + slots) + 2 + 2 * slots,
  slotsFor = (soldiers) => clamp(soldiers, 24, 248);
/** What the rules call the ground of a new battle: the map and what it has. */
export const battleground = (rule, map) => rule(220, map);
export class Game {
  static restore(module, { civ, map, enemy, data, ai }) {
    if (
      !Array.isArray(data) ||
      data.length !== WORLD ||
      !Number.isInteger(data[0]) ||
      data[0] > 6000 ||
      !skills[data[13]]
    )
      throw new Error("Partida incompatible");
    const game = new Game(module, civ, map, enemy);
    game.w.set(data);
    // Saves from before the rival moved to Blood keep these outside the buffer.
    // Those from before the fog go on without it.
    const ground = data[28] - 1,
      whole = ground > 9 && ground < 2560 && ground % 10 === map;
    game.w.set([(whole ? ground : map) + 1, ai.aiTime, ai.raid, ai.round], 28);
    // Initial rosters can differ between releases. Resolve entity IDs from the save.
    game.bases = game.findBases();
    if (!game.bases.every(Boolean)) throw new Error("Falta una comandancia");
    return game;
  }
  /** Two armies of the persistent world, laid out by the server's numbers. */
  static battle(module, setup, me) {
    const game = new Game(module, setup[1], setup[0], setup[7], 0, {
      me,
      call: "deploy",
      setup,
    });
    game.battle = true;
    return game;
  }
  /** A settlement at peace, to look at. */
  static village(module, { map, civ, hero, troops, levels }) {
    const setup = new Array(24).fill(0);
    setup.splice(0, 7, map, civ, 0, hero ? 1 : 0, ...troops);
    setup.splice(14, 10, ...levels.slice(0, 10));
    return new Game(module, civ, map, (civ + 1) % 5, 0, {
      call: "village",
      setup,
    });
  }
  constructor(
    module,
    civ = 0,
    map = 0,
    enemy = (civ + 1) % 5,
    skill = 0,
    { me = 0, foe = -1, call, setup } = {},
  ) {
    const engine = start(module);
    const room = layout(
        call === "deploy" ? engine.rule(26, bodies(setup), 0, 0, 0, 0) : 0,
      ),
      { world: WORLD, aux: AUX } = room;
    this.room = room;
    const pages = (bytes) =>
      engine.memory.grow(Math.ceil(bytes / 65536)) * 65536;
    const ptr = pages((WORLD + AUX) * 8),
      aux = ptr + WORLD * 8;
    // foe is the talent of a second person. Without one, Blood plays that side.
    if (call) {
      new Float64Array(engine.memory.buffer, aux, AUX).set(setup, SETUP);
      engine[call](ptr, WORLD, aux, AUX);
    } else engine.start(ptr, WORLD, civ, map, enemy, skill, foe);
    // Where there is a barracks, more will come.
    let soldiers = call ? 0 : 64;
    if (call === "deploy") {
      const w = new Float64Array(engine.memory.buffer, ptr, WORLD);
      for (let i = 32; i < w[0]; i += 24) if (w[i] > 1 && w[i] <= 4) soldiers++;
    }
    const size = grid(slotsFor(soldiers)),
      ways = pages(size * 2);
    // Asking for memory moves the rest, so the views come last.
    const { buffer } = engine.memory;
    this.w = new Float64Array(buffer, ptr, WORLD);
    this.aux = new Float64Array(buffer, aux, AUX);
    // Positions before the last step, for the renderer to interpolate.
    this.previous = this.aux.subarray(room.before, room.before + room.bodies);
    this.cmd = (op, a = 0, b = 0, c = 0, d = 0) =>
      engine.command(ptr, WORLD, op, a, b, c, d);
    this.advance = (dt) => engine.advance(ptr, WORLD, aux, AUX, ways, size, dt);
    this.march = (count, target, x, z) =>
      engine.order(ptr, WORLD, aux, AUX, count, target, x, z);
    this.issue = (team, [op, ids = [], target = 0, k = 0, x = 0, z = 0]) => {
      this.aux.set(ids.slice(0, room.most), room.ids);
      const count = Math.min(ids.length, room.most);
      return engine.issue(
        ptr,
        WORLD,
        aux,
        AUX,
        team,
        op,
        count,
        target,
        k,
        x,
        z,
      );
    };
    this.rule = (op, a = 0, b = 0, c = 0, d = 0, e = 0) =>
      engine.rule(op, a, b, c, d, e);
    this.map = map % 10;
    this.civs = [civ, enemy];
    this.events = [];
    this.me = me;
    this.head = 4 + 12 * me;
    // Colours on screen. Two leaders of the same faction must not look alike.
    this.skins = [civ, enemy];
    if (civ === enemy) this.skins[1 - me] += 5;
    this.leaders = [];
    this.link = null;
    this.bases = this.findBases();
  }
  /** Level of the ditch and the palisade around the town that is attacked. */
  get works() {
    return this.battle && Math.floor((this.w[28] - 1) / 80) % 2
      ? this.w[19]
      : 0;
  }
  /** Whether it has hills, and how high a place is. */
  get hilly() {
    return Math.floor((this.w[28] - 1) / 20) % 2 === 1;
  }
  height(x, z) {
    return this.cmd(14, x, z);
  }
  /** Rounds of trees, each [x, z, how wide], with their twins. */
  get woods() {
    const list = [];
    for (let n = 0, r; (r = this.cmd(16, n, 2)); n++) {
      const [x, z] = [this.cmd(16, n, 0), this.cmd(16, n, 1)];
      // Those that a town cleared to raise its works are no longer there.
      if (r > 0.01) list.push([x, z, r], [-x, -z, r]);
    }
    return list;
  }
  /** Whether a place is among the trees. */
  wood(x, z) {
    return this.cmd(15, x, z) === 1;
  }
  get foggy() {
    return Math.floor((this.w[28] - 1) / 10) % 2 === 1;
  }
  /** With the last blow the fog lifts for both. */
  get over() {
    return this.w[2] > 0;
  }
  /** What you know of an entity: 2 is in sight, 1 a building seen before. */
  known(i) {
    const team = this.w[i + 1];
    if (team === this.me || team > 1 || !this.foggy || this.over) return 2;
    return this.w[this.room.seen + (i - 32) / 24];
  }
  /** Of all there is, what you know about. */
  shown() {
    return this.all().filter((i) => this.known(i));
  }
  /** Your people and buildings, and how far each one sees. */
  eyes() {
    const { w } = this;
    return this.all(this.me).map((i) => [w[i + 2], w[i + 3], this.cmd(13, i)]);
  }
  /** Nobody in sight for so long that the dust of the others gives them away. */
  get dusty() {
    return (
      !!this.battle &&
      this.foggy &&
      this.w[1] - this.w[this.room.met + this.me] >= LOST
    );
  }
  get aiTime() {
    return this.w[29];
  }
  get raid() {
    return this.w[30];
  }
  get round() {
    return this.w[31];
  }
  // Gives your own orders. Against a person they first run on a copy, for an
  // immediate answer, and take effect when the server returns them in a turn.
  act(commands) {
    if (!this.link) return commands.map((c) => this.issue(this.me, c));
    const now = this.w.slice();
    const results = commands.map((c) => this.issue(this.me, c));
    this.w.set(now);
    commands.forEach((c, n) => results[n] > 0 && this.link.order(c));
    return results;
  }
  fingerprint() {
    const { buffer, byteOffset } = this.w;
    let h = 2166136261;
    for (const n of new Uint32Array(buffer, byteOffset, this.w.length * 2))
      h = Math.imul(h ^ n, 16777619);
    return h >>> 0;
  }
  findBases() {
    return [0, 1].map((team) => this.all(team).find((i) => this.w[i] === 5));
  }
  all(team) {
    const a = [];
    for (let i = 32; i < this.w[0]; i += 24)
      if (this.w[i] && (team === undefined || this.w[i + 1] === team))
        a.push(i);
    return a;
  }
  leader(team = this.me) {
    const generation = this.w[14 + 12 * team];
    return (
      (generation &&
        this.all(team).find(
          (i) => this.w[i] === 4 && this.w[i + 19] === generation,
        )) ||
      0
    );
  }
  prices(k, team = this.me) {
    return resources.map((_, r) => this.cmd(3, k, r, this.civs[team]));
  }
  order(ids, j = 0, x = 0, z = 0) {
    this.aux.set(ids, this.room.ids);
    this.march(ids.length, j, x, z);
  }
  valid(k, x, z) {
    return this.cmd(9, k, x, z) === 1;
  }
  land(x, z, margin = 0) {
    return this.cmd(10, x, z, margin) === 1;
  }
  step(dt = 0.05) {
    if (this.w[2]) return;
    this.advance(dt);
    const { aux } = this;
    for (let n = 0, e = EVENTS + 1; n < aux[EVENTS]; n++, e += 10) {
      const [what, x, z, k, tx, tz, flight, i, j] = aux.subarray(e, e + 9);
      if (what === 1) this.events.push({ raid: true });
      else if (what === 2) this.events.push({ x, z, k, tx, tz, flight });
      else if (what === 3) this.events.push({ death: true, x, z, k });
      else this.events.push({ x, z, k, tx, tz, i, j });
    }
  }
}
/** Text from a person, ready to sit inside HTML. */
export const safe = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
