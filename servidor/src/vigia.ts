import { createHmac, randomBytes } from "node:crypto";
import type {
  D1Database,
  DurableObjectState,
  ExecutionContext,
} from "@cloudflare/workers-types";
import type { Bindings } from "./cuentas";
import {
  type Deed,
  familyOfSignal,
  judge,
  look,
  type Marks,
  outlier,
  type Rules,
  readRules,
  type Signal,
  type Verdict,
  warning,
} from "./juicio";
import { ORDERS } from "./metricas";
import { warn } from "./sanciones";

// Watches for programs that play instead of a person. It takes note, and when
// it is quite sure it warns the player. No order is refused or slowed down
// because of this: to suspend somebody is for a person, in sanciones.ts.
// Without its rules, which are a secret of the server, it does nothing at all.
//
// It keeps no address, no text and no place of the map. From an order it keeps
// when it came, which one it was and whether a hand gave it.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** The orders that are remembered, and for how long. */
const DEEDS = 200;
const RECENT = 7 * DAY;
/** Hours in which there were orders, to know whether somebody sleeps. */
const HOURS = 9 * 24;
/** What was found stays longer if there is a case. */
const LOOSE = 30 * DAY;
const KEPT = 90 * DAY;
const NETWORK = 30 * DAY;
const DEVICE = 180 * DAY;
/** Of those who stand out, how many are told each night. */
const FAR = 50;

let read: { rules: Rules | null; text: string | undefined } | undefined;
const rulesOf = ({ DOMINIOS_VIGIA_REGLAS: text }: Bindings) => {
  if (!read || read.text !== text) {
    read = { rules: readRules(text), text };
  }
  return read.rules;
};

// What is seen of an order --------------------------------------------------

const TOOL =
  /HeadlessChrome|PhantomJS|Playwright|Puppeteer|Selenium|curl\/|Wget|python|aiohttp|axios|node-fetch|undici|okhttp|Go-http-client|^node$/i;
const PHONE = /Mobi|Android|iPhone|iPad/i;
const CHROME = /Chrome\/\d{3}/;
/** Browsers inside other apps say less of themselves. */
const INSIDE = /; wv\)/;

/** What the page says of how the order was given: see juego/src/senal.js. */
interface Hint {
  falsa?: unknown;
  mano?: unknown;
  maquina?: unknown;
  quieta?: unknown;
}

function browserOf(headers: Headers) {
  const agent = headers.get("user-agent") ?? "";
  const brands = headers.get("sec-ch-ua") ?? "";
  const phone = headers.get("sec-ch-ua-mobile") === "?1";
  return {
    odd:
      !agent ||
      (phone && !PHONE.test(agent)) ||
      (CHROME.test(agent) && !brands && !INSIDE.test(agent)),
    script: TOOL.test(agent) || TOOL.test(brands),
  };
}

const LAST = 10 * 60_000;
function deedOf(
  order: Record<string, unknown>,
  hint: unknown,
  headers: Headers
) {
  const said = (hint && typeof hint === "object" ? hint : null) as Hint | null;
  const hand =
    typeof said?.mano === "number" && Number.isFinite(said.mano)
      ? Math.min(LAST, Math.max(-1, Math.round(said.mano)))
      : null;
  return {
    ...browserOf(headers),
    driven: said?.maquina === true,
    fake: said?.falsa === true,
    hand,
    op: String(order.op),
    still: said?.quieta === true,
    ui:
      typeof order.en === "string" &&
      order.minas === true &&
      order.tropa === true,
  };
}

interface Sight {
  deed: ReturnType<typeof deedOf>;
  end: number;
  start: number;
  /** Only to tell whether the next one is the same order. */
  what: string;
}

async function tell(env: Bindings, id: string, action: string, body: object) {
  const watchers = env.DOMINIOS_VIGIA;
  const answer = await watchers
    .get(watchers.idFromName(id))
    .fetch(`https://vigia/${action}`, {
      body: JSON.stringify({ ...body, user: id }),
      method: "POST",
    });
  if (!answer.ok) {
    throw new Error(`Vigía: ${answer.status}`);
  }
}

/** Takes note of an order once it was answered. The player never waits for it,
 * and if it fails the game goes on. */
export function observe(
  env: Bindings,
  ctx: ExecutionContext,
  id: string,
  { order, senal }: { order?: Record<string, unknown>; senal?: unknown },
  headers: Headers,
  start: number
) {
  if (!(order && ORDERS.has(order.op) && rulesOf(env))) {
    return;
  }
  const sight: Sight = {
    deed: deedOf(order, senal, headers),
    end: Date.now(),
    start,
    what: `${order.op} ${order.town ?? ""}`.slice(0, 60),
  };
  ctx.waitUntil(tell(env, id, "orden", sight).catch(() => undefined));
}

/** Whether anything is being noted at all. */
export const watching = (env: Bindings) => rulesOf(env) !== null;

/** What was seen of an account does not count any more. */
export const startOver = (env: Bindings, id: string) =>
  tell(env, id, "olvidar", {});

/** Whoever deletes their account takes this along too. */
export const forgetWatched = (env: Bindings, id: string) =>
  startOver(env, id).catch(() => undefined);

// Accounts that share a device or a network ----------------------------------

const COOKIE = "__Secure-dominios.equipo";
const OWN = /(?:^|;\s*)__Secure-dominios\.equipo=([0-9a-f]{32})(?:;|$)/;

/** The home of an address. In IPv6 each device has many inside the same one. */
export function networkOf(address: string) {
  if (!address.includes(":")) {
    return address;
  }
  const [head, tail] = address.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const gap = tail === undefined ? 0 : 8 - left.length - right.length;
  return [...left, ...new Array(Math.max(0, gap)).fill("0"), ...right]
    .slice(0, 4)
    .map((part) => Number.parseInt(part || "0", 16).toString(16))
    .join(":");
}

/** Remembers from which device and network an account comes in, as marks that
 * nobody can turn back into an address. It adds nothing to the score. Gives
 * the cookie of the device. */
export function tie(
  env: Bindings,
  ctx: ExecutionContext,
  id: string,
  headers: Headers
): string | null {
  const key = env.DOMINIOS_VIGIA_HMAC;
  if (!(key && rulesOf(env))) {
    return null;
  }
  const device =
    OWN.exec(headers.get("cookie") ?? "")?.[1] ??
    randomBytes(16).toString("hex");
  const address = headers.get("cf-connecting-ip");
  const seal = (kind: string, value: string) =>
    createHmac("sha256", key).update(`${kind}:${value}`).digest("hex");
  const now = Date.now();
  const marks = [["equipo", seal("equipo", device)]];
  if (address) {
    marks.push(["red", seal("red", networkOf(address))]);
  }
  const { DOMINIOS_DB: db } = env;
  ctx.waitUntil(
    db
      .batch(
        marks.map(([kind, mark]) =>
          db
            .prepare(
              `INSERT INTO vigia_lazo (user_id,kind,mark,first,last)
               SELECT ?1,?2,?3,?4,?4 WHERE NOT EXISTS(SELECT 1 FROM vigia_exenta WHERE user_id=?1 AND (until IS NULL OR until>?4))
               ON CONFLICT(user_id,kind,mark) DO UPDATE SET last=?4 WHERE last<?4-${DAY}`
            )
            .bind(id, kind, mark, now)
        )
      )
      .catch(() => undefined)
  );
  return `${COOKIE}=${device}; Max-Age=${DEVICE / 1000}; Path=/api/dominios; HttpOnly; Secure; SameSite=Strict`;
}

// Every night ----------------------------------------------------------------

export async function forgetOld(db: D1Database, now = Date.now()) {
  await db.batch([
    db
      .prepare(
        "DELETE FROM vigia_lazo WHERE last<?1 OR (kind='red' AND last<?2)"
      )
      .bind(now - DEVICE, now - NETWORK),
    db.prepare("DELETE FROM vigia_caso WHERE last<?").bind(now - KEPT),
    db
      .prepare(
        "DELETE FROM vigia_prueba WHERE last<?1 OR (last<?2 AND user_id NOT IN (SELECT user_id FROM vigia_caso))"
      )
      .bind(now - KEPT, now - LOOSE),
    db.prepare("DELETE FROM vigia_fallo WHERE at<?").bind(now - KEPT),
    db.prepare("DELETE FROM vigia_pacto WHERE last<?").bind(now - KEPT),
    db.prepare("DELETE FROM vigia_exenta WHERE until<?").bind(now),
  ]);
}

/** Compares each account with those that came to the game when it did. */
export async function compare(env: Bindings, now = Date.now()) {
  const rules = rulesOf(env);
  if (!rules) {
    return;
  }
  const { limit, need } = rules.signals.distinto;
  const { results } = await env.DOMINIOS_DB.prepare(
    `SELECT v.user_id AS id, SUM(v.orders) AS orders, julianday(?1/1000,'unixepoch')-julianday(u."createdAt") AS age
     FROM visit v JOIN "user" u ON u.id=v.user_id
     WHERE v.day>=date(?1/1000,'unixepoch','-7 days') AND v.user_id NOT IN (SELECT user_id FROM outsider)
     GROUP BY v.user_id HAVING orders>0`
  )
    .bind(now)
    .all<{ age: number; id: string; orders: number }>();
  const groups = [
    results.filter((r) => r.age < 7),
    results.filter((r) => r.age >= 7 && r.age < 30),
    results.filter((r) => r.age >= 30),
  ];
  const far = groups
    .filter((group) => group.length >= need)
    .flatMap((group) => {
      const sorted = group.map((r) => r.orders).sort((a, b) => a - b);
      const middle = sorted[Math.floor(sorted.length / 2)];
      return group.filter((r) => r.orders >= middle * limit);
    })
    .sort((a, b) => b.orders - a.orders)
    .slice(0, FAR);
  await Promise.all(
    far.map(({ id, orders }) => tell(env, id, "distinto", { n: orders, now }))
  );
}

// One for each account -------------------------------------------------------

interface Memory {
  /** When they were warned for the last time. */
  alerted?: number;
  /** Until when there is no need to ask again whether to warn them. */
  calm?: number;
  deeds: Deed[];
  hours: number[];
  last?: { end: number; what: string };
  marks: Marks;
  /** What the database knows, to write only when it changes. */
  told: string;
  user: string;
}
const blank = (): Memory => ({
  deeds: [],
  hours: [],
  marks: {},
  told: "",
  user: "",
});

export class Vigia {
  private readonly ctx: DurableObjectState;
  private readonly env: Bindings;
  private memory = blank();

  constructor(ctx: DurableObjectState, env: Bindings) {
    this.ctx = ctx;
    this.env = env;
    ctx.blockConcurrencyWhile(async () => {
      this.memory = (await ctx.storage.get<Memory>("memory")) ?? blank();
    });
  }

  async fetch(request: Request): Promise<Response> {
    const action = new URL(request.url).pathname.slice(1);
    const body = (await request.json()) as { user: string };
    if (action === "olvidar") {
      await this.clear();
      return Response.json({});
    }
    const rules = rulesOf(this.env);
    if (rules) {
      this.memory.user = body.user;
      if (action === "orden") {
        await this.hear(body as unknown as Sight, rules);
      } else {
        const { n, now } = body as unknown as { n: number; now: number };
        this.memory.marks = outlier(this.memory.marks, n, now, rules);
        await this.conclude(now, rules);
      }
    }
    return Response.json({});
  }

  /** Forgets what is old. When nothing is left, it goes away. */
  async alarm() {
    const now = Date.now();
    const { memory } = this;
    this.prune(now);
    const keep = memory.told.startsWith("-") ? LOOSE : KEPT;
    memory.marks = Object.fromEntries(
      Object.entries(memory.marks).filter(([, m]) => m.last > now - keep)
    );
    if (memory.deeds.length || Object.keys(memory.marks).length) {
      await this.ctx.storage.put("memory", memory);
      await this.ctx.storage.setAlarm(now + DAY);
    } else {
      await this.clear();
    }
  }

  private async clear() {
    this.memory = blank();
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  private prune(now: number) {
    const { memory } = this;
    memory.deeds = memory.deeds
      .filter((d) => d.at > now - RECENT)
      .slice(-DEEDS);
    const from = Math.floor(now / HOUR) - HOURS;
    memory.hours = memory.hours.filter((h) => h >= from);
  }

  private async hear({ deed, end, start, what }: Sight, rules: Rules) {
    const { memory } = this;
    const { last } = memory;
    memory.deeds.push({
      ...deed,
      at: start,
      gap: last && start >= last.end ? start - last.end : null,
      other: Boolean(last && last.what !== what),
    });
    // Two notes may arrive the other way round.
    memory.deeds.sort((a, b) => a.at - b.at);
    if (!last || end > last.end) {
      memory.last = { end, what };
    }
    const hour = Math.floor(start / HOUR);
    if (!memory.hours.includes(hour)) {
      memory.hours = [...memory.hours, hour].sort((a, b) => a - b);
    }
    this.prune(end);
    memory.marks = look(memory.marks, memory.deeds, memory.hours, end, rules);
    await this.alert(end, rules);
    await this.conclude(end, rules);
  }

  private async alert(now: number, rules: Rules) {
    const { memory } = this;
    if (now < (memory.calm ?? 0)) {
      return;
    }
    const found = warning(memory.deeds, memory.alerted ?? 0, now, rules);
    if (!found) {
      return;
    }
    const signs = Object.fromEntries(
      Object.entries(found.marks).map(([signal, { n }]) => [signal, n])
    );
    try {
      const told = await warn(
        this.env,
        memory.user,
        { rules: rules.version, score: found.score, signs },
        now
      );
      // `conclude` keeps it.
      memory.calm = now + (told ? DAY : HOUR);
      memory.alerted = told ? now : memory.alerted;
    } catch {
      // The next order tries again.
    }
  }

  private async conclude(now: number, rules: Rules) {
    const { memory } = this;
    const verdict = judge(memory.marks, now, rules);
    const signs = Object.entries(memory.marks)
      .map(([signal, { points }]) => `${signal}${Math.round(points / 5)}`)
      .sort();
    // At least once a day, so that what goes on is not forgotten as old.
    const newest = Math.max(...Object.values(memory.marks).map((m) => m.last));
    const news = `${verdict.state ?? "-"} ${Math.round(verdict.score / 5)} ${signs} ${Math.floor(newest / DAY)}`;
    const known = memory.told;
    const changed = signs.length > 0 && news !== known;
    if (changed) {
      memory.told = news;
    }
    this.ctx.storage.put("memory", memory);
    if ((await this.ctx.storage.getAlarm()) === null) {
      await this.ctx.storage.setAlarm(now + DAY);
    }
    if (changed) {
      try {
        await this.write(verdict, now, rules);
      } catch {
        // The next order tries again.
        memory.told = known;
      }
    }
  }

  private async write(
    { score, state }: Verdict,
    now: number,
    { version }: Rules
  ) {
    const { marks, user } = this.memory;
    const { DOMINIOS_DB: db } = this.env;
    const exempt = await db
      .prepare(
        "SELECT 1 AS yes FROM vigia_exenta WHERE user_id=? AND (until IS NULL OR until>?)"
      )
      .bind(user, now)
      .first();
    if (exempt) {
      return;
    }
    const writes = Object.entries(marks).map(([signal, mark]) =>
      db
        .prepare(
          `INSERT INTO vigia_prueba (user_id,signal,family,n,points,first,last,sample) VALUES (?1,?2,?3,?4,?5,?6,?7,?8)
           ON CONFLICT(user_id,signal) DO UPDATE SET n=?4,points=?5,first=?6,last=?7,sample=?8`
        )
        .bind(
          user,
          signal,
          familyOfSignal(signal as Signal),
          mark.n,
          mark.points,
          mark.first,
          mark.last,
          // The orders themselves are only kept for a case.
          JSON.stringify(state ? mark.sample : [])
        )
    );
    if (state) {
      // A case never goes back alone: closing it is for a person. One that was
      // closed as a mistake opens again only with new proofs.
      writes.push(
        db
          .prepare(
            `INSERT INTO vigia_caso (user_id,score,state,rules,opened,last) VALUES (?1,?2,?3,?4,?5,?5)
             ON CONFLICT(user_id) DO UPDATE SET score=?2,rules=?4,last=?5,state=CASE WHEN state IN ('observacion','descartado') THEN ?3 ELSE state END`
          )
          .bind(user, score, state, version, now)
      );
    }
    await db.batch(writes);
  }
}
