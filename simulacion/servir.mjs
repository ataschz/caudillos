// The test world in a browser of this machine, with its clock wherever a
// simulation left it.
//
//   bun run build:game && bun run prueba:armar
//   node simulacion/servir.mjs --copia                the last copy of the world
//   node simulacion/servir.mjs --mundo base-1         a simulation (--guardar)
//   node simulacion/servir.mjs --vacio                an empty country
//
//   --como mucho|bastante|poco|nuevo   whose place the test account takes
//   PUERTO                             the port: 5910 unless told otherwise
//
// While it is open, a number in this terminal moves the clock that many hours.
// Nothing here talks to the real site, and it only answers to this machine.
import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { createServer, request } from "node:http";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { DatabaseSync } from "node:sqlite";
import { ROOT, WORLDS } from "./carpetas.mjs";
import { lastCopy, readCopy, settle } from "./copia.mjs";
import { clock, HOUR, world } from "./mundo.mjs";

const args = process.argv.slice(2);
const has = (name) => args.includes(`--${name}`);
const value = (name, other) => {
  const next = args[args.indexOf(`--${name}`) + 1];
  return has(name) && next && !next.startsWith("--") ? next : other;
};
const PORT = Number(process.env.PUERTO ?? 5910),
  KEY = randomBytes(24).toString("hex"),
  SECRET = randomBytes(32).toString("base64"),
  GAME = "https://prueba.invalid";
mkdirSync(WORLDS, { recursive: true, mode: 0o700 });
const folder = mkdtempSync(join(WORLDS, "servir-")),
  file = join(folder, "mundo.sqlite"),
  server = join(ROOT, "servidor"),
  built = join(server, "dist-prueba/ssr");
if (!existsSync(built))
  throw new Error("Falta armarlo: bun run build:game && bun run prueba:armar");

// The world that is going to be shown, in a file that only this uses.
const named = value("mundo");
if (named) {
  const from = join(WORLDS, `${named}.sqlite`);
  if (!existsSync(from))
    throw new Error(`No está ${from}. ¿La simulación se corrió con --guardar?`);
  const db = new DatabaseSync(from, { readOnly: true });
  db.prepare("VACUUM INTO ?").run(file);
  clock.now = db.prepare("SELECT at FROM prueba").get().at;
  db.close();
} else if (!has("vacio")) {
  const copy = readCopy(lastCopy(value("copia")));
  settle(copy, file, value("antes", "origin/main"));
  clock.now = copy.at;
}
const text = (v) =>
  v === null ? null : typeof v === "object" ? JSON.stringify(v) : v;
function rowsOf(path) {
  const db = new DatabaseSync(path);
  const tables = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name<>'prueba'",
    )
    .all()
    .map(({ name }) => [name, db.prepare(`SELECT * FROM "${name}"`).all()]);
  db.close();
  return tables;
}

const { site } = await import(
  new URL("../servidor/tests/site.mjs", import.meta.url)
);
process.chdir(server);
const scripts = readdirSync(join(built, "assets"));
let accounts,
  stop,
  inside,
  mf,
  cookie = "";
/** Opens the game with its clock where the world is. */
async function open() {
  const first = !mf;
  ({ db: accounts, mf } = await site(
    { after: (end) => (stop = end) },
    {
      DOMINIOS_AUTH_SECRET: SECRET,
      DOMINIOS_MAYO: "",
      DOMINIOS_REVISION: value("revision", ""),
      PRUEBA_LLAVE: KEY,
      PRUEBA_RELOJ: String(
        Math.round(clock.now - performance.timeOrigin - performance.now()),
      ),
    },
    5000,
    // Nothing goes out.
    () => new Response("", { status: 503 }),
    {
      assets: {
        binding: "ASSETS",
        directory: join(built, "../client"),
        routerConfig: {
          has_user_worker: true,
          invoke_user_worker_ahead_of_assets: true,
        },
      },
      d1Persist: join(folder, "d1"),
      durableObjectsPersist: join(folder, "do"),
      host: "127.0.0.1",
      modules: [
        { path: join(built, "index.js"), type: "ESModule" },
        ...scripts.map((n) => ({
          path: join(built, "assets", n),
          type: n.endsWith(".wasm") ? "CompiledWasm" : "ESModule",
        })),
      ],
      modulesRoot: built,
      port: 0,
      upstream: GAME,
    },
    first,
  ));
  inside = await mf.ready;
}
async function ask(path, body, method = "POST") {
  const answer = await mf.dispatchFetch(`${GAME}${path}`, {
    body: body && JSON.stringify({ name: "Prueba", ...body }),
    headers: {
      "content-type": "application/json",
      cookie: `caudillos-prueba=${KEY}; ${cookie}`,
      origin: GAME,
    },
    method,
  });
  const data = await answer.json();
  if (!answer.ok) throw new Error(`${path}: ${data.error ?? answer.status}`);
  for (const one of answer.headers.getSetCookie?.() ?? [])
    if (/session_token/.test(one)) cookie = one.split(";")[0];
  return data;
}
async function fill(tables) {
  for (const [table, rows] of tables)
    for (let n = 0; n === 0 || n < rows.length; n += 400)
      await ask("/prueba/cargar", {
        empty: n === 0,
        rows: rows.slice(n, n + 400),
        table,
      });
}

await open();
const account = { name: "Prueba", password: randomBytes(9).toString("hex") };
await ask("/prueba/cuenta", account);
await ask("/api/dominios/caudillo", {
  caudillo: {
    emblem: 0,
    faction: 3,
    first: "Prueba",
    last: "Local",
    portrait: 0,
    skill: 1,
    story: "",
  },
  caudilloRevision: 0,
});
if (existsSync(file)) {
  const tables = rowsOf(file),
    find = (name) => tables.find(([t]) => t === name)?.[1] ?? [];
  // The account takes the place of somebody of this world: wherever it says
  // who they were, it says now that it is this one.
  const weight = new Map();
  for (const t of find("town"))
    if (t.owner && !t.city)
      weight.set(
        t.owner,
        (weight.get(t.owner) ?? 0) +
          JSON.parse(t.levels).reduce((a, b) => a + b, 0),
      );
  const order = [...weight].sort((a, b) => b[1] - a[1]);
  const part = { bastante: 0.15, mucho: 0.02, poco: 0.4 }[
    value("como", "mucho")
  ];
  const old =
    part === undefined
      ? undefined
      : order[Math.floor(order.length * part)]?.[0];
  const id = await accounts.prepare("SELECT id FROM user").first("id");
  if (old && id)
    for (const [, rows] of tables)
      for (const row of rows)
        for (const k of Object.keys(row)) if (row[k] === old) row[k] = id;
  await fill(tables);
}

// The game only answers to whoever has the key and a session. This stands in
// the middle and says both things for the browser.
const asks = ({ headers, method, url }) =>
  request(new URL(url, inside), {
    headers: {
      ...headers,
      ...(headers.origin && { origin: GAME }),
      cookie: `caudillos-prueba=${KEY}; ${cookie}; caudillos-juega=1`,
      host: inside.host,
    },
    method,
  });
const door = createServer((req, res) => {
  const ask = asks(req);
  ask.on("response", (answer) => {
    const { "set-cookie": _, ...headers } = answer.headers;
    res.writeHead(answer.statusCode, headers);
    answer.pipe(res);
  });
  ask.on("error", () => res.destroy());
  req.pipe(ask);
});
door.on("upgrade", (req, socket) => {
  const ask = asks(req);
  ask.on("upgrade", (answer, far, head) => {
    const lines = Object.entries(answer.headers).map((h) => h.join(": "));
    socket.write(
      `HTTP/1.1 101 Switching Protocols\r\n${lines.join("\r\n")}\r\n\r\n`,
    );
    socket.write(head);
    far.on("error", () => socket.destroy()).pipe(socket);
    socket.on("error", () => far.destroy()).pipe(far);
  });
  ask.on("response", () => socket.destroy());
  ask.on("error", () => socket.destroy()).end();
});

/** What was played goes back to a file, the time goes by there and the game
 * opens again with what happened. */
async function advance(hours) {
  const { at, tables } = await ask("/prueba/copia", {});
  const now = Object.entries(tables).map(([name, rows]) => [
    name,
    rows.map((r) =>
      Object.fromEntries(Object.entries(r).map(([k, v]) => [k, text(v)])),
    ),
  ]);
  await stop();
  const path = join(folder, "avance.sqlite");
  rmSync(path, { force: true });
  clock.now = at;
  const made = world({ env: { DOMINIOS_SUERTE: "calma" }, file: path });
  made.close();
  const db = new DatabaseSync(path);
  db.exec("BEGIN");
  for (const [name, rows] of now) {
    if (name.startsWith("sqlite_") || name.startsWith("_")) continue;
    db.exec(`DELETE FROM "${name}"`);
    if (!rows.length) continue;
    const use = Object.keys(rows[0]);
    const put = db.prepare(
      `INSERT INTO "${name}" (${use.map((c) => `"${c}"`).join()}) VALUES (${use.map(() => "?").join()})`,
    );
    for (const row of rows) put.run(...use.map((c) => row[c]));
  }
  db.exec("COMMIT");
  db.close();
  const w = world({
    env: { DOMINIOS_REVISION: value("revision", "") },
    file: path,
  });
  await w.ask("caudillos");
  await w.until(at + hours * HOUR);
  w.close();
  await open();
  await fill(rowsOf(path));
  return w.faults;
}

door.listen(PORT, "127.0.0.1", () =>
  console.log(
    `\nEl mundo de prueba está en http://localhost:${PORT}\nEn el juego son las ${new Date(clock.now).toLocaleString("es-AR")}.\nEscribí cuántas horas adelantar y apretá Enter. Ctrl+C lo cierra y borra todo.`,
  ),
);
const lines = createInterface({ input: process.stdin });
lines.on("line", async (line) => {
  const hours = Number(line.replace(",", "."));
  if (!(hours > 0 && hours <= 90 * 24))
    return console.log("Un número de horas, hasta 2160.");
  lines.pause();
  try {
    const faults = await advance(hours);
    console.log(
      `Listo: ahora son las ${new Date(clock.now).toLocaleString("es-AR")}, ${faults.total} errores. Recargá la página.`,
    );
  } catch (cause) {
    console.log(`No se pudo adelantar: ${cause.message}`);
  }
  lines.resume();
});
process.on("exit", () => rmSync(folder, { force: true, recursive: true }));
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => stop().finally(() => process.exit()));
