import { GROUPS, PAGES, SHEET } from "virtual:cartilla-entera";
import { latePage, news } from "../../juego/portada/imprenta.js";
import type { Bindings } from "./cuentas";
import { rule } from "./motor";
import { isOpen, type Realm, seasons } from "./mundos";
import { stageOf } from "./revision";

// The part of the Cartilla that begins during a season. Neither the game nor the
// site have it, because whatever they carry can be read. It is only here, and it
// comes out when its day arrives in a world that is open. Until then it answers
// what it would say of a page that does not exist. Nobody has to have an
// account, and no world is asked: the day comes from the clock.

const DAY = 86_400_000;
/** So that a page does not ask twice, and nobody waits long for a new one. */
const KEPT = "public, max-age=60";

const dayIn = ({ haste, starts }: Realm, now: number) =>
  starts === null ? 0 : ((now - starts) * haste) / DAY;
const opened = (env: Bindings, now: number) =>
  seasons(env, now)
    .map((all) => all.at(-1) as Realm)
    .filter((realm) => isOpen(realm, now));
const book = (realms: Realm[], stage: ReturnType<typeof stageOf>) => ({
  groups: GROUPS,
  pages: PAGES,
  places: realms.map(({ haste, id, name, opens }) => ({
    id,
    name,
    pace: haste,
    since: opens,
  })),
  rule,
  stage,
});

/** /api/dominios/cartilla?mundo=uno&ver=hojas, for the game, or ver=hoja, with
 * its pagina, and ver=buscar, for the public pages. With ver=rige, and no world,
 * whether the rules of the revision count already: never when they will. */
export function leaflet({ searchParams }: URL, env: Bindings): Response {
  const now = Date.now();
  const want = searchParams.get("ver") ?? "";
  if (want === "rige") {
    return Response.json(
      { estado: stageOf(env, now) },
      {
        headers: {
          "Cache-Control": KEPT,
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  }
  const realms = opened(env, now);
  const realm = realms.find(({ id }) => id === searchParams.get("mundo"));
  const text =
    realm &&
    news(book(realms, stageOf(env, now)), dayIn(realm, now), {
      page: searchParams.get("pagina") ?? "",
      want,
    });
  return new Response(text || null, {
    headers: {
      "Cache-Control": KEPT,
      "Content-Type":
        want === "hoja"
          ? "text/html; charset=utf-8"
          : "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
    status: text ? 200 : 204,
  });
}

const LEAF = /^\/cartilla\/([\w-]+)\/?$/;
/** The page of an address that has no file, or nothing if it is not one that
 * had to wait, or still has to. */
export function arrivedPage(pathname: string, env: Bindings): string | null {
  const id = LEAF.exec(pathname)?.[1];
  if (!(id && PAGES.length)) {
    return null;
  }
  const now = Date.now();
  const realms = opened(env, now);
  return latePage(
    SHEET,
    book(realms, stageOf(env, now)),
    realms.map((realm) => dayIn(realm, now)),
    id
  );
}
