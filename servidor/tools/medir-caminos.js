// What the passes of the rivers change for a world that is already going on:
//
//   git show origin/main:reglas/engine.wasm > viejo.wasm
//   node servidor/tools/medir-caminos.js copia.json.gz viejo.wasm
//
// The copy is a local file, and it is only read. It prints totals and nothing
// that says whose they are.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { crossings, pathfinder, wild } from "../../juego/src/caminos.js";
import { rulebook } from "../../juego/src/game.js";

const [copy, before] = process.argv.slice(2);
if (!(copy && before)) {
  console.error(
    "Uso: node medir-caminos.js <copia.json.gz> <engine.wasm viejo>"
  );
  process.exit(1);
}
const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url))
);
const rule = rulebook(engine);
const find = pathfinder(engine);
const COLS = rule(23, 0);

/** The way as it was: no rivers and the same for everybody. */
const old = new WebAssembly.Instance(
  new WebAssembly.Module(readFileSync(before))
).exports;
const [ZONES, TRAIL, SIZE] = [282_720, 282_920, 290_000];
const page = old.memory.grow(Math.ceil((SIZE * 8) / 65_536)) * 65_536;
function was(from, to) {
  const b = new Float64Array(old.memory.buffer, page, SIZE);
  b[ZONES] = 0;
  const cost = Math.max(0, old.way(page, SIZE, ...from, ...to));
  const cells = Array.from({ length: b[TRAIL] }, (_, n) => {
    const cell = b[TRAIL + 1 + n * 2];
    return [cell % COLS, Math.floor(cell / COLS)];
  });
  return { cells, cost };
}

const { tables } = JSON.parse(gunzipSync(readFileSync(copy)));
const list = (v) => (typeof v === "string" ? JSON.parse(v) : (v ?? []));
const towns = new Map(tables.town.map((t) => [t.id, t]));
const ALONE = /^(vuelta|chasqui)$/;
const HAULS = /^(abasto|comercio|mangrullo|puesto|venta|fundar|veta|recaudar)$/;
const pctl = (all, p) =>
  all.length ? all[Math.min(all.length - 1, Math.floor(all.length * p))] : 0;
const sum = (all) => all.reduce((a, b) => a + b, 0);
const percent = (n, of) => `${n} (${of ? ((100 * n) / of).toFixed(1) : "0"} %)`;

/** Compares some trips: from, to, who and how many soldiers. */
function weigh(title, trips) {
  const long = [];
  let [cut, swam, changed, costBefore, costNow, over, lost] = new Array(7).fill(
    0
  );
  for (const { from, men = 0, pace = 0, to, who } of trips) {
    const then = was(from, to);
    const now = find(from, to, { who });
    if (!then.cost) {
      continue;
    }
    // Nobody is left without a way: whoever has none is taken across, and it is
    // that what has to be counted.
    if (now.isLost) {
      cut += 1;
      continue;
    }
    // A river that they crossed where there is no pass.
    swam += Number(
      then.cells.some(
        (c, n) =>
          n &&
          rule(601, ...then.cells[n - 1], ...c) &&
          !(rule(600, ...then.cells[n - 1]) || rule(600, ...c))
      )
    );
    const path = now.route.filter((_, n) => n % 3 < 2).join();
    changed += Number(path !== then.cells.flat().join());
    over += Number(crossings(rule, now).length > 0);
    long.push(now.cost / then.cost);
    costBefore += then.cost;
    costNow += now.cost;
    const hours = (now.cost * pace * wild(rule, now)) / 3600;
    lost += men ? rule(604, men, hours) : 0;
  }
  long.sort((a, b) => a - b);
  const n = long.length;
  const more = (v) => `${v >= 1 ? "+" : ""}${((v - 1) * 100).toFixed(0)} %`;
  console.log(`\n${title}: ${trips.length}`);
  if (!n) {
    return;
  }
  console.log(`  sin ninguna ruta: ${cut}`);
  console.log(`  cruzaban un río donde no hay paso: ${percent(swam, n)}`);
  console.log(`  cambian de ruta: ${percent(changed, n)}`);
  console.log(`  cruzan algún paso con la ruta nueva: ${percent(over, n)}`);
  console.log(
    `  tardan: promedio ${more(sum(long) / n)}, todos juntos ${more(costNow / costBefore)}, la mitad hasta ${more(pctl(long, 0.5))}, 9 de cada 10 hasta ${more(pctl(long, 0.9))}, el peor ${more(long.at(-1))}`
  );
  const soldiers = sum(trips.map((t) => t.men ?? 0));
  if (soldiers) {
    console.log(
      `  rezagados: ${lost.toFixed(1)} de ${soldiers} soldados, si salieran hoy`
    );
  }
}

const marches = tables.march.filter((m) => !m.owner.startsWith("~"));
const trips = (fits, who) =>
  marches.filter(fits).map((m) => {
    const troops = list(m.troops).slice(0, 3);
    return {
      from: [m.fx, m.fy].map(Math.round),
      men: m.kind === "vuelta" || m.kind === "chasqui" ? 0 : sum(troops),
      pace: Math.max(
        ...troops.map((n, k) => (n ? rule(12, k + 2, 0, 0) : 0)),
        rule(12, 4, 0, 0)
      ),
      to: [m.x, m.y],
      who,
    };
  });
console.log(`Marchas de jugadores en camino: ${marches.length}`);
const all = [];
const group = (title, list) => {
  all.push(...list);
  weigh(title, list);
};
group(
  "Envíos programados",
  tables.convoy.flatMap(({ target, town }) => {
    const [a, b] = [towns.get(town), towns.get(target)];
    return a && b ? [{ from: [a.x, a.y], to: [b.x, b.y], who: 2 }] : [];
  })
);
group(
  "Carretas en camino",
  trips((m) => HAULS.test(m.kind), 2)
);
group(
  "Ejércitos y refuerzos en camino",
  trips((m) => !(HAULS.test(m.kind) || ALONE.test(m.kind)), 1)
);
group(
  "Tropa que vuelve",
  trips((m) => m.kind === "vuelta", 1)
);
group(
  "Chasquis en camino",
  trips((m) => m.kind === "chasqui", 1)
);
weigh("Todos juntos", all);
