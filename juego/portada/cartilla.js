// The Cartilla for whoever has no game open: a page at /cartilla and one for
// each of docs/cartilla, written when the site is built, with the numbers that
// the rules give at that moment. They only know the rules, never a player.
//
// What begins later in the season is not in them, nor in any other file of the
// site. Only the server has it, and it gives nothing of it, nor says that it
// exists, before its day: see servidor/src/cartilla.ts.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { bound, clean, constant, GROUPS, sealed } from "../tools/cartilla.mjs";
import { dressed, printed } from "./imprenta.js";

const at = (path) => new URL(path, import.meta.url);
/** Where the server finds the page that they all share. It is not published. */
const SHEET = at("../dist/hoja.html");

/** The worlds that there are, or that have a date. */
export function worlds(
  settings = readFileSync(at("../../servidor/wrangler.jsonc"), "utf8"),
) {
  const double = Date.parse(
    /"DOMINIOS_DOBLE":\s*"([^"]*)"/.exec(settings)?.[1] ?? "",
  );
  const DAY = constant("servidor/mundos", "DAY"),
    rest = constant("servidor/mundos", "REST") / DAY;
  return [
    {
      id: "uno",
      name: "Mundo 1",
      pace: 1,
      since: constant("servidor/mundos", "FIRST_MAY"),
    },
    ...(double
      ? [{ id: "doble", name: "Mundo 2", pace: 2, since: double }]
      : []),
  ].map((w) => ({ ...w, rest }));
}

/** How far the revision is known to have got when the site is built, by the date
 * of the settings. After that, whoever reads asks the server. */
export function stageAt(
  settings = readFileSync(at("../../servidor/wrangler.jsonc"), "utf8"),
  now = Date.now(),
) {
  const date = Date.parse(
    /"DOMINIOS_REVISION":\s*"([^"]*)"/.exec(settings)?.[1] ?? "",
  );
  return date <= now ? "rige" : "no";
}

/** Everything to publish, by the name of its file. `keep` puts one in the site
 * and says where it is. */
export function site(
  template,
  keep,
  {
    all = clean(),
    places = worlds(),
    rule = rulebook(
      new WebAssembly.Module(readFileSync(at("../../reglas/engine.wasm"))),
    ),
    stage = stageAt(),
  } = {},
) {
  const { leaves, search } = printed({
      groups: GROUPS,
      pages: bound(all),
      places,
      rule,
      stage,
    }),
    on = {
      file: keep(search),
      more: sealed(all),
      // How long a season is, for whoever counts its days.
      places: places.map((w) => ({ ...w, long: rule(73) })),
    };
  return leaves.map((leaf) => [
    `${leaf.path.slice(1)}.html`,
    dressed(template, leaf, on),
  ]);
}

/** For Vite: fills cartilla.html, once its styles are inside. */
export const library = () => ({
  name: "cartilla-publica",
  enforce: "post",
  generateBundle(_, bundle) {
    const template = bundle["cartilla.html"].source;
    delete bundle["cartilla.html"];
    const keep = (source) =>
      `/${this.getFileName(this.emitFile({ type: "asset", name: "cartilla.json", source }))}`;
    for (const [fileName, source] of site(template, keep))
      this.emitFile({ type: "asset", fileName, source });
    mkdirSync(at("../dist/"), { recursive: true });
    writeFileSync(SHEET, template);
  },
});
