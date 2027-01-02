import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { origin, site } from "./site.mjs";

const GAME = 'id="field"';
const LANDING = 'class="cartel"';
const MARK = "caudillos-juega=1";
const WEEKS = /Max-Age=1209600/;
const BY_COOKIE = /Cookie/;
const FIRST = /<time datetime="2026-12-24">/;

test("Newcomers read about the game and players go straight to it", async (t) => {
  const { db, mf } = await site(t, {}, 150, undefined, {
    assets: {
      binding: "ASSETS",
      directory: fileURLToPath(new URL("../public", import.meta.url)),
      routerConfig: {
        has_user_worker: true,
        invoke_user_worker_ahead_of_assets: true,
      },
    },
  });
  const open = async (path, cookie = "", more = {}) => {
    const res = await mf.dispatchFetch(origin + path, {
      headers: { cookie, ...more },
      redirect: "manual",
    });
    return { headers: res.headers, status: res.status, text: await res.text() };
  };
  const shows = async (path, what, cookie) => {
    const { status, text } = await open(path, cookie);
    assert.equal(status, 200, path);
    assert.ok(text.includes(what), `${path} ${cookie ?? ""}`);
    assert.ok(!text.includes(what === GAME ? LANDING : GAME), path);
  };

  await shows("/", LANDING);
  await shows("/?de=x-video", LANDING);
  await shows("/", LANDING, "otra=1; caudillos-juega=10");
  await shows("/login", GAME);
  // Invitations and the way back from Google.
  await shows("/?sala=ABCDE", GAME);
  await shows("/login?google=error", GAME);
  await shows("/?google=vinculada", GAME);
  // Whoever has a session, whatever the link says.
  for (const path of ["/", "/?de=x-video", "/?sala=ABCDE", "/login"]) {
    await shows(path, GAME, `otra=1; ${MARK}`);
  }
  // And they can still read about it.
  await shows("/portada", LANDING, MARK);

  // What is not there yet is asked for again, not kept for a year.
  const lost = await open("/assets/no-existe.js");
  assert.equal(lost.status, 404);
  assert.equal(lost.headers.get("cache-control"), "no-store");

  const known = await open("/", MARK);
  assert.match(known.headers.get("set-cookie"), WEEKS);
  assert.match(known.headers.get("vary"), BY_COOKIE);
  assert.equal((await open("/")).headers.get("set-cookie"), null);
  // What was kept of one page is not taken for the other.
  const first = await open("/");
  const again = await open("/", MARK, {
    "if-none-match": first.headers.get("etag"),
  });
  assert.equal(again.status, 200);
  assert.ok(again.text.includes(GAME));

  const news = await open("/novedades");
  assert.equal(news.status, 200);
  assert.match(news.text, FIRST);
  for (const path of ["/panel", "/panel.html", "/panel/", "/dominios/panel"]) {
    const redirect = await open(path);
    assert.equal(redirect.status, 302);
    assert.equal(
      redirect.headers.get("location"),
      "https://panel.caudillos.xyz/"
    );
  }
  for (const path of ["/privacidad", "/robots.txt", "/sitemap.xml"]) {
    assert.equal((await open(path)).status, 200, path);
  }
  // The Cartilla is read without an account, and looks the same with one.
  for (const [path, says] of [
    ["/cartilla", "<h1>Cartilla del caudillo</h1>"],
    ["/cartilla/fundar", "<h1>Fundar otro pueblo</h1>"],
    ["/cartilla/fundar?x=1", 'href="https://caudillos.xyz/cartilla/fundar"'],
  ]) {
    await shows(path, says);
    await shows(path, says, MARK);
  }
  const nowhere = await open("/cartilla/no-existe");
  assert.equal(nowhere.status, 404);
  assert.ok((await open("/sitemap.xml")).text.includes("/cartilla/fundar<"));
  const moved = await mf.dispatchFetch(
    "https://www.caudillos.xyz/jugar?sala=ABCDE",
    { redirect: "manual" }
  );
  assert.equal(moved.status, 301);
  assert.equal(moved.headers.get("location"), `${origin}/jugar?sala=ABCDE`);
  // The address that signing in had before.
  const before = await open("/jugar?sala=ABCDE");
  assert.equal(before.status, 302);
  assert.equal(before.headers.get("location"), `${origin}/login?sala=ABCDE`);
  const old = await open("/dominios?de=x-video");
  assert.equal(old.headers.get("location"), `${origin}/?de=x-video`);
  assert.equal(
    (await db.prepare("SELECT COUNT(*) AS n FROM arrival").first()).n,
    0
  );
});
