// The public Cartilla as it would be published from this folder, without a
// network: for the tests and for ensayo.js, which read it as the bot does.
import { readFileSync } from "node:fs";
import { rulebook } from "../juego/src/game.js";
import { site as built, worlds } from "../juego/portada/cartilla.js";
import { dayIn } from "../juego/portada/dias.js";
import { latePage, news } from "../juego/portada/imprenta.js";
import { clean, GROUPS } from "../juego/tools/cartilla.mjs";
import { HOME } from "./bot/cartilla.js";

const template = readFileSync(
  new URL("../juego/portada/cartilla.html", import.meta.url),
  "utf8",
);
const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../reglas/engine.wasm", import.meta.url)),
  ),
);
/** Like fetch, but it only knows those pages, and what the server adds to them
 * as the days go by: see servidor/src/cartilla.ts. Unless told otherwise, all
 * the rules of the revision count. */
export function site({
  clock = Date.now,
  pages = clean(),
  places = worlds(),
  stage = () => "abierta",
} = {}) {
  const files = new Map();
  const keep = (text) => {
    files.set("/assets/cartilla-0.json", text);
    return "/assets/cartilla-0.json";
  };
  for (const [name, html] of built(template, keep, {
    all: pages,
    places,
    rule,
    stage: "no",
  }))
    files.set(`/${name.replace(".html", "")}`, html);
  const answer = (path) => {
    const now = clock(),
      open = places.filter((w) => w.since <= now),
      on = { groups: GROUPS, pages, places: open, rule, stage: stage() },
      day = (w) => dayIn({ ...w, long: rule(73) }, now),
      { pathname, searchParams } = new URL(path, HOME);
    if (pathname === "/api/dominios/cartilla") {
      if (searchParams.get("ver") === "rige")
        return Response.json({ estado: stage() });
      const world = open.find((w) => w.id === searchParams.get("mundo")),
        want = searchParams.get("ver"),
        page = searchParams.get("pagina") ?? "";
      const text = world && news(on, day(world), { page, want });
      return new Response(text || null, { status: text ? 200 : 204 });
    }
    const text =
      files.get(path) ||
      latePage(template, on, open.map(day), pathname.split("/")[2]);
    return new Response(text || "", { status: text ? 200 : 404 });
  };
  return async (url) =>
    url.startsWith(HOME)
      ? answer(url.slice(HOME.length))
      : new Response("", { status: 404 });
}
