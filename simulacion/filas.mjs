// What the change costs the server, in the same program that runs Cloudflare and
// with the copy: how long the world takes to answer for the first time and how
// many rows it reads for a page. First with the code of before and then, on the
// same data, with the one that is open.
//
//   node simulacion/filas.mjs
//   node simulacion/filas.mjs --copia <file> --antes origin/main --cuantos 60
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ROOT, WORLDS } from "./carpetas.mjs";
import { codeOf, lastCopy, readCopy, settle } from "./copia.mjs";

const args = process.argv.slice(2);
const value = (name, other) =>
  args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : other;
const need = createRequire(join(ROOT, "servidor/package.json"));
const { build } = createRequire(need.resolve("wrangler"))("esbuild");
const { Miniflare } = need("miniflare");

const DAY = 86_400_000;
const copy = readCopy(lastCopy(value("copia"))),
  before = value("antes", "origin/main"),
  many = Number(value("cuantos", 60));
mkdirSync(WORLDS, { recursive: true, mode: 0o700 });
const folder = mkdtempSync(join(WORLDS, "filas-"));
process.on("exit", () => rmSync(folder, { force: true, recursive: true }));

/** The world alone, with its clock where the copy is and without waking up. */
const ENTRY = (code) => `
import "clock";
import { Mundo as Real } from "${join(code, "servidor/src/mundo.ts")}";
export class Mundo extends Real {
  constructor(ctx, env) {
    ctx.storage.setAlarm = async () => {};
    super(ctx, env);
    this.disk = ctx.storage;
  }
  async fetch(request) {
    if (new URL(request.url).pathname !== "/cargar") return super.fetch(request);
    const { empty, rows, table } = await request.json();
    const { sql } = this.disk;
    this.disk.transactionSync(() => {
      if (empty) sql.exec('DELETE FROM "' + table + '"');
      for (const row of rows) {
        const use = Object.keys(row);
        sql.exec('INSERT INTO "' + table + '" (' + use.map((c) => '"' + c + '"').join() + ") VALUES (" + use.map(() => "?").join() + ")", ...use.map((c) => row[c]));
      }
    });
    return Response.json({});
  }
}
export default { fetch: (request, env) => env.DOMINIOS_MUNDO.get(env.DOMINIOS_MUNDO.idFromName(env.STORE)).fetch(request) };`;
// Outside of a request its clock says nothing, so it begins with the first one.
const CLOCK = `
const Old = Date;
let began;
const now = () => ${copy.at + 1000} + (Old.now() ? Old.now() - (began ??= Old.now()) : 0);
globalThis.Date = class extends Old {
  constructor(...when) { super(...(when.length ? when : [now()])); }
  static now() { return now(); }
};`;

async function bundle(code) {
  const { outputFiles } = await build({
    bundle: true,
    define: { __PAGE__: '""' },
    external: ["node:*", "cloudflare:*"],
    format: "esm",
    logLevel: "silent",
    plugins: [
      {
        name: "world",
        setup(at) {
          at.onResolve({ filter: /^clock$/ }, () => ({
            namespace: "clock",
            path: "clock",
          }));
          at.onLoad({ filter: /.*/, namespace: "clock" }, () => ({
            contents: CLOCK,
          }));
          at.onResolve({ filter: /\.wasm(\?.*)?$/ }, ({ path }) =>
            path.includes("?")
              ? { namespace: "nothing", path }
              : { external: true, path: "./engine.wasm" },
          );
          at.onLoad({ filter: /.*/, namespace: "nothing" }, () => ({
            contents: 'export default ""',
          }));
        },
      },
    ],
    stdin: { contents: ENTRY(code), loader: "js", resolveDir: ROOT },
    target: "es2022",
    write: false,
  });
  return outputFiles[0].text;
}
const { MAIN, seasons } = await import("./mundo.mjs").then(
  ({ REPO }) => import(`file://${REPO}servidor/src/mundos.ts`),
);
const store = seasons({ DOMINIOS_DOBLE: "" }, copy.at)
  .flat()
  .findLast((r) => r.id === MAIN).store;

function open(script, code, disk, more = {}) {
  const mf = new Miniflare({
    bindings: { DOMINIOS_DOBLE: "", STORE: store, ...more },
    compatibilityDate: "2025-09-02",
    compatibilityFlags: ["nodejs_compat"],
    d1Databases: ["DOMINIOS_DB"],
    durableObjects: { DOMINIOS_MUNDO: { className: "Mundo", useSQLite: true } },
    durableObjectsPersist: disk,
    modules: [
      {
        contents: script,
        path: join(code, "reglas/index.js"),
        type: "ESModule",
      },
      { path: join(code, "reglas/engine.wasm"), type: "CompiledWasm" },
    ],
    modulesRoot: "/",
    outboundService: () => new Response("", { status: 503 }),
  });
  const ask = async (action, body = {}) => {
    const from = performance.now();
    const answer = await mf.dispatchFetch(`https://mundo/${action}`, {
      body: JSON.stringify(body),
      method: "POST",
    });
    const text = await answer.text();
    if (!answer.ok && action !== "orden")
      throw new Error(`${action}: ${answer.status} ${text.slice(0, 200)}`);
    return {
      ms: performance.now() - from,
      ok: answer.ok,
      size: text.length,
      data: action === "consumo" ? JSON.parse(text) : undefined,
    };
  };
  return { ask, mf };
}

const visited = new Map(copy.visits.map((v) => [v.id, v.last]));
const people = copy.tables.player.filter(
  (p) => (visited.get(p.id) ?? 0) > copy.at - 2 * DAY,
);
const some = people
  .sort((a, b) => (a.id < b.id ? -1 : 1))
  .filter((_, n) => n % Math.max(1, Math.floor(people.length / many)) === 0)
  .slice(0, many);
const middle = (list, part = 0.5) =>
  [...list].sort((a, b) => a - b)[
    Math.min(list.length - 1, Math.floor(list.length * part))
  ];
async function measure({ ask, mf }) {
  // Starting the program is not the world answering.
  await mf.ready;
  const first = await ask("consumo");
  const opening = first.data.reads;
  const answer = { abre: first.ms, leeAlAbrir: opening, partes: {} };
  for (const [name, more] of [
    ["El pueblo", {}],
    ["El mapa", { mapa: true }],
  ]) {
    const all = [];
    for (const p of some) {
      const was = (await ask("consumo")).data.reads;
      const caudillo =
        typeof p.leader === "string" ? JSON.parse(p.leader) : p.leader;
      const { ms, ok, size } = await ask("orden", {
        order: { minas: true, op: "estado", ...more },
        seat: { caudillo, id: p.id, user: p.user },
      });
      if (!ok) answer.fallan = (answer.fallan ?? 0) + 1;
      all.push([(await ask("consumo")).data.reads - was, ms, size / 1024]);
    }
    // The first one pays for what the others find done.
    answer.partes[name] = {
      primero: all[0],
      resto: [0, 1, 2].map((k) => {
        const list = all.slice(1).map((a) => a[k]);
        return [middle(list), middle(list, 0.95)];
      }),
    };
  }
  await mf.dispose();
  return answer;
}

const old = codeOf(before);
const [was, is] = await Promise.all([bundle(old), bundle(ROOT)]);
const disk = join(folder, "antes");
{
  // The old code makes the tables and the rows of the copy fill them.
  const file = join(folder, "mundo.sqlite");
  settle(copy, file, before);
  const db = new DatabaseSync(file);
  const { ask, mf } = open(was, old, disk, { DOMINIOS_SUERTE: "calma" });
  await ask("consumo");
  for (const { name } of db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
    )
    .all()) {
    const rows = db.prepare(`SELECT * FROM "${name}"`).all();
    for (let n = 0; n === 0 || n < rows.length; n += 500)
      await ask("cargar", {
        empty: n === 0,
        rows: rows.slice(n, n + 500),
        table: name,
      });
  }
  db.close();
  await mf.dispose();
}
const after = join(folder, "despues");
cpSync(disk, after, { recursive: true });
const revision = { DOMINIOS_REVISION: new Date(copy.at).toISOString() };
const runs = [
  await measure(open(was, old, disk)),
  await measure(open(is, ROOT, after, revision)),
];
// The second time there is nothing left to change.
for (const [k, given] of [
  [was, old, disk],
  [is, ROOT, after, revision],
].entries()) {
  const { ask, mf } = open(...given);
  await mf.ready;
  const { data, ms } = await ask("consumo");
  Object.assign(runs[k], { lee: data.reads, vuelve: ms });
  await mf.dispose();
}

const n = (v) => Math.round(v).toLocaleString("es-AR");
const row = (what, of) =>
  console.log(`| ${what} | ${runs.map(of).join(" | ")} |`);
console.log(
  `# Lo que le cuesta al servidor\n\nCopia de ${new Date(copy.at).toISOString().slice(0, 16)} UTC, ${some.length} caudillos que jugaron en las 48 horas anteriores, en workerd. Las filas son las que cobra Cloudflare. Los tiempos son de esta máquina.\n`,
);
row("", (_, k) => ["Antes", "Con la revisión"][k]);
row("---", () => "---:");
row("Abrir el mundo y contestar", (r) => `${n(r.abre)} ms`);
row("Filas que lee al abrir", (r) => n(r.leeAlAbrir));
row("Abrirlo otra vez", (r) => `${n(r.lee)} filas, ${n(r.vuelve)} ms`);
for (const part of Object.keys(runs[0].partes)) {
  const of = (r) => r.partes[part];
  row(
    `${part}, el primer pedido`,
    (r) => `${n(of(r).primero[0])} filas, ${n(of(r).primero[1])} ms`,
  );
  row(
    `${part}, el del medio`,
    (r) =>
      `${n(of(r).resto[0][0])} filas, ${n(of(r).resto[1][0])} ms, ${n(of(r).resto[2][0])} KB`,
  );
  row(
    `${part}, el 5 % más pesado`,
    (r) =>
      `${n(of(r).resto[0][1])} filas, ${n(of(r).resto[1][1])} ms, ${n(of(r).resto[2][1])} KB`,
  );
}
row("Pedidos que fallan", (r) => r.fallan ?? 0);
