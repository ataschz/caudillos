import { civs, safe, skills } from "./game.js";
import { THEM } from "./epoca.js";
import { HOMELANDS } from "../../reglas/tierras.js";
import { eitherOf } from "./mapa.js";
import { factionSize, MAIN } from "./mundos.js";
import { livery } from "./world.js";

const $ = (selector) => document.querySelector(selector);
const motifs = ["Sol", "Estrella", "Cóndor", "Lanzas"];
const symbols = [
  '<circle cy="-2" r="8"/>' +
    Array.from(
      { length: 12 },
      (_, i) =>
        `<path transform="translate(0 -2) rotate(${30 * i})" d="M-2 -10L0 -18 2 -10Z"/>`,
    ).join(""),
  '<path d="M0 -21L5 -8 19 -8 8 1 12 16 0 7 -12 16 -8 1 -19 -8 -5 -8Z"/>',
  '<path d="M0 -7L2 -12 8 -11 4 -8 4 -5 22 -14 18 -6 21 -7 13 0 5 1 9 10 0 15 -9 10 -5 1 -13 0 -21 -7 -18 -6 -22 -14Z"/>',
  [-38, 38]
    .map(
      (a) =>
        `<path transform="rotate(${a})" d="M0 -24L4 -11 1 -12 1 19 -1 19 -1 -12 -4 -11Z"/>`,
    )
    .join(""),
];
/** A branch of laurel up each side: short, or up to the top. */
const laurels = (leaves) =>
  [1, -1]
    .map(
      (side) =>
        `<g transform="translate(32 36) scale(${side} 1)">${Array.from(
          { length: leaves },
          (_, n) => {
            const at = 78 - n * 21;
            return `<path transform="rotate(${at}) translate(37 0) rotate(${n % 2 ? -62 : -112})" d="M-1 0Q5 -6 13 0Q5 6 -1 0Z"/>`;
          },
        ).join("")}</g>`,
    )
    .join("");
/** `honour` is how many laurels they earned bringing friends: 0, 1 or 2. */
export function shield(faction, emblem, honour = 0) {
  const field = livery[faction].css,
    ink = faction === 0 || faction === 3 ? "#1d1a17" : "#efe7d6";
  const frame = honour ? "-16 -8 96 92" : "0 0 64 72",
    around = honour
      ? `<g fill="#d8a24a" stroke="#14110f" stroke-width="1.5">${laurels(honour > 1 ? 7 : 3)}</g>`
      : "";
  return `<svg class="shield${honour ? " laureled" : ""}" viewBox="${frame}" aria-hidden="true">${around}<path d="M4 3H60V36Q60 56 32 70Q4 56 4 36Z" fill="${field}" stroke="#14110f" stroke-width="3"/><g fill="${ink}" transform="translate(32 33) scale(1.05)">${symbols[emblem]}</g></svg>`;
}
/** The shield of a whole faction, with its own emblem. */
export const banner = (faction) => shield(faction, [1, 0, 0, 2, 3][faction]);

/** How long a skill stays once it is changed, with a town: see cuentas.ts. */
const REST = 7 * 86_400_000;
const dated = (at) =>
  new Date(at).toLocaleDateString("es-AR", { day: "numeric", month: "long" });

/** `side` is the faction in the world on screen, once it cannot be changed from
 * here: they already have a town, or it is chosen when arriving there. `host` is
 * whoever invited them, whose faction is offered first. With a town, `settled`,
 * the skill changes once a week. */
export function editLeader({
  accounts,
  modal,
  tile,
  portrait,
  done,
  side,
  host,
  settled,
}) {
  const existing = accounts.player.caudillo;
  const draft = existing
    ? { ...existing }
    : {
        first: "",
        last: "",
        story: "",
        portrait: 0,
        emblem: 0,
        skill: 1,
        faction: host?.faction ?? 2,
      };
  const revision = accounts.player.caudilloRevision,
    until = accounts.player.skillUntil,
    resting = settled && Date.now() < until;
  const choices = [2, 3, 4, 0, 1];
  let sizes;
  /** How big each one is in the first world, whose faction is the one of the
   * account. Without an answer they choose as always. */
  async function weigh() {
    sizes ??= await accounts
      .signs()
      .then((all) => all.find((w) => w.id === MAIN)?.sizes)
      .catch(() => undefined);
    for (const el of document.querySelectorAll("[data-band] [data-size]"))
      el.innerHTML = factionSize(sizes, Number(el.dataset.size));
  }
  function factions() {
    modal(
      "Elegí tu facción",
      "roster",
      `
      ${host && host.faction !== null ? `<p class="convite"><b>${safe(host.user)}</b>, que te invitó, está con ${THEM[host.faction]}. Elegí la misma si querés fundar cerca.</p>` : ""}
      <div class="roster-grid">
        <div class="bands">${choices.map((i, n) => `<button data-band="${i}">${banner(i)}<span>${civs[i][0]}<em>${civs[i][2]} · ${n < 3 ? "Federal" : "Unitaria"}</em><span data-size="${i}"></span></span></button>`).join("")}</div>
        <section id="allegiance" aria-live="polite"></section>
      </div>
      <footer><button id="leave-editor">${existing ? "Cancelar" : "Mi cuenta"}</button><button class="primary" id="to-leader">Continuar</button></footer>`,
    );
    function pick(i) {
      draft.faction = i;
      document.documentElement.style.setProperty("--divisa", livery[i].css);
      const [name, bonus, , leader, , unit, , building] = civs[i];
      document
        .querySelectorAll("[data-band]")
        .forEach((b) =>
          b.setAttribute("aria-pressed", Number(b.dataset.band) === i),
        );
      $("#allegiance").innerHTML =
        `<h2>${leader}</h2><p>${name}, ${civs[i][2]}. ${bonus}</p><p>Tu primer pueblo va en ${eitherOf(HOMELANDS[i])}.</p><div class="specialties"><figure>${tile(civs[i][4], i)}<figcaption>${unit}</figcaption></figure><figure>${tile(civs[i][6], i)}<figcaption>${building}</figcaption></figure></div>`;
    }
    pick(draft.faction);
    weigh();
    document
      .querySelectorAll("[data-band]")
      .forEach((b) => (b.onclick = () => pick(Number(b.dataset.band))));
    $("#to-leader").onclick = identity;
    $("#leave-editor").onclick = existing ? done : accounts.profile;
  }
  function identity() {
    modal(
      existing ? "Editá tu caudillo" : "Creá tu caudillo",
      "roster",
      `
    ${side === undefined ? `<button id="back-bands" type="button">${civs[draft.faction][0]}. Cambiar facción</button>` : `<p>${civs[side][0]}</p>`}
    <form id="leader-form">
      <div class="roster-grid">
        <section>
          <div class="likeness"></div>
          <div class="faces">${Array.from({ length: 8 }, (_, n) => `<button type="button" aria-label="Retrato ${n + 1}" data-portrait="${n}">${portrait(n)}</button>`).join("")}</div>
        </section>
        <section>
          <div class="personal">${["Nombre", "Apellido"].map((label, i) => `<label>${label}<input required maxlength="28" autocomplete="off" name="${i ? "last" : "first"}" placeholder="${i ? "Sosa" : "Cruz"}"></label>`).join("")}</div>
          <label>Historia opcional<textarea rows="2" name="story" maxlength="280" placeholder="¿De dónde venís y por qué peleás?"></textarea></label>
          <label for="skill">Habilidad</label><select name="skill" id="skill" ${resting ? "disabled" : ""}>${skills
            .slice(1)
            .map(([skill], i) => `<option value="${i + 1}">${skill}</option>`)
            .join("")}</select>
          <div id="talent" aria-live="polite"></div>
          <div id="oath" role="alert"></div>
          ${settled ? `<small>${resting ? `Podés cambiar la habilidad de nuevo el ${dated(until)}.` : "Con un pueblo fundado, la habilidad se cambia una vez cada 7 días."}</small>` : ""}
          <div class="emblems">Escudo ${motifs.map((title, i) => `<button type="button" title="${title}" aria-label="${title}" data-emblem="${i}">${shield(side ?? draft.faction, i)}</button>`).join("")}</div>
        </section>
      </div>
      <div id="account-status" role="status"></div>
      <footer><button type="button" id="leave-editor">${existing ? "Cancelar" : "Mi cuenta"}</button><button class="primary" type="submit">${existing ? "Guardar cambios" : "Crear caudillo"}</button></footer>
    </form>`,
    );
    const form = $("#leader-form");
    let sure = false;
    /** What the skill does, in the world and in a practice battle. */
    function tell() {
      const [, practice, world] = skills[draft.skill];
      $("#talent").innerHTML =
        `<p>${world}</p><small>En una práctica: ${practice[0].toLowerCase()}${practice.slice(1)}</small>`;
      sure = false;
      $("#oath").textContent = "";
      if (existing) $("#leader-form .primary").textContent = "Guardar cambios";
    }
    for (const key of ["first", "last", "story", "skill"]) {
      const input = form.elements[key];
      input.value = draft[key];
      input.oninput = () => {
        draft[key] = key === "skill" ? Number(input.value) : input.value;
        tell();
      };
    }
    tell();
    function preview() {
      $(".likeness").innerHTML =
        portrait(draft.portrait) + shield(side ?? draft.faction, draft.emblem);
      for (const field of ["portrait", "emblem"]) {
        form.querySelectorAll("[data-" + field + "]").forEach((b) => {
          const choice = Number(b.dataset[field]);
          b.setAttribute("aria-pressed", choice === draft[field]);
          b.onclick = () => {
            draft[field] = choice;
            preview();
          };
        });
      }
    }
    preview();
    if ($("#back-bands")) $("#back-bands").onclick = factions;
    $("#leave-editor").onclick = existing ? done : accounts.profile;
    form.onsubmit = (e) => {
      e.preventDefault();
      // It cannot be undone for a week, so it is asked before and not after.
      if (settled && draft.skill !== existing?.skill && !sure) {
        sure = true;
        $("#oath").textContent =
          `Vas a cambiar tu habilidad a ${skills[draft.skill][0]}. No la podés volver a cambiar hasta el ${dated(Date.now() + REST)}.`;
        $("#leader-form .primary").textContent = "Sí, cambiarla";
        $("#oath").scrollIntoView({ block: "nearest" });
        return;
      }
      accounts.saveCaudillo(draft, revision, done);
    };
  }
  if (existing) identity();
  else factions();
}
