// Runs in the browser when a notice arrives, also with the game closed, and when
// the game is opened without a connection. It keeps the page that says so and the
// ones of the Cartilla that somebody read, and does not touch anything else that
// the game asks for.
const AWAY = "/sin-conexion",
  // Another number when that page changes, so that everybody gets the new one.
  KEPT = "sin-conexion-2",
  // The game also puts there what is read inside: src/cartilla.js.
  SHELF = "cartilla-1",
  LEAF = /^https?:\/\/[^/]+\/cartilla(?:[/?#]|$)/;
const HOUR = /\{hora\}/g;

/** "hoy a las 18:40", in the time of the phone. */
function moment(at, now = new Date()) {
  const date = new Date(at),
    midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()),
    days = Math.round((midnight(date) - midnight(now)) / 864e5),
    time = date.toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }),
    day =
      ["hoy", "mañana"][days] ??
      "el " + date.toLocaleDateString("es-AR", { weekday: "long" });
  return `${day} a las ${time}`;
}

/** Without that page the notices work all the same. */
async function keep() {
  try {
    const box = await caches.open(KEPT);
    await box.add(new Request(AWAY, { cache: "reload" }));
  } catch {}
}
async function begin() {
  for (const name of await caches.keys())
    if (name !== KEPT && name !== SHELF) await caches.delete(name);
  // The page is asked for while this wakes up, so nobody waits for it.
  await self.registration.navigationPreload?.enable();
  await self.clients.claim();
}
/** Where a page of the Cartilla is kept: the same place whatever came after the
 * address, like the mark of who shared it. So there is one of each, the last. */
function spot(address) {
  const { origin, pathname } = new URL(address);
  return origin + pathname.replace(/\/$/, "");
}
/** It is always asked for, and the last one that came is for when there is no
 * connection. */
async function shelve(request, answer) {
  try {
    await (await caches.open(SHELF)).put(spot(request.url), answer);
  } catch {}
}
async function arrive(e) {
  const { preloadResponse, request } = e,
    leaf = LEAF.test(request.url);
  try {
    const answer = (await preloadResponse) ?? (await fetch(request));
    if (leaf && answer.ok) e.waitUntil(shelve(request, answer.clone()));
    return answer;
  } catch (err) {
    const page =
      (leaf && (await caches.match(spot(request.url)))) ||
      (await caches.match(AWAY));
    if (page) return page;
    throw err;
  }
}

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(keep());
});
self.addEventListener("activate", (e) => e.waitUntil(begin()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate") e.respondWith(arrive(e));
});
self.addEventListener("push", (e) => {
  let said = {};
  try {
    said = e.data.json();
  } catch {}
  // A browser takes the permit away from who receives something and shows nothing.
  const { at, body = "", tag, title = "Caudillos", world } = said;
  e.waitUntil(
    self.registration.showNotification(title, {
      badge: "/caudillos/insignia.png",
      body: body.replace(HOUR, () => moment(at)),
      data: { world },
      icon: "/caudillos/logo-192.png",
      lang: "es-AR",
      renotify: !!tag,
      tag: tag ?? "",
    }),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const { world } = e.notification.data ?? {};
  e.waitUntil(
    (async () => {
      const pages = await self.clients.matchAll({
        includeUncontrolled: true,
        type: "window",
      });
      const game = pages.find((p) =>
        ["/", "/login"].includes(new URL(p.url).pathname),
      );
      if (game && !world) return game.focus();
      await self.clients.openWindow(
        "/login" + (world ? "?mundo=" + world : ""),
      );
    })(),
  );
});
