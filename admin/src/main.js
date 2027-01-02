import "@fontsource/archivo/latin-500.css";
import "@fontsource/archivo/latin-700.css";
import "@fontsource/unna/latin-700.css";
import "./style.css";
import { reportsPage } from "./denuncias.js";
import { onlinePage } from "./enlinea.js";
import { clock, fmt, safe } from "./graficos.js";
import { playersPage, rankingTable, sheetPage } from "./jugadores.js";
import { funnelPage, growthPage, healthPage, originsPage } from "./metricas.js";
import { worldPage } from "./mundo.js";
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
  ["reports", "", "Denuncias"],
  ["notes", "Mensajes", ""],
  ["suspects", "Juego limpio", ""],
  ["growth", "Cómo viene", ""],
  ["funnel", "Nuevos", ""],
  ["players", "Jugadores", ""],
  ["world", "País", ""],
  ["origins", "Links", ""],
  ["health", "Cómo anda", ""],
];

async function ask(action, body = {}) {
  let response;
  try {
    response = await fetch("/api/dominios/" + action, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw Error("No se pudo conectar.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw Object.assign(Error(data.error || "El servidor no respondió bien."), {
      status: response.status,
    });
  return data;
}

function lost() {
  document.title = "Página no encontrada";
  page.innerHTML = `<main class="lost"><h1>Página no encontrada</h1><p><a href="/">Ir a Caudillos</a></p></main>`;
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
    return broken(err.message);
  }
  if (!session.staff) return lost();
  document.title = "Panel de Caudillos";
  // Everything is of one world, except the accounts and what people report.
  const worlds = (session.worlds ?? []).filter(
    ({ opens }) => opens !== null && opens <= Date.now(),
  );
  let world;
  page.innerHTML = `<header><h1>Panel de Caudillos</h1><span role="status">Contando…</span>${worlds.length > 1 ? `<select id="which" aria-label="Mundo">${worlds.map((w) => `<option value="${w.id}">${w.name}${w.season > 1 ? `, temporada ${w.season}` : ""}</option>`).join("")}</select>` : ""}<button id="copy">Bajar respaldo</button><button id="again" disabled>Actualizar</button><nav aria-label="Secciones">${PARTS.filter(
    ([, name]) => name,
  )
    .map(([id, name]) => `<a href="#${id}">${name}</a>`)
    .join(
      "",
    )}</nav></header><main>${PARTS.map(([id, name, label]) => `<section id="${id}" aria-label="${name || label}"></section>`).join("")}<footer></footer></main><div id="tip" hidden></div>`;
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
  let quick, slow, people, more;
  const call = (action, body) =>
    ask(action, { name: session.user, world, ...body }).catch((err) => {
      if (err.status === 401 || err.status === 404) lost();
      throw err;
    });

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
      draw(part("now"), onlinePage(data));
      foot.dataset.now = data.read;
      status.textContent = "En vivo, " + clock(Date.now());
    } catch (err) {
      status.textContent = err.message;
    }
    quick = setTimeout(() => document.hidden || crowd(), SOON);
  }
  async function complaints() {
    // The page may be newer than the server, which then has no chat.
    const data = await ask("denuncias", { name: session.user }).catch(
      () => null,
    );
    if (data)
      draw(reports, data.reports.length ? reportsPage(data.reports) : "");
  }
  async function letters(seenNotes) {
    draw(
      notes,
      notesPage(
        (await ask("recados", { name: session.user, seenNotes })).notes,
      ),
    );
  }
  async function doubts() {
    // What somebody is writing about a case is not thrown away.
    if (
      [...suspects.querySelectorAll("input")].some((o) => o.value) ||
      suspects.querySelector("[data-sure]")
    )
      return;
    draw(
      suspects,
      suspectsPage(await ask("sospechas", { name: session.user })),
    );
  }
  async function count(fresh = false) {
    clearTimeout(slow);
    again.disabled = true;
    complaints();
    letters().catch((err) => (status.textContent = err.message));
    doubts().catch((err) => (status.textContent = err.message));
    try {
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
    } catch (err) {
      status.textContent = err.message;
    }
    again.disabled = false;
    slow = setTimeout(() => document.hidden || count(), LATER);
  }

  // Players: the table and the page of one of them.
  const rank = () => {
    if (part("rank")) draw(part("rank"), rankingTable(people, view));
    sheet();
  };
  function sheet() {
    const node = part("ficha"),
      mine = people.players.find((p) => p.name === view.who);
    if (node)
      node.innerHTML = sheetPage(
        mine,
        more?.who === view.who ? more : null,
        people,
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
    if (!b || !people) return;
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
      b.disabled = true;
      try {
        await call("admin", { act: admin, who: view.who });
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
  suspects.onclick = async (e) => {
    const given = e.target.closest("[data-punish]");
    if (given) return punish(given);
    const b = e.target.closest("[data-verdict]");
    if (!b) return;
    const one = b.closest("[data-suspect]");
    b.disabled = true;
    try {
      const data = await ask("fallar", {
        name: session.user,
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
      const data = await ask("sancionar", {
        name: session.user,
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
    const all = [...reports.querySelectorAll("button")];
    for (const o of all) o.disabled = true;
    try {
      const data = await ask("resolver", {
        name: session.user,
        message: Number(b.closest("[data-message]").dataset.message),
        act: b.dataset.act,
        days: Number(b.dataset.days) || 0,
      });
      reports.innerHTML = reportsPage(data.reports);
      status.textContent = "Listo.";
    } catch (err) {
      status.textContent = err.message;
      for (const o of all) o.disabled = false;
    }
  };
  if (part("which"))
    part("which").onchange = async (e) => {
      world = e.target.value;
      view.who = "";
      more = null;
      status.textContent = "Contando…";
      await crowd();
      await count();
    };
  again.onclick = () => {
    crowd(true);
    count(true);
  };
  // The whole world in one file, to keep it out of the server.
  copy.onclick = async () => {
    copy.disabled = true;
    status.textContent = "Copiando el mundo…";
    try {
      const data = await ask("respaldo", { name: session.user, world }),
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
    if (document.hidden) return;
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
