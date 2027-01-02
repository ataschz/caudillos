import { readFileSync } from "node:fs";
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";
import { cartilla } from "../juego/tools/cartilla.mjs";

/** The main file of the game, whose name changes with every version. Every page
 * that is open says which one it has: see juego/src/version.js. */
const MAIN = /<script[^>]+src="\/assets\/([^"]+)\.js"/;
function page() {
  try {
    const html = readFileSync(
      new URL("public/jugar.html", import.meta.url),
      "utf8"
    );
    return MAIN.exec(html)?.[1] ?? "";
  } catch {
    // Without the game there is nothing to compare.
    return "";
  }
}

/** What the public pages of the Cartilla share: juego/portada/cartilla.js leaves
 * it there. */
function sheet() {
  try {
    return readFileSync(
      new URL("../juego/dist/hoja.html", import.meta.url),
      "utf8"
    );
  } catch {
    return "";
  }
}

export default defineConfig({
  define: { __PAGE__: JSON.stringify(page()) },
  plugins: [
    cartilla({ sheet: sheet() }),
    cloudflare({ viteEnvironment: { name: "ssr" } }),
  ],
});
