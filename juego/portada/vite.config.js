// The landing: plain pages without the engine nor the drawing of the game. Its
// styles travel inside each page, so a phone paints with the first answer.
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { defineConfig } from "vite";
import { published } from "../src/novedades.js";
import { revisionIn } from "../tools/fecha.js";
import { BEFORE } from "./historia.js";
import { changelog, latest } from "./cambios.js";
import { library } from "./cartilla.js";

/** What is written but not in the game yet. Turn it on the day it ships. */
const LIVE = { tierras: true };

const at = (path) => fileURLToPath(new URL(path, import.meta.url)),
  updates = [...published(revisionIn()), ...BEFORE],
  parts = {
    cambios: () => changelog(updates),
    ultimo: () => latest(updates),
  };
const attribute = (tag, name) =>
  new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1] ?? "";
/** <foto nombre anchos tam alt [primera]>: a picture in both formats and all
 * its widths. Only the first one of the page does not wait to be near. */
async function photo(tag) {
  const name = attribute(tag, "nombre"),
    widths = attribute(tag, "anchos").split(","),
    first = /\bprimera\b/.test(tag),
    file = (width, kind) => `./img/${name}-${width}.${kind}`,
    set = (kind) => widths.map((w) => `${file(w, kind)} ${w}w`).join(", "),
    sizes = `sizes="${attribute(tag, "tam")}"`,
    size = await sharp(at(file(widths.at(-1), "webp"))).metadata();
  return `<picture><source type="image/avif" srcset="${set("avif")}" ${sizes}><img src="${file(widths[0], "webp")}" srcset="${set("webp")}" ${sizes} width="${size.width}" height="${size.height}" alt="${attribute(tag, "alt")}" ${first ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
}
/** <pelicula nombre tam alt>: the same, and a clip that covers it once it
 * moves. The still picture is all there is until then, or without JavaScript. */
const film = async (tag) =>
  `<div class="clip">${await photo(tag.replace("nombre=", 'anchos="720,1280" nombre='))}<video src="./img/${attribute(tag, "nombre")}.mp4" muted loop playsinline preload="none" aria-hidden="true" hidden></video></div>`;
async function swap(html, pattern, make) {
  const found = await Promise.all((html.match(pattern) ?? []).map(make));
  return html.replace(pattern, () => found.shift());
}
const pages = {
  name: "portada",
  transformIndexHtml: {
    order: "pre",
    async handler(html) {
      html = html
        .replace(/<!--si (\w+)-->([^]*?)<!--fin-->/g, (_, name, body) =>
          LIVE[name] ? body : "",
        )
        .replace(/<!--poner (\w+)-->/g, (_, name) => parts[name]());
      html = await swap(html, /<foto\b[^>]*><\/foto>/g, photo);
      return swap(html, /<pelicula\b[^>]*><\/pelicula>/g, film);
    },
  },
};
const inside = {
  name: "estilos-adentro",
  enforce: "post",
  generateBundle(_, bundle) {
    const files = Object.values(bundle);
    for (const page of files.filter((f) => f.fileName.endsWith(".html")))
      page.source = page.source.replace(
        /<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/g,
        (_, name) => `<style>${bundle[name].source}</style>`,
      );
    for (const f of files)
      if (f.fileName.endsWith(".css")) delete bundle[f.fileName];
  },
};

export default defineConfig({
  root: at("."),
  publicDir: at("../public"),
  plugins: [pages, inside, library()],
  build: {
    target: "es2020",
    outDir: at("../dist/portada"),
    emptyOutDir: true,
    copyPublicDir: false,
    // Small pictures stay as files too: a page must not grow with them.
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: "index novedades cartilla sin-conexion"
        .split(" ")
        .map((name) => at(`${name}.html`)),
    },
  },
});
