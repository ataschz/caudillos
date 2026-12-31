import type { D1Database } from "@cloudflare/workers-types";
import type { Census, Folk, sheet } from "./censo";
import { chat } from "./charla";
import type { Bindings } from "./cuentas";
import { dayOf, world } from "./mundo";
import type { Realm } from "./mundos";

// Who plays, for how long and how well it runs. Everything stays in the
// database of the game. Visits belong to an account and go away with it. The
// samples of speed and the errors never say whose they are.

const MINUTE = 60_000;
/** A page asks the world for news every half a minute, or two in a battle. */
const STEP = 55_000;
const AWAY = 150_000;
const KEEP = 90;
/** Somebody is playing if a sign of theirs is this recent. A battle only gives
 * one every two minutes. */
const PRESENT = 3 * MINUTE;
/** How often the crowd is counted. */
const SLOT = 5 * MINUTE;
/** What this copy of the server counted last, to try only once each time. */
let slotted = 0;
const PHONE = /Mobi|Android|iPhone|iPad/i;
/** What a caudillo can be counted doing. Whatever the world learns to obey goes
 * here too, except looking and reading. */
export const ORDERS: ReadonlySet<unknown> = new Set([
  "bando",
  "fundacion",
  "construir",
  "quitarobra",
  "cancelarobra",
  "entrenar",
  "especializar",
  "faena",
  "piezas",
  "lanzas",
  "licenciar",
  "conchabar",
  "pausarmina",
  "negocio",
  "criar",
  "faenar",
  "marchar",
  "mejorar",
  "milicia",
  "enviar",
  "programar",
  "suspender",
  "cambiar",
  "socorrer",
  "feriar",
  "comerciar",
  "abrircasa",
  "acopiar",
  "cerrarcasa",
  "gobernar",
  "ofrecer",
  "aceptar",
  "retirar",
  "pedir",
  "apoyar",
  "desistir",
  "devolver",
  "defender",
  "tranquera",
  "nombrar",
  "postura",
  "volver",
  "tratar",
  "parlamentar",
  "partida",
  "cabildo",
  "pozos",
  "pueblo",
  "iglesia",
  "perseguir",
  "chasquis",
  "desviar",
  "chasqui",
  "visitas",
  "levantar",
  "abastecer",
  "reglas",
  "recaudar",
  "coalicion",
  "desarmar",
]);
/** Different errors kept each day. */
const FAULTS = 200;
/** And different places where they happen. */
const TRACES = 600;

const daysAgo = (now: number, n: number) => dayOf(now - n * 1440 * MINUTE);

const count = (db: D1Database, day: string, what: string) =>
  db
    .prepare(
      "INSERT INTO tally (day,what,n) VALUES (?,?,1) ON CONFLICT(day,what) DO UPDATE SET n=n+1"
    )
    .bind(day, what);

/** Somebody opened the page without a session. */
export async function knock(db: D1Database) {
  await count(db, dayOf(Date.now()), "puerta").run();
}

const LINK = /^[a-z0-9][a-z0-9-]{0,29}$/;
/** Anybody can write a label in the address, so there is an end to them. */
const LINKS = 200;
const isLink = (value: unknown): value is string =>
  typeof value === "string" && LINK.test(value);

/** Somebody opened a link with a label for the first time. */
export async function arrive(db: D1Database, link: unknown) {
  if (isLink(link)) {
    await db
      .prepare(
        `INSERT INTO arrival (day,link,n) SELECT ?1,?2,1
         WHERE EXISTS(SELECT 1 FROM arrival WHERE link=?2) OR (SELECT COUNT(DISTINCT link) FROM arrival)<${LINKS}
         ON CONFLICT(day,link) DO UPDATE SET n=n+1`
      )
      .bind(dayOf(Date.now()), link)
      .run();
  }
}

/** Remembers which link a new account came by. */
export async function credit(db: D1Database, user: string, link: unknown) {
  if (isLink(link)) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO origin (user_id,link) SELECT ?1,?2 WHERE EXISTS(SELECT 1 FROM arrival WHERE link=?2)"
      )
      .bind(user, link)
      .run();
  }
}

/** Writes at most once a minute, unless there is an order to count. */
export async function touch(
  db: D1Database,
  user: string,
  agent: string | null,
  op?: unknown
) {
  const now = Date.now();
  const day = dayOf(now);
  const order = ORDERS.has(op) ? String(op) : "";
  const writes = [
    db
      .prepare(
        `INSERT INTO visit (day,user_id,first,last,minutes,orders,mobile,began)
         VALUES (?1,?2,?3,?3,1,?4,?5,COALESCE((SELECT began FROM visit WHERE day=?6 AND user_id=?2 AND ?3-last<=${AWAY}),?3))
         ON CONFLICT(day,user_id) DO UPDATE SET
           minutes=minutes+CASE WHEN ?3-last<${STEP} THEN 0 WHEN ?3-last<=${AWAY} THEN CAST(ROUND((?3-last)/60000.0) AS INTEGER) ELSE 1 END,
           began=CASE WHEN ?3-last>${AWAY} THEN ?3 ELSE began END,
           last=CASE WHEN ?3-last<${STEP} THEN last ELSE ?3 END,
           orders=orders+?4,
           mobile=?5
         WHERE ?3-last>=${STEP} OR ?4>0`
      )
      .bind(
        day,
        user,
        now,
        order ? 1 : 0,
        PHONE.test(agent ?? "") ? 1 : 0,
        daysAgo(now, 1)
      ),
  ];
  if (order) {
    writes.push(count(db, day, `orden:${order}`));
  }
  const slot = Math.floor(now / SLOT) * SLOT;
  if (slot > slotted) {
    slotted = slot;
    // Whoever comes first counts everybody. With nobody there is no count.
    writes.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO crowd (at,n,phones) SELECT ?1, COUNT(*), COALESCE(SUM(mobile),0) FROM visit
           WHERE NOT EXISTS(SELECT 1 FROM crowd WHERE at=?1) AND day=?2 AND last>?3 AND user_id NOT IN (SELECT user_id FROM outsider)`
        )
        .bind(slot, day, now - PRESENT)
    );
  }
  await db.batch(writes);
}

export interface Pulse {
  errors?: unknown;
  gpu?: unknown;
  graphics?: unknown;
  scenes?: unknown;
  /** When the game that is open was built. */
  version?: unknown;
}
const SCENES = new Set(["pueblo", "batalla"]);
const within = (value: unknown, low: number, high: number): value is number =>
  typeof value === "number" && value >= low && value <= high;
const line = (value: unknown, length: number) =>
  typeof value === "string"
    ? value.replace(/\s+/g, " ").trim().slice(0, length)
    : "";

export const VERSION = /^\d{4}-\d\d-\d\d \d\d:\d\d UTC$/;
/** What is on screen when something fails. */
const PLACES: ReadonlySet<unknown> = new Set([
  "entrada",
  "pueblo",
  "mapa",
  "partes",
  "charla",
  "batalla",
  "partida",
]);
/** The family of a browser, in this order: most of them say they are others. */
const FAMILIES: [RegExp, string][] = [
  [/Edg/, "Edge"],
  [/OPR|Opera/, "Opera"],
  [/SamsungBrowser/, "Samsung"],
  [/Firefox|FxiOS/, "Firefox"],
  [/Chrome|CriOS/, "Chrome"],
  [/Safari|AppleWebKit/, "Safari"],
];
export const familyOf = (agent: string | null) =>
  `${FAMILIES.find(([sign]) => sign.test(agent ?? ""))?.[1] ?? "Otro"}${PHONE.test(agent ?? "") ? " en celular" : ""}`;

/** What a browser says about its own speed. Nothing here names the player. */
export async function pulse(
  db: D1Database,
  data: Pulse | undefined,
  agent: string | null
) {
  const now = Date.now();
  const day = dayOf(now);
  const mobile = PHONE.test(agent ?? "") ? 1 : 0;
  const gpu = line(data?.gpu, 80) || "sin datos";
  const level = [0, 1, 2].find((n) => n === data?.graphics) ?? null;
  const scenes = Array.isArray(data?.scenes) ? data.scenes.slice(0, 2) : [];
  const errors = Array.isArray(data?.errors) ? data.errors.slice(0, 5) : [];
  const writes = scenes
    .filter(
      (s) =>
        s &&
        SCENES.has(s.scene) &&
        within(s.seconds, 5, 3600) &&
        within(s.fps, 0, 400) &&
        within(s.low, 0, 400) &&
        within(s.cap, 1, 400) &&
        within(s.work, 0, 10_000) &&
        within(s.ping, 0, 60_000)
    )
    .map((s) =>
      db
        .prepare(
          "INSERT INTO pace (day,scene,mobile,gpu,seconds,fps,low,cap,work,ping,level) VALUES (?,?,?,?,?,?,?,?,?,?,?)"
        )
        .bind(
          day,
          s.scene,
          mobile,
          gpu,
          Math.round(s.seconds),
          s.fps,
          s.low,
          Math.round(s.cap),
          s.work,
          Math.round(s.ping),
          level
        )
    );
  const version =
    typeof data?.version === "string" && VERSION.test(data.version)
      ? data.version
      : "";
  for (const error of errors) {
    // The versions from before only sent the text.
    const text = line(error?.text ?? error, 200);
    if (text) {
      const scene = PLACES.has(error?.scene) ? String(error.scene) : "";
      writes.push(
        db
          .prepare(
            `INSERT INTO trace (day,text,version,scene,spot,browser,n,last) SELECT ?1,?2,?4,?5,?6,?7,1,?3
             WHERE EXISTS(SELECT 1 FROM trace WHERE day=?1 AND text=?2 AND version=?4 AND scene=?5 AND spot=?6 AND browser=?7) OR (SELECT COUNT(*) FROM trace WHERE day=?1)<${TRACES}
             ON CONFLICT DO UPDATE SET n=n+1, last=?3`
          )
          .bind(
            day,
            text,
            now,
            version,
            scene,
            line(error?.spot, 80),
            familyOf(agent)
          )
      );
      writes.push(
        db
          .prepare(
            `INSERT INTO fault (day,text,n,last) SELECT ?1,?2,1,?3
             WHERE EXISTS(SELECT 1 FROM fault WHERE day=?1 AND text=?2) OR (SELECT COUNT(*) FROM fault WHERE day=?1)<${FAULTS}
             ON CONFLICT(day,text) DO UPDATE SET n=n+1, last=?3`
          )
          .bind(day, text, now)
      );
    }
  }
  if (writes.length) {
    await db.batch(writes);
  }
}

export async function isStaff(db: D1Database, user: string) {
  return Boolean(
    await db
      .prepare("SELECT 1 AS yes FROM staff WHERE user_id=?")
      .bind(user)
      .first()
  );
}

const CREATED = `date("createdAt",'-3 hours')`;

/** The staff and the accounts set apart do not count as players. */
const PLAYER =
  "u.username IS NOT NULL AND u.id NOT IN (SELECT user_id FROM outsider)";

interface Origin {
  came: number;
  due: number;
  joined: number;
  link: string;
  stayed: number;
}
/** Accounts by the link they came by, since links are counted. An empty label
 * is everyone else. Who stays has played a week after arriving, or later. */
const settled = (db: D1Database, today: string) =>
  db
    .prepare(
      `SELECT COALESCE(o.link,'') AS link, COUNT(*) AS joined,
         SUM(date(u.born,'+7 days')<?1) AS due,
         SUM(date(u.born,'+7 days')<?1 AND EXISTS(
           SELECT 1 FROM visit WHERE user_id=u.id AND day>=date(u.born,'+7 days')
         )) AS stayed
       FROM (SELECT id, ${CREATED} AS born FROM "user" u WHERE ${PLAYER}) u
       LEFT JOIN origin o ON o.user_id=u.id
       WHERE u.born>=(SELECT MIN(day) FROM arrival) GROUP BY 1`
    )
    .bind(today);
function origins(
  came: Pick<Origin, "came" | "link">[],
  stayed: Omit<Origin, "came">[]
): Origin[] {
  const known = new Map(stayed.map((s) => [s.link, s]));
  const blank = { due: 0, joined: 0, stayed: 0 };
  const rest = known.get("");
  return [
    ...came.map((c) => ({ ...blank, ...known.get(c.link), ...c })),
    ...(rest ? [{ ...rest, came: 0 }] : []),
  ];
}

interface Sample {
  cap: number;
  day: string;
  fps: number;
  gpu: string;
  level: number | null;
  low: number;
  mobile: number;
  ping: number;
  scene: string;
  seconds: number;
  work: number;
}
function middle(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}
function summary(samples: Sample[]) {
  return {
    cap: middle(samples.map((s) => s.cap)),
    fps: middle(samples.map((s) => s.fps)),
    low: middle(samples.map((s) => s.low)),
    n: samples.length,
    ping: middle(samples.map((s) => s.ping)),
    // Below four fifths of what they should reach.
    slow: samples.filter((s) => s.fps < s.cap * 0.8).length,
    work: middle(samples.map((s) => s.work)),
  };
}
function group<K extends string>(samples: Sample[], key: (s: Sample) => K) {
  const groups = new Map<K, Sample[]>();
  for (const s of samples) {
    groups.set(key(s), [...(groups.get(key(s)) ?? []), s]);
  }
  return [...groups].map(([name, list]) => ({ name, ...summary(list) }));
}

/** Leaves a mistake of the server where the staff will see it. */
export async function stumble(db: D1Database, what: string) {
  const now = Date.now();
  await db
    .prepare(
      "INSERT INTO fault (day,text,n,last) VALUES (?1,?2,1,?3) ON CONFLICT(day,text) DO UPDATE SET n=n+1, last=?3"
    )
    .bind(dayOf(now), line(what, 200), now)
    .run();
}

/** Samples and errors do not stay forever. Runs every night. */
export async function forgetSamples(db: D1Database) {
  const old = daysAgo(Date.now(), KEEP);
  await db.batch([
    db.prepare("DELETE FROM pace WHERE day<?").bind(old),
    db.prepare("DELETE FROM fault WHERE day<?").bind(old),
    db.prepare("DELETE FROM trace WHERE day<?").bind(old),
    db
      .prepare("DELETE FROM crowd WHERE at<?")
      .bind(Date.now() - KEEP * 1440 * MINUTE),
  ]);
}

// The panel ------------------------------------------------------------------

/** What was counted a moment ago serves whoever asks again. */
const known = new Map<string, { at: number; data: unknown }>();
async function lately<T>(
  key: string,
  span: number,
  fresh: boolean,
  make: () => Promise<T>
): Promise<T> {
  const last = known.get(key);
  if (last && !fresh && Date.now() - last.at < span) {
    return last.data as T;
  }
  const at = Date.now();
  const data = await make();
  known.set(key, { at, data });
  return data;
}

/** Sends several questions at once and adds up the rows that were read. */
async function survey(
  db: D1Database,
  questions: ReturnType<D1Database["prepare"]>[]
) {
  const answers = await db.batch<Record<string, never>>(questions);
  return {
    lists: answers.map((a) => a.results as unknown[]),
    read: answers.reduce((all, a) => all + (a.meta.rows_read ?? 0), 0),
  };
}

async function outsiders(db: D1Database) {
  const { results } = await db
    .prepare("SELECT user_id AS id FROM outsider")
    .all<{ id: string }>();
  return results.map((r) => r.id);
}

/** The world counts itself at most every five minutes. */
const censusOf = (env: Bindings, now: number, fresh: boolean, realm: Realm) =>
  lately(`censo ${realm.store}`, 5 * MINUTE, fresh, async () => {
    const before = await world<{ reads: number }>(env, "consumo", {}, realm);
    const data = await world<Census>(
      env,
      "censo",
      { out: await outsiders(env.DOMINIOS_DB), since: daysAgo(now, 59) },
      realm
    );
    const after = await world<{ reads: number }>(env, "consumo", {}, realm);
    return { ...data, read: after.reads - before.reads };
  });

interface Guest {
  apart: number;
  began: number | null;
  id: string;
  last: number;
  mobile: number;
  name: string;
}
interface Sight {
  at: number;
  faction?: number;
  id: string;
  where: string;
}
/** Who is playing right now and how many there were in the last day. */
export const present = (env: Bindings, fresh: boolean, realm: Realm) =>
  lately(`enlinea ${realm.store}`, 10_000, fresh, async () => {
    const now = Date.now();
    const { lists, read } = await survey(env.DOMINIOS_DB, [
      env.DOMINIOS_DB.prepare(
        `SELECT u.id, u.name, MAX(v.last) AS last, v.began, v.mobile, u.id IN (SELECT user_id FROM outsider) AS apart
         FROM visit v JOIN "user" u ON u.id=v.user_id WHERE v.day IN (?1,?2) AND v.last>?3 GROUP BY u.id ORDER BY COALESCE(v.began,v.last)`
      ).bind(dayOf(now), daysAgo(now, 1), now - PRESENT),
      env.DOMINIOS_DB.prepare(
        "SELECT at,n,phones FROM crowd WHERE at>=? ORDER BY at"
      ).bind(now - 1440 * MINUTE),
      env.DOMINIOS_DB.prepare(
        "SELECT (SELECT MIN(at) FROM crowd) AS since, at, n FROM crowd WHERE at>=? ORDER BY n DESC, at LIMIT 1"
      ).bind(Date.parse(`${dayOf(now)}T03:00:00Z`)),
    ]);
    const guests = lists[0] as Guest[];
    const { seen } = await world<{ seen: Sight[] }>(
      env,
      "presentes",
      { ids: guests.map((g) => g.id) },
      realm
    );
    const sights = new Map(seen.map((s) => [s.id, s]));
    return {
      crowd: lists[1],
      now,
      peak: lists[2][0] ?? null,
      people: guests.map(({ id, ...guest }) => {
        const { at, faction, where } = sights.get(id) ?? { at: 0, where: "" };
        return {
          ...guest,
          faction: faction ?? -1,
          // A battle goes on without asking the world for anything.
          where: where === "batalla" || now - at < PRESENT ? where : "",
        };
      }),
      read,
      span: PRESENT / MINUTE,
    };
  });

interface Account {
  apart: number;
  back: number;
  born: string;
  id: string;
  leader: number;
  link: string;
  name: string;
}
interface Visit {
  day: string;
  id: string;
  last: number;
  minutes: number;
  mobile: number;
  orders: number;
}
/** So many people at most, those who came last. */
const CROWD = 1500;

/** Everybody who played in the last thirty days, day by day. */
export const players = (env: Bindings, fresh: boolean, realm: Realm) =>
  lately(`jugadores ${realm.store}`, MINUTE, fresh, async () => {
    const now = Date.now();
    const month = daysAgo(now, 29);
    const db = env.DOMINIOS_DB;
    const [{ lists, read }, folk] = await Promise.all([
      survey(db, [
        db
          .prepare(
            "SELECT user_id AS id, day, last, minutes, orders, mobile FROM visit WHERE day>=? ORDER BY last DESC"
          )
          .bind(month),
        db
          .prepare(
            `SELECT u.id, u.name, ${CREATED} AS born, COALESCE(o.link,'') AS link, u.id IN (SELECT user_id FROM outsider) AS apart
             FROM "user" u LEFT JOIN origin o ON o.user_id=u.id WHERE u.username IS NOT NULL AND u.id IN (SELECT user_id FROM visit WHERE day>=?)`
          )
          .bind(month),
      ]),
      // The page asks for the numbers first, which already count the world.
      censusOf(env, now, false, realm),
    ]);
    const accounts = new Map((lists[1] as Account[]).map((a) => [a.id, a]));
    const chiefs = new Map(folk.people.map((p) => [p.id, p]));
    const found = new Map<string, Visit[]>();
    for (const visit of lists[0] as Visit[]) {
      const mine = found.get(visit.id);
      if (mine) {
        mine.push(visit);
      } else if (found.size < CROWD && accounts.has(visit.id)) {
        found.set(visit.id, [visit]);
      }
    }
    return {
      month,
      now,
      players: [...found].map(([id, visits]) => {
        const { apart, born, link, name } = accounts.get(id) as Account;
        const chief = chiefs.get(id);
        return {
          apart,
          battles: chief?.deeds.batalla?.[0] ?? 0,
          born,
          cities: chief?.cities ?? 0,
          days: visits.map((v) => [v.day, v.minutes, v.orders]),
          faction: chief?.faction ?? -1,
          last: visits[0].last,
          link,
          mobile: visits[0].mobile,
          name,
          size: chief?.size ?? 0,
          towns: chief?.towns ?? 0,
          wins: chief?.deeds.victoria?.[0] ?? 0,
        };
      }),
      read: read + folk.read,
      since: folk.since,
      today: dayOf(now),
    };
  });

/** What somebody has built and done, for their page of the panel. */
export async function player(env: Bindings, who: unknown, realm: Realm) {
  const account = await env.DOMINIOS_DB.prepare(
    `SELECT id, name, id IN (SELECT user_id FROM staff) AS staff, id IN (SELECT user_id FROM apart) AS apart, id IN (SELECT user_id FROM admin) AS admin, (SELECT text FROM medal WHERE user_id=id) AS medal, (SELECT kind FROM medal WHERE user_id=id) AS medalKind FROM "user" WHERE username=?`
  )
    .bind(typeof who === "string" ? who.toLowerCase() : "")
    .first<{
      admin: number;
      apart: number;
      id: string;
      /** What their medal says, or null without one. */
      medal: string | null;
      medalKind: string | null;
      name: string;
      staff: number;
    }>();
  if (!account) {
    return { player: null };
  }
  const { id, ...rest } = account;
  const page = await world<ReturnType<typeof sheet>>(
    env,
    "ficha",
    { id },
    realm
  );
  return { player: { ...rest, ...page } };
}

/** A test account stops counting as a player, or counts again. */
export async function setApart(db: D1Database, who: unknown, out: boolean) {
  const name = typeof who === "string" ? who.toLowerCase() : "";
  await db
    .prepare(
      out
        ? 'INSERT OR IGNORE INTO apart (user_id) SELECT id FROM "user" WHERE username=?'
        : 'DELETE FROM apart WHERE user_id=(SELECT id FROM "user" WHERE username=?)'
    )
    .bind(name)
    .run();
  known.clear();
  return { apart: out };
}

/** Whether somebody may call everybody in the chat. It is asked for every call,
 * so the open pages only have to learn what to offer. */
export async function setAdmin(env: Bindings, who: unknown, on: boolean) {
  const name = typeof who === "string" ? who.toLowerCase() : "";
  const [, found] = await env.DOMINIOS_DB.batch<{ id: string }>([
    env.DOMINIOS_DB.prepare(
      on
        ? 'INSERT OR IGNORE INTO admin (user_id) SELECT id FROM "user" WHERE username=?'
        : 'DELETE FROM admin WHERE user_id=(SELECT id FROM "user" WHERE username=?)'
    ).bind(name),
    env.DOMINIOS_DB.prepare('SELECT id FROM "user" WHERE username=?').bind(
      name
    ),
  ]);
  const [account] = found.results;
  if (account) {
    await chat(env, "rol", { admin: on, id: account.id }).catch(
      () => undefined
    );
  }
  return { admin: Boolean(account) && on };
}

/** The steps of somebody new, in order, and how to know they took each. */
const STEPS: [name: string, took: (a: Account, chief?: Folk) => unknown][] = [
  ["cuenta", () => true],
  ["caudillo", (a, chief) => a.leader || chief],
  ["pueblo", (_, chief) => chief?.deeds.fundacion],
  ["obra", (_, chief) => chief?.deeds.construir],
  ["tropa", (_, chief) => chief?.deeds.entrenar],
  ["ataque", (_, chief) => chief?.deeds.ataque],
];
function funnel(accounts: Account[], chiefs: Map<string, Folk>, today: string) {
  const due = accounts.filter((a) => a.born < today);
  return {
    back: { due: due.length, n: due.filter((a) => a.back).length },
    steps: STEPS.map(([step, took]) => ({
      n: accounts.filter((a) => took(a, chiefs.get(a.id))).length,
      step,
    })),
  };
}

/** From how many days ago accounts belong to each group of ages. */
const AGES = [0, 2, 4, 8, 15, 31];
function byAge(accounts: Account[], chiefs: Map<string, Folk>, now: number) {
  const groups = AGES.map((from) => ({ from, size: 0, towns: 0 }));
  for (const { born, id } of accounts) {
    const chief = chiefs.get(id);
    if (chief?.towns) {
      const age = Math.round(
        (Date.parse(dayOf(now)) - Date.parse(born)) / (1440 * MINUTE)
      );
      const group =
        [...groups].reverse().find((g) => age >= g.from) ?? groups[0];
      group.size += chief.size;
      group.towns += chief.towns;
    }
  }
  return groups.filter((g) => g.towns);
}

function factions(people: Folk[]) {
  const groups = [0, 1, 2, 3, 4].map((faction) => ({
    battles: 0,
    cities: 0,
    faction,
    players: 0,
    size: 0,
    towns: 0,
    troops: 0,
    wins: 0,
  }));
  for (const p of people) {
    const g = groups[p.faction];
    if (g && p.towns + p.cities) {
      g.players++;
      g.cities += p.cities;
      g.towns += p.towns;
      g.size += p.size;
      g.troops += p.troops;
      g.battles += p.deeds.batalla?.[0] ?? 0;
      g.wins += p.deeds.victoria?.[0] ?? 0;
    }
  }
  return groups;
}

/** Everything else the owner of the game sees in the panel. */
export const metrics = (env: Bindings, fresh: boolean, realm: Realm) =>
  lately(`metricas ${realm.store}`, MINUTE, fresh, () =>
    measure(env, fresh, realm)
  );

async function measure(env: Bindings, fresh: boolean, realm: Realm) {
  const db = env.DOMINIOS_DB;
  const now = Date.now();
  const today = dayOf(now);
  const day = (n: number) => daysAgo(now, n);
  const [week, before, month, start] = [day(6), day(13), day(29), day(59)];
  const [{ lists, read }, folk, talk] = await Promise.all([
    survey(db, [
      db
        .prepare(
          `SELECT u.id, ${CREATED} AS born, p.caudillo IS NOT NULL AS leader,
             ${CREATED}>=?1 AND EXISTS(SELECT 1 FROM visit WHERE user_id=u.id AND day>${CREATED}) AS back
           FROM "user" u LEFT JOIN player p ON p.user_id=u.id WHERE ${PLAYER}`
        )
        .bind(month),
      // A period says something next to the one before only if both are whole.
      db
        .prepare(
          `SELECT COUNT(DISTINCT CASE WHEN day=?1 THEN user_id END) AS day,
             COUNT(DISTINCT CASE WHEN day=?2 THEN user_id END) AS yesterday,
             COUNT(DISTINCT CASE WHEN day>=?3 THEN user_id END) AS week,
             COUNT(DISTINCT CASE WHEN day>=?4 AND day<?3 THEN user_id END) AS weekBefore,
             COUNT(DISTINCT CASE WHEN day>=?5 THEN user_id END) AS month,
             COUNT(DISTINCT CASE WHEN day<?5 THEN user_id END) AS monthBefore,
             (SELECT MIN(day) FROM visit) AS since
           FROM visit WHERE day>=?6 AND user_id NOT IN (SELECT user_id FROM outsider)`
        )
        .bind(today, day(1), week, before, month, start),
      db
        .prepare(
          `SELECT v.day, COUNT(*) AS active, SUM(v.day=${CREATED}) AS fresh, SUM(v.minutes) AS minutes, SUM(v.orders>0) AS played, SUM(v.orders) AS orders, SUM(v.mobile) AS mobile
           FROM visit v JOIN "user" u ON u.id=v.user_id WHERE v.day>=? AND ${PLAYER} GROUP BY v.day ORDER BY v.day`
        )
        .bind(start),
      db
        .prepare(
          `SELECT u.born AS day, COUNT(*) AS n,
             SUM(EXISTS(SELECT 1 FROM visit WHERE user_id=u.id AND day=date(u.born,'+1 days'))) AS d1,
             SUM(EXISTS(SELECT 1 FROM visit WHERE user_id=u.id AND day=date(u.born,'+3 days'))) AS d3,
             SUM(EXISTS(SELECT 1 FROM visit WHERE user_id=u.id AND day=date(u.born,'+7 days'))) AS d7
           FROM (SELECT id, ${CREATED} AS born FROM "user" u WHERE ${PLAYER}) u
           WHERE u.born>=?1 AND u.born>=(SELECT MIN(day) FROM visit) GROUP BY 1 ORDER BY 1 DESC`
        )
        .bind(month),
      db
        .prepare(
          "SELECT what, SUM(CASE WHEN day>=?1 THEN n ELSE 0 END) AS n, SUM(CASE WHEN day<?1 THEN n ELSE 0 END) AS prior FROM tally WHERE day>=?2 GROUP BY what ORDER BY n DESC"
        )
        .bind(week, before),
      db
        .prepare(
          "SELECT day,scene,mobile,gpu,seconds,fps,low,cap,work,ping,level FROM pace WHERE day>=? ORDER BY rowid DESC LIMIT 4000"
        )
        .bind(week),
      db
        .prepare(
          "SELECT text, SUM(n) AS n, MAX(last) AS last FROM fault WHERE day>=? GROUP BY text ORDER BY n DESC, last DESC LIMIT 300"
        )
        .bind(week),
      db
        .prepare(
          "SELECT SUM(CASE WHEN day>=?1 THEN n ELSE 0 END) AS n, SUM(CASE WHEN day<?1 THEN n ELSE 0 END) AS prior FROM fault WHERE day>=?2"
        )
        .bind(week, before),
      db.prepare(
        "SELECT link, SUM(n) AS came FROM arrival GROUP BY link ORDER BY came DESC, link LIMIT 40"
      ),
      settled(db, today),
      db.prepare(
        "SELECT (SELECT COUNT(*) FROM outsider) AS apart, (SELECT MIN(day) FROM tally) AS since"
      ),
      db
        .prepare(
          "SELECT text, version, scene, spot, browser, SUM(n) AS n, MAX(last) AS last FROM trace WHERE day>=? GROUP BY text, version, scene, spot, browser ORDER BY n DESC, last DESC LIMIT 600"
        )
        .bind(week),
    ]),
    censusOf(env, now, fresh, realm),
    lately("charla", 5 * MINUTE, fresh, () =>
      chat<{ days: unknown[] }>(env, "cuenta", {
        now: Date.parse(`${month}T03:00:00Z`),
      })
    ),
  ]);
  const [accounts, reach, days, cohorts, tallies, paces, bad, faults, came] =
    lists;
  const [stayed, more, traces] = lists.slice(9);
  const all = accounts as Account[];
  const chiefs = new Map(folk.people.map((p) => [p.id, p]));
  const samples = paces as Sample[];
  const { annals, at, built, cells, cities, live, since } = folk;
  return {
    ages: byAge(all, chiefs, now),
    chat: talk.days,
    cohorts,
    days,
    errors: bad,
    faults: faults[0],
    funnel: {
      month: funnel(
        all.filter((a) => a.born >= month),
        chiefs,
        today
      ),
      week: funnel(
        all.filter((a) => a.born >= week),
        chiefs,
        today
      ),
    },
    graphics: group(
      samples.filter((s) => s.level !== null),
      (s) => String(s.level)
    ),
    machines: group(samples, (s) => s.gpu)
      .filter((g) => g.slow > 0)
      .sort((a, b) => b.slow - a.slow)
      .slice(0, 5),
    month,
    now,
    origins: origins(came as Origin[], stayed as Origin[]),
    people: {
      ...(reach[0] as object),
      ...(more[0] as { apart: number }),
      accounts: all.length,
      since: (reach[0] as { since: string | null }).since,
      today: all.filter((a) => a.born === today).length,
    },
    pings: group(samples, (s) => s.day),
    read: { base: read, world: folk.read },
    speed: group(samples, (s) => `${s.scene}:${s.mobile}`),
    start,
    tallies,
    today,
    traces,
    world: {
      annals,
      at,
      built,
      cells,
      cities,
      factions: factions(folk.people),
      live,
      rulers: folk.people.filter((p) => p.towns + p.cities).length,
      since,
    },
  };
}
