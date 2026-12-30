// Every flag of the buildings from as close as the game lets, painted by the
// real shader: still, and in three moments of a strong wind.
//
//   PUPPETEER=<folder with puppeteer-core> CHROME=<chromium> \
//     node tools/banderas-prueba.mjs [folder]
//
// Leaves computadora.png, celular.png and lejos.png in the folder. Look at the
// edges of the cloth and at what is behind it.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { createServer } from "vite";

const out = process.argv[2] ?? join(tmpdir(), "caudillos-banderas");
mkdirSync(out, { recursive: true });
const puppeteer = createRequire(
  join(process.env.PUPPETEER ?? process.cwd(), "x.js"),
)("puppeteer-core");
const server = await createServer({
  root: fileURLToPath(new URL("..", import.meta.url)),
  server: { port: 5931 },
  logLevel: "error",
});
await server.listen();
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox", "--use-angle=swiftshader", "--ignore-gpu-blocklist"],
});
// Pixels per unit: zoom at its most on each screen, and a town seen whole.
const SHOTS = [
  ["computadora", 142, 320, true],
  ["celular", 44, 100, true],
  ["lejos", 21, 48, false],
];
const WINDS = [
  { force: 0 },
  { force: 1 },
  { force: 1, later: 0.35 },
  { force: 1, later: 0.7 },
];
try {
  await Promise.all(
    SHOTS.map(async ([name, unit, side, detail]) => {
      const page = await browser.newPage();
      page.on("pageerror", (e) => console.error(e.message));
      await page.goto("http://localhost:5931/tools/banderas-prueba.html");
      await page.waitForFunction(() => window.start);
      await page.evaluate((d) => window.start(d), detail);
      const flags = await page.evaluate(() => window.flags),
        cell = 320,
        parts = [];
      for (const [row, flag] of flags.entries())
        for (const [i, wind] of WINDS.entries()) {
          const url = await page.evaluate((f, o) => window.show(f, o), flag, {
              unit,
              side,
              faction: row % 5,
              ...wind,
            }),
            left = ((row % 2) * WINDS.length + i) * cell;
          parts.push({
            input: await sharp(Buffer.from(url.split(",")[1], "base64"))
              .resize(cell, cell)
              .toBuffer(),
            left,
            top: Math.floor(row / 2) * cell,
          });
        }
      await sharp({
        create: {
          width: cell * WINDS.length * 2,
          height: cell * Math.ceil(flags.length / 2),
          channels: 3,
          background: "#222",
        },
      })
        .composite(parts)
        .png()
        .toFile(join(out, `${name}.png`));
      await page.close();
    }),
  );
} finally {
  await browser.close();
  await server.close();
}
console.log(out);
