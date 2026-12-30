// The cloth of each faction, and the other one that can be chosen in the menu
// for whoever does not tell some colours apart. `tint` multiplies the neutral
// cloth of the sprites. Nothing says a faction only by its colour: each one has
// also its own weave, the way engravers of the time drew the tinctures of a
// shield. tests/pano.test.js measures both.
const KEEP = "caudillos-colores";
/** Beyond the factions, and beyond the second colour of each one: the Empire of
 * Brazil and people without a caudillo. */
export const EMPIRE = 10,
  NOBODY = 11;
const COMMON = [
  ["#7fa9cf", [0.54, 0.76, 1.02]],
  ["#5d8a62", [0.33, 0.52, 0.35]],
  ["#b8332a", [0.9, 0.15, 0.12]],
  ["#d39a3a", [1.0, 0.66, 0.22]],
  ["#4b4441", [0.24, 0.21, 0.21]],
  ["#d8cdb2", [1.0, 0.95, 0.82]],
  ["#3f8f4f", [0.35, 0.72, 0.28]],
  ["#a39a86", [0.78, 0.72, 0.6]],
];
// Apart also in how light they are, which everybody sees.
const CLEAR = [
  ["#7cb9ea", [0.52, 0.79, 1.04]],
  ["#01736c", [0.02, 0.48, 0.5]],
  ["#963327", [0.66, 0.16, 0.12]],
  ["#e8b852", [1.04, 0.79, 0.28]],
  ["#24232a", [0.14, 0.14, 0.18]],
  ["#f1eee2", [1.12, 1.12, 1.08]],
  ["#788b4b", [0.5, 0.62, 0.27]],
  ["#afa59d", [0.76, 0.74, 0.74]],
];
export const CLOTHS = [COMMON, CLEAR];
export const COLOURS = [
  ["Comunes", "Los de siempre", "comunes"],
  [
    "Bien distintos",
    "Para daltónicos: facciones y avisos se distinguen mejor",
    "distintos",
  ],
];
// The second five are for a rival who leads the same faction: black or ivory.
const WORN = [0, 1, 2, 3, 4, 4, 5, 5, 4, 5, 6, 7];
export const livery = WORN.map(() => ({ css: "", tint: [0, 0, 0] }));
let clear = false;
/** The colours for whoever does not tell the common ones apart are worn. */
export const isClear = () => clear;
// In place: whoever holds a cloth, as a battle that is going on, has the new one.
function dress() {
  WORN.forEach((n, i) => {
    const [css, tint] = CLOTHS[Number(clear)][n];
    livery[i].css = css;
    tint.forEach((v, k) => (livery[i].tint[k] = v));
  });
  const root = globalThis.document?.documentElement;
  root?.toggleAttribute?.("data-distintos", clear);
  livery.forEach(({ css }, i) => root?.style?.setProperty(`--pano-${i}`, css));
}
dress();
const painters = [];
/** What is painted by hand is painted again with the other colours. */
export const onColours = (paint) => painters.push(paint);
function wear(on) {
  const before = clear;
  clear = on;
  dress();
  if (before !== on) for (const paint of painters) paint();
}
export function coloursKept() {
  let kept;
  try {
    kept = localStorage.getItem(KEEP);
  } catch {}
  wear(kept === COLOURS[1][2]);
}
export function wearColours(which) {
  wear(which === 1);
  try {
    localStorage.setItem(KEEP, COLOURS[which][2]);
  } catch {}
}

/** The colour of a faction for the styles, which changes by itself. */
export const cloth = (skin) => `var(--pano-${skin})`;
/** Half of how wide the shield of 64 by 72 is at that height, without its edge. */
const half = (y) => {
  if (y < 6 || y > 68) return 0;
  const t = y < 36 ? 0 : (40 - Math.sqrt(1600 - 24 * (y - 36))) / 12;
  return 25.5 - 28 * t * t;
};
/** Lines that go that way, cut where the shield ends. */
function lines(dx, dy, gap = 8.5) {
  let path = "";
  for (let n = -9; n <= 9; n++) {
    const inside = [];
    for (let s = -60; s <= 60; s += 0.5) {
      const x = 32 + dx * s - dy * n * gap,
        y = 34 + dy * s + dx * n * gap;
      if (Math.abs(x - 32) <= half(y)) inside.push([x, y]);
    }
    if (inside.length > 6)
      path += `M${[inside[0], inside.at(-1)].map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}`;
  }
  return path;
}
function dots() {
  let path = "";
  for (let y = 12; y < 66; y += 9)
    for (let x = y % 2 ? 9.5 : 5; x < 60; x += 9)
      if (Math.abs(x - 32) < half(y)) path += `M${x} ${y}h.01`;
  return path;
}
/** The weave of each faction: blue lies down, green leans, red stands up, gold
 * is dotted and black is crossed. */
const WEAVES = [
  lines(1, 0),
  lines(Math.SQRT1_2, Math.SQRT1_2),
  lines(0, 1),
  dots(),
  lines(1, 0) + lines(0, 1),
];
/** Dark over a light cloth, light over a dark one. */
export const inkOf = (faction) =>
  faction === 0 || faction === 3 ? "#1d1a17" : "#efe7d6";
/** The lines of a faction over the cloth of its shield. */
export const weave = (faction) =>
  `<path d="${WEAVES[faction]}" fill="none" stroke="${inkOf(faction)}" stroke-width="${faction === 3 ? 3.6 : 2}" stroke-linecap="round" opacity=".34"/>`;
/** Whether a thread of the weave goes over that cell of the map. */
export function woven(faction, x, y) {
  const [a, b] = [x % 5 === 0, y % 5 === 0];
  return [b, (x - y + 500) % 7 < 2, a, x % 4 < 2 && y % 4 < 2, a || b][faction];
}
/** A small shield with one line of the weave, where no more would be seen. */
export function badge(c, faction, x, y, size = 10) {
  const h = size * 1.15,
    r = x + size,
    [mx, my] = [x + size / 2, y + h * 0.45];
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(r, y);
  c.lineTo(r, y + h * 0.55);
  c.quadraticCurveTo(r, y + h * 0.85, mx, y + h);
  c.quadraticCurveTo(x, y + h * 0.85, x, y + h * 0.55);
  c.closePath();
  c.fillStyle = livery[faction].css;
  c.fill();
  c.strokeStyle = "#14110f";
  c.lineWidth = 1;
  c.stroke();
  c.save();
  c.clip();
  c.beginPath();
  if (faction === 3) c.arc(mx, my, size * 0.2, 0, 7);
  if (faction === 0 || faction === 4) {
    c.moveTo(x, my);
    c.lineTo(r, my);
  }
  if (faction === 2 || faction === 4) {
    c.moveTo(mx, y);
    c.lineTo(mx, y + h);
  }
  if (faction === 1) {
    c.moveTo(x, y);
    c.lineTo(r, y + h * 0.9);
  }
  c.strokeStyle = c.fillStyle = inkOf(faction);
  c.lineWidth = size * 0.2;
  if (faction === 3) c.fill();
  else c.stroke();
  c.restore();
}
/** The same, next to a name in the page. */
export const flag = (faction) =>
  `<svg class="flag" viewBox="0 0 10 11.5" aria-hidden="true"><path d="M.5.5h9v5.8q0 3-4.5 4.7Q.5 9.3.5 6.3Z" style="fill:${cloth(faction)}" stroke="#14110f"/><path d="${["M1 5.2H9", "M1 1L8.4 8.8", "M5 1V10.4", "M5 5.2h.01", "M1 5.2H9M5 1V10.4"][faction]}" stroke="${inkOf(faction)}" stroke-width="${faction === 3 ? 4 : 1.8}" stroke-linecap="${faction === 3 ? "round" : "butt"}"/></svg>`;
