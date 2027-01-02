// The wares of the regions on the copy, at the moment in which the general
// revision begins: who has vices at hand, how far the ports are and who ruled a
// great city. Only totals come out.
//
//   node simulacion/generos.mjs
//   node simulacion/generos.mjs --copia <file> --antes origin/main
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { WORLDS } from "./carpetas.mjs";
import { lastCopy, readCopy, settle } from "./copia.mjs";
import { clock, DAY, HOUR, province, rule, world } from "./mundo.mjs";
import { sum } from "./jugadores.mjs";

const args = process.argv.slice(2);
const value = (name, other) =>
  args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : other;
const copy = readCopy(lastCopy(value("copia"))),
  file = join(WORLDS, `generos-${process.pid}.sqlite`);
mkdirSync(WORLDS, { recursive: true, mode: 0o700 });
clock.now = copy.at;
settle(copy, file, value("antes", "origin/main"));
const env = { DOMINIOS_REVISION: new Date(copy.at).toISOString() };
// Who ruled what is asked before the change.
const calm = world({ file, env: { DOMINIOS_SUERTE: "calma" } });
const ruled = calm
  .all("SELECT owner, city FROM town WHERE city>0 AND owner IS NOT NULL")
  .filter((t) => rule(640, t.city) === 1);
calm.close();
const w = world({ env, file });
await w.ask("caudillos");

const last = new Map(copy.visits.map((v) => [v.id, v.last]));
const chapter = w.mundo.regions.chapter(clock.now);
const cities = Array.from({ length: 36 }, (_, n) => n + 1).filter(
  (c) => rule(640, c) === 1,
);
const VICES = [0, 1, 2, 3];
/** Where a vice is sold today, and how many of it to each one in a day. */
const shops = cities.flatMap((city) =>
  VICES.filter((v) => rule(646, city, v, chapter, 0) > 0).map((v) => ({
    city,
    day: rule(648, city, v, chapter, 0),
    vice: v,
    x: rule(22, city, 0),
    y: rule(22, city, 1),
  })),
);
const towns = [];
for (const p of w.all("SELECT id, leader FROM player")) {
  if (!((last.get(p.id) ?? 0) > copy.at - 2 * DAY)) continue;
  const { faction } = JSON.parse(p.leader);
  const seen = w.mundo.view(p.id, clock.now, false);
  for (const t of seen.towns) {
    if (t.city || !t.region) continue;
    const land = province(t.x, t.y),
      hour = (rule(12, 0, faction, 0) * 1000) / HOUR;
    // The way of the carts, there and back.
    const ways = new Map(
      shops.map((s) => [
        s.city,
        2 * hour * w.mundo.haulage([t.x, t.y], [s.x, s.y]),
      ]),
    );
    const need = ((t.people + t.mouths) * 24) / rule(639, 0);
    const good = shops.filter((s) => s.vice < 3 || rule(632, land) === 1);
    const own = rule(630, land) - 1;
    towns.push({
      cells: t.region.cells,
      far: t.region.far,
      makes: VICES.includes(own),
      craft: own >= 0 && own !== 5,
      people: t.people + t.mouths,
      new: seen.shield > clock.now,
      trip: Math.min(...good.map((s) => ways.get(s.city))),
      // Enough of it for everybody, every day, and with the time to go for it.
      enough: new Set(
        good
          .filter((s) => ways.get(s.city) <= 24 && s.day >= need)
          .map((s) => s.vice),
      ).size,
    });
  }
}
w.close();
for (const more of ["", "-journal"]) rmSync(file + more, { force: true });

const n = (v, more = 0) =>
  v.toLocaleString("es-AR", { maximumFractionDigits: more });
const middle = (list) =>
  [...list].sort((a, b) => a - b)[list.length >> 1] ?? Number.NaN;
const row = (what, test) => {
  const some = towns.filter(test);
  console.log(
    `| ${what} | ${n(some.length)} | ${n((100 * some.length) / towns.length, 1)} % |`,
  );
};
console.log(`# Los géneros con la copia\n
Copia de ${new Date(copy.at).toISOString().slice(0, 16)} UTC, capítulo ${chapter} de la crónica. Son los ${n(towns.length)} pueblos de caudillos que entraron en las 48 horas anteriores, sin contar las ciudades.\n
| | Pueblos | |\n| --- | ---: | ---: |`);
row("Su tierra hace un vicio", (t) => t.makes);
row("Su tierra hace tejidos", (t) => t.craft && !t.makes);
row("Su tierra no tiene oficio", (t) => !t.craft);
for (const h of [12, 24, 48])
  row(
    `Ni hace un vicio ni lo vende una metrópoli a ${h} horas o menos, ida y vuelta`,
    (t) => !t.makes && t.trip > h,
  );
row(
  "Una metrópoli a 24 horas le vende por día lo que gasta de un vicio, o más",
  (t) => t.enough > 0,
);
row(
  "Ni lo hace ni puede comprar lo que gasta: depende de otros caudillos",
  (t) => !t.makes && !t.enough,
);
row("A más de 25 leguas de un puerto abierto", (t) => t.cells > 25);
row("A más de 95 leguas", (t) => t.cells > 95);
const far = towns.filter((t) => t.cells > 25);
console.log(`
- El viaje de ida y vuelta hasta el vicio más cercano, en el pueblo del medio: ${n(middle(towns.map((t) => t.trip)), 1)} horas.
- El pueblo del medio tiene ${n(middle(towns.map((t) => t.people)))} bocas y gasta ${n((middle(towns.map((t) => t.people)) * 24) / rule(639, 0))} por día de cada vicio. Una metrópoli vende entre ${n(Math.min(...shops.map((s) => s.day)))} y ${n(Math.max(...shops.map((s) => s.day)))} por día a cada uno.
- El fusil sale un ${n((100 * sum(towns.map((t) => t.far))) / towns.length, 1)} % más caro en promedio. Entre los que están a más de 25 leguas, un ${n((100 * sum(far.map((t) => t.far))) / (far.length || 1), 1)} %, y el del medio un ${n(100 * middle(far.map((t) => t.far)), 1)} %. Es sin efectos de ultramar y pasados los siete días de gracia.
- Gobernaban una de las catorce metrópolis ${new Set(ruled.map((t) => t.owner)).size} caudillos, en ${ruled.length} ciudades.`);
