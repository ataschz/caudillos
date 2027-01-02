import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { cartilla } from "./tools/cartilla.mjs";
import { revisionIn } from "./tools/fecha.js";
import { published } from "./src/novedades.js";

const begins = revisionIn();
// With a date and nothing to tell, better not to build at all.
published(begins);
// The site gets files that browsers keep, each one named after what it holds.
// `--mode unico` puts all of it in a single page, to carry around.
export default defineConfig(({ mode }) => ({
  // When it was built, for the workshop panel.
  define: {
    // What it brings is only told once it has a date: see src/novedades.js.
    __REVISION__: JSON.stringify(begins),
    __VERSION__: JSON.stringify(
      new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
    ),
  },
  plugins: [cartilla(), mode === "unico" && viteSingleFile()],
  build: { target: "es2022" },
}));
