import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { ability, describe, matches } from "../src/push.js";

const PushManager = class {};
const browser = (userAgent, more = {}, permission = "default") => ({
  navigator: { userAgent, platform: "", maxTouchPoints: 0, ...more },
  Notification: { permission },
  PushManager,
});
const serviceWorker = {};

test("Cada navegador recibe la explicación que le toca", () => {
  assert.equal(ability(browser("Android", { serviceWorker })), "si");
  assert.equal(
    ability(browser("Android", { serviceWorker }, "denied")),
    "bloqueado",
  );
  const { navigator } = browser("iPhone", { serviceWorker });
  // An iPhone has none of this until the game is on its home screen.
  assert.equal(ability({ navigator }), "instalar");
  assert.equal(
    ability(browser("iPhone", { serviceWorker, standalone: true })),
    "si",
  );
  assert.equal(
    ability({ navigator: { ...navigator, standalone: true } }),
    "no",
  );
  const ipad = { platform: "MacIntel", maxTouchPoints: 5, serviceWorker };
  assert.equal(
    ability({ navigator: browser("Mac", ipad).navigator }),
    "instalar",
  );
  assert.equal(ability(browser("Mac")), "no");
});
test("Se nota si el equipo se activó con otra clave", () => {
  const key = Buffer.from([4, 250, 251, 252]).toString("base64url"),
    own = (list) => ({
      options: { applicationServerKey: Uint8Array.from(list).buffer },
    });
  assert.equal(matches(own([4, 250, 251, 252]), key), true);
  assert.equal(matches(own([4, 250, 251, 253]), key), false);
  assert.equal(matches({ options: {} }, key), true);
  assert.equal(matches(null, key), false);
  assert.equal(describe(null), undefined);
});

/** The worker of the browser, with a phone that writes down what it shows. */
function worker(pages = [], more = {}) {
  const on = {},
    shown = [],
    opened = [];
  const self = {
    addEventListener: (what, fn) => (on[what] = fn),
    skipWaiting() {},
    clients: {
      claim: async () => {},
      matchAll: async () => pages,
      openWindow: async (url) => opened.push(url),
    },
    registration: {
      showNotification: async (title, options) =>
        shown.push({ title, ...options }),
    },
  };
  const code = readFileSync(
    new URL("../public/avisos.js", import.meta.url),
    "utf8",
  );
  vm.runInNewContext(code, { self, URL, Date, ...more });
  const fire = async (what, event) => {
    let done;
    const wait = (p) => (done = p);
    on[what]({ ...event, respondWith: wait, waitUntil: wait });
    return done;
  };
  return { fire, opened, shown };
}
test("El aviso dice la hora del teléfono", async () => {
  const { fire, shown } = worker();
  const say = (said) => fire("push", { data: { json: () => said } });
  const at = new Date();
  at.setHours(18, 5, 0, 0);
  const body = "Persona1. Llegada: {hora}.";
  await say({ at: +at, body, tag: "ataque-1", title: "Viene un ataque" });
  await say({ at: at.setDate(at.getDate() + 1), body });
  assert.equal(shown[0].body, "Persona1. Llegada: hoy a las 18:05.");
  assert.equal(shown[0].renotify, true);
  assert.equal(shown[1].body, "Persona1. Llegada: mañana a las 18:05.");
  // Even if it makes no sense: a silent one costs the permission.
  await fire("push", { data: null });
  assert.equal(shown[2].title, "Caudillos");
});
test("Al tocarlo se vuelve al juego", async () => {
  const touch = (world) => ({
    notification: { close() {}, data: { world } },
  });
  let focused = 0;
  const page = (path) => ({
    url: "https://caudillos.xyz" + path,
    focus: async () => focused++,
  });
  const open = worker([page("/privacidad"), page("/")]);
  await open.fire("notificationclick", touch());
  assert.equal(focused, 1);
  assert.deepEqual(open.opened, []);
  await open.fire("notificationclick", touch("doble"));
  assert.deepEqual(open.opened, ["/login?mundo=doble"]);
  const closed = worker([page("/privacidad")]);
  await closed.fire("notificationclick", touch());
  assert.deepEqual(closed.opened, ["/login"]);
});
/** A browser that keeps things, with or without a connection. */
function keeper(online = true) {
  const boxes = new Map(),
    net = { online };
  const open = async (name) => {
    if (!boxes.has(name)) boxes.set(name, new Map());
    const box = boxes.get(name);
    return {
      add: async ({ url }) => {
        if (!net.online) throw new TypeError("Failed to fetch");
        box.set(url, "la página guardada");
      },
      put: async (asked, answer) => box.set(asked.url ?? asked, answer),
    };
  };
  const caches = {
    delete: async (name) => boxes.delete(name),
    keys: async () => [...boxes.keys()],
    match: async (asked) =>
      [...boxes.values()]
        .map((box) => box.get(asked.url ?? asked))
        .find(Boolean),
    open,
  };
  const fetch = async () => {
    if (!net.online) throw new TypeError("Failed to fetch");
    return "el juego";
  };
  class Request {
    constructor(url) {
      this.url = url;
    }
  }
  return { boxes, more: { caches, fetch, Request }, net };
}
const visit = { request: { mode: "navigate" } };
test("Sin conexión se abre la página guardada, y con conexión el juego", async () => {
  const { boxes, more, net } = keeper(),
    { fire } = worker([], more);
  await fire("install");
  assert.deepEqual(
    [...boxes.values()].flatMap((b) => [...b.keys()]),
    ["/sin-conexion"],
  );
  assert.equal(await fire("fetch", visit), "el juego");
  const early = { ...visit, preloadResponse: Promise.resolve("ya venía") };
  assert.equal(await fire("fetch", early), "ya venía");
  net.online = false;
  assert.equal(await fire("fetch", visit), "la página guardada");
  // Everything else goes on its own, as if this was not here.
  const order = { request: { mode: "cors" } };
  assert.equal(await fire("fetch", order), undefined);
});
test("Lo que se leyó de la cartilla se lee sin conexión", async () => {
  const { boxes, more, net } = keeper(),
    read = { clone: () => "una hoja", ok: true };
  const { fire } = worker([], { ...more, fetch: async () => read });
  const ask = (path) => ({
    request: { mode: "navigate", url: `https://caudillos.xyz${path}` },
  });
  await fire("install");
  for (const path of ["/cartilla/fundar", "/cartilla", "/cartillas", "/"])
    await fire("fetch", ask(path));
  assert.deepEqual(
    [...boxes.get("cartilla-1").keys()],
    ["https://caudillos.xyz/cartilla/fundar", "https://caudillos.xyz/cartilla"],
  );
  // The new one of the game throws away what it does not know, and not this.
  boxes.set("vieja", new Map());
  await fire("activate");
  assert.deepEqual([...boxes.keys()], ["sin-conexion-2", "cartilla-1"]);
  net.online = false;
  const away = worker([], more);
  assert.equal(await away.fire("fetch", ask("/cartilla/fundar")), "una hoja");
  assert.equal(
    await away.fire("fetch", ask("/cartilla/zanja")),
    "la página guardada",
  );
});
test("De cada hoja queda una sola copia, la última, venga como venga el enlace", async () => {
  const { boxes, more, net } = keeper();
  let version = 0;
  const fetch = async () => {
    const said = `versión ${++version}`;
    return { clone: () => said, ok: true };
  };
  const { fire } = worker([], { ...more, fetch }),
    ask = (path) => ({
      request: { mode: "navigate", url: `https://caudillos.xyz${path}` },
    });
  for (const path of ["?de=amigo", "", "/?de=otro", "?de=x#como"])
    await fire("fetch", ask(`/cartilla/fundar${path}`));
  // Keeping them goes on after the page was given.
  await new Promise((done) => setTimeout(done));
  assert.deepEqual(
    [...boxes.get("cartilla-1")],
    [["https://caudillos.xyz/cartilla/fundar", "versión 4"]],
  );
  net.online = false;
  const away = worker([], more);
  for (const path of ["", "?de=amigo", "/"])
    assert.equal(
      await away.fire("fetch", ask(`/cartilla/fundar${path}`)),
      "versión 4",
    );
});
test("Si no pudo guardarla, los avisos andan igual", async () => {
  const { more } = keeper(false),
    { fire, shown } = worker([], more);
  await fire("install");
  await fire("push", { data: { json: () => ({ title: "Viene un ataque" }) } });
  assert.equal(shown[0].title, "Viene un ataque");
  await assert.rejects(fire("fetch", visit));
});
