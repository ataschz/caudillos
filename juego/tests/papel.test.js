// The interface of 1810: that what is written on it can be read.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import sharp from "sharp";

const css = readFileSync("src/papel.css", "utf8"),
  night = readFileSync("src/noche.css", "utf8");
/** The colours that a block of a sheet gives to the names. */
const inks = (start, sheet = css) => {
  const from = sheet.indexOf(start);
  assert.ok(from > 0, start);
  const block = sheet.slice(from, sheet.indexOf("}", from));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value,
    ]),
  );
};
const day = inks(":root {"),
  // The first one is where the search starts, so it has no name before it.
  paper = { hueso: "var(--tintero)", ...inks("  --apagado: var(--sepia);") };
/** By day and by candlelight: the sheet, the names of both and its far tone. */
const PAPERS = [
  ["hoja", day, paper, 0.02],
  [
    "hoja-noche",
    { ...day, ...inks(":root[data-noche] {", night) },
    { ...paper, ...inks("  --tinta: #1d130b;", night) },
    0.98,
  ],
];
const solid = (value, base) => {
  const named = value.match(/^var\(--([\w-]+)\)$/);
  return named ? base[named[1]] : value;
};
const light = (r, g, b) =>
  [r, g, b]
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const hex = (colour) =>
  light(...[1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)));
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const TEXT = [
  "hueso",
  "apagado",
  "suave",
  "aviso",
  "falta",
  "oro",
  "bien",
  "amigo",
];

for (const [sheet, base, names, far] of PAPERS)
  test(`every ink can be read on ${sheet}, also on its stains`, async () => {
    const { data, info } = await sharp(`art/hud-${sheet}.webp`)
      .raw()
      .toBuffer({ resolveWithObject: true });
    // The edge has nothing written on it.
    const EDGE = 42,
      tones = [];
    for (let y = EDGE; y < info.height - EDGE; y++)
      for (let x = EDGE; x < info.width - EDGE; x++) {
        const i = (y * info.width + x) * info.channels;
        tones.push(light(data[i], data[i + 1], data[i + 2]));
      }
    tones.sort((a, b) => a - b);
    const tone = tones[Math.floor(tones.length * far)];
    for (const name of TEXT)
      assert.ok(
        contrast(hex(solid(names[name], base)), tone) >= 4.5,
        `--${name} on ${sheet}`,
      );
    // The pencil is for the empty fields, which stand out from the paper, and
    // the laurel is a drawing.
    for (const [name, least] of [
      ["reloj", 4.5],
      ["lapiz", 4],
      ["laurel", 3],
    ])
      assert.ok(
        contrast(hex(base[name]), tone) >= least,
        `--${name} on ${sheet}`,
      );
  });

test("the night changes every tone that the day gives to the paper", () => {
  const names = inks(":root[data-noche] {", night);
  // Leather, thread and wax are the same, and so is what is written on them.
  for (const name of Object.keys(day).filter(
    (name) =>
      !/^(texto|cifras|marfil|filete|cuero|costura|puntada|lacre.*)$/.test(
        name,
      ),
  ))
    assert.ok(names[name], `--${name}`);
});

test("what is written on leather can be read, also where it shines", async () => {
  const { data, info } = await sharp("art/hud-cuero.webp")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const tones = [];
  for (let i = 0; i < data.length; i += info.channels)
    tones.push(light(data[i], data[i + 1], data[i + 2]));
  tones.sort((a, b) => a - b);
  const tone = tones[Math.floor(tones.length * 0.98)],
    leather = inks("  --hueso: var(--marfil);\n");
  for (const name of ["apagado", "sobre", "aviso", "falta"])
    assert.ok(contrast(hex(leather[name]), tone) >= 4.5, `--${name}`);
  assert.ok(contrast(hex(day.marfil), tone) >= 7, "--marfil");
});

test("and on the red of an attack", () => {
  const alarm = inks(".alarm:not(.event) {");
  for (const name of TEXT)
    assert.ok(contrast(hex(alarm[name]), hex("#4c1f18")) >= 4.5, `--${name}`);
});

test("the first interface can be read, and so can the far colours", () => {
  const first = inks(":root {", readFileSync("src/style.css", "utf8")),
    colours = readFileSync("src/colores.css", "utf8"),
    far = inks(":root[data-distintos] {", colours),
    dark = inks(":root[data-distintos][data-noche] {", colours);
  for (const base of ["tinta", "panel", "hueco", "alto"])
    for (const [names, where] of [
      [first, "style"],
      [{ ...first, ...far }, "colores"],
    ])
      for (const name of TEXT)
        assert.ok(
          contrast(hex(names[name]), hex(first[base])) >= 4.5,
          `--${name} on --${base}, ${where}`,
        );
  // On paper what goes well is written in blue ink.
  assert.ok(contrast(hex(far.hierba), hex(day.fondo)) >= 4.5);
  assert.ok(contrast(hex(dark.hierba), hex(PAPERS[1][1].fondo)) >= 4.5);
  // And on the red of an attack.
  const alarm = inks("[data-distintos] .alarm", colours);
  assert.ok(contrast(hex(alarm.bien), hex("#4c1f18")) >= 4.5);
});

test("the textures are there and weigh little", () => {
  const files = new Set(
    [...(css + night).matchAll(/art\/(hud-[\w-]+\.webp)/g)].map(
      ([, name]) => name,
    ),
  );
  let bytes = 0;
  for (const name of files) {
    assert.ok(existsSync(`art/${name}`), name);
    bytes += readFileSync(`art/${name}`).length;
  }
  assert.ok(files.size >= 10);
  // Nobody takes both papers.
  assert.ok(bytes < 100_000, `${bytes} bytes`);
});

test("the lists can be read when they open", () => {
  const rule = (sheet, start) =>
    sheet.slice(sheet.indexOf(start)).split("}", 1)[0];
  const drop = rule(css, "\noption {");
  assert.match(drop, /background: var\(--fondo\);\s+color: var\(--tintero\);/);
  for (const [sheet, base] of PAPERS)
    for (const ink of ["tintero", "sepia"])
      assert.ok(contrast(hex(base[ink]), hex(base.fondo)) >= 4.5, sheet + ink);
  // On a phone the name of the town is written on paper, and its list is not.
  const own = rule(readFileSync("src/style.css", "utf8"), "\n#r-town option {");
  assert.match(own, /background: var\(--panel\);\s+color: var\(--hueso\);/);
});
