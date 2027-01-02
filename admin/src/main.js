import "@fontsource/archivo/latin-500.css";
import "@fontsource/archivo/latin-700.css";
import "@fontsource/unna/latin-700.css";
import "./style.css";
import { reportsPage } from "./denuncias.js";
import { onlinePage } from "./enlinea.js";
import { clock, fmt, safe } from "./graficos.js";
import { playersPage, rankingTable, sheetPage } from "./jugadores.js";
import { funnelPage, growthPage, healthPage, originsPage } from "./metricas.js";
import {
  activityPage,
  entriesPage,
  roles,
  roster,
  simpleList,
  simpleSheet,
  teamPage,
} from "./equipo.js";
import { talk, worldPage } from "./mundo.js";
import { notesPage } from "./recados.js";
import { suspectsPage } from "./sospechas.js";

// For whoever runs the game. The page itself holds nothing private: every
// number comes from the server, which only answers to the staff.
const page = document.querySelector("#page"),
  // Who is online changes all the time; the rest, slowly. Hidden, nothing asks.
  SOON = 20_000,
  LATER = 300_000;
const PARTS = [
  ["now", "Ahora", ""],
  ["reports", "Denuncias", ""],
  ["notes", "Mensajes", ""],
  ["suspects", "Juego limpio", ""],
  ["growth", "Cómo viene", ""],
  ["funnel", "Nuevos", ""],
  ["players", "Jugadores", ""],
  ["world", "País", ""],
  ["origins", "Links", ""],
  ["health", "Cómo anda", ""],
  ["team", "Equipo", ""],
  ["activity", "Actividad", ""],
];

async function ask(action, body = {}) {
  let response;
  try {
    response = await fetch(
      "https://caudillos.xyz/api/dominios/panel/" + action,
      {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20_000),
      },
    );
  } catch {
    throw Error("No se pudo conectar.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw Object.assign(Error(data.error || "El servidor no respondió bien."), {
      status: response.status,
      suspended: data.suspended,
    });
  return data;
}

function lost() {
  document.title = "Página no encontrada";
  page.innerHTML = `<main class="lost"><h1>Página no encontrada</h1><p><a href="https://caudillos.xyz/">Ir a Caudillos</a></p></main>`;
}
function login() {
  page.innerHTML = `<main class="lost"><h1>Panel de Caudillos</h1><p>Iniciá sesión en el juego y volvé a esta pestaña.</p><p><a target="_blank" rel="noopener" href="https://caudillos.xyz/login">Iniciar sesión</a></p><p><button>Ya inicié sesión</button></p></main>`;
  page.querySelector("button").onclick = () => location.reload();
}
function broken(message) {
  page.innerHTML = `<main class="lost"><p role="alert"></p><p><button>Probar de nuevo</button></p></main>`;
  page.querySelector("[role=alert]").textContent = message;
  page.querySelector("button").onclick = () => location.reload();
}

async function open() {
  let session;
  try {
    session = await ask("session");
  } catch (err) {
    if (err.status === 401) return login();
    if (err.status === 404) return lost();
    return broken(err.message);
  }
  if (!session.permissions) return lost();
  const allow = session.permissions;
  const limited = !allow.statistics;
  const parts = limited
    ? [
        ["reports", "Denuncias"],
        ["now", "En línea"],
        ["players", "Jugadores"],
        ["notes", "Mensajes"],
        ["chat", "Charla"],
        ["activity", "Mi actividad"],
      ]
    : PARTS;
  document.title = "Panel de Caudillos";
  // Everything is of one world, except the accounts and what people report.
  const worlds = (session.worlds ?? []).filter(
    ({ opens }) => opens !== null && opens <= Date.now(),
  );
  let world = worlds[0]?.id,
    ended = false,
    generation = 0;
  page.innerHTML = `<header><h1>Panel de Caudillos</h1><span>${safe(session.user)} · ${roles[session.role]}</span><span role="status">Contando…</span>${worlds.length > 1 ? `<select id="which" aria-label="Mundo">${worlds.map((w) => `<option value="${w.id}">${w.name}${w.season > 1 ? `, temporada ${w.season}` : ""}</option>`).join("")}</select>` : ""}${allow.backup ? '<button id="copy">Bajar respaldo</button>' : ""}<button id="again" disabled>Actualizar</button><nav aria-label="Secciones">${parts
    .filter(([, name]) => name)
    .map(([id, name]) => `<a href="#${id}">${name}</a>`)
    .join(
      "",
    )}</nav></header><main>${parts.map(([id, name, label]) => `<section id="${id}" aria-label="${name || label}"></section>`).join("")}<footer></footer></main><div id="tip" hidden></div>`;
  const part = (id) => page.querySelector("#" + id),
    status = page.querySelector("[role=status]"),
    foot = page.querySelector("footer"),
    [again, copy, reports, notes, suspects] = [
      "again",
      "copy",
      "reports",
      "notes",
      "suspects",
    ].map(part),
    view = { span: 7, sort: "days", up: false, q: "", all: false, who: "" };
  let quick, slow, people, more, checking;
  function finish(show) {
    ended = true;
    clearTimeout(quick);
    clearTimeout(slow);
    show();
  }
  async function call(action, body = {}) {
    if (ended) throw Error("Sesión cerrada.");
    const started = generation;
    try {
      const data = await ask(action, { name: session.user, world, ...body });
      if (data.role !== session.role) {
        finish(() => location.reload());
        throw Error("Cambiaron los permisos.");
      }
      if (ended || started !== generation) throw Error("Cambió el mundo.");
      return data;
    } catch (err) {
      if (err.suspended) finish(() => broken(err.message));
      if (err.status === 401) finish(login);
      if (err.status === 404 && !ended) {
        // Several requests may discover the same revocation at once.
        checking ??= ask("session").catch(() => null);
        const current = await checking;
        checking = undefined;
        if (ended) throw err;
        if (!current) finish(lost);
        else if (current.role !== session.role || current.user !== session.user)
          finish(() => location.reload());
        else err.message = "No tenés permiso para realizar esta acción.";
      }
      if (err.status === 409 && err.message.includes("cuenta"))
        finish(() => location.reload());
      throw err;
    }
  }

  /** Writes a part again without closing what was open or losing the focus. */
  function draw(node, html) {
    const open = [...node.querySelectorAll("details[open]")].map(
        (d) => d.dataset.fold,
      ),
      held = node.contains(document.activeElement)
        ? Object.entries(document.activeElement.dataset)[0]
        : null;
    node.innerHTML = html;
    for (const d of node.querySelectorAll("details"))
      d.open = open.includes(d.dataset.fold);
    if (held)
      node
        .querySelector(`[data-${held[0]}="${CSS.escape(held[1])}"]`)
        ?.focus({ preventScroll: true });
  }
  async function crowd(fresh = false) {
    clearTimeout(quick);
    try {
      const data = await call("enlinea", { fresh });
      draw(
        part("now"),
        limited
          ? `<h2>En línea ahora</h2>${simpleList(data.people)}`
          : onlinePage(data),
      );
      foot.dataset.now = data.read;
      status.textContent = "En vivo, " + clock(Date.now());
    } catch (err) {
      status.textContent = err.message;
    }
    if (!ended) quick = setTimeout(() => document.hidden || crowd(), SOON);
  }
  async function complaints() {
    const data = await call("denuncias");
    draw(reports, reportsPage(data.reports, allow.permanent));
  }
  async function letters(seenNotes) {
    draw(
      notes,
      notesPage((await call("recados", { seenNotes })).notes, allow.markNotes),
    );
  }
  function showError(err) {
    status.textContent = err.message;
  }
  if (allow.manage) {
    part("team").innerHTML = teamPage(allow);
    const form = part("assign");
    const show = (data) => draw(part("roster"), roster(data.members, allow));
    async function change(button, values) {
      button.disabled = true;
      try {
        show(await call("rol", values));
        form.reset();
        if (view.who) await meet(view.who);
        status.textContent = "Rol actualizado.";
      } catch (err) {
        showError(err);
      } finally {
        button.disabled = false;
      }
    }
    form.onsubmit = (e) => {
      e.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      change(e.submitter, values);
    };
    part("roster").onclick = (e) => {
      const b = e.target.closest("[data-remove]");
      if (!b) return;
      const reason = prompt(
        "Motivo para retirar el rol de " + b.dataset.remove,
      );
      if (reason?.trim())
        change(b, { who: b.dataset.remove, act: "quitar", reason });
    };
    call("equipo").then(show).catch(showError);
  }
  part("activity").innerHTML = activityPage(session.role);
  const filters = part("filters"),
    older = part("older");
  let query, before;
  async function entries(more) {
    older.disabled = true;
    filters.querySelector("button").disabled = true;
    try {
      if (!more) query = Object.fromEntries(new FormData(filters));
      const data = await call("actividad", {
        ...query,
        before: more ? before : undefined,
      });
      if (!more) part("entries").replaceChildren();
      part("entries").insertAdjacentHTML(
        "beforeend",
        entriesPage(data.entries),
      );
      older.hidden = data.entries.length < 50;
      before = data.entries.at(-1)?.id;
    } catch (err) {
      showError(err);
    } finally {
      older.disabled = false;
      filters.querySelector("button").disabled = false;
    }
  }
  filters.onsubmit = (e) => {
    e.preventDefault();
    entries(false);
  };
  older.onclick = () => entries(true);
  if (limited)
    part("players").innerHTML =
      `<h2>Jugadores</h2><form class="controls" id="lookup"><label>Buscar jugador<input type="search" maxlength="20" required></label><button>Ver ficha por nombre</button></form><div id="ficha"></div><div id="rank"></div>`;
  if (limited)
    part("lookup").onsubmit = (e) => {
      e.preventDefault();
      meet(view.q.trim());
    };
  async function doubts() {
    // What somebody is writing about a case is not thrown away.
    if (
      [...suspects.querySelectorAll("input")].some((o) => o.value) ||
      suspects.querySelector("[data-sure]")
    )
      return;
    draw(suspects, suspectsPage(await call("sospechas")));
  }
  async function count(fresh = false) {
    clearTimeout(slow);
    again.disabled = true;
    complaints().catch(showError);
    if (fresh && allow.manage)
      call("equipo")
        .then((data) => draw(part("roster"), roster(data.members, allow)))
        .catch(showError);
    letters().catch((err) => (status.textContent = err.message));
    if (allow.manage) doubts().catch(showError);
    try {
      if (limited) {
        const [stats, list] = await Promise.all([
          call("charla", { fresh }),
          call("jugadores", { fresh }),
        ]);
        draw(part("chat"), talk(stats));
        people = list;
        rank();
      } else {
        const m = await call("metricas", { fresh });
        for (const [id, write] of [
          ["growth", growthPage],
          ["funnel", funnelPage],
          ["world", worldPage],
          ["origins", originsPage],
          ["health", healthPage],
        ])
          draw(part(id), write(m));
        // After the numbers, to use the same count of the world.
        people = await call("jugadores", { fresh });
        if (!part("players").contains(document.activeElement))
          draw(part("players"), playersPage(people, view));
        else rank();
        sheet();
        foot.innerHTML = `Contado a las ${clock(m.now)}. Esta página leyó ${fmt(m.read.base + people.read)} filas de la base y ${fmt(m.read.world)} del mundo; ver quién está en línea lee ${fmt(foot.dataset.now)} cada ${SOON / 1000} segundos. Con la página cerrada o escondida no lee nada.`;
      }
    } catch (err) {
      status.textContent = err.message;
    }
    again.disabled = false;
    if (!ended) slow = setTimeout(() => document.hidden || count(), LATER);
  }

  // Players: the table and the page of one of them.
  const rank = () => {
    if (!people) return;
    if (part("rank"))
      draw(
        part("rank"),
        limited
          ? simpleList(people.players, view.q)
          : rankingTable(people, view),
      );
    sheet();
  };
  function sheet() {
    if (limited) {
      part("ficha").innerHTML = view.who ? simpleSheet(more) : "";
      return;
    }
    const node = part("ficha"),
      mine = people.players.find((p) => p.name === view.who);
    if (node)
      node.innerHTML = sheetPage(
        mine,
        more?.who === view.who ? more : null,
        people,
        allow.admin,
      );
  }
  async function meet(who) {
    view.who = who;
    more = null;
    rank();
    if (!who) return;
    part("ficha")?.scrollIntoView({ block: "nearest" });
    try {
      const data = await call("jugador", { who });
      if (view.who !== who) return;
      more = { ...data, who };
      sheet();
    } catch (err) {
      const node = part("ficha");
      if (node) node.innerHTML = `<p class="wait">${safe(err.message)}</p>`;
    }
  }
  page.addEventListener("input", (e) => {
    if (e.target.type !== "search") return;
    view.q = e.target.value;
    rank();
  });
  /** Gives the medal, changes it or takes it away. */
  async function honour(b, act, medalKind, merit) {
    b.disabled = true;
    try {
      await call("medalla", { act, medalKind, merit, who: view.who });
      await meet(view.who);
      status.textContent = "Listo.";
    } catch (err) {
      status.textContent = err.message;
      b.disabled = false;
    }
  }
  page.addEventListener("submit", (e) => {
    if (!e.target.matches(".medal")) return;
    e.preventDefault();
    const { kind, merit } = e.target.elements;
    honour(e.submitter, "dar", kind.value, merit.value);
  });
  page.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || (!limited && !people)) return;
    const { admin, all, apart, close, medal, sort, span, who } = b.dataset;
    if (who) meet(who === view.who && b.ariaExpanded === "true" ? "" : who);
    else if (close !== undefined) meet("");
    else if (all !== undefined) {
      view.all = true;
      rank();
    } else if (span) {
      view.span = Number(span);
      for (const o of b.parentNode.children) o.ariaPressed = String(o === b);
      rank();
    } else if (sort) {
      view.up = view.sort === sort && !view.up;
      view.sort = sort;
      rank();
    } else if (admin) {
      const reason = prompt(
        "Motivo para cambiar el permiso de anuncios de " + view.who,
      );
      if (!reason?.trim()) return;
      b.disabled = true;
      try {
        await call("anuncio", { act: admin, who: view.who, reason });
        await meet(view.who);
      } catch (err) {
        status.textContent = err.message;
        b.disabled = false;
      }
    } else if (medal) {
      honour(b, medal);
    } else if (apart) {
      b.disabled = true;
      try {
        await call("apartar", { act: apart, who: view.who });
        await Promise.all([crowd(true), count(true), meet(view.who)]);
      } catch (err) {
        status.textContent = err.message;
      }
    }
  });

  notes.onclick = async (e) => {
    const b = e.target.closest("[data-read]");
    if (!b) return;
    b.disabled = true;
    try {
      await letters([Number(b.dataset.read)]);
    } catch (err) {
      status.textContent = err.message;
      b.disabled = false;
    }
  };
  if (allow.manage)
    suspects.onclick = async (e) => {
      const given = e.target.closest("[data-punish]");
      if (given) return punish(given);
      const seen = e.target.closest("[data-looked]");
      if (seen) return look(seen);
      const b = e.target.closest("[data-verdict]");
      if (!b) return;
      const one = b.closest("[data-suspect]");
      b.disabled = true;
      try {
        const data = await call("fallar", {
          who: one.dataset.suspect,
          act: b.dataset.verdict,
          nota: one.querySelector("[data-note]").value,
        });
        draw(suspects, suspectsPage(data));
        status.textContent = "Listo.";
      } catch (err) {
        status.textContent = err.message;
        b.disabled = false;
      }
    };
  /** Says that a pact between two accounts was looked at. */
  async function look(b) {
    const box = b.closest("[data-pact]");
    b.disabled = true;
    try {
      const data = await call("pacto", {
        message: Number(box.dataset.pact),
        nota: box.querySelector('[name="nota"]').value,
      });
      draw(suspects, suspectsPage(data));
      status.textContent = "Listo.";
    } catch (err) {
      status.textContent = err.message;
      b.disabled = false;
    }
  }
  /** Suspends, lifts or answers. Suspending asks twice. */
  async function punish(b) {
    const box = b.closest("[data-sanction]"),
      { punish: act, sure } = b.dataset;
    const value = (name) => box.querySelector(`[name="${name}"]`)?.value;
    const who = box.dataset.who ?? value("who"),
      days = Number(value("days")) || 0;
    if (act === "suspender" && !sure) {
      b.dataset.sure = "1";
      b.textContent = `Confirmar: ${who || "sin nombre"}, ${days === 1 ? "1 día" : `${days} días`}`;
      return;
    }
    b.disabled = true;
    try {
      const data = await call("sancionar", {
        act,
        days,
        who,
        message: Number(box.dataset.sanction) || 0,
        nota: value("nota"),
      });
      draw(suspects, suspectsPage(data));
      status.textContent = "Listo.";
    } catch (err) {
      status.textContent = err.message;
      b.disabled = false;
    }
  }
  // What was confirmed is what was written then.
  suspects.oninput = (e) => {
    const b = e.target.closest("[data-sanction]")?.querySelector("[data-sure]");
    if (!b) return;
    delete b.dataset.sure;
    b.textContent = "Suspender";
  };
  reports.onclick = async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const reason =
      b.dataset.act === "nada"
        ? ""
        : prompt("Motivo de la medida de moderación");
    if (b.dataset.act !== "nada" && !reason?.trim()) return;
    const all = [...reports.querySelectorAll("button")];
    for (const o of all) o.disabled = true;
    try {
      const data = await call("resolver", {
        reason,
        message: Number(b.closest("[data-message]").dataset.message),
        act: b.dataset.act,
        days: Number(b.dataset.days) || 0,
      });
      reports.innerHTML = reportsPage(data.reports, allow.permanent);
      status.textContent = "Listo.";
    } catch (err) {
      status.textContent = err.message;
      for (const o of all) o.disabled = false;
    }
  };
  if (part("which"))
    part("which").onchange = async (e) => {
      generation++;
      world = e.target.value;
      view.who = "";
      more = null;
      people = null;
      for (const id of [
        "now",
        "growth",
        "funnel",
        "world",
        "origins",
        "health",
        "rank",
        "ficha",
      ])
        part(id)?.replaceChildren();
      if (!limited) part("players").replaceChildren();
      status.textContent = "Contando…";
      await crowd();
      await count();
    };
  again.onclick = () => {
    crowd(true);
    count(true);
  };
  // The whole world in one file, to keep it out of the server.
  if (copy)
    copy.onclick = async () => {
      copy.disabled = true;
      status.textContent = "Copiando el mundo…";
      try {
        const data = await call("respaldo"),
          link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify(data)], { type: "application/json" }),
        );
        link.download = `caudillos-${world ? world + "-" : ""}${new Date(data.at).toISOString().slice(0, 16).replace(/[T:]/g, "-")}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
        const { town = [], player = [] } = data.tables;
        status.textContent = `Respaldo bajado: ${player.length} ${player.length === 1 ? "caudillo" : "caudillos"} y ${town.length} asentamientos.`;
      } catch (err) {
        status.textContent = err.message;
      }
      copy.disabled = false;
    };
  let counted = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || ended) return;
    crowd();
    if (Date.now() - counted > LATER) {
      counted = Date.now();
      count();
    }
  });
  await crowd();
  await count();
}

// What each bar says, for the mouse and for the finger.
addEventListener("pointermove", (e) => {
  const tip = page.querySelector("#tip"),
    bar = e.target.closest?.("[data-tip]");
  if (!tip) return;
  tip.hidden = !bar;
  if (!bar) return;
  tip.textContent = bar.dataset.tip;
  tip.style.left =
    Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + "px";
  tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + "px";
});
open();
