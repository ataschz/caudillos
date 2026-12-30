// The colours of the factions and of the notices, for every eye. How each kind
// of colour blindness sees them is taken from Machado, Oliveira and Fernandes
// (2009), at its strongest, and how far apart they are is CIEDE2000.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  CLOTHS,
  coloursKept,
  isClear,
  livery,
  onColours,
  wearColours,
  weave,
  woven,
} from "../src/pano.js";

const EYES = {
  all: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};
const line = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
  hex = (css) =>
    [1, 3, 5].map((i) => line(parseInt(css.slice(i, i + 2), 16) / 255));
/** A colour in CIELAB, as that eye sees it. */
function seen(rgb, eye) {
  const [r, g, b] = EYES[eye].map((row) =>
    Math.min(
      1,
      Math.max(
        0,
        row.reduce((sum, k, i) => sum + k * rgb[i], 0),
      ),
    ),
  );
  const [x, y, z] = [
    (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047,
    0.2126729 * r + 0.7151522 * g + 0.072175 * b,
    (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883,
  ].map((t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116));
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** CIEDE2000. */
function apart([l1, a1, b1], [l2, a2, b2]) {
  const D = Math.PI / 180,
    mean = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2,
    g = 1.5 - 0.5 * Math.sqrt(mean ** 7 / (mean ** 7 + 25 ** 7)),
    [c1, c2] = [Math.hypot(a1 * g, b1), Math.hypot(a2 * g, b2)],
    turn = (a, b) => (Math.atan2(b, a) / D + 360) % 360,
    [h1, h2] = [turn(a1 * g, b1), turn(a2 * g, b2)];
  let dh = c1 * c2 ? h2 - h1 : 0,
    h = h1 + h2;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  if (c1 * c2) {
    if (Math.abs(h1 - h2) > 180) h += h < 360 ? 360 : -360;
    h /= 2;
  }
  const l = (l1 + l2) / 2 - 50,
    c = (c1 + c2) / 2,
    cos = (k, less) => Math.cos((k * h - less) * D),
    t =
      1 -
      0.17 * cos(1, 30) +
      0.24 * cos(2, 0) +
      0.32 * cos(3, -6) -
      0.2 * cos(4, 63),
    dl = (l2 - l1) / (1 + (0.015 * l * l) / Math.sqrt(20 + l * l)),
    dc = (c2 - c1) / (1 + 0.045 * c),
    ds =
      (2 * Math.sqrt(c1 * c2) * Math.sin((dh / 2) * D)) / (1 + 0.015 * c * t),
    twist =
      -Math.sin(60 * Math.exp(-(((h - 275) / 25) ** 2)) * D) *
      2 *
      Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7));
  return Math.sqrt(dl * dl + dc * dc + ds * ds + twist * dc * ds);
}
const NAMES = [
  "Unitarios",
  "Liga",
  "bonaerenses",
  "Litoral",
  "Interior",
  "marfil",
  "Imperio",
  "sin caudillo",
];
/** The two that are most alike, for the eye that confuses them most. */
function closest(colours) {
  let worst = [Infinity];
  for (const eye of Object.keys(EYES)) {
    const all = colours.map((c) => seen(c, eye));
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        const far = apart(all[i], all[j]);
        if (far < worst[0]) worst = [far, `${NAMES[i]} y ${NAMES[j]}, ${eye}`];
      }
  }
  return worst;
}

test("the measure is that of the published pairs", () => {
  for (const [a, b, far] of [
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
    [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
  ])
    assert.ok(Math.abs(apart(a, b) - far) < 1e-3, `${apart(a, b)} ${far}`);
});

test("no two factions look alike to any eye with the far colours", () => {
  const [far, who] = closest(CLOTHS[1].map(([css]) => hex(css)));
  assert.ok(far >= 15, `${who}: ${far.toFixed(1)}`);
  // The common ones do: that is why there are others.
  assert.ok(closest(CLOTHS[0].map(([css]) => hex(css)))[0] < 10);
});

test("nor do they on the cloth of the sprites", () => {
  // The tint multiplies a neutral cloth, which is of this colour.
  const plain = [0.92, 0.87, 0.8],
    [far, who] = closest(
      CLOTHS[1].map(([, tint]) =>
        tint.map((v, k) => line(Math.min(1, v * plain[k]))),
      ),
    );
  assert.ok(far >= 12, `${who}: ${far.toFixed(1)}`);
});

test("a rich place that nobody works is not of any faction", () => {
  const map = readFileSync("src/mapa.js", "utf8"),
    free = hex(map.match(/FREE = "(#\w+)"/)[1]);
  for (const eye of Object.keys(EYES))
    for (const [n, [css]] of CLOTHS[1].entries()) {
      const far = apart(seen(free, eye), seen(hex(css), eye));
      assert.ok(far >= 12, `${NAMES[n]}, ${eye}: ${far.toFixed(1)}`);
    }
});

test("what goes well is not taken for what is missing", () => {
  const css = readFileSync("src/colores.css", "utf8"),
    paper = readFileSync("src/papel.css", "utf8"),
    night = readFileSync("src/noche.css", "utf8"),
    first = readFileSync("src/style.css", "utf8"),
    of = (sheet, name, from = "") =>
      hex(
        sheet
          .slice(sheet.indexOf(from))
          .match(new RegExp(`--${name}: (#\\w{6})`))[1],
      );
  for (const [good, ...bad] of [
    [of(css, "bien"), of(css, "falta"), of(first, "aviso")],
    [
      of(css, "hierba"),
      of(paper, "punzo"),
      of(paper, "aviso", "  --apagado: var(--sepia);"),
    ],
    [
      of(css, "hierba", "[data-distintos][data-noche]"),
      of(night, "punzo"),
      of(night, "aviso"),
    ],
    [
      of(css, "bien", ".alarm"),
      of(paper, "falta", ".alarm:not(.event) {"),
      of(paper, "aviso", ".alarm:not(.event) {"),
    ],
  ])
    for (const eye of Object.keys(EYES))
      for (const [n, other] of bad.entries()) {
        const far = apart(seen(good, eye), seen(other, eye));
        assert.ok(far >= 15, `${n}, ${eye}: ${far.toFixed(1)}`);
      }
});

test("each faction has a weave of its own, also on the map", () => {
  const all = [0, 1, 2, 3, 4];
  assert.equal(
    new Set(all.map((f) => weave(f).match(/ d="(.*?)"/)[1])).size,
    5,
  );
  const cells = all.map((f) => {
    let drawn = "";
    for (let y = 0; y < 35; y++)
      for (let x = 0; x < 35; x++) drawn += woven(f, x, y) ? 1 : 0;
    return drawn;
  });
  assert.equal(new Set(cells).size, 5);
  // Threads, and not a stain.
  for (const drawn of cells) {
    const share = drawn.replaceAll("0", "").length / drawn.length;
    assert.ok(share > 0.1 && share < 0.45, `${share}`);
  }
});

test("a battle that is going on changes its colours without starting again", () => {
  const kept = new Map();
  globalThis.localStorage = {
    getItem: (name) => kept.get(name) ?? null,
    setItem: (name, value) => kept.set(name, value),
  };
  coloursKept();
  assert.equal(isClear(), false, "off unless it is chosen");
  // As the town keeps it, and as the sprites take it on every picture.
  const { tint } = livery[2],
    before = [...tint];
  let painted = 0;
  onColours(() => painted++);
  wearColours(1);
  assert.equal(livery[2].tint, tint);
  assert.notDeepEqual(tint, before);
  assert.equal(livery[2].css, CLOTHS[1][2][0]);
  assert.equal(painted, 1);
  coloursKept();
  assert.equal(isClear(), true, "it is kept for the next time");
  assert.equal(painted, 1);
  wearColours(0);
  assert.deepEqual(tint, before);
  assert.equal(painted, 2);
  kept.set("caudillos-colores", "violeta");
  coloursKept();
  assert.equal(isClear(), false);
  globalThis.localStorage = {
    getItem() {
      throw new Error("no");
    },
    setItem() {
      throw new Error("no");
    },
  };
  coloursKept();
  wearColours(1);
  assert.equal(isClear(), true, "a browser that keeps nothing also changes");
});
