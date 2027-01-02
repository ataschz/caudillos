// Only game assets belong to this Worker.
import {
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { HOME, rules } from "./cabeceras.js";

const at = (path) => new URL(`../${path}`, import.meta.url);
rmSync(at("public"), { recursive: true, force: true });
mkdirSync(at("public"), { recursive: true });
// The first thing anybody sees tells about the game, which is a step further.
cpSync(at("../juego/dist/portada"), at("public"), { recursive: true });
cpSync(at("../juego/dist/index.html"), at("public/jugar.html"));
cpSync(at("../juego/dist/assets"), at("public/assets"), { recursive: true });
cpSync(at("../juego/public/caudillos"), at("public/caudillos"), {
  recursive: true,
});
for (const file of [
  "avisos.js",
  "favicon.ico",
  "manifest.webmanifest",
  "privacidad.html",
  "mapa.html",
  "robots.txt",
  "sitemap.xml",
]) {
  cpSync(at(`../juego/public/${file}`), at(`public/${file}`));
}
// Each page of the Cartilla that can be read today, for whoever looks it up.
const leaves = readdirSync(at("public/cartilla"))
  .filter(
    (name) =>
      !readFileSync(at(`public/cartilla/${name}`), "utf8").includes("noindex")
  )
  .map((name) => `cartilla/${name.replace(".html", "")}`);
writeFileSync(
  at("public/sitemap.xml"),
  readFileSync(at("public/sitemap.xml"), "utf8").replace(
    "</urlset>",
    `${["cartilla", ...leaves]
      .map((path) => `  <url><loc>https://${HOME}/${path}</loc></url>\n`)
      .join("")}</urlset>`
  )
);
const pages = readdirSync(at("public"))
  .filter((name) => name.endsWith(".html"))
  .map((name) => readFileSync(at(`public/${name}`), "utf8"));
writeFileSync(at("public/_headers"), rules(pages));
