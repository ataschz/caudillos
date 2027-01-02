// All that is measured of the revision together, one thing after another, with
// the code that is open against the one that is published. It takes some hours
// and leaves what it says in a file of the results.
//
//   node simulacion/conjunto.mjs
//   node simulacion/conjunto.mjs --solo igual,generos,fecha,cambio,filas
//
// --antes R   the code to compare with (origin/main)
// --copia F   another copy
// --nombre X  how to call it, to keep several (conjunto)
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { RESULTS } from "./carpetas.mjs";

const args = process.argv.slice(2);
const value = (name, other) =>
  args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : other;
const before = value("antes", "origin/main"),
  name = value("nombre", "conjunto").replace(/[^\w-]/g, "-"),
  copy = args.includes("--copia") ? ["--copia", value("copia")] : [],
  out = join(RESULTS, `${name}.md`);
const ECONOMY = {
  hoy: ["--codigo", before],
  revision: ["--revision"],
  "sin-lealtad": ["--revision", "--sin-lealtad"],
  "sin-sequias": ["--revision", "--sin-sequias"],
  "sin-mayores": ["--revision", "--sin-mayores"],
  abasto: ["--revision", "--abasto"],
};
/** Each part, with the tools that it runs. What the last one says is kept. */
const PARTS = {
  generos: [["generos", "--antes", before, ...copy]],
  fecha: [
    ["cambio", "--antes", before, "--sin-fecha", "--horas", "4", ...copy],
  ],
  cambio: [["cambio", "--antes", before, "--horas", "76", ...copy]],
  filas: [["filas", "--antes", before, ...copy]],
  lealtad: [
    [
      "temporada",
      ...(copy.length ? copy : ["--copia"]),
      ..."--ritmo --parte 3 --dias 28 --revision copia".split(" "),
      "--antes",
      before,
      "--nombre",
      `${name}-ritmo`,
    ],
    ["informe", `${name}-ritmo`],
  ],
  cuanto: [["sitios"]],
  ciudades: [["sitios", "--ciudades", "--antes", before, ...copy]],
  sitios: [
    [
      "temporada",
      ...(copy.length ? copy : ["--copia"]),
      ..."--parte 3 --dias 24 --llegan 0 --revision copia".split(" "),
      "--antes",
      before,
      "--nombre",
      `${name}-sitios`,
    ],
    ["informe", `${name}-sitios`],
  ],
  // Somebody who plays a lot, somebody who plays quite a bit and a casual one,
  // until the last day, and what each thing of the revision weighs in it.
  economia: [
    ...Object.entries(ECONOMY).map(([what, more]) => [
      "dedicado",
      "--antes",
      before,
      ...copy,
      ..."--perfiles --tipos mucho,poco --parte 8 --cuantos 6".split(" "),
      ...more,
      "--nombre",
      `${name}-${what}`,
    ]),
    [
      "dedicado",
      "--ver",
      Object.keys(ECONOMY)
        .map((what) => `${name}-${what}`)
        .join(),
    ],
  ],
};
const only = value("solo", Object.keys(PARTS).join()).split(",");
mkdirSync(RESULTS, { recursive: true, mode: 0o700 });
writeFileSync(out, `<!-- ${new Date().toISOString()} -->\n`, { mode: 0o600 });
let failed = false;
for (const part of only) {
  let last = "";
  for (const [tool, ...rest] of PARTS[part]) {
    console.log(`${tool} ${rest.join(" ")}`);
    const path = fileURLToPath(new URL(`${tool}.mjs`, import.meta.url));
    const { status, stdout } = spawnSync(
      process.execPath,
      ["--no-warnings", path, ...rest],
      {
        encoding: "utf8",
        maxBuffer: 1e8,
        stdio: ["ignore", "pipe", "inherit"],
      },
    );
    if (status) failed = true;
    last = stdout;
  }
  appendFileSync(
    out,
    `\n${last.startsWith("#") ? "" : `# ${part}\n\n`}${last}\n`,
  );
}
console.log(`Listo: ${out}`);
process.exit(failed ? 1 : 0);
