// The page of the chat: rooms, lines and where to write. Threads, groups, what was
// said to you and your choices open in the same place, with a way back.
import {
  AtSign,
  ChevronLeft,
  createElement,
  Lightbulb,
  Megaphone,
  MessageSquareReply,
  Settings,
  SmilePlus,
  Users,
} from "lucide";
import { marking } from "./casillas.js";
import { calling, KINDS } from "./charla.js";
import { said } from "./dicho.js";
import { civs, safe } from "./game.js";
import { insignia, meritOf } from "./insignia.js";
import { honour, titleOf } from "./invitaciones.js";
import { size } from "./tamano.js";
import { livery } from "./world.js";

const WHY = [
  ["insultos", "Insultos"],
  ["spam", "Spam"],
  ["otro", "Otra cosa"],
];
const LETTERS = [
  ["todos", "Todos", ""],
  [
    "aliados",
    "Solo aliados",
    "Los de tu facción y las personas a las que les escribiste en los últimos 30 días.",
  ],
  [
    "nadie",
    "Nadie",
    "Tampoco vas a poder escribir ni invitar vos. Lo que ya hablaron queda para leer.",
  ],
];
/** What can be told to the team, and what goes along with it. The server adds it
 * by itself and takes nothing else. */
const TEAM = [
  ["idea", "Una idea", (who) => `tu texto y el nombre de tu caudillo, ${who}`],
  [
    "error",
    "Un error",
    (who) =>
      `tu texto, el nombre de tu caudillo, ${who}, la versión del juego, qué navegador usás y si es un celular`,
  ],
];
/** A run of messages of one person carries the name once, if they came close. */
const RUN = 10 * 60_000;
/** What a click on the words waits, in ms: two of them mark one to copy it. */
const TWICE = 250;
const follows = (m, before) =>
  Boolean(before) &&
  !m.quiet &&
  !before.quiet &&
  !m.all &&
  !before.all &&
  m.user === before.user &&
  m.at - before.at < RUN;
/** Where reading stopped: a slip of old paper held by a wax seal. */
const UNREAD = `<div class="unread" role="separator" aria-label="Mensajes nuevos"><svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><path class="wax" d="M16 1.6c3-.5 4.7 1.3 7.2 2.2 2.7 1 4.9 2 5.7 4.8.7 2.4.2 4 .9 6.5.7 2.7.6 5.2-1.1 7.3-1.6 2-2 3.7-4.2 5.3-2.3 1.7-4.6 1.3-7.1 2.1-2.9.9-5.3.4-7.6-1.5-2-1.6-4-2-5.4-4.3-1.5-2.4-.9-4.5-1.7-7.1-.8-2.8-.2-5.2 1.6-7.4C5.8 7.6 6 5.7 8.4 4.2 11 2.6 13.2 2.1 16 1.6z"/><circle class="rim" cx="16" cy="16" r="9.6"/><path class="sun" d="M16 8.5l1.3 4.3 3.9-2.1-2.1 3.9 4.3 1.4-4.3 1.3 2.1 3.9-3.9-2.1L16 23.5l-1.3-4.4-3.9 2.1 2.1-3.9L8.6 16l4.3-1.4-2.1-3.9 3.9 2.1z"/></svg><span>Mensajes nuevos</span></div>`;
const face = Object.fromEntries(KINDS.map(([id, drawn]) => [id, drawn])),
  mood = Object.fromEntries(KINDS.map(([id, , label]) => [id, label]));

const icon = (what, size = 18) =>
  createElement(what, {
    width: size,
    height: size,
    "stroke-width": 1.7,
    "aria-hidden": "true",
  }).outerHTML;
const count = (n) => (n > 99 ? "99+" : n);
const people = (n) => (n === 1 ? "1 persona" : `${n} personas`);
const answers = (n) => (n === 1 ? "1 respuesta" : `${n} respuestas`);
const roomName = (r) =>
  r.room === "mundo"
    ? "Mundo"
    : r.room === "faccion"
      ? "Facción"
      : safe(r.group?.name ?? r.other.user);
const flag = (faction) =>
  `<i class="flag" style="background:${livery[faction].css}"></i>`;
/** Those who brought friends to the game wear laurels next to their name. */
const laurel = ({ brought }) =>
  brought
    ? `<svg class="laurel" viewBox="0 0 24 24" role="img" aria-label="${titleOf(brought)}"><title>${titleOf(brought)}</title>${honour(brought) > 1 ? '<path d="M12 21C5 20 2 15 3 8M12 21c7-1 10-6 9-13" fill="none" stroke="currentColor" stroke-width="1.6"/>' : ""}<path d="M12 21C7 19 4 15 5 9c4 1 6 4 7 9 1-5 3-8 7-9 1 6-2 10-7 12z" fill="currentColor"/></svg>`
    : "";
const faces = (r) =>
  r.who.map(safe).join(", ") +
  (r.n > r.who.length ? ` y ${r.n - r.who.length} más` : "");
/** Whoever calls everybody does it as an admin. */
const rank = (m) => (m.all ? `<em class="rank">Admin</em>` : "");
/** Leaves as they are the lines that did not change, and the focus with them. */
function fill(box, items) {
  const old = new Map([...box.children].map((n) => [n.dataset.key, n])),
    mold = document.createElement("template");
  let at = box.firstElementChild;
  for (const [key, html] of items) {
    let n = old.get(String(key));
    old.delete(String(key));
    if (n?.source !== html) {
      mold.innerHTML = html;
      const made = mold.content.firstElementChild,
        held = n?.contains(document.activeElement) && document.activeElement;
      made.dataset.key = key;
      made.source = html;
      if (n) {
        if (at === n) at = made;
        n.replaceWith(made);
        if (held) {
          const same = Object.entries(held.dataset)
            .map(([k, v]) => `[data-${k}="${v}"]`)
            .join("");
          made.querySelector(same || "." + held.classList[0])?.focus({
            preventScroll: true,
          });
        }
      }
      n = made;
    }
    if (n === at) at = at.nextElementSibling;
    else box.insertBefore(n, at);
  }
  for (const n of old.values()) n.remove();
}

/** The page of the chat. `day` writes a moment the way the rest of the game does. */
export function talkPage({ root, talk, day, notice, faction, help, team }) {
  root.innerHTML = `<div class="top"><nav aria-label="Conversaciones"></nav><button data-view="yours" aria-label="Para vos" title="Para vos">${icon(AtSign, 19)}<b hidden></b></button><button data-view="groups" aria-label="Grupos" title="Grupos">${icon(Users, 19)}<b hidden></b></button><button data-view="team" aria-label="Mandar al equipo" title="Mandar una idea o un error al equipo">${icon(Lightbulb, 19)}</button><button data-view="settings" aria-label="Ajustes de la charla" title="Ajustes de la charla">${icon(Settings, 19)}</button></div>
    <div class="bar" hidden><button>${icon(ChevronLeft)}Volver</button><h2></h2></div>
    <div class="about" hidden></div>
    <div class="lines" role="log" aria-live="polite" tabindex="0"></div>
    <div class="sheet" hidden></div>
    <p class="state" role="status" hidden>Reconectando…</p>
    <p class="closed" hidden>Elegiste que nadie te escriba en privado. <button data-view="settings">Cambiar</button></p>
    <ul id="talk-names" role="listbox" aria-label="A quién nombrar" hidden></ul>
    <form autocomplete="off"><input name="text" maxlength="280" enterkeyhint="send" autocapitalize="sentences" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="talk-names"><button>Enviar</button></form>`;
  const [top, bar, about, lines, sheet, state, closed, names, form] =
      root.children,
    nav = top.firstElementChild,
    input = form.elements.text;
  const drafts = new Map(),
    note = { kind: "", text: "" }; // what is being written to the team
  let room = "mundo",
    view = "", // "", "thread", "yours", "settings", "team", "groups", "group", "ask" or "give"
    open = 0, // message with its actions in sight
    why = false,
    aid = "", // the request being answered
    sure = "", // what was asked for in a group and waits to be confirmed
    wish = "", // a group to enter as soon as it is here
    seek = 0, // message to show as soon as it is here
    bottom = true, // whether the last line is in sight
    back = 0, // where the room was left to read a thread, or -1 at the end
    came = true, // whether the room has just come into sight
    news = false, // whether something new was waiting there
    fresh = new Set(), // what was new when "Para vos" was opened
    offered = [], // names offered to finish an @
    choice = 0,
    asked = "",
    timer,
    touch; // a click on the words, in case another one follows

  // The keyboard of a phone takes half of the room: the last line stays.
  new ResizeObserver(() => {
    if (bottom && !open) lines.scrollTop = lines.scrollHeight;
  }).observe(lines);
  lines.onscroll = () => {
    bottom = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 60;
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) came = true;
  });
  /** To the last line, or to where reading stopped if it would be out of sight. */
  function land() {
    lines.scrollTop = lines.scrollHeight;
    const mark = news && lines.querySelector(".unread");
    if (mark) {
      const over =
        (mark.getBoundingClientRect().top - lines.getBoundingClientRect().top) /
          size.now -
        Math.min(56, lines.clientHeight / 5);
      if (over < 0) lines.scrollTop += over;
    }
    bottom = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 60;
  }
  const letter = () => room[0] === "@";
  const current = () => nav.querySelector("[aria-current=true]");
  const group = () => talk.visible(room)?.group;
  const place = (m) => roomName(talk.rooms.get(m.room) ?? { room: "mundo" });
  const here = () => (view === "thread" ? "#" + talk.thread?.id : room);

  // Lines -------------------------------------------------------------------
  function actions(m) {
    const inThread = view === "thread";
    if (why)
      return `<small>Quien lleva el juego va a leer este mensaje y ${inThread ? "cómo empezó el hilo" : "los cinco anteriores"}${group() ? ", con el nombre del grupo" : ""}. ¿Qué pasó?</small>${WHY.map(([id, label]) => `<button data-why="${id}">${label}</button>`).join("")}`;
    const reply = inThread
      ? !m.mine
      : !letter() && Boolean(talk.settings) && !m.quiet;
    return `${
      talk.settings
        ? `<div class="kinds" role="group" aria-label="Reaccionar">${KINDS.map(([id, drawn, label]) => `<button data-kind="${id}" aria-label="${label}" title="${label}" aria-pressed="${Boolean(m.reactions?.some((r) => r.kind === id && r.mine))}">${drawn}</button>`).join("")}</div>`
        : ""
    }${(m.reactions ?? []).map((r) => `<small>${face[r.kind] ?? ""} ${faces(r)}</small>`).join("")}${reply ? `<button data-act="responder">Responder</button>` : ""}${
      m.mine
        ? ""
        : `${letter() ? "" : `<button data-act="escribir">Escribirle</button>`}<button data-act="silenciar">Silenciar</button><button data-act="denunciar">Denunciar</button>`
    }`;
  }
  function one(m, before) {
    if (m.quiet)
      return `<div class="line mine"><p><span class="quiet">Un mensaje de alguien que silenciaste.</span></p></div>`;
    const active = m.id === open,
      can = !m.mine || talk.settings,
      // Always in the same order, whoever came first.
      chips = KINDS.flatMap(
        ([id]) => m.reactions?.find((r) => r.kind === id) ?? [],
      ),
      { last, n } = m.answers ?? {};
    const own = view ? 0 : (talk.threads.get(m.id)?.unread ?? 0);
    return `<div class="line${m.mine ? " mine" : ""}${active ? " open" : ""}${can ? " can" : ""}${talk.forMe(m) ? " named" : ""}${m.all ? " call" : ""}${follows(m, before) ? " same" : ""}" data-id="${m.id}">
      <p>${flag(m.faction)}${can ? `<button class="who" aria-expanded="${active}">${safe(m.user)}</button>` : `<b>${safe(m.user)}</b>`}${insignia(m.user)}${laurel(m)}${rank(m)} <span class="said">${said(m, talk.user)}</span></p><time>${day(m.at)}</time>${
        talk.settings && !active
          ? `<div class="quick" aria-hidden="true"><button tabindex="-1" title="Reaccionar">${icon(SmilePlus)}</button>${view || letter() ? "" : `<button tabindex="-1" data-act="responder" title="Responder">${icon(MessageSquareReply)}</button>`}</div>`
          : ""
      }${m.aid && !m.quiet ? help.card(m.aid) : ""}${
        chips.length
          ? `<div class="chips">${chips.map((r) => `<button data-kind="${r.kind}" aria-pressed="${Boolean(r.mine)}" aria-label="${mood[r.kind]}, ${r.n}: ${faces(r)}" title="${faces(r)}">${face[r.kind]} ${r.n}</button>`).join("")}</div>`
          : ""
      }${
        n && !view
          ? `<button class="answers" data-act="responder"><b>${answers(n)}</b>${last ? `<span>${safe(last.user)}: ${safe(last.text)}</span>` : ""}${own ? `<i>${count(own)}</i>` : ""}</button>`
          : ""
      }${
        active
          ? `<div class="acts"><small>${safe(m.name)}. ${civs[m.faction][0]}.${m.brought ? ` ${titleOf(m.brought)}.` : ""}${meritOf(m.user) ? ` ${safe(meritOf(m.user))}.` : ""}</small>${actions(m)}</div>`
          : ""
      }</div>`;
  }
  const empty = (r) =>
    r.room === "mundo"
      ? "Nadie habló todavía. Acá te leen todos los caudillos."
      : r.room === "faccion"
        ? `Nadie habló todavía. Acá solo leen los de tu facción, ${civs[faction()][0]}.`
        : r.group
          ? "Nadie habló desde que entraste. Acá leen solo los del grupo, y cada uno desde que entró."
          : `Esto lo leen solo vos y ${safe(r.other.user)}.`;

  // The other pages ---------------------------------------------------------
  function yours() {
    const mentions = [...talk.mentions].reverse(),
      threads = [...talk.threads.values()].sort((a, b) => b.last - a.last);
    return (
      (mentions.length || threads.length
        ? ""
        : `<p class="empty">Cuando alguien te nombre con @ o responda en un hilo tuyo, lo vas a encontrar acá.</p>`) +
      (mentions.length
        ? `<h3>Te nombraron</h3>${mentions.map((m) => `<button class="row${fresh.has(m.id) ? " new" : ""}" data-jump="${m.id}"><small>${flag(m.faction)}<b>${safe(m.user)}</b>${insignia(m.user)}${rank(m)} ${m.all ? "a todos " : ""}en ${m.thread ? "un hilo de " : ""}${place(m)}<time>${day(m.at)}</time></small><span>${said(m, talk.user, false)}</span></button>`).join("")}`
        : "") +
      (threads.length
        ? `<h3>Tus hilos</h3>${threads.map((o) => `<button class="row${o.unread ? " new" : ""}" data-unfold="${o.id}"><small>${flag(o.faction)}<b>${safe(o.user)}</b>${insignia(o.user)} en ${place(o)}${o.unread ? `<i class="fresh">${count(o.unread)} sin leer</i>` : ""}</small><span>${said(o, talk.user, false)}</span></button>`).join("")}`
        : "")
    );
  }
  function choices() {
    const { settings: s, muted } = talk;
    const box = (name, title, about, off) =>
      `<label class="switch"><span><b>${title}</b><small>${about}</small></span><input type="checkbox" role="switch" name="${name}"${s[name] && !off ? " checked" : ""}${off ? " disabled" : ""}></label>`;
    return (
      (s
        ? `${box("world", "Participar en Mundo", "Si lo apagás, dejás de recibir lo que se dice en Mundo y desaparece de tu lista. Podés volver cuando quieras.")}${box("mentions", "Que me nombren con @ en Mundo", "Si lo apagás, tu nombre queda como texto común y no te llega como mención. Tampoco los avisos para todos.", !s.world)}
          <fieldset><legend>Quién me puede escribir en privado${talk.grouped ? " o invitar a un grupo" : ""}</legend>${LETTERS.map(([id, title, about]) => `<label><input type="radio" name="letters" value="${id}"${s.letters === id ? " checked" : ""}><span><b>${title}</b>${about ? `<small>${about}</small>` : ""}</span></label>`).join("")}</fieldset>`
        : "") +
      (talk.closed.length
        ? `<h3>Chats cerrados</h3>${talk.closed.map((r) => `<p class="muted"><span>${roomName(r)}</span><button data-open="${safe(r.room)}">Abrir</button></p>`).join("")}`
        : "") +
      `<h3>Personas silenciadas</h3>${muted.length ? muted.map((u) => `<p class="muted"><span>${safe(u)}</span><button data-hear="${safe(u)}">Volver a escuchar</button></p>`).join("") : `<p class="empty">No silenciaste a nadie. Para hacerlo, tocá un mensaje suyo.</p>`}`
    );
  }
  /** Why a name is wrong, or whether it is really what they want. */
  const ask = (text, buttons) =>
    `<div class="sure" role="group" aria-label="${text}"><p>${text}</p>${buttons}<button data-sure="">Cancelar</button></div>`;
  const blame = (id) =>
    ask(
      "Quien lleva el juego va a revisar el nombre. ¿Qué pasó?",
      WHY.map(
        ([why, label]) =>
          `<button data-why="${why}" data-of="${id}">${label}</button>`,
      ).join(""),
    );
  function groups() {
    const mine = [...talk.rooms.values()].filter((r) => r.group);
    return `${
      talk.invites.length
        ? `<h3>Te invitaron</h3>${talk.invites
            .map(
              (i) =>
                `<div class="invited"><p>${flag(i.faction)}<b>${safe(i.user)}</b>${insignia(i.user)} te invita a <b>${safe(i.name)}</b><small>${people(i.n)}</small></p>${
                  sure === "nombre " + i.room
                    ? blame(i.room)
                    : `<div><button class="yes" data-join="${i.room}">Entrar</button><button data-refuse="${i.room}">Rechazar</button><button class="plain" data-sure="nombre ${i.room}">Denunciar el nombre</button></div>`
                }</div>`,
            )
            .join("")}`
        : ""
    }${
      mine.length
        ? `<h3>Tus grupos</h3>${mine
            .map((r) => {
              const n = talk.unread(r.room);
              return `<button class="row${n ? " new" : ""}" data-enter="${r.room}"><span><b>${roomName(r)}</b></span><small>${people(r.group.people.length)}${n ? `<i class="fresh">${count(n)} sin leer</i>` : ""}</small></button>`;
            })
            .join("")}`
        : ""
    }<h3>Armar un grupo</h3><form data-do="crear"><input name="title" maxlength="30" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" placeholder="Nombre del grupo" aria-label="Nombre del grupo"><button>Crear</button></form>
      <p class="empty">Es una charla cerrada: la leen solo quienes acepten tu invitación. No comparte el mapa ni los partes de nadie. Desde adentro podés pedirles ayuda a los de tu facción.</p>`;
  }
  function crew({ asked, name, people: all, room: id }) {
    const boss = all.find((p) => p.owner);
    const out = (user) =>
      `<button data-sure="sacar ${safe(user)}">Sacar</button>`;
    return `${
      asked
        ? `<h3>Nombre</h3><form data-do="renombrar"><input name="rename" maxlength="30" autocomplete="off" enterkeyhint="done" value="${safe(name)}" aria-label="Nombre del grupo"><button>Cambiar</button></form>
      <h3>Invitar</h3><form data-do="invitar"><input name="who" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="send" placeholder="Nombre de usuario" aria-label="Nombre de usuario"><button>Invitar</button></form>${asked
        .map(
          (user) =>
            `<p class="muted"><span>${safe(user)}<small>Todavía no contestó</small></span><button data-out="${safe(user)}">Cancelar</button></p>`,
        )
        .join("")}`
        : ""
    }<h3>${people(all.length)}</h3>${all
      .map((p) =>
        sure === "sacar " + p.user
          ? ask(
              `¿Sacar a ${safe(p.user)} del grupo?`,
              `<button data-out="${safe(p.user)}">Sacar</button>`,
            )
          : `<p class="muted"><span>${flag(p.faction)}<b>${safe(p.user)}</b>${insignia(p.user)}<small>${safe(p.name)}${p.owner ? ". Lleva el grupo" : ""}</small></span>${asked && !p.owner ? out(p.user) : ""}</p>`,
      )
      .join(
        "",
      )}${asked ? "" : `<p class="empty">${safe(boss?.user ?? "")} puede invitar, sacar gente, cambiar el nombre o cerrar el grupo.</p>`}${
      sure === "salir"
        ? ask(
            all.length === 1
              ? "No queda nadie más: el grupo se borra con todo lo que se dijo."
              : `Dejás de leer lo que se dice acá.${asked ? " El grupo pasa a quien entró primero." : ""}`,
            `<button data-end="salir">Salir</button>`,
          )
        : sure === "cerrar"
          ? ask(
              "El grupo se cierra para todos y se borra lo que se dijo.",
              `<button data-end="cerrar">Cerrar el grupo</button>`,
            )
          : sure === "nombre " + id
            ? blame(id)
            : `<div class="ends"><button data-sure="salir">Salir del grupo</button>${asked ? `<button data-sure="cerrar">Cerrar el grupo</button>` : `<button data-sure="nombre ${id}">Denunciar el nombre</button>`}</div>`
    }`;
  }
  /** It is always the same page: what was chosen and written is put later, and
   * what arrives meanwhile in the chat does not touch it. */
  const letterbox = () =>
    `<form data-do="equipo"><fieldset><legend>¿Qué nos querés contar?</legend>${TEAM.map(([id, title]) => `<label><input type="radio" name="kind" value="${id}"><span><b>${title}</b></span></label>`).join("")}</fieldset>
      <textarea name="note" maxlength="500" rows="4" autocapitalize="sentences" aria-label="Tu mensaje al equipo"></textarea>
      ${TEAM.map(([id, , goes]) => `<p class="goes" data-of="${id}" hidden>Se manda ${goes(safe(team.name()))}. Nada más.</p>`).join("")}
      <p class="goes">Lo lee solo el equipo del juego: no aparece en la charla ni se publica. No te vamos a poder contestar por acá.</p>
      <button>Mandar</button></form>`;
  function tune() {
    const form = sheet.querySelector("[data-do=equipo]");
    if (!form) return;
    form.elements.kind.value = note.kind;
    form.elements.note.placeholder =
      note.kind === "error"
        ? "Qué hacías y qué pasó"
        : "Contanos en pocas palabras";
    for (const p of form.querySelectorAll("[data-of]"))
      p.hidden = p.dataset.of !== note.kind;
  }
  async function post(button) {
    if (!note.kind) return notice("Elegí si es una idea o un error.", 3000);
    if (!note.text.trim()) return sheet.querySelector("[name=note]").focus();
    button.disabled = true;
    try {
      await team.send({ ...note });
      note.kind = note.text = "";
      notice("Le llegó al equipo. ¡Gracias!", 4000);
      if (view === "team") close();
    } catch (err) {
      // What was written stays there to try again.
      notice(err.message, 5000);
    }
    button.disabled = false;
  }
  /** How many others would read a request made here. */
  const friends = () =>
    (group()?.people ?? []).filter(
      (p) => p.faction === faction() && p.user !== talk.user,
    ).length;
  /** Whether they are in the group or already invited. */
  const known = (user) =>
    [...(group()?.asked ?? []), ...(group()?.people ?? []).map((p) => p.user)]
      .map((u) => u.toLowerCase())
      .includes(user);
  function drawSheet() {
    const html =
      view === "yours"
        ? yours()
        : view === "groups"
          ? groups()
          : view === "group"
            ? crew(group())
            : view === "ask"
              ? help.ask(friends())
              : view === "give"
                ? help.give(aid)
                : view === "team"
                  ? letterbox()
                  : choices();
    if (sheet.source === html) return;
    // Amounts change by themselves: the keyboard of a phone would close.
    if (
      (view === "ask" || view === "give") &&
      sheet.source &&
      sheet.contains(document.activeElement) &&
      /^(n|k\d)$/.test(document.activeElement.name)
    )
      return;
    // Something may arrive while a name is being written.
    const written = [...sheet.querySelectorAll("form input")].filter(
      (i) =>
        i.value !== i.defaultValue &&
        !(i.name === "who" && known(i.value.trim().toLowerCase())),
    );
    const { activeElement: held } = document;
    const same =
      sheet.contains(held) &&
      held.name &&
      `[name="${held.name}"]${held.type === "radio" ? ":checked" : ""}`;
    sheet.innerHTML = sheet.source = html;
    for (const { name, value, selectionStart: at } of written) {
      const i = sheet.querySelector(`[name="${name}"]`);
      if (!i) continue;
      i.value = value;
      i.selectionStart = i.selectionEnd = at;
    }
    if (view === "team") {
      sheet.querySelector("[name=note]").value = note.text;
      tune();
    }
    if (same) resume(sheet.querySelector(same), { preventScroll: true });
  }

  // Drawing -----------------------------------------------------------------
  function rooms() {
    const mine = talk.yours,
      { activeElement: held } = document,
      before = [...nav.children].indexOf(current());
    fill(
      nav,
      talk.shown.map((r) => {
        const now = r.room === room && (!view || view === "thread"),
          n = now && !view ? 0 : talk.unread(r.room);
        return [
          r.room,
          `<button data-room="${safe(r.room)}" aria-current="${now}">${r.group ? icon(Users, 15) : r.other ? flag(r.other.faction) : ""}<span>${roomName(r)}</span>${n ? `<b>${count(n)}</b>` : ""}</button>`,
        ];
      }),
    );
    // One that changes place would lose the focus, or be left out of sight.
    if (nav.contains(held)) held.focus({ preventScroll: true });
    const tab = current();
    if (before > [...nav.children].indexOf(tab))
      tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
    for (const b of top.querySelectorAll(":scope > [data-view]"))
      b.setAttribute("aria-pressed", b.dataset.view === view);
    for (const [what, name, on, n] of [
      ["yours", "Para vos", talk.settings, mine],
      ["groups", "Grupos", talk.grouped, talk.gathered],
    ]) {
      const at = top.querySelector(`[data-view=${what}]`);
      at.hidden = !on;
      at.lastElementChild.hidden = !n;
      at.lastElementChild.textContent = count(n);
      at.setAttribute("aria-label", n ? `${name}, ${n} sin leer` : name);
    }
  }
  function draw(stay = false) {
    // The one just made, to invite people, or one just accepted.
    const { made } = talk,
      goal = made ?? wish;
    if (goal && talk.rooms.has(goal)) {
      talk.made = null;
      wish = "";
      enter(goal);
      return void (made && show("group"));
    }
    if (view === "thread" && !talk.thread) leave();
    if (!talk.visible(room) && talk.shown.length) {
      stash();
      // What was being said there is not for whoever reads the next one.
      input.blur();
      room = talk.shown[0].room;
      came = true;
      open = 0;
      input.value = drafts.get(room) ?? "";
    }
    if (["group", "ask", "give"].includes(view) && !group()) leave();
    const r = talk.visible(room),
      page = Boolean(view) && view !== "thread",
      thread = view === "thread" && talk.thread,
      shut = !page && letter() && talk.settings?.letters === "nadie";
    state.hidden = talk.on;
    state.textContent = r ? "Reconectando…" : "Entrando a la charla…";
    form.hidden = !r || page || shut;
    closed.hidden = !r || !shut;
    bar.hidden = !view;
    lines.hidden = page;
    sheet.hidden = !page;
    bar.lastElementChild.textContent = thread
      ? `Hilo en ${r?.group?.name ?? (room === "mundo" ? "Mundo" : "Facción")}`
      : ({
          yours: "Para vos",
          groups: "Grupos",
          group: r?.group?.name,
          ask: "Pedir ayuda",
          give: "Mandar ayuda",
          team: "Mandar al equipo",
        }[view] ?? "Ajustes de la charla");
    // An older server does not know how to put a letter away.
    about.hidden = Boolean(view) || !(r?.group || (letter() && talk.shuts));
    if (!about.hidden)
      fill(
        about,
        r.group
          ? [
              [
                "group",
                `<button data-view="group"><span>${people(r.group.people.length)}</span><b>${r.group.asked ? "Invitar<i> y administrar</i>" : "Ver el grupo"}</b></button>`,
              ],
              ["ask", `<button data-view="ask"><b>Pedir ayuda</b></button>`],
            ]
          : [
              ["letter", "<p>Chat privado</p>"],
              [
                "shut",
                `<button data-shut="${safe(r.room)}" aria-label="Cerrar el chat con ${safe(r.other.user)}"><b>Cerrar chat</b></button>`,
              ],
            ],
      );
    // The team can be told also that the chat does not work.
    if (!r && view !== "team") {
      rooms();
      return void lines.replaceChildren();
    }
    if (page) {
      drawSheet();
      if (view === "yours" && !document.hidden) talk.saw(talk.mentions);
      return rooms();
    }
    const low = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 60,
      was = lines.scrollTop,
      all = thread ? (thread.messages ?? []) : r.messages;
    help.want((thread?.root ? [thread.root] : all).flatMap((m) => m.aid ?? []));
    // Whoever is still going through what was new keeps the mark where it is.
    if (!talk.on && (!talk.mark || low)) came = true;
    news = !thread && came && talk.on && !document.hidden && talk.pin(room);
    if (!thread && talk.on && !document.hidden) came = false;
    const first = thread ? undefined : talk.firstNew(room);
    const items = all.map((m, n) => [
      m.id,
      one(m, m.id === first ? undefined : all[n - 1]),
    ]);
    if (first)
      items.splice(
        all.findIndex((m) => m.id === first),
        0,
        ["unread", UNREAD],
      );
    if (thread) {
      const { root } = thread;
      if (root) items.unshift([root.id, one(root)]);
      items.splice(1, 0, [
        "n",
        `<p class="rule">${thread.messages ? (all.length ? answers(all.length) : "Todavía no hay respuestas") : "Abriendo…"}</p>`,
      ]);
    } else if (!all.length)
      items.push(["empty", `<p class="empty">${empty(r)}</p>`]);
    if (low && !stay) {
      fill(lines, items);
      land();
    } else {
      // What is being read stays in place, whatever comes or goes above it.
      const edge = lines.getBoundingClientRect().top,
        held = [...lines.children]
          .map((n) => [n.dataset.key, n.getBoundingClientRect()])
          .filter(([, box]) => box.bottom > edge)
          // One seen whole is a better hold than one cut by the edge.
          .sort(([, a], [, b]) => (a.top < edge) - (b.top < edge));
      fill(lines, items);
      lines.scrollTop = was;
      const now = new Map([...lines.children].map((n) => [n.dataset.key, n])),
        [key, box] = held.find(([k]) => now.has(k)) ?? [];
      if (box)
        lines.scrollTop +=
          (now.get(key).getBoundingClientRect().top - box.top) / size.now;
      bottom = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 60;
    }
    const found = seek && lines.querySelector(`[data-id="${seek}"]`);
    if (found) {
      found.scrollIntoView({ block: "center" });
      found.classList.add("found");
      found.onanimationend = () => found.classList.remove("found");
      seek = 0;
    }
    input.placeholder = thread
      ? "Respondé en el hilo"
      : room === "mundo"
        ? "Escribile a todos"
        : room === "faccion"
          ? "Escribile a tu facción"
          : r.group
            ? "Escribile al grupo"
            : `Escribile a ${r.other.user}`;
    input.setAttribute("aria-label", input.placeholder);
    if (!document.hidden) {
      if (thread) talk.readThread();
      else talk.read(room);
      talk.saw(thread?.root ? [thread.root, ...all] : all);
    }
    rooms();
    offer();
  }

  // Going around ------------------------------------------------------------
  /** Keeps what was being written, each conversation its own. */
  function stash() {
    if (!view || (view === "thread" && talk.thread))
      drafts.set(here(), input.value);
  }
  /** Closes what covers the room, without drawing. */
  function leave() {
    stash();
    talk.fold();
    view = "";
    input.value = drafts.get(room) ?? "";
    open = 0;
    why = false;
    sure = wish = "";
  }
  function enter(id) {
    if (id !== room) talk.mark = null;
    came = true;
    // Coming back to the tab finds it as it was.
    if (id) {
      leave();
      room = id;
      input.value = drafts.get(id) ?? "";
    }
    draw();
    if (!view || view === "thread") land();
    current()?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function show(what, key = "") {
    if (!view) back = bottom ? -1 : lines.scrollTop;
    leave();
    view = what;
    aid = key;
    if (what === "yours") fresh = new Set(talk.newMentions.map((m) => m.id));
    sheet.replaceChildren();
    sheet.source = "";
    draw();
    sheet.scrollTop = 0;
    // What was pressed is hidden now. Escape has to come from in here.
    bar.firstElementChild.focus({ preventScroll: true });
  }
  function unfold(id, from = room) {
    if (!view) back = bottom ? -1 : lines.scrollTop;
    leave();
    if (!talk.unfold(id))
      return notice("Se cortó la charla. Probá en unos segundos.", 3000);
    room = from;
    view = "thread";
    open = 0;
    why = false;
    input.value = drafts.get(here()) ?? "";
    draw();
    lines.scrollTop = lines.scrollHeight;
    bar.firstElementChild.focus({ preventScroll: true });
    focus();
  }
  function close() {
    const from = view === "thread" && talk.thread?.id;
    leave();
    came = true;
    draw();
    if (back < 0) land();
    else lines.scrollTop = back;
    const line = from ? lines.querySelector(`[data-id="${from}"]`) : undefined;
    const spot = line?.querySelector(".answers") ?? line?.querySelector(".who");
    (spot ?? lines).focus({ preventScroll: true });
  }
  /** Shows a message where it was said, even if it is older than the room. */
  function jump(m) {
    if (!m) return;
    seek = m.id;
    const near =
      !m.thread && talk.rooms.get(m.room)?.messages.some((o) => o.id === m.id);
    if (!near) return unfold(m.thread ?? m.id, m.room);
    enter(m.room);
    lines
      .querySelector(`[data-id="${m.id}"]`)
      ?.scrollIntoView({ block: "center" });
  }
  const focus = () => matchMedia("(hover: hover)").matches && input.focus();
  const find = (id) =>
    view === "thread"
      ? [talk.thread?.root, ...(talk.thread?.messages ?? [])].find(
          (m) => m?.id === id,
        )
      : talk.rooms.get(room)?.messages.find((m) => m.id === id);

  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]");
    if (!b) return;
    if (b.dataset.view === view) close();
    else show(b.dataset.view);
  });
  root.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !(offered.length || view)) return;
    // Otherwise the game would open its menu.
    e.stopPropagation();
    if (offered.length) hush();
    else close();
  });
  bar.firstElementChild.onclick = close;
  nav.onclick = (e) => {
    const b = e.target.closest("[data-room]");
    if (b) enter(b.dataset.room);
  };
  about.addEventListener("click", (e) => {
    const { shut } = e.target.closest("button")?.dataset ?? {};
    if (!shut) return;
    const who = roomName(talk.rooms.get(shut));
    if (!talk.shut(shut))
      return notice("Se cortó la charla. Probá en unos segundos.", 3000);
    input.value = "";
    enter(talk.shown[0]?.room);
    drafts.delete(shut);
    notice(
      `Cerraste el chat con ${who}. Vuelve si te escribe, o desde Ajustes de la charla.`,
      4500,
    );
    // What was pressed is gone.
    (current() ?? lines).focus({ preventScroll: true });
  });
  // A mouse has no other way to reach the last ones.
  nav.addEventListener(
    "wheel",
    (e) => {
      if (!e.deltaX) nav.scrollLeft += e.deltaY;
    },
    { passive: true },
  );
  /** Sends what was asked for a group. */
  function order(message) {
    if (!talk.tell(message))
      return notice("Se cortó la charla. Probá en unos segundos.", 3000);
    sure = "";
    return true;
  }
  function manage({ join, refuse, sure: next, why: reason, of, out, end }) {
    if (next !== undefined) sure = next;
    else if (join) {
      if (order({ t: "contestar", room: join, on: true })) wish = join;
    } else if (refuse) order({ t: "contestar", room: refuse, on: false });
    else if (reason) order({ t: "denunciar", room: of, why: reason });
    else if (out) order({ t: "sacar", room, who: out });
    else if (end) order({ t: end, room });
    else return;
    drawSheet();
    if (sheet.contains(document.activeElement)) return;
    const to = sheet.querySelector(".sure button");
    to?.scrollIntoView({ block: "nearest" });
    (to ?? bar.firstElementChild).focus({ preventScroll: true });
  }
  /** Shows a request to the group, as one more message. */
  function plead({ aid: key, text, stop }) {
    if (stop) return notice(stop, 4000);
    if (!key) return;
    if (!talk.tell({ t: "decir", room, text, aid: key }))
      return notice(
        "El pedido quedó abierto, pero se cortó la charla. Mostralo de nuevo en unos segundos.",
        5000,
      );
    enter(room);
  }
  async function lend(text) {
    const { done, said, stop } = await help.help(aid, text);
    if (stop) return notice(stop, 4000);
    if (!done) return;
    notice(said ?? "Salieron las carretas.", 3000);
    if (view === "give") close();
  }
  const resume = marking(sheet);
  sheet.onsubmit = (e) => {
    e.preventDefault();
    const t = e.target.dataset.do;
    if (!t) return;
    if (t === "equipo")
      return void post(e.submitter ?? e.target.lastElementChild);
    const { n } = e.target.elements;
    if (t === "pedir") return void help.plead(n.value).then(plead);
    if (t === "mandar") return void lend(n?.value);
    const [box] = e.target.elements,
      text = box.value.trim();
    if (!text) return box.focus();
    // What was written stays until the server takes it.
    order(
      t === "invitar"
        ? { t, room, who: text }
        : { t, name: text, ...(t === "renombrar" && { room }) },
    );
  };
  sheet.onclick = (e) => {
    const {
      hear,
      tell,
      close: shut,
      enter: into,
      jump: to,
      unfold: id,
      open: closed,
      ...rest
    } = e.target.closest("button")?.dataset ?? {};
    if (hear) talk.tell({ t: "escuchar", who: hear });
    else if (tell) plead(help.words(tell));
    else if (shut) help.close(shut);
    else if (to) jump(talk.mentions.find((m) => m.id === Number(to)));
    else if (id) unfold(Number(id), talk.threads.get(Number(id)).room);
    else if (into) enter(into);
    else if (closed) {
      talk.reopen(closed);
      enter(closed);
    } else manage(rest);
  };
  /** Only what they take to get there changes with each number: the next field
   * is being touched right now, and must not go away. */
  function recount() {
    const page = document.createElement("template");
    page.innerHTML = help.give(aid);
    const why = sheet.querySelector(".why"),
      fresh = page.content.querySelector(".why");
    if (why && fresh) why.textContent = fresh.textContent;
  }
  sheet.oninput = ({ target }) => {
    if (target.name === "note") note.text = target.value;
  };
  sheet.onchange = ({ target }) => {
    const { name, value, checked, type } = target;
    if (name === "kind") {
      note.kind = value;
      return tune();
    }
    if (view === "ask" || view === "give") {
      help.choose(target);
      return /^k\d$/.test(name) ? recount() : drawSheet();
    }
    if (target.form) return;
    // Whatever the server answers is drawn again from the start.
    sheet.source = "";
    if (!talk.adjust({ [name]: type === "radio" ? value : checked })) {
      notice("Se cortó la charla. Probá en unos segundos.", 3000);
      draw();
    }
  };
  lines.onclick = (e) => {
    // An address opens by itself, and nothing else happens.
    if (e.target.closest("a")) return;
    clearTimeout(touch);
    const b = e.target.closest("button"),
      line = e.target.closest(".line");
    const { close: shut, give } = b?.dataset ?? {};
    if (shut) return void help.close(shut);
    if (give) {
      show("give", give);
      return;
    }
    const m = line && find(Number(line.dataset.id));
    if (!m || (m.mine && !talk.settings)) return;
    const { act, kind, why: reason } = b?.dataset ?? {};
    if (kind) {
      // Choosing one is all there was to do.
      if (b.closest(".acts")) open = 0;
      talk.react(m.id, kind);
    } else if (act === "responder") {
      if (view !== "thread") return unfold(m.id);
      open = 0;
      input.value = `${input.value.trimEnd()} @${m.user} `.trimStart();
      input.focus();
    } else if (act === "escribir") {
      enter(talk.write({ user: m.user, name: m.name, faction: m.faction }));
      return input.focus();
    } else if (act === "silenciar") {
      if (talk.tell({ t: "silenciar", who: m.user }))
        notice(
          `Silenciaste a ${m.user}. Podés deshacerlo en Ajustes de la charla.`,
          4000,
        );
      open = 0;
    } else if (act === "denunciar") why = true;
    else if (reason) {
      talk.tell({ t: "denunciar", id: m.id, why: reason });
      open = 0;
      why = false;
    } else {
      // Marking text to copy it is not asking for the actions.
      if (!b && (String(getSelection()) || e.target.closest(".acts"))) return;
      // Opening them at once would move the words before the second click.
      if (e.target.closest(".said") && e.pointerType !== "touch") {
        if (e.detail < 2)
          touch = setTimeout(() => {
            if (line.isConnected && !String(getSelection())) turn(m);
          }, TWICE);
        return;
      }
      return turn(m, b);
    }
    draw(true);
    reveal(b && !kind);
  };
  /** Opens or closes the actions of a message. */
  function turn(m, focus) {
    open = open === m.id ? 0 : m.id;
    why = false;
    draw(true);
    reveal(focus);
  }
  function reveal(focus) {
    const now = lines.querySelector(".line.open");
    if (focus) now?.querySelector(why ? "[data-why]" : ".who")?.focus();
    // On a phone lying down they may not fit together with the message.
    now?.querySelector(".acts").scrollIntoView({ block: "nearest" });
  }

  // Writing -----------------------------------------------------------------
  /** Offers names while an @ is being written. */
  function offer() {
    const at =
      talk.settings && !letter() && document.activeElement === input
        ? calling(input.value, input.selectionStart)
        : null;
    offered = at ? talk.meant(room, at.text) : [];
    choice = Math.min(choice, Math.max(0, offered.length - 1));
    names.hidden = !offered.length;
    names.innerHTML = offered
      .map(
        (p, n) =>
          `<li id="talk-name-${n}" role="option" aria-selected="${n === choice}" data-user="${safe(p.user)}">${p.all ? icon(Megaphone, 15) : flag(p.faction)}<b>${safe(p.user)}</b><small>${p.all ? "Le avisa a cada uno de esta charla" : safe(p.name)}</small></li>`,
      )
      .join("");
    input.setAttribute("aria-expanded", offered.length > 0);
    if (offered.length)
      input.setAttribute("aria-activedescendant", "talk-name-" + choice);
    else input.removeAttribute("aria-activedescendant");
    // Those connected who have not written are only known by the server.
    // Those of a group are all known here.
    if (at?.text.length > 1 && !group() && asked !== room + at.text) {
      asked = room + at.text;
      clearTimeout(timer);
      timer = setTimeout(
        () => talk.tell({ t: "nombres", room, text: at.text }),
        200,
      );
    }
  }
  function hush() {
    offered = [];
    choice = 0;
    names.hidden = true;
    input.setAttribute("aria-expanded", false);
    input.removeAttribute("aria-activedescendant");
  }
  function name(user) {
    const { start } = calling(input.value, input.selectionStart),
      rest = input.value.slice(input.selectionStart).trimStart();
    input.value = `${input.value.slice(0, start)}@${user} ${rest}`;
    input.selectionStart = input.selectionEnd = start + user.length + 2;
    hush();
  }
  input.oninput = () => {
    choice = 0;
    offer();
  };
  input.onblur = hush;
  input.onkeydown = (e) => {
    if (!offered.length || e.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      choice = (choice + step + offered.length) % offered.length;
      offer();
    } else if (e.key === "Enter" || e.key === "Tab") {
      const { text } = calling(input.value, input.selectionStart) ?? {},
        { user } = offered[choice];
      // The name is already whole: Enter sends, as always.
      if (text?.toLowerCase() === user.toLowerCase()) return hush();
      name(user);
    } else return;
    e.preventDefault();
  };
  // Keeps the keyboard of phones where it is.
  names.onpointerdown = (e) => e.preventDefault();
  names.onclick = (e) => {
    const li = e.target.closest("[data-user]");
    if (li) name(li.dataset.user);
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    const thread = view === "thread" ? talk.thread?.id : undefined;
    if (!talk.say(room, input.value, thread))
      return notice("Se cortó la charla. Probá en unos segundos.", 3000);
    input.value = "";
    drafts.delete(here());
    hush();
    lines.scrollTop = lines.scrollHeight;
  };

  return {
    draw,
    enter,
    /** The world said something new, that only cards and their pages show. */
    refresh() {
      if (help.wanted.length || view === "ask" || view === "give") draw();
    },
    /** Whether some conversation has words that were not sent. */
    get writing() {
      return [input.value, note.text, ...drafts.values()].some((t) => t.trim());
    },
    /** Opens what each one can choose, for a link from somewhere else. */
    settings: () => view !== "settings" && show("settings"),
    /** Gives back what the server did not take. */
    restore({ room: where, thread, text }) {
      const from = thread ? "#" + thread : where;
      if (from !== here() || form.hidden)
        drafts.set(from, drafts.get(from) || text);
      else if (!input.value) input.value = text;
    },
    forget() {
      leave();
      room = "mundo";
      drafts.clear();
      note.kind = note.text = "";
      input.value = "";
      hush();
    },
    focus,
  };
}
