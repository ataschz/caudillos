import { deepEqual, equal, match, notEqual, ok } from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

// The tools of the test world: docs/mundo-de-prueba.md. Nobody real is in any of
// this: the copy is invented here.

const run = promisify(execFile);
const at = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const home = mkdtempSync(join(tmpdir(), "caudillos-prueba-"));
const copy = join(home, "copia.json.gz");
async function tool(name, ...args) {
  const { stdout } = await run(
    process.execPath,
    ["--no-warnings", at(`simulacion/${name}.mjs`), ...args],
    { env: { ...process.env, PRUEBA: home }, maxBuffer: 1e8 }
  );
  return stdout;
}
const play = async (name, ...more) => {
  const some = [
    "--copia",
    copy,
    "--antes",
    "HEAD",
    "--nombre",
    name,
    "--llegan",
    "4",
  ];
  await tool("temporada", ...some, "--dias", "0.5", ...more);
  return JSON.parse(readFileSync(join(home, `resultados/${name}-1.json`)));
};

const SOMEBODY = /Inventado|sim-\d/;
const FINE = /✅ \| El servidor no tuvo errores/;
const EQUAL = /\*\*Es igual\.\*\*/;
const DIFFERENT = /\*\*No es igual\.\*\*/;
const TAKEN = /(\S+) h · (\S+) h/g;
const NOTHING = /No se conectó a nada/;
const DEAL = /\| (sí|no) \|$/gm;
const HOARD = /## Tener muchos pueblos/;

before(() =>
  tool("inventar", "--gente", "16", "--dias", "1", "--salida", copy)
);
after(() => rmSync(home, { force: true, recursive: true }));

test("a simulation says the same each time, and names nobody", async () => {
  const [one, two] = await Promise.all([play("una"), play("otra")]);
  deepEqual(one.ordenes, two.ordenes);
  deepEqual(one.dias.at(-1).pueblos, two.dias.at(-1).pueblos);
  deepEqual(one.fallas, {});
  ok(one.ordenes.construir > 10);
  ok(!SOMEBODY.test(JSON.stringify(one)));
  const report = await tool("informe", "una", "otra");
  for (const title of ["Quién queda afuera", "Sequías", "El servidor"]) {
    match(report, new RegExp(`## ${title}`));
  }
});

test("what the server does not know yet is told and left out", async () => {
  const extra = at("servidor/tests/conducta-de-prueba.mjs");
  const { conductas, faltan } = await play("falta", "--conducta", extra);
  deepEqual(faltan.inventada, ["esto-no-existe"]);
  ok(!conductas.some((c) => c.id === "inventada"));
  ok(conductas.some((c) => c.id === "comercia"));
});

test("the day of the change is rehearsed on a copy", async () => {
  const some = ["--copia", copy, "--antes", "HEAD", "--horas", "6"];
  const text = await tool("cambio", ...some);
  match(text, FINE);
  ok(!text.includes("❌"));
  ok(!SOMEBODY.test(text));
});

/** The same code on both sides, in a small world. */
const twice = async (...more) => {
  const small = ["--previos", "2", "--dias", "0.5", "--llegan", "3"];
  const same = ["--antes", "HEAD", "--despues", "HEAD"];
  // It ends with an error when something is different, and then it says what.
  return await tool("igual", ...small, ...same, ...more).catch((cause) => {
    if (cause.stdout) {
      return cause.stdout;
    }
    throw cause;
  });
};
test("the same orders are answered the same by the same code", async () => {
  const [same, dated] = await Promise.all([twice(), twice("--con-fecha")]);
  match(same, EQUAL);
  // And it does see what changes, or it would say so of anything.
  match(dated, DIFFERENT);
  ok(!SOMEBODY.test(dated));
});

test("a new world with the revision goes on for a week", async () => {
  const some = ["--antes", "HEAD", "--nombre", "semana", "--llegan", "4"];
  const week = ["--vacio", "--dias", "7", "--revision", "copia"];
  await tool("temporada", ...some, ...week);
  const end = JSON.parse(readFileSync(join(home, "resultados/semana-1.json")));
  deepEqual(end.fallas, {});
  deepEqual(end.faltan, {});
  equal(end.dias.length, 7);
});

test("a town under siege rises and changes hands, and it takes days", async () => {
  const text = await tool("sitios", "--pueblo", "Chico");
  const hours = [...text.matchAll(TAKEN)].map((row) =>
    row.slice(1).map((n) => Number(n.replace(",", ".")))
  );
  equal(hours.length, 8);
  for (const [rose, taken] of hours) {
    ok(rose >= 24 && taken >= rose + 24);
  }
});

test("the copy is not read unless somebody asks for it", async () => {
  match(await tool("traer"), NOTHING);
  ok(!existsSync(join(home, "copias")));
});

test("the test world has nothing of production", () => {
  const read = (name) =>
    JSON.parse(
      readFileSync(at(`servidor/${name}`), "utf8")
        .replace(/^\s*\/\/.*$/gm, "")
        .replace(/,(\s*[}\]])/g, "$1")
    );
  const real = read("wrangler.jsonc");
  const other = read("wrangler.prueba.jsonc");
  notEqual(other.name, real.name);
  for (const key of ["routes", "route", "triggers", "send_email"]) {
    equal(other[key], undefined, key);
  }
  const ids = (c) => [
    ...c.d1_databases.flatMap((d) => [d.database_id, d.database_name]),
    ...c.ratelimits.map((r) => r.namespace_id),
  ];
  for (const id of ids(other)) {
    ok(!ids(real).includes(id), id);
  }
  ok(!JSON.stringify(other.migrations).includes("transferred"));
  // But the same objects, or it would not be the same game.
  deepEqual(other.durable_objects, real.durable_objects);
});

test("those who play here know how to end a siege with a deal", async () => {
  const text = await tool("sitios", "--trato");
  const ends = [...text.matchAll(DEAL)].map(([, how]) => how);
  deepEqual(ends, ["sí", "no", "sí", "no"]);
});

test("a way of making many towns cost more is tried without errors", async () => {
  const { fallas, freno } = await play("freno", "--freno", "junto");
  deepEqual(fallas, {});
  equal(freno, "junto");
  match(await tool("informe", "freno"), HOARD);
});
