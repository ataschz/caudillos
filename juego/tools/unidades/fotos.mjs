// How a battle with units looks on a computer and on a phone, with the painter of
// the game: lancers on horseback and the letters of each unit.
//
//   PUPPETEER=<folder with puppeteer-core> CHROME=<chromium> \
//     node tools/unidades/fotos.mjs [folder] [only this one]
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const out = process.argv[2] ?? join(tmpdir(), "caudillos-unidades");
const only = process.argv[3];
mkdirSync(out, { recursive: true });
const puppeteer = createRequire(
  join(process.env.PUPPETEER ?? process.cwd(), "x.js"),
)("puppeteer-core");
const server = await createServer({
  root: fileURLToPath(new URL("../..", import.meta.url)),
  server: { port: only ? 0 : 5937, strictPort: false },
  logLevel: "error",
  // Only this page is wanted, and not what the others import.
  optimizeDeps: { noDiscovery: true },
});
await server.listen();
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox", "--use-angle=swiftshader", "--ignore-gpu-blocklist"],
});
const rules = readFileSync(
  new URL("../../../reglas/engine.wasm", import.meta.url),
).toString("base64");
const BATTLE = {
  ground: 1280,
  sides: [
    { faction: 2, troops: [6, 6, 4], kinds: { 1: 6, 4: 8, 7: 5 } },
    { faction: 1, troops: [6, 5, 4], kinds: { 2: 6, 9: 7, 11: 5 } },
  ],
};
const SHOTS = [
  ["computadora", 1280, 800, 1, true, 3, 1],
  ["pelea", 1280, 800, 1, true, 12, 2.2],
  ["liviano", 1280, 800, 1, false, 12, 2.2],
  ["celular", 390, 844, 2, true, 12, 1],
];
try {
  await Promise.all(
    SHOTS.filter(([name]) => !only || name === only).map(
      async ([name, width, height, ratio, detail, after, zoom]) => {
        const page = await browser.newPage();
        await page.setViewport({ width, height, deviceScaleFactor: ratio });
        page.on("pageerror", (e) => console.error(name, e.message));
        page.on("requestfailed", (r) => console.error(name, r.url()));
        await page.goto(
          `${server.resolvedUrls.local[0]}tools/unidades/batalla.html`,
        );
        await page.waitForFunction(() => window.start, { timeout: 60000 });
        await page.evaluate(
          (...args) => window.start(...args),
          ...[rules, BATTLE, detail, after, zoom],
        );
        await page.screenshot({ path: join(out, `${name}.png`) });
      },
    ),
  );
  console.log(out);
} finally {
  await browser.close();
  await server.close();
}
