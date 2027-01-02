import type { ExecutionContext, Fetcher } from "@cloudflare/workers-types";
import { forgetAudit } from "./auditoria";
import { keepers } from "./avisos";
import { arrivedPage, leaflet } from "./cartilla";
import { chat } from "./charla";
import { emptyOld, freeTowns, keepCopy } from "./copias";
import { forgetCodes } from "./correo";
import { accounts, type Bindings, ORIGIN, tellSuspended } from "./cuentas";
import { sweep } from "./google";
import { countGuests } from "./invitaciones";
import { notice } from "./lazos";
import { forgetSamples, stumble } from "./metricas";
import { world } from "./mundo";
import { forgetNotes } from "./recados";
import { PANEL } from "./roles";
import { forgetSanctions } from "./sanciones";
import { opened, remember } from "./temporadas";
import { forgetRemovals, removals } from "./traslado";
import { compare, forgetOld } from "./vigia";

// biome-ignore lint/performance/noBarrelFile: Cloudflare finds these classes here.
export { Batalla } from "./batalla";
export { Charla } from "./charla";
export { Mundo } from "./mundo";
export { Sala } from "./sala";
export { Vigia } from "./vigia";

type Site = Bindings & { ASSETS: Fetcher };

/** Where the pages were while the game lived in ataschz.me. */
const MOVED = new Map([["/dominios", "/"]]);

const PLAYS = /(?:^|;\s*)caudillos-juega=1(?:;|$)/;
/** The same address holds the page that tells about the game and the game. It
 * is the game for whoever has a session in this browser, was invited to a duel
 * or is back from Google, and /login is always the game, which asks who it is.
 * Safari forgets what a page writes after seven days, so the mark is written
 * again from here. */
async function home(request: Request, env: Site, url: URL) {
  const plays = PLAYS.test(request.headers.get("cookie") ?? "");
  const asked = url.searchParams.has("sala") || url.searchParams.has("google");
  const tells =
    url.pathname === "/portada" ||
    !(plays || asked || url.pathname === "/login");
  const answer = await env.ASSETS.fetch(`${ORIGIN}/${tells ? "" : "jugar"}`, {
    headers: [...request.headers],
  });
  const told = new Response(answer.body as BodyInit | null, {
    headers: [...answer.headers] as [string, string][],
    status: answer.status,
  });
  told.headers.append("Vary", "Cookie");
  if (plays) {
    told.headers.append(
      "Set-Cookie",
      "caudillos-juega=1; Max-Age=1209600; Path=/; SameSite=Lax; Secure"
    );
  }
  return told;
}

/** What is missing is never kept: during a deploy a file may take some seconds
 * to arrive, and the rules of _headers would keep its absence for a year. */
async function file(request: Request, env: Site) {
  const answer = await env.ASSETS.fetch(request.url, {
    headers: [...request.headers],
  });
  if (answer.status !== 404) {
    return answer;
  }
  const late = arrivedPage(new URL(request.url).pathname, env);
  if (late) {
    // With the same headers as the ones that were always there.
    const cover = await env.ASSETS.fetch(`${ORIGIN}/cartilla`);
    const page = new Response(late, {
      headers: [...cover.headers] as [string, string][],
    });
    page.headers.delete("ETag");
    page.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
    return page;
  }
  const missing = new Response(answer.body as BodyInit | null, {
    headers: [...answer.headers] as [string, string][],
    status: 404,
  });
  missing.headers.set("Cache-Control", "no-store");
  return missing;
}

/** Everything else has its moment, but a store fills up little by little. */
const OFTEN = "*/10 * * * *";
async function lookAtStores(env: Site) {
  const ids = await keepers(env);
  if (ids.length) {
    for (const realm of await opened(env)) {
      await world(env, "galpones", { ids }, realm);
    }
  }
}

export default {
  fetch(request: Request, env: Site, ctx: ExecutionContext) {
    const url = new URL(request.url);
    const { hostname, origin, pathname, search } = url;
    if (
      ["/panel", "/panel/", "/panel.html", "/dominios/panel"].includes(pathname)
    ) {
      return Response.redirect(`${PANEL}/`, 302);
    }
    const place = MOVED.get(pathname);
    // Neither www nor plain http may talk to the server.
    if (place || (origin !== ORIGIN && hostname.endsWith("caudillos.xyz"))) {
      return Response.redirect(ORIGIN + (place ?? pathname) + search, 301);
    }
    if (pathname === "/api/dominios/cartilla") {
      return leaflet(url, env);
    }
    if (pathname.startsWith("/api/dominios/")) {
      return accounts(request, env, ctx);
    }
    // Where signing in was before.
    if (pathname === "/jugar") {
      return Response.redirect(`${ORIGIN}/login${search}`, 302);
    }
    if (pathname === "/" || pathname === "/login" || pathname === "/portada") {
      return home(request, env, url);
    }
    return file(request, env);
  },
  scheduled(event: { cron: string }, env: Site, ctx: ExecutionContext) {
    if (event.cron === OFTEN) {
      ctx.waitUntil(
        lookAtStores(env).catch((cause) =>
          stumble(env.DOMINIOS_DB, `Galpones: ${cause}`)
        )
      );
      ctx.waitUntil(
        removals(env).catch((cause) =>
          stumble(env.DOMINIOS_DB, `Traslados: ${cause}`)
        )
      );
      return;
    }
    // The copy comes first, in case something is freed by mistake.
    ctx.waitUntil(
      keepCopy(env)
        .then(() => freeTowns(env))
        .then(() => emptyOld(env))
    );
    ctx.waitUntil(
      remember(env).catch((cause) =>
        stumble(env.DOMINIOS_DB, `Recuerdos: ${cause}`)
      )
    );
    ctx.waitUntil(
      countGuests(env).catch((cause) =>
        stumble(env.DOMINIOS_DB, `Invitados: ${cause}`)
      )
    );
    ctx.waitUntil(sweep(env.DOMINIOS_DB));
    ctx.waitUntil(forgetSamples(env.DOMINIOS_DB));
    ctx.waitUntil(forgetAudit(env.DOMINIOS_DB));
    ctx.waitUntil(forgetCodes(env.DOMINIOS_DB));
    ctx.waitUntil(forgetNotes(env.DOMINIOS_DB));
    ctx.waitUntil(forgetRemovals(env.DOMINIOS_DB));
    ctx.waitUntil(
      forgetOld(env.DOMINIOS_DB)
        .then(() => compare(env))
        .catch((cause) => stumble(env.DOMINIOS_DB, `Vigía: ${cause}`))
        .then(() => notice(env))
        .catch((cause) => stumble(env.DOMINIOS_DB, `Pactos: ${cause}`))
    );
    ctx.waitUntil(
      forgetSanctions(env.DOMINIOS_DB).catch((cause) =>
        stumble(env.DOMINIOS_DB, `Sanciones: ${cause}`)
      )
    );
    ctx.waitUntil(
      tellSuspended(env).catch((cause) =>
        stumble(env.DOMINIOS_DB, `Suspendidos: ${cause}`)
      )
    );
    ctx.waitUntil(chat(env, "limpiar", { now: Date.now() }));
  },
};
