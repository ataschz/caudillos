import type {
  D1Database,
  DurableObjectState,
  SqlStorage,
  SqlStorageValue,
  WebSocket,
} from "@cloudflare/workers-types";
import type { Bindings } from "./cuentas";

declare const WebSocketPair: new () => { 0: WebSocket; 1: WebSocket };
declare const WebSocketRequestResponsePair: new (
  request: string,
  response: string
) => never;

// Where players talk: the whole world, each faction, closed groups and pairs of
// people. Except in the last a message can be answered in its own thread, which is
// one level deep: an answer is a message of the same room with the number of the
// first. The sockets sleep with the object, so a quiet room costs nothing.
const NAME = "virreinato-1";
const LONGEST = 280;
const HISTORY = 60;
const LETTERS = 40;
const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
const KEEP = 30 * DAY;
/** So many different people hide a message until somebody looks at it. Only
 * those with a town and some days in the game count for this. */
const ENOUGH = 3;
const KNOWN = 3 * DAY;
const TABS = 4;
const WHY = new Set(["insultos", "spam", "otro"]);
/** What a reaction can be. Each page draws them its own way. */
const KINDS = new Set([
  "bien",
  "amor",
  "risa",
  "aplauso",
  "asombro",
  "mate",
  "caballo",
  "espadas",
]);
/** Names sent along with a reaction, of all who reacted. */
const FACES = 12;
const ANSWERS = 100;
const THREADS = 30;
const MENTIONS = 20;
/** People one message may name, and one person every ten minutes. */
const NAMES = 3;
const CALLS = 12;
/** People in a group, counting those invited, and groups of one person. */
const MEMBERS = 20;
const TEAMS = 10;
/** Invitations a person may have unanswered, and may send in a day. */
const INVITED = 10;
const INVITES = 20;
/** Letters in the name of a group. */
const TITLE = 30;
const NAMELESS = "Grupo sin nombre";
const REALM = /^[a-z]+(?:-t\d+)?$/;
const TEAM = /^g:(\d{1,15})$/;
const AID = /^[0-9a-f-]{36}$/;
const READS = /[\p{L}\p{N}]/u;
const START = /^\w{2,20}$/;
const WHO = new Set(["todos", "aliados", "nadie"]);
/** Calls everybody in the room, only as a whole word. */
const ALL = /(?<![\p{L}\p{M}\p{N}_@])@(?:todos|all)(?![\p{L}\p{M}\p{N}_])/iu;
/** Names that nobody can take, since they mean everybody. */
export const RESERVED = /^(?:todos|all)$/i;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS person (id TEXT PRIMARY KEY, user TEXT NOT NULL COLLATE NOCASE, name TEXT NOT NULL, faction INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS person_user ON person (user);
CREATE TABLE IF NOT EXISTS message (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, author TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS message_room ON message (room, id);
CREATE INDEX IF NOT EXISTS message_author ON message (author, at);
CREATE TABLE IF NOT EXISTS mute (person TEXT NOT NULL, other TEXT NOT NULL, PRIMARY KEY (person, other));
CREATE TABLE IF NOT EXISTS seen (person TEXT NOT NULL, room TEXT NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (person, room));
CREATE TABLE IF NOT EXISTS side (person TEXT NOT NULL, world TEXT NOT NULL, faction INTEGER NOT NULL, PRIMARY KEY (person, world)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS ban (person TEXT PRIMARY KEY, until INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS report (message INTEGER NOT NULL, reporter TEXT NOT NULL, author TEXT NOT NULL, why TEXT NOT NULL, at INTEGER NOT NULL, text TEXT NOT NULL, room TEXT NOT NULL, before TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (message, reporter));
CREATE TABLE IF NOT EXISTS reaction (message INTEGER NOT NULL, person TEXT NOT NULL, kind TEXT NOT NULL, PRIMARY KEY (message, person, kind)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS mention (person TEXT NOT NULL, message INTEGER NOT NULL, PRIMARY KEY (person, message)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS follow (thread INTEGER NOT NULL, person TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY (thread, person)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS follow_person ON follow (person);
CREATE TABLE IF NOT EXISTS team (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, owner TEXT NOT NULL, namer TEXT NOT NULL, named INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS member (team INTEGER NOT NULL, person TEXT NOT NULL, since INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (team, person)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS member_person ON member (person);
CREATE TABLE IF NOT EXISTS invite (team INTEGER NOT NULL, person TEXT NOT NULL, author TEXT NOT NULL, at INTEGER NOT NULL, open INTEGER NOT NULL DEFAULT 1, PRIMARY KEY (team, person)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS invite_person ON invite (person);
CREATE INDEX IF NOT EXISTS invite_author ON invite (author, at);
`;
// Came later. A column with a default does not write the rows already there.
const COLUMNS = [
  ["message", "thread", "INTEGER NOT NULL DEFAULT 0"],
  ["message", "names", "TEXT NOT NULL DEFAULT ''"],
  // The key of a request for help, and the only side that reads it.
  ["message", "aid", "TEXT NOT NULL DEFAULT ''"],
  ["message", "side", "TEXT NOT NULL DEFAULT ''"],
  // Whether it calls everybody. Kept once here, and whom it reaches is worked
  // out when they read it.
  ["message", "calls", "INTEGER NOT NULL DEFAULT 0"],
  ["person", "world", "INTEGER NOT NULL DEFAULT 1"],
  ["person", "mentions", "INTEGER NOT NULL DEFAULT 1"],
  ["person", "letters", "TEXT NOT NULL DEFAULT 'todos'"],
  ["person", "brought", "INTEGER NOT NULL DEFAULT 0"],
  // Whether they were ever in a group or invited to one. The rest are not asked.
  ["person", "teams", "INTEGER NOT NULL DEFAULT 0"],
  // The last message before they came to the first world, before the room of
  // their faction opened to them there, or -1 if it did not happen, and before
  // they last let the world call them.
  ["person", "since", "INTEGER NOT NULL DEFAULT 0"],
  ["person", "home", "INTEGER NOT NULL DEFAULT 0"],
  ["person", "called", "INTEGER NOT NULL DEFAULT 0"],
  ["side", "since", "INTEGER NOT NULL DEFAULT 0"],
  ["side", "home", "INTEGER NOT NULL DEFAULT 0"],
  // The name the group had when it was reported.
  ["report", "place", "TEXT NOT NULL DEFAULT ''"],
  // Whether it counts to hide what was said. The staff reads them all.
  ["report", "counts", "INTEGER NOT NULL DEFAULT 1"],
];
/** Creates what is missing and keeps everything that was said. */
export function prepare(sql: Pick<SqlStorage, "exec">) {
  sql.exec(SCHEMA);
  for (const table of ["message", "person", "report", "side"]) {
    const has = new Set(
      sql
        .exec(`PRAGMA table_info(${table})`)
        .toArray()
        .map((c) => c.name)
    );
    for (const [where, column, type] of COLUMNS) {
      if (where === table && !has.has(column)) {
        sql.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
      }
    }
  }
  sql.exec(
    "CREATE INDEX IF NOT EXISTS message_thread ON message (thread, id) WHERE thread>0"
  );
  sql.exec(
    "CREATE INDEX IF NOT EXISTS message_calls ON message (room, id) WHERE calls=1"
  );
}

export interface Guest {
  /** Whether they may call everybody. */
  admin?: boolean;
  /** The world they come from and its season, or nothing if it is the first of
   * the first. */
  at?: string;
  /** When their account was made. */
  born?: number;
  /** How many friends they brought to the game. */
  brought?: number;
  caudillo: { faction: number; first: string; last: string };
  id: string;
  /** Whether they have a town there. */
  settled?: boolean;
  user: string;
}
interface Person {
  /** Whether they were an admin when last told. What counts is the database. */
  admin: boolean;
  /** The world on screen: "" is the first one. */
  at: string;
  /** When their account was made. */
  born: number;
  /** How many friends they brought to the game. */
  brought: number;
  /** The last message before they last let the world call them. */
  called: number;
  /** Their side in that world. */
  faction: number;
  /** The last message before the room of their faction opened to them there. */
  home: number;
  id: string;
  /** Who may write to them: "todos", "aliados" or "nadie". */
  letters: string;
  /** Whether others may name them with @ in the world. */
  mentions: number;
  name: string;
  /** Whether they have a town there, which opens the room of their faction. */
  settled: boolean;
  /** The last message before they came to that world. */
  since: number;
  /** Whether they were ever in a group or invited to one. */
  teams: number;
  user: string;
  /** Whether they take part in the world. */
  world: number;
}
interface Message {
  /** The request for help it carries, or nothing. */
  aid: string;
  at: number;
  author: string;
  brought?: number;
  /** Whether it calls everybody in the room. */
  calls: number;
  faction: number;
  hidden: number;
  id: number;
  name: string;
  names: string;
  room: string;
  /** A faction of one world, if nobody else in the room may read it. */
  side: string;
  text: string;
  /** The message this one answers, or 0. */
  thread: number;
  user: string;
}
interface Team {
  /** Its name was hidden after being reported. */
  hidden: number;
  id: number;
  name: string;
  /** When it got its name. Only one has each, and with it the name is reported. */
  named: number;
  namer: string;
  owner: string;
}
interface Told {
  aid?: unknown;
  id?: unknown;
  kind?: unknown;
  letters?: unknown;
  mentions?: unknown;
  name?: unknown;
  on?: unknown;
  room?: unknown;
  t?: unknown;
  text?: unknown;
  thread?: unknown;
  who?: unknown;
  why?: unknown;
  world?: unknown;
}

class Refused extends Error {}
const refuse = (text: string): never => {
  throw new Refused(text);
};

/** One line of plain text, without marks that break the page or the order. */
export function clean(value: unknown, longest = LONGEST) {
  if (typeof value !== "string") {
    return "";
  }
  return [
    ...value
      .slice(0, 4 * longest)
      .normalize("NFC")
      .replace(/\s+/g, " ")
      .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu, (c) =>
        // Joins the parts of some emoji.
        c === "\u200d" ? c : ""
      )
      .replace(/(\p{M}{2})\p{M}+/gu, "$1")
      .trim(),
  ]
    .slice(0, longest)
    .join("");
}
/** The name of a group, or nothing if it cannot be read. */
const title = (value: unknown) => {
  const name = [...clean(value)].slice(0, TITLE).join("").trim();
  return READS.test(name) ? name : refuse("Ponele un nombre al grupo.");
};
const isTeam = (room: string) => room.startsWith("g:");
/** Where it is kept up to which message somebody closed a letter: with what they
 * have read, under a name that no room has. */
const shutOf = (room: string) => `x:${room}`;
const teamRoom = (team: number) => `g:${team}`;
const teamIn = (room: unknown) => Number(TEAM.exec(String(room))?.[1] ?? 0);
const pair = (a: string, b: string) => `d:${[a, b].sort().join(":")}`;
// The rooms of the first world have the names of when it was the only one.
const worldRoom = ({ at }: Person) => (at ? `mundo@${at}` : "mundo");
const factionRoom = ({ at, faction }: Person) =>
  at ? `f:${faction}@${at}` : `f:${faction}`;
/** The faction of somebody in the world on their screen. Until they have a town
 * they belong to none: they could still pick any. */
const sideOf = ({ at, faction, settled }: Person) =>
  `${settled ? faction : "-"}@${at}`;
const isWorld = (room: string) => room.startsWith("mundo");
/** Groups are not here: who is in each is in its table. */
const inside = (room: string, person: Person) =>
  (room === worldRoom(person) && person.world !== 0) ||
  (room === factionRoom(person) && person.settled) ||
  (room.startsWith("d:") && room.slice(2).split(":").includes(person.id));

/** Whether they let others call them in a room. */
const callable = (room: string, { mentions, world }: Person) =>
  !isWorld(room) || Boolean(world && mentions);

/** The names written with @, without repeating. */
export const called = (text: string) => [
  ...new Set(
    [...text.matchAll(/(?<![\w@])@(\w{3,20})(?!\w)/g)].map((m) =>
      m[1].toLowerCase()
    )
  ),
];
/** The side of `p` in a world and whom they brought, as columns. The side in
 * the first world is in their own row. */
const side = (at: string) => `${sideIn(at)}, p.brought`;
const sideIn = (at: string) =>
  REALM.test(at)
    ? `COALESCE((SELECT faction FROM side WHERE person=p.id AND world='${at}'),p.faction) AS faction`
    : "p.faction";
const seat = (socket: WebSocket): Person =>
  ({
    admin: false,
    at: "",
    born: Date.now(),
    brought: 0,
    called: 0,
    home: 0,
    letters: "todos",
    mentions: 1,
    settled: false,
    since: 0,
    teams: 0,
    world: 1,
    ...(socket.deserializeAttachment() as Partial<Person>),
  }) as Person;
/** The room of a faction opens with the first town, and is another one for who
 * changes sides. What was said to everybody there before is not for them. */
const opens = (faction: string, now: string) =>
  `CASE WHEN ${now}<0 THEN -1 WHEN home<0 OR faction<>${faction} THEN ${now} ELSE home END`;
const SILENT = "SELECT other FROM mute WHERE person=";

/** Whether they are an admin now. Only the panel says who is. */
export const isAdmin = async (db: D1Database, id: string, owner?: string) =>
  id === owner ||
  Boolean(
    await db
      .prepare(
        "SELECT 1 AS yes FROM admin WHERE user_id=?1 UNION ALL SELECT 1 FROM panel_roles WHERE user_id=?1 AND role='admin'"
      )
      .bind(id)
      .first()
  );

/** Asks the rooms for something from another part of the site. */
export async function chat<T>(env: Bindings, action: string, body: unknown) {
  const rooms = env.DOMINIOS_CHARLA;
  const response = await rooms
    .get(rooms.idFromName(NAME))
    .fetch(`https://charla/${action}`, {
      body: JSON.stringify(body),
      method: "POST",
    });
  return (await response.json()) as T;
}
export const chatRoom = NAME;

export class Charla {
  private readonly ctx: DurableObjectState;
  private readonly owner?: string;
  private readonly db: D1Database;
  private readonly sql: SqlStorage;
  // Lives as long as the object is awake, which is longer than it measures.
  private readonly recent = new Map<string, number[]>();

  constructor(ctx: DurableObjectState, env: Bindings) {
    this.ctx = ctx;
    this.owner = env.DOMINIOS_OWNER_ID;
    this.db = env.DOMINIOS_DB;
    this.sql = ctx.storage.sql;
    prepare(this.sql);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("p", "p"));
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("upgrade") === "websocket") {
      return this.enter(request);
    }
    const body = (await request.json()) as {
      act: string;
      author?: string;
      admin: boolean;
      days: number;
      id: string;
      message: number;
      now: number;
    };
    switch (new URL(request.url).pathname) {
      case "/denuncias":
        return Response.json({ reports: this.reports() });
      case "/denunciado":
        return Response.json(this.reported(body.message) ?? null);
      case "/resolver": {
        const settled = this.ctx.storage.transactionSync(() =>
          this.settle(body.message, body.act, body.days, body.author)
        );
        return Response.json({ settled, reports: this.reports() });
      }
      case "/cuenta":
        return Response.json({ days: this.volume(body.now) });
      case "/limpiar":
        this.sweep(body.now);
        return Response.json({});
      case "/mudar":
        for (const socket of this.ctx.getWebSockets(body.id)) {
          this.shut(socket);
        }
        return Response.json({});
      case "/olvidar":
        this.forget(body.id);
        return Response.json({});
      case "/rol":
        this.promote(body.id, body.admin === true);
        return Response.json({});
      default:
        return Response.json({}, { status: 404 });
    }
  }

  /** How much is said each day and by how many. Never what, nor who. */
  private volume(since: number) {
    return this.rows<{ day: string; kind: string; n: number; people: number }>(
      "SELECT date(at/1000,'unixepoch','-3 hours') AS day, substr(room,1,1) AS kind, COUNT(*) AS n, COUNT(DISTINCT author) AS people FROM message WHERE at>=? GROUP BY 1,2",
      since
    );
  }

  /** What was said does not stay forever. Runs every night. */
  private sweep(now: number) {
    this.sql.exec("DELETE FROM message WHERE at<?", now - KEEP);
    this.sql.exec("DELETE FROM report WHERE done=1 AND at<?", now - KEEP);
    this.sql.exec("DELETE FROM invite WHERE at<?", now - KEEP);
    // Of a letter where nothing is left, not even that it was closed.
    this.sql.exec(
      `DELETE FROM seen WHERE room LIKE '${shutOf("d:")}%' AND substr(room,${shutOf("").length + 1}) NOT IN (SELECT room FROM message WHERE room LIKE 'd:%')`
    );
    this.tidy();
  }

  /** What hung from messages that are gone: their threads leave with them. */
  private tidy() {
    this.sql.exec(
      "DELETE FROM message WHERE thread>0 AND thread NOT IN (SELECT id FROM message)"
    );
    for (const [table, column] of [
      ["reaction", "message"],
      ["mention", "message"],
      ["follow", "thread"],
    ]) {
      this.sql.exec(
        `DELETE FROM ${table} WHERE ${column} NOT IN (SELECT id FROM message)`
      );
    }
  }

  private rows<T>(query: string, ...values: SqlStorageValue[]) {
    return this.sql.exec(query, ...values).toArray() as unknown as T[];
  }

  // Coming and going ----------------------------------------------------------

  private enter(request: Request) {
    const {
      admin = false,
      at = "",
      born = Date.now(),
      brought = 0,
      caudillo,
      id,
      settled = false,
      user,
    }: Guest = JSON.parse(
      decodeURIComponent(request.headers.get("x-seat") ?? "null")
    );
    const name = clean(`${caudillo.first} ${caudillo.last}`);
    const { faction } = caudillo;
    const last = this.newest();
    const home = settled ? last : -1;
    const [row] = this.rows<Omit<Person, "admin" | "at" | "born" | "settled">>(
      `INSERT INTO person (id,user,name,faction,brought,since,home) VALUES (?1,?2,?3,?4,?5,${at ? "-1,-1" : "?6,?7"}) ON CONFLICT(id) DO UPDATE SET user=?2, name=?3, brought=?5${at ? "" : `, since=CASE WHEN since<0 THEN ?6 ELSE since END, home=${opens("?4", "?7")}, faction=?4`} RETURNING *`,
      id,
      user,
      name,
      faction,
      brought,
      ...(at ? [] : [last, home])
    );
    const [marks] = at
      ? this.rows<Pick<Person, "home" | "since">>(
          `INSERT INTO side (person,world,faction,since,home) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(person,world) DO UPDATE SET home=${opens("?3", "?5")}, faction=?3 RETURNING home, since`,
          id,
          at,
          faction,
          last,
          home
        )
      : [];
    const person: Person = {
      ...row,
      ...marks,
      admin,
      at,
      born,
      faction,
      settled,
    };
    for (const old of this.ctx.getWebSockets(id)) {
      const before = seat(old);
      const same = before.faction === faction && before.settled === settled;
      if (before.at === at && !same) {
        this.shut(old);
      }
    }
    for (const old of this.ctx.getWebSockets(id).slice(TABS - 1)) {
      old.close(1000, "Otra pestaña");
    }
    const sockets = new WebSocketPair();
    this.ctx.acceptWebSocket(sockets[1], [id]);
    sockets[1].serializeAttachment(person);
    this.welcome(sockets[1], person);
    return new Response(null, {
      status: 101,
      webSocket: sockets[0],
    } as unknown as ResponseInit);
  }

  webSocketClose(socket: WebSocket, code: number) {
    // Codes the browser may not send back.
    socket.close(code === 1005 || code === 1006 ? 1000 : code);
  }

  /** The page comes back on its own, as who they are now. */
  private shut(socket: WebSocket) {
    // Without a side, nothing more of theirs reaches it while it leaves.
    socket.serializeAttachment({
      ...seat(socket),
      faction: -1,
      settled: false,
    });
    socket.close(1000);
  }

  async webSocketMessage(socket: WebSocket, data: string | ArrayBuffer) {
    if (socket.readyState !== 1) {
      return;
    }
    try {
      const told = JSON.parse(String(data).slice(0, 4000)) as Told;
      // Everything else is heard at once, in order.
      const admin =
        told.t === "decir" && seat(socket).admin && ALL.test(clean(told.text))
          ? await this.confirmed(seat(socket).id)
          : false;
      // It may have been told to leave meanwhile.
      if (socket.readyState !== 1) {
        return;
      }
      const person = seat(socket);
      this.ctx.storage.transactionSync(() =>
        this.hear(socket, person, told, admin)
      );
    } catch (cause) {
      if (cause instanceof Refused) {
        this.tell(socket, { t: "aviso", text: cause.message });
      } else if (!(cause instanceof SyntaxError)) {
        throw cause;
      }
    }
  }

  /** Asked for every call: a page open since before may not know better. */
  private async confirmed(id: string) {
    try {
      return await isAdmin(this.db, id, this.owner);
    } catch {
      return refuse("No se pudo mandar. Probá en unos segundos.");
    }
  }
  /** Tells the open pages of somebody whether they are an admin now. */
  private promote(id: string, admin: boolean) {
    for (const tab of this.ctx.getWebSockets(id)) {
      const there: Person = { ...seat(tab), admin };
      tab.serializeAttachment(there);
      this.tell(tab, { settings: this.settings(there), t: "ajustes" });
    }
  }
  private newest() {
    return this.rows<{ id: number }>(
      "SELECT COALESCE(MAX(id),0) AS id FROM message"
    )[0].id;
  }

  /** Whether this has happened fewer than so many times in ten seconds. */
  private calm(key: string, most: number) {
    const now = Date.now();
    const times = (this.recent.get(key) ?? []).filter((t) => now - t < 10_000);
    if (times.length >= most) {
      return false;
    }
    if (this.recent.size > 4000) {
      this.recent.clear();
    }
    this.recent.set(key, [...times, now]);
    return true;
  }

  private hear(socket: WebSocket, person: Person, told: Told, admin: boolean) {
    if (!this.calm(person.id, 60)) {
      return;
    }
    switch (told.t) {
      case "reaccionar":
        return this.react(socket, person, told);
      case "abrir":
        return this.unfold(socket, person, told);
      case "nombres":
        return this.suggest(socket, person, told);
      case "ajustar":
        return this.adjust(person, told);
      case "decir":
        return this.say(socket, person, told, admin);
      case "visto":
        return this.mark(person, told);
      case "guardar":
        return this.putAway(person, told);
      case "silenciar":
      case "escuchar": {
        const other =
          this.find(told.who, person.at) ??
          refuse("No encontramos a esa persona.");
        if (other.id === person.id) {
          return;
        }
        if (told.t === "escuchar") {
          this.unmuted(person.id, other.id);
        }
        this.sql.exec(
          told.t === "silenciar"
            ? "INSERT OR IGNORE INTO mute (person,other) VALUES (?,?)"
            : "DELETE FROM mute WHERE person=? AND other=?",
          person.id,
          other.id
        );
        for (const tab of this.ctx.getWebSockets(person.id)) {
          this.welcome(tab, seat(tab));
        }
        return;
      }
      case "denunciar":
        return told.room
          ? this.reportName(socket, person, told)
          : this.report(socket, person, told);
      case "crear":
      case "invitar":
      case "contestar":
      case "renombrar":
      case "sacar":
      case "salir":
      case "cerrar":
        return this.gather(socket, person, told);
      default:
    }
  }

  /** What somebody muted said to everybody meanwhile does not call later. */
  private unmuted(id: string, other: string) {
    this.sql.exec(
      `INSERT INTO seen (person,room,last) SELECT ?1,'@'||?2,MAX(id) FROM message
       WHERE calls=1 AND author=?2 AND EXISTS (SELECT 1 FROM mute WHERE person=?1 AND other=?2) HAVING COUNT(*)>0
       ON CONFLICT(person,room) DO UPDATE SET last=excluded.last`,
      id,
      other
    );
  }

  private find(user: unknown, at: string) {
    return typeof user === "string"
      ? this.rows<Person>(
          `SELECT p.*, ${side(at)} FROM person p WHERE user=?`,
          user
        )[0]
      : undefined;
  }

  // Talking -------------------------------------------------------------------

  /** The name of a room as this person sees it, and the other way around. */
  private roomOf(person: Person, room: unknown) {
    if (room === "mundo") {
      return person.world
        ? worldRoom(person)
        : refuse("No estás en Mundo. Podés volver desde Ajustes de la charla.");
    }
    if (room === "faccion") {
      return person.settled
        ? factionRoom(person)
        : refuse(
            "La charla de tu facción se abre cuando fundás tu primer pueblo."
          );
    }
    if (typeof room === "string" && isTeam(room)) {
      return teamRoom(this.teamOf(person, room).id);
    }
    const other =
      typeof room === "string" && room.startsWith("@")
        ? this.find(room.slice(1), person.at)
        : undefined;
    if (!other) {
      return refuse("Esa persona todavía no entró a la charla.");
    }
    return other.id === person.id
      ? refuse("No hace falta que te escribas.")
      : pair(person.id, other.id);
  }

  private label(person: Person, room: string) {
    if (isTeam(room)) {
      return room;
    }
    if (!room.startsWith("d:")) {
      return isWorld(room) ? "mundo" : "faccion";
    }
    const other = this.otherIn(person, room);
    return other ? `@${other.user}` : null;
  }
  private otherIn(person: Person, room: string) {
    const id = room
      .slice(2)
      .split(":")
      .find((k) => k !== person.id);
    return this.rows<Person>(
      `SELECT p.*, ${side(person.at)} FROM person p WHERE id=?`,
      id ?? ""
    )[0];
  }

  /** Those the staff silenced neither write nor react. */
  private silenced(person: Person, now: number) {
    const [ban] = this.rows<{ until: number }>(
      "SELECT until FROM ban WHERE person=? AND until>?",
      person.id,
      now
    );
    if (ban) {
      refuse(
        ban.until - now > 400 * DAY
          ? "No podés escribir en la charla."
          : `No podés escribir por ${Math.ceil((ban.until - now) / (60 * MINUTE))} h más.`
      );
    }
  }

  /** Letters only go to who wants them, and never without a way to answer. */
  private mayWrite(person: Person, room: string) {
    const other = room.startsWith("d:") && this.otherIn(person, room);
    if (!other) {
      return;
    }
    if (person.letters === "nadie") {
      refuse(
        "Elegiste que nadie te escriba en privado. Cambialo en Ajustes de la charla para poder escribir."
      );
    }
    if (other.letters === "nadie") {
      refuse(`${other.user} prefiere no recibir mensajes privados.`);
    }
    if (
      other.letters === "aliados" &&
      other.faction !== person.faction &&
      !this.rows(
        "SELECT 1 FROM message WHERE room=? AND author=? LIMIT 1",
        room,
        other.id
      ).length
    ) {
      refuse(`${other.user} solo recibe mensajes privados de sus aliados.`);
    }
  }

  /** A message this person can see now, by its number. */
  private visible(person: Person, id: unknown) {
    const [message] = Number.isSafeInteger(id)
      ? this.rows<Message>(
          `SELECT m.*, p.user, p.name, ${side(person.at)} FROM message m JOIN person p ON p.id=m.author
           LEFT JOIN message r ON r.id=m.thread AND m.thread>0
           WHERE m.id=? AND m.hidden=0 AND COALESCE(r.hidden,0)=0`,
          id as number
        )
      : [];
    return message && this.sees(person, message)
      ? message
      : refuse("Ese mensaje ya no está.");
  }
  /** Whether they are in the room of a message. In a group, also since before
   * it was said, or before the thread it belongs to began. */
  private sees(person: Person, { id, room, side: only, thread }: Message) {
    if (only && only !== sideOf(person)) {
      return false;
    }
    return isTeam(room)
      ? (thread || id) > this.since(teamIn(room), person.id)
      : inside(room, person);
  }

  private hurried(
    person: Person,
    line: string,
    where: string,
    thread: number,
    now: number
  ) {
    const [{ burst, total }] = this.rows<{ burst: number; total: number }>(
      "SELECT COALESCE(SUM(at>?2),0) AS burst, COUNT(*) AS total FROM message WHERE author=?1 AND at>?3",
      person.id,
      now - 10_000,
      now - MINUTE
    );
    if (burst >= 5 || total >= 15) {
      refuse("Vas muy rápido. Esperá unos segundos.");
    }
    const [last] = this.rows<Message>(
      "SELECT * FROM message WHERE author=? ORDER BY id DESC LIMIT 1",
      person.id
    );
    if (
      last?.text === line &&
      last.room === where &&
      last.thread === thread &&
      now - last.at < MINUTE / 2
    ) {
      refuse("Ya dijiste eso.");
    }
  }

  /** Who is named with @, apart from those who chose not to be. */
  private named(
    person: Person,
    where: string,
    line: string,
    now: number,
    root?: Message
  ) {
    const within = (p: Person) =>
      isTeam(where)
        ? this.since(teamIn(where), p.id) < (root?.id ?? Number.MAX_VALUE)
        : isWorld(where) || p.faction === person.faction;
    if (where.startsWith("d:")) {
      return { named: [], shy: [] };
    }
    const all = called(line)
      .filter((user) => !RESERVED.test(user))
      .slice(0, CALLS)
      .flatMap((user) => this.find(user, person.at) ?? [])
      .filter((p) => p.id !== person.id && within(p));
    if (all.length > NAMES) {
      refuse(`Podés nombrar hasta ${NAMES} personas por mensaje.`);
    }
    const reached = (p: Person) => callable(where, p);
    const named = all.filter(reached);
    if (named.length) {
      const before = this.rows<{ names: string }>(
        "SELECT names FROM message WHERE author=? AND at>? AND names<>''",
        person.id,
        now - 10 * MINUTE
      ).reduce((n, r) => n + r.names.split(",").length, 0);
      if (before + named.length > CALLS) {
        refuse(
          "Nombraste a mucha gente en poco tiempo. Sacá el @ o esperá unos minutos."
        );
      }
    }
    return { named, shy: all.filter((p) => !reached(p)) };
  }

  /** The request a message shows, and who may read it. Those of other factions
   * do not learn who needs what, nor where, nor what is answered. */
  private carried(person: Person, where: string, key: unknown, root?: Message) {
    if (root) {
      return { aid: "", only: root.side };
    }
    return isTeam(where) && AID.test(String(key))
      ? { aid: String(key), only: sideOf(person) }
      : { aid: "", only: "" };
  }

  private say(socket: WebSocket, person: Person, told: Told, admin: boolean) {
    const now = Date.now();
    this.silenced(person, now);
    const line = clean(told.text);
    if (!line) {
      return;
    }
    const root = told.thread ? this.visible(person, told.thread) : undefined;
    if (root && (root.thread || root.room.startsWith("d:"))) {
      return refuse("Ese mensaje no se puede responder en un hilo.");
    }
    const where = root?.room ?? this.roomOf(person, told.room);
    this.mayWrite(person, where);
    this.hurried(person, line, where, root?.id ?? 0, now);
    const { named, shy } = this.named(person, where, line, now, root);
    const names = named.map((p) => p.user).join(",");
    const { aid, only } = this.carried(person, where, told.aid, root);
    const crowd = !where.startsWith("d:") && ALL.test(line);
    const calls = Number(crowd && admin);
    const [{ id }] = this.rows<{ id: number }>(
      "INSERT INTO message (room,author,text,at,thread,names,calls,aid,side) VALUES (?,?,?,?,?,?,?,?,?) RETURNING id",
      where,
      person.id,
      line,
      now,
      root?.id ?? 0,
      names,
      calls,
      aid,
      only
    );
    const deaf = this.deafTo(person.id);
    for (const other of named) {
      if (!deaf.has(other.id)) {
        this.sql.exec(
          "INSERT INTO mention (person,message) VALUES (?,?)",
          other.id,
          id
        );
      }
    }
    const message: Message = {
      ...person,
      aid,
      at: now,
      author: person.id,
      calls,
      hidden: 0,
      id,
      names,
      room: where,
      side: only,
      text: line,
      thread: root?.id ?? 0,
    };
    if (root) {
      this.answer(message, root, deaf);
    } else {
      for (const [to, who] of this.audience(where, deaf, id, only)) {
        this.tell(to, {
          t: "mensaje",
          message: this.show(who, message, callable(where, who)),
          other: this.facing(who, where),
        });
      }
    }
    this.remark(socket, crowd && !admin, shy);
  }
  /** What its author should know about a message that went out all the same. */
  private remark(socket: WebSocket, plain: boolean, shy: Person[]) {
    if (plain) {
      this.tell(socket, {
        t: "aviso",
        text: "Solo un admin puede nombrar a todos. Tu mensaje salió como texto común.",
      });
    }
    if (shy.length) {
      const who = shy.map((p) => p.user).join(" y ");
      this.tell(socket, {
        t: "aviso",
        text: `${who} no ${shy.length > 1 ? "reciben" : "recibe"} menciones en Mundo. Tu mensaje salió igual.`,
      });
    }
  }

  // Threads -------------------------------------------------------------------

  /** Whoever starts a thread or answers in it follows it from then on. */
  private answer(message: Message, root: Message, deaf: Set<string>) {
    this.sql.exec(
      "INSERT INTO follow (thread,person,seen) VALUES (?1,?2,?3) ON CONFLICT(thread,person) DO UPDATE SET seen=max(seen,?3)",
      root.id,
      message.author,
      message.id
    );
    this.sql.exec(
      "INSERT OR IGNORE INTO follow (thread,person,seen) VALUES (?,?,0)",
      root.id,
      root.author
    );
    const yours = new Set(
      this.rows<{ person: string }>(
        "SELECT person FROM follow WHERE thread=?",
        root.id
      ).map((r) => r.person)
    );
    const away = this.deafTo(root.author);
    for (const [socket, who] of this.audience(
      root.room,
      deaf,
      root.id,
      root.side
    )) {
      this.tell(socket, {
        t: "respuesta",
        message: this.show(who, message, callable(root.room, who)),
        ...(yours.has(who.id) &&
          !away.has(who.id) && { root: this.show(who, root) }),
      });
    }
  }

  /** One thread, from the message that began it. */
  private unfold(socket: WebSocket, person: Person, { id }: Told) {
    const found = this.visible(person, id);
    const root = found.thread ? this.visible(person, found.thread) : found;
    const answers = this.rows<Message>(
      `SELECT m.*, p.user, p.name, ${side(person.at)} FROM message m JOIN person p ON p.id=m.author
       WHERE m.thread=?1 AND m.thread>0 AND m.hidden=0 AND m.author NOT IN (${SILENT}?2)
       ORDER BY m.id DESC LIMIT ${ANSWERS}`,
      root.id,
      person.id
    ).reverse();
    const [first, ...messages] = this.dress(person, [root, ...answers]);
    const quiet = this.deafTo(root.author).has(person.id);
    this.tell(socket, {
      t: "hilo",
      messages,
      root: quiet ? { ...first, reactions: undefined, quiet, text: "" } : first,
    });
  }

  // Reactions and names -------------------------------------------------------

  private react(socket: WebSocket, person: Person, told: Told) {
    const { id } = told;
    const kind = String(told.kind);
    const on = told.on === true;
    if (!KINDS.has(kind)) {
      return;
    }
    const had =
      this.rows(
        "SELECT 1 FROM reaction WHERE message=? AND person=? AND kind=?",
        Number(id) || 0,
        person.id,
        kind
      ).length > 0;
    const news = { id, kind, on, t: "reaccion", user: person.user };
    let message: Message;
    try {
      this.silenced(person, Date.now());
      message = this.visible(person, id);
      this.mayWrite(person, message.room);
      if (!this.calm(`r:${person.id}`, 10)) {
        refuse("Vas muy rápido. Esperá unos segundos.");
      }
    } catch (cause) {
      // The page had already drawn it.
      this.tell(socket, { ...news, on: had });
      throw cause;
    }
    if (had === on) {
      return;
    }
    this.sql.exec(
      on
        ? "INSERT INTO reaction (message,person,kind) VALUES (?,?,?)"
        : "DELETE FROM reaction WHERE message=? AND person=? AND kind=?",
      message.id,
      person.id,
      kind
    );
    for (const [to] of this.audience(
      message.room,
      this.deafTo(person.id),
      message.thread || message.id,
      message.side
    )) {
      this.tell(to, news);
    }
  }

  /** Names to finish an @ with: only people connected now, a few at a time. */
  private suggest(socket: WebSocket, person: Person, { room, text }: Told) {
    const start = String(text).toLowerCase();
    // The page already knows who is in a group. Who is connected, only this would
    // tell.
    if (isTeam(String(room)) || (room === "faccion" && !person.settled)) {
      return;
    }
    if (!(START.test(start) && this.calm(`n:${person.id}`, 15))) {
      return;
    }
    const muted = new Set(
      this.rows<{ other: string }>(`${SILENT}?`, person.id).map((r) => r.other)
    );
    const found = new Map<string, Person>();
    for (const [, who] of this.audience(
      room === "faccion" ? factionRoom(person) : worldRoom(person),
      muted
    )) {
      if (
        who.id !== person.id &&
        who.user.toLowerCase().startsWith(start) &&
        (room === "faccion" || who.mentions)
      ) {
        found.set(who.id, who);
      }
    }
    this.tell(socket, {
      t: "nombres",
      people: [...found.values()]
        .sort((a, b) => a.user.localeCompare(b.user))
        .slice(0, 8)
        .map((p) => this.card(p)),
      text,
    });
  }

  // What each one chooses -----------------------------------------------------

  private settings({ admin, letters, mentions, world }: Person) {
    return {
      letters,
      mentions: Boolean(mentions),
      world: Boolean(world),
      ...(admin && { admin }),
    };
  }
  private adjust(person: Person, { letters, mentions, world }: Told) {
    const next: Person = {
      ...person,
      letters: WHO.has(String(letters)) ? String(letters) : person.letters,
      mentions:
        typeof mentions === "boolean" ? Number(mentions) : person.mentions,
      world: typeof world === "boolean" ? Number(world) : person.world,
    };
    // Whatever called everybody while they did not want it is not news now.
    if (callable("mundo", next) && !callable("mundo", person)) {
      next.called = this.newest();
    }
    if (!this.calm(`a:${person.id}`, 10)) {
      refuse("Vas muy rápido. Esperá unos segundos.");
    }
    this.sql.exec(
      "UPDATE person SET letters=?, mentions=?, world=?, called=? WHERE id=?",
      next.letters,
      next.mentions,
      next.world,
      next.called,
      person.id
    );
    for (const tab of this.ctx.getWebSockets(person.id)) {
      // Each page may be at another world.
      const there: Person = {
        ...seat(tab),
        called: next.called,
        letters: next.letters,
        mentions: next.mentions,
        world: next.world,
      };
      tab.serializeAttachment(there);
      if (next.world === person.world) {
        this.tell(tab, { settings: this.settings(there), t: "ajustes" });
      } else {
        this.welcome(tab, there);
      }
    }
  }

  // Who hears -----------------------------------------------------------------

  private deafTo(author: string) {
    return new Set(
      this.rows<{ person: string }>(
        "SELECT person FROM mute WHERE other=?",
        author
      ).map((r) => r.person)
    );
  }
  /** The open pages that can see a room. In a group, those of who was already
   * there when the message `first` was said, and only of one side if it says. */
  private audience(room: string, deaf: Set<string>, first = 0, only = "") {
    if (isTeam(room)) {
      return this.rows<{ person: string }>(
        "SELECT person FROM member WHERE team=? AND since<?",
        teamIn(room),
        first
      )
        .filter(({ person }) => !deaf.has(person))
        .flatMap(({ person }) => this.ctx.getWebSockets(person))
        .map((socket) => [socket, seat(socket)] as const)
        .filter(([, who]) => !only || only === sideOf(who));
    }
    const sockets = room.startsWith("d:")
      ? room
          .slice(2)
          .split(":")
          .flatMap((id) => this.ctx.getWebSockets(id))
      : this.ctx.getWebSockets();
    return sockets
      .map((socket) => [socket, seat(socket)] as const)
      .filter(([, who]) => inside(room, who) && !deaf.has(who.id));
  }
  private tell(socket: WebSocket, data: unknown) {
    try {
      socket.send(JSON.stringify(data));
    } catch {
      // It was leaving.
    }
  }

  private card(person: Person | undefined) {
    return (
      person && {
        faction: person.faction,
        name: person.name,
        user: person.user,
      }
    );
  }
  /** Who is at the other end of a letter. The pages from before groups draw
   * them as if they were a person. */
  private facing(person: Person, room: string) {
    if (room.startsWith("d:")) {
      return this.card(this.otherIn(person, room));
    }
    if (!isTeam(room)) {
      return;
    }
    const [team] = this.rows<Team>(
      "SELECT * FROM team WHERE id=?",
      teamIn(room)
    );
    return { faction: person.faction, name: "", user: this.nameOf(team) };
  }
  /** `reached` is whether a call to everybody in it is also for them. */
  private show(person: Person, m: Message, reached = false) {
    return {
      at: m.at,
      faction: m.faction,
      id: m.id,
      mine: m.author === person.id,
      name: m.name,
      room: this.label(person, m.room),
      text: m.text,
      user: m.user,
      ...(m.aid && { aid: m.aid }),
      ...(m.brought && { brought: m.brought }),
      ...(m.calls && { all: true }),
      ...(m.calls && reached && m.author !== person.id && { called: true }),
      ...(m.names && { names: m.names.split(",") }),
      ...(m.thread && { thread: m.thread }),
    };
  }

  /** Messages as this person sees them, with reactions and answers. */
  private dress(
    person: Person,
    messages: Message[],
    calls = this.callsTo(person)
  ) {
    const ids = JSON.stringify(messages.map((m) => m.id));
    const reactions = new Map<
      number,
      Map<string, { kind: string; mine?: boolean; n: number; who: string[] }>
    >();
    for (const { kind, message, user } of this.rows<{
      kind: string;
      message: number;
      user: string;
    }>(
      `SELECT r.message, r.kind, p.user FROM reaction r JOIN person p ON p.id=r.person
       WHERE r.message IN (SELECT value FROM json_each(?1)) AND r.person NOT IN (${SILENT}?2)`,
      ids,
      person.id
    )) {
      const all = reactions.get(message) ?? new Map();
      const one = all.get(kind) ?? { kind, n: 0, who: [] };
      one.n++;
      if (user === person.user) {
        one.mine = true;
      }
      if (one.who.length < FACES) {
        one.who.push(user);
      }
      reactions.set(message, all.set(kind, one));
    }
    const answers = new Map(
      this.rows<Message & { n: number }>(
        `SELECT t.n, m.*, p.user, p.name FROM (
           SELECT thread, COUNT(*) AS n, MAX(id) AS last FROM message
           WHERE thread IN (SELECT value FROM json_each(?1)) AND thread>0 AND hidden=0 AND author NOT IN (${SILENT}?2)
           GROUP BY thread
         ) t JOIN message m ON m.id=t.last JOIN person p ON p.id=m.author`,
        ids,
        person.id
      ).map(({ thread, n, at, id, name, text, user }) => [
        thread,
        { last: { at, id, name, text, user }, n },
      ])
    );
    const called = new Set(calls.map((m) => m.id));
    return messages.map((m) => ({
      ...this.show(person, m, called.has(m.id)),
      ...(reactions.has(m.id) && {
        reactions: [...(reactions.get(m.id)?.values() ?? [])],
      }),
      ...(answers.has(m.id) && { answers: answers.get(m.id) }),
    }));
  }

  /** The threads this person takes part in and what is new in each. */
  private following(person: Person, calls: Message[]) {
    return this.rows<Message & { last: number; unread: number }>(
      `SELECT r.*, p.user, p.name, ${side(person.at)},
         (SELECT MAX(id) FROM message WHERE thread=r.id AND thread>0 AND hidden=0) AS last,
         (SELECT COUNT(*) FROM message a WHERE a.thread=r.id AND a.thread>0 AND a.id>f.seen AND a.hidden=0 AND a.author<>?1
            AND a.author NOT IN (${SILENT}?1) AND a.id NOT IN (SELECT message FROM mention WHERE person=?1)
            AND a.id NOT IN (SELECT value FROM json_each(?2))) AS unread
       FROM follow f JOIN message r ON r.id=f.thread JOIN person p ON p.id=r.author
       WHERE f.person=?1 AND r.hidden=0 AND r.author NOT IN (${SILENT}?1)
       ORDER BY f.thread DESC LIMIT ${THREADS}`,
      person.id,
      JSON.stringify(calls.map((m) => m.id))
    )
      .filter((r) => r.last && this.sees(person, r))
      .map((r) => ({
        ...this.show(person, r),
        last: r.last,
        unread: r.unread,
      }));
  }
  /** The last calls to everybody that reach this person, newest first: those
   * made in their rooms since they are there, by whom they hear. */
  private callsTo(person: Person) {
    const rooms = Object.fromEntries([
      ...(person.settled ? [[factionRoom(person), person.home]] : []),
      ...(callable("mundo", person)
        ? [[worldRoom(person), Math.max(person.since, person.called)]]
        : []),
      ...(person.teams
        ? this.rows<{ since: number; team: number }>(
            "SELECT team,since FROM member WHERE person=?",
            person.id
          ).map(({ since, team }) => [teamRoom(team), since])
        : []),
    ]);
    return this.rows<Message>(
      `SELECT m.*, p.user, p.name, ${side(person.at)} FROM json_each(?2) w JOIN message m ON m.room=w.key AND m.calls=1 AND m.id>w.value
       JOIN person p ON p.id=m.author LEFT JOIN message r ON r.id=m.thread AND m.thread>0
       WHERE m.author<>?1 AND m.hidden=0 AND COALESCE(r.hidden,0)=0 AND m.author NOT IN (${SILENT}?1)
         AND m.id>COALESCE((SELECT last FROM seen WHERE person=?1 AND room='@'||m.author),0)
       ORDER BY m.id DESC LIMIT ${MENTIONS}`,
      person.id,
      JSON.stringify(rooms)
    ).filter((m) => this.sees(person, m));
  }
  private mentionsOf(person: Person, calls: Message[]) {
    const own = this.rows<Message>(
      `SELECT m.*, p.user, p.name, ${side(person.at)} FROM mention x JOIN message m ON m.id=x.message JOIN person p ON p.id=m.author
       LEFT JOIN message r ON r.id=m.thread AND m.thread>0
       WHERE x.person=?1 AND m.hidden=0 AND COALESCE(r.hidden,0)=0 AND m.author NOT IN (${SILENT}?1)
       ORDER BY x.message DESC LIMIT ${MENTIONS}`,
      person.id
    ).filter((m) => this.sees(person, m));
    // The same one may also name them.
    return [...new Map([...own, ...calls].map((m) => [m.id, m])).values()]
      .sort((a, b) => a.id - b.id)
      .slice(-MENTIONS)
      .map((m) => this.show(person, m, calls.includes(m)));
  }

  private welcome(socket: WebSocket, person: Person) {
    const calls = this.callsTo(person);
    const past = (room: string, since: number) =>
      this.rows<Message>(
        `SELECT m.*, p.user, p.name, ${side(person.at)} FROM message m JOIN person p ON p.id=m.author
         WHERE m.room=?1 AND m.thread=0 AND m.hidden=0 AND m.author NOT IN (SELECT other FROM mute WHERE person=?2) AND m.id>?3 AND m.side IN ('',?4)
         ORDER BY m.id DESC LIMIT ${HISTORY}`,
        room,
        person.id,
        since,
        sideOf(person)
      ).reverse();
    const seen = new Map(
      this.rows<{ last: number; room: string }>(
        "SELECT room,last FROM seen WHERE person=?",
        person.id
      ).map((r) => [r.room, r.last])
    );
    const open = (room: string, since = 0) => ({
      messages: this.dress(person, past(room, since), calls),
      room: this.label(person, room),
      seen: seen.get(room) ?? 0,
    });
    // Those they closed go last, and are said to be so.
    const letters = this.rows<{ room: string; shut: number }>(
      `SELECT m.room, COALESCE(MAX(s.last),0) AS shut FROM message m LEFT JOIN seen s ON s.person=?3 AND s.room='${shutOf("")}'||m.room
       WHERE m.room LIKE 'd:%' AND (m.room LIKE ?1 OR m.room LIKE ?2) AND m.hidden=0 AND m.author NOT IN (${SILENT}?3)
       GROUP BY m.room ORDER BY MAX(m.id)<=shut, MAX(m.id) DESC LIMIT ${LETTERS}`,
      `d:${person.id}:%`,
      `d:%:${person.id}`,
      person.id
    )
      .map(({ room, shut }) => ({
        ...open(room),
        other: this.facing(person, room),
        ...(shut && { shut }),
      }))
      .filter((r) => r.other && r.messages.length);
    const circles = this.circles(person);
    this.tell(socket, {
      ...circles,
      t: "hola",
      mentions: this.mentionsOf(person, calls),
      mentionsSeen: seen.get("menciones") ?? 0,
      muted: this.rows<{ user: string }>(
        "SELECT p.user FROM mute m JOIN person p ON p.id=m.other WHERE m.person=? ORDER BY p.user",
        person.id
      ).map((r) => r.user),
      rooms: [
        ...(person.world ? [open(worldRoom(person))] : []),
        ...(person.settled ? [open(factionRoom(person))] : []),
        ...circles.groups.map(({ room }) => ({
          ...open(room, this.since(teamIn(room), person.id)),
          other: this.facing(person, room),
        })),
        ...letters,
      ],
      settings: this.settings(person),
      shuts: true,
      threads: this.following(person, calls),
      user: person.user,
    });
  }

  private mark(person: Person, { id, room, thread }: Told) {
    if (!(Number.isSafeInteger(id) && (id as number) > 0)) {
      return;
    }
    if (Number.isSafeInteger(thread)) {
      this.sql.exec(
        "UPDATE follow SET seen=?3 WHERE thread=?1 AND person=?2 AND seen<?3",
        thread as number,
        person.id,
        id as number
      );
    } else {
      this.sql.exec(
        "INSERT INTO seen (person,room,last) VALUES (?1,?2,?3) ON CONFLICT(person,room) DO UPDATE SET last=max(last,?3)",
        person.id,
        room === "menciones" ? room : this.roomOf(person, room),
        id as number
      );
    }
  }

  /** Closes a letter up to a message, or opens it again with a zero. Nothing of
   * what was said is touched, and only their own pages are told. With the next
   * message it is open again, without having to write anything. */
  private putAway(person: Person, { id, room }: Told) {
    if (!(Number.isSafeInteger(id) && (id as number) >= 0)) {
      return;
    }
    const where = this.roomOf(person, room);
    if (!where.startsWith("d:")) {
      return;
    }
    // What was not said yet cannot be closed.
    const last = Math.min(id as number, this.newest());
    if (last) {
      this.mark(person, { id: last, room });
      this.sql.exec(
        "INSERT INTO seen (person,room,last) VALUES (?1,?2,?3) ON CONFLICT(person,room) DO UPDATE SET last=?3",
        person.id,
        shutOf(where),
        last
      );
    } else {
      this.sql.exec(
        "DELETE FROM seen WHERE person=? AND room=?",
        person.id,
        shutOf(where)
      );
    }
    for (const tab of this.ctx.getWebSockets(person.id)) {
      this.tell(tab, {
        id: last,
        room: this.label(person, where),
        t: "cerrado",
      });
    }
  }

  // Groups --------------------------------------------------------------------

  /** The last message said before somebody arrived. Nobody else saw any. */
  private since(team: number, id: string) {
    const [found] = this.rows<{ since: number }>(
      "SELECT since FROM member WHERE team=? AND person=?",
      team,
      id
    );
    return found ? found.since : Number.MAX_VALUE;
  }
  private teamOf(person: Person, room: unknown) {
    const [team] = this.rows<Team>(
      "SELECT t.* FROM member m JOIN team t ON t.id=m.team WHERE m.team=? AND m.person=?",
      teamIn(room),
      person.id
    );
    return team ?? refuse("Ese grupo ya no está.");
  }
  private ownedBy(person: Person, room: unknown) {
    const team = this.teamOf(person, room);
    return team.owner === person.id
      ? team
      : refuse("Eso solo lo puede hacer quien lleva el grupo.");
  }
  private nameOf(team: Team) {
    return team.hidden ? NAMELESS : team.name;
  }
  private count(query: string, ...values: SqlStorageValue[]) {
    return this.rows<{ n: number }>(
      `SELECT COUNT(*) AS n ${query}`,
      ...values
    )[0].n;
  }
  private membersOf(team: number) {
    return this.rows<{ person: string }>(
      "SELECT person FROM member WHERE team=?",
      team
    ).map((r) => r.person);
  }
  private invitedTo(team: number) {
    return this.rows<{ person: string }>(
      "SELECT person FROM invite WHERE team=? AND open=1",
      team
    ).map((r) => r.person);
  }

  /** The groups of this person, with who is in each, and what waits for their
   * answer. Of the others nothing more is said than in the chat. */
  private circles(person: Person) {
    if (!person.teams) {
      return { groups: [], invites: [] };
    }
    const groups = this.rows<Team>(
      "SELECT t.* FROM member m JOIN team t ON t.id=m.team WHERE m.person=? ORDER BY m.at, t.id",
      person.id
    ).map((team) => ({
      name: this.nameOf(team),
      people: this.rows<Person>(
        `SELECT p.*, ${side(person.at)} FROM member m JOIN person p ON p.id=m.person WHERE m.team=? ORDER BY p.id<>?, m.at, m.since, p.id`,
        team.id,
        team.owner
      ).map((p) => ({
        ...this.card(p),
        ...(p.id === team.owner && { owner: true }),
      })),
      room: teamRoom(team.id),
      ...(team.owner === person.id && {
        asked: this.rows<{ user: string }>(
          "SELECT p.user FROM invite i JOIN person p ON p.id=i.person WHERE i.team=? AND i.open=1 ORDER BY i.at, p.user",
          team.id
        ).map((r) => r.user),
      }),
    }));
    // Whoever invites is not told that they are muted.
    const invites = this.rows<Team & Person & { n: number }>(
      `SELECT t.name, t.hidden, i.team AS id, p.user, ${sideIn(person.at)}, (SELECT COUNT(*) FROM member WHERE team=t.id) AS n
       FROM invite i JOIN team t ON t.id=i.team JOIN person p ON p.id=i.author
       WHERE i.person=?1 AND i.open=1 AND i.author NOT IN (${SILENT}?1) ORDER BY i.at DESC, t.id DESC`,
      person.id
    ).map((i) => ({
      faction: i.faction,
      n: i.n,
      name: this.nameOf(i),
      room: teamRoom(i.id),
      user: i.user,
    }));
    return { groups, invites };
  }
  /** Tells how their groups are now to those with the game open. */
  private regroup(ids: string[]) {
    for (const id of new Set(ids)) {
      for (const tab of this.ctx.getWebSockets(id)) {
        const who: Person = { ...seat(tab), teams: 1 };
        tab.serializeAttachment(who);
        this.tell(tab, { ...this.circles(who), t: "grupos" });
      }
    }
  }

  private gather(socket: WebSocket, person: Person, told: Told) {
    const { name, on, room, who } = told;
    const now = Date.now();
    if (!this.calm(`g:${person.id}`, 10)) {
      return refuse("Vas muy rápido. Esperá unos segundos.");
    }
    switch (told.t) {
      case "crear": {
        this.silenced(person, now);
        this.roomFor(person);
        const [{ id }] = this.rows<{ id: number }>(
          "INSERT INTO team (name,owner,namer,named) VALUES (?1,?2,?2,?3) RETURNING id",
          title(name),
          person.id,
          this.unused(now)
        );
        this.join(id, person.id, now);
        this.regroup([person.id]);
        return this.tell(socket, { room: teamRoom(id), t: "creado" });
      }
      case "renombrar": {
        this.silenced(person, now);
        const { id } = this.ownedBy(person, room);
        this.sql.exec(
          "UPDATE team SET name=?, namer=?, named=?, hidden=0 WHERE id=?",
          title(name),
          person.id,
          this.unused(now),
          id
        );
        return this.regroup([...this.membersOf(id), ...this.invitedTo(id)]);
      }
      case "invitar":
        return this.invite(person, this.ownedBy(person, room), who, now);
      case "contestar":
        return this.reply(person, room, on === true, now);
      case "sacar": {
        const team = this.ownedBy(person, room);
        const other =
          this.find(who, person.at) ?? refuse("No encontramos a esa persona.");
        const here = [...this.membersOf(team.id), ...this.invitedTo(team.id)];
        if (other.id === person.id || !here.includes(other.id)) {
          return;
        }
        // It also takes back an invitation.
        this.sql.exec(
          "UPDATE invite SET open=0 WHERE team=? AND person=?",
          team.id,
          other.id
        );
        return this.regroup([...this.part(team, other.id), other.id]);
      }
      case "salir": {
        const team = this.teamOf(person, room);
        return this.regroup([...this.part(team, person.id), person.id]);
      }
      default:
        return this.regroup(this.dissolve(this.ownedBy(person, room)));
    }
  }

  /** A moment in which no other group got its name. */
  private unused(now: number) {
    const [{ last }] = this.rows<{ last: number }>(
      "SELECT COALESCE(MAX(named),0) AS last FROM team"
    );
    return Math.max(now, last + 1);
  }
  private roomFor(person: Person) {
    if (this.count("FROM member WHERE person=?", person.id) >= TEAMS) {
      refuse(`Podés estar en hasta ${TEAMS} grupos. Salí de alguno primero.`);
    }
  }
  private join(team: number, id: string, now: number) {
    this.sql.exec(
      "INSERT INTO member (team,person,since,at) SELECT ?,?,COALESCE(MAX(id),0),? FROM message",
      team,
      id,
      now
    );
    this.sql.exec("UPDATE person SET teams=1 WHERE id=?", id);
  }

  /** Reaches the same people a letter would, and says as much when it cannot. */
  private invite(person: Person, team: Team, who: unknown, now: number) {
    this.silenced(person, now);
    const other =
      this.find(who, person.at) ??
      refuse("Esa persona todavía no entró a la charla.");
    if (this.since(team.id, other.id) < Number.MAX_VALUE) {
      refuse(`${other.user} ya está en el grupo.`);
    }
    this.mayWrite(person, pair(person.id, other.id));
    const [before] = this.rows<{ at: number; open: number }>(
      "SELECT at,open FROM invite WHERE team=? AND person=?",
      team.id,
      other.id
    );
    if (before?.open) {
      refuse(`${other.user} ya tiene la invitación.`);
    }
    if (before && now - before.at < DAY) {
      refuse(`Ya invitaste a ${other.user} hace poco. Probá mañana.`);
    }
    if (
      this.membersOf(team.id).length + this.invitedTo(team.id).length >=
      MEMBERS
    ) {
      refuse(`Un grupo es de hasta ${MEMBERS}, contando a los invitados.`);
    }
    if (
      this.count("FROM invite WHERE author=? AND at>?", person.id, now - DAY) >=
      INVITES
    ) {
      refuse("Ya mandaste muchas invitaciones. Probá mañana.");
    }
    if (
      this.count(
        `FROM invite WHERE person=?1 AND open=1 AND author NOT IN (${SILENT}?1)`,
        other.id
      ) >= INVITED
    ) {
      refuse(`${other.user} tiene muchas invitaciones sin contestar.`);
    }
    this.sql.exec(
      "INSERT INTO invite (team,person,author,at) VALUES (?1,?2,?3,?4) ON CONFLICT(team,person) DO UPDATE SET author=?3, at=?4, open=1",
      team.id,
      other.id,
      person.id,
      now
    );
    this.sql.exec("UPDATE person SET teams=1 WHERE id=?", other.id);
    this.regroup([person.id, other.id]);
  }
  /** Nobody is in a group without having said yes. */
  private reply(person: Person, room: unknown, yes: boolean, now: number) {
    const [team] = this.rows<Team>(
      `SELECT t.* FROM invite i JOIN team t ON t.id=i.team WHERE i.team=?2 AND i.person=?1 AND i.open=1 AND i.author NOT IN (${SILENT}?1)`,
      person.id,
      teamIn(room)
    );
    if (!team) {
      return refuse("Esa invitación ya no está.");
    }
    if (yes) {
      this.roomFor(person);
      this.join(team.id, person.id, now);
    }
    this.sql.exec(
      "UPDATE invite SET open=0 WHERE team=? AND person=?",
      team.id,
      person.id
    );
    this.regroup([
      person.id,
      ...(yes ? this.membersOf(team.id) : [team.owner]),
    ]);
  }

  /** Takes somebody out, with what they had pending there. If it was theirs it
   * goes to who has been there the longest. Returns whom to tell. */
  private part(team: Team, id: string): string[] {
    const room = teamRoom(team.id);
    this.sql.exec("DELETE FROM member WHERE team=? AND person=?", team.id, id);
    this.sql.exec("DELETE FROM seen WHERE person=? AND room=?", id, room);
    for (const [table, column] of [
      ["mention", "message"],
      ["follow", "thread"],
    ]) {
      this.sql.exec(
        `DELETE FROM ${table} WHERE person=? AND ${column} IN (SELECT id FROM message WHERE room=?)`,
        id,
        room
      );
    }
    if (team.owner !== id) {
      return this.membersOf(team.id);
    }
    const [next] = this.rows<{ person: string }>(
      "SELECT person FROM member WHERE team=? ORDER BY at, since, person LIMIT 1",
      team.id
    );
    if (!next) {
      return this.dissolve(team);
    }
    this.sql.exec("UPDATE team SET owner=? WHERE id=?", next.person, team.id);
    // Nobody is invited by who is not there.
    const asked = this.invitedTo(team.id);
    this.sql.exec("UPDATE invite SET open=0 WHERE team=?", team.id);
    return [...this.membersOf(team.id), ...asked];
  }
  /** A group leaves with everything that was said in it. Its invitations stay
   * closed, so that opening another does not let them send more. */
  private dissolve({ id }: Team) {
    const room = teamRoom(id);
    const told = [...this.membersOf(id), ...this.invitedTo(id)];
    const said = "(SELECT id FROM message WHERE room=?1)";
    const people = "(SELECT person FROM member WHERE team=?2)";
    this.sql.exec(`DELETE FROM reaction WHERE message IN ${said}`, room);
    this.sql.exec(`DELETE FROM follow WHERE thread IN ${said}`, room);
    this.sql.exec(
      `DELETE FROM mention WHERE person IN ${people} AND message IN ${said}`,
      room,
      id
    );
    this.sql.exec(
      `DELETE FROM seen WHERE person IN ${people} AND room=?1`,
      room,
      id
    );
    this.sql.exec("DELETE FROM message WHERE room=?", room);
    this.sql.exec("DELETE FROM member WHERE team=?", id);
    this.sql.exec("UPDATE invite SET open=0 WHERE team=?", id);
    this.sql.exec("DELETE FROM team WHERE id=?", id);
    return told;
  }

  // Order ---------------------------------------------------------------------

  private report(socket: WebSocket, person: Person, { id, why }: Told) {
    const [message] = Number.isSafeInteger(id)
      ? this.rows<Message>("SELECT * FROM message WHERE id=?", id as number)
      : [];
    if (!(message && this.sees(person, message))) {
      return refuse("Ese mensaje ya no está.");
    }
    if (message.author === person.id || !WHY.has(String(why))) {
      return;
    }
    // Inside a thread, how it began and the last answers before this one.
    const before = this.rows<{ text: string; user: string }>(
      `SELECT p.user, m.text FROM message m JOIN person p ON p.id=m.author WHERE m.id IN (
         SELECT * FROM (SELECT id FROM message WHERE room=?1 AND thread=?2 AND id<?3 ORDER BY id DESC LIMIT ?4)
         UNION SELECT ?2
       ) ORDER BY m.id`,
      message.room,
      message.thread,
      message.id,
      message.thread ? 4 : 5
    );
    const [team] = this.rows<Team>(
      "SELECT * FROM team WHERE id=?",
      teamIn(message.room)
    );
    this.accuse(socket, person, String(why), {
      ...message,
      before: JSON.stringify(before),
      place: team?.name ?? "",
    });
  }
  /** The name of a group can be reported by who is in it or was invited. Its
   * number is the moment it was given, as a negative, to tell it from messages. */
  private reportName(socket: WebSocket, person: Person, { room, why }: Told) {
    const [team] = this.rows<Team>(
      `SELECT * FROM team WHERE id=?1 AND (EXISTS (SELECT 1 FROM member WHERE team=?1 AND person=?2)
         OR EXISTS (SELECT 1 FROM invite WHERE team=?1 AND person=?2 AND open=1))`,
      teamIn(room),
      person.id
    );
    if (!team) {
      return refuse("Ese grupo ya no está.");
    }
    if (team.namer === person.id || !WHY.has(String(why))) {
      return;
    }
    this.accuse(socket, person, String(why), {
      author: team.namer,
      before: "[]",
      id: -team.named,
      place: team.name,
      room: teamRoom(team.id),
      text: team.name,
    });
  }
  private accuse(
    socket: WebSocket,
    person: Person,
    why: string,
    what: Pick<Message, "author" | "id" | "room" | "text"> & {
      before: string;
      place: string;
    }
  ) {
    this.sql.exec(
      "INSERT OR IGNORE INTO report (message,reporter,author,why,at,text,room,before,place,counts) VALUES (?,?,?,?,?,?,?,?,?,?)",
      what.id,
      person.id,
      what.author,
      why,
      Date.now(),
      what.text,
      what.room.slice(0, 1),
      what.before,
      what.place,
      Number(person.settled && Date.now() - person.born > KNOWN)
    );
    if (
      this.count(
        "FROM report WHERE message=? AND done=0 AND counts=1",
        what.id
      ) >= ENOUGH
    ) {
      this.hide(what.id);
    }
    this.tell(socket, {
      t: "aviso",
      text: "Gracias. Lo va a revisar quien lleva el juego.",
    });
  }

  /** Hides the name of a group, or shows it again. */
  private veil(named: number, hidden: number) {
    const [team] = this.rows<Team>(
      "UPDATE team SET hidden=? WHERE named=? RETURNING *",
      hidden,
      named
    );
    if (team) {
      this.regroup([...this.membersOf(team.id), ...this.invitedTo(team.id)]);
    }
  }
  private hide(id: number) {
    if (id < 0) {
      return this.veil(-id, 1);
    }
    const [found] = this.rows<Message>(
      "UPDATE message SET hidden=1 WHERE id=? RETURNING *",
      id
    );
    const sockets =
      found && isTeam(found.room)
        ? this.audience(found.room, new Set(), found.thread || id).map(
            ([socket]) => socket
          )
        : this.ctx.getWebSockets();
    for (const socket of sockets) {
      this.tell(socket, {
        id,
        t: "borrado",
        ...(found?.thread && { thread: found.thread }),
      });
    }
  }

  /** What is waiting for a decision, the most reported first. */
  private reports() {
    return this.rows<Record<string, SqlStorageValue>>(
      `SELECT r.message, r.text, r.room, r.place, r.before, MIN(r.at) AS at, COUNT(*) AS n, GROUP_CONCAT(DISTINCT r.why) AS why,
         p.user, COALESCE(m.hidden,(SELECT hidden FROM team WHERE named=-r.message),1) AS hidden, COALESCE(m.thread,0) AS thread,
         (SELECT COUNT(DISTINCT message) FROM report WHERE author=r.author AND done=2) AS record,
         (SELECT until FROM ban WHERE person=r.author AND until>?) AS until
       FROM report r LEFT JOIN person p ON p.id=r.author LEFT JOIN message m ON m.id=r.message
       WHERE r.done=0 GROUP BY r.message ORDER BY n DESC, at LIMIT 100`,
      Date.now()
    ).map((r) => ({ ...r, before: JSON.parse(String(r.before)) }));
  }

  private reported(message: number) {
    const [found] = this.rows<{ author: string }>(
      "SELECT author FROM report WHERE message=? AND done=0",
      message
    );
    return found;
  }

  private settle(message: number, act: string, days: number, author?: string) {
    const found = this.reported(message);
    if (
      !found ||
      (author !== undefined && author !== found.author) ||
      !["nada", "borrar", "callar"].includes(act) ||
      (act === "callar" && ![1, 7, 36_500].includes(days))
    ) {
      return false;
    }
    if (act === "nada" && message < 0) {
      this.veil(-message, 0);
    } else if (act === "nada") {
      this.sql.exec("UPDATE message SET hidden=0 WHERE id=?", message);
    } else {
      this.hide(message);
    }
    if (act === "callar" && days > 0) {
      this.sql.exec(
        "INSERT INTO ban (person,until) VALUES (?1,?2) ON CONFLICT(person) DO UPDATE SET until=max(until,?2)",
        found.author,
        Date.now() + Math.min(days, 36_500) * DAY
      );
    }
    this.sql.exec(
      "UPDATE report SET done=? WHERE message=?",
      act === "nada" ? 1 : 2,
      message
    );
    return true;
  }

  private forget(id: string) {
    for (const socket of this.ctx.getWebSockets(id)) {
      socket.close(1000, "Cuenta borrada");
    }
    this.sql.exec(
      "DELETE FROM message WHERE author=?1 OR room LIKE ?2 OR room LIKE ?3",
      id,
      `d:${id}:%`,
      `d:%:${id}`
    );
    // Their groups go on without them, if anybody is left.
    const told = this.rows<{ owner: string }>(
      "SELECT t.owner FROM invite i JOIN team t ON t.id=i.team WHERE i.person=? AND i.open=1",
      id
    ).map((r) => r.owner);
    for (const team of this.rows<Team>(
      "SELECT t.* FROM member m JOIN team t ON t.id=m.team WHERE m.person=?",
      id
    )) {
      told.push(...this.part(team, id));
    }
    this.sql.exec("DELETE FROM invite WHERE person=?1 OR author=?1", id);
    this.sql.exec("UPDATE team SET namer='' WHERE namer=?", id);
    this.sql.exec("DELETE FROM reaction WHERE person=?", id);
    this.sql.exec("DELETE FROM mention WHERE person=?", id);
    this.sql.exec("DELETE FROM follow WHERE person=?", id);
    this.tidy();
    this.sql.exec("DELETE FROM person WHERE id=?", id);
    this.sql.exec("DELETE FROM side WHERE person=?", id);
    this.sql.exec("DELETE FROM mute WHERE person=?1 OR other=?1", id);
    // Also what others kept of their letters with them.
    this.sql.exec(
      "DELETE FROM seen WHERE person=?1 OR room='@'||?1 OR room LIKE ?2 OR room LIKE ?3",
      id,
      `%d:${id}:%`,
      `%d:%:${id}`
    );
    this.sql.exec("DELETE FROM ban WHERE person=?", id);
    this.sql.exec("DELETE FROM report WHERE author=?1 OR reporter=?1", id);
    this.regroup(told.filter((who) => who !== id));
  }
}
