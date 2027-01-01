// Notices that reach a phone, or a computer, with the game closed. Each device
// is turned on by hand and chooses what it wants to hear about. The browser is
// asked for permission only when that button is pressed.
import { Bell, BellOff, BellRing } from "lucide";

const WORKER = "/avisos.js",
  KEY = "caudillos-push";
const CHOICES = [
  ["ataque", "Ataques", "Alguien sale hacia un pueblo o un puesto tuyo."],
  ["obra", "Obras", "Termina lo que mandaste a construir."],
  ["galpon", "Galpones", "Un recurso llegó al tope y se pierde lo que sobra."],
];
const EVERYTHING = { ataque: true, obra: true, galpon: true };

/** An iPad says that it is a Mac, but no Mac has a screen to touch. */
export const apple = (nav) =>
  /iPhone|iPad|iPod/.test(nav.userAgent) ||
  (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
/** What this browser lets us do: "si", "bloqueado", "instalar" on an iPhone that
 * opened the game as a page, or "no". */
export function ability(at = globalThis) {
  const { navigator: nav, Notification: permit } = at;
  if (!(nav.serviceWorker && at.PushManager && permit))
    return apple(nav) && !nav.standalone ? "instalar" : "no";
  return permit.permission === "denied" ? "bloqueado" : "si";
}
const isPhone = () =>
  /Android|iPhone|iPad|iPod/.test(navigator.userAgent) ||
  navigator.maxTouchPoints > 1;
const here = () => (isPhone() ? "este celular" : "esta computadora");

const recall = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};
const keep = (what) => {
  try {
    if (what) localStorage.setItem(KEY, JSON.stringify(what));
    else localStorage.removeItem(KEY);
  } catch {}
};
const bytes = (key) =>
  Uint8Array.from(atob(key.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
/** What the server needs to reach this device. */
export const describe = (subscription) => {
  if (!subscription) return undefined;
  const { endpoint, keys } = subscription.toJSON();
  return { endpoint, auth: keys.auth, p256dh: keys.p256dh };
};
/** Whether a device was turned on with the key the server has today. */
export const matches = (subscription, key) => {
  const own = subscription?.options?.applicationServerKey;
  if (!own) return !!subscription;
  const [a, b] = [new Uint8Array(own), bytes(key)];
  return a.length === b.length && a.every((v, i) => v === b[i]);
};
async function current() {
  const worker = await navigator.serviceWorker?.getRegistration("/");
  return (await worker?.pushManager?.getSubscription()) ?? null;
}
/** Leaves the worker ready, which also answers when there is no connection. It
 * asks for no permission. */
export const ready = () =>
  navigator.serviceWorker?.register(WORKER).catch(() => {});
async function subscribe(key) {
  await navigator.serviceWorker.register(WORKER);
  const { pushManager } = await navigator.serviceWorker.ready;
  const old = await pushManager.getSubscription();
  if (old && matches(old, key)) return old;
  await old?.unsubscribe();
  return pushManager.subscribe({
    applicationServerKey: bytes(key),
    userVisibleOnly: true,
  });
}
/** This browser stops hearing about whoever was playing. Nobody stays in because
 * of it. `ask` talks to the server, if the account is still there. */
export async function silence(ask) {
  if (!recall()) return;
  keep(null);
  try {
    const subscription = await current();
    if (ask) await ask({ act: "quitar", device: describe(subscription) });
    await subscription?.unsubscribe();
  } catch {}
}

export function phoneNotices({ accounts, icon, modal }) {
  const $ = (selector) => document.querySelector("#dialog " + selector);
  const save = async (subscription, wants) => {
    const answer = await accounts.devices({
      act: "guardar",
      device: describe(subscription),
      wants,
    });
    keep({ user: accounts.player.user, wants });
    return answer;
  };
  const say = (text) => {
    if ($("#push-status")) $("#push-status").textContent = text;
  };
  const show = (html) =>
    modal(
      "Avisos en el celular",
      "push",
      html + '<p id="push-status" role="status"></p>',
    );
  /** One thing at a time, and what went wrong is said there. */
  async function run(button, task) {
    button.disabled = true;
    say("");
    try {
      await task();
    } catch (err) {
      // What browsers say is in English and for whoever makes the page.
      say(
        err instanceof DOMException
          ? "El navegador no pudo activar los avisos. Revisá que estén permitidos y probá de nuevo."
          : err.message,
      );
    } finally {
      button.disabled = false;
    }
  }

  function off(key) {
    show(`<p>Te avisamos en ${here()} aunque tengas el juego cerrado. Elegís de qué enterarte y lo apagás cuando quieras.</p>
      <ul class="told-of">${CHOICES.map(([, name, text]) => `<li><b>${name}.</b> ${text}</li>`).join("")}</ul>
      <button type="button" class="primary" id="push-on">${icon(BellRing)}Activar los avisos</button>`);
    $("#push-on").onclick = (e) =>
      run(e.currentTarget, async () => {
        // The permission goes first: Safari only asks right after a tap.
        const answer = await Notification.requestPermission();
        if (answer === "denied") return blocked();
        if (answer !== "granted")
          return say("Sin tu permiso no podemos avisarte.");
        const subscription = await subscribe(key);
        await save(subscription, EVERYTHING);
        on(subscription, EVERYTHING);
        await accounts.devices({
          act: "probar",
          device: describe(subscription),
        });
        say("Listo. Te mandamos uno de prueba.");
      });
  }
  function on(subscription, wants) {
    show(`<p>Los avisos están activados en ${here()}.</p>
      <div class="wants">${CHOICES.map(
        ([k, name, text]) =>
          `<label><input type="checkbox" name="${k}" ${wants[k] ? "checked" : ""}><span><b>${name}</b><small>${text}</small></span></label>`,
      ).join("")}</div>
      <button type="button" id="push-try">${icon(Bell)}Mandar uno de prueba</button>
      <button type="button" id="push-off">${icon(BellOff)}Apagar los avisos acá</button>`);
    for (const box of document.querySelectorAll("#dialog .wants input"))
      box.onchange = () =>
        run(box, async () => {
          const next = { ...wants, [box.name]: box.checked };
          try {
            await save(subscription, next);
            wants = next;
          } catch (err) {
            box.checked = !!wants[box.name];
            throw err;
          }
        });
    $("#push-try").onclick = (e) =>
      run(e.currentTarget, async () => {
        const { key, wants: left } = await accounts.devices({
          act: "probar",
          device: describe(subscription),
        });
        if (!left) return off(key);
        say("Enviado. Si no aparece, revisá los permisos del teléfono.");
      });
    $("#push-off").onclick = (e) =>
      run(e.currentTarget, async () => {
        await silence(accounts.devices);
        await open();
      });
  }
  const blocked = () =>
    show(
      `<p>Los avisos de caudillos.xyz están bloqueados en este navegador. Permitilos en los ajustes del sitio, o en los del teléfono si instalaste el juego, y volvé a abrir esta pantalla.</p>`,
    );
  const install = () =>
    show(`<p>En iPhone y iPad, los avisos llegan solo si el juego está en tu pantalla de inicio.</p>
      <ol class="told-of"><li>Abrí caudillos.xyz en Safari y tocá <b>Compartir</b>.</li><li>Elegí <b>Agregar a inicio</b>.</li><li>Abrí Caudillos desde ese ícono y entrá con tu cuenta.</li><li>Volvé al menú, a <b>Avisos en el celular</b>.</li></ol>
      <p>Hace falta iOS 16.4 o más nuevo.</p>`);

  async function open() {
    const can = ability();
    if (can === "instalar") return install();
    if (can === "bloqueado") return blocked();
    if (can === "no")
      return show(
        "<p>Este navegador no recibe avisos. Si abriste el juego desde otra aplicación, probá en Chrome, Firefox o Safari.</p>",
      );
    show("<p>Un momento…</p>");
    try {
      const subscription = await current(),
        { key, wants } = await accounts.devices({
          act: "ver",
          device: describe(subscription),
        });
      // They closed it while waiting.
      if (!$("#push-status")) return;
      if (subscription && wants && matches(subscription, key))
        on(subscription, wants);
      else off(key);
    } catch (err) {
      say(err.message);
    }
  }
  return {
    open,
    /** Whether something can still be turned on here, and was not. Nobody who
     * said no to the browser is asked again. */
    wants(kind) {
      const kept = recall();
      return (
        ["si", "instalar"].includes(ability()) &&
        !(kept?.user === accounts.player?.user && kept?.wants?.[kind])
      );
    },
    /** Browsers change the address of a device from time to time. Whoever turned
     * the notices on goes on having them. */
    async mend() {
      const kept = recall();
      if (
        kept?.user !== accounts.player?.user ||
        ability() !== "si" ||
        Notification.permission !== "granted"
      )
        return;
      try {
        const subscription = await current(),
          { key, wants } = await accounts.devices({
            act: "ver",
            device: describe(subscription),
          });
        if (!(wants && matches(subscription, key)))
          await save(await subscribe(key), kept.wants);
      } catch {}
    },
  };
}
