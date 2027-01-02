import { createHash, randomBytes } from "node:crypto";
import type {
  D1Database,
  DurableObjectNamespace,
  ExecutionContext,
  RateLimit,
  SendEmail,
} from "@cloudflare/workers-types";
import { betterAuth } from "better-auth";
import { isAPIError } from "better-auth/api";
import { username } from "better-auth/plugins/username";
import engine from "../../reglas/engine.wasm?url&inline";
import { PanelError } from "./auditoria";
import { settings } from "./avisos";
import { chat, chatRoom, isAdmin, RESERVED } from "./charla";
import {
  claim,
  claimGoogle,
  mailOf,
  NEW,
  prove,
  SUSPENDED,
  solicit,
} from "./correo";
import { christen, googleOptions, hasGoogle, join } from "./google";
import {
  bring,
  broughtBy,
  hostFor,
  hostOf,
  invitations,
  welcomeBy,
} from "./invitaciones";
import { medals } from "./medallas";
import {
  arrive,
  credit,
  knock,
  type Pulse,
  pulse,
  stumble,
  touch,
} from "./metricas";
import { type Pass, Refusal, world } from "./mundo";
import { elective, MAIN, type Realm, roomsOf } from "./mundos";
import { panel } from "./panel";
import { leaveNote, type Note } from "./recados";
import { PANEL } from "./roles";
import { fairness, outcasts, respond, standing } from "./sanciones";
import { everywhere, keepsakesOf, opened, realmOf, signs } from "./temporadas";
import { forgetWatched, observe, tie } from "./vigia";

export interface Bindings {
  DOMINIOS_AUTH_SECRET: string;
  DOMINIOS_BATALLA: DurableObjectNamespace;
  DOMINIOS_CHARLA: DurableObjectNamespace;
  /** Only for the tests: "pasa" or "cae", whether every chasqui that leaves a
   * closed town gets through or none does. Nothing happens without
   * DOMINIOS_SUERTE, and neither of them is ever set in production. */
  DOMINIOS_CHASQUI?: string;
  /** Takes the codes to whoever says an address. */
  DOMINIOS_CORREO?: SendEmail;
  /** Domains of thrown away addresses that are not in the list yet. */
  DOMINIOS_CORREO_VEDADOS?: string;
  DOMINIOS_DB: D1Database;
  /** When the double speed world opens, as a date. */
  DOMINIOS_DOBLE?: string;
  DOMINIOS_JUEGO: RateLimit;
  DOMINIOS_LIMIT: RateLimit;
  /** When the first season of the first world began. Only the tests say so. */
  DOMINIOS_MAYO?: string;
  DOMINIOS_MUNDO: DurableObjectNamespace;
  DOMINIOS_OWNER_ID?: string;
  DOMINIOS_PRISA?: string;
  /** When the general revision begins, as a date. See revision.ts. */
  DOMINIOS_REVISION?: string;
  DOMINIOS_SALA: DurableObjectNamespace;
  DOMINIOS_SUERTE?: string;
  DOMINIOS_VIGIA: DurableObjectNamespace;
  /** Turns a device or a network into a mark. Without it there are none. */
  DOMINIOS_VIGIA_HMAC?: string;
  /** What to watch for and how much it weighs. Without it nobody watches. */
  DOMINIOS_VIGIA_REGLAS?: string;
  /** Says "unidades" to take them out of every world. See unidades-atras.ts. */
  DOMINIOS_VOLVER?: string;
  /** Tests make the move of the world fail when everything is loaded. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
}

const USER = /^[a-zA-Z0-9_]{3,20}$/;
/** The only address that may talk to the server. */
export const ORIGIN = "https://caudillos.xyz";
/** What Cloudflare says when the free quota of the day is over. */
const SPENT = /free tier|daily (read|write) limit/i;
const FAILED = `${ORIGIN}/login?google=error`;
const MAX_BODY = 96 * 1024;
const ENTRY = new Set(["register", "login", "recover", "google"]);
const PRIVATE = new Set([
  "session",
  "logout",
  "save",
  "load",
  "delete",
  "engine",
  "caudillo",
  "correo",
  "avisos",
  "mundo",
  "mundos",
  "pulso",
  "vincular",
  "nombre",
  "unir",
  "anfitrion",
  "invitar",
  "recado",
  "recados",
  "alerta",
]);
/** What a suspended account may still do. */
const SPARED = new Set(["session", "logout", "delete", "alerta"]);
/** The version of the game that is published: the name of its main file. */
const PAGE = typeof __PAGE__ === "string" ? __PAGE__ : "";
/** What somebody whose account waits for an address may still do. */
const WAITING = new Set(["alerta", "delete", "logout", "pulso", "session"]);
const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");

function reply(data: unknown, status = 200, session?: Headers) {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
  for (const cookie of session?.getSetCookie() ?? []) {
    headers.append("set-cookie", cookie);
  }
  return Response.json(data, { headers, status });
}
const error = (message: string, status = 400) =>
  reply({ error: message }, status);
/** The page loads again when it reads `suspended`, and says what happened. */
const suspended = (until: number) =>
  reply(
    {
      error: `Tu cuenta está suspendida hasta el ${dayName(until)}.`,
      suspended: until,
    },
    403
  );
/** The world said no. It may be because the page is from another version. */
const denied = ({ message }: Error) =>
  reply({ error: message, page: PAGE }, 409);
/** These mean everybody in the chat. Whoever already had one keeps it. */
const reserved = () => error("Ese nombre está reservado. Probá con otro.", 409);
const limited = () => error("Demasiados intentos. Espera un minuto.", 429);
interface Command {
  act?: string;
  action?: string;
  actor?: string;
  before?: number;
  caudillo?: Caudillo;
  caudilloRevision?: number;
  code?: string;
  date?: string;
  days?: number;
  /** Where the browser of a phone is told things. */
  device?: unknown;
  /** Count again now, instead of what was counted a moment ago. */
  fresh?: boolean;
  /** The label of the link somebody came by. */
  from?: string;
  /** The code of the friend who invited them. */
  invite?: string;
  /** Their address, and the code that arrived there. */
  mail?: unknown;
  mailCode?: unknown;
  /** Which medal, and what it says. */
  medalKind?: unknown;
  merit?: unknown;
  message?: number;
  name: string;
  /** Why somebody of the team decided what they did. */
  nota?: unknown;
  /** What they tell the team. */
  note?: Note;
  order?: Record<string, unknown>;
  /** Which version of the game the browser has open. */
  page?: string;
  password?: string;
  pulse?: Pulse;
  reason?: string;
  revision?: number;
  save?: Snapshot;
  /** The one the page thinks its world is in. */
  season?: number;
  /** The landing has counted this visit already. */
  seen?: boolean;
  /** Notes to the team that were read. */
  seenNotes?: unknown;
  /** How the order was given: see juego/src/senal.js. */
  senal?: unknown;
  /** It has loaded again already, and this is still the version it gets. */
  sure?: boolean;
  /** What that phone wants to hear about. */
  wants?: unknown;
  /** The player a page of the panel is about. */
  who?: string;
  /** The world it is about. Without one, the first. */
  world?: string;
}
interface Snapshot {
  ai: { aiTime: number; raid: number; round: number };
  civ: number;
  data: number[];
  enemy: number;
  map: number;
}
function validPassword(value: unknown): value is string {
  return (
    typeof value === "string" && value.trim().length >= 8 && value.length <= 128
  );
}
function inRange(n: number, max: number) {
  return Number.isInteger(n) && n >= 0 && n <= max;
}
function validSave(save: Snapshot | undefined): save is Snapshot {
  if (
    !(
      save &&
      inRange(save.civ, 4) &&
      inRange(save.enemy, 4) &&
      inRange(save.map, 3)
    )
  ) {
    return false;
  }
  const { data, ai } = save;
  if (
    !(
      Array.isArray(data) &&
      data.length === 8192 &&
      data.every(Number.isFinite) &&
      ai &&
      Number.isFinite(ai.raid) &&
      Number.isFinite(ai.aiTime) &&
      inRange(ai.round, 10_000_000)
    )
  ) {
    return false;
  }
  if (
    !inRange(data[0], 6000) ||
    data[0] < 944 ||
    (data[0] - 32) % 24 !== 0 ||
    data[2] !== 0 ||
    data[8] !== save.civ ||
    !inRange(data[13], 3) ||
    data[20] !== save.enemy
  ) {
    return false;
  }
  const validTarget = (id: number) =>
    id === 0 || (id >= 32 && id < data[0] && (id - 32) % 24 === 0);
  for (let i = 32; i < data[0]; i += 24) {
    if (
      !(
        inRange(data[i], 13) &&
        inRange(data[i + 1], 2) &&
        validTarget(data[i + 7]) &&
        (validTarget(data[i + 23]) || isPace(data, i)) &&
        inRange(data[i + 12], 14)
      )
    ) {
      return false;
    }
  }
  // From 7936 on it is what each side sees.
  for (let i = 6000; i < 7936; i += 8) {
    if (
      data[i] > 0 &&
      !(validTarget(data[i + 1]) && validTarget(data[i + 6]))
    ) {
      return false;
    }
  }
  return true;
}

/** While a soldier marches, slot 23 holds his pace and where he will face, below
 * zero. See reglas/filas.blood. */
function isPace(data: number[], i: number): boolean {
  const kind = data[i];
  return kind > 1 && kind <= 4 && data[i + 23] < 0 && data[i + 23] > -128;
}

async function bodyOf(
  request: Request,
  nameless: boolean
): Promise<Command | null> {
  const length = Number(request.headers.get("content-length"));
  if (!request.body || length > MAX_BODY) {
    return null;
  }
  try {
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let size = 0;
    let text = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      size += value.length;
      if (size > MAX_BODY) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    const body: Command = JSON.parse(text + decoder.decode());
    if (body && nameless) {
      return { ...body, name: "" };
    }
    if (!body || typeof body.name !== "string" || !USER.test(body.name)) {
      return null;
    }
    return body;
  } catch {
    return null;
  }
}

function makeAuth(env: Bindings, reset: (token: string, id: string) => void) {
  return betterAuth({
    ...googleOptions(env),
    appName: "Dominios",
    baseURL: ORIGIN,
    basePath: "/api/dominios",
    secret: env.DOMINIOS_AUTH_SECRET,
    database: env.DOMINIOS_DB,
    plugins: [username({ maxUsernameLength: 20 })],
    user: { deleteUser: { enabled: true } },
    session: { expiresIn: 14 * 86_400, disableSessionRefresh: true },
    advanced: {
      // The session and its owner, in one question to the database.
      database: { joins: true },
      cookiePrefix: "dominios",
      useSecureCookies: true,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "strict",
        path: "/api/dominios",
        secure: true,
      },
      // Google sends people back from its own site, and a strict cookie would
      // stay behind.
      cookies: { state: { attributes: { sameSite: "lax" } } },
      ipAddress: { disableIpTracking: true },
    },
    onAPIError: { errorURL: FAILED },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ token, user }) => {
        reset(token, user.id);
        return Promise.resolve();
      },
    },
  });
}
type Auth = ReturnType<typeof makeAuth>;

/** Better Auth reads the whole schema of the database before its first answer.
 * It does so once, and everyone who comes later finds it ready. */
let ready: Auth | undefined;
async function sharedAuth(env: Bindings): Promise<Auth> {
  if (!ready) {
    const auth = makeAuth(env, () => undefined);
    // Kept only when finished: a request must not wait for the work of another.
    await auth.$context;
    ready = auth;
  }
  return ready;
}
interface Player {
  /** What Better Auth keeps next to the name. Empty when the team changed the
   * name of somebody, who has to be told. */
  displayUsername?: string | null;
  id: string;
  name: string;
}

async function profile(env: Bindings, user: Player, load = false) {
  const [row, mail, worlds, keepsakes, worn, fair] = await Promise.all([
    env.DOMINIOS_DB.prepare(
      'SELECT revision, snapshot, caudillo, caudillo_revision, skill_at, EXISTS(SELECT 1 FROM panel_roles WHERE panel_roles.user_id=player.user_id) AS staff, (SELECT group_concat("providerId") FROM account WHERE "userId"=player.user_id) AS doors, (SELECT COUNT(*) FROM guest WHERE host_id=player.user_id AND played IS NOT NULL) AS brought FROM player WHERE user_id = ?'
    )
      .bind(user.id)
      .first<{
        revision: number;
        snapshot: string | null;
        caudillo: string | null;
        caudillo_revision: number;
        skill_at: number;
        staff: number;
        doors: string | null;
        brought: number;
      }>(),
    mailOf(env.DOMINIOS_DB, user.id),
    signs(env),
    // Nobody stays out of the game because of these.
    keepsakesOf(env.DOMINIOS_DB, user.id).catch(() => []),
    medals(env.DOMINIOS_DB).catch(() => []),
    fairness(env.DOMINIOS_DB, user.id),
  ]);
  const save: Snapshot | null = row?.snapshot ? JSON.parse(row.snapshot) : null;
  return {
    user: user.name,
    // Only they read it. Without an address, until when they may play.
    mail,
    revision: row?.revision ?? 0,
    caudillo: row?.caudillo ? JSON.parse(row.caudillo) : null,
    caudilloRevision: row?.caudillo_revision ?? 0,
    // Until when whoever has a town keeps their skill.
    skillUntil: row?.skill_at ? row.skill_at + SKILL_REST : 0,
    saved: save
      ? { civ: save.civ, map: save.map, seconds: save.data[1] }
      : null,
    save: load ? save : undefined,
    // Whoever runs the game also sees its numbers.
    staff: row?.staff || user.id === env.DOMINIOS_OWNER_ID ? true : undefined,
    // Tells the game that this server has where to talk.
    chat: true,
    // Where one can play, now or soon.
    worlds,
    // What they took from the seasons that ended.
    keepsakes,
    // How many friends they brought who really play.
    brought: row?.brought ?? 0,
    // Everybody who helped to make the game, to show it next to their name.
    medals: worn,
    // Their warnings and their suspension, if there are any.
    fair,
    // How this account may enter.
    google: hasGoogle(env) ? row?.doors?.includes("google") : undefined,
    password: row?.doors?.includes("credential"),
  };
}

/** Nobody has an account before proving that the address is theirs. Gives what
 * to answer while the code is on its way. */
async function applies(
  env: Bindings,
  username: string,
  input: Command,
  headers: Headers
) {
  if (RESERVED.test(username)) {
    return reserved();
  }
  const taken = await env.DOMINIOS_DB.prepare(
    'SELECT 1 AS yes FROM "user" WHERE username=?'
  )
    .bind(username)
    .first();
  if (taken) {
    return error("Ese nombre ya está en uso. Probá con otro.", 409);
  }
  const mailing = await prove(env, NEW, input, headers);
  return mailing && reply({ mailing, user: null });
}

/** The address they proved goes to the account that was just made. */
async function begins(
  env: Bindings,
  id: string,
  input: Command,
  ctx: ExecutionContext
) {
  try {
    await claim(env, id, input.mail);
  } catch (cause) {
    // Somebody took it meanwhile, and there is no account without one.
    await env.DOMINIOS_DB.prepare('DELETE FROM "user" WHERE id=?')
      .bind(id)
      .run();
    throw cause;
  }
  await credited(env, id, input, ctx);
  return undefined;
}

// Recovery is a one-time offline code. Only Better Auth changes credentials
// and revokes sessions. No reset token or session token is returned as JSON.
async function enter(
  env: Bindings,
  action: string,
  input: Command,
  headers: Headers,
  ctx: ExecutionContext
) {
  if (action === "google") {
    return goToGoogle(env, input, headers, null);
  }
  const { name, password } = input;
  if (!validPassword(password)) {
    return error("Usá una contraseña de 8 a 128 caracteres.");
  }
  const normalized = name.toLowerCase();
  const attempt = await env.DOMINIOS_LIMIT.limit({
    key: `account:${normalized}`,
  });
  if (!attempt.success) {
    return limited();
  }
  if (action === "register") {
    const waiting = await applies(env, normalized, input, headers);
    if (waiting) {
      return waiting;
    }
  }
  // Better Auth requires an email identifier. The one they give is kept apart,
  // in correo.ts, and may change.
  const email = `${normalized}@players.invalid`;
  let resetToken = "";
  let resetUser = "";
  const { api } = makeAuth(env, (token, id) => {
    resetUser = id;
    resetToken = token;
  });
  const db = env.DOMINIOS_DB;
  if (action === "recover") {
    if (typeof input.code !== "string") {
      return error("Falta el código de recuperación.");
    }
    const previous = digest(input.code);
    const claim = randomBytes(32).toString("hex");
    const claimed = await db
      .prepare(
        'UPDATE player SET recovery_hash=? WHERE recovery_hash=? AND user_id=(SELECT id FROM "user" WHERE username=?) RETURNING user_id'
      )
      .bind(claim, previous, normalized)
      .first<{ user_id: string }>();
    if (!claimed) {
      return error("Nombre o código incorrecto.", 403);
    }
    try {
      await api.requestPasswordReset({ body: { email }, headers });
      if (!resetToken || resetUser !== claimed.user_id) {
        throw new Error("Reset unavailable");
      }
      await api.resetPassword({
        body: { token: resetToken, newPassword: password },
        headers,
      });
    } catch (cause) {
      await db
        .prepare(
          "UPDATE player SET recovery_hash=? WHERE user_id=? AND recovery_hash=?"
        )
        .bind(previous, claimed.user_id, claim)
        .run();
      throw cause;
    }
    await leaveWorlds(env, resetUser);
  }
  const result =
    action === "register"
      ? await api.signUpEmail({
          body: { name, email, username: normalized, password },
          headers,
          returnHeaders: true,
        })
      : await api.signInUsername({
          body: { username: normalized, password },
          headers,
          returnHeaders: true,
        });
  const user = result.response.user;
  let recoveryCode: string | undefined;
  if (action !== "login") {
    recoveryCode = randomBytes(20).toString("hex");
    await db
      .prepare(
        "INSERT INTO player (user_id,recovery_hash) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET recovery_hash=excluded.recovery_hash"
      )
      .bind(user.id, digest(recoveryCode))
      .run();
  }
  const refusal =
    action === "register"
      ? await begins(env, user.id, input, ctx)
      : await solicit(env, user.id);
  return reply(
    { ...(await profile(env, user)), recoveryCode, refusal },
    200,
    result.headers
  );
}

async function saveGame(env: Bindings, input: Command, user: Player) {
  if (
    !(
      validSave(input.save) &&
      typeof input.revision === "number" &&
      Number.isSafeInteger(input.revision)
    )
  ) {
    return error("Partida incompatible.");
  }
  const { map, civ, enemy, ai, data } = input.save;
  const snapshot = JSON.stringify({
    map,
    civ,
    enemy,
    data,
    ai: { aiTime: ai.aiTime, raid: ai.raid, round: ai.round },
  });
  const row = await env.DOMINIOS_DB.prepare(
    "UPDATE player SET revision=revision+1,snapshot=? WHERE user_id=? AND revision=? RETURNING revision"
  )
    .bind(snapshot, user.id, input.revision)
    .first<{ revision: number }>();
  if (!row) {
    return error(
      "Hay una partida más reciente. Actualiza el perfil antes de guardar.",
      409
    );
  }
  return reply(await profile(env, user));
}

interface Caudillo {
  emblem: number;
  faction: number;
  first: string;
  last: string;
  portrait: number;
  skill: number;
  story: string;
}

const PERSONAL_NAME = /^\p{L}[\p{L}\p{M} '’.-]{0,27}$/u;
function readLeader(value?: Caudillo): Caudillo | null {
  if (
    !value ||
    typeof value.first !== "string" ||
    typeof value.last !== "string" ||
    typeof value.story !== "string"
  ) {
    return null;
  }
  const first = value.first.trim().normalize("NFC");
  const last = value.last.trim().normalize("NFC");
  const story = value.story.trim().normalize("NFC");
  const { faction, portrait, emblem, skill } = value;
  if (
    !(
      PERSONAL_NAME.test(first) &&
      PERSONAL_NAME.test(last) &&
      story.length <= 280 &&
      inRange(faction, 4) &&
      inRange(portrait, 7) &&
      inRange(emblem, 3) &&
      inRange(skill, 3) &&
      skill > 0
    )
  ) {
    return null;
  }
  return { first, last, story, faction, portrait, emblem, skill };
}

/** With a town, the skill changes once in this time. */
const SKILL_REST = 7 * 86_400_000;
const dayName = (time: number) =>
  new Date(time).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    timeZone: "America/Argentina/Buenos_Aires",
  });
const governs = async (env: Bindings, id: string) => {
  const all = await Promise.all(
    (await opened(env)).map((realm) =>
      world<{ settled: boolean }>(env, "bando", { id }, realm)
    )
  );
  return all.some((there) => there.settled);
};
/** When the skill was last changed, if this changes it and it is not free. */
async function retrain(env: Bindings, id: string, skill: number) {
  const row = await env.DOMINIOS_DB.prepare(
    "SELECT json_extract(caudillo,'$.skill') AS skill, skill_at FROM player WHERE user_id=?"
  )
    .bind(id)
    .first<{ skill: number | null; skill_at: number }>();
  const changes = row && row.skill !== null && row.skill !== skill;
  return changes && (await governs(env, id)) ? row.skill_at : null;
}

async function saveLeader(env: Bindings, input: Command, user: Player) {
  const leader = readLeader(input.caudillo);
  const revision = input.caudilloRevision;
  if (
    !leader ||
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < 0
  ) {
    return error(
      "Revisá los datos del caudillo. Usá letras para el nombre y el apellido."
    );
  }
  const now = Date.now();
  const last = await retrain(env, user.id, leader.skill);
  if (last && now < last + SKILL_REST) {
    return error(
      `Con un pueblo fundado, la habilidad se cambia una vez cada 7 días. Podés volver a cambiarla el ${dayName(last + SKILL_REST)}.`,
      409
    );
  }
  const row = await env.DOMINIOS_DB.prepare(
    "UPDATE player SET caudillo=?1, caudillo_revision=caudillo_revision+1, skill_at=COALESCE(?4,skill_at) WHERE user_id=?2 AND caudillo_revision=?3 RETURNING caudillo_revision"
  )
    .bind(JSON.stringify(leader), user.id, revision, last === null ? null : now)
    .first();
  if (!row) {
    return error(
      "El caudillo cambió en otra sesión. Recargá la página para ver los cambios.",
      409
    );
  }
  await leaveWorlds(env, user.id);
  if (revision > 0) {
    await changeRooms(env, user.id);
  }
  return reply(await profile(env, user));
}

async function seatOf(env: Bindings, user: Player) {
  const { caudillo } = await profile(env, user);
  if (!caudillo) {
    return null;
  }
  const { story: _, ...leader } = caudillo;
  return { caudillo: leader, id: user.id, user: user.name };
}

const COOKIE = /(?:^|;\s*)(?:__Secure-)?dominios\.session_token=([^;]+)/;
const passKey = (headers: Headers) => {
  const token = COOKIE.exec(headers.get("cookie") ?? "")?.[1];
  return token && digest(token);
};

const passOf = (headers: Headers, end: Date): Pass | undefined => {
  const key = passKey(headers);
  return key ? { key, until: new Date(end).getTime() } : undefined;
};

/** The worlds stop trusting the sessions of somebody. If one does not answer,
 * nobody is playing there, and its trust lasts ten minutes at most. */
const leaveWorlds = async (env: Bindings, id: string) =>
  Promise.all(
    (await opened(env)).map((realm) =>
      world(env, "salir", { id }, realm).catch(() => undefined)
    )
  );

/** The world somebody asked for. */
const place = async (env: Bindings, id: unknown): Promise<Realm> => {
  const realm = await realmOf(env, id);
  if (!realm) {
    throw new Refusal("Ese mundo todavía no abrió.");
  }
  return realm;
};

/** How each open world goes, to choose one. A silent one is left out. */
async function doors(env: Bindings, user: Player) {
  const open = await Promise.all(
    (await opened(env)).map(async (realm) => {
      const [sign, mine] = await Promise.all([
        world<object>(env, "cartel", {}, realm),
        world<{ faction: number | null }>(
          env,
          "faccion",
          { id: user.id },
          realm
        ),
      ]).catch(() => []);
      return (
        sign && {
          ...sign,
          id: realm.id,
          mine: mine.faction,
          season: realm.season,
        }
      );
    })
  );
  return reply({ open: open.filter(Boolean), user: user.name });
}

/** Whom the world already knows plays with a single trip. Nothing if the
 * accounts have to say who it is. */
async function playKnown(
  env: Bindings,
  input: Command,
  headers: Headers,
  ctx: ExecutionContext
) {
  const id = passKey(headers);
  // Only the accounts know who invited whom.
  const alone = input.order && input.order.junto !== true;
  if (!(id && input.order && typeof input.order === "object" && alone)) {
    return null;
  }
  const { name, order } = input;
  const start = Date.now();
  try {
    const known = await world<{ id?: string; state?: object }>(
      env,
      "conocido",
      { id, name, order },
      await place(env, input.world)
    );
    if (!known.id) {
      return null;
    }
    visited(env, known.id, input, headers, ctx);
    observe(env, ctx, known.id, input, headers, start);
    await follow(env, known.id, input);
    return reply({ ...known.state, page: PAGE, user: name });
  } catch (cause) {
    if (cause instanceof Refusal) {
      return denied(cause);
    }
    throw cause;
  }
}

/** Which link brought a new account never breaks it either. Only the one of a
 * friend is waited for: the next page asks for it. */
async function credited(
  env: Bindings,
  id: string,
  { from, invite }: Command,
  ctx: ExecutionContext
) {
  ctx.waitUntil(credit(env.DOMINIOS_DB, id, from).catch(() => undefined));
  await bring(env.DOMINIOS_DB, id, invite).catch(() => undefined);
}

/** Counting visits never delays nor breaks the game. */
function visited(
  env: Bindings,
  id: string,
  input: Command,
  headers: Headers,
  ctx: ExecutionContext
) {
  ctx.waitUntil(
    touch(
      env.DOMINIOS_DB,
      id,
      headers.get("user-agent"),
      input.order?.op
    ).catch(() => undefined)
  );
}

/** Whoever changes sides leaves the rooms of the old one, and whoever changes
 * their caudillo comes back with the new name. If the chat does not answer, it
 * happens when they come back to it. */
const changeRooms = (env: Bindings, id: string) =>
  chat(env, "mudar", { id }).catch(() => undefined);

/** The worlds know who is suspended, because they do not count for whom a city
 * favours. Everybody each time: whoever did not hear it will, the next day. */
export async function tellSuspended(env: Bindings, now = Date.now()) {
  const apartados = await outcasts(env.DOMINIOS_DB, now);
  await Promise.all(
    (await opened(env)).map((realm) =>
      world(env, "apartados", { apartados }, realm).catch(() => undefined)
    )
  );
}

/** Somebody was just suspended: whoever still trusts them stops doing it. */
export const expel = (env: Bindings, id: string) =>
  Promise.all([leaveWorlds(env, id), changeRooms(env, id)]);

/** The faction of the account, which duels and practices use, is the one of the
 * first world. The world has just said that this one is good. */
async function follow(
  env: Bindings,
  id: string,
  { order, world: at }: Command
) {
  if (order?.op === "bando" && (at ?? MAIN) === MAIN) {
    await env.DOMINIOS_DB.prepare(
      "UPDATE player SET caudillo=json_set(caudillo,'$.faction',CAST(? AS INTEGER)) WHERE user_id=?"
    )
      .bind(order.faction, id)
      .run();
  }
  // The room of a faction opens with the first town.
  if (order?.op === "bando" || order?.op === "fundacion") {
    await changeRooms(env, id);
  }
}

async function playWorld(
  env: Bindings,
  input: Command,
  user: Player,
  headers: Headers,
  ctx: ExecutionContext,
  end: Date
) {
  const pass = passOf(headers, end);
  const start = Date.now();
  const seat = await seatOf(env, user);
  if (!(seat && input.order && typeof input.order === "object")) {
    return error("Creá tu caudillo para entrar al mundo.");
  }
  try {
    const host =
      input.order.junto === true
        ? (await hostOf(env.DOMINIOS_DB, user.id))?.id
        : undefined;
    const state = await world<object>(
      env,
      "orden",
      { host, order: input.order, pass, seat },
      await place(env, input.world)
    );
    observe(env, ctx, user.id, input, headers, start);
    await follow(env, user.id, input);
    return reply({ ...state, page: PAGE, user: user.name });
  } catch (cause) {
    if (cause instanceof Refusal) {
      return denied(cause);
    }
    throw cause;
  }
}

async function leaveAccount(
  env: Bindings,
  auth: Auth,
  action: string,
  input: Command,
  headers: Headers,
  id: string
) {
  if (action === "logout") {
    const out = await auth.api.signOut({ headers, returnHeaders: true });
    await leaveWorlds(env, id);
    return reply({ user: null }, 200, out.headers);
  }
  const { password } = await profile(env, { id, name: input.name });
  if (password && !validPassword(input.password)) {
    return error("Introduce tu contraseña.", 403);
  }
  // The towns leave with the account, also those of other seasons. If a world
  // is not there, neither goes.
  const all = await everywhere(env);
  await Promise.all(all.map((realm) => world(env, "faccion", { id }, realm)));
  // Without a password, only a session of today may do it.
  const gone = await auth.api
    .deleteUser({
      body: password ? { password: input.password } : {},
      headers,
      returnHeaders: true,
    })
    .catch((cause) => {
      if (!password && isAPIError(cause)) {
        return null;
      }
      throw cause;
    });
  if (!gone) {
    return error(
      "Por seguridad, cerrá sesión, volvé a entrar con Google y probá de nuevo.",
      403
    );
  }
  await Promise.all([
    ...all.map((realm) => world(env, "olvidar", { id }, realm)),
    chat(env, "olvidar", { id }),
    forgetWatched(env, id),
  ]);
  return reply({ user: null }, 200, gone.headers);
}

/** Sends somebody to Google. They come back through returnFromGoogle. */
async function goToGoogle(
  env: Bindings,
  input: Command,
  headers: Headers,
  user: string | null
) {
  if (!hasGoogle(env)) {
    return error("Ruta desconocida.", 404);
  }
  const { api } = await sharedAuth(env);
  // Whoever was invited to a duel still finds it when they return.
  const room = CODE.test(input.code ?? "") ? `sala=${input.code}` : "";
  const trip = {
    body: {
      callbackURL: user
        ? `${ORIGIN}/?google=vinculada`
        : `${ORIGIN}/login${room && `?${room}`}`,
      disableRedirect: true,
      errorCallbackURL: room ? `${FAILED}&${room}` : FAILED,
      provider: "google" as const,
    },
    headers,
    returnHeaders: true as const,
  };
  const { headers: cookies, response } = user
    ? await api.linkSocialAccount(trip)
    : await api.signInSocial(trip);
  return reply({ url: response.url, user }, 200, cookies);
}

async function returnFromGoogle(request: Request, env: Bindings, url: URL) {
  if (request.method !== "GET" || url.origin !== ORIGIN || !hasGoogle(env)) {
    return error("Ruta desconocida.", 404);
  }
  const key = `ip:${request.headers.get("cf-connecting-ip") ?? "local"}`;
  if (!(await env.DOMINIOS_LIMIT.limit({ key })).success) {
    return Response.redirect(FAILED, 302);
  }
  const back = new Response(
    null,
    await (await sharedAuth(env)).handler(request)
  );
  back.headers.set("Cache-Control", "private, no-store");
  back.headers.set("Referrer-Policy", "no-referrer");
  return back;
}

/** Somebody who came from Google and has no name in the game yet. */
async function newcomer(
  env: Bindings,
  auth: Auth,
  action: string,
  input: Command,
  headers: Headers,
  id: string,
  ctx: ExecutionContext
) {
  const db = env.DOMINIOS_DB;
  if (action === "session") {
    return reply({ google: true, naming: true, user: null });
  }
  if (action === "logout") {
    // Nothing of theirs is worth keeping, and it would hold their Google until
    // the next sweep: they could not link it to the account they have.
    const gone = await auth.api
      .deleteUser({ body: {}, headers, returnHeaders: true })
      .catch(() => null);
    return gone
      ? reply({ user: null }, 200, gone.headers)
      : leaveAccount(env, auth, action, input, headers, id);
  }
  if (action === "nombre") {
    if (RESERVED.test(input.name)) {
      return reserved();
    }
    const mail = await mailOf(db, id);
    if (!(mail?.address || (await claimGoogle(env, id)))) {
      return error(
        "Google no nos dijo tu correo, y hace falta uno para jugar. Tocá Volver, después Cancelar, y entrá de nuevo con Google.",
        409
      );
    }
    if (!(await christen(db, id, input.name))) {
      return error("Ese nombre ya está en uso. Probá con otro.", 409);
    }
    await credited(env, id, input, ctx);
    return reply(await profile(env, { id, name: input.name }));
  }
  if (action !== "unir") {
    return error("Elegí tu nombre de jugador para seguir.", 409);
  }
  const username = input.name.toLowerCase();
  const { password } = input;
  if (!validPassword(password)) {
    return error("Usá una contraseña de 8 a 128 caracteres.");
  }
  const attempt = await env.DOMINIOS_LIMIT.limit({
    key: `account:${username}`,
  });
  if (!attempt.success) {
    return limited();
  }
  const entered = await auth.api.signInUsername({
    body: { password, username },
    headers,
    returnHeaders: true,
  });
  const { user } = entered.response;
  if (!(await join(db, id, user.id))) {
    return error("Esa cuenta ya tiene otro Google vinculado.", 409);
  }
  const refusal = await solicit(env, user.id);
  return reply(
    { ...(await profile(env, user)), refusal },
    200,
    entered.headers
  );
}

/** What to tell the phone they are using. */
async function devices(env: Bindings, input: Command, user: Player) {
  const state = await settings(env, user.id, input);
  return state
    ? reply({ ...state, user: user.name })
    : error("Este navegador no puede recibir avisos del juego.");
}

/** Tells something to the team, from the page of the chat. */
async function sendNote(
  db: D1Database,
  { note }: Command,
  user: Player,
  agent: string | null
) {
  try {
    await leaveNote(db, user.id, note ?? {}, agent);
    return reply({ user: user.name });
  } catch (cause) {
    if (cause instanceof Refusal) {
      return error(cause.message, 409);
    }
    throw cause;
  }
}

/** They read a warning, answer it or ask the team to look again. */
async function answerAlert(env: Bindings, input: Command, user: Player) {
  const db = env.DOMINIOS_DB;
  try {
    await respond(db, user.id, input);
  } catch (cause) {
    if (cause instanceof Refusal) {
      return error(cause.message, 409);
    }
    throw cause;
  }
  return reply({ fair: await fairness(db, user.id), user: user.name });
}

/** Gives an address to an account that had none, or changes it. */
async function keepMail(
  env: Bindings,
  input: Command,
  user: Player,
  headers: Headers
) {
  const mailing = await prove(env, user.id, input, headers);
  if (!mailing) {
    await claim(env, user.id, input.mail);
  }
  return reply({ ...(await profile(env, user)), mailing });
}

const isWaiting = async (env: Bindings, id: string) =>
  Boolean((await mailOf(env.DOMINIOS_DB, id))?.suspended);

/** What an account without an address may still do to have one, and nothing else
 * once its time is over. */
async function beforePlaying(
  env: Bindings,
  action: string,
  input: Command,
  user: Player,
  headers: Headers
) {
  if (action === "correo") {
    return keepMail(env, input, user, headers);
  }
  if (action === "vincular") {
    return goToGoogle(env, input, headers, user.name);
  }
  return !WAITING.has(action) && (await isWaiting(env, user.id))
    ? reply({ error: SUSPENDED, page: PAGE, suspended: true }, 403)
    : null;
}

/** What only needs to know who asks. */
const TASKS: Record<
  string,
  (env: Bindings, input: Command, user: Player) => Promise<Response>
> = {
  alerta: answerAlert,
  anfitrion: async (env, input, user) =>
    reply({
      ...(await hostFor(env, user.id, input.world)),
      user: user.name,
    }),
  avisos: devices,
  caudillo: (...all) => changeLeader(...all),
  invitar: async (env, input, user) =>
    reply({
      ...(await invitations(env, user.id, input.act)),
      user: user.name,
    }),
  mundos: (env, _, user) => doors(env, user),
  save: saveGame,
};

const isPanelRequest = (action: string) =>
  action.startsWith("panel/") || action === "recados";

async function panelRequest(
  env: Bindings,
  action: string,
  input: Command,
  user: { id: string; name: string; username?: unknown }
) {
  if (!user.username) {
    return error("Ruta desconocida.", 404);
  }
  if (action !== "panel/session" && user.name !== input.name) {
    return error("La cuenta ha cambiado. Recargá la página.", 409);
  }
  const legacy = action === "recados";
  return reply(
    await panel(
      env,
      legacy ? action : action.slice(6),
      input,
      { id: user.id, name: user.name },
      legacy
    )
  );
}

function giveEngine(input: Command) {
  // The rules of today break a page from before them. All the versions there
  // have been load again when they are told this, and a new one says which it
  // is. Only once: while a version is being published both may be around.
  if (PAGE && input.page !== PAGE && !input.sure) {
    return reply(
      {
        error: "Hay una versión nueva del juego.",
        page: PAGE,
        turned: true,
      },
      409
    );
  }
  const bytes = Uint8Array.from(atob(engine.split(",")[1]), (c) =>
    c.charCodeAt(0)
  );
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/wasm",
      "Cache-Control": "private, no-store",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}

async function authenticated(
  env: Bindings,
  action: string,
  input: Command,
  headers: Headers,
  ctx: ExecutionContext
) {
  const auth = await sharedAuth(env);
  const session = await auth.api.getSession({ headers });
  if (!session) {
    return action === "session"
      ? reply({ google: hasGoogle(env), user: null })
      : error("La sesión ha caducado. Vuelve a entrar.", 401);
  }
  const { user } = session;
  if (isPanelRequest(action)) {
    const blocked = await beforePlaying(env, action, input, user, headers);
    return blocked ?? panelRequest(env, action, input, user);
  }
  if (!user.username) {
    return newcomer(env, auth, action, input, headers, user.id, ctx);
  }
  if (action !== "session" && user.name !== input.name) {
    return error("La cuenta ha cambiado. Recarga la página.", 409);
  }
  const { news, until } = await standing(env.DOMINIOS_DB, user.id);
  if (until && !SPARED.has(action)) {
    return suspended(until);
  }
  const answer = await serve(env, auth, action, input, headers, ctx, session);
  if (news && action === "mundo") {
    // Whoever never leaves the page hears of it too.
    answer.headers.set("x-alerta", "1");
  }
  return answer;
}

/** The answer to somebody who may be here. */
async function serve(
  env: Bindings,
  auth: Auth,
  action: string,
  input: Command,
  headers: Headers,
  ctx: ExecutionContext,
  { session, user }: { session: { expiresAt: Date }; user: Player }
) {
  const first = await beforePlaying(env, action, input, user, headers);
  if (first) {
    return first;
  }
  const { DOMINIOS_DB: db } = env;
  const agent = headers.get("user-agent");
  if (action === "pulso") {
    await pulse(db, input.pulse, agent);
    return reply({ user: user.name });
  }
  if (action === "recado") {
    return sendNote(db, input, user, agent);
  }
  if (action === "session" || action === "mundo") {
    visited(env, user.id, input, headers, ctx);
  }
  if (action === "engine") {
    return giveEngine(input);
  }
  if (action === "delete" || action === "logout") {
    return leaveAccount(env, auth, action, input, headers, user.id);
  }
  if (action === "mundo") {
    return playWorld(env, input, user, headers, ctx, session.expiresAt);
  }
  const task = TASKS[action];
  if (task) {
    return task(env, input, user);
  }
  return action === "session"
    ? arrives(env, user, headers, ctx)
    : reply(await profile(env, user, action === "load"));
}

/** Somebody opened the game with a session. */
async function arrives(
  env: Bindings,
  user: Player,
  headers: Headers,
  ctx: ExecutionContext
) {
  const renamed = user.displayUsername === "" || undefined;
  const refusal = await solicit(env, user.id);
  const answer = reply({ ...(await profile(env, user)), refusal, renamed });
  const device = tie(env, ctx, user.id, headers);
  if (device) {
    answer.headers.append("set-cookie", device);
  }
  return answer;
}

/** The faction of the account is the one of the first world. Where it is chosen
 * when arriving, the account goes along with what was chosen. */
async function changeLeader(env: Bindings, input: Command, user: Player) {
  const main = await place(env, MAIN);
  const chosen = elective(main);
  const { faction } = await world<{ faction: number | null }>(
    env,
    chosen ? "bando" : "faccion",
    { id: user.id },
    main
  );
  if (chosen && faction !== null && input.caudillo) {
    const caudillo = { ...input.caudillo, faction };
    return saveLeader(env, { ...input, caudillo }, user);
  }
  if (faction !== null && input.caudillo?.faction !== faction) {
    return error(
      "Tu caudillo ya gobierna un asentamiento y no puede cambiar de facción.",
      409
    );
  }
  const saved = await saveLeader(env, input, user);
  if (faction === null && saved.ok) {
    await changeRooms(env, user.id);
  }
  return saved;
}

async function insider(
  env: Bindings,
  action: string,
  input: Command,
  headers: Headers,
  ctx: ExecutionContext
) {
  if (action === "mundo") {
    // A page left open since another season would give its orders to a world it
    // has never seen. Those from before there were seasons do not say which.
    const realm = await realmOf(env, input.world);
    if (realm && realm.season !== (input.season ?? 1)) {
      return reply(
        {
          error: "Empezó otra temporada. Recargá la página para entrar.",
          turned: true,
        },
        409
      );
    }
  }
  const played =
    action === "mundo" && (await playKnown(env, input, headers, ctx));
  return played || authenticated(env, action, input, headers, ctx);
}

const CODE = /^[A-HJ-NP-Z2-9]{5}$/;
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const VERSION = /^[0-9a-f]{16}$/;

// Both kinds of match start the same way: a page of this site, a session and a
// leader taken from the account, never from the browser.
async function greet(request: Request, env: Bindings, url: URL) {
  const { headers } = request;
  if (
    headers.get("upgrade") !== "websocket" ||
    url.origin !== ORIGIN ||
    headers.get("origin") !== ORIGIN
  ) {
    return error("Solicitud no permitida.", 403);
  }
  const key = `ip:${headers.get("cf-connecting-ip") ?? "local"}`;
  if (!(await env.DOMINIOS_LIMIT.limit({ key })).success) {
    return limited();
  }
  const auth = await sharedAuth(env);
  const session = await auth.api.getSession({ headers });
  if (!session) {
    return error("La sesión ha caducado. Vuelve a entrar.", 401);
  }
  const { until } = await standing(env.DOMINIOS_DB, session.user.id);
  if (until) {
    return suspended(until);
  }
  if (await isWaiting(env, session.user.id)) {
    return error(SUSPENDED, 403);
  }
  const seat = await seatOf(env, session.user);
  const version = url.searchParams.get("version") ?? "";
  const born = new Date(session.user.createdAt).getTime();
  return seat
    ? { born, seat, version }
    : error("Creá tu caudillo para entrar.");
}
function connect(
  rooms: DurableObjectNamespace,
  room: string,
  query: Record<string, string>,
  seat: unknown
) {
  return rooms
    .get(rooms.idFromName(room))
    .fetch(`${ORIGIN}/?${new URLSearchParams(query)}`, {
      headers: {
        upgrade: "websocket",
        "x-seat": encodeURIComponent(JSON.stringify(seat)),
      },
    }) as unknown as Promise<Response>;
}

/** Matches also need to know which engine the browser runs. */
async function greetPlayer(request: Request, env: Bindings, url: URL) {
  const guest = await greet(request, env, url);
  return guest instanceof Response || VERSION.test(guest.version)
    ? guest
    : error("Sala inválida.");
}
async function enterChat(request: Request, env: Bindings, url: URL) {
  const guest = await greet(request, env, url);
  return guest instanceof Response
    ? guest
    : talkIn(
        env,
        guest.seat,
        guest.born,
        await realmOf(env, url.searchParams.get("mundo"))
      );
}
/** The chat is one, with rooms for each world, new in every season, and letters
 * for everybody. */
async function talkIn(
  env: Bindings,
  seat: NonNullable<Awaited<ReturnType<typeof seatOf>>>,
  born: number,
  realm?: Realm
) {
  if (!realm) {
    return error("Ese mundo todavía no abrió.", 409);
  }
  const at = roomsOf(realm);
  const { faction, settled } = await world<{
    faction: number | null;
    settled: boolean;
  }>(env, "bando", { id: seat.id }, realm);
  const caudillo = {
    ...seat.caudillo,
    faction: (elective(realm) ? faction : null) ?? seat.caudillo.faction,
  };
  // Nobody stays out of the chat because of these.
  const admin = await isAdmin(
    env.DOMINIOS_DB,
    seat.id,
    env.DOMINIOS_OWNER_ID
  ).catch(() => false);
  const brought = await broughtBy(env.DOMINIOS_DB, seat.id).catch(() => 0);
  return connect(
    env.DOMINIOS_CHARLA,
    chatRoom,
    {},
    { ...seat, admin, at, born, brought, caudillo, settled }
  );
}

async function enterRoom(request: Request, env: Bindings, url: URL) {
  const guest = await greetPlayer(request, env, url);
  if (guest instanceof Response) {
    return guest;
  }
  const map = Number(url.searchParams.get("mapa") ?? 0);
  let code = url.searchParams.get("codigo");
  const fresh = code === null;
  code ??= Array.from(randomBytes(5), (n) => LETTERS[n % 32]).join("");
  if (!(CODE.test(code) && inRange(map, 3))) {
    return error("Sala inválida.");
  }
  return connect(
    env.DOMINIOS_SALA,
    code,
    {
      codigo: code,
      desde: String(Number(url.searchParams.get("desde")) || 0),
      mapa: String(map),
      version: guest.version,
      ...(fresh && { nueva: "1" }),
    },
    guest.seat
  );
}

// The world says who may fight and with what. The room then runs the battle.
async function enterBattle(request: Request, env: Bindings, url: URL) {
  const guest = await greetPlayer(request, env, url);
  if (guest instanceof Response) {
    return guest;
  }
  try {
    const id = url.searchParams.get("id") ?? "";
    const field = await world<{ fight: { id: string } }>(
      env,
      "entrar",
      { id, seat: guest.seat },
      await place(env, url.searchParams.get("mundo"))
    );
    return await connect(
      env.DOMINIOS_BATALLA,
      field.fight.id,
      {
        desde: String(Number(url.searchParams.get("desde")) || 0),
        version: guest.version,
      },
      field
    );
  } catch (cause) {
    if (cause instanceof Refusal) {
      return error(cause.message, 409);
    }
    throw cause;
  }
}

/** Whoever opens the link of a friend reads who it is, before any account. */
async function invited(request: Request, env: Bindings, url: URL) {
  if (!fromOurPage(request, url)) {
    return error("Solicitud no permitida.", 403);
  }
  const key = `convite:${request.headers.get("cf-connecting-ip") ?? "local"}`;
  if (!(await env.DOMINIOS_LIMIT.limit({ key })).success) {
    return limited();
  }
  const said = await bodyOf(request, true);
  const found = await welcomeBy(env, said?.code).catch(() => ({ host: null }));
  return reply({ ...found, user: null });
}

/** What stays open instead of answering once, and what a friend's link says. */
const DOORS = new Map([
  ["batalla", enterBattle],
  ["charla", enterChat],
  ["convite", invited],
  ["duelo", enterRoom],
]);

/** Counts a visit without a session, unless somebody insists too much. The
 * landing counts it, and then the game that opens from there says so. */
async function welcome(env: Bindings, headers: Headers, said: Command | null) {
  const key = `puerta:${headers.get("cf-connecting-ip") ?? "local"}`;
  if ((await env.DOMINIOS_LIMIT.limit({ key })).success) {
    await Promise.all([
      said?.seen === true ? undefined : knock(env.DOMINIOS_DB),
      arrive(env.DOMINIOS_DB, said?.from),
    ]);
  }
}

const fromOurPage = ({ headers, method }: Request, url: URL) =>
  method === "POST" &&
  url.origin === ORIGIN &&
  headers.get("origin") === ORIGIN &&
  headers.get("content-type")?.startsWith("application/json");

/** What to say when it was a no, and not a failure. */
function refusal(action: string, cause: unknown) {
  if (cause instanceof Refusal) {
    return denied(cause);
  }
  if (!isAPIError(cause)) {
    return null;
  }
  if (action === "register") {
    return error("No se pudo registrar ese nombre. Prueba con otro.", 409);
  }
  if (action === "google" || action === "vincular") {
    return error("No se pudo abrir Google. Probá de nuevo.", 502);
  }
  return error("Comprueba el nombre de jugador y la contraseña.", 403);
}

const PANEL_ACTION = /^panel\/[a-z]{1,24}$/;

export async function accounts(
  request: Request,
  env: Bindings,
  ctx: ExecutionContext
) {
  const url = new URL(request.url);
  const action = url.pathname.slice("/api/dominios/".length);
  if (!PANEL_ACTION.test(action)) {
    return handle(request, env, ctx, url, action);
  }
  const { headers, method } = request;
  if (url.origin !== ORIGIN || headers.get("origin") !== PANEL) {
    return error("Solicitud no permitida.", 403);
  }
  const cors = {
    "Access-Control-Allow-Origin": PANEL,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "POST",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
  if (method === "OPTIONS") {
    if (headers.get("access-control-request-method") !== "POST") {
      return error("Solicitud no permitida.", 403);
    }
    return new Response(null, { status: 204, headers: cors });
  }
  const response =
    method === "POST" &&
    headers.get("content-type")?.split(";")[0].trim() === "application/json"
      ? await dispatch(request, env, ctx, action)
      : error("Solicitud no permitida.", 403);
  for (const [k, v] of Object.entries(cors)) {
    response.headers.set(k, v);
  }
  return response;
}

function handle(
  request: Request,
  env: Bindings,
  ctx: ExecutionContext,
  url: URL,
  action: string
) {
  const door = DOORS.get(action);
  if (door) {
    return door(request, env, url);
  }
  if (action === "callback/google") {
    return returnFromGoogle(request, env, url);
  }
  if (!(ENTRY.has(action) || PRIVATE.has(action))) {
    return error("Ruta desconocida.", 404);
  }
  if (!fromOurPage(request, url)) {
    return error("Solicitud no permitida.", 403);
  }
  return dispatch(request, env, ctx, action);
}

async function dispatch(
  request: Request,
  env: Bindings,
  ctx: ExecutionContext,
  action: string
) {
  const { headers } = request;
  if (
    action === "session" &&
    !headers.get("cookie")?.includes("dominios.session_token=")
  ) {
    const said = await bodyOf(request, true);
    ctx.waitUntil(welcome(env, headers, said).catch(() => undefined));
    return reply({ google: hasGoogle(env), user: null });
  }
  const key = `ip:${headers.get("cf-connecting-ip") ?? "local"}`;
  // Ruling a province takes more calls than signing in.
  const limit = action === "mundo" ? env.DOMINIOS_JUEGO : env.DOMINIOS_LIMIT;
  if (!(await limit.limit({ key })).success) {
    return limited();
  }
  const body =
    action === "session" || action === "panel/session"
      ? { name: "" }
      : await bodyOf(request, action === "google");
  if (!body) {
    return error("Usa de 3 a 20 letras, números o guiones bajos.");
  }
  try {
    return ENTRY.has(action)
      ? await enter(env, action, body, headers, ctx)
      : await insider(env, action, body, headers, ctx);
  } catch (e) {
    if (e instanceof PanelError) {
      return error(e.message, e.status);
    }
    const no = refusal(action, e);
    if (no) {
      return no;
    }
    const what = e instanceof Error ? e.message : String(e);
    ctx.waitUntil(
      stumble(env.DOMINIOS_DB, `Servidor, ${action}: ${what}`).catch(
        () => undefined
      )
    );
    return error(
      SPENT.test(what)
        ? "El juego llegó al límite de uso de hoy. Tu cuenta y tus pueblos están a salvo. Volvé después de las 21, hora de Argentina."
        : "El juego no está respondiendo. Tu cuenta y tus pueblos están a salvo. Probá de nuevo en un rato.",
      503
    );
  }
}
