import { names } from "./game.js";

/** What a soldier does on his own, in the order of the rules: what fits in the
 * panel, its whole name and what it means. */
export const POSTURES = [
  ["Ataque", "Ataque", "Persiguen a quien vean, hasta donde sea."],
  ["Defensiva", "Defensiva", "Pelean cerca y vuelven a su lugar."],
  [
    "Mantener",
    "Mantener posición",
    "No se mueven. Pelean con quien tengan a tiro.",
  ],
  [
    "Alto el fuego",
    "Alto el fuego",
    "No atacan aunque les peguen. Con cualquier otra postura vuelve el fuego a discreción.",
  ],
];
/** How they stand, told the same way. */
export const FORMATIONS = [
  ["Línea", "Línea", "Sin ventajas ni desventajas."],
  [
    "Abierta",
    "Abierta, en guerrilla",
    "Menos daño de fusiles y torres, más de los jinetes.",
  ],
  [
    "Cerrada",
    "Cerrada, en cuadro",
    "Menos daño de los jinetes, más de fusiles y torres. Marchan más lento. Solo a pie.",
  ],
];
/** Seconds it takes to form, as in the rules. */
export const DRILL = 4;
const soldiers = ({ w, me }, ids) =>
  ids.filter((i) => w[i] > 1 && w[i] <= 4 && w[i + 1] === me);
/** Practice also has buildings and workers. Keep their orders when selected. */
export const commandsTroops = (game, ids) =>
  game.battle || (ids.length > 0 && soldiers(game, ids).length === ids.length);

/** On a phone, open practice with the same command as a battle. */
export const firstSelection = (game, phone, army) =>
  game.battle || (phone && army.length) ? army : [game.bases[game.me]];

/** The postures there are among your soldiers of a selection. */
export function postures(game, ids) {
  const men = soldiers(game, ids);
  return [...new Set(men.map((i) => game.w[i + 12]))].sort();
}
/** And the formations, also of those still changing: the slot holds four times
 * the formation and, up to one more or less, how formed they are. */
export function formations(game, ids) {
  const men = soldiers(game, ids).filter((i) => game.w[i] !== 3.5);
  return [...new Set(men.map((i) => Math.round(game.w[i + 13] / 4)))].sort();
}
/** Whether somebody there can close ranks, which riders cannot. */
export const infantry = (game, ids) =>
  soldiers(game, ids).some((i) => game.w[i] < 3.5);

export function producer(w, i, me = 0) {
  return !!i && w[i + 1] === me && (w[i] === 5 || w[i] === 7) && !w[i + 11];
}

function task(w, j, me) {
  if (!j) return "Mover";
  if (w[j + 1] === 1 - me) return w[j] === 17 ? "Abrir brecha" : "Atacar";
  if (w[j + 11] > 0) return "Construir";
  if (w[j] >= 9) return w[j] === 9 ? "Cultivar" : "Recolectar";
  return "Reparar";
}
export function intent(game, selected, j, x, z) {
  const { w, me } = game;
  const i = selected[0],
    rally = producer(w, i, me);
  if (!i || w[i + 1] !== me || (!rally && w[i] > 4))
    return { error: "Seleccioná una unidad, la comandancia o un cuartel" };
  if (!j && !game.land(x, z, 0.2)) return { error: "Destino inaccesible" };
  if (j && w[j + 1] === me && w[j] < 5)
    return { error: "Elegí el terreno para mover" };
  if (j && w[j + 1] !== 1 - me) {
    const worker = rally ? w[i] === 5 : selected.some((n) => w[n] === 1);
    if (!worker)
      return {
        error: rally
          ? "El cuartel admite terreno o enemigos"
          : "Necesitás un peón",
      };
    if (!rally && w[j] < 9 && !w[j + 11] && w[j + 4] >= w[j + 5])
      return { error: "Edificio en perfecto estado" };
  }
  return { rally, label: task(w, j, me) + (j ? " · " + names[w[j]] : " aquí") };
}

/** With a finger there is no right button, no Shift and no Esc. The styles hide
 * the keys under this same condition. */
export const byTouch = () =>
  globalThis.matchMedia?.("(pointer: coarse)").matches ?? false;

/** What is said over the field and in the panel, for a mouse and for a finger. */
export const WORDS = {
  mouse: {
    build: "Clic para construir · Esc para cancelar",
    advance: "Clic para avanzar peleando · Esc para cancelar",
    choose: "Clic para seleccionar · Arrastrá para agrupar",
    join: "Mayús + clic para agrupar",
    order: (what) => `Clic derecho para ${what}`,
    move: "Clic derecho para mover · Mayús + clic para agrupar",
    work: "Clic derecho en recurso, suelo o edificio",
    rally: "Clic derecho en suelo o enemigo",
  },
  finger: {
    build: "Tocá dónde construir",
    advance: "Tocá hasta dónde avanzar peleando",
    choose: "Tocá una unidad o un edificio",
    join: "Tocá para seleccionar",
    order: (what) => `Tocá para ${what}`,
    move: "Tocá adónde ir",
    work: "Tocá un recurso, el suelo o un edificio",
    rally: "Tocá el suelo o un enemigo",
  },
};
const words = () => WORDS[byTouch() ? "finger" : "mouse"];

export function productionPanel({ tile, flag, close, notice, update, paused }) {
  const $ = (q) => document.querySelector(q);
  const panel = $("#production"),
    line = $("#route line"),
    marker = $("#marker"),
    hint = $("#hint");
  let key = "",
    activeGame;
  function draw(game, selected) {
    const { w, me } = game,
      i = selected[0];
    if (activeGame !== game) {
      key = "";
      activeGame = game;
    }
    const visible = producer(w, i, me);
    panel.hidden = !visible;
    if (!visible) {
      key = "";
      return;
    }
    const queue = [12, 14, 15, 16, 17].map((n) => w[i + n]);
    const j = w[i + 23],
      active = w[i + 22],
      label = active
        ? j
          ? task(w, j, me) + " · " + names[w[j]]
          : "Punto de reunión"
        : w[i] === 5
          ? words().work
          : words().rally;
    const next = [i, ...queue, label].join(":");
    if (next !== key) {
      key = next;
      panel.innerHTML = `<div class="slots">${queue.map((k, n) => (k ? `<button data-slot="${n}" aria-label="Cancelar ${names[k]}" data-tip="${names[k]} · Clic para cancelar y recuperar recursos">${k === 14 ? "II" : tile(k, game.skins[me])}<b>×</b></button>` : "<span></span>")).join("")}</div>
        <div class="destination">${flag}<span>${label}</span>${active ? `<button id="clear" aria-label="Quitar destino" data-tip="Quitar destino">${close}</button>` : ""}</div>`;
      panel.querySelectorAll("[data-slot]").forEach(
        (b) =>
          (b.onclick = () => {
            if (paused()) return notice("Reanudá la partida para cancelar");
            if (game.act([[6, [i], 0, Number(b.dataset.slot)]])[0] > 0)
              notice("Producción cancelada · Recursos devueltos", 1350);
            $("#tooltip").hidden = true;
            update();
          }),
      );
      if (active)
        $("#clear").onclick = () => {
          game.act([[5, [i]]]);
          $("#tooltip").hidden = true;
          update();
        };
    }
  }
  function track(
    game,
    world,
    selected,
    hover,
    pointer,
    drag,
    count,
    building,
    aiming,
  ) {
    const { w, me } = game,
      i = selected[0],
      rally = producer(w, i, me),
      active = rally && w[i + 22];
    if (marker.hidden === !!active) marker.hidden = !active;
    $("#route").style.display = active ? "block" : "none";
    if (active) {
      const j = w[i + 23];
      const [x, y] = world.screen(
        j ? w[j + 2] : w[i + 8],
        0.25 + world.floor(j ? w[j + 2] : w[i + 8], j ? w[j + 3] : w[i + 9]),
        j ? w[j + 3] : w[i + 9],
      );
      const [a, b] = world.screen(
        w[i + 2],
        0.25 + world.floor(w[i + 2], w[i + 3]),
        w[i + 3],
      );
      line.setAttribute("x1", a);
      line.setAttribute("y1", b);
      line.setAttribute("x2", x);
      line.setAttribute("y2", y);
      marker.style.transform = `translate(${x}px,${y}px)`;
      marker.classList.toggle("attack", !!j && w[j + 1] === 1 - me);
    }
    let text;
    if (building) text = words().build;
    else if (aiming) text = words().advance;
    else if (drag?.pan) text = "Soltá para dejar de mover la cámara";
    else if (drag) text = "Unidades en el recuadro · " + count;
    else if (!i || w[i + 1] !== me || (!rally && w[i] > 4))
      text = words().choose;
    else if (hover) {
      const action = intent(game, selected, hover, ...world.spot(...pointer));
      text =
        names[w[hover]] +
        " · " +
        (action.error
          ? w[hover + 1] === me && w[hover] < 5
            ? words().join
            : action.error
          : words().order(
              (rally ? "asignar · " : "") + task(w, hover, me).toLowerCase(),
            ));
    } else if (rally) text = "";
    else text = words().move;
    if (hint.textContent !== text) hint.textContent = text;
  }
  return { draw, track };
}
