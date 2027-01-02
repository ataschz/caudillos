import { createHash, createHmac, randomBytes } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { Miniflare } from "miniflare";

// Miniflare waits for each answer with a bell that may ring late, once the next
// question is already asked, and then finds nothing to read. A busy computer is
// enough. So whoever waits goes back to sleep until there is something.
const { wait } = Atomics;
Atomics.wait = (cells, n, value, ...most) => {
  let end = wait(cells, n, value, ...most);
  while (!most.length && Atomics.load(cells, n) === value) {
    end = wait(cells, n, value);
  }
  return end;
};

export const origin = "https://caudillos.xyz";
/** What a browser with the engine of today says that it runs. */
export const version = createHash("sha256")
  .update(await readFile(new URL("../../reglas/engine.wasm", import.meta.url)))
  .digest("hex")
  .slice(0, 16);

/** Everybody in the tests has an address of their own, and its code without
 * asking for it. Whoever says one goes through the whole way: correo.test.mjs. */
function addressed(mf, db, secret) {
  const fetch = mf.dispatchFetch.bind(mf);
  mf.dispatchFetch = async (url, init) => {
    if (!String(url).endsWith("/api/dominios/register")) {
      return await fetch(url, init);
    }
    const body = JSON.parse(init.body);
    if (body.mail !== undefined || typeof body.name !== "string") {
      return await fetch(url, init);
    }
    const box = body.name.toLowerCase();
    const mailCode = "123456";
    const hash = createHmac("sha256", secret)
      .update(`correo|nueva|${box}@gmail.com|${mailCode}`)
      .digest("hex");
    await db
      .prepare(
        "INSERT OR REPLACE INTO correo_codigo (canon,who,hash,until) VALUES (?,'nueva',?,?)"
      )
      .bind(`${box}@gmail.com`, hash, Date.now() + 60_000)
      .run();
    const mail = `${box}@gmail.com`;
    return await fetch(url, {
      ...init,
      body: JSON.stringify({ ...body, mail, mailCode }),
    });
  };
}

/** Where it is compiled. A test may ask for that of an earlier version. */
const built = () => process.env.DIST ?? "dist";

/** The compiled worker, with everything production gives it. The first world
 * begins now, unless told otherwise. `more` is for whoever also needs the pages,
 * a port or a world that is kept, and `empty` is false when the tables are
 * already there. */
export async function site(
  t,
  bindings = {},
  turns = 150,
  outside = undefined,
  more = {},
  empty = true
) {
  const dist = built();
  const assets = await readdir(`${dist}/ssr/assets`);
  const secret =
    bindings.DOMINIOS_AUTH_SECRET ?? randomBytes(32).toString("base64");
  const mf = new Miniflare({
    modulesRoot: dist,
    modules: [
      { type: "ESModule", path: `${dist}/ssr/index.js` },
      ...assets
        .filter((f) => f.endsWith(".js"))
        .map((f) => ({ type: "ESModule", path: `${dist}/ssr/assets/${f}` })),
      ...assets
        .filter((f) => f.endsWith(".wasm"))
        .map((f) => ({
          type: "CompiledWasm",
          path: `${dist}/ssr/assets/${f}`,
        })),
    ],
    compatibilityDate: "2025-09-02",
    compatibilityFlags: ["nodejs_compat"],
    outboundService: outside,
    d1Databases: ["DOMINIOS_DB"],
    durableObjects: {
      DOMINIOS_SALA: { className: "Sala", useSQLite: true },
      DOMINIOS_MUNDO: { className: "Mundo", useSQLite: true },
      DOMINIOS_BATALLA: { className: "Batalla", useSQLite: true },
      DOMINIOS_CHARLA: { className: "Charla", useSQLite: true },
      DOMINIOS_VIGIA: { className: "Vigia", useSQLite: true },
    },
    ratelimits: {
      DOMINIOS_LIMIT: { simple: { limit: 40, period: 60 } },
      DOMINIOS_JUEGO: { simple: { limit: turns, period: 60 } },
    },
    bindings: {
      DOMINIOS_MAYO: String(Date.now()),
      ...bindings,
      DOMINIOS_AUTH_SECRET: secret,
    },
    ...more,
  });
  t.after(() => mf.dispose());
  const db = await mf.getD1Database("DOMINIOS_DB");
  for (const file of empty ? (await readdir("migrations")).sort() : []) {
    const sql = await readFile(`migrations/${file}`, "utf8");
    await db.exec(sql.replaceAll("\n", " ").replaceAll(";", ";\n").trim());
  }
  addressed(mf, db, secret);
  return { db, mf };
}

/** Waits for messages of a room, in order. */
export function listen(res, patience = 5000) {
  const socket = res.webSocket;
  if (!socket) {
    return { status: res.status };
  }
  const inbox = [];
  const waiting = [];
  socket.addEventListener("message", ({ data }) => {
    inbox.push(JSON.parse(data));
    for (const check of waiting) {
      check();
    }
  });
  const closed = new Promise((resolve) => {
    socket.addEventListener("close", resolve);
  });
  socket.accept();
  const next = (want, most = patience) =>
    new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        // What comes later is for whoever asks later.
        waiting.splice(waiting.indexOf(check), 1);
        reject(new Error(`Missing ${want}`));
      }, most);
      const check = () => {
        const n = inbox.findIndex(want);
        if (n >= 0) {
          clearTimeout(timeout);
          waiting.splice(waiting.indexOf(check), 1);
          resolve(inbox.splice(0, n + 1).at(-1));
        }
      };
      waiting.push(check);
      check();
    });
  return {
    closed,
    next,
    close: () => socket.close(1000),
    send: (m) => socket.send(JSON.stringify(m)),
  };
}
