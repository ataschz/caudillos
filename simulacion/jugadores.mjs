// Caudillos who play by themselves, with the same orders that the page sends.
// How they look after a town is the same for everybody, and comes from the
// review of the mechanics of 2026-12-30. What sets them apart is how much they
// play, their class, and what they do besides, in `conductas`.
//
// They never cheat: they see what the game tells them and nothing else. And they
// never forget anything, so a real person goes slower than one of their class.
import { readFileSync } from "node:fs";
import {
  clock,
  DAY,
  HOUR,
  OUTER,
  PLACES,
  province,
  REPO,
  rule,
  STALLS,
  workAt,
} from "./mundo.mjs";

const { ledger } = await import(`file://${REPO}juego/src/poblacion.js`);
/** What a town makes, eats and pays, as the page tells it. */
export const sums = ledger(
  new WebAssembly.Module(readFileSync(`${REPO}reglas/engine.wasm`)),
);
export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const FIVE = [0, 1, 2, 3, 4];
/** Leagues from a town to a place of the map, `[id, x, y, …]`. */
export const far = (t, [, x, y]) => Math.hypot(x - t.x, y - t.y);
const all = PLACES.map((_, n) => n);
const [HOME, STORE, HOUSES, BARRACKS, TOWER, SHOP, POSTA] = [
    0, 5, 6, 7, 8, 9, 16,
  ],
  [FORGE, HEALTH, PARK, STABLE, DITCH] = [17, 18, 19, 32, 33];
const [CRAFT, JERKY, SALTING] = [22, 5, 4];
export const WORKS = {
  HOME,
  STORE,
  HOUSES,
  BARRACKS,
  TOWER,
  SHOP,
  POSTA,
  FORGE,
  HEALTH,
  PARK,
  STABLE,
  DITCH,
};

/** The four classes of plan-revision/simulacion/sitios.py, with its numbers:
 * how many there were on day 4.4, what part of their men are soldiers and how
 * many stop playing each week. `visits` is how many times a day they come in,
 * and `skip` how often they let one go by. */
export const CLASSES = {
  casual: { n: 219, arms: 0.22, leave: 0.3, visits: 1, skip: 0.6, moves: 3 },
  liviano: { n: 85, arms: 0.43, leave: 0.15, visits: 6, skip: 0.3, moves: 14 },
  medio: { n: 65, arms: 0.65, leave: 0.07, visits: 11, skip: 0.2, moves: 99 },
  fuerte: { n: 81, arms: 0.9, leave: 0.03, visits: 12, skip: 0.15, moves: 99 },
};
/** What each one wants to build more than the rest. */
const TASTES = {
  parejo: {},
  campo: {
    9: 1.2,
    5: 1.2,
    6: 1.1,
    7: 0.6,
    8: 0.5,
    17: 0.5,
    18: 0.4,
    19: 0.3,
    33: 0.4,
  },
  armas: { 7: 1.2, 6: 1.15, 17: 0.9, 18: 0.9, 19: 0.6, 32: 1, 8: 0.5, 33: 0.4 },
  zanja: { 33: 1, 8: 1.1, 7: 1, 17: 0.9, 18: 0.8, 16: 0.5, 19: 0.5 },
};
const USUAL = {
  0: 1.1,
  5: 1.05,
  8: 0.7,
  16: 0.6,
  17: 0.6,
  18: 0.6,
  19: 0.4,
  32: 0.6,
  33: 0.5,
};

const costOf = (t, n, level) =>
  FIVE.map((r) =>
    STALLS.includes(n)
      ? rule(301, 0, level, r)
      : rule(1, workAt(n, t.land), level, r),
  );
/** Argentina is three hours behind. */
const hourOf = (t) => Math.floor(((t / HOUR - 3) % 24) + 24) % 24;

export class Player {
  constructor(
    world,
    id,
    { kind, leader, rnd, taste, user = id, conducts = [] },
  ) {
    Object.assign(this, { conducts, id, kind, leader, rnd, user, world });
    this.class = CLASSES[kind];
    this.taste =
      taste ??
      ["parejo", "parejo", "campo", "armas", "zanja"][Math.floor(rnd() * 5)];
    const wants = { ...USUAL, ...TASTES[this.taste] };
    this.wants = PLACES.map((p, n) =>
      p
        ? (wants[n] ?? (STALLS.includes(n) ? 0.8 : 1)) * (0.9 + 0.2 * rnd())
        : 0,
    );
    const go = world.seat(id, leader, user);
    this.ask = go;
    /** What was refused, without numbers or names, and how often. */
    this.refused = new Map();
    this.done = new Map();
    this.memo = {};
    // Everybody has hours of their own, between eight and midnight.
    this.hours = Array.from({ length: this.class.visits }, (_, n) =>
      Math.floor(8 + ((n + rnd()) * 16) / this.class.visits),
    );
    this.minute = Math.floor(rnd() * 60);
  }

  /** When they will come in again. */
  next(after = clock.now) {
    for (let h = 1; h < 24 * 30; h++) {
      const t =
        Math.floor(after / HOUR) * HOUR + h * HOUR + this.minute * 60_000;
      if (this.hours.includes(hourOf(t)) && this.rnd() >= this.class.skip)
        return t;
    }
    return after + 30 * DAY;
  }

  async order(op, rest = {}) {
    const answer = await this.ask(op, rest);
    const name =
      rest.kind && typeof rest.kind === "string" ? `${op}:${rest.kind}` : op;
    if (answer.status !== 200) {
      const why = `${name}: ${plain(answer.data.error)}`;
      this.refused.set(why, (this.refused.get(why) ?? 0) + 1);
      this.why = answer.data.error;
      return false;
    }
    this.now = answer.data;
    this.done.set(name, (this.done.get(name) ?? 0) + 1);
    return true;
  }

  /** The towns that are theirs to build in, the first one first. */
  get towns() {
    return (this.now?.towns ?? []).filter((t) => !t.city);
  }
  town(id) {
    return this.now.towns.find((t) => t.id === id);
  }
  can(t, price, times = 1) {
    return price.every((v, r) => t.res[r] >= v * times);
  }
  /** What the map tells them, asked once in each visit. */
  async map() {
    if (this.chart) return this.chart;
    if (await this.order("estado", { mapa: true })) this.chart = this.now.map;
    return (this.chart ??= { towns: [], armies: [], posts: [] });
  }

  async found() {
    const lands = { ...(await this.map()) }.lands?.[this.leader.faction] ?? [];
    this.chart = undefined;
    const from = lands.length ? lands : [1];
    const name = "Pueblo";
    for (let n = 0; n < 4; n++) {
      const province = this.home ?? from[Math.floor(this.rnd() * from.length)];
      this.home = undefined;
      if (await this.order("fundacion", { name, province })) return true;
    }
    return false;
  }

  async visit() {
    this.chart = undefined;
    this.left = this.class.moves;
    if (!(await this.order("estado"))) return;
    if (!this.towns.length) {
      if (this.out || !(await this.found())) return;
    }
    for (const { id } of this.towns) {
      await this.affairs(id);
      await this.build(id);
      await this.recruit(id);
      await this.employ(id);
      if (this.left <= 0) break;
    }
    if (this.towns.length && this.kind !== "casual") {
      await this.hunt();
      for (const conduct of this.conducts)
        if (this.towns.length) await conduct.visit(this);
    }
    if (this.now.reports.some((r) => !r.seen)) await this.order("leer");
  }

  // The town -------------------------------------------------------------------

  level(t, n) {
    const waits = t.espera?.what === n && !t.espera.why;
    return (
      t.levels[n] +
      t.jobs.filter((j) => j.kind === "obra" && j.what === n).length +
      Number(waits)
    );
  }

  landOf(t) {
    return province(t.x, t.y);
  }
  /** Whether its land has a craft: on the plains it is the Saladero. */
  craft(t) {
    return Boolean(t.region) && rule(630, this.landOf(t)) > 0;
  }

  /** What could begin now, from the most wanted to the least. */
  options(t) {
    const lv = (n) => this.level(t, n),
      home = t.levels[HOME],
      cap = rule(4, Math.min(10, lv(STORE))),
      stalls = STALLS.filter((n) => lv(n)).length,
      outer = OUTER.filter((n) => lv(n)).length;
    return all
      .filter((n) => {
        const level = lv(n) + 1;
        if (!this.wants[n] || level > 10 || t.espera?.what === n) return false;
        if (STALLS.includes(n))
          return (
            level > 1 ||
            (stalls < this.pitches(t) && this.trade(t) !== undefined)
          );
        const work = workAt(n, t.land);
        // What the people of each region make, where they make something.
        if (work === CRAFT && !this.craft(t)) return false;
        if (home < rule(19, work)) return false;
        if (level === 1 && OUTER.includes(n) && outer >= rule(300, home))
          return false;
        // A pit that is worn out gives no more.
        if ([3, 4].includes(work) && t.minas[n]?.[0] >= 1) return false;
        return Math.max(...costOf(t, n, level)) <= cap || n === STORE;
      })
      .sort(
        (a, b) => (lv(a) + 0.5) / this.wants[a] - (lv(b) + 0.5) / this.wants[b],
      );
  }
  /** Places for shops that its market gives. */
  pitches(t) {
    const great = t.grand?.[SHOP];
    return rule(303, t.levels[SHOP]) + (great ? rule(724, 9, great, 0) : 0);
  }
  trade(t) {
    const have = t.shops.map(Math.abs);
    if (t.espera?.trade) have.push(t.espera.trade);
    // On the plains the Saladero has a place of its own.
    if (this.craft(t) && rule(630, this.landOf(t)) - 1 === JERKY)
      have.push(SALTING);
    const usual = [1, 2, 3, this.taste === "armas" ? 7 : 6];
    // Only a great market has room for the rest.
    const shops = [...new Set([...usual, 7, 6, 5, 4])];
    return shops.find(
      (k) => !have.includes(k) && t.levels[HOME] >= rule(304, k),
    );
  }

  /** Changes what is left over for what is missing, in the market. */
  async exchange(id, price) {
    const t = this.town(id);
    if (!t.levels[SHOP]) return false;
    const rate = Math.max(
        rule(81, t.levels[SHOP], this.now.era?.day ?? 5, 0),
        0.5,
      ),
      missing = FIVE.map((r) => Math.max(0, price[r] - t.res[r])),
      over = FIVE.map((r) => Math.max(0, t.res[r] - price[r] - (r ? 0 : 200)));
    if (sum(missing) / rate > sum(over) * 0.95) return false;
    for (const take of FIVE) {
      let left = missing[take] ? missing[take] + 3 : 0;
      for (const give of FIVE.filter((g) => g !== take).sort(
        (a, b) => over[b] - over[a],
      )) {
        if (left <= 0) break;
        const amount = Math.min(
          Math.floor(over[give]),
          Math.ceil(left / rate) + 2,
        );
        if (amount < 5) continue;
        if (!(await this.order("cambiar", { town: id, give, take, amount })))
          return false;
        over[give] -= amount;
        left -= amount * rate;
      }
    }
    return this.can(this.town(id), price);
  }

  async build(id) {
    for (let tries = 0; tries < 8 && this.left > 0; tries++) {
      const t = this.town(id);
      if (!t) return;
      const going = t.jobs.filter((j) => j.kind === "obra");
      if (going.length >= 2) break;
      const s = sums(t);
      let list = this.options(t);
      const first = (ns) =>
        (list = [...new Set([...ns.filter((n) => list.includes(n)), ...list])]);
      if (s.net[0] < 10)
        first(list.filter((n) => workAt(n, t.land) === 1).slice(0, 1));
      if (s.able - s.clerks - s.needed < 3 && t.people + t.mouths > t.room - 12)
        first([HOUSES]);
      first(
        [2, 3, 4, HOME, BARRACKS, HOUSES, STORE, SHOP].filter(
          (n) => this.level(t, n) < (n === HOME ? 2 : 1),
        ),
      );
      if (!list.length) break;
      const price = (n) => costOf(t, n, this.level(t, n) + 1);
      let n = list
        .slice(0, 7)
        .find((n) => this.can(t, price(n)) && !going.some((j) => j.what === n));
      if (n === undefined && (await this.exchange(id, price(list[0]))))
        n = list[0];
      if (n === undefined) break;
      this.left--;
      if (!(await this.order("construir", this.work(this.town(id), n))))
        this.wants[n] *= 0.5;
    }
    const t = this.town(id);
    if (!t || this.kind === "casual" || t.espera) return;
    if (t.jobs.filter((j) => j.kind === "obra").length < 2) return;
    const [n] = this.options(t);
    if (n !== undefined)
      await this.order("construir", { ...this.work(t, n), espera: true });
  }
  work(t, what) {
    const isNew = STALLS.includes(what) && !this.level(t, what);
    return { town: t.id, what, trade: isNew ? this.trade(t) : undefined };
  }

  /** As many soldiers as those of their class have. */
  async recruit(id) {
    const t0 = this.town(id);
    if (!t0?.levels[BARRACKS] || this.left <= 0) return;
    const most = this.now.tropa.limit ?? Number.POSITIVE_INFINITY;
    let want =
      Math.min(most, Math.floor(t0.room * 0.24)) * this.class.arms -
      this.now.tropa.used;
    const s = sums(t0);
    if (s.net[0] < 0 || s.net[2] < 2) return;
    for (let k = 0; k < 3 && want >= 1; k++) {
      const t = this.town(id);
      if (t.jobs.filter((j) => j.kind === "tropa").length >= 5) break;
      const [kind] = [2, 3, 4]
        .filter(
          (q) =>
            t.levels[BARRACKS] >= rule(10, q) && (q !== 4 || t.herd.horses > 0),
        )
        .sort((a, b) => t.troops[a - 2] - t.troops[b - 2]);
      if (!kind) return;
      const part = this.taste === "armas" ? 0.6 : 0.4;
      const count = Math.floor(
        Math.min(
          50,
          want,
          t.folk[7],
          kind === 4 ? t.herd.horses : 99,
          ...FIVE.map((r) => {
            const price = rule(8, kind, r, this.leader.faction);
            return price ? (t.res[r] * part) / price : 99;
          }),
        ),
      );
      if (
        count < 1 ||
        !(await this.order("entrenar", { town: id, what: kind, count }))
      )
        break;
      want -= count;
    }
  }

  /** Hired hands for whatever is missing the most, if there is gold for them. */
  async employ(id) {
    const t = this.town(id);
    if (!t || this.kind === "casual" || this.left <= 0) return;
    const s = sums(t, { hands: [0, 0, 0, 0, 0] });
    let idle = Math.floor(s.idle),
      gold = s.net[2] * 0.6;
    const hands = [0, 0, 0, 0, 0];
    for (const r of [2, 0, 3, 1, 4].sort((a, b) => t.res[a] - t.res[b])) {
      if (idle < 1 || gold < 4) break;
      const levels = sum(
        all
          .filter(
            (n) =>
              workAt(n, t.land) === [1, 2, 3, 4, 10][r] &&
              !(t.minas[n]?.[0] >= 1),
          )
          .map((n) => t.levels[n]),
      );
      if (!levels) continue;
      const n = Math.max(
        0,
        Math.min(Math.floor(rule(84, levels)), idle, Math.floor(gold / 4)),
      );
      hands[r] = n;
      idle -= n;
      gold -= n * 4;
    }
    for (const r of FIVE)
      if (Math.abs(hands[r] - t.hands[r]) > 2)
        await this.order("conchabar", { town: id, good: r, count: hands[r] });
  }

  async affairs(id) {
    const council = () => this.now.cabildo;
    for (
      let k = 0;
      k < 4 && council()?.town === id && council().waiting > 0;
      k++
    ) {
      const { kind } = council();
      const t = this.town(id);
      const full = t.people + t.mouths > t.room - 14;
      const fallo = (kind === 2 && !full) || kind === 1 ? 0 : 1;
      if (!(await this.order("cabildo", { asunto: kind, fallo }))) break;
    }
    if (this.kind === "casual") return;
    const t = this.town(id);
    if (t.levels[FORGE] && !t.jobs.some((j) => j.kind === "mejora"))
      for (const what of [2, 4, 3, 0, 1]) {
        const level = (t.crafts?.[what] ?? 0) + 1;
        const price = FIVE.map((r) => rule(260, what, level, r));
        if (
          level <= 3 &&
          t.levels[FORGE] >= rule(262, what, level) &&
          this.can(t, price, 1.6)
        ) {
          await this.order("mejorar", { town: id, what });
          break;
        }
      }
    if (t.dry && !t.wells && t.dry > clock.now + 12 * HOUR)
      await this.order("pozos", { town: id });
  }

  // The war ------------------------------------------------------------------

  /** Soldiers of a town who could leave, without those who stay to guard it. */
  spare(t, keep = 0.3) {
    const men = t.troops.slice(0, 3);
    // Some leave a garrison in their other towns: conductas/cuida.mjs.
    const stay = this.memo.keeps?.[t.id] ?? 0;
    const part = Math.min(1 - keep, Math.max(0, 1 - stay / (sum(men) || 1)));
    return men.map((n) => Math.floor(n * part));
  }
  power(troops) {
    return troops[0] + troops[1] * 1.1 + troops[2] * 1.7;
  }

  /** Whether some of theirs are out to fight, or on their way back. */
  fighting() {
    return this.now.marches.some(
      (m) => m.kind === "ataque" || m.kind === "vuelta",
    );
  }
  async march(t, kind, troops, x, y) {
    const { healed, home } = this.now.hero;
    const hero = home === t.id && healed < clock.now;
    return await this.order("marchar", {
      town: t.id,
      kind,
      troops,
      x,
      y,
      hero,
      play: false,
    });
  }
  /** What a deal was about, for the report: the server does not count it. */
  deal(give, given, ask, asked) {
    (this.world.deals ??= []).push({ at: clock.now, give, given, ask, asked });
  }

  /** The camps of outlaws close to the first town. */
  async hunt() {
    const t = this.towns[0];
    if (this.left <= 0 || this.fighting()) return;
    // Who is about to besiege somebody keeps their men at home: sitia.mjs.
    if (this.memo.saves > clock.now) return;
    const mine = this.spare(t, 0.1);
    if (sum(mine) < 6) return;
    const hit = (this.memo.hit ??= {});
    const [cols, rows] = [rule(23, 0), rule(23, 1)];
    this.memo.camps ??= Array.from({ length: 29 * 29 }, (_, n) => [
      t.x - 14 + (n % 29),
      t.y - 14 + Math.floor(n / 29),
    ])
      .filter(
        ([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows && rule(15, x, y),
      )
      .map(([x, y]) => [Math.hypot(x - t.x, y - t.y), rule(15, x, y), x, y])
      .sort((a, b) => a[0] / a[1] - b[0] / b[1]);
    // Everybody knows which ones were sacked.
    const empty = new Set((await this.map()).cleared?.map(String));
    for (const [, level, x, y] of this.memo.camps) {
      if (hit[`${x},${y}`] > clock.now - 26 * HOUR || empty.has(`${x},${y}`))
        continue;
      const foe = this.power([2, 3, 4].map((k) => rule(16, level, k)));
      if (this.power(mine) < 2 * foe + 2) continue;
      const part = Math.min(1, (3 * foe + 3) / this.power(mine));
      const troops = mine.map((n) => Math.floor(n * part));
      if (!sum(troops)) continue;
      hit[`${x},${y}`] = clock.now;
      if (await this.march(t, "ataque", troops, x, y)) return;
    }
  }
}

/** What the server said, without numbers or names: it may go in a report. */
export const plain = (text) =>
  String(text)
    .replace(/\d[\d.]*/g, "N")
    .replace(/^(En|De|Del) [^:,.]{2,24} /, "$1 … ")
    .replace(/^sim-N|\bsim-N\b/g, "…");
