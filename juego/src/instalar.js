// The game as one more application of the phone, or of the computer. Some
// browsers lend their own window to install it; on an iPhone it is done by hand,
// so there we tell how.
import { Download, Share, SquarePlus } from "lucide";
import { apple } from "./push.js";

/** How it can be installed here: "boton", "pasos", or nothing when it already
 * is, or when the browser does not know how to. */
export function way(at = globalThis, offer = null) {
  const { navigator: nav, matchMedia: media } = at;
  if (nav.standalone || media?.("(display-mode: standalone)").matches)
    return "";
  if (offer) return "boton";
  return apple(nav) ? "pasos" : "";
}

export function installer({ icon, modal, close, changed }) {
  let offer = null;
  // The browser says when it can. Its own bar would cover the game.
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e;
    changed();
  });
  addEventListener("appinstalled", () => {
    offer = null;
    changed();
  });
  function steps() {
    const step = (picture, text) =>
      `<li><span>${picture}</span><p>${text}</p></li>`;
    modal(
      "Instalá Caudillos",
      "install",
      `<p class="what"><img src="/caudillos/logo-180.png" width="64" height="64" alt=""><span>Queda con su ícono en la pantalla de inicio y te puede avisar cuando te atacan.</span></p>
      <ol>${step(icon(Share), "En Safari, tocá <b>Compartir</b>. Si no lo ves, está en el botón <b>···</b>")}${step(icon(SquarePlus), "Elegí <b>Agregar a inicio</b>")}${step('<img src="/caudillos/logo-48.png" width="28" height="28" alt="">', "Abrí Caudillos desde ese ícono y entrá con tu cuenta")}</ol>
      <button type="button" class="primary" id="understood">Entendido</button>`,
    );
    document.querySelector("#understood").onclick = close;
  }
  return {
    get can() {
      return !!way(globalThis, offer);
    },
    button: () =>
      way(globalThis, offer)
        ? `<button id="install">${icon(Download)}Instalar el juego</button>`
        : "",
    async open() {
      const how = way(globalThis, offer);
      if (how === "pasos") return steps();
      if (!how) return;
      // Each offer of the browser is good for a single time.
      const once = offer;
      offer = null;
      await once.prompt();
      changed();
    },
  };
}
