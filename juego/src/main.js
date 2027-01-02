import { banner, editLeader, shield } from "./caudillo.js";
import { homebound, RIDER } from "./auxiliares.js";
import { seals } from "./sellos.js";
import { inField, NAMED, reformed, UNITS } from "./unidades.js";
import { isRaid } from "./naciones.js";
import "@fontsource/unna/latin-700.css";
import "@fontsource/archivo/latin-500.css";
import "@fontsource/archivo/latin-700.css";
import "./style.css";
import "./vestido.css";
import "./colores.css";
import "./bordes.css";
import {
  Copy,
  createElement,
  MessageCircle,
  UserPlus,
  Users,
  ChevronDown,
  ChevronRight,
  Pause,
  Play,
  Menu,
  Swords,
  Volume2,
  VolumeX,
  WheatOff,
  Eye,
  Mountain,
  Trees,
  Flag,
  Handshake,
  LocateFixed,
  BookMarked,
  BookOpen,
  Home,
  Hand,
  Castle,
  Church,
  Pickaxe,
  Heart,
  UserRoundSearch,
  Save,
  FolderOpen,
  X,
  ChevronsUp,
  MousePointerClick,
  MessagesSquare,
  Move,
  Gauge,
  Moon,
  Palette,
  Activity,
  ChartColumn,
  Megaphone,
  AtSign,
  BellRing,
  Globe,
  ListOrdered,
  Shield,
  Star,
  Settings,
  Sword,
  Pin,
  Ban,
  Plus,
  RefreshCw,
  Ellipsis,
  Undo2,
} from "lucide";

import {
  play,
  reader,
  say,
  setMood,
  setVolume,
  switched,
  toggle,
  wanted,
} from "./sonido.js";
import { DISCORD, playerAccounts } from "./accounts.js";
import { bookLink } from "./ayuda.js";
import {
  byTouch,
  commandsTroops,
  DRILL,
  firstSelection,
  FORMATIONS,
  formations,
  infantry,
  POSTURES,
  postures,
  producer,
  intent,
  productionPanel,
} from "./orders.js";
import { HIGH } from "./lomas.js";
import { Stages, posts } from "./etapas.js";
import { Groups, digit } from "./grupos.js";
import { refuge, small, Thumb } from "./pulgar.js";
import "./pulgar.css";
import { Sample, share } from "./muestra.js";
import { Duel, Siege } from "./duel.js";
import { realm as openRealm } from "./mundo.js";
import {
  doors,
  elective,
  nextSeason,
  seasonName,
  shelf,
  welcome,
} from "./mundos.js";
import { meter } from "./medidor.js";
import { version } from "./version.js";
import { battlePace, budgetOf, GRAPHICS, keptLevel } from "./ritmo.js";
import {
  isPlain,
  LOOKS,
  paperOf,
  PAPERS,
  wearChosen,
  wearKept,
  wearLook,
} from "./tema.js";
import { mostSize, rearrange, size } from "./tamano.js";
import { workshop } from "./taller.js";
import {
  addressOf,
  handbook,
  requested,
  TITLE as CARTILLA,
} from "./cartilla.js";
import { chronicle } from "./cronica.js";
import { ending } from "./epoca.js";
import { inviting } from "./invitaciones.js";
import { scoreboard } from "./marcador.js";
import { newsroom, published } from "./novedades.js";
import { phoneNotices, ready } from "./push.js";
import { noticeCard } from "./tarjeta.js";
import { installer } from "./instalar.js";
import { GLIDE, LEAST, Rig } from "./camara.js";
import { grip, heading, heart, steers, WRITING } from "./teclas.js";
import { World, loadArt, needsDetail } from "./world.js";
import {
  cloth,
  COLOURS,
  coloursKept,
  EMPIRE,
  isClear,
  livery,
  NOBODY,
  onColours,
  wearColours,
} from "./pano.js";
import { CANNON } from "./elenco.js";
import { inBattle, STAKES, trench } from "./zanja.js";
import { tile, portrait, plan, dye } from "./icons.js";
import {
  Game,
  battleground,
  clamp,
  civs,
  skills,
  unitName,
  maps,
  names,
  resources,
  rulebook,
} from "./game.js";

const $ = (q) => document.querySelector(q);
const icon = (name, size = 22) =>
  createElement(name, { width: size, height: size, "stroke-width": 1.7 })
    .outerHTML;
/** Men seen from above: in line, open and closed. */
const [inLine, spread, closed] = [
  [4, 12, 20].flatMap((x) => [9, 15].map((y) => [x, y])),
  [
    [3, 4],
    [21, 4],
    [12, 12],
    [3, 20],
    [21, 20],
  ],
  [7.5, 12, 16.5].flatMap((x) => [7.5, 12, 16.5].map((y) => [x, y])),
].map((men) =>
  men.map(([cx, cy]) => ["circle", { cx, cy, r: 1.5, fill: "currentColor" }]),
);
/** Buttons to choose one thing for the whole selection. */
const choices = (id, name, list, icons) =>
  `<div id="${id}" class="choice" role="group" aria-label="${name}">${list.map(([label, whole, what], n) => `<button data-pick="${n}" data-tip="${whole}\n${what}" aria-label="${whole}. ${what}">${icon(icons[n], 16)}${label}</button>`).join("")}</div>`;
const clock = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
const field = $("#field");
$("#hud").innerHTML = `
 <button hidden id="leader-pin" aria-label="Seleccionar caudillo"></button>
 <svg id="route" width="100%" height="100%"><line stroke="#ece4d2" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/></svg>
 <div id="marker">${icon(Flag, 26)}</div>
 <div id="interface">
  <header id="bar">
   <button id="faction" data-tip="Caudillo y mapa"><span class="pennant"></span><span><h2></h2><small></small></span></button>
   <div id="stock">${[...resources, "Población"].map((name, i) => '<div data-tip="' + name + '">' + (i === 4 ? icon(Users, 18) : tile(["alimento", "madera", "oro", "piedra"][i])) + "<b></b></div>").join("")}</div>
   <div id="tally"></div>
   <div id="controls"><time>00:00</time><button id="pause" aria-label="Pausa" data-tip="Pausa · Espacio">${icon(Pause, 17)}</button><button id="speed" data-tip="Velocidad de juego">1×</button><button id="menu" aria-label="Menú" data-tip="Menú · Esc">${icon(Menu, 20)}</button><span id="alpha">Alpha</span></div>
  </header>
  <section id="console">
   <div id="ranks" hidden><div id="groups" role="group" aria-label="Grupos"></div><div id="squad" hidden></div></div>
   <div id="production" hidden></div>
   <div id="info"></div>
   <div id="commands"></div>
   <div id="stance" hidden>${choices("posture", "Postura", POSTURES, [Swords, Shield, Pin, Ban])}${choices("shape", "Formación", FORMATIONS, [inLine, spread, closed])}</div>
  </section>
  <div id="hint"></div>
  <aside id="chart"><canvas id="mini" width="400" height="320"></canvas><div id="region"></div><button id="locate" data-tip="Ir a tu comandancia · H">${icon(LocateFixed, 16)}</button></aside>
 </div>
 <div id="dragbox"></div><div id="notice" role="status"></div><div id="tooltip"></div><div id="bars"></div><div id="sellos"></div>
 <div id="veil" hidden><section id="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1"></section></div>
 <div id="loading"><h1>Caudillos</h1><p>Comprobando sesión…</p></div>`;
// Whoever touches the camera stops it from following the charge.
const rig = new Rig({ touched: () => (escort = null) });
// Keys of the orders that have none of their own.
const LETTERS = "QERTYUO";
let world,
  game,
  w,
  selected = [],
  commanding = false,
  hover = 0,
  speed = 1,
  paused = false,
  mode = "entry",
  building = 0,
  aiming = false, // choosing where to advance
  arming = 0, // until when the next number keeps a group
  groups = new Groups(),
  stages = new Stages(),
  keys = new Set(),
  drag = null,
  pointer = [0, 0],
  onField = false,
  edge = [0, 0],
  previewIds = null,
  timeAccumulator = 0,
  dirty = "",
  noticeTimer,
  hotkeys = [],
  miniBg,
  dragMini = false;
const mini = $("#mini"),
  mc = mini.getContext("2d", { willReadFrequently: true });
const tooltip = $("#tooltip");
const ui = $("#interface");
/** The dialog takes its new size on letting go: the control would run away from
 * under the finger. */
const settle = () =>
  document.documentElement.style.setProperty("--escala-hoja", size.now);
const scaleKey = "caudillos-escala";
const defaultScale = 100;
let uiScale = defaultScale;
/** `room` makes place in the world for the new size. */
function applyScale(value, persist = true, room = realm.resize) {
  const most = mostSize(innerWidth, innerHeight);
  uiScale = clamp(Math.round(value / 5) * 5, 70, persist ? most : 130);
  // What was chosen on a bigger screen is kept for when it is back.
  const shown = Math.min(uiScale, most);
  if (size.now !== shown / 100)
    room(() => {
      size.now = shown / 100;
      document.documentElement.style.setProperty("--escala", size.now);
      rearrange();
    });
  if ($("#ui-scale")) {
    $("#ui-scale").max = most;
    $("#ui-scale").value = shown;
    $("#ui-value").textContent = shown + " %";
    $("#ui-scale").setAttribute("aria-valuetext", shown + " %");
  }
  tooltip.hidden = true;
  if (persist) {
    try {
      localStorage.setItem(scaleKey, String(uiScale));
    } catch {}
  }
}
try {
  const saved = Number(localStorage.getItem(scaleKey));
  if (saved >= 70 && saved <= 130) uiScale = saved;
} catch {}
applyScale(uiScale, false, (change) => change());
settle();
wearKept();
coloursKept();
// How much to spare: 0 paints everything, 1 half the pictures with less detail
// and 2 the least that can be played. Whoever cannot keep up goes to 1 alone,
// and is tried again a week later. What a person chose is never touched.
let saving = 0,
  chosen = false;
try {
  const kept = localStorage.getItem("caudillos-ahorro") ?? "";
  ({ level: saving, chosen } = keptLevel(kept, Date.now()));
} catch {}
// Nobody has touched anything since then.
let touched = performance.now();
for (const what of ["pointermove", "pointerdown", "wheel", "keydown", "focus"])
  addEventListener(what, () => (touched = performance.now()), {
    capture: true,
    passive: true,
  });
/** This machine needs the light graphics. */
function relieve() {
  if (saving || chosen) return;
  saving = 1;
  try {
    localStorage.setItem("caudillos-ahorro", "auto:" + Date.now());
  } catch {}
  applyPower();
  world.resize();
  notice(
    "Pasamos a gráficos livianos para que ande fluido. Se cambia en el menú, en Ajustes.",
    6000,
  );
}
function applyPower() {
  if (!world) return;
  rig.attach(world);
  world.beaten = relieve;
  world.maxRatio = [Math.min(devicePixelRatio || 1, 1.5), 1, 0.75][saving];
  world.ratio = Math.min(world.ratio, world.maxRatio);
  world.still = saving === 2;
  world.prepare(needsDetail(saving, chosen), saving > 0).catch(() => {});
  world.watch(panel.on);
}
async function raise() {
  world ??= await World.create(field, needsDetail(saving, chosen), saving > 0);
  applyPower();
  // Without a graphics card there is nothing to try.
  if (world.software) relieve();
}
const production = productionPanel({
  tile,
  flag: icon(Flag, 14),
  close: icon(X, 14),
  notice,
  update,
  paused: () => paused,
});
const saveKey = () => "dominios-v1-" + accounts.player.user.toLowerCase();
let mod;
async function launch(civ, map, enemy, saved = null, duel = null) {
  if (!accounts.player?.caudillo || !$("#loading").hidden) return;
  if (!duel) leaveRoom();
  $("#loading p").textContent = "Preparando el campo de batalla…";
  $("#loading").hidden = false;
  realm.close();
  try {
    if (!duel) mod = (await getEngine()).module;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    await raise();
    if (duel) await joinField(duel);
    else
      start(
        saved
          ? Game.restore(mod, saved)
          : new Game(
              mod,
              civ,
              battleground(engine.rule, map),
              enemy,
              accounts.player.caudillo.skill,
            ),
        !!saved,
      );
  } catch (err) {
    console.error(err);
    meter.fault(err);
    if (duel) leaveRoom();
    $("#loading").hidden = true;
    notice(
      "No se pudo iniciar. Revisá tu conexión y que el navegador tenga WebGL 2.",
      5500,
    );
  }
}
function start(match, saved = false) {
  game = match;
  const { me, link } = game,
    civ = game.civs[me],
    skin = game.skins[me],
    foe = game.leaders[1 - me];
  const leader = (game.leaders[me] ??= game.battle
    ? null
    : { ...accounts.player.caudillo });
  document.body.classList.remove("entry");
  document.body.classList.toggle("fighting", !!game.battle);
  w = game.w;
  world.load(game);
  world.reach = law(315);
  thumb.begin();
  rig.stop();
  rig.least = LEAST;
  setMood("batalla");
  selected = firstSelection(game, small(), troops());
  groups = new Groups(game.id ?? link?.code);
  stages = new Stages();
  hover = 0;
  dirty = "";
  timeAccumulator = 0;
  speed = 1;
  paused = false;
  $("#speed").textContent = "1×";
  $("#pause").innerHTML = icon(Pause, 17);
  document.documentElement.style.setProperty("--divisa", cloth(skin));
  game.skins.forEach(dye);
  for (const id of ["#pause", "#speed"]) $(id).hidden = !!link;
  $("#faction h2").textContent = leader.first + " " + leader.last;
  $(".pennant").innerHTML = shield(civ, leader.emblem);
  const pin = $("#leader-pin");
  pin.innerHTML = shield(civ, leader.emblem);
  pin.dataset.tip = leader.first + " " + leader.last + " · C";
  pin.onclick = () => {
    const leader = game.leader();
    if (leader) select([leader]);
  };
  pin.hidden = true;
  $("#faction").dataset.tip =
    civs[civ][0] +
    "\n" +
    civs[civ][1] +
    "\n" +
    skills[w[game.head + 9]][0] +
    (link ? "" : " · Clic para cambiar de caudillo o mapa");
  if (saved && !w[13])
    setTimeout(
      () =>
        notice(
          "Partida de la primera Alpha. Tu caudillo participa en escaramuzas nuevas.",
          5500,
        ),
      200,
    );
  $("#region").textContent = game.battle
    ? game.place
    : foe
      ? "Contra " + foe.first + " " + foe.last
      : maps[game.map][0];
  close();
  cancel();
  chartBase();
  update();
  if (game.battle) {
    // Look at your own line, with the enemy ahead.
    const line = troops();
    const mean = (k) => line.reduce((s, i) => s + w[i + k], 0) / line.length;
    if (line.length) [world.x, world.z] = [mean(2) * 0.8, mean(3) * 0.8];
    world.focus();
  } else if (me) {
    world.x = w[game.bases[me] + 2];
    world.z = w[game.bases[me] + 3];
    world.focus();
  }
  world.draw(selected, hover, 0);
  last = 0;
  $("#loading").hidden = true;
}
function notice(text, timeout = 2600) {
  clearTimeout(noticeTimer);
  $("#notice").textContent = text;
  $("#notice").classList.add("show");
  if (timeout)
    noticeTimer = setTimeout(
      () => $("#notice").classList.remove("show"),
      timeout,
    );
}
function cancel() {
  building = 0;
  arming = 0;
  aim(false);
  world?.preview(0);
  $("#notice").classList.remove("show");
  $("#dragbox").hidden = true;
  drag = null;
  edge = [0, 0];
  previewIds = null;
  field.style.cursor = "default";
}
function select(ids) {
  selected = ids.filter((i) => w[i]);
  for (const kept of STANCE) kept.until = 0;
  dirty = "";
  cancel();
  update();
  play();
  if (soldiers(selected)) say("orden", 0.48);
}
function center(i) {
  if (!w[i]) return;
  escort = null;
  rig.go(w[i + 2], w[i + 3]);
  select([i]);
}
/** Which of a group are still yours to command. */
const recall = (n) => groups.call(n, w).filter((i) => w[i + 1] === game.me);
let recent = [0, 0];
/** Calls a group. Twice in a row, the camera goes to it too. */
function call(n, add = false) {
  const ids = recall(n);
  if (!ids.length) return notice("El grupo " + n + " está vacío", 1400);
  const now = performance.now(),
    twice = recent[0] === n && now - recent[1] < 400;
  recent = [n, now];
  select(add ? [...new Set([...movable(), ...ids])] : ids);
  if (!twice || add) return;
  visit(ids);
}
/** Takes the camera to some of your people: to whoever is nearest the middle of
 * them all, since between two halves there may be nobody. */
function visit(ids) {
  escort = null;
  const [x, z] = heart(ids.map((i) => [w[i + 2], w[i + 3]]));
  rig.go(x, z);
}
const movable = () =>
  selected.filter((i) => w[i] && w[i] <= 4 && w[i + 1] === game.me);
function keep(n) {
  arming = 0;
  const ids = movable();
  if (!ids.length) return notice("Seleccioná unidades para armar un grupo");
  if (!n) return notice("Ya tenés los nueve grupos ocupados");
  groups.keep(n, ids, w);
  notice("Grupo " + n + " · " + ids.length, 1200);
  play();
  update();
}
/** Sends orders to people, who forget what they had waiting. */
function send(...orders) {
  stages.drop(
    orders.flatMap(([, ids]) => ids),
    w,
  );
  return game.act(orders);
}
/** Leaves an order for when they end the ones they have. */
function queue(op, j, x, z) {
  const what = [op, [], j, 0, x, z];
  what.born = w[j + 19];
  if (!stages.add(movable(), what, w))
    return notice("Ya tienen doce órdenes en espera");
  world.pulse(x, z, j || op === 10 ? [0.95, 0.55, 0.16] : [0.95, 0.91, 0.8]);
  notice(
    j ? "Después, atacar" : op === 10 ? "Después, avanzar" : "Después, ahí",
    850,
  );
  play();
}
/** The next click says where to advance. */
function aim(on) {
  if (on && !soldiers(selected))
    return notice("Seleccioná soldados para avanzar");
  if (on) cancel();
  aiming = on;
  $("#commands [data-key=F]")?.setAttribute("aria-pressed", on);
  if (on) {
    notice("Avanzar peleando · Elegí el lugar", 0);
    play();
  }
}
function advanceTo(j, x, z, later = false) {
  // On an enemy, it is an order to attack him.
  if (j && w[j + 1] === 1 - game.me) {
    cancel();
    return order(j, x, z, later);
  }
  if (paused) return notice("Reanudá la partida para dar órdenes");
  if (!game.land(x, z, 0.2)) return notice("Destino inaccesible");
  cancel();
  if (later) return queue(10, 0, x, z);
  send([10, movable(), 0, 0, x, z]);
  world.target(x, z);
  notice("Avanzan peleando", 850);
  play(2);
  say("ataque", 0.7);
}
/** What each soldier keeps, and the order that changes it. Until that comes back
 * from the server, what was asked is shown. */
const STANCE = [
  { box: $("#posture"), name: "Postura", op: 11, read: postures, until: 0 },
  { box: $("#shape"), name: "Formación", op: 12, read: formations, until: 0 },
];
function adopt(kept, n) {
  if (paused) return notice("Reanudá la partida para dar órdenes");
  const changes = kept.read(game, selected).some((v) => v !== n);
  if (game.act([[kept.op, movable(), 0, n]])[0] < 0) return;
  Object.assign(kept, { asked: n, until: performance.now() + 700 });
  if (kept.op === 12 && changes)
    notice(`${FORMATIONS[n][0]} · Forman en ${DRILL} s`, 1100);
  play();
  update();
}
for (const kept of STANCE)
  for (const b of kept.box.children)
    b.onclick = () => {
      tooltip.hidden = true;
      adopt(kept, Number(b.dataset.pick));
    };
function idle() {
  const list = game
    .all(game.me)
    .filter((i) => w[i] === 1 && !w[i + 7] && !w[i + 22]);
  if (!list.length) {
    notice("Todos los peones están trabajando");
    return;
  }
  center(list[(list.indexOf(selected[0]) + 1) % list.length]);
}
/** What the rules of the world say, also in a battle. */
const law = (...of) => (engine.rule ??= rulebook(engine.module))(...of);
// Who can fight, in the order they are shown. The gun is 3.5 in the rules.
const ROSTER = [2, 3, 4, CANNON];
const soldiers = (ids) =>
  ids.some((i) => w[i] > 1 && w[i] <= 4 && w[i + 1] === game.me);
const troops = (k) =>
  game
    .all(game.me)
    .filter(
      (i) => (k ? w[i] === k : w[i] > 1 && w[i] <= 4) && !homebound(w, i),
    );
function army() {
  const ids = troops();
  if (ids.length) select(ids);
  else notice("Entrená soldados en el cuartel");
}
function purchase(i, k, x, z) {
  if (!i || !w[i] || w[i + 1] !== game.me) {
    cancel();
    return;
  }
  if (paused) {
    notice("Reanudá la partida para dar órdenes");
    return;
  }
  const [result] = game.act([[1, [i], 0, k, x, z]]);
  if (result < 0) {
    notice(
      [
        "",
        "Cola llena o movilización en curso",
        "Recursos insuficientes",
        "Construí más casas o revisá el límite de 60",
        "No se puede construir aquí",
        "Se necesita la movilización",
      ][-result],
    );
    return;
  }
  cancel();
  play(k >= 6 && k <= 9 ? 1 : 0);
  dirty = "";
  update();
}
function cost(k) {
  return game
    .prices(k)
    .map((v, i) => (v ? v + " " + resources[i].toLowerCase() : ""))
    .filter(Boolean)
    .join(" · ");
}
const descriptions = [
  "",
  "Junta recursos, construye y repara.",
  "Les gana a los jinetes. Pierde con los fusileros.",
  "Les gana a los lanceros, desde lejos. Pierde con los jinetes.",
  "Les gana a los fusileros. Pierde con los lanceros. Requiere Movilización.",
  "Entrena peones y moviliza tropas.",
  "Aumenta la población máxima en 8.",
  "Entrena lanceros, fusileros y jinetes.",
  "Dispara a los enemigos cercanos.",
  "Asigná un peón para cultivar.",
  "Fuente de alimento.",
  "Fuente de madera.",
  "Fuente de oro.",
  "Fuente de piedra.",
  "Desbloquea jinetes y aumenta el ataque un 20 %.",
];
const forward = () => ({
  label: "Avanzar",
  key: "F",
  image: icon(Sword, 24),
  tip: "Avanzar peleando\nMarchan al lugar que elijas y enfrentan lo que encuentren.",
  run: () => aim(!aiming),
});
const assault = () => ({
  label: "Asaltar",
  image: icon(Flag, 24),
  tip: "Atacar la comandancia enemiga",
  run: () => order(game.bases[1 - game.me], 0, 0),
});
/** In a battle there is nothing to buy: only men to move. */
function manoeuvres() {
  const { me } = game,
    list = [];
  // Each one keeps its letter, also when another kind is missing.
  for (const [k, label, letter] of [
    [2, "Lanceros", "Q"],
    [CANNON, "Cañones", "W"],
    [3, "Fusileros", "E"],
    [4, "Jinetes", "R"],
  ]) {
    const ids = troops(k);
    if (ids.length)
      list.push({
        label,
        letter,
        image: tile(k, game.skins[me]),
        tip: `Seleccionar solo ${label.toLowerCase()}\nCon la ${letter}, la cámara va hasta ellos. Si la mantenés apretada, los sigue.`,
        run: (event) => {
          const men = troops(k);
          select(men);
          // A click only selects: whoever clicks may be looking elsewhere.
          if (men.length && event?.type === "keydown") {
            visit(men);
            const key = letter.toLowerCase();
            gripped = gripped.filter((h) => h.key !== key);
            gripped.push({ key, ids: men, game, since: performance.now() });
          }
          if (k === CANNON)
            notice("Cañones · Tocá a quién tirarle, o un lugar para ir", 2200);
        },
      });
  }
  list.push(
    forward(),
    {
      label: "Todos",
      letter: "G",
      image: icon(Swords, 24),
      tip: "Seleccionar toda la tropa · G",
      run: army,
    },
    {
      label: "Cargar",
      letter: "Y",
      image: icon(Flag, 24),
      tip: "Cada uno ataca al enemigo que tiene más cerca",
      run: () => charge(),
    },
    {
      label: "Alto",
      letter: "U",
      image: icon(Hand, 24),
      tip: "Cancela las órdenes actuales",
      run: () => {
        send([3, selected]);
        play();
      },
    },
  );
  if (!game.battle) list.push({ ...assault(), letter: "T" });
  return list;
}
// Where the troops of the other side draw up, seen from the first. The same as
// LINE_X and LINE_Z in batalla.blood.
const FRONT = [6.5, -7];
// After a charge the camera goes with the troops until someone moves it.
let escort = null;
function follow(dt) {
  const men = escort.ids.filter((i) => w[i] && w[i] <= 4);
  if (!men.length || w[2]) return (escort = null);
  const mean = (k) => men.reduce((sum, i) => sum + w[i + k], 0) / men.length;
  const near = 1 - Math.exp(-dt * 2.5);
  world.x += (mean(2) - world.x) * near;
  world.z += (mean(3) - world.z) * near;
  world.focus();
}
// While the letter of a kind of troops is down, the camera stays on them.
let gripped = [];
/** Where that camera has to be, or nothing if no letter holds it. */
function tied() {
  gripped = grip(gripped, keys).filter((h) => {
    if (h.game !== game || w[2]) return false;
    h.ids = h.ids.filter(
      (i) => w[i] && w[i] <= 4 && w[i + 1] === game.me && !homebound(w, i),
    );
    return h.ids.length;
  });
  return gripped.length
    ? heart(gripped.at(-1).ids.map((i) => [w[i + 2], w[i + 3]]))
    : null;
}
/** A picture of the camera that is held. The trip that took it there goes on,
 * now to where they are, and the wheel only brings it nearer. */
function hug([x, z], dt) {
  escort = null;
  rig.push(0, 0);
  // Once there, letting go leaves it still. A quick touch ends its trip.
  const there =
    Math.hypot(x - world.x, z - world.z) < 1 &&
    performance.now() - gripped.at(-1).since > 300;
  if (there) rig.goal = null;
  if (rig.goal) {
    Object.assign(rig.goal, { x, z });
    rig.step(dt);
    return;
  }
  const from = [world.x, world.z],
    near = 1 - Math.exp(-dt * GLIDE);
  rig.step(dt);
  world.x = from[0] + (x - from[0]) * near;
  world.z = from[1] + (z - from[1]) * near;
  world.focus();
}
/** With nobody in sight a charge goes to where the others drew up. */
function seek(mine) {
  const s = game.me ? -1 : 1,
    [x, z] = FRONT.map((n) => n * s);
  const near = mine.some((i) => Math.hypot(w[i + 2] - x, w[i + 3] - z) < 7);
  if (near || send([10, mine, 0, 0, x, z])[0] < 0)
    return notice("Nadie a la vista · Mandá jinetes a explorar", 2200);
  rig.stop();
  escort = { ids: mine };
  notice("Nadie a la vista · Van hacia el otro lado", 2200);
  play(2);
}
/** Each one at who he has nearest, of all of them or only of `targets`. */
function charge(only) {
  let mine = selected.filter((i) => w[i + 1] === game.me && w[i] <= 4);
  const all = game
      .all(1 - game.me)
      .filter((i) => (w[i] <= 5 || w[i] === 8) && game.known(i) > 1),
    men = all.filter((i) => w[i] <= 4),
    foes = only?.length ? only : men.length ? men : all;
  if (!mine.length) return notice("Seleccioná tu tropa primero");
  if (!foes.length) return seek(mine);
  const groups = new Map(),
    between = (i, j) => Math.hypot(w[i + 2] - w[j + 2], w[i + 3] - w[j + 3]);
  // Guns that already reach somebody go on firing from their place.
  const reach = law(315);
  mine = mine.filter(
    (i) => w[i] !== CANNON || !foes.some((j) => between(i, j) < reach),
  );
  if (!mine.length) return notice("Los cañones ya tiran desde donde están");
  for (const i of mine) {
    const far = (j) => between(i, j);
    const j = foes.reduce((a, b) => (far(b) < far(a) ? b : a));
    groups.set(j, [...(groups.get(j) ?? []), i]);
  }
  // The server takes up to twenty orders in a turn.
  const targets = [...groups].sort((a, b) => b[1].length - a[1].length);
  const rest = targets.splice(8).flatMap(([, ids]) => ids);
  if (rest.length) targets[0][1].push(...rest);
  send(...targets.map(([j, ids]) => [2, ids, j, 0, w[j + 2], w[j + 3]]));
  rig.stop();
  escort = { ids: mine };
  notice("¡A la carga!", 850);
  play(2);
}
// The command for a phone ----------------------------------------------------
const RIVALS = 1; // side of the banners that are not yours
const foes = (k) =>
  game
    .all(1 - game.me)
    .filter(
      (i) => (k ? w[i] === k : w[i] > 1 && w[i] <= 4) && game.known(i) > 1,
    );
const spots = (ids) => ids.map((i) => [w[i + 2], w[i + 3]]);
/** The people who get the order of the bar: all of them if nobody was chosen. */
function led() {
  const men = movable();
  if (!men.length) select(troops());
  return movable();
}
/** Marks which kinds of the bar fall back, to say it under each one. */
function flee(men, on) {
  for (const k of ROSTER)
    if (men.some((i) => w[i] === k)) thumb.fleeing[on ? "add" : "delete"](k);
}
function attack(targets) {
  if (paused) return notice("Reanudá la partida para dar órdenes");
  const men = led();
  if (!men.length) return;
  flee(men, false);
  game.act([[11, men, 0, 0]]);
  charge(targets);
}
function hold() {
  if (paused) return notice("Reanudá la partida para dar órdenes");
  const men = led();
  if (!men.length) return;
  flee(men, false);
  escort = null;
  send([3, men], [11, men, 0, 2]);
  notice("Aguantan en el lugar", 1100);
  play();
  say("orden", 0.6);
}
function retreat() {
  if (paused) return notice("Reanudá la partida para dar órdenes");
  const men = led();
  if (!men.length) return;
  const s = game.me ? 1 : -1,
    to = refuge(
      spots(men),
      spots(foes()),
      FRONT.map((n) => n * s * 2.2),
      (x, z) => game.land(x, z, 0.6),
    );
  if (!to) return notice("No tienen para dónde retirarse");
  // Once there they fight whoever comes near, and nothing else.
  if (send([11, men, 0, 1], [2, men, 0, 0, ...to])[1] < 0)
    return notice("No tienen para dónde retirarse");
  flee(men, true);
  rig.stop();
  escort = { ids: men };
  world.pulse(...to, [0.95, 0.91, 0.8]);
  notice("¡Retirada!", 1100);
  play();
  say("marcha", 0.7);
}
const thumb = new Thumb({
  tile,
  kinds: {
    all: icon(Swords, 24),
    2: "Lanceros",
    3: "Fusileros",
    [CANNON]: "Cañones",
    4: "Jinetes",
  },
  icons: {
    attack: icon(Swords, 22),
    hold: icon(Shield, 22),
    retreat: icon(Undo2, 22),
    more: icon(Ellipsis, 22),
  },
  orders: { attack: () => attack(), hold, retreat },
  pick(k) {
    const men = troops(k);
    if (!men.length) return;
    select(men);
    // Whoever is off the picture is worth a trip.
    const [x, y] = world.screen(...((p) => [p[0], 0, p[1]])(heart(spots(men))));
    if (x < 20 || x > innerWidth - 20 || y < 70 || y > innerHeight - 170)
      visit(men);
  },
  strike: (k) => attack(foes(k)),
});
/** Whether this battle has that command, and how many each figure stands for. */
function fit() {
  const on = !!game && commanding && small();
  thumb.show(on);
  if (!game || !world) return;
  if (!on) return (world.sample = null);
  // In the fog, the others count as many as yours: how many figures there are
  // must not tell how many come.
  game.crowd ??= Math.max(2 * troops().length, troops().length + foes().length);
  const ratio = share(game.crowd);
  if (world.sample?.ratio !== ratio || world.sample.game !== game)
    world.sample = Object.assign(new Sample(ratio), { game });
}
addEventListener("resize", () => fit());
/** What the bar says now. */
function reins() {
  if (!thumb.on) return;
  thumb.draw(
    w,
    ROSTER.map((k) => [k, troops(k)]),
    movable(),
    game.skins[game.me],
  );
}
function banners() {
  if (!thumb.on) return;
  const men = movable(),
    sides = [troops, foes].map((of) => {
      const ids = of();
      return ROSTER.map((k) => [k, spots(ids.filter((i) => w[i] === k))]);
    });
  thumb.wave(
    sides,
    [game.skins[game.me], game.skins[RIVALS - game.me]],
    (x, z) => world.screen(x, world.floor(x, z) + 1.6, z),
    new Set(men.map((i) => w[i])),
  );
}
function actions(i) {
  if (commanding) return manoeuvres();
  const k = i ? w[i] : 0,
    list = [];
  const add = (label, image, tip, run, dim = false) =>
    list.push({ label, image, tip, run, dim });
  const buy = (n) => {
    const build = n >= 6 && n <= 9;
    const label = n === 14 ? "Movilizar" : names[n];
    const tip =
      (build ? "Construir " : n === 14 ? "Ordenar " : "Entrenar ") +
      unitName(n, game.civs[game.me]) +
      " · " +
      game.cmd(4, n) +
      " s\n" +
      descriptions[n] +
      "\n" +
      cost(n) +
      (n < 5 ? "\nMayús + clic para añadir hasta 5" : "");
    add(
      label,
      n === 14 ? icon(ChevronsUp, 26) : tile(n, game.skins[game.me]),
      tip,
      (event) => {
        if (build) {
          if (game.prices(n).some((v, j) => w[game.head + j] < v)) {
            notice("Recursos insuficientes");
            return;
          }
          cancel();
          building = n;
          notice(
            unitName(n, game.civs[game.me]) +
              " · Elegí dónde construir" +
              (byTouch() ? "" : " · Esc para cancelar"),
            0,
          );
          play();
        } else if (event?.shiftKey && n < 5 && !paused) {
          const count = game
            .act(Array(5).fill([1, [i], 0, n]))
            .filter((r) => r > 0).length;
          if (!count) purchase(i, n);
          else {
            dirty = "";
            update();
            play();
            notice(
              unitName(n, game.civs[game.me]) + " · " + count + " en cola",
              1200,
            );
          }
        } else purchase(i, n);
      },
      (!!w[i + 12] && (n === 14 || w[i + 12] === 14 || w[i + 17] > 0)) ||
        (n === 4 && w[game.head + 5] < 2) ||
        game.prices(n).some((v, j) => w[game.head + j] < v),
    );
  };
  if (k && w[i + 1] === game.me && w[i + 11] <= 0) {
    if (k === 5) {
      buy(1);
      if (w[game.head + 5] === 1) buy(14);
    }
    if (k === 7) {
      buy(2);
      buy(3);
      buy(4);
    }
    if (k === 1) [6, 7, 8, 9].forEach(buy);
    if (k <= 4) {
      add("Detener", icon(Hand, 24), "Cancela las órdenes actuales", () => {
        send([3, selected]);
        play();
      });
      if (k !== 1) list.push(assault(), forward());
    }
  }
  if (k !== 1 || w[i + 1] !== game.me) {
    if (k !== 7)
      add("Cuartel", icon(Castle, 24), "Seleccionar el cuartel · B", () => {
        const j = game.all(game.me).find((j) => w[j] === 7);
        if (j) center(j);
        else notice("Seleccioná un peón para construir un cuartel");
      });
    add("Ejército", icon(Swords, 24), "Seleccionar todo el ejército · G", army);
    add(
      "Inactivos",
      icon(UserRoundSearch, 24),
      "Buscar un peón inactivo · I",
      idle,
    );
  }
  if (list.length < 5)
    add("Base", icon(Home, 24), "Volver a la comandancia · H", () =>
      center(game.bases[game.me]),
    );
  return list;
}
/** Men left on each side, yours first. Of the others, only those in sight. */
function tally() {
  const { me } = game,
    hides = game.foggy && !game.over;
  const side = (team, name) => {
    const n = ROSTER.map(
      (k) =>
        game
          .all(team)
          .filter((i) => w[i] === k && !homebound(w, i) && game.known(i))
          .length,
    );
    return `<div><small>${name}</small>${n.map((v, i) => (v ? `<span>${tile(ROSTER[i], game.skins[team])}<b>${v}</b></span>` : "")).join("") || "<b>0</b>"}</div>`;
  };
  const html =
    side(me, "Vos") +
    side(1 - me, hides ? `${icon(Eye)}<span>A la vista</span>` : "Enemigo");
  const el = $("#tally");
  if (el.dataset.html !== html) {
    el.dataset.html = html;
    el.innerHTML = html;
  }
}
/** The groups that are kept, and a place for the next one. */
function ranks() {
  const mine = movable(),
    list = groups.all(w),
    next = mine.length ? groups.free(w) : 0,
    box = $("#groups");
  const now = mine.join();
  const html =
    list
      .map(({ n, ids, kind }) => {
        const on = ids.join() === now,
          who = `Grupo ${n}: ${ids.length}, sobre todo ${names[kind].toLowerCase()}`;
        return `<button data-group="${n}" aria-pressed="${on}" aria-label="${who}. Mantené apretado para guardar la selección acá." data-tip="Grupo ${n}\nClic para seleccionarlo, dos para ir hasta él. Mantené apretado para guardar la selección acá."><small>${n}</small>${tile(kind, game.skins[game.me])}<b>${ids.length}</b></button>`;
      })
      .join("") +
    (next
      ? `<button data-new="${next}" aria-label="Guardar la selección como grupo ${next}" data-tip="Guardar la selección como grupo ${next}\nCon el teclado: N y un número.">${icon(Plus, 16)}${list.length ? "" : "Grupo"}</button>`
      : "");
  // Rebuilding a button under a finger would lose its press.
  if (box.dataset.html !== html && !pressing) {
    const had = box.contains(document.activeElement)
      ? document.activeElement.dataset
      : null;
    box.dataset.html = html;
    box.innerHTML = html;
    if (had)
      box
        .querySelector(`[data-group="${had.group ?? had.new}"]`)
        ?.focus({ preventScroll: true });
  }
  $("#ranks").hidden = !html && $("#squad").hidden;
}
// Touching a group calls it. Holding it keeps the selection there. The clock of
// the finger counts, and not a timer that a slow machine would run late.
let pressing = 0,
  held = false;
const HOLD = 480;
$("#groups").onpointerdown = (e) => {
  held = false;
  pressing = e.button || !e.target.closest("[data-group]") ? 0 : e.timeStamp;
};
$("#groups").onpointerup = (e) => {
  held = !!pressing && e.timeStamp - pressing >= HOLD;
  pressing = 0;
};
$("#groups").onpointerleave = $("#groups").onpointercancel = () =>
  (pressing = 0);
$("#groups").onclick = (e) => {
  const { group, new: next } = e.target.closest("button")?.dataset ?? {},
    long = held && e.detail > 0;
  held = false;
  tooltip.hidden = true;
  if (next || (group && long)) keep(Number(next ?? group));
  else if (group) call(Number(group), e.shiftKey);
};
/** Marks what the selection keeps. With several, half marks each one. */
function stances() {
  for (const { box, name, read, asked, until } of STANCE) {
    const waiting = performance.now() < until,
      list = waiting ? [asked] : read(game, selected),
      mixed = list.length > 1;
    // Guns keep a posture, but they do not form.
    if (name === "Postura") $("#stance").hidden = !list.length;
    else box.hidden = !list.length;
    box.setAttribute("aria-label", name + (mixed ? " mezclada" : ""));
    box.classList.toggle("mixed", mixed);
    for (const b of box.children) {
      const on = list.includes(Number(b.dataset.pick));
      const state = !on ? "false" : mixed ? "mixed" : "true";
      if (b.getAttribute("aria-pressed") !== state)
        b.setAttribute("aria-pressed", state);
    }
  }
  // Riders have no closed formation.
  $("#shape").lastChild.hidden = !infantry(game, selected);
}
/** Whether a place is on high ground. */
const lofty = (x, z) => game.hilly && game.height(x, z) >= HIGH;
/** Whether most of the soldiers selected are up there. */
function atop() {
  const men = selected.filter(
    (i) => w[i] > 1 && w[i] <= 4 && w[i + 1] === game.me,
  );
  return (
    men.length > 0 &&
    men.filter((i) => lofty(w[i + 2], w[i + 3])).length * 2 > men.length
  );
}
/** Whether most of the soldiers selected are among the trees. */
function hidden() {
  const men = selected.filter(
    (i) => w[i] > 1 && w[i] <= 4 && w[i + 1] === game.me,
  );
  return (
    men.length > 0 &&
    men.filter((i) => game.wood(w[i + 2], w[i + 3])).length * 2 > men.length
  );
}
/** What the guns are doing, when there is nobody else in the selection. */
function aimed() {
  const guns = selected.filter((i) => w[i] === CANNON && w[i + 1] === game.me);
  if (!guns.length || guns.length < selected.length) return "";
  if (guns.every((i) => w[i + 18] === 1)) return "En marcha · No tiran";
  const busy = guns.filter((i) => w[i + 7]);
  if (!busy.length) return "Sin nadie a tiro";
  const wait = Math.ceil(Math.min(...busy.map((i) => w[i + 10])));
  return wait > 0 ? `Tiran en ${wait} s` : "¡Fuego!";
}
/** Which of those things are mixed, for the panel. */
function mixture() {
  const list = STANCE.filter(({ read }) => read(game, selected).length > 1);
  return list.length > 1
    ? "Órdenes mezcladas"
    : list.map(({ name }) => name + " mezclada")[0];
}
/** Tells when somebody comes out of the fog, and never before. */
/** Once half of the riders of an ally have fallen, the rest leave. */
let parted = null;
function farewells() {
  if (!game.battle || game.over || parted === game) return;
  if (!game.all(game.me).some((i) => homebound(w, i))) return;
  parted = game;
  notice(
    "Cayó la mitad de tus auxiliares. Los demás se vuelven a su tierra.",
    5000,
  );
}
let raided = false,
  met = { game: null, at: 0, dusty: false };
function contact() {
  if (!game.foggy || game.over) return;
  if (met.game !== game) {
    met = { game, at: -99, dusty: false };
    raided = false;
  }
  const { dusty } = game;
  if (dusty && !met.dusty)
    notice("La polvareda delata al enemigo · Miralo en el minimapa", 4500);
  met.dusty = dusty;
  const near = game
    .all(1 - game.me)
    .some((i) => w[i] > 1 && w[i] <= 4 && game.known(i));
  if (!near) return;
  if (raided) {
    notice("¡El ejército rival marcha hacia tu comandancia!", 5000);
    play(2);
  } else if (w[1] - met.at > 15 && !dusty) notice("¡Enemigo a la vista!", 1800);
  raided = false;
  met.at = w[1];
}
const mineIcon = icon(Pickaxe, 14),
  healthIcon = icon(Heart, 14);
function update() {
  const setText = (el, v) => {
    if (el.textContent !== String(v)) el.textContent = v;
  };
  const { me, head: h } = game;
  const stock = document.querySelectorAll("#stock b");
  for (let r = 0; r < 4; r++) setText(stock[r], Math.floor(w[h + r]));
  setText(stock[4], w[h + 6] + " / " + Math.min(60, w[h + 7]));
  if (game.battle) tally();
  setText($("time"), clock(w[1]));
  setText($("#faction small"), w[h + 5] === 1 ? "Milicias" : "Movilización");
  selected = selected.filter((i) => w[i] && game.known(i));
  // Those who go home no longer obey.
  if (selected.length > 1) selected = selected.filter((i) => !homebound(w, i));
  contact();
  farewells();
  const i = selected[0] || 0,
    k = i ? w[i] : 0,
    team = w[i + 1];
  if (!game.battle) production.draw(game, selected);
  commanding = commandsTroops(game, selected);
  const state = [
    commanding ? ROSTER.map((n) => troops(n).length > 0) : "",
    selected.join(","),
    mixture(),
    atop(),
    hidden(),
    aimed(),
    k,
    w[i + 12],
    w[i + 11] > 0,
    k >= 5 && w[i + 17] > 0,
    w[h + 5],
    ...[1, 2, 3, 4, 6, 7, 8, 9, 14].map((kind) =>
      game.prices(kind).some((v, j) => w[game.head + j] < v),
    ),
  ].join(":");
  if (state !== dirty) {
    dirty = state;
    fit();
    const list = actions(i);
    // The letters go in order. Who has one of its own does not take another.
    hotkeys = list.filter((a) => !a.key && !a.letter);
    for (const [n, a] of hotkeys.entries()) a.letter = LETTERS[n];
    hotkeys = list.filter((a) => a.letter);
    const civ = game.civs[team],
      isLeader = k === 4 && selected.length === 1 && i === game.leader(team),
      face =
        isLeader && game.leaders[team]
          ? portrait(game.leaders[team].portrait)
          : tile(k, team < 2 ? game.skins[team] : -1);
    const title =
      selected.length > 1
        ? "Grupo · " + selected.length
        : isLeader
          ? "Caudillo"
          : inField(w[i + 11])
            ? UNITS[inField(w[i + 11]) - NAMED].title
            : w[i + 11] < 0
              ? k === 4
                ? (RIDER[w[i + 11]] ?? "Lancero montado")
                : "Vecino armado"
              : reformed(w)
                ? names[k]
                : unitName(k, civ);
    const squad = $("#squad");
    squad.hidden = selected.length < 2;
    if (!squad.hidden) {
      squad.replaceChildren();
      for (const type of [1, ...ROSTER]) {
        const units = selected.filter((j) => w[j] === type);
        if (!units.length) continue;
        const pick = document.createElement("button");
        pick.innerHTML =
          tile(type, game.skins[me]) + "<b>" + units.length + "</b>";
        pick.dataset.tip = names[type] + " · Seleccionar solo este tipo";
        pick.setAttribute("aria-label", pick.dataset.tip);
        pick.onclick = () => {
          tooltip.hidden = true;
          select(units);
        };
        squad.append(pick);
      }
    }
    const info = $("#info");
    info.innerHTML = k
      ? `<div class="portrait">${face}</div><div class="details"><h2>${title}</h2><small>${team === 2 ? "Recurso" : team !== me ? (game.battle ? game.names[team] : "Rival · " + civs[civ][0]) : civs[civ][0]}</small><div class="life"><span></span></div><div class="hp"></div></div>`
      : `<div class="details idle"><h2>${game.battle ? "Vencé a su tropa" : "Tomá la comandancia rival"}</h2><span>Seleccioná una unidad para darle órdenes.</span></div>`;
    if (isLeader) {
      const leader = game.leaders[team];
      const title = leader
        ? leader.first + " " + leader.last
        : game.battle
          ? "Jefe"
          : civs[civ][3];
      $("#info h2").textContent = title;
      $("#info h2").title = title;
      if (team === me)
        $("#info small").textContent = "Caudillo · " + skills[w[h + 9]][0];
    }
    if (aimed()) $("#info small").textContent = aimed();
    else if (mixture()) $("#info small").textContent = mixture();
    else if (hidden()) {
      $("#info small").textContent = "En el monte, escondidos";
      $("#info small").title =
        "Los ven recién a 5 pasos, y ellos tampoco ven más lejos. Si tiran o pegan, se delatan.";
    } else if (atop()) {
      $("#info small").textContent = "En lo alto, ven lejos";
      $("#info small").title =
        "Ven más lejos, y los fusiles pegan más a los de abajo.";
    }
    $("#commands").innerHTML = list
      .map(
        (a) =>
          `<button class="${a.dim ? "dim" : ""}"${a.key ? ` data-key="${a.key}" aria-pressed="${aiming}"` : ""}><span>${a.image}</span><em>${a.label}</em><kbd>${a.key ?? a.letter}</kbd></button>`,
      )
      .join("");
    document.querySelectorAll("#commands button").forEach((el, j) => {
      el.dataset.tip = list[j].tip;
      el.onclick = (event) => {
        tooltip.hidden = true;
        list[j].run(event);
      };
    });
  }
  if (k) {
    let a = selected.reduce((sum, j) => sum + Math.max(0, w[j + 4]), 0),
      b = selected.reduce((sum, j) => sum + w[j + 5], 0);
    // In a soldier that slot is his posture.
    const making = k > 4 && w[i + 12];
    const progress = making
      ? 1 - w[i + 13] / game.cmd(4, w[i + 12])
      : w[i + 11] > 0
        ? 1 - w[i + 11] / game.cmd(4, k)
        : null;
    $(".life").hidden = game.known(i) < 2;
    $(".life span").style.transform =
      "scaleX(" + clamp(progress ?? a / b, 0, 1) + ")";
    $(".life span").style.background = progress === null ? "" : "#d8b066";
    const hp =
      game.known(i) < 2
        ? "Fuera de vista"
        : progress !== null
          ? (making ? names[making] : "Construyendo") +
            " · " +
            Math.floor(progress * 100) +
            " %" +
            (w[i + 14] && making
              ? "  +" + w.slice(i + 14, i + 18).filter(Boolean).length
              : "")
          : (k >= 9 && k !== STAKES ? mineIcon : healthIcon) +
            Math.ceil(a) +
            " / " +
            Math.ceil(b);
    if ($(".hp").dataset.content !== hp) {
      $(".hp").dataset.content = hp;
      $(".hp").innerHTML = hp;
    }
  }
  ranks();
  stances();
  reins();
  chart();
}
const healthBars = new Map();
const marks = seals($("#sellos"), (ids) => select(ids));
/** The letters of each unit, over whoever carries them. */
function unitMarks() {
  marks.draw(w, game.me, troops().concat(foes()), (i) => {
    const o = world.objects.get(i);
    if (!o) return null;
    const [x, y] = world.screen(o.x, o.y + o.h + 0.35, o.z);
    return x < 0 || y < 0 || x > innerWidth || y > innerHeight ? null : [x, y];
  });
}
function bars() {
  banners();
  unitMarks();
  for (const [i, el] of healthBars) {
    if (!world.objects.has(i)) {
      el.remove();
      healthBars.delete(i);
    }
  }
  const pin = $("#leader-pin");
  const leader = game.leader();
  let found = false;
  for (const [i, o] of world.objects) {
    if (i === leader) {
      const [x, y] = world.screen(o.x, o.y + o.h + 0.25, o.z);
      pin.style.transform = `translate(${x}px,${y - 6}px) translate(-50%,-100%)`;
      found = true;
    }
    const existing = healthBars.get(i);
    // With the banners, the life of each group is on its button.
    if (thumb.on) {
      if (existing) existing.hidden = true;
      continue;
    }
    if (
      !w[i] ||
      (w[i] > 9 && w[i] !== STAKES) ||
      game.known(i) < 2 ||
      ((w[i + 4] === w[i + 5] || w[i] === 9) &&
        !(w[i + 11] > 0) &&
        !(previewIds ?? selected).includes(i) &&
        i !== hover)
    ) {
      if (existing) existing.hidden = true;
      continue;
    }
    const [x, y] = world.screen(o.x, o.y + o.h * o.grow + 0.2, o.z);
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) {
      if (existing) existing.hidden = true;
      continue;
    }
    let el = healthBars.get(i);
    if (!el) {
      el = document.createElement("div");
      el.append(document.createElement("span"));
      $("#bars").append(el);
      healthBars.set(i, el);
    }
    if (el.hidden) el.hidden = false;
    el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    el.style.width = w[i] >= 5 ? "64px" : "28px";
    el.className = w[i + 1] === game.me ? "" : "rival";
    el.firstChild.style.transform =
      "scaleX(" +
      clamp(w[i + 11] > 0 ? o.grow : w[i + 4] / w[i + 5], 0, 1) +
      ")";
  }
  pin.hidden = !found;
}
function chartBase() {
  miniBg = world.chart;
  if (!game?.works) return;
  // The ditch, where it is dug.
  const ink = miniBg.getContext("2d");
  ink.strokeStyle = "#2b1d12";
  ink.lineWidth = 7;
  ink.beginPath();
  for (const { a, b, out } of trench(inBattle(game.rule)))
    for (const [n, [x, z]] of [a, b].entries())
      ink[n ? "lineTo" : "moveTo"](
        200 + (x + out[0] * 1.3) * 5,
        160 + (z + out[1] * 1.3) * 5,
      );
  ink.stroke();
}
function token(x, y, r, own) {
  if (own) return mc.fillRect(x - r, y - r, 2 * r, 2 * r);
  const far = r * 1.35;
  mc.beginPath();
  mc.moveTo(x, y - far);
  mc.lineTo(x + far, y);
  mc.lineTo(x, y + far);
  mc.lineTo(x - far, y);
  mc.fill();
}
function chart() {
  mc.drawImage(miniBg, 0, 0);
  const shade = world.veil?.shade();
  if (shade) mc.drawImage(shade, 0, 0, 400, 320);
  for (const i of game.shown()) {
    const x = 200 + w[i + 2] * 5,
      y = 160 + w[i + 3] * 5,
      k = w[i],
      t = w[i + 1],
      own = t === game.me;
    if (k === STAKES) {
      const [half, dx, dz] = w.subarray(i + 15, i + 18);
      mc.strokeStyle = "#d9b98a";
      mc.lineWidth = 4;
      mc.beginPath();
      mc.moveTo(x - dx * half * 5, y - dz * half * 5);
      mc.lineTo(x + dx * half * 5, y + dz * half * 5);
      mc.stroke();
      continue;
    }
    if (t === 2) {
      mc.fillStyle = ["#c9762f", "#2f3d22", "#e2b13f", "#c4beb4"][k - 10];
      // Fruit is round, trees have a tip, gold is a cross and stone is square.
      mc.beginPath();
      if (k === 10) mc.arc(x, y, 5, 0, 7);
      else if (k === 11) {
        mc.moveTo(x, y - 6);
        mc.lineTo(x + 6, y + 5);
        mc.lineTo(x - 6, y + 5);
      } else if (k === 12) {
        mc.rect(x - 6, y - 2, 12, 4);
        mc.rect(x - 2, y - 6, 4, 12);
      } else mc.rect(x - 4, y - 4, 8, 8);
      mc.fill();
      continue;
    }
    // Your people are squares with a light rim, the rival diamonds with a dark
    // one.
    const r = k === 5 ? 11 : k > 4 ? 7 : 5;
    mc.fillStyle = own ? "#f3ecdb" : "#140f0d";
    token(x, y, r + 2, own);
    mc.fillStyle = livery[game.skins[t]].css;
    token(x, y, r, own);
  }
  const selectedBase = selected[0];
  if (producer(w, selectedBase, game.me) && w[selectedBase + 22]) {
    const j = w[selectedBase + 23];
    const x = 200 + 5 * (j ? w[j + 2] : w[selectedBase + 8]),
      y = 160 + 5 * (j ? w[j + 3] : w[selectedBase + 9]);
    mc.strokeStyle = "#f3ecdb";
    mc.lineWidth = 3;
    mc.beginPath();
    mc.moveTo(200 + 5 * w[selectedBase + 2], 160 + 5 * w[selectedBase + 3]);
    mc.lineTo(x, y);
    mc.stroke();
    mc.strokeRect(x - 6, y - 6, 12, 12);
  }
  const [x, z] = world.point(0, 0);
  mc.strokeStyle = "#f3ecdb";
  mc.lineWidth = 3;
  mc.strokeRect(
    200 + x * 5,
    160 + z * 5,
    (world.x - x) * 10,
    (world.z - z) * 10,
  );
}
function order(j, x, z, later = false) {
  if (paused) return notice("Reanudá la partida para dar órdenes");
  // Your own stakes are ground like any other: whoever goes there, passes.
  if (j && w[j] === STAKES && w[j + 1] === game.me) j = 0;
  const action = intent(game, selected, j, x, z);
  if (action.error) return notice(action.error);
  if (action.rally) {
    const base = selected[0];
    if (game.act([[4, [base], j, 0, x, z]])[0] < 0)
      return notice("Destino no válido");
    update();
    notice("Destino · " + action.label, 1450);
  } else if (later) return queue(2, j, x, z);
  else {
    if (send([2, selected, j, 0, x, z])[0] < 0)
      return notice(j ? "Lo perdieron de vista" : "Destino no válido");
    if (!j && lofty(x, z) && soldiers(selected))
      notice("A la loma · Desde arriba ven más lejos y tiran mejor", 2200);
    else if (!j && game.wood(x, z) && soldiers(selected)) {
      const stuck = [
        [4, "los de a caballo"],
        [CANNON, "los cañones"],
      ].filter(([k]) => selected.some((i) => w[i] === k));
      notice(
        stuck.length
          ? `Al monte · Ahí se atascan ${stuck.map(([, who]) => who).join(" y ")}`
          : "Al monte · Se esconden, pero ven poco y van más lento",
        2600,
      );
    } else notice(action.label, 850);
  }
  world.pulse(
    j ? w[j + 2] : x,
    j ? w[j + 3] : z,
    j && w[j + 1] === 1 - game.me ? [0.95, 0.3, 0.18] : [0.95, 0.91, 0.8],
  );
  const attack = j && w[j + 1] === 1 - game.me;
  play(attack ? 2 : 0);
  if (soldiers(selected))
    say(
      !attack
        ? "marcha"
        : Math.random() < 0.35
          ? civs[game.civs?.[game.me] ?? 0][0].startsWith("Federales")
            ? "viva_f"
            : "viva_u"
          : "ataque",
      0.7,
    );
}
function minimap(e) {
  const r = mini.getBoundingClientRect(),
    x = ((e.clientX - r.left) / r.width) * 80 - 40,
    z = ((e.clientY - r.top) / r.height) * 64 - 32;
  if (e.button === 2) {
    const j = game
      .shown()
      .filter((i) => w[i] !== STAKES && (w[i + 1] === 1 - game.me || w[i] >= 5))
      .map((i) => [i, Math.hypot(w[i + 2] - x, w[i + 3] - z)])
      .filter(([i, d]) => d < Math.max(1.25, w[i + 6]))
      .sort((a, b) => a[1] - b[1])[0]?.[0];
    if (aiming) return cancel();
    order(j || 0, x, z, e.shiftKey);
  } else if (aiming) {
    dragMini = false;
    advanceTo(0, x, z, e.shiftKey);
  } else {
    escort = null;
    rig.go(x, z);
  }
}
mini.onpointerdown = (e) => {
  if (mode || !game) return;
  dragMini = e.button === 0;
  if (dragMini) mini.setPointerCapture(e.pointerId);
  minimap(e);
};
mini.onpointermove = (e) => {
  if (dragMini) minimap(e);
};
// What people say can be copied, and there the menu of the browser helps.
window.oncontextmenu = (e) => {
  if (!e.target.closest?.("#talk .said")) e.preventDefault();
};
field.onpointerdown = (e) => {
  if (mode || realm.on) return;
  if (rig.down(e)) {
    // A second finger: it was not a tap nor a drag.
    drag = null;
    return;
  }
  const x = e.clientX,
    y = e.clientY;
  if (e.button === 2) {
    if (building || aiming) {
      cancel();
      return;
    }
    order(world.hit(x, y), ...world.spot(x, y), e.shiftKey);
    return;
  }
  if (e.button === 1) e.preventDefault();
  edge = [0, 0];
  field.setPointerCapture(e.pointerId);
  drag = {
    x,
    y,
    pan: e.button === 1 || e.altKey || e.pointerType === "touch",
    touch: e.pointerType === "touch",
  };
  if (drag.pan) rig.stop();
};
function inBox(x, y, a, b) {
  return game.all(game.me).filter((i) => {
    const o = world.objects.get(i);
    if (!o || w[i] > 4 || homebound(w, i)) return false;
    const [sx, sy] = world.screen(o.x, o.y + 0.6, o.z);
    return (sx - x) * (sx - a) <= 0 && (sy - y) * (sy - b) <= 0;
  });
}
const ADVANCE = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="none" stroke-linecap="round"><g stroke="#14100d" stroke-width="5"><circle cx="16" cy="16" r="9"/><path d="M16 1v8M16 23v8M1 16h8M23 16h8"/></g><g stroke="#f28c28" stroke-width="2.4"><circle cx="16" cy="16" r="9"/><path d="M16 1v8M16 23v8M1 16h8M23 16h8"/></g></svg>')}") 16 16, crosshair`;
const cursor = () =>
  aiming
    ? ADVANCE
    : building
      ? "crosshair"
      : hover
        ? "pointer"
        : edge.some(Boolean)
          ? "move"
          : "default";
field.onpointermove = (e) => {
  if (mode || realm.on || rig.move(e)) return;
  const x = e.clientX,
    y = e.clientY;
  pointer = [x, y];
  onField = true;
  if (e.pointerType === "mouse" && !drag) {
    const velocity = (v, limit) =>
      clamp((v - limit + 26) / 24, 0, 1) - clamp((26 - v) / 24, 0, 1);
    edge = [velocity(x, innerWidth), velocity(y, innerHeight)];
  }
  hover = world.hit(x, y);
  field.style.cursor = cursor();
  if (!drag) return;
  const dx = x - drag.x,
    dy = y - drag.y;
  if (drag.pan) {
    field.style.cursor = "grabbing";
    // A finger always trembles a little when it only wants to tap.
    if (rig.held) rig.drag(x, y);
    else if (!tied() && Math.hypot(dx, dy) > (drag.touch ? 6 : 1))
      rig.grab(x, y);
  } else if (!building && !aiming) {
    if (Math.hypot(dx, dy) < 6) {
      previewIds = null;
      $("#dragbox").hidden = true;
      return;
    }
    previewIds = inBox(drag.x, drag.y, x, y);
    const box = $("#dragbox");
    box.hidden = false;
    Object.assign(box.style, {
      left: Math.min(drag.x, x) + "px",
      top: Math.min(drag.y, y) + "px",
      width: Math.abs(dx) + "px",
      height: Math.abs(dy) + "px",
    });
  }
};
field.onpointerleave = () => {
  hover = 0;
  onField = false;
  edge = [0, 0];
};
window.onpointerup = (e) => {
  dragMini = false;
  if (rig.up(e)) return;
  rig.drop();
  if (!drag) return;
  if (e.button === 2) return;
  const { x, y, pan, touch } = drag;
  previewIds = null;
  field.style.cursor = "default";
  drag = null;
  $("#dragbox").hidden = true;
  const a = e.clientX,
    b = e.clientY,
    j = world.hit(a, b),
    [tx, tz] = world.spot(a, b);
  if (Math.hypot(x - a, y - b) > 6) {
    if (pan || building || aiming) return;
    const ids = inBox(x, y, a, b);
    select(
      e.shiftKey
        ? [
            ...new Set([
              ...selected.filter((i) => w[i] < 5 && w[i + 1] === game.me),
              ...ids,
            ]),
          ]
        : ids,
    );
  } else if (pan && !touch) return;
  else if (aiming) advanceTo(j, tx, tz, e.shiftKey);
  else if (building) {
    if (!game.valid(building, tx, tz)) {
      notice("Elegí terreno libre para construir");
      return;
    }
    purchase(selected[0], building, tx, tz);
  } else if (
    touch &&
    (producer(w, selected[0], game.me) ||
      selected.some((i) => w[i + 1] === game.me && w[i] <= 4)) &&
    (!j || w[j + 1] !== game.me || w[j] >= 9 || w[j + 11] > 0)
  ) {
    const men = thumb.on ? movable() : [];
    flee(men, false);
    // Those who are told to attack go fighting; the others only go there.
    if (men.length && !j && men.every((i) => w[i + 12] === 0))
      advanceTo(0, tx, tz);
    else order(j, tx, tz);
  } else if (e.shiftKey && j && w[j] < 5 && w[j + 1] === game.me) {
    const group = selected.filter((i) => w[i] < 5 && w[i + 1] === game.me);
    select(group.includes(j) ? group.filter((i) => i !== j) : [...group, j]);
  } else {
    // With the bar, a finger on one of yours means all of his kind.
    if (j && small() && soldiers([j])) select(troops(w[j]));
    else select(j ? [j] : []);
    if (!j && lofty(tx, tz))
      notice(
        "Loma · Desde arriba se ve más lejos y se tira mejor. Subir cuesta.",
        2600,
      );
    else if (!j && game.wood(tx, tz))
      notice(
        "Monte · Quien entra no se ve desde lejos, y tampoco ve. A caballo se atascan.",
        2800,
      );
  }
};
field.ondblclick = (e) => {
  if (realm.on) return;
  const j = world.hit(e.clientX, e.clientY);
  if (j && w[j] <= 4 && w[j + 1] === game.me)
    select(
      game.all(game.me).filter((i) => {
        const [x, y] = world.screen(
          w[i + 2],
          0.5 + world.floor(w[i + 2], w[i + 3]),
          w[i + 3],
        );
        return (
          w[i] === w[j] &&
          (i === j || !homebound(w, i)) &&
          x >= 0 &&
          y >= 0 &&
          x <= innerWidth &&
          y <= innerHeight
        );
      }),
    );
};
field.onwheel = (e) => {
  e.preventDefault();
  if (mode || realm.on) return;
  rig.wheel(e);
};
window.onpointermove = (e) => {
  const target = e.target.closest("[data-tip]");
  tooltip.hidden = !target;
  if (!target) return;
  tooltip.innerText = target.dataset.tip;
  const r = target.getBoundingClientRect();
  const [wide, high] = [
    tooltip.offsetWidth * size.now,
    tooltip.offsetHeight * size.now,
  ];
  tooltip.style.left =
    clamp(r.left + r.width / 2 - wide / 2, 8, innerWidth - wide - 8) /
      size.now +
    "px";
  tooltip.style.top =
    (r.top > innerHeight / 2 ? r.top - high - 13 : r.bottom + 13) / size.now +
    "px";
};
// A finger does not hover: it touches the medal of somebody to read it.
window.addEventListener(
  "click",
  (e) => {
    const medal = e.target.closest?.(".insignia");
    if (medal && e.pointerType !== "mouse") notice(medal.dataset.tip, 3500);
  },
  true,
);
function pause() {
  if (mode || game.link) return;
  paused = !paused;
  $("#pause").innerHTML = icon(paused ? Play : Pause, 17);
  $("#pause").setAttribute("aria-label", paused ? "Continuar" : "Pausa");
  if (paused)
    notice(
      `Partida en pausa · ${byTouch() ? "Tocá ▶" : "Espacio"} para continuar`,
      0,
    );
  else notice("Partida reanudada", 950);
  play();
}
function close() {
  if (!realm.on && (!game || w[2])) return;
  if (mode === "player") $("#dialog").replaceChildren();
  if (mode === "duel" && !room?.began) leaveRoom();
  news.left();
  book.left();
  veiled(false);
  mode = "";
  tooltip.hidden = true;
  keys.clear();
  // Whoever goes with the keyboard or a screen reader goes on from there.
  if (opener?.isConnected) opener.focus({ preventScroll: true });
  opener = null;
}
/** What had the focus before the first dialog. */
let opener = null;
/** Nothing behind a dialog can be used, nor read by a screen reader. */
function veiled(on) {
  for (const it of document.querySelectorAll("#interface, #realm"))
    it.inert = on;
  $("#veil").hidden = !on;
}
/** How to find a button again in a dialog that is written anew. */
function handle(el) {
  if (el.id) return "#" + CSS.escape(el.id);
  const [at] = [...el.attributes].filter((a) => a.name.startsWith("data-"));
  return at && `[${at.name}="${CSS.escape(at.value)}"]`;
}
function modal(title, id, body) {
  const dialog = $("#dialog"),
    held = document.activeElement,
    same = mode === id && dialog.contains(held) && handle(held);
  if (!mode) opener = held;
  cancel();
  news.left();
  book.left();
  rig.stop();
  keys.clear();
  tooltip.hidden = true;
  mode = id;
  onField = false;
  hover = 0;
  veiled(true);
  dialog.scrollTop = 0;
  dialog.className = id;
  dialog.innerHTML =
    (!realm.on && (!game || w[2])
      ? ""
      : '<button id="close" aria-label="Cerrar">' + icon(X) + "</button>") +
    '<h1 id="dialog-title">' +
    title +
    "</h1>" +
    body;
  if ($("#close")) $("#close").onclick = close;
  dialog.onscroll = () => (tooltip.hidden = true);
  // The whole sheet and not its first field, which would bring the keyboard of
  // a phone. What was pressed keeps the focus when it only changes the sheet.
  ((same && dialog.querySelector(same)) || dialog).focus({
    preventScroll: true,
  });
}
const news = newsroom({
  modal,
  icon,
  // A match that is over has nothing to go back to but its menu.
  leave: () => (!realm.on && (!game || w[2]) ? menu() : close()),
  addressOf,
  updates: published(__REVISION__),
  calm: () =>
    saving === 2 ||
    !!navigator.connection?.saveData ||
    matchMedia("(prefers-reduced-motion: reduce)").matches,
});
const unread = () => notice("No se pudo abrir el libro");
/** The history of the country, told as the years of the world go by. */
const book = chronicle({
  icon,
  era: () => realm.era,
  // Each world is at its own moment, and has its own pages to be read.
  store: () => ground(),
  ending: async () => ({
    ...ending(await realm.score(), realm.faction),
    sigue: realm.era.next && nextSeason(realm.era.next),
  }),
  enter() {
    modal("Crónica", "libro", "");
    $("#veil").hidden = true;
  },
  leave: () => close(),
  calm: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  sound: {
    get on() {
      return wanted.voces;
    },
    toggle: () => toggle("voces"),
    reader,
  },
});
function snapshot() {
  const { aiTime, raid, round } = game;
  return {
    civ: game.civs[0],
    map: game.map,
    enemy: game.civs[1],
    data: Array.from(w),
    ai: { aiTime, raid, round },
  };
}
const restore = (saved) => launch(saved.civ, saved.map, saved.enemy, saved);
const accounts = playerAccounts({
  modal,
  canSave: () => !realm.on && game && !w[2] && !game.link,
  icon,
  clock,
  snapshot,
  restore,
  locked: () => !realm.on && (!game || !!w[2]),
  lobby: () => home(),
  notice,
});
// The persistent world. Battles and practice matches borrow its screen.
let engine;
const getEngine = async () => {
  engine ??= await accounts.engine();
  engine.rule ??= rulebook(engine.module);
  return engine;
};
/** What reaches the phone with the game closed. */
const phone = phoneNotices({ accounts, icon, modal });
const realm = openRealm({
  accounts,
  icon,
  tile,
  portrait,
  notice,
  phone,
  play,
  stage: async () => {
    await raise();
    return world;
  },
  engine: getEngine,
  fight: siege,
  menu: () => menu(),
  chronicle: () => book.open()?.catch(unread),
  score: () => table.open(),
  modal: (...a) => modal(...a),
  close: () => close(),
  waiting: () => book.waiting,
  rig,
  saving: () => saving,
  idle: () => performance.now() - touched,
});
/** The link to bring friends, and who brought the most. */
const friends = inviting({
  ask: (act) => accounts.invitations(act),
  icons: { copy: icon(Copy, 18), send: icon(MessageCircle, 18) },
  modal,
  notice,
  shield,
});
const install = installer({
  icon,
  modal,
  close: () => close(),
  changed: () => redrawNotices(),
});
const redrawNotices = noticeCard({
  icon,
  fits: ({ id }) => id !== "instalar" || install.can,
  doors: {
    instalar: () => install.open(),
    celular: () => phone.open(),
    invitar: () => friends.open(),
    novedades: () => news.open(),
  },
});
/** The score of the season. */
const table = scoreboard({
  modal,
  banner,
  ask: () => realm.score(),
  swear: () => realm.swear(),
  tell: () => book.end()?.catch(unread),
  era: () => realm.era,
  me: () => ({
    allies: !!realm.power?.aliados,
    boosts: realm.boosts,
    mine: realm.faction,
    user: accounts.player.user,
  }),
});
/** Everything that the game explains, with the numbers of the world they are in.
 * In a battle and in practice it says nothing about their town. */
const manual = handbook({
  modal,
  icon,
  notice,
  // Whoever went to read more goes back to the same news.
  from: (link) => (link.closest("#dialog.news") ? news.here() : undefined),
  leave: () => (!realm.on && (!game || w[2]) ? menu() : close()),
  ready: () => !!accounts.player?.caudillo && (realm.on || !!game) && !building,
  reading: async () => ({
    homeless: realm.on && !realm.leaderLocked,
    mine: realm.on ? realm.standing : null,
    now: realm.on ? realm.now : undefined,
    pace: accounts.realm.haste || 1,
    realm: accounts.realm.id ?? "",
    revision: realm.on ? realm.revision : undefined,
    rule: (await getEngine()).rule,
    world: accounts.realm.name ?? "tu mundo",
  }),
  go(where) {
    const open = {
      cronica: () => book.index()?.catch(unread),
      marcador: () => table.open(),
      menu: () => menu(),
      practica: () => configure(),
      // Where the world lets them choose it is next to founding, and where it
      // does not, it is the one of their leader.
      faccion: () => (realm.picksSide ? realm.go("mapa") : edit()),
      fundar: () => realm.go("mapa"),
    }[where];
    if (open) open();
    else realm.go(where);
  },
});
// Frames, costs and network, over whatever is on screen. F2 opens it.
const panel = workshop({
  icon,
  notice,
  watch: (on) => world?.watch(on),
  facts: () => ({
    world,
    map: realm.on ? realm.mapCost : 0,
    link: !realm.on && game?.link,
    version: __VERSION__ + (engine ? " · reglas " + engine.version : ""),
    game: realm.on
      ? realm.facts
      : game
        ? [
            ["Pantalla", game.battle ? "Batalla" : "Práctica"],
            ["Reloj de batalla", clock(w[1])],
            ["Unidades y edificios", String(game.all().length)],
            [
              "Cámara",
              `${world.x.toFixed(1)}, ${world.z.toFixed(1)} · ×${world.zoom.toFixed(2)}`,
            ],
          ]
        : [["Pantalla", "Entrada"]],
  }),
});
const edit = (host) =>
  editLeader({
    accounts,
    host,
    modal,
    tile,
    portrait,
    done: () => home(),
    settled: realm.on && realm.leaderLocked,
    side:
      realm.on && (realm.leaderLocked || elective(accounts.realm))
        ? realm.faction
        : undefined,
  });
/** To choose a world: the first time that there is more than one, and from the
 * menu. */
async function choose() {
  const { worlds, caudillo } = accounts.player,
    inside = realm.on;
  modal("Mundos", "options worlds", "<p>Mirando cómo va cada uno…</p>");
  const mine = $("#dialog").firstChild;
  try {
    const [signs, { rule }] = await Promise.all([
      accounts.signs(),
      getEngine(),
    ]);
    // Something else took the screen while they answered.
    if (!mine.isConnected) return;
    modal(
      "Mundos",
      "options worlds",
      doors(worlds, signs, {
        shield,
        emblem: caudillo.emblem,
        here: inside ? accounts.place : "",
        now: Date.now(),
        rule,
      }),
    );
  } catch (err) {
    if (mine.isConnected)
      modal(
        "Mundos",
        "options worlds",
        '<p></p><button id="again" class="primary">Probar de nuevo</button>',
      );
    if ($("#dialog.worlds p")) $("#dialog.worlds p").textContent = err.message;
    if ($("#again")) $("#again").onclick = choose;
    return;
  }
  for (const b of document.querySelectorAll("#dialog [data-world]"))
    b.onclick = () => {
      const { world: id } = b.dataset;
      if (inside && id === accounts.place) return close();
      accounts.move(id);
      realm.close();
      home();
    };
}
/** What this browser keeps of the world on screen, in its season. */
const ground = () => shelf(accounts.realm.id, undefined, accounts.realm.season);
/** Whoever arrives at another season is told once, before founding. */
function newSeason() {
  const { realm: at, player } = accounts,
    key = "caudillos-temporada";
  if (at.season < 2 || realm.leaderLocked) return false;
  try {
    if (ground().getItem(key)) return false;
    ground().setItem(key, "1");
  } catch {}
  const name = seasonName(at.season);
  modal(
    `Empezó la ${name}`,
    "options season",
    welcome(at, player.keepsakes, player.worlds),
  );
  $("#begin").onclick = close;
  return true;
}
let arriving = false,
  failed = 0; // times in a row that the world did not open
/** Loads the version that was published meanwhile. Never in a battle, nor under
 * the hands of whoever is doing something. */
const calm = () =>
  version.old &&
  realm.on &&
  !mode &&
  !arriving &&
  !realm.engaged &&
  !accounts.busy &&
  $("#loading").hidden &&
  !(touched > back && performance.now() - touched < 180_000);
let asking = false,
  retry = 0;
async function renew() {
  if (asking || performance.now() < retry || !calm()) return;
  asking = true;
  try {
    // A phone that has just woken up may have no connection yet, and from the
    // home screen there is no way back from a page that did not load.
    await accounts.reach();
    if (calm()) version.renew();
  } catch {
    retry = performance.now() + 15_000;
  }
  asking = false;
}
/** The same by hand, from the menu, for whoever has no browser around the game. */
async function reload(b) {
  if (realm.engaged && !b.dataset.sure) {
    b.dataset.sure = 1;
    b.lastChild.textContent = "Tocá de nuevo: se pierde lo que no mandaste";
    return;
  }
  const said = b.lastChild.textContent;
  b.disabled = true;
  b.lastChild.textContent = "Cargando…";
  try {
    await accounts.reach();
    version.renew();
  } catch (err) {
    b.disabled = false;
    b.lastChild.textContent = said;
    notice(err.message);
  }
}
/** When the page was last looked at again, after another one. */
let back = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  back = performance.now();
  renew();
});
async function home(report = false) {
  if (!report && version.old) return version.renew();
  if (!world) loadArt(needsDetail(saving, chosen)).catch(() => {});
  if (!accounts.player.caudillo) return edit(await accounts.host());
  if (invite) {
    const code = invite;
    invite = "";
    return openRoom({ code });
  }
  leaveRoom();
  if (accounts.undecided) return choose();
  news.left();
  book.left();
  game = w = null;
  thumb.show(false);
  mode = "";
  veiled(false);
  $("#loading p").textContent = "Llegando a tu provincia…";
  $("#loading").hidden = false;
  arriving = true;
  try {
    await realm.open(report);
    failed = 0;
    $("#loading").hidden = true;
    ready();
    phone.mend();
    // Whoever came for a page reads it before the news.
    const page = mode ? null : requested();
    if (page !== null) manual.open(page);
    const history = mode ? null : requested("cronica");
    // Whoever comes back from a battle wants its report, not the news.
    if (!report && !mode && !newSeason() && !realm.elect())
      news.greet(realm.leaderLocked, realm.peace);
    // One thing at a time: with news on screen, the new chapter waits.
    if (history !== null) book.index()?.catch(unread);
    else if (!report && !mode && realm.leaderLocked) book.greet();
  } catch (err) {
    console.error(err);
    meter.fault(err);
    $("#loading p").innerHTML =
      "No se pudo abrir el mundo. <button>Probar de nuevo</button>";
    failed++;
    // If once more was not enough, it may be the page itself.
    $("#loading button").onclick = () =>
      failed > 1 ? version.renew() : home(report);
    notice(err.message, 5000);
  }
  arriving = false;
}
/** Leads a battle in person. The server runs the same one and keeps the score. */
async function siege(id) {
  if (!$("#loading").hidden) return;
  $("#loading p").textContent = "Llegando al campo de batalla…";
  $("#loading").hidden = false;
  try {
    ({ module: mod } = await getEngine());
    realm.close();
    room = new Siege({
      id,
      world: accounts.place,
      version: engine.version,
      on: {
        begin: (info) => takeField(id, info),
        wait: (text) =>
          text ? notice(text, 0) : $("#notice").classList.remove("show"),
        fail(text) {
          room = null;
          home(true);
          notice(text, 6000);
        },
      },
    });
  } catch (err) {
    if (!err.refused) meter.fault(err);
    home();
    notice(err.message, 5000);
  }
}
async function takeField(id, { lluvia, place, setup, sides, team }) {
  const link = room;
  const match = Game.battle(mod, setup, team);
  match.link = link;
  match.id = id;
  match.place = place;
  // Only to be seen: nobody sees less, nor walks or shoots worse.
  match.rain = match.wet = lluvia ?? 0;
  match.names = sides.map((s) => s.name);
  match.leaders = sides.map((s) => s.leader);
  match.warriors = sides.findIndex((s) => isRaid(s.name));
  sides.forEach((s, n) => {
    if (!s.leader) match.skins[n] = s.empire ? EMPIRE : NOBODY;
  });
  await catchUp(match, link);
  if (link.over) return;
  start(match);
  link.ready();
  const fenced = match.works && match.works >= match.rule(370);
  notice(
    team
      ? `Defendé ${place}.${match.works ? " Los tuyos cruzan la zanja sin trabarse." : ""}`
      : match.works
        ? `Tienen ${fenced ? "palo a pique" : "zanja"} · Entrá por un portón${fenced ? " o abrí una brecha" : ""}`
        : "Vencé a toda la tropa de enfrente. Primero hay que encontrarla.",
    match.works ? 5000 : 3500,
  );
}
const preferences = () => `<div class="scale-control sizes">
   <label for="ui-scale">Tamaño de interfaz</label>
   <output id="ui-value" for="ui-scale"></output>
   <input type="range" id="ui-scale" min="70" max="130" step="5">
   <button id="ui-reset" type="button" aria-label="Restablecer tamaño de interfaz">Restablecer</button>
 </div>
 <div class="graphics">
   <span>${icon(Gauge, 18)}Gráficos</span>
   <div class="switches" role="group" aria-label="Gráficos">${GRAPHICS.map(
     ([label], i) =>
       `<button data-graphics="${i}" aria-pressed="${saving === i}">${label}</button>`,
   ).join("")}</div>
   <small>${GRAPHICS[saving][1]}.</small>
 </div>
 <div class="graphics looks">
   <span>${icon(Palette, 18)}Interfaz</span>
   <div class="switches" role="group" aria-label="Interfaz">${LOOKS.map(
     ([label], i) =>
       `<button data-look="${i}" aria-pressed="${Number(isPlain()) === i}">${label}</button>`,
   ).join("")}</div>
   <small>${LOOKS[Number(isPlain())][1]}.</small>
 </div>
 <div class="graphics papers"${isPlain() ? " hidden" : ""}>
   <span>${icon(Moon, 18)}Papel</span>
   <div class="switches" role="group" aria-label="Papel">${PAPERS.map(
     ([label], i) =>
       `<button data-paper="${i}" aria-pressed="${paperOf() === i}">${label}</button>`,
   ).join("")}</div>
   <small>${PAPERS[paperOf()][1]}.</small>
 </div>
 <div class="graphics colours">
   <span>${icon(Eye, 18)}Colores</span>
   <div class="switches" role="group" aria-label="Colores">${COLOURS.map(
     ([label], i) =>
       `<button data-colours="${i}" aria-pressed="${Number(isClear()) === i}">${label}</button>`,
   ).join("")}</div>
   <small>${COLOURS[Number(isClear())][1]}.</small>
 </div>
 <div class="switches" role="group" aria-label="Sonido">${[
   ["musica", "Música"],
   ["ambiente", "Ambiente"],
   ["voces", "Voces"],
 ]
   .map(
     ([k, label]) =>
       `<button data-sound="${k}" aria-pressed="${wanted[k]}">${icon(wanted[k] ? Volume2 : VolumeX, 18)}${label}</button>`,
   )
   .join("")}</div>
 ${
   switched
     ? `<div class="graphics switched"><div class="switches"><button data-sound="llave" aria-pressed="${wanted.llave}">${icon(wanted.llave ? Volume2 : VolumeX, 18)}Sonar con el teléfono en silencio</button></div>
   <small>${wanted.llave ? "Puede cortar la música que escuches en otra aplicación." : "¿No escuchás nada? Si el teléfono está en silencio, el juego también. Tocá acá para que suene igual."}</small></div>`
     : ""
 }
 <div class="scale-control">
   <label for="volume">Volumen</label>
   <output id="volume-value" for="volume">${wanted.volumen} %</output>
   <input type="range" id="volume" min="0" max="100" step="5" value="${wanted.volumen}">
 </div>`;
function bindPreferences(back) {
  applyScale(uiScale, false);
  $("#ui-scale").oninput = (e) => applyScale(e.target.valueAsNumber);
  $("#ui-scale").onchange = settle;
  $("#ui-reset").onclick = () => {
    applyScale(defaultScale);
    settle();
  };
  for (const b of document.querySelectorAll("#dialog [data-sound]"))
    b.onclick = () => {
      toggle(b.dataset.sound);
      back();
      play();
    };
  $("#volume").oninput = (e) => {
    setVolume(e.target.valueAsNumber);
    $("#volume-value").textContent = `${wanted.volumen} %`;
  };
  $("#volume").onchange = () => play();
  for (const b of document.querySelectorAll("#dialog [data-graphics]"))
    b.onclick = () => {
      saving = Number(b.dataset.graphics);
      chosen = true;
      try {
        localStorage.setItem("caudillos-ahorro", String(saving));
      } catch {}
      applyPower();
      // Up again at once: the sharpness only climbs little by little.
      if (world) {
        world.ratio = world.maxRatio;
        world.resize();
      }
      back();
    };
  for (const b of document.querySelectorAll("#dialog [data-look]"))
    b.onclick = () => {
      wearLook(Number(b.dataset.look));
      back();
    };
  for (const b of document.querySelectorAll("#dialog [data-paper]"))
    b.onclick = () => {
      wearChosen(Number(b.dataset.paper));
      back();
    };
  for (const b of document.querySelectorAll("#dialog [data-colours]"))
    b.onclick = () => {
      wearColours(Number(b.dataset.colours));
      back();
    };
}
/** The rows that every menu ends with. */
const rows = () =>
  `<button id="tuning">${icon(Settings)}Ajustes<small>Tamaño, papel, sonido</small></button>
 <button id="guide">${icon(BookOpen)}Cómo jugar</button>
 <button id="manual">${icon(BookMarked)}${CARTILLA}</button>
 <button id="updates">${icon(Megaphone)}Novedades</button>
 ${realm.on && realm.leaderLocked ? `<button id="chat-settings">${icon(AtSign)}Ajustes de la charla</button>` : ""}
 <button id="discord">${icon(MessagesSquare)}Sumate al Discord</button>
 ${accounts.player?.staff ? `<button id="workshop" aria-pressed="${panel.on}">${icon(Activity)}Panel dev: ${panel.on ? "a la vista" : "oculto"}</button><button id="metrics">${icon(ChartColumn)}Abrir el panel del juego</button>` : ""}`;
function bindRows(back) {
  accounts.bind();
  $("#tuning").onclick = () => tuning(back);
  $("#guide").onclick = guide;
  $("#manual").onclick = () => manual.open("", back);
  $("#updates").onclick = () => news.open();
  if ($("#chat-settings"))
    $("#chat-settings").onclick = () => {
      close();
      realm.chatSettings();
    };
  $("#discord").onclick = () => open(DISCORD, "_blank", "noopener");
  if ($("#workshop"))
    $("#workshop").onclick = () => {
      panel.toggle();
      back();
    };
  if ($("#metrics"))
    $("#metrics").onclick = () =>
      open("https://panel.caudillos.xyz/", "_blank", "noopener");
}
/** How the game looks and sounds, on a sheet of its own. */
function tuning(back) {
  modal(
    "Ajustes",
    "options",
    `${preferences()}
    ${realm.on ? `<button id="reload">${icon(RefreshCw)}Recargar el juego</button>` : ""}
    <button id="back" class="primary">Volver</button>`,
  );
  $("#back").onclick = back;
  if ($("#reload")) $("#reload").onclick = (e) => reload(e.currentTarget);
  bindPreferences(() => tuning(back));
}
/** The menu of the persistent world. */
function settings() {
  modal(
    "Caudillos",
    "options",
    `<button id="resume" class="primary">${icon(Play)}Continuar</button>
    <button id="invite">${icon(UserPlus)}Invitar amigos</button>
    <button id="edit-leader">${icon(UserRoundSearch)}Editar caudillo</button>
    ${accounts.render()}
    ${realm.era ? `<button id="score">${icon(ListOrdered)}Marcador</button><button id="chronicle">${icon(BookOpen)}Crónica</button>` : ""}
    ${accounts.player.worlds.length > 1 ? `<button id="worlds">${icon(Globe)}Mundos</button>` : ""}
    <button id="practice">${icon(Swords)}Practicar una batalla</button>
    <button id="phone">${icon(BellRing)}Avisos en el celular</button>
    ${install.button()}
    ${rows()}
    ${version.waiting ? `<button id="reload" class="primary">${icon(RefreshCw)}Hay una versión nueva · Actualizar</button>` : ""}`,
  );
  $("#resume").onclick = close;
  $("#phone").onclick = () => phone.open();
  if ($("#install")) $("#install").onclick = () => install.open();
  if ($("#reload")) $("#reload").onclick = (e) => reload(e.currentTarget);
  if ($("#score")) $("#score").onclick = () => table.open();
  if ($("#chronicle"))
    $("#chronicle").onclick = () => book.index()?.catch(unread);
  if ($("#worlds")) $("#worlds").onclick = choose;
  $("#edit-leader").onclick = () => edit();
  $("#invite").onclick = () => friends.open();
  $("#practice").onclick = () => configure();
  bindRows(settings);
}
function battleMenu() {
  modal(
    "Batalla en curso",
    "options",
    `<p>La batalla no se detiene mientras mirás este menú.</p>
    <button id="resume" class="primary">${icon(Play)}Continuar</button>
    <button id="delegate">${icon(Users)}Irme y dejar a la IA al mando</button>
    <button id="surrender">${icon(Flag)}Ordenar la retirada</button>
    ${rows()}`,
  );
  $("#resume").onclick = close;
  $("#delegate").onclick = () => home();
  $("#surrender").onclick = (e) => {
    const b = e.currentTarget;
    if (b.dataset.sure) {
      game.act([[7]]);
      close();
    } else {
      b.dataset.sure = 1;
      b.lastChild.textContent = "Tocá de nuevo: se da por perdida";
    }
  };
  bindRows(battleMenu);
}
/** The seal of how it ended. It falls on the sheet as it opens, and stays there
 * if the same sheet is drawn again. */
const waxed = (won) =>
  `<i class="waxed${won ? "" : " lost"}${$("#veil").hidden ? " falls" : ""}"></i>`;
/** Waits for the server's word, then shows the report. */
async function aftermath() {
  const { id, me } = game,
    won = w[2] === me + 1,
    link = room;
  modal(
    won ? "Victoria" : "Derrota",
    "options",
    waxed(won) + "<p>Contando a los que quedaron…</p>",
  );
  // At least 0.9 s, or a quick answer would take the seal away as it falls.
  for (let n = 0; n < 40 && (n < 6 || !link.finished); n++)
    await new Promise((resolve) => setTimeout(resolve, 150));
  if (game?.id === id) home(true);
}
function menu() {
  if (realm.on) return settings();
  if (game.battle) return battleMenu();
  const ended = w[2] > 0,
    won = w[2] === game.me + 1,
    duel = !!game.link;
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(saveKey()));
  } catch {}
  const leaveButton =
    '<button id="to-realm">' + icon(Home) + "Volver a tu provincia</button>";
  modal(
    ended
      ? won
        ? "Victoria"
        : "Derrota"
      : duel
        ? "Duelo en curso"
        : "Partida en pausa",
    "options",
    `${ended ? waxed(won) : ""}
 <p>${maps[game.map][0]} · ${clock(w[1])}</p>
 ${ended ? "<p>" + (game.w[game.bases[won ? 1 - game.me : game.me]] === 5 ? (won ? "Tu rival abandonó o se rindió." : "Abandonaste la partida.") : won ? "Destruiste la comandancia rival." : "Cayó tu comandancia.") + "</p>" : '<button id="resume" class="primary">' + icon(Play) + "Continuar</button>"}
 ${accounts?.render() ?? ""}
 ${duel && !ended ? '<button id="surrender">' + icon(Flag) + "Rendirse</button>" : '<button id="new">' + icon(Flag) + "Otra práctica</button>"}
 ${ended || !duel ? leaveButton : ""}
 ${ended || duel ? "" : '<button id="save">' + icon(Save) + "Guardar en este equipo</button>"}
 ${saved && (ended || !duel) ? '<button id="load">' + icon(FolderOpen) + "Cargar local · " + civs[saved.civ][0] + " · " + clock(saved.data[1]) + "</button>" : ""}
 ${rows()} `,
  );
  bindRows(menu);
  if ($("#to-realm")) $("#to-realm").onclick = () => home();
  if (!ended) {
    $("#resume").onclick = () => {
      if (paused) {
        paused = false;
        $("#pause").innerHTML = icon(Pause, 17);
      }
      close();
    };
    if ($("#save"))
      $("#save").onclick = () => {
        try {
          localStorage.setItem(saveKey(), JSON.stringify(snapshot()));
          close();
          notice("Partida guardada en este navegador");
        } catch {
          notice("Este navegador no permite guardar la partida");
        }
      };
  }
  if ($("#load")) $("#load").onclick = () => restore(saved);
  if ($("#new")) $("#new").onclick = () => configure();
  if ($("#surrender"))
    $("#surrender").onclick = (e) => {
      const b = e.currentTarget;
      if (b.dataset.sure) {
        game.act([[7]]);
        close();
      } else {
        b.dataset.sure = 1;
        b.lastChild.textContent = "Tocá de nuevo para rendirte";
      }
    };
}
/** What the trees take from the pace of each, or from a charge, in percent. */
const slower = (what) => Math.round((1 - law(362, what)) * 100);
const battleHelp = () =>
  `<p>${icon(MousePointerClick)} En la batalla: ${byTouch() ? "tocá la tropa y después adónde va o a quién ataca. En un teléfono, abajo tenés un botón por cada tipo de tropa y tres órdenes: Atacar, Aguantar y Retirarse. Con los tres puntos aparecen las posturas y las formaciones. En las batallas grandes, cada figura representa a varios soldados. Arrastrá con un dedo para mover la vista y separá dos para acercarla." : "arrastrá para seleccionar, clic derecho para mover o atacar. Con Mayús, esa orden espera a que terminen la anterior. Q elige a los lanceros, W a los cañones, E a los fusileros y R a los jinetes, y la cámara va hasta ellos. Si mantenés apretada la letra, los sigue hasta que la soltás. G selecciona a todos. El mapa se mueve con las flechas o llevando el mouse al borde."}</p>`;
/** What is the same in a battle and in practice. */
const command = () => `${
  small()
    ? ""
    : `<p>${icon(Users)} <b>Grupos.</b> Seleccioná unidades y tocá + para guardarlas con un número${byTouch() ? ". Tocá el grupo para llamarlo. Dos toques llevan la cámara." : ", o apretá N y un número. Tocá el grupo, o su número, para llamarlo. Dos toques llevan la cámara y Mayús lo suma."} Mantenelo apretado para cambiar quiénes son.</p>
 `
}<p>${icon(Shield)} <b>Posturas.</b> En Ataque persiguen a quien vean. En Defensiva pelean cerca y vuelven a su lugar. En Mantener no se mueven. En Alto el fuego no atacan solos. Una orden directa de atacar se cumple siempre.</p>
 <p>${icon(spread)} <b>Formaciones.</b> Abierta contra fusiles y torres: reciben menos daño, pero sufren a los jinetes. Cerrada contra jinetes: aguantan más, pero marchan lento y sufren a los fusiles; es solo para los de a pie. Contra un poco de todo, Línea. Formarse lleva ${DRILL} segundos, así que hacelo antes del choque.</p>
 <p>${icon(Sword)} <b>Avanzar.</b> ${small() ? "Con la postura en Ataque, tocá" : `Con ${byTouch() ? "" : "F o "}el botón, elegí`} un lugar: marchan peleando con lo que encuentren. La marcha común no se detiene a pelear, y sirve para retirarse.</p>${
   game && !game.foggy
     ? ""
     : `
 <p>${icon(Eye)} <b>Niebla.</b> Ves lo que rodea a tu gente y a tus edificios, y a quien no ves no le podés apuntar. A los otros les pasa lo mismo. El jinete ve más lejos que el de a pie: mandalo adelante a explorar. Los edificios que ya viste quedan marcados. Si pasan 45 segundos sin ver a nadie, la polvareda delata dónde están.</p>`
 }${
   game && !troops(CANNON).length
     ? ""
     : `
 <p>${tile("canon")} <b>Cañones.</b> Tocá Cañones y después el blanco: un mangrullo, un edificio o la tropa. El círculo marca hasta dónde llegan, y alguien tiene que ver el blanco. Van despacio, tardan ${law(316, 1)} segundos en acomodarse y no se defienden de cerca: que no queden solos.</p>`
 }${
   game && !game.hilly
     ? ""
     : `
 <p>${icon(Mountain)} <b>Lomas.</b> Las rayas marcan dónde empieza lo alto. Desde arriba se ve más lejos, y fusiles y torres pegan hasta 15 % más. De abajo hacia arriba, hasta 15 % menos. Subir es más lento. Cada bando tiene las suyas, a la misma distancia.</p>`
 }${
   game && !game.woods.length
     ? ""
     : `
 <p>${icon(Trees)} <b>Monte.</b> Las manchas de árboles tupidos, oscuras en el minimapa. Adentro se ve y te ven recién a ${law(362)} pasos, pero quien tira o pega se delata. De a pie se marcha un ${slower(1)} % más lento, a caballo un ${slower(2)} % y con cañones un ${slower(3)} %. Sin lugar para la carga, los jinetes pegan un ${slower(4)} % menos. Solos no entran: rodean, salvo que los mandes. Los árboles sueltos son adorno.</p>`
 }${
   game && !game.works
     ? ""
     : `
 <p>${tile("zanja")} <b>Zanja y palo a pique.</b> Rodean la comandancia de quien los hizo y dejan tres portones. Los de adentro pasan sin trabarse. El que ataca y se mete en la zanja queda lento y pega menos, sobre todo a caballo. Las estacas tapan parte de los tiros. Para abrir una brecha, mandá a la tropa o los cañones contra un tramo.</p>`
 }`;
function guide() {
  if (realm.on || game?.battle) return rules();
  modal(
    "Cómo jugar",
    "help",
    `<p>Destruí la comandancia rival y protegé la tuya. Enfrente: ${civs[game.civs[1 - game.me]][0]}.</p>
 ${
   byTouch()
     ? `<p>${icon(MousePointerClick)} Tocá una unidad o un edificio para seleccionarlo, y después tocá el destino: el suelo para ir, un recurso para recoger, una obra para construir o un enemigo para atacar.</p>
 <p>${icon(Move)} Arrastrá con un dedo para mover la vista y separá dos para acercarla. El minimapa te lleva a cualquier punto.</p>`
     : `<p>${icon(MousePointerClick)} Clic para seleccionar, arrastrá para formar un grupo. Mayús suma unidades. Clic derecho para mover, recoger, construir o atacar. Con Mayús, esa orden espera a que terminen la anterior.</p>
 <p>${icon(Move)} Llevá el mouse al borde del mapa o arrastrá con el botón central. La rueda acerca y el minimapa te lleva a cualquier punto. También andan las flechas y, cuando no dirigís la tropa, WASD.</p>`
 }
 <p>${icon(Pickaxe)} Mandá peones a una granja, frutales, monte, oro o piedra. Poné varios en una obra para acelerarla. Las casas aumentan tu límite hasta 60.</p>
 <p>${icon(Flag)} Seleccioná la comandancia o un cuartel y ${byTouch() ? "tocá un lugar" : "hacé clic derecho"} para fijar el destino de las próximas unidades. Los peones pueden ir directo a trabajar o reparar. ${byTouch() ? "Tocá un puesto de la cola para cancelarlo." : "Clic en un puesto de la cola para cancelarlo. Mayús + clic entrena hasta cinco."}</p>
 <p>${icon(Swords)} Entrená soldados en el cuartel. ${byTouch() ? "Tocá Ejército o a un soldado para volver al mando de batalla. Tocá un peón o un edificio para ver sus órdenes." : "Con G los seleccionás a todos y pasás a las teclas de batalla. Con Asaltar atacan la comandancia."} Completá la movilización en la comandancia para desbloquear jinetes.</p>
 ${battleHelp()}
 ${command()}
 ${
   byTouch()
     ? ""
     : `<p>Con − y + cambiás el tamaño de los paneles. Con 0 vuelve al normal.</p>
 <p>C · Caudillo &nbsp; H · Comandancia &nbsp; B · Cuartel &nbsp; I · Peón inactivo<br>Espacio · Pausa &nbsp; Esc · Cancelar o abrir menú</p>`
 }
 <button id="back" class="primary">Volver</button>`,
  );
  $("#back").onclick = menu;
}
function rules() {
  modal(
    "Cómo jugar",
    "help",
    `<p>${icon(BookMarked)} <span>Esto es lo básico. Todo lo demás, con sus números, está en la ${bookLink("", CARTILLA)}.</span></p>
 <p>${icon(Castle)} Tu pueblo produce solo, aunque cierres el juego. Entrá un rato, ordená obras y tropa, y volvé después.</p>
 <p>${icon(Pickaxe)} Tocá un edificio para ampliarlo. Podés tener dos obras a la vez y dejar una más en espera, que se paga recién cuando empieza. El galpón marca cuánto podés guardar. Si te falta algo y lo tenés en otro pueblo con mercado, desde la misma obra lo mandás a traer. Con más de un pueblo, el panel suma los recursos y la tropa de todos: tocá la suma para ver qué hay en cada uno.</p>
 <p>${icon(Users)} Los que trabajan y los soldados cobran en oro, y todos comen. La tropa sale de los hombres de 18 a 49 años: si reclutás a muchos, faltan brazos en el campo. Sin alimento la gente muere de a poco, y sin oro el trabajo rinde menos y la tropa se va. Tocá la gente, arriba, para ver quiénes son, qué los trae y en qué se gasta.</p>
 <p>${icon(ChevronRight)} Con la flecha del borde escondés el panel y ves más pueblo o más mapa. Con teclado, es la P. Vuelve solo cuando tocás algo, y si te atacan la flecha te avisa.</p>
 <p>${icon(Flag)} En el mapa, tocá bandoleros, pueblos o ciudades para atacar. La tropa tarda en llegar y puede volver con recursos. Desde el panel del pueblo la mandás a otro tuyo o la traés, y salís desde ahí.</p>
 <p>${icon(Swords)} Cada batalla se puede dirigir en persona. Tenés dos horas para entrar desde que llegan. Si va uno solo, la IA maneja al otro. Si no va nadie, se resuelve por la fuerza de cada uno y un poco de suerte.</p>
 <p>${icon(Star)} Tu caudillo gana respeto peleando parejo, tratando bien a los vecinos y ayudando a las ciudades. No pega más fuerte: con 25 de respeto lo empieza a seguir una partida de bandoleros vencidos, y con 60, jinetes de una nación amiga con tratado. Se cuentan con la tropa del pueblo, comen y cobran como los demás, y solo salen con él. Tocá a tu caudillo en el panel para ver cómo le va.</p>
 <p>${icon(Handshake)} Una nación que tiene tratado con vos y te tiene confianza te puede mandar auxiliares: jinetes que pelean con vos sin cobrar ni ocupar lugar. No son tuyos. Se vuelven a su tierra si se vence o se rompe el tratado, si te quedás sin comida o si cae la mitad.</p>
 ${realm.pacts ? `<p>${icon(Handshake)} Podés hacer pactos con hasta 12 caudillos, de cualquier facción. Mientras duran no se atacan, no se saquean ni se espían, y se pueden prestar tropa. Cada uno se entera cuando al otro lo atacan. Están en el panel de tu pueblo, en Pactos.</p>` : ""}
 <p>${icon(Shield)} A igual costo, el lancero le gana al jinete, el jinete al fusilero y el fusilero al lancero. Vale también cuando no va nadie. Mezclá tu tropa según a quién enfrentes.</p>
 ${battleHelp()}
 ${command()}
 <p>${icon(Castle)} ${realm.sieges ? `Las ciudades históricas le dan ventajas a toda tu facción. Un ataque solo saquea. Para quedarse con un pueblo o una ciudad hay que sitiarlos hasta que se subleven, y eso lleva días. Si te sitian, pedí ayuda, salí a pelear o negociá. ${bookLink("sitio", "Más en la cartilla")}` : "Las ciudades históricas se conquistan y le dan ventajas a toda tu facción. Los pueblos sólo se saquean: nadie te puede quitar uno."}</p>
 <p>${icon(WheatOff)} A las ciudades históricas les pasan cosas: hambrunas, epidemias y motines, que las dejan con menos defensa mientras duran, y ferias, donde se cambia mejor. Se anuncian un día antes en el mapa. Desde la ficha de la ciudad podés mandar carretas con alimento u oro: si entre todos juntan lo que falta, termina antes. La guarnición no pierde a nadie.</p>
 <p>${icon(Handshake)} También podés comerciar con ellas. Cada una vende lo suyo y compra lo que le falta, y cuanto más te conocen, mejor te pagan. Con 60 de reputación abrís una casa de comercio, que junta lo típico de la ciudad para que lo traigan tus carretas. Si atacás la ciudad, la perdés. Está en la ficha de cada ciudad y en el mercado.</p>
 <p>${icon(BookOpen)} Cada capítulo de la Crónica cambia algo mientras dura, y es igual para todos. La última página del capítulo te dice qué. Al final, la facción que va primera se queda con la aduana y las otras se pueden unir en su contra. Lo ves en Marcador.</p>
 <p>${icon(Church)} La Iglesia no pelea ni se la puede atacar. Visitá sus misiones con un chasqui y dales limosna. Si se llevan bien, te piden una parcela para una capilla: cura a parte de los que caen defendiendo ese pueblo, el caudillo se repone antes ahí y los malones se ven venir con más tiempo. Saquear un pueblo con capilla los ofende.</p>
 <button id="back" class="primary">Volver</button>`,
  );
  $("#back").onclick = menu;
}
function configure(map = game?.map ?? 0, enemy = game?.civs[1 - game.me]) {
  const leader = accounts.player.caudillo;
  // The one they play with, if it is not the one of the account.
  const civ = realm.faction ?? leader.faction;
  document.documentElement.style.setProperty("--divisa", cloth(civ));
  if (enemy === undefined || enemy === civ) enemy = civ < 2 ? 2 : 0;
  let local;
  try {
    local = JSON.parse(localStorage.getItem(saveKey()));
  } catch {}
  const options = civs
    .map(([label], i) =>
      i === civ
        ? ""
        : `<option value="${i}" ${i === enemy ? "selected" : ""}>${label}</option>`,
    )
    .join("");
  modal(
    "Practicar una batalla",
    "setup",
    `
    <div class="commander">${portrait(leader.portrait)}
      <div><h2 id="full-name"></h2><span>${civs[civ][0]}. ${civs[civ][1]}</span><span>${skills[leader.skill][0]}. ${skills[leader.skill][1]}</span></div>
    </div>
    <p>Una escaramuza suelta, con economía propia. No cambia nada en tu provincia.</p>
    <h3>Campo de batalla</h3>
    <div class="choices maps">${maps.map(([name], i) => `<button class="${map === i ? "active" : ""}" aria-pressed="${map === i}">${plan(i)}${name}</button>`).join("")}</div>
    <p>${maps[map][1]}</p>
    <footer><label>Rival <select>${options}</select></label><button class="primary" id="start">Comenzar</button></footer>
    <button id="duel">${icon(Swords)}Jugar contra otra persona</button>
    <div class="links"><button id="to-realm">Volver a tu provincia</button>${accounts.player.saved ? '<button id="continue-cloud">Cargar de la nube</button>' : ""}${local ? '<button id="local">Cargar local</button>' : ""}</div>`,
  );
  $("#full-name").textContent = leader.first + " " + leader.last;
  $("#to-realm").onclick = () => (realm.on ? close() : home());
  document
    .querySelectorAll(".maps button")
    .forEach((el, i) => (el.onclick = () => configure(i, enemy)));
  $("select").onchange = (e) => (enemy = Number(e.target.value));
  if ($("#continue-cloud")) $("#continue-cloud").onclick = accounts.load;
  if ($("#local")) $("#local").onclick = () => restore(local);
  $("#start").onclick = () => launch(civ, map, enemy);
  $("#duel").onclick = () => duelMenu(map);
}
// Rooms live in the address, so reloading the page returns to the same match.
let room = null,
  invite = (new URLSearchParams(location.search).get("sala") ?? "")
    .toUpperCase()
    .slice(0, 5);
function address(code) {
  history.replaceState(
    null,
    "",
    location.pathname + (code ? "?sala=" + code : ""),
  );
}
function leaveRoom() {
  if (!room) return;
  room.leave();
  room = null;
  address("");
}
function duelMenu(map) {
  modal(
    "Jugar contra otra persona",
    "duel",
    `<p>Cada uno dirige a su propio caudillo. Se juega en ${maps[map][0]}, sin pausas.</p>
    <button class="primary" id="create-room">Crear sala</button>
    <form id="join-room"><label>¿Te pasaron un código?<input name="code" required minlength="5" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="5 letras o números"></label><button type="submit">Entrar</button></form>
    <div class="links"><button id="back">Volver</button></div>`,
  );
  $("#create-room").onclick = () => openRoom({ map });
  $("#join-room").onsubmit = (e) => {
    e.preventDefault();
    const code = new FormData(e.currentTarget).get("code");
    openRoom({ code: code.trim().toUpperCase() });
  };
  $("#back").onclick = () => configure(map);
}
async function openRoom({ code, map = 0 }) {
  leaveRoom();
  modal("Jugar contra otra persona", "duel", "<p>Conectando con la sala…</p>");
  try {
    const engine = await getEngine();
    mod = engine.module;
    room = new Duel({
      code,
      map,
      version: engine.version,
      on: {
        room: waitingRoom,
        begin: (info) => launch(0, info.map, 0, null, info),
        wait: (text) =>
          text ? notice(text, 0) : $("#notice").classList.remove("show"),
        fail(text) {
          room = null;
          address("");
          home();
          notice(text, 6000);
        },
      },
    });
  } catch (err) {
    if (!err.refused) meter.fault(err);
    home();
    notice(err.message, 5000);
  }
}
function waitingRoom(code) {
  address(code);
  modal(
    "Sala " + code,
    "duel",
    `<p>Pasale el enlace o el código a tu rival. La partida empieza sola cuando entre.</p>
    <output class="room-code">${code}</output>
    <button class="primary" id="copy-link">${icon(Copy)}Copiar enlace</button>
    <p class="waiting" role="status">Esperando a tu rival…</p>
    <div class="links"><button id="cancel-room">Cerrar la sala</button></div>`,
  );
  $("#copy-link").onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      $(".waiting").textContent = "Enlace copiado. Esperando a tu rival…";
    } catch {
      $(".waiting").textContent =
        "Copiá el código a mano. Esperando a tu rival…";
    }
  };
  $("#cancel-room").onclick = () => home();
}
async function catchUp(match, link) {
  while (link.queue.length > 2 && !match.w[2]) {
    $("#loading p").textContent = "Poniéndote al día con la partida…";
    const until = performance.now() + 40;
    while (performance.now() < until && link.advance(match));
    match.events.length = 0;
    await new Promise((resolve) => setTimeout(resolve));
  }
}
// Builds the shared match and replays whatever was already played.
async function joinField({ map, team, players }) {
  const link = room,
    [a, b] = players.map((p) => p.caudillo);
  const ground = battleground(engine.rule, map);
  const match = new Game(mod, a.faction, ground, b.faction, a.skill, {
    me: team,
    foe: b.skill,
  });
  match.leaders = [a, b];
  match.link = link;
  address(link.code);
  await catchUp(match, link);
  if (link.over) return ($("#loading").hidden = true);
  start(match);
  link.ready();
  notice("Contra " + players[1 - team].user + ". ¡Suerte!", 3500);
}
$("#faction").onclick = () => (game.link ? menu() : configure());
$("#pause").onclick = pause;
$("#menu").onclick = menu;
$("#speed").onclick = () => {
  speed = speed === 1 ? 1.5 : speed === 1.5 ? 2 : speed === 2 ? 0.5 : 1;
  $("#speed").textContent = speed + "×";
  play();
};
const muster = () => {
  if (game.battle) army();
  else center(game.bases[game.me]);
};
$("#locate").onclick = muster;
window.onkeydown = (e) => {
  // The browser fills in names and passwords with keys that are none.
  const k = (e.key ?? "").toLowerCase();
  if (realm.on && $("#loading").hidden && !accounts.busy && !e.repeat) {
    if (k === "escape") mode ? close() : realm.escape();
    if (mode || e.ctrlKey || e.metaKey || e.altKey) return;
    if (steers(e.target, document.body, realm.tab)) keys.add(k);
    if (k === "p" && !e.target.closest?.(WRITING)) realm.flip();
    return;
  }
  // With Ctrl or Alt they change tabs in many browsers, also while held down.
  if (game && !realm.on && !mode && digit(e)) e.preventDefault();
  if (!game || e.repeat || accounts.busy || !$("#loading").hidden) return;
  if (k === "escape") {
    if (mode) {
      if (w[2]) menu();
      else close();
    } else if (building || aiming || drag || performance.now() < arming)
      cancel();
    else menu();
    return;
  }
  if (mode) return;
  if (
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    ["-", "+", "=", "0"].includes(k)
  ) {
    e.preventDefault();
    applyScale(k === "0" ? defaultScale : uiScale + (k === "-" ? -5 : 5));
    settle();
    notice("Tamaño de interfaz · " + uiScale + " %", 1100);
    return;
  }
  // Not every browser lets go of Ctrl or Alt with a number. N and then the
  // number works in all of them.
  const n = digit(e);
  if (n) {
    if (performance.now() < arming || e.ctrlKey || e.metaKey || e.altKey)
      keep(n);
    else call(n, e.shiftKey);
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  keys.add(k);
  if (k === " ") {
    e.preventDefault();
    pause();
  }
  if (k === "n") {
    if (!movable().length)
      return notice("Seleccioná unidades para armar un grupo");
    cancel();
    arming = performance.now() + 4000;
    notice("Guardar grupo · Tocá un número del 1 al 9", 4000);
  }
  if (k === "f") aim(!aiming);
  if (k === "c") {
    const id = game.leader();
    if (id) center(id);
    else
      notice(
        w[game.head + 9]
          ? "Tu caudillo cayó en combate"
          : "Esta partida es anterior a los caudillos",
      );
  }
  if (k === "h") muster();
  if (k === "b" && !game.battle) {
    const i = game.all(game.me).find((i) => w[i] === 7);
    if (i) center(i);
  }
  if (k === "g" && !commanding) return army();
  if (k === "i" && !game.battle) idle();
  if (k === "f1") {
    e.preventDefault();
    guide();
  }
  hotkeys.find((a) => a.letter.toLowerCase() === k)?.run(e);
};
// Returning what `delete` says would keep the space bar from pressing buttons.
window.onkeyup = (e) => {
  keys.delete((e.key ?? "").toLowerCase());
};
window.onpointercancel = window.onblur = () => {
  edge = [0, 0];
  previewIds = null;
  onField = false;
  keys.clear();
  rig.fingers.clear();
  rig.stop();
  drag = null;
  dragMini = false;
  $("#dragbox").hidden = true;
};
window.onresize = () => {
  // A phone that turns has room for another size, but not for its keyboard.
  if (!document.activeElement?.matches(WRITING)) {
    applyScale(uiScale, false);
    settle();
  }
  if (!world) return;
  world.resize();
  world.prepare(needsDetail(saving, chosen), saving > 0).catch(() => {});
};
document.onvisibilitychange = () => {
  if (document.hidden && game && !mode && !paused) pause();
  if (!document.hidden && game) accounts.check();
};
// How well it runs goes to the server every few minutes, and on leaving.
let told = 0;
function tell(least) {
  // A browser run by a test says nothing about how it goes for people.
  if (navigator.webdriver) return;
  const now = Date.now();
  if (now - told < 60_000) return;
  const sample = meter.harvest(least);
  if (!sample) return;
  told = now;
  accounts.pulse({ ...sample, graphics: saving, version: __VERSION__ });
}
meter.place = () =>
  realm.on
    ? realm.tab
    : game
      ? game.battle
        ? "batalla"
        : "partida"
      : "entrada";
addEventListener("error", (e) => meter.fault(e.error ?? e.message));
addEventListener("unhandledrejection", (e) => meter.fault(e.reason));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) tell(10);
});
let last = 0,
  refresh = 0;
function frame(t) {
  requestAnimationFrame(frame);
  meter.beat(t);
  const quick = rig.busy && world?.ratio === world?.maxRatio;
  if (last && t - last < battlePace(saving, quick) && !world?.blank) return;
  const began = performance.now();
  const scene = turn(t);
  if (scene) {
    const cap = Math.round(1000 / world.budget);
    meter.frame(scene, t, performance.now() - began, cap);
  }
}
/** One turn of the game. Says what it drew, if anything. */
function turn(t) {
  const gap = last ? t - last : 0,
    dt = Math.min(0.2, gap / 1000);
  last = t;
  // In a battle the letters go to the troops, and only the arrows move it.
  const [dx, dz] = heading(keys, realm.on || !commanding);
  // A match against a person goes on behind any open panel.
  if (realm.on) {
    last = t;
    const town = !mode && realm.tab === "pueblo";
    rig.push(town ? dx : 0, town ? dz : 0);
    if ((dx || dz) && !mode) realm.sail([dx, dz], dt);
    const drawn = realm.frame(t, mode === "libro");
    // A nap says nothing about how fast this machine is.
    if (drawn === "siesta") meter.at = 0;
    return drawn === true && "pueblo";
  }
  if (!game) return;
  const link = !w[2] ? game.link : null;
  if (!mode) {
    const place = tied();
    if (place) hug(place, dt);
    else {
      rig.push(dx + edge[0], dz + edge[1]);
      rig.step(dt);
      if (escort) follow(dt);
    }
    if (building) {
      const [x, z] = world.spot(...pointer);
      world.preview(building, x, z, game.valid(building, x, z));
    }
  }
  if (link?.lost) {
    // Drifted from what the server has. Start again from its log.
    const { battle, id } = game;
    link.close();
    game = w = null;
    if (battle) siege(id);
    else openRoom(link);
    return;
  }
  if (!mode || link) {
    if (link && link.queue.length > 30) {
      // Back from another tab. Skip ahead without showing every step.
      const until = performance.now() + 25;
      while (performance.now() < until && link.queue.length > 2)
        link.advance(game);
      timeAccumulator = 0;
      game.events.length = 0;
    } else if (!paused) {
      const began = performance.now();
      timeAccumulator += dt * (link ? link.rate : speed);
      while (timeAccumulator >= 0.05) {
        if (link && !link.advance(game)) {
          timeAccumulator = 0.05;
          break;
        }
        if (!link) game.step();
        timeAccumulator -= 0.05;
      }
      meter.sim += (performance.now() - began - meter.sim) * 0.1;
      for (const e of game.events) {
        // In the fog, the raid is news once somebody sees it.
        if (e.raid && !game.foggy) {
          notice("¡El ejército rival marcha hacia tu comandancia!", 5000);
          play(2);
        } else if (e.raid) raided = true;
        else if (world.veil?.clear(e.x, e.z) ?? true) {
          world.effect(e);
          const far = Math.hypot(e.x - world.x, e.z - world.z) / 16;
          if (e.death || far >= 1.6) continue;
          if (e.k === CANNON) play(3, Math.max(0.2, 1 - far / 1.6));
          else if (far < 1) play(2, 1 - far);
        }
      }
      game.events.length = 0;
    }
    if (onField && !drag && !mode) {
      hover = world.hit(...pointer);
      field.style.cursor = cursor();
    }
    const due = paused ? [] : stages.due(w);
    if (due.length) game.act(due);
    world.marks = {
      posts: posts(w, selected, game.me),
      ahead: stages.ahead(selected),
    };
    world.adapt(gap, t, budgetOf(battlePace(saving)));
    world.draw(
      previewIds ?? selected,
      hover,
      paused ? 0 : dt * speed,
      Math.min(1, timeAccumulator / 0.05),
    );
    bars();
    if (!game.battle)
      production.track(
        game,
        world,
        selected,
        hover,
        pointer,
        drag,
        previewIds?.length ?? 0,
        building,
        aiming,
      );
    if (t > refresh) {
      update();
      refresh = t + 90;
    }
    if (w[2]) setMood(null);
    if (w[2] && game.battle) aftermath();
    else if (w[2]) {
      if (room) {
        room.close();
        room = null;
        address("");
      }
      menu();
    }
    return "batalla";
  }
}
if (location.protocol === "file:") {
  $("#loading p").innerHTML =
    '<a href="https://caudillos.xyz">Entrá a caudillos.xyz para jugar</a>';
} else {
  await accounts.init();
  // The province keeps its own notice up until the server answers.
  if (!arriving) $("#loading").hidden = true;
  if (invite)
    notice(
      "Te invitaron a una partida. Entrá con tu cuenta para jugarla.",
      6000,
    );
  setInterval(() => {
    if (!document.hidden && game) accounts.check();
  }, 120_000);
  setInterval(() => {
    if (!document.hidden) tell(10);
  }, 300_000);
  // Often enough to be in time for whoever has just come back.
  setInterval(() => {
    if (!document.hidden) renew();
  }, 3000);
  requestAnimationFrame(frame);
}
