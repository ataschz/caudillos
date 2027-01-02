import "./workers.mjs";
import { writeFileSync } from "node:fs";
import { HOMELANDS } from "../../reglas/tierras.js";

// Where somebody could live in the land of each faction, and how far its port is
// by the road of the carts. That takes the whole map of the server, so the meter
// of the units reads it from a file, and unidades-medidor.test.mjs looks at
// whether it is still so. To write it again: node tests/provincias.mjs guardar

const { travel, WHEELS } = await import("../src/camino.ts");
const { rule } = await import("../src/motor.ts");

const FILE = new URL(
  "../../juego/tools/unidades/provincias.json",
  import.meta.url
);
/** Cells of each province, spread all over it. */
const SAMPLE = 24;
const SIDE = 400;
const ports = Array.from({ length: 36 }, (_, n) => n + 1).filter(
  (city) => rule(563, city) === 2
);
const seat = (city) => [rule(22, city, 0), rule(22, city, 1)];
export const haul = (from) =>
  Math.min(...ports.map((n) => travel(from, seat(n), { who: WHEELS }).cost));

export function provinces() {
  const lands = new Map(
    [...new Set(HOMELANDS.flat())]
      .sort((a, b) => a - b)
      .map((land) => [land, []])
  );
  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      if (rule(24, x, y, 1)) {
        lands.get(rule(13, x, y) % 32)?.push([x, y]);
      }
    }
  }
  return Object.fromEntries(
    [...lands].map(([land, cells]) => [
      land,
      Array.from({ length: SAMPLE }, (_, n) => {
        const cell = cells[Math.floor(((n + 0.5) * cells.length) / SAMPLE)];
        return [...cell, Math.round(haul(cell) * 10) / 10];
      }),
    ])
  );
}
if (process.argv[2] === "guardar") {
  writeFileSync(FILE, `${JSON.stringify(provinces())}\n`);
}
