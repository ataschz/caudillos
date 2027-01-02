// The public Cartilla as it would be published from this folder, without a
// network: for the tests and for ensayo.js, which read it as the bot does.
import { readFileSync } from "node:fs";
import { dressed, leaves } from "../juego/portada/cartilla.js";
import { HOME } from "./bot/cartilla.js";

const template = readFileSync(
  new URL("../juego/portada/cartilla.html", import.meta.url),
  "utf8",
);
/** Like fetch, but it only knows those pages. `with` is for leaves(). */
export function site(more) {
  const files = new Map(),
    all = leaves(more);
  const keep = (text, kind) => {
    const path = `/assets/cartilla-${files.size}.${kind}`;
    files.set(path, text);
    return path;
  };
  for (const leaf of all.pages)
    files.set(leaf.path, dressed(template, leaf, all, keep));
  return async (url) => {
    const text = url.startsWith(HOME) && files.get(url.slice(HOME.length));
    return new Response(text || "", { status: text ? 200 : 404 });
  };
}
