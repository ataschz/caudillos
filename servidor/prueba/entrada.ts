// The clock goes before everything else.
import "./reloj";
import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  DurableObjectState,
  DurableObjectStorage,
  ExecutionContext,
  SqlStorageValue,
} from "@cloudflare/workers-types";
import { MAIN, seasons } from "../src/mundos";
import worker, { Batalla, Charla, Mundo, Sala, Vigia } from "../src/worker";
import { toReal, toWorld } from "./reloj";

// The test world: the same server, in an address of its own, behind a key and
// with its own clock. Nothing of this is in the real one, which is built from
// src/worker.ts. It is never published with the configuration of production.

/** The game only answers to this address. */
const GAME = "https://caudillos.xyz";
const MARK = "caudillos-prueba";
const LONG = 24;

type Env = Parameters<typeof worker.fetch>[1] & {
  /** Who may come in. Without it nobody can. */
  PRUEBA_LLAVE?: string;
};
// biome-ignore lint/suspicious/noExplicitAny: whatever each object needs to begin.
type Made = new (...given: any[]) => object;

/** An object that sleeps with the clock of this world. */
function timed<B extends Made>(Base: B) {
  return class extends Base {
    // biome-ignore lint/suspicious/noExplicitAny: a mixin has to take anything.
    constructor(...given: any[]) {
      const [{ storage }] = given as [DurableObjectState];
      const get = storage.getAlarm.bind(storage);
      const set = storage.setAlarm.bind(storage);
      storage.getAlarm = async () => toWorld(await get());
      storage.setAlarm = (t: number | Date) => set(toReal(t));
      super(...given);
    }
  };
}

type Rows = Record<string, unknown>[];
class MundoDePrueba extends timed(Mundo as unknown as Made) {
  private readonly disk: DurableObjectStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.disk = ctx.storage;
  }

  /** Besides what it always does, it takes the rows of another world, a part
   * at a time. */
  async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname !== "/cargar") {
      return (Mundo.prototype as unknown as { fetch: typeof fetch }).fetch.call(
        this,
        request
      );
    }
    const { empty, rows, table } = (await request.json()) as {
      empty?: boolean;
      rows: Rows;
      table: string;
    };
    const { sql } = this.disk;
    const columns = new Set(
      sql
        .exec<{ name: string }>("SELECT name FROM pragma_table_info(?)", table)
        .toArray()
        .map((c) => c.name)
    );
    if (!columns.size || table.startsWith("_cf")) {
      return Response.json({ strange: [table] });
    }
    const use = Object.keys(rows[0] ?? {}).filter((c) => columns.has(c));
    this.disk.transactionSync(() => {
      if (empty) {
        sql.exec(`DELETE FROM "${table}"`);
      }
      for (const row of rows) {
        sql.exec(
          `INSERT INTO "${table}" (${use.map((c) => `"${c}"`).join()}) VALUES (${use.map(() => "?").join()})`,
          ...use.map((c) => row[c] as SqlStorageValue)
        );
      }
    });
    (this as unknown as { forgetAll: () => void }).forgetAll();
    return Response.json({});
  }
}

const BatallaDePrueba = timed(Batalla as unknown as Made);
const CharlaDePrueba = timed(Charla as unknown as Made);
const SalaDePrueba = timed(Sala as unknown as Made);
const VigiaDePrueba = timed(Vigia as unknown as Made);

export {
  BatallaDePrueba as Batalla,
  CharlaDePrueba as Charla,
  MundoDePrueba as Mundo,
  SalaDePrueba as Sala,
  VigiaDePrueba as Vigia,
};

const same = (a: string, b: string) => {
  const [one, two] = [a, b].map((text) =>
    createHmac("sha256", MARK).update(text).digest()
  );
  return timingSafeEqual(one, two);
};

/** What a page of this address asks, as if it asked the game. */
async function asGame(request: Request, env: Env, ctx: ExecutionContext) {
  const url = new URL(request.url);
  const headers = new Headers(request.headers);
  if (headers.get("origin") === url.origin) {
    headers.set("origin", GAME);
  }
  const answer = await worker.fetch(
    new Request(GAME + url.pathname + url.search, {
      body: request.body,
      headers,
      method: request.method,
      redirect: "manual",
    }),
    env,
    ctx
  );
  const to = answer.headers.get("location");
  if (!to?.startsWith(GAME)) {
    return answer;
  }
  const back = new Headers([...answer.headers] as [string, string][]);
  back.set("location", to.slice(GAME.length) || "/");
  return new Response(null, { headers: back, status: answer.status });
}

/** An account, without mail: nothing here sends any. */
async function signUp(request: Request, env: Env, ctx: ExecutionContext) {
  const url = new URL(request.url);
  const { name, password } = (await request.json()) as Record<string, string>;
  const box = `${String(name).toLowerCase()}@gmail.com`;
  const mailCode = "123456";
  const hash = createHmac("sha256", env.DOMINIOS_AUTH_SECRET)
    .update(`correo|nueva|${box}|${mailCode}`)
    .digest("hex");
  await env.DOMINIOS_DB.prepare(
    "INSERT OR REPLACE INTO correo_codigo (canon,who,hash,until) VALUES (?,'nueva',?,?)"
  )
    .bind(box, hash, Date.now() + 60_000)
    .run();
  return asGame(
    new Request(`${url.origin}/api/dominios/register`, {
      body: JSON.stringify({ mail: box, mailCode, name, password }),
      headers: {
        ...Object.fromEntries(request.headers),
        "content-type": "application/json",
        origin: url.origin,
      },
      method: "POST",
    }),
    env,
    ctx
  );
}

/** The first world, to fill it with the rows of another or to take its own. */
function inside(action: "cargar" | "respaldo", body: string, env: Env) {
  const realm = seasons(env)
    .flat()
    .filter((r) => r.id === MAIN)
    .at(-1);
  const worlds = env.DOMINIOS_MUNDO;
  return worlds
    .get(worlds.idFromName(realm?.store ?? ""))
    .fetch(`https://mundo/${action}`, { body, method: "POST" });
}

const DOOR = `<!doctype html><html lang="es"><meta name="viewport" content="width=device-width"><title>Mundo de prueba</title><body style="font:1rem system-ui;max-width:22rem;margin:3rem auto"><h1>Mundo de prueba</h1><p>Nada de lo que pase acá llega al juego de verdad.</p><form><label>Nombre <input name="name" required pattern="[a-zA-Z0-9_]{3,20}"></label><br><br><label>Clave <input name="password" type="password" minlength="8" required></label><br><br><button>Crear una cuenta</button> <a href="/login">Ya tengo</a></form><p id="no"></p><script>document.forms[0].onsubmit=async(e)=>{e.preventDefault();const r=await fetch("/prueba/cuenta",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});if(r.ok)location="/login";else document.getElementById("no").textContent=(await r.json()).error}</script>`;

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    const key = env.PRUEBA_LLAVE ?? "";
    const closed = new Response("No hay nada acá.", { status: 404 });
    if (key.length < LONG) {
      return closed;
    }
    const asked = url.searchParams.get("llave");
    if (asked !== null) {
      return same(asked, key)
        ? new Response(null, {
            headers: {
              location: "/prueba",
              "set-cookie": `${MARK}=${key}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`,
            },
            status: 302,
          })
        : closed;
    }
    const held = new RegExp(`(?:^|;\\s*)${MARK}=([^;]+)`).exec(
      request.headers.get("cookie") ?? ""
    )?.[1];
    if (!(held && same(held, key))) {
      return closed;
    }
    if (url.pathname === "/prueba") {
      return new Response(DOOR, {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    if (url.pathname === "/prueba/cuenta" && request.method === "POST") {
      return signUp(request, env, ctx);
    }
    if (url.pathname === "/prueba/cargar" && request.method === "POST") {
      return request.text().then((body) => inside("cargar", body, env));
    }
    if (url.pathname === "/prueba/copia") {
      return inside("respaldo", "{}", env);
    }
    return asGame(request, env, ctx);
  },
};
