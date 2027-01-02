import { createHmac, randomInt } from "node:crypto";
import type { D1Database, SendEmail } from "@cloudflare/workers-types";
import { stumble } from "./metricas";
import { Refusal } from "./mundo";
import { disposable } from "./vedados";

// Every account has an address of its own, and every address a single account.
// Nobody is believed: a code arrives there, or Google says whose it is. Those
// who came before this have a week from the day they are told, and then their
// account waits, with everything in it, until they give one.
//
// Better Auth goes on with the names it made up: see cuentas.ts and google.ts.

interface Bindings {
  DOMINIOS_AUTH_SECRET: string;
  DOMINIOS_CORREO?: SendEmail;
  DOMINIOS_CORREO_VEDADOS?: string;
  DOMINIOS_DB: D1Database;
}
export interface Mail {
  address: string | null;
  /** Why the one Google gave could not be used. */
  refusal?: string;
  suspended: boolean;
  /** Until when they may play without one. */
  until: number | null;
}
interface Said {
  mail?: unknown;
  mailCode?: unknown;
}

const MINUTE = 60_000;
const DAY = 86_400_000;
const GRACE = 7 * DAY;
const FROM = { email: "cuentas@caudillos.xyz", name: "Caudillos" };
const CODE_LIFE = 15 * MINUTE;
const TRIES = 5;
/** Codes for the same address in a day, and for the same network in an hour:
 * phones share theirs with many others. */
const MOST = 5;
const MOST_NET = 30;
/** Who asks for a code without having an account yet. */
export const NEW = "nueva";

const ADDRESS =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[a-z0-9-]+\.)+[a-z]{2,}$/;
const CODE = /^\d{6}$/;
const WHY = /E_[A-Z_]+/;
const GMAIL = new Set(["gmail.com", "googlemail.com"]);

export const SUSPENDED =
  "Tu cuenta está suspendida hasta que agregues un correo. Recargá la página para hacerlo.";

/** What was written, and the mailbox it goes to: what follows a + and, in Gmail,
 * the dots do not make another one. */
export function readAddress(value: unknown) {
  const address = typeof value === "string" ? value.trim().toLowerCase() : "";
  const [local = "", domain = ""] = address.split("@");
  const box = local.split("+")[0];
  if (!(address.length <= 254 && ADDRESS.test(address) && box)) {
    throw new Refusal("Escribí un correo válido, como ana@ejemplo.com.");
  }
  return {
    address,
    canon: GMAIL.has(domain)
      ? `${box.replaceAll(".", "")}@gmail.com`
      : `${box}@${domain}`,
    domain,
  };
}

const sign = (env: Bindings, ...parts: string[]) =>
  createHmac("sha256", env.DOMINIOS_AUTH_SECRET)
    .update(["correo", ...parts].join("|"))
    .digest("hex");
export const hashCode = (
  env: Bindings,
  who: string,
  canon: string,
  code: string
) => sign(env, who, canon, code);

async function vet(env: Bindings, domain: string) {
  if (await disposable(domain, env)) {
    throw new Refusal(
      "Los correos temporales no sirven para jugar a Caudillos. Usá el tuyo de siempre."
    );
  }
}

/** Only whoever proved that the address is theirs gets to read this. */
async function checkFree(db: D1Database, canon: string, id = "") {
  const owner = await db
    .prepare(
      'SELECT u.name FROM correo c JOIN "user" u ON u.id=c.user_id WHERE c.canon=? AND c.user_id<>?'
    )
    .bind(canon, id)
    .first<{ name: string }>();
  if (owner) {
    throw new Refusal(
      `Ese correo ya es de ${owner.name ? `la cuenta ${owner.name}` : "otra cuenta"}, y cada uno sirve para una sola. Entrá con esa o usá otro correo.`
    );
  }
}

/** Gives an address, which they have proved to be theirs, to an account. */
export async function claim(env: Bindings, id: string, value: unknown) {
  const db = env.DOMINIOS_DB;
  const { address, canon } = readAddress(value);
  await checkFree(db, canon, id);
  try {
    await db.batch([
      db.prepare("DELETE FROM correo WHERE user_id=?").bind(id),
      db
        .prepare(
          "INSERT INTO correo (user_id,address,canon,at) VALUES (?,?,?,?)"
        )
        .bind(id, address, canon, Date.now()),
      db.prepare("DELETE FROM correo_plazo WHERE user_id=?").bind(id),
      db.prepare("DELETE FROM correo_codigo WHERE canon=?").bind(canon),
    ]);
  } catch (cause) {
    // Two accounts asked for it at the same time.
    if (String(cause).includes("UNIQUE")) {
      await checkFree(db, canon, id);
    }
    throw cause;
  }
}

/** The network they come from, as a mark that says nothing without the key. */
function netOf(env: Bindings, headers: Headers) {
  const ip = headers.get("cf-connecting-ip") ?? "local";
  // At home one has a whole block of the new ones.
  const block = ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
  return sign(env, "red", block);
}

async function sendCode(
  env: Bindings,
  who: string,
  { address, canon }: ReturnType<typeof readAddress>,
  headers: Headers
) {
  const db = env.DOMINIOS_DB;
  const now = Date.now();
  // Counted and written at once, so that two at the same time are still two.
  const { meta } = await db
    .prepare(
      `INSERT INTO correo_envio (canon,net,at) SELECT ?1,?2,?3
       WHERE (SELECT COUNT(*) FROM correo_envio WHERE canon=?1 AND at>?4)<${MOST}
         AND (SELECT COUNT(*) FROM correo_envio WHERE net=?2 AND at>?5)<${MOST_NET}
         AND NOT EXISTS(SELECT 1 FROM correo_envio WHERE canon=?1 AND at>?6)`
    )
    .bind(
      canon,
      netOf(env, headers),
      now,
      now - DAY,
      now - 60 * MINUTE,
      now - MINUTE
    )
    .run();
  if (!meta.changes) {
    throw new Refusal(
      "Ya se pidieron códigos hace poco. Revisá tu correo, también el spam, o probá de nuevo más tarde."
    );
  }
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  await db
    .prepare(
      "INSERT OR REPLACE INTO correo_codigo (canon,who,hash,until) VALUES (?,?,?,?)"
    )
    .bind(canon, who, hashCode(env, who, canon, code), now + CODE_LIFE)
    .run();
  try {
    if (!env.DOMINIOS_CORREO) {
      throw new Error("E_NO_BINDING");
    }
    await env.DOMINIOS_CORREO.send({
      from: FROM,
      html: `<p>Tu código para Caudillos es:</p><p style="font-size:28px;letter-spacing:4px"><b>${code}</b></p><p>Vence en 15 minutos. Si no lo pediste, no hagas nada.</p>`,
      subject: `${code} es tu código de Caudillos`,
      text: `Tu código para Caudillos es ${code}.\n\nVence en 15 minutos. Si no lo pediste, no hagas nada.\n\nhttps://caudillos.xyz`,
      to: address,
    });
  } catch (cause) {
    // It did not leave, so it does not count. The message of the error may
    // carry the address, and its code does not.
    await db
      .prepare("DELETE FROM correo_envio WHERE canon=? AND at=?")
      .bind(canon, now)
      .run();
    const { code: why, message } = cause as { code?: string; message: string };
    await stumble(
      db,
      `Correo: ${why ?? WHY.exec(message)?.[0] ?? "no salió"}`
    ).catch(() => undefined);
    throw new Refusal(
      "No pudimos mandar el código. Revisá que el correo esté bien escrito o probá de nuevo en un rato."
    );
  }
}

async function checkCode(
  env: Bindings,
  who: string,
  canon: string,
  value: unknown
) {
  const code = typeof value === "string" ? value.trim() : "";
  const row =
    CODE.test(code) &&
    (await env.DOMINIOS_DB.prepare(
      `UPDATE correo_codigo SET tries=tries+1 WHERE canon=? AND who=? AND until>? AND tries<${TRIES} RETURNING hash`
    )
      .bind(canon, who, Date.now())
      .first<{ hash: string }>());
  if (!row || row.hash !== hashCode(env, who, canon, code)) {
    throw new Refusal(
      "Ese código no es correcto o ya venció. Revisalo o pedí otro."
    );
  }
}

/** First they say the address and a code goes there, and this gives where. Then
 * they come back with the code, and it gives nothing: the address is theirs. */
export async function prove(
  env: Bindings,
  who: string,
  { mail, mailCode }: Said,
  headers: Headers
) {
  const read = readAddress(mail);
  if (mailCode === undefined) {
    await vet(env, read.domain);
    await sendCode(env, who, read, headers);
    return read.address;
  }
  await checkCode(env, who, read.canon, mailCode);
  await checkFree(env.DOMINIOS_DB, read.canon, who);
  return null;
}

/** Null for the accounts of the team that no person uses. */
export async function mailOf(db: D1Database, id: string): Promise<Mail | null> {
  const row = await db
    .prepare(
      `SELECT (SELECT address FROM correo WHERE user_id=?1) AS address,
         (SELECT until FROM correo_plazo WHERE user_id=?1) AS until,
         EXISTS(SELECT 1 FROM cartero WHERE user_id=?1) AS apart`
    )
    .bind(id)
    .first<{ address: string | null; apart: number; until: number | null }>();
  if (!row || row.apart) {
    return null;
  }
  const { address, until } = row;
  return {
    address,
    suspended: !address && until !== null && until <= Date.now(),
    until: address ? null : until,
  };
}

/** What Google said of who has just come from there, until they get to use it.
 * Nothing of whoever has an address already. */
export async function note(
  db: D1Database,
  sub: string,
  address: unknown,
  verified: unknown
) {
  if (typeof address === "string" && verified === true) {
    await db
      .prepare(
        `INSERT OR REPLACE INTO correo_google (sub,address,at) SELECT ?1,?2,?3
         WHERE NOT EXISTS(SELECT 1 FROM account a JOIN correo c ON c.user_id=a."userId"
           WHERE a."providerId"='google' AND a."accountId"=?1)`
      )
      .bind(sub, address, Date.now())
      .run();
  }
}

/** Takes the address that Google gave. False if it gave none. */
export async function claimGoogle(env: Bindings, id: string) {
  const row = await env.DOMINIOS_DB.prepare(
    `SELECT g.address FROM correo_google g JOIN account a ON a."accountId"=g.sub
     WHERE a."providerId"='google' AND a."userId"=? ORDER BY g.at DESC LIMIT 1`
  )
    .bind(id)
    .first<{ address: string }>();
  if (!row) {
    return false;
  }
  await vet(env, readAddress(row.address).domain);
  await claim(env, id, row.address);
  return true;
}

/** Somebody came in. Whoever has no address gets the one of their Google, or is
 * told that they need one, and their week begins. */
export async function solicit(env: Bindings, id: string) {
  const db = env.DOMINIOS_DB;
  const mail = await mailOf(db, id);
  if (!mail || mail.address) {
    return;
  }
  let refusal: string | undefined;
  try {
    if (await claimGoogle(env, id)) {
      return;
    }
  } catch (cause) {
    if (!(cause instanceof Refusal)) {
      throw cause;
    }
    refusal = cause.message;
    // It is said once.
    await db
      .prepare(
        `DELETE FROM correo_google WHERE sub IN (SELECT "accountId" FROM account WHERE "userId"=? AND "providerId"='google')`
      )
      .bind(id)
      .run();
  }
  await db
    .prepare("INSERT OR IGNORE INTO correo_plazo (user_id,until) VALUES (?,?)")
    .bind(id, Date.now() + GRACE)
    .run();
  return refusal;
}

/** Codes and what was needed to send them. Runs every night. */
export async function forgetCodes(db: D1Database) {
  const now = Date.now();
  await db.batch([
    db.prepare("DELETE FROM correo_codigo WHERE until<?").bind(now),
    db.prepare("DELETE FROM correo_envio WHERE at<?").bind(now - DAY),
    db.prepare("DELETE FROM correo_google WHERE at<?").bind(now - DAY),
  ]);
}
