// What the pages of the Cartilla draw out of the rules, and nobody writes: the
// map of what each land makes, its list, and the card of each of the great
// cities in each of its times. In docs/cartilla they are only asked for, with
// `::: regiones` and `::: metropolis`.
import { craftOf, IMPORTS, knownFor, WARES } from "../../reglas/generos.js";
import { GREAT, helpText, timeOf, TIMES } from "../../reglas/metropolis.js";
import { TYPICAL } from "../src/trato.js";

const upper = (text) => text[0].toUpperCase() + text.slice(1);
const list = new Intl.ListFormat("es", { type: "conjunction" }),
  either = new Intl.ListFormat("es", { type: "disjunction" });
/** The provinces come first, and then the lands without a government. */
const LANDS = 26;
/** Cells of the map in each step of the drawing, and how far from its border a
 * line may pass. */
const STEP = 2,
  LOOSE = 1.1;

// The map -----------------------------------------------------------------------
/** The borders of every land, as rings of points. What two of them share is the
 * same line, so that there are no gaps. */
function rings(at, cols, rows) {
  const edges = new Map(); // from each point, where its borders go
  const key = (x, y) => y * (cols + 1) + x;
  const add = (land, x, y, to) => {
    const from = edges.get(land) ?? edges.set(land, new Map()).get(land);
    const k = key(x, y);
    from.set(k, [...(from.get(k) ?? []), to]);
  };
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const land = at(x, y);
      if (!land) continue;
      // With the land on the right hand.
      if (at(x, y - 1) !== land) add(land, x, y, key(x + 1, y));
      if (at(x + 1, y) !== land) add(land, x + 1, y, key(x + 1, y + 1));
      if (at(x, y + 1) !== land) add(land, x + 1, y + 1, key(x, y + 1));
      if (at(x - 1, y) !== land) add(land, x, y + 1, key(x, y));
    }
  const spot = (k) => [k % (cols + 1), Math.floor(k / (cols + 1))];
  const all = new Map();
  for (const [land, from] of edges) {
    const own = [];
    while (from.size) {
      const [begin] = from.keys(),
        ring = [];
      let k = begin;
      do {
        ring.push(spot(k));
        const ways = from.get(k),
          next = ways.pop();
        if (!ways.length) from.delete(k);
        k = next;
      } while (k !== begin && from.has(k));
      own.push(ring);
    }
    all.set(land, own);
  }
  return all;
}
const away = ([x, y], [ax, ay], [bx, by]) => {
  const [dx, dy] = [bx - ax, by - ay],
    size = dx * dx + dy * dy,
    t = size
      ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / size))
      : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
/** A line with fewer points, which begins and ends in the same place. */
function eased(line, loose) {
  let [worst, at] = [loose, 0];
  for (let i = 1; i < line.length - 1; i++) {
    const far = away(line[i], line[0], line.at(-1));
    if (far > worst) [worst, at] = [far, i];
  }
  return at
    ? [
        ...eased(line.slice(0, at + 1), loose).slice(0, -1),
        ...eased(line.slice(at), loose),
      ]
    : [line[0], line.at(-1)];
}
const before = ([ax, ay], [bx, by]) => ay - by || ax - bx;
/** A ring with fewer points. Where three lands meet stays where it is, and what
 * goes from one to another of those is eased the same way for both sides. */
function simple(ring, at) {
  const meets = ([x, y]) =>
    new Set([at(x, y), at(x - 1, y), at(x, y - 1), at(x - 1, y - 1)]).size > 2;
  let fixed = ring.flatMap((p, i) => (meets(p) ? [i] : []));
  if (fixed.length < 2) {
    // An island, or a land inside another: its two farthest ends.
    const first = ring.indexOf([...ring].sort(before)[0]),
      far = ([x, y]) => Math.hypot(x - ring[first][0], y - ring[first][1]),
      last = ring.reduce((b, p, i) => (far(p) > far(ring[b]) ? i : b), first);
    fixed = [first, last].sort((a, b) => a - b);
  }
  return fixed.flatMap((from, n) => {
    const to = fixed[n + 1] ?? fixed[0] + ring.length;
    const line = Array.from(
      { length: to - from + 1 },
      (_, i) => ring[(from + i) % ring.length],
    );
    const same = before(line[0], line.at(-1)) <= 0;
    const less = eased(same ? line : line.toReversed(), LOOSE);
    return (same ? less : less.toReversed()).slice(0, -1);
  });
}
/** Where a name has the most room inside a land. */
function heart(at, land, cols, rows) {
  let best = [0, 0, 0];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (at(x, y) !== land) continue;
      // Names are wider than they are tall.
      let [side, up] = [0, 0];
      while (at(x - side, y) === land && at(x + side, y) === land) side++;
      while (up < 9 && at(x, y - up) === land && at(x, y + up) === land) up++;
      const room = Math.min(side, up * 2) + Math.min(up, 9) / 10;
      if (room > best[2]) best = [x, y, room];
    }
  return best;
}

/** What each land makes, as a drawing. Every land says it with a word, and not
 * only with its colour. `names` are those of the provinces. */
export function regionMap(rule, names) {
  const cols = Math.floor(rule(23, 0) / STEP),
    rows = Math.floor(rule(23, 1) / STEP);
  const grid = Array.from(
    { length: cols * rows },
    (_, i) => rule(13, (i % cols) * STEP, Math.floor(i / cols) * STEP) % 32,
  );
  const at = (x, y) =>
    x < 0 || y < 0 || x >= cols || y >= rows ? 0 : grid[y * cols + x];
  const ware = (land) => (land <= LANDS ? knownFor(rule, land) : -1);
  const own = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) if (ware(at(x, y)) >= 0) own.push([x, y]);
  const [left, top, right, bottom] = [
    Math.min(...own.map(([x]) => x)) - 3,
    Math.min(...own.map(([, y]) => y)) - 3,
    Math.max(...own.map(([x]) => x)) + 4,
    Math.max(...own.map(([, y]) => y)) + 4,
  ];
  const all = rings(at, cols, rows);
  const path = (land) =>
    all
      .get(land)
      .map((ring) => simple(ring, at))
      .filter((ring) => ring.length > 2)
      .map((ring) => `M${ring.map((p) => p.join(" ")).join("L")}Z`)
      .join("");
  const lands = [...all.keys()].sort((a, b) => a - b);
  const shapes = lands.map((land) => {
    const g = ware(land),
      says = names[land];
    return `<path class="${g < 0 ? "nada" : `g${g}`}" d="${path(land)}"><title>${says}${g < 0 ? "" : `: ${WARES[g].name}`}</title></path>`;
  });
  // The lands of the same ware that touch share one word, in the one where it
  // fits best: a word in each is written over the next one.
  const hearts = new Map(
      lands
        .filter((land) => ware(land) >= 0)
        .map((land) => [land, heart(at, land, cols, rows)]),
    ),
    touch = (a, b) =>
      grid.some(
        (land, i) =>
          land === a &&
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(
            ([x, y]) => at((i % cols) + x, Math.floor(i / cols) + y) === b,
          ),
      ),
    seen = new Set();
  const words = [...hearts.keys()].flatMap((first) => {
    if (seen.has(first)) return [];
    const g = ware(first),
      group = [first];
    seen.add(first);
    for (const a of group)
      for (const b of hearts.keys())
        if (!seen.has(b) && ware(b) === g && touch(a, b)) {
          seen.add(b);
          group.push(b);
        }
    const [x, y] = group
      .map((land) => hearts.get(land))
      .reduce((a, b) => (b[2] > a[2] ? b : a));
    return [`<text x="${x}" y="${y + 1}">${upper(WARES[g].name)}</text>`];
  });
  return `<svg class="regiones" viewBox="${left} ${top} ${right - left} ${bottom - top}" role="img" aria-label="Mapa de lo que se hace en cada tierra. Es lo mismo que dice la lista.">${shapes.join("")}${words.join("")}</svg>`;
}

const landsWith = (rule, ware) =>
  Array.from({ length: LANDS }, (_, i) => i + 1).filter(
    (land) => knownFor(rule, land) === ware,
  );
/** Their names, in the order of the alphabet. */
const spoken = (lands, names) =>
  list.format(
    lands.map((land) => names[land]).sort((a, b) => a.localeCompare(b, "es")),
  );
/** The lands that make a ware, by its name, or nothing if none does. */
export function madeIn(rule, names, called) {
  const ware = WARES.findIndex(({ name }) => name === called);
  return ware < 0 ? "" : spoken(landsWith(rule, ware), names);
}

/** The same in words: each ware, where it is made and in what. `cities` are the
 * names of the cities, for the ports. */
export function regionTable(rule, names, cities) {
  const rows = WARES.flatMap(({ craft, name }, g) => {
    const lands = landsWith(rule, g);
    if (!lands.length) return [];
    const how = craftOf(rule, lands[0]) < 0 ? `${craft}, un negocio` : craft;
    return [
      `<tr><td>${upper(name)}</td><td>${spoken(lands, names)}</td><td>${how}</td></tr>`,
    ];
  });
  const ports = GREAT.filter((n) => timeOf(rule, n, 0).sells.includes(IMPORTS));
  rows.push(
    `<tr><td>${upper(WARES[IMPORTS].name)}</td><td>En ninguna: entran por ${list.format(ports.map((n) => cities[n - 1]))}</td><td>Llegan en barco</td></tr>`,
  );
  return `<div class="tabla"><table><thead><tr><th>Género</th><th>Dónde se hace</th><th>En qué</th></tr></thead><tbody>${rows.join("")}</tbody></table></div><p>No tienen ninguno: ${spoken(landsWith(rule, -1), names)}.</p>`;
}

// The great cities ------------------------------------------------------------------
const GOODS = ["alimento", "madera", "oro", "piedra", "cueros"],
  BEASTS = { 5: "caballos", 6: "mulas" };
/** One of them in one of its times, for a page. */
export function cityCard(rule, city, chapter, name) {
  const { buys, droves, perk, plain, row, sells, share, shut } = timeOf(
      rule,
      city,
      chapter,
    ),
    [title, why] = TIMES[row],
    fair = droves && BEASTS[rule(333, city)],
    own = GOODS[rule(200, city)],
    typical = TYPICAL[city][0];
  const each = (wares, buying) =>
    wares.map(
      (g) =>
        `${WARES[g].name} ({regla(648, ${city}, ${g}, ${chapter}, ${buying}) | por día})`,
    );
  const line = (what, said) => `<li><span><b>${what}:</b> ${said}</span></li>`;
  const says = (what, all) =>
    line(what, all.length ? `${list.format(all)}.` : "ningún género.");
  const trade = shut
    ? "<li><span>Está cerrada: no compra ni vende.</span></li>"
    : says("Vende por día", [...each(sells, 0), ...(fair ? [fair] : [])]) +
      says("Compra por día", [
        ...each(buys, 1),
        ...plain.map((r) => GOODS[r]),
        ...(rule(334, city) ? Object.values(BEASTS) : []),
      ]) +
      line(
        "Lo suyo",
        `da ${typical === own ? own : `${typical} (${own})`} por ${either.format(GOODS.filter((_, r) => rule(201, city, r)))}.`,
      );
  const help = perk ? helpText(rule, perk, rule(644, perk) * share) : "Nada.";
  return `<details class="tuck ficha"><summary>${name}: ${title}</summary><p>${why}</p><ul>${trade}${line("De cerca", help)}<li><span>No se sitia.</span></li></ul></details>`;
}
/** All of them: the card of each time, with the chapters between which it is
 * true. What comes later must not be read before its day. */
export const cityCards = (rule, names) =>
  GREAT.flatMap((city) => {
    const times = [];
    for (let chapter = 0; rule(72, chapter) < rule(73); chapter++) {
      const row = rule(641, city, chapter);
      if (row !== times.at(-1)?.row) times.push({ chapter, row });
    }
    return times.map(({ chapter }, n) => ({
      html: cityCard(rule, city, chapter, names[city - 1]),
      until: times[n + 1] && `regla(72, ${times[n + 1].chapter})`,
      when: `regla(72, ${chapter})`,
    }));
  });
