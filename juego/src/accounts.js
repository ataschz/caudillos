import { CircleUserRound, Cloud, CloudUpload, LogOut, Copy } from "lucide";
import { award, merit } from "./insignia.js";
import { answered, invitation, invited as called, sender } from "./convite.js";
import { mute } from "./corte.js";
import { civs, maps, safe } from "./game.js";
import { suspension, tally, unread, warnings } from "./limpio.js";
import { meter } from "./medidor.js";
import { stock } from "./motor.js";
import { asked, chosen, keep, keepsake, kept, MAIN } from "./mundos.js";
import { arrive, origin, settle } from "./origen.js";
import { at, forgets, leaves, marked, plays, seen } from "./puerta.js";
import { silence } from "./push.js";
import { hands } from "./senal.js";
import { version } from "./version.js";

const $ = (selector) => document.querySelector(selector);

// The mark and the words are the ones Google asks for.
/** Where the game is made with the people who play it. */
export const DISCORD = "https://discord.gg/rmhdMX7Fsk";
const ALSO = `<a href="${DISCORD}" target="_blank" rel="noopener">Discord</a><a href="/privacidad" target="_blank">Política de privacidad</a>`;
const GOOGLE = `<button type="button" id="google"><svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>Continuar con Google</button>`;
const MAIL =
  '<label>Correo<input name="mail" type="email" autocomplete="email" required maxlength="254" autocapitalize="off" spellcheck="false" placeholder="Uno por cuenta. Te mandamos un código"></label>';
const NAME =
  '<label>Nombre de jugador<input name="name" autocomplete="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" autocapitalize="off" spellcheck="false" placeholder="3–20 letras sin tildes, números o _"></label>';

/** A week away at most: the day and the month are enough. */
const dayOf = (time) =>
  new Date(time).toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
/** Why an account needs an address, for whoever has none yet. */
export const plea = ({ suspended, until }, day = dayOf) =>
  suspended
    ? "Se cumplió la semana para agregar un correo, así que tu cuenta está suspendida. Tu caudillo y tus pueblos siguen ahí: agregalo ahora y volvés a entrar."
    : `Desde ahora cada cuenta necesita un correo, y cada correo sirve para una sola. Tenés hasta el <b>${day(until)}</b> para agregarlo. Después tu cuenta queda suspendida hasta que lo hagas.`;

const invited = () => new URLSearchParams(location.search).has("sala");

/** What Google had to say. It leaves the address, but an invitation stays. */
function returned() {
  const url = new URL(location.href);
  const outcome = url.searchParams.get("google");
  if (!outcome) return null;
  const reason = url.searchParams.get("error");
  for (const key of ["google", "error", "error_description"])
    url.searchParams.delete(key);
  history.replaceState(null, "", url.pathname + url.search);
  if (outcome === "vinculada") return "Listo: ya podés entrar con Google.";
  if (reason === "access_denied")
    return "No se completó el ingreso con Google.";
  if (reason?.startsWith("account_already_linked"))
    return "Ese Google ya está en otra cuenta, o quedó un ingreso sin terminar. Cerrá sesión, tocá Continuar con Google y elegí «Ya tengo una cuenta».";
  return "No se pudo entrar con Google. Probá de nuevo.";
}

/** The practice battle in the cloud, only for whoever has one or could save one.
 * Many took it for their town, which needs no saving. */
export const practice = (saved, savable) =>
  saved || savable
    ? `<div><small>Batalla de práctica</small><p>${saved ? `Guardada en la nube: ${saved}` : "Todavía no guardaste ninguna"}. Tu pueblo se guarda solo.</p></div>`
    : "";

export function playerAccounts({
  modal,
  canSave,
  icon,
  clock,
  snapshot,
  restore,
  lobby,
  locked,
  notice,
}) {
  const given = hands(window);
  const badge = document.createElement("button");
  badge.id = "account";
  badge.innerHTML = icon(CircleUserRound, 19) + "<span></span>";
  $("#controls").insertBefore(badge, $("#menu"));

  let player = null,
    busy = false,
    // The world they are in, among the open ones.
    place = MAIN,
    // The one they asked for, also in a browser that cannot remember it.
    picked = asked() ?? kept(),
    // Whether this server lets people in with Google, and whether who came
    // from there still has to choose a name.
    google = false,
    nameless = false,
    // The friend whose link brought them here.
    friend;
  const welcomed = () =>
    friend
      ? `<p class="convite"><b>${safe(friend)}</b> te invitó. Vas a poder elegir su facción y fundar cerca de su pueblo. ${safe(friend)} va a ver que entraste con su link.</p>`
      : "";
  /** The page goes on in the seasons it opened with, not to lose a practice. The
   * first order to a world that is in another one is what starts it again. */
  const pinned = (worlds = []) =>
    worlds.map((w) => ({
      ...w,
      season: player?.worlds.find((o) => o.id === w.id)?.season ?? w.season,
    }));
  function setPlayer(data) {
    award(data?.medals);
    player = data?.user
      ? {
          user: data.user,
          saved: data.saved,
          revision: data.revision,
          caudillo: data.caudillo,
          caudilloRevision: data.caudilloRevision,
          skillUntil: data.skillUntil ?? 0,
          staff: data.staff,
          chat: data.chat,
          google: data.google,
          password: data.password,
          mail: data.mail,
          worlds: pinned(data.worlds),
          keepsakes: data.keepsakes ?? [],
          brought: data.brought ?? 0,
          fair: data.fair,
        }
      : null;
    badge.querySelector("span").textContent = player?.user ?? "Cuenta";
    badge.dataset.tip = player
      ? "Perfil de " + player.user
      : "Iniciar sesión o crear cuenta";
    badge.setAttribute("aria-label", badge.dataset.tip);
    badge.classList.toggle("connected", !!player);
    badge.classList.toggle("warned", unread(player?.fair));
  }
  async function request(action, body = {}, refresh = true) {
    let response,
      result,
      size = 0;
    const began = performance.now();
    const answered = (ok) =>
      meter.answered(action, performance.now() - began, ok, size);
    try {
      response = await fetch("/api/dominios/" + action, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
      });
      if (action === "engine" && response.ok) {
        const bytes = await response.arrayBuffer();
        size = bytes.byteLength;
        answered(true);
        // Two people can only play together with exactly the same engine.
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        const version = Array.from(new Uint8Array(digest).slice(0, 8), (n) =>
          n.toString(16).padStart(2, "0"),
        ).join("");
        return {
          version,
          module: await stock(await WebAssembly.compile(bytes)),
        };
      }
      const text = await response.text();
      size = text.length;
      result = JSON.parse(text);
      // A refused order is an answer too. Only the server failing counts.
      answered(response.status < 500);
    } catch (cause) {
      answered(false);
      // To the player it is the same. The panel tells a connection that went
      // away from an answer that nobody could read.
      const failure = new Error(
        "No se pudo conectar. Revisá tu conexión y volvé a intentarlo.",
        { cause },
      );
      failure.spot = `${action} ${response?.status ?? ""} ${cause?.name ?? ""}`;
      failure.mute = mute(response?.status, cause, navigator.onLine);
      throw failure;
    }
    if (response.status === 401) {
      // It ended while playing: to sign in again, not to the landing.
      forgets();
      location.replace("/login");
    }
    // What is on screen belongs to a season that ended, or is a version that
    // does not know the rules of today: from the start again.
    version.hear(result.page);
    if (result.turned) {
      version.renew();
      // Nobody has to be told that it failed: the page is on its way out.
      if (!response.ok) return new Promise(() => {});
    }
    // Suspended, or its time to give an address is over: the page opens again
    // and says so.
    if (result.suspended && player) {
      location.reload();
      return new Promise(() => {});
    }
    if (response.headers.get("x-alerta")) warned();
    if (!response.ok) {
      const refusal = new Error(
        result.error || "No se pudo completar la operación.",
      );
      // The server said no, which is not a mistake of the game.
      refusal.refused = response.status < 500;
      refusal.mute = mute(response.status);
      refusal.spot = `${action} ${response.status}`;
      throw refusal;
    }
    if (!result.user && player) location.reload();
    if (refresh) {
      if (action === "session") {
        google = !result.user && !!result.google;
        nameless = !!result.naming;
      }
      setPlayer(result);
      if (player) {
        settle();
        answered();
      }
      if (player || nameless) plays();
      if (player) at("/");
    }
    return result;
  }
  /** Nobody is stopped in the middle of something: it waits in their account,
   * and is told on the next entrance. */
  function warned() {
    badge.classList.add("warned");
    notice("Hay un aviso sobre tu cuenta. Miralo en Mi cuenta.", 8000);
  }
  function message(text) {
    const status = $("#account-status");
    if (status) status.textContent = text;
    else notice(text);
  }
  async function run(task) {
    if (busy) return;
    busy = true;
    const dialog = $("#dialog");
    dialog.inert = true;
    dialog.setAttribute("aria-busy", "true");
    message("Conectando…");
    try {
      await task();
    } catch (err) {
      message(err.message);
    } finally {
      busy = false;
      dialog.inert = false;
      dialog.removeAttribute("aria-busy");
    }
  }
  function show(title, html) {
    modal(
      title,
      "player",
      html + '<div id="account-status" role="status"></div>',
    );
  }
  const toGoogle = (action) =>
    run(async () => {
      const code = new URLSearchParams(location.search).get("sala");
      const { url } = await request(
        action,
        { name: player?.user, code: code?.toUpperCase() },
        false,
      );
      location.assign(url);
      // The page is on its way out. Nothing else should be pressed.
      await new Promise((resolve) => setTimeout(resolve, 10000));
      message("Google tarda en responder. Probá de nuevo.");
    });
  /** Into the game, once they know what they have to, and the account has an
   * address or still has time. */
  function proceed(refusal) {
    if (player?.fair?.ban) banned();
    else if (unread(player?.fair)) warns(() => proceed(refusal));
    else if (player?.mail && !player.mail.address) askMail(refusal);
    else lobby();
  }
  /** Asks for the address of an account, or for another one. */
  function askMail(refusal) {
    const { mail } = player,
      changes = !!mail.address;
    show(
      changes
        ? "Cambiar correo"
        : mail.suspended
          ? "Cuenta suspendida"
          : "Agregá tu correo",
      `
      <p>${changes ? `Ahora es <b>${safe(mail.address)}</b>. Cambia cuando escribas el código que mandamos al nuevo.` : plea(mail)}</p>
      ${!changes && player.google !== undefined ? GOOGLE + '<div class="or">o con un código</div>' : ""}
      <form id="player-form">
       ${MAIL}
       <button class="primary" type="submit">Mandarme el código</button>
      </form>
      <div class="links">${changes ? '<button id="mail-later">Volver</button>' : (mail.suspended ? "" : '<button id="mail-later">Ahora no</button>') + '<button id="mail-account">Mi cuenta</button>'}${ALSO}</div>`,
    );
    if (refusal) message(refusal);
    if ($("#google")) $("#google").onclick = () => toGoogle("vincular");
    if ($("#mail-later")) $("#mail-later").onclick = changes ? profile : lobby;
    if ($("#mail-account")) $("#mail-account").onclick = profile;
    $("#player-form").onsubmit = (e) => {
      e.preventDefault();
      const body = {
        name: player.user,
        mail: new FormData(e.currentTarget).get("mail").trim(),
      };
      run(async () => {
        const { mailing } = await request("correo", body);
        askCode({
          mailing,
          send: (mailCode) => request("correo", { ...body, mailCode }),
          back: () => askMail(),
          done: () => {
            if (changes) profile();
            else lobby();
            notice("Correo guardado");
          },
        });
      });
    };
  }
  /** The code that went to an address. Sending nothing asks for another. */
  function askCode({ mailing, send, back, done }) {
    show(
      "Revisá tu correo",
      `
      <p>Mandamos un código de 6 números a <b>${safe(mailing)}</b>. Puede tardar un minuto y a veces cae en spam.</p>
      <form id="player-form">
       <label>Código<input name="mailCode" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9 ]{6,9}" maxlength="9" required></label>
       <button class="primary" type="submit">Confirmar</button>
      </form>
      <div class="links"><button id="other-mail">Usar otro correo</button><button id="again-code">Mandar otro código</button></div>`,
    );
    $("#other-mail").onclick = back;
    $("#again-code").onclick = () =>
      run(async () => {
        await send();
        message("Te mandamos otro código. El anterior ya no sirve.");
      });
    $("#player-form").onsubmit = (e) => {
      e.preventDefault();
      const code = new FormData(e.currentTarget).get("mailCode");
      run(async () => done(await send(code.replaceAll(" ", ""))));
    };
  }
  /** The first time with Google. Whoever played before keeps their account. */
  function arrival() {
    show(
      "¿Ya jugabas a Caudillos?",
      `
      <p>Es la primera vez que entrás con este Google. Si ya tenés una cuenta con contraseña, unilas para conservar tu caudillo y tus pueblos.</p>
      <button id="is-old">Ya tengo una cuenta</button>
      <button id="is-new">Soy nuevo</button>
      <div class="links"><button id="give-up">Cancelar</button></div>`,
    );
    $("#is-old").onclick = () => naming(true);
    $("#is-new").onclick = () => naming(false);
    $("#give-up").onclick = () =>
      run(async () => {
        await request("logout", { name: "nadie" });
        leaves();
      });
  }
  function naming(old) {
    show(
      old ? "Usar mi cuenta" : "Elegí tu nombre",
      `
      ${old ? "" : welcomed()}
      <p>${old ? "Entrá una vez con tu contraseña. Desde ahí, tu cuenta y tus pueblos también se abren con Google." : "Es el nombre que van a ver los demás jugadores. No se puede cambiar después. Una cuenta por persona."}</p>
      <form id="player-form">
       ${NAME}
       ${old ? '<label>Contraseña<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required></label>' : ""}
       <button class="primary" type="submit">${old ? "Vincular y entrar" : "Empezar"}</button>
      </form>
      <div class="links"><button id="other-way">Volver</button>${old ? '<button id="forgot">Olvidé mi contraseña</button>' : ""}</div>`,
    );
    $("#other-way").onclick = arrival;
    // They change it first, and link Google once they are in.
    if (old)
      $("#forgot").onclick = () =>
        run(async () => {
          await request("logout", { name: "nadie" });
          nameless = false;
          form("recover");
        });
    $("#player-form").onsubmit = (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.currentTarget));
      run(async () => {
        if (!old) Object.assign(body, { from: origin(), invite: invitation() });
        const { refusal } = await request(old ? "unir" : "nombre", body);
        nameless = false;
        proceed(refusal);
      });
    };
  }
  /** An answer, a dispute or an appeal, with what they wrote. */
  function answers(again) {
    for (const b of document.querySelectorAll("#dialog [data-fair]"))
      b.onclick = () => {
        const one = b.closest("[data-alert]");
        run(async () => {
          const { fair } = await request(
            "alerta",
            {
              name: player.user,
              act: b.dataset.fair,
              message: Number(one.dataset.alert),
              nota: one.querySelector("textarea").value,
            },
            false,
          );
          player.fair = fair;
          again();
          message("Listo. Ya lo tiene el equipo.");
        });
      };
  }
  function warns(next) {
    show("Un aviso sobre tu cuenta", warnings(player.fair));
    answers(() => warns(next));
    $("#fair-done").onclick = () =>
      run(async () => {
        if (unread(player.fair)) {
          const { fair } = await request(
            "alerta",
            { name: player.user, act: "vista" },
            false,
          );
          player.fair = fair;
          badge.classList.remove("warned");
        }
        next();
      });
  }
  function banned() {
    if (!player.fair?.ban) return proceed();
    show(
      "Cuenta suspendida",
      `${suspension(player.fair)}<div class="links"><button id="logout">Cerrar sesión</button><button id="remove-player">Eliminar cuenta</button>${ALSO}</div>`,
    );
    answers(banned);
    $("#remove-player").onclick = () => form("delete");
    $("#logout").onclick = () =>
      run(async () => {
        await silence();
        await request("logout", { name: player.user });
        leaves();
      });
  }
  /** The team changed their name. They go in once they know, and only once. */
  function renamed(refusal) {
    const mark = "caudillos-nombre";
    try {
      if (localStorage.getItem(mark) === player.user) return proceed(refusal);
    } catch {
      // A browser that cannot remember says it again.
    }
    show(
      "Te cambiamos el nombre",
      `
      <p>Desde ahora sos <b>${safe(player.user)}</b>. El nombre que tenías ofende a otras personas y no se puede usar en Caudillos.</p>
      <p>Tu caudillo, tus pueblos y la forma de entrar siguen igual.</p>
      <button class="primary" id="understood">Entendido</button>`,
    );
    $("#understood").onclick = () => {
      try {
        localStorage.setItem(mark, player.user);
      } catch {
        // The same.
      }
      proceed(refusal);
    };
  }
  function form(action = "login", kept = {}) {
    if (nameless) return arrival();
    const register = action === "register",
      recover = action === "recover",
      remove = action === "delete",
      // Who only enters with Google has no password to give.
      keyless = remove && !player.password;
    const title = {
      register: "Crear cuenta",
      recover: "Recuperar cuenta",
      login: "Iniciar sesión",
      delete: "Eliminar cuenta",
    }[action];
    show(
      title,
      `
      ${register ? welcomed() : ""}
      <p>${remove ? "Se eliminarán tu cuenta, tu caudillo, tus pueblos, los recuerdos de tus temporadas y tu partida en la nube. Tus ciudades vuelven a quedar libres. Esta acción es permanente." : recover ? "Ingresá el código que guardaste al crear tu cuenta. Se cerrarán las sesiones anteriores." : "Entrá con tu cuenta para dirigir a tu caudillo. El mundo sigue aunque no estés, y lo ves desde cualquier equipo."}${register ? " Una cuenta por persona." : ""}</p>
      ${google && (register || action === "login") ? GOOGLE + '<div class="or">o con tu contraseña</div>' : ""}
      <form id="player-form">
       ${remove ? "" : NAME}
       ${register ? MAIL : ""}
       ${recover ? '<label>Código de recuperación<input name="code" autocomplete="off" required maxlength="45" spellcheck="false" autocapitalize="off"></label>' : ""}
       ${keyless ? '<label>Escribí tu nombre de jugador para confirmar<input name="sure" autocomplete="off" required maxlength="20" autocapitalize="off" spellcheck="false"></label>' : ""}
       <label${keyless ? " hidden" : ""}>${recover ? "Nueva contraseña" : "Contraseña"}<input name="password" type="password" autocomplete="${register || recover ? "new-password" : "current-password"}" minlength="8" maxlength="128" ${keyless ? "disabled" : "required"} placeholder="Mínimo 8 caracteres"></label>
       ${register || recover ? '<label>Repetir contraseña<input name="confirm" type="password" autocomplete="new-password" required maxlength="128"></label>' : ""}
       <button class="${remove ? "danger" : "primary"}" type="submit">${title}</button>
      </form>
      <div class="links">${remove ? '<button id="back-account">Cancelar</button>' : register || recover ? '<button data-form="login">Volver a iniciar sesión</button>' : '<button data-form="register">Crear cuenta</button><button data-form="recover">Olvidé mi contraseña</button><a href="/portada">Qué es Caudillos</a>'}${remove ? "" : ALSO}</div>
    `,
    );
    for (const [name, value] of Object.entries(kept))
      $(`#player-form [name="${name}"]`).value = value;
    if (remove) $("#back-account").onclick = profile;
    if ($("#google")) $("#google").onclick = () => toGoogle("google");
    document
      .querySelectorAll("[data-form]")
      .forEach((b) => (b.onclick = () => form(b.dataset.form)));
    $("#player-form").onsubmit = (e) => {
      e.preventDefault();
      const fields = new FormData(e.currentTarget);
      const password = fields.get("password");
      if (fields.has("confirm") && password !== fields.get("confirm"))
        return message("Las contraseñas no coinciden.");
      if (keyless && fields.get("sure") !== player.user)
        return message("El nombre no coincide.");
      const body = {
        name: remove ? player.user : fields.get("name"),
        password,
      };
      if (register)
        Object.assign(body, {
          mail: fields.get("mail").trim(),
          from: origin(),
          invite: invitation(),
        });
      if (recover) body.code = fields.get("code").trim().toLowerCase();
      run(async () => {
        const result = await request(action, body);
        if (remove) {
          await silence();
          leaves();
          notice("Cuenta eliminada");
          return;
        }
        if (result.mailing)
          askCode({
            mailing: result.mailing,
            send: (mailCode) => request(action, { ...body, mailCode }),
            back: () => form("register", { name: body.name, mail: body.mail }),
            done: ({ recoveryCode }) => backup(recoveryCode),
          });
        else if (result.recoveryCode)
          backup(result.recoveryCode, result.refusal);
        else proceed(result.refusal);
      });
    };
  }
  function backup(code, refusal) {
    show(
      "Guardá tu código",
      `
      <p>Tu cuenta está lista. Guardá este código en un gestor de contraseñas. Se muestra una sola vez y lo vas a necesitar si te olvidás la contraseña.</p>
      <code id="recovery-key"></code>
      <button id="copy-code">${icon(Copy, 18)}Copiar código</button>
      <button class="primary" id="done">Ya lo guardé</button>`,
    );
    $("#recovery-key").textContent = code;
    $("#copy-code").onclick = async () => {
      try {
        await navigator.clipboard.writeText(code);
        message("Código copiado");
      } catch {
        message("Seleccioná el código y copialo a mano.");
      }
    };
    $("#done").onclick = () => proceed(refusal);
  }
  function confirm(title, description, label, task) {
    show(
      title,
      `<p>${description}</p><button id="confirm-account" class="primary">${label}</button><div class="links"><button id="cancel-account">Cancelar</button></div>`,
    );
    $("#confirm-account").onclick = () => run(task);
    $("#cancel-account").onclick = profile;
  }
  function save() {
    const send = async () => {
      await request("save", {
        name: player.user,
        revision: player.revision,
        save: snapshot(),
      });
      profile();
      message("Práctica guardada en la nube.");
    };
    if (player.saved)
      confirm(
        "Reemplazar práctica",
        "Tu práctica de ahora va a reemplazar a la que guardaste en la nube.",
        "Reemplazar",
        send,
      );
    else run(send);
  }
  function load() {
    confirm(
      "Cargar práctica",
      "Se carga tu última práctica de la nube. Si estás en una, perdés lo que no guardaste. A tu pueblo no le pasa nada.",
      "Cargar",
      async () => {
        const result = await request("load", { name: player.user });
        if (!result.save)
          throw new Error("La cuenta no tiene ninguna práctica guardada.");
        await restore(result.save);
        notice("Práctica recuperada de la nube");
      },
    );
  }
  /** What changed from another device is asked for on opening, without making
   * anybody wait: what is known is already on screen. */
  async function account() {
    profile();
    if (!player || busy) return;
    const { user } = player,
      seen = () =>
        JSON.stringify([
          player.saved,
          player.google,
          player.keepsakes,
          player.fair,
        ]),
      before = seen(),
      name = $("#player-name");
    try {
      await request("session");
    } catch {
      return;
    }
    if (player?.user !== user) return location.reload();
    // Only if they are still there, and not in the middle of something.
    if (name?.isConnected && !busy && seen() !== before) profile();
  }
  function profile() {
    if (!player) {
      form();
      return;
    }
    if (player.fair?.ban) return banned();
    const saved = player.saved,
      slot = practice(
        saved &&
          `${civs[saved.civ][0]} · ${maps[saved.map][0]} · ${clock(saved.seconds)}`,
        canSave(),
      );
    show(
      "Mi cuenta",
      `
      <h3 id="player-name"></h3>
      ${merit(player.user, true)}
      ${player.mail ? `<p class="mail">${player.mail.address ? safe(player.mail.address) : "Sin correo"} <button id="change-mail">${player.mail.address ? "Cambiar" : "Agregar"}</button></p>` : ""}
      ${player.fair ? `<button id="to-fair">${unread(player.fair) ? "Hay un aviso nuevo" : "Avisos sobre tu cuenta"}: ${tally(player.fair)}</button>` : ""}
      ${slot && `<div class="save-slot">${icon(Cloud, 24)}${slot}</div>`}
      ${saved && player.caudillo ? '<button class="primary" id="cloud-load">Cargar práctica</button>' : ""}
      ${canSave() ? '<button id="cloud-save">' + icon(CloudUpload, 19) + "Guardar práctica</button>" : ""}
      ${locked() ? '<button class="primary" id="to-setup">Volver al juego</button>' : ""}
      ${player.keepsakes.length ? `<div class="keepsakes"><h3>Tus temporadas</h3><ul>${player.keepsakes.map((k) => `<li>${keepsake(k, player.worlds)}</li>`).join("")}</ul></div>` : ""}
      ${player.google === false ? GOOGLE.replace("Continuar", "Vincular") : ""}
      <button id="logout">${icon(LogOut, 19)}Cerrar sesión</button>
      <div class="links"><button id="remove-player">Eliminar cuenta</button>${ALSO}</div>
    `,
    );
    if ($("#google")) $("#google").onclick = () => toGoogle("vincular");
    $("#player-name").textContent = player.user;
    if ($("#change-mail")) $("#change-mail").onclick = () => askMail();
    if (locked()) $("#to-setup").onclick = () => proceed();
    if ($("#to-fair")) $("#to-fair").onclick = () => warns(profile);
    if ($("#cloud-load")) $("#cloud-load").onclick = load;
    if ($("#cloud-save")) $("#cloud-save").onclick = save;
    $("#remove-player").onclick = () => form("delete");
    $("#logout").onclick = () =>
      confirm(
        "Cerrar sesión",
        "Vas a tener que iniciar sesión de nuevo. Los cambios sin guardar se perderán.",
        "Cerrar sesión",
        async () => {
          await silence(devices);
          await request("logout", { name: player.user });
          leaves();
          notice("Sesión cerrada");
        },
      );
  }
  /** What this device is told with the game closed. */
  const devices = (body) =>
    request("avisos", { name: player.user, ...body }, false);
  const realmAt = () =>
    player.worlds.find((w) => w.id === place) ?? { id: place, season: 1 };
  badge.onclick = account;
  setPlayer(null);
  return {
    async init() {
      const news = returned(),
        // The button of the landing goes straight to a new account.
        fresh = location.hash === "#cuenta",
        // And the one of the Cartilla, to getting an old one back.
        lostKey = location.hash === "#recuperar";
      if (fresh || lostKey)
        history.replaceState(null, "", location.pathname + location.search);
      try {
        called();
        const [session, host] = await Promise.all([
          request("session", { from: arrive() || undefined, seen: seen() }),
          sender(),
        ]);
        friend = host;
        if (player)
          session.renamed ? renamed(session.refusal) : proceed(session.refusal);
        else {
          // The mark said there was a session. Whoever did not come to sign in,
          // nor with an invitation, reads about the game instead.
          const lost = !nameless && location.pathname === "/";
          if (!nameless) forgets();
          if (lost && !news && !invited() && !marked())
            return location.replace("/");
          at("/login");
          form(lostKey ? "recover" : fresh || friend ? "register" : "login");
        }
        if (news) (player ? notice : message)(news);
      } catch (err) {
        form();
        message(err.message);
      }
    },
    profile,
    load,
    get player() {
      return player;
    },
    saveCaudillo: (caudillo, caudilloRevision, done) =>
      run(async () => {
        await request("caudillo", {
          name: player.user,
          caudillo,
          caudilloRevision,
        });
        done();
      }),
    devices,
    engine: () => request("engine", { name: player.user, ...version.told }),
    world: (order) =>
      request(
        "mundo",
        {
          name: player.user,
          order,
          world: place,
          season: realmAt().season,
          // Looking again happens alone: only what somebody orders tells how.
          senal: order.op === "estado" ? undefined : given(),
        },
        false,
      ),
    /** Who invited them and what is known of that caudillo in this world. */
    host: async () => {
      try {
        const { host } = await request(
          "anfitrion",
          { name: player.user, world: place },
          false,
        );
        return host;
      } catch {
        return null;
      }
    },
    /** Their link and who came by it. */
    invitations: (act) => request("invitar", { name: player.user, act }, false),
    /** Tells the team an idea or an error. Only the second needs the version. */
    tell: ({ kind, text }) =>
      request(
        "recado",
        {
          name: player.user,
          note: {
            kind,
            text,
            ...(kind === "error" && { version: __VERSION__ }),
          },
        },
        false,
      ),
    /** How each open world goes. */
    signs: async () =>
      (await request("mundos", { name: player.user }, false)).open,
    /** Whether they have to say first which world they go to. */
    get undecided() {
      const world = chosen(player.worlds, picked);
      place = world?.id ?? MAIN;
      return !world && player.worlds.length > 0;
    },
    get place() {
      return place;
    },
    /** The world they are in, with its season. */
    get realm() {
      return realmAt();
    },
    move(id) {
      keep(id);
      picked = place = id;
    },
    /** Leaves a sample of how the game runs. Nobody waits for the answer. */
    pulse(sample) {
      if (!player) return;
      fetch("/api/dominios/pulso", {
        method: "POST",
        credentials: "same-origin",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: player.user, pulse: sample }),
      }).catch(() => {});
    },
    /** Fails if the server does not answer. It also tells its version. */
    reach: () => request("session", {}, false),
    async check() {
      if (busy || !player) return;
      const user = player.user;
      try {
        const result = await request("session", {}, false);
        if (result.user !== user || result.fair?.ban) location.reload();
        player.fair = result.fair;
        if (unread(result.fair)) warned();
      } catch {
        notice("Sin conexión. No se pudo comprobar la sesión.");
      }
    },
    get busy() {
      return busy;
    },
    render() {
      return (
        '<button id="account-menu">' +
        icon(CircleUserRound, 21) +
        (player ? "Mi cuenta" : "Entrar o crear cuenta") +
        "</button>"
      );
    },
    bind() {
      const button = $("#account-menu");
      if (button) button.onclick = account;
    },
  };
}
