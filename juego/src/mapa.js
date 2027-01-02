import iconSrc from "../art/iconos.webp";
import { every } from "./buscador.js";
import { roads, routeOf, stops, whereabouts } from "./caminos.js";
import { CARTS, closest, rideKey } from "./encuentro.js";
import { clamp } from "./game.js";
import { ago, Mist } from "./niebla.js";
import { isRaid } from "./naciones.js";
import { mark } from "./senas.js";
import { shrines } from "./iglesia.js";
import { turmoil } from "./ciudades.js";
import { sail } from "./teclas.js";
import { nations } from "./territorios.js";
import {
  badge,
  EMPIRE,
  isClear,
  livery,
  NOBODY,
  onColours,
  woven,
} from "./pano.js";
import { dye, picture, sheets, spot, COLS as SHEET } from "./icons.js";
import { arrange, gather, geography, HAMLETS, looks, rule } from "./rotulos.js";
import { Ground } from "./terreno.js";
import { Showers } from "./chaparron.js";
import { isNight, isPlain, onWear } from "./tema.js";

export const provinces = [
  "",
  "Buenos Aires",
  "Santa Fe",
  "Entre Ríos",
  "Corrientes",
  "Córdoba",
  "Santiago del Estero",
  "Tucumán",
  "Salta",
  "Catamarca",
  "La Rioja",
  "San Juan",
  "Mendoza",
  "San Luis",
  "Banda Oriental",
  "Paraguay",
  "La Paz",
  "Cochabamba",
  "Chuquisaca",
  "Potosí",
  "Santa Cruz",
  "Coquimbo",
  "Santiago de Chile",
  "Concepción",
  "Rio Grande do Sul",
  "São Paulo",
  "Mato Grosso",
];
/** Some of them in a sentence: "Santa Fe, Entre Ríos o Corrientes". */
export const eitherOf = (list) =>
  new Intl.ListFormat("es", { type: "disjunction" }).format(
    list.map((p) => provinces[p]),
  );
provinces[30] = "Gran Chaco";
provinces[31] = "Tierra Adentro";
const GOODS = ["alimento", "madera", "oro", "piedra", "cueros"];
const RICH = 11; // from this close the rich lands are marked
const STAGES = 7; // and the postas, fords and passes
const FAR = 5; // farther than this there is no place for rich places
/** The ring of a rich place that nobody works. No faction nor enemy is violet,
 * and it does not look like any of them to whoever is colour blind. */
export const FREE = "#9933cc";
const GRID = 12; // and from this one the cells
/** The closest one gets, in pixels per cell. The largest tiles have 64. */
export const NEAREST = 64;
// Things have a size of their own, so that they do not cover the land. Very
// near there is land to spare and they may grow again.
const upTo = (most, s) => most * (1 + Math.max(0, s - 40) / 60);
/** Thick of the numbers on the borders: above, the columns; aside, the rows. */
export const EDGE = [15, 25];
const LETTER = "Archivo, sans-serif";
const plateFont = (bold) => `${bold ? 700 : 500} ${bold ? 13 : 12}px ${LETTER}`;
/** The ribbon with its edge and its ink, and the leather of the borders. */
const inks = () =>
  isPlain()
    ? {
        ribbon: "#171411",
        edge: "#0000",
        ink: "#ece4d2",
        strap: "#171411",
        number: "#d3c9b5",
      }
    : isNight()
      ? {
          ribbon: "#33281d",
          edge: "#a98a5c",
          ink: "#f0e3c6",
          strap: "#170e08",
          number: "#dcc79c",
        }
      : {
          ribbon: "#e4d2a4",
          edge: "#5a3f24",
          ink: "#2b1a0e",
          strap: "#3b2212",
          number: "#e6d6b2",
        };
/** What a plate has to spare at both sides of its name, with its two cuts. */
const SLACK = 18;
/** What the small shield of a faction takes from it, with the air after it. */
const ARMS = 13;
const shielded = (faction) => faction >= 0 && faction < 5;
/** The colour and the shield that a name has. */
const arms = (faction) =>
  faction >= 0 ? { bar: livery[faction].css, of: faction } : { bar: "" };
/** Those who come to attack are drawn in long dashes, the rest in dots. */
const [DOTS, DASHES] = [
  [2, 7],
  [10, 8],
];
export const terrains = ["Pampa", "Monte", "Sierra", "Costa de río"];

/** The turns of a route, without the shares of time. */
const turns = (route) => {
  const points = [];
  for (let n = 0; n < route.length; n += 3)
    points.push([route[n], route[n + 1]]);
  return points;
};
/** Somebody seen on the move keeps going until their next turn. */
export const drift = ({ x, y, vx, vy, since, until }, now) => {
  const minutes = Math.max(0, Math.min(now, until) - since) / 60_000;
  return [x + vx * minutes, y + vy * minutes];
};

/** The viceroyalty, drawn again only when something moves. */
/** The outline of a ruin, in parts of its size. */
const RUBBLE = [
  [-0.5, 0.4],
  [-0.5, -0.45],
  [-0.32, -0.3],
  [-0.24, -0.42],
  [-0.2, 0.08],
  [-0.04, 0.2],
  [0.08, 0.12],
  [0.2, 0.22],
  [0.24, -0.2],
  [0.36, -0.1],
  [0.5, -0.3],
  [0.5, 0.4],
];
export class Chart {
  constructor(canvas, rule, pick) {
    Object.assign(this, { canvas, rule, pick });
    this.c = canvas.getContext("2d");
    [this.cols, this.rows] = [rule(23, 0), rule(23, 1)];
    this.land = [];
    this.kinds = [];
    this.haunts = [];
    this.bands = [];
    this.stops = stops;
    const sums = [];
    for (let y = 0; y < this.rows; y++)
      for (let x = 0; x < this.cols; x++) {
        const code = rule(13, x, y),
          p = code % 32,
          level = rule(15, x, y, 1);
        this.land.push(p);
        this.kinds.push(p ? (code >> 5) % 4 : 0);
        // Some are on a pass, until the revision of 2027.
        if (level) this.haunts.push([x, y, level, rule(15, x, y)]);
        const s = (sums[p] ??= [0, 0, 0]);
        s[0] += x + 0.5;
        s[1] += y + 0.5;
        s[2]++;
      }
    this.centres = sums.map(([x, y, n]) => [x / n, y / n]);
    this.x = this.cols / 2;
    this.y = this.rows / 2;
    this.scale = 0;
    this.inset = {
      low: false,
      right: 0,
      bottom: 0,
      top: 44,
      left: 0,
      tabs: 0,
      size: 1,
    };
    this.towns = [];
    this.marches = [];
    this.deals = [];
    this.rich = [];
    this.dry = new Set();
    this.drying = new Set(); // where a drought was announced
    this.showers = new Showers(this.cols, this.rows, this.land);
    this.cleared = new Set();
    this.posts = [];
    // What hangs over the map: no name is written behind it.
    this.slips = () => [];
    this.veins = [];
    this.armies = [];
    this.rides = [];
    this.walkers = []; // who is on the move, and where they were drawn
    this.followed = null; // the one whose card is open
    this.camps = [];
    this.missions = [];
    this.troubles = [];
    this.sieges = new Map(); // towns with somebody camping around, or with nobody
    this.ring = null; // what would be seen or stopped from a place
    this.preview = null; // the way of whoever is about to be sent
    this.pointers = new Map();
    this.mist = new Mist(this.cols, this.rows);
    this.tint = document.createElement("canvas");
    this.tint.width = this.cols;
    this.tint.height = this.rows;
    this.groups = [];
    this.hamlets = new Map();
    this.ground = new Ground({
      cols: this.cols,
      rows: this.rows,
      kinds: this.kinds,
      refresh: () => this.redraw(),
    });
    this.ground.lay(roads);
    this.load();
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      this.moved = this.pointers.size > 1 ? 99 : 0;
    };
    canvas.onpointermove = (e) => this.move(e);
    canvas.onpointerup = canvas.onpointercancel = (e) => {
      if (!this.pointers.delete(e.pointerId) || e.type !== "pointerup") return;
      if (this.moved < 7 && e.button === 0) {
        if (this.enter(e.clientX, e.clientY)) return;
        const { cell, far } = this.near(e.clientX, e.clientY);
        const rider = closest(this.walkers, e.clientX, e.clientY, far);
        if (rider) this.meet(rider.key);
        else if (cell) this.pick(...cell);
      }
    };
    // The board opens under the finger, and the click that browsers send after a
    // touch would press whatever is there by then.
    canvas.ontouchend = (e) => e.cancelable && e.preventDefault();
    canvas.onwheel = (e) => {
      e.preventDefault();
      this.zoom(Math.exp(-e.deltaY * 0.0014), e.clientX, e.clientY);
    };
  }
  async load() {
    onWear(() => this.redraw());
    onColours(() => {
      this.stain();
      this.redraw();
      sheets.forEach((_, skin) => dye(skin).then(() => this.redraw()));
    });
    this.icons = await createImageBitmap(await picture(iconSrc));
    this.redraw();
  }
  move(e) {
    const from = this.pointers.get(e.pointerId);
    if (!from) return;
    const to = [e.clientX, e.clientY];
    const other = [...this.pointers].find(([id]) => id !== e.pointerId)?.[1];
    this.pointers.set(e.pointerId, to);
    this.moved += Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (other) {
      const far = (p) => Math.hypot(p[0] - other[0], p[1] - other[1]) || 1;
      this.zoom(
        far(to) / far(from),
        (to[0] + other[0]) / 2,
        (to[1] + other[1]) / 2,
      );
    } else if (this.moved >= 7) {
      this.x -= (to[0] - from[0]) / this.scale;
      this.y -= (to[1] - from[1]) / this.scale;
      this.redraw();
    }
  }
  /** The keys move it. Against the border there is nothing to draw again. */
  sail(way, dt) {
    if (!this.scale) return;
    const [x, y] = sail(this, way, dt);
    if (x === this.x && y === this.y) return;
    Object.assign(this, { x, y });
    this.redraw();
  }
  zoom(by, px, py) {
    const [x, y] = this.at(px, py);
    this.scale = clamp(this.scale * by, this.least, NEAREST);
    const [a, b] = this.at(px, py);
    this.x += x - a;
    this.y += y - b;
    this.redraw();
  }
  /** Free part of the screen, between the bars and the board. */
  get box() {
    // Asking the window for its size is slow, and a drawing asks a lot.
    if (this.held) return this.held;
    const { right, bottom, top } = this.inset;
    return [innerWidth - right, innerHeight - bottom - top, top];
  }
  /** Another free part, with everything on screen left where it is. */
  refit(inset) {
    const [w, h, top] = this.box;
    this.inset = inset;
    const [wide, high, above] = this.box;
    this.x += (wide - w) / 2 / this.scale;
    this.y += (above - top + (high - h) / 2) / this.scale;
    this.scale = Math.max(this.scale, this.least);
    this.redraw();
  }
  get least() {
    const [w, h] = this.box;
    return Math.min(w / this.cols, h / this.rows);
  }
  at(px, py) {
    const [w, h, top] = this.box;
    return [
      this.x + (px - w / 2) / this.scale,
      this.y + (py - top - h / 2) / this.scale,
    ];
  }
  screen(x, y) {
    const [w, h, top] = this.box;
    return [
      w / 2 + (x - this.x) * this.scale,
      top + h / 2 + (y - this.y) * this.scale,
    ];
  }
  go(x, y, scale) {
    this.x = x + 0.5;
    this.y = y + 0.5;
    if (scale)
      this.scale = clamp(Math.max(scale, this.scale), this.least, NEAREST);
    this.redraw();
  }
  /** Close enough to see the rich lands. */
  closer() {
    if (this.scale > RICH) return;
    this.scale = RICH + 3;
    this.redraw();
  }
  /** A crowd of towns opens when touched. */
  enter(px, py) {
    const [x, y] = this.at(px, py),
      reach = 20 / this.scale;
    const g = this.groups.find(
      (g) => Math.hypot(g.x + 0.5 - x, g.y + 0.5 - y) < reach,
    );
    if (!g) return false;
    this.go(g.x, g.y, 15.5);
    return true;
  }
  /** The place somebody meant: a landmark close to the finger, or the cell. And
   * how many pixels away the landmark is. */
  near(px, py) {
    const [x, y] = this.at(px, py);
    let best = [Math.floor(x), Math.floor(y)],
      far = Infinity,
      reach = Math.max(0.75, 19 / this.scale);
    const marks = [
      ...this.towns.map((t) => [t.x, t.y, t.city ? 0.7 : 0.85]),
      ...this.posts.map((p) => [p.x, p.y, 0.85]),
      ...(this.scale > FAR ? this.veins : []).map((v) => [v.x, v.y, 0.9]),
      ...this.deals.map((d) => [d.x, d.y, 0.8]),
      ...this.camps.map((p) => [p.x, p.y, 0.9]),
      ...this.missions.map((p) => [p.x, p.y, 0.9]),
      ...(this.scale > 9 ? this.bands : []).map(([a, b]) => [a, b, 1.3]),
      ...(this.scale > STAGES ? this.stops : []).map(([a, b]) => [a, b, 1.2]),
      ...(this.scale > RICH ? this.rich : []).map(([a, b]) => [a, b, 1.3]),
    ];
    for (const [a, b, weight] of marks) {
      const d = Math.hypot(a + 0.5 - x, b + 0.5 - y);
      if (d * weight < reach) {
        reach = d * weight;
        far = d * this.scale;
        best = [a, b];
      }
    }
    const inside =
      best[0] >= 0 &&
      best[1] >= 0 &&
      best[0] < this.cols &&
      best[1] < this.rows;
    return { cell: inside ? best : null, far };
  }
  update({
    towns,
    cleared,
    marches,
    me,
    province = 0,
    lands = [],
    deals = [],
    dry = [],
    drying = [],
    rain = [],
    posts = [],
    veins = [],
    armies = [],
    rides = [],
    camps = [],
    missions = [],
    ruins = [],
    troubles = [],
    sieges = [],
    sight = null,
    storm,
    isRevised = false,
  }) {
    this.bands = this.haunts.filter(([, , , stays]) => stays || !isRevised);
    const haunted = new Set(this.bands.map(([x, y]) => `${x},${y}`));
    this.stops = stops.filter(([x, y]) => !haunted.has(`${x},${y}`));
    this.deals = deals;
    this.dry = new Set(dry.map(([p]) => p));
    this.drying = new Set(drying.map(([p]) => p));
    this.storm = storm?.province;
    this.wetten(rain);
    this.towns = towns;
    this.marches = marches;
    Object.assign(this, {
      posts,
      ruins,
      veins,
      armies,
      rides,
      camps,
      missions,
      sight,
    });
    this.troubles = troubles;
    this.sieges = new Map(sieges.map((s) => [s.town, s]));
    if (sight) this.mist.lift(sight);
    this.me = me;
    this.province = province;
    this.cleared = new Set(cleared.map(([x, y]) => x + y * this.cols));
    // Each province wears the colour of the faction that rules its city.
    const rulers = [];
    for (const t of towns) if (t.city) rulers[t.city] = t.faction;
    // The ground keeps the colours: it only hears of them when they change.
    const news = [rulers, province, [...this.dry], [...this.drying]].join("/");
    if (news !== this.news) {
      this.rulers = rulers;
      this.stain();
    }
    this.news = news;
    this.fence(lands, province);
    this.redraw();
  }
  stain() {
    const { province, rulers } = this;
    if (!rulers) return;
    const c = this.tint.getContext("2d"),
      img = c.createImageData(this.cols, this.rows);
    this.land.forEach((p, i) => {
      const f = p && p < 27 ? (rulers[p] ?? -1) : -1;
      const chosen = province && p === province;
      // Dry land shows in stripes, over the colour of whoever rules it. They are
      // thin where it is about to be.
      const wide = this.dry.has(p) ? 3 : this.drying.has(p) ? 1 : 0;
      const stripe = ((i % this.cols) + Math.floor(i / this.cols)) % 6 < wide;
      if (f < 0 && !chosen && !stripe) return;
      const css = chosen ? "#ece4d2" : stripe ? "#e0a13c" : livery[f].css;
      for (let k = 0; k < 3; k++)
        img.data[i * 4 + k] = parseInt(css.slice(1 + k * 2, 3 + k * 2), 16);
      // For whoever does not tell the colours apart, also in its weave.
      const thread =
        isClear() &&
        f >= 0 &&
        woven(f, i % this.cols, Math.floor(i / this.cols));
      img.data[i * 4 + 3] = chosen ? 105 : stripe ? 150 : thread ? 190 : 92;
    });
    c.putImageData(img, 0, 0);
    this.ground.tint(this.tint);
  }
  /** While somebody chooses where to begin, the provinces where they cannot are
   * in the shade and the one they chose is lit. */
  fence(lands, province) {
    if (!lands.length) return void (this.shade = null);
    const key = `${lands}/${province}`;
    if (this.shade?.key === key) return;
    const canvas = document.createElement("canvas");
    canvas.width = this.cols;
    canvas.height = this.rows;
    const c = canvas.getContext("2d"),
      img = c.createImageData(this.cols, this.rows);
    this.land.forEach((p, i) => {
      if (!p || (lands.includes(p) && p !== province)) return;
      img.data.set(
        p === province ? [255, 240, 200, 110] : [20, 17, 15, 150],
        i * 4,
      );
    });
    c.putImageData(img, 0, 0);
    this.shade = { canvas, key };
  }
  /** Where it rains, as [province, how hard]. Says whether it changed. */
  wetten(rain) {
    const changed = this.showers.set(rain);
    if (changed) this.redraw();
    return changed;
  }
  select(cell) {
    this.chosen = cell;
    this.redraw();
  }
  redraw() {
    if (this.waiting) return;
    this.waiting = true;
    requestAnimationFrame(() => {
      this.waiting = false;
      if (this.canvas.hidden) return;
      const began = performance.now();
      this.draw();
      this.cost = performance.now() - began;
    });
  }
  sheet(skin) {
    if (sheets[skin]) return sheets[skin];
    dye(skin).then(() => this.redraw());
    return this.icons;
  }
  icon(name, skin, x, y, size) {
    const sheet = this.sheet(skin),
      [u, v] = spot(name),
      n = sheet.width / SHEET;
    this.c.drawImage(
      sheet,
      u * n,
      v * n,
      n,
      n,
      x - size / 2,
      y - size * 0.62,
      size,
      size,
    );
  }
  /** `of` is the faction it belongs to, told by a small shield too. */
  plate(text, x, y, { bar, bold, of = -1, alpha = 1 }) {
    const { c } = this,
      { ribbon, edge, ink } = inks();
    c.font = plateFont(bold);
    c.textAlign = "left";
    c.textBaseline = "middle";
    const room = shielded(of) ? ARMS : 0,
      w = c.measureText(text).width + SLACK + room,
      left = Math.round(x - w / 2),
      top = Math.round(y);
    c.globalAlpha = 0.95 * alpha;
    c.fillStyle = ribbon;
    c.strokeStyle = edge;
    c.lineWidth = 1;
    // A ribbon of paper, cut like a swallow's tail, or just a plate.
    const cut = isPlain() ? 0 : 3;
    c.beginPath();
    c.moveTo(left, top + 0.5);
    c.lineTo(left + w, top + 0.5);
    c.lineTo(left + w - cut, top + 9);
    c.lineTo(left + w, top + 17.5);
    c.lineTo(left, top + 17.5);
    c.lineTo(left + cut, top + 9);
    c.closePath();
    c.fill();
    c.stroke();
    c.globalAlpha = alpha;
    if (bar) {
      c.fillStyle = bar;
      c.fillRect(left, top + 16, w, 3);
    }
    c.fillStyle = ink;
    c.fillText(text, left + SLACK / 2 + room, top + 9);
    if (room) badge(c, of, left + SLACK / 2 - 1, top + 2.5);
    c.globalAlpha = 1;
  }
  draw() {
    const { c, canvas } = this;
    if (!this.icons) return;
    this.held = null;
    this.held = this.box;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const [W, H] = [innerWidth, innerHeight];
    if (canvas.width !== Math.round(W * ratio)) canvas.width = W * ratio;
    if (canvas.height !== Math.round(H * ratio)) canvas.height = H * ratio;
    this.scale ||= this.least;
    this.scale = Math.max(this.scale, this.least);
    this.x = clamp(this.x, 0, this.cols);
    this.y = clamp(this.y, 0, this.rows);
    const s = this.scale,
      [ox, oy] = this.screen(0, 0);
    // Out there the sea is under the same mist.
    this.ground.sea = this.sight ? "#2a3439" : "#263740";
    this.ground.draw(c, { ox, oy, s, width: W, height: H, ratio });
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    const size = [this.cols * s, this.rows * s];
    if (this.sight) {
      c.imageSmoothingQuality = "medium";
      c.drawImage(this.mist.canvas, ox, oy, ...size);
      c.imageSmoothingQuality = "high";
    }
    if (this.shade)
      c.drawImage(this.shade.canvas, ox, oy, this.cols * s, this.rows * s);
    this.showers.draw(c, { ox, oy, s, width: W, height: H });
    if (s > GRID) this.grid(s);
    // The painting melts into the sea around it.
    const fade = Math.min(60, 7 * s);
    for (const [x, y, w, h, dx, dy] of [
      [ox - 1, oy, fade, size[1], 1, 0],
      [ox + size[0] + 1, oy, -fade, size[1], -1, 0],
      [ox, oy - 1, size[0], fade, 0, 1],
      [ox, oy + size[1] + 1, size[0], -fade, 0, -1],
    ]) {
      const g = c.createLinearGradient(x, y, x + dx * fade, y + dy * fade);
      g.addColorStop(0, this.ground.sea);
      g.addColorStop(1, `${this.ground.sea}00`);
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
    }
    geography(c, s, (x, y) => this.screen(x, y), [W, H]);
    this.names(s);
    this.notes = [];
    if (s > STAGES) this.stages(s);
    if (s > RICH) this.wealth(s);
    if (s > 9) this.outlaws(s);
    if (s > 9 && this.ruins?.length) this.rubble(s);
    if (this.chosen) {
      const [x, y] = this.screen(...this.chosen);
      c.strokeStyle = "#ece4d2";
      c.lineWidth = 2;
      c.strokeRect(x + 1, y + 1, s - 2, s - 2);
    }
    if (this.ring) {
      const { x, y, far, square } = this.ring,
        [a, b] = this.screen(x + 0.5, y + 0.5);
      c.beginPath();
      if (square)
        c.rect(
          a - (far + 0.5) * s,
          b - (far + 0.5) * s,
          (far * 2 + 1) * s,
          (far * 2 + 1) * s,
        );
      else c.arc(a, b, (far + 0.5) * s, 0, 7);
      c.fillStyle = "#f3d68c1c";
      c.fill();
      c.strokeStyle = "#f3d68c";
      c.lineWidth = 1.5;
      c.setLineDash([5, 5]);
      c.stroke();
      c.setLineDash([]);
    }
    for (const d of this.deals) {
      const [x, y] = this.screen(d.x + 0.5, d.y + 0.5);
      this.icon("carreta", NOBODY, x, y, clamp(s * 2, 24, upTo(46, s)));
      if (s > 9)
        this.plate("Contrabandistas", x, y + clamp(s, 12, upTo(22, s)), {});
    }
    this.labels = [];
    nations(this, s);
    shrines(this, s);
    if (this.preview) this.way(this.preview, s);
    this.columns(s);
    for (const p of [
      ...this.dry,
      ...this.drying,
      ...(this.storm ? [this.storm] : []),
    ]) {
      const wet = p === this.storm,
        [x, y] = this.screen(...this.centres[p]);
      this.labels.push({
        text: wet ? "Temporal" : this.dry.has(p) ? "Sequía" : "Se viene sequía",
        x,
        below: y + s * 2.4,
        above: y - s * 2.4 - 18,
        rank: 50,
        look: { bar: wet ? "#7d97ab" : "#e0a13c" },
      });
    }
    this.solid = [];
    const { alone, groups } = gather(this.towns, s);
    this.groups = groups;
    this.solid.push({ box: this.ruler(s) }, ...this.slips());
    groups.forEach((g, n) => this.crowd(g, "group" + n));
    if (s > FAR) for (const v of this.veins) this.lode(v, s);
    for (const p of this.posts) this.lookout(p, s);
    for (const t of [...alone].sort((a, b) => a.y - b.y || a.city - b.city))
      this.settlement(t, s);
    turmoil(this, s);
    this.plates();
    this.edges(s);
    this.measure(s);
    this.held = null;
  }
  /** The name of a stage, where nothing else is written. */
  note([name, x, y], written) {
    const { c } = this;
    c.font = "italic 500 12px Unna, serif";
    const half = c.measureText(name).width / 2 + 3;
    if (
      written.some(
        ([left, top, right, bottom]) =>
          x + half > left && x - half < right && y + 13 > top && y < bottom,
      )
    )
      return;
    c.textAlign = "center";
    c.textBaseline = "top";
    c.lineJoin = "round";
    c.lineWidth = 3;
    c.strokeStyle = "#d8c49ecc";
    c.strokeText(name, x, y);
    c.fillStyle = "#1b1712";
    c.fillText(name, x, y);
  }
  /** Names give way to more important ones instead of piling up. */
  plates() {
    const { c } = this;
    const labels = this.labels.map((l) => {
      c.font = plateFont(l.look.bold);
      const room = shielded(l.look.of) ? ARMS : 0;
      return { ...l, w: c.measureText(l.text).width + SLACK + room };
    });
    const placed = arrange(labels, this.solid);
    const written = [
      ...this.solid.map(({ box }) => box),
      ...placed.map(({ x, w, top }) => [x - w / 2, top, x + w / 2, top + 18]),
    ];
    for (const n of this.notes) this.note(n, written);
    for (const { text, x, top, look } of placed) this.plate(text, x, top, look);
  }
  /** Several towns, seen from far away: how many and whose, mostly. */
  crowd({ x, y, count, faction }, of) {
    const [a, b] = this.screen(x + 0.5, y + 0.5);
    if (a < -40 || b < -40 || a > innerWidth + 40 || b > innerHeight + 40)
      return;
    const size = 21 + Math.min(9, Math.sqrt(count) * 2),
      half = size / 2;
    this.hamlet(count > 5 ? 2 : 1, faction >= 0 ? faction : NOBODY, a, b, size);
    this.solid.push({
      of,
      soft: true,
      box: [a - half, b - half, a + half, b + half * 0.8],
    });
    this.labels.push({
      text: String(count),
      x: a,
      below: b + half * 0.7,
      above: b - half - 17,
      middle: b - 9,
      aside: half * 0.9,
      of,
      rank: 30 + Math.min(9, count / 5),
      look: arms(faction),
    });
  }
  /** Houses that stand together, more of them the bigger the place. */
  hamlet(look, skin, x, y, size) {
    const key = look + "," + skin,
      sheet = this.sheet(skin);
    let made = this.hamlets.get(key);
    if (made?.sheet !== sheet) {
      const N = 224,
        n = sheet.width / SHEET;
      const canvas = made?.canvas ?? document.createElement("canvas");
      canvas.width = canvas.height = N;
      const c = canvas.getContext("2d");
      c.imageSmoothingQuality = "high";
      for (const [name, dx, dy, part] of HAMLETS[look]) {
        const [u, v] = spot(name),
          m = N * part * 0.86;
        c.drawImage(
          sheet,
          u * n,
          v * n,
          n,
          n,
          N * (0.5 + dx * 0.86) - m / 2,
          N * (0.52 + dy * 0.86) - m / 2,
          m,
          m,
        );
      }
      this.hamlets.set(key, (made = { sheet, canvas }));
    }
    this.c.drawImage(
      made.canvas,
      x - size * 0.58,
      y - size * 0.66,
      size * 1.16,
      size * 1.16,
    );
  }
  /** Where the scale goes: the corner by the board, or below the date, the score
   * and the sources when the board comes from below. */
  ruler(s) {
    const { low, top, left, tabs, size } = this.inset,
      wide = rule(s).wide + 16,
      // Next to a column it goes over the tabs: the other corner is for notices.
      x = low ? Math.round(innerWidth - 8 - wide) : 8 + left,
      y = low ? top + 144 * size : Math.round(innerHeight - tabs - 8);
    return [x, y - 30, x + wide, y];
  }
  /** How far a finger goes, in leagues. */
  measure(s) {
    const { leagues, wide } = rule(s),
      { c } = this,
      [left, top, right, bottom] = this.ruler(s),
      [x, y] = [left + 8, bottom - 8];
    c.fillStyle = inks().strap + "e0";
    c.fillRect(left, top, right - left, bottom - top);
    c.strokeStyle = "#ece4d2";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x, y - 5);
    c.lineTo(x, y);
    c.lineTo(x + wide, y);
    c.lineTo(x + wide, y - 5);
    c.moveTo(x + wide / 2, y - 3);
    c.lineTo(x + wide / 2, y);
    c.stroke();
    c.font = `500 11px ${LETTER}`;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillStyle = "#ece4d2";
    c.fillText(
      leagues === 1 ? "1 legua" : `${leagues} leguas`,
      x + wide / 2,
      y - 8,
    );
  }
  /** The numbers of the columns, X, and of the rows, Y, along two borders. The
   * chosen cell always has its own. */
  edges(s) {
    const { c } = this,
      [, , top] = this.box,
      // The numbers of the rows start where the notch ends.
      { left } = this.inset,
      tall = EDGE[0],
      wide = EDGE[1] + left,
      { strap, number } = inks(),
      [W, H] = [innerWidth, innerHeight];
    c.fillStyle = strap + "e6";
    c.fillRect(0, top, W, tall);
    c.fillRect(0, top + tall, wide, H);
    c.font = `500 11px ${LETTER}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const [x0, y0] = this.at(wide, top + tall).map(Math.floor),
      [x1, y1] = this.at(W, H).map(Math.ceil);
    const row = (from, to, count, step, chosen, write) => {
      const first = Math.ceil(Math.max(0, from) / step) * step;
      c.fillStyle = number;
      for (let n = first; n < Math.min(count, to); n += step)
        // Its neighbours leave room for the chosen one.
        if (chosen === undefined || Math.abs(n - chosen) >= step) write(n);
      if (chosen === undefined) return;
      c.fillStyle = "#ffd98a";
      write(chosen);
    };
    row(x0, x1, this.cols, every(s, 34), this.chosen?.[0], (n) => {
      const [a] = this.screen(n + 0.5, 0);
      if (a > wide + 12) c.fillText(String(n), a, top + tall / 2 + 1);
    });
    row(y0, y1, this.rows, every(s, 24), this.chosen?.[1], (n) => {
      const [, b] = this.screen(0, n + 0.5);
      if (b > top + tall + 8) c.fillText(String(n), (left + wide) / 2, b + 1);
    });
  }
  names(s) {
    const { c } = this;
    c.textAlign = "center";
    c.textBaseline = "middle";
    // Where each one is written, for the nations to step aside.
    this.signed = [];
    if (s < 5.5) return;
    const size = clamp(s * 2.1, 12, 40);
    c.save();
    c.font = `700 ${size}px Unna, serif`;
    c.letterSpacing = `${size * 0.16}px`;
    c.lineJoin = "round";
    c.lineWidth = size * 0.16;
    // Close by, they would only be a stain under the towns.
    c.globalAlpha = clamp((30 - s) / 14, 0.3, 1);
    this.centres.forEach(([x, y], p) => {
      // Beyond the provinces the nations sign with their own name.
      if (!provinces[p] || p >= 30) return;
      const at = this.screen(x, y);
      if (at[0] < -300 || at[0] > innerWidth + 300) return;
      const lines =
        provinces[p].length > 13
          ? provinces[p].split(/ (?=\S+$)/)
          : [provinces[p]];
      lines.forEach((text, n) => {
        const top = at[1] + (n - (lines.length - 1) / 2) * size * 1.02;
        c.strokeStyle = "#d9c79a59";
        c.strokeText(text.toUpperCase(), at[0], top);
        c.fillStyle = "#2a1a0ea6";
        c.fillText(text.toUpperCase(), at[0], top);
        const half = c.measureText(text.toUpperCase()).width / 2;
        this.signed.push([at[0] - half, top, at[0] + half, size]);
      });
    });
    c.restore();
  }
  /** Free lands that give almost only one thing, with a token of what it is. */
  wealth(s) {
    const { c } = this,
      { innerWidth, innerHeight } = window,
      size = clamp(s * 1.25, 17, upTo(32, s));
    for (const [x, y, kind] of this.rich) {
      const [a, b] = this.screen(x + 0.5, y + 0.5);
      if (a < -20 || b < -20 || a > innerWidth + 20 || b > innerHeight + 20)
        continue;
      c.beginPath();
      c.arc(a, b, size / 2, 0, 7);
      c.fillStyle = "#171411d8";
      c.fill();
      c.strokeStyle = "#e8b45c";
      c.lineWidth = 1.5;
      c.stroke();
      this.icon(GOODS[kind], this.me, a, b + size * 0.1, size * 0.84);
    }
  }
  outlaws(s) {
    const { c } = this,
      size = clamp(s * 1.6, 20, upTo(42, s));
    for (const [x, y, level] of this.bands) {
      if (this.cleared.has(x + y * this.cols)) continue;
      const [a, b] = this.screen(x + 0.5, y + 0.5);
      if (a < -20 || b < -20 || a > innerWidth + 20 || b > innerHeight + 20)
        continue;
      if (s < 20) {
        c.fillStyle = "#3a1c15b0";
        c.beginPath();
        c.arc(a, b, 1.6 + level * 0.55, 0, 7);
        c.fill();
        continue;
      }
      const empire = this.land[x + y * this.cols] >= 24;
      this.icon(
        level > 3 ? "jinete" : "lancero",
        empire ? EMPIRE : NOBODY,
        a,
        b,
        size,
      );
      if (s > 23)
        this.plate(String(level), a + size * 0.34, b + size * 0.1, {});
    }
  }
  /** Walls that are left of a town where nobody lives. */
  rubble(s) {
    const { c } = this,
      size = clamp(s * 0.9, 9, upTo(26, s));
    for (const [x, y, name] of this.ruins) {
      const [a, b] = this.screen(x + 0.5, y + 0.5);
      if (a < -20 || b < -20 || a > innerWidth + 20 || b > innerHeight + 20)
        continue;
      c.beginPath();
      // Two broken corners and what fell between them.
      for (const [n, [px, py]] of RUBBLE.entries())
        c[n ? "lineTo" : "moveTo"](a + px * size, b + py * size);
      c.closePath();
      c.fillStyle = "#8c7f6a";
      c.fill();
      c.strokeStyle = "#2a231b";
      c.lineWidth = 1.2;
      c.stroke();
      if (s > 23) this.plate(`Ruinas de ${name}`, a, b + size * 0.5, {});
    }
  }
  /** The cells, that show up as one gets near. */
  grid(s) {
    const { c } = this,
      [x0, y0] = this.at(0, 0).map(Math.floor),
      [x1, y1] = this.at(innerWidth, innerHeight).map(Math.ceil);
    c.beginPath();
    for (let x = Math.max(0, x0); x <= Math.min(this.cols, x1); x++) {
      const [a] = this.screen(x, 0);
      c.moveTo(Math.round(a) + 0.5, 0);
      c.lineTo(Math.round(a) + 0.5, innerHeight);
    }
    for (let y = Math.max(0, y0); y <= Math.min(this.rows, y1); y++) {
      const [, b] = this.screen(0, y);
      c.moveTo(0, Math.round(b) + 0.5);
      c.lineTo(innerWidth, Math.round(b) + 0.5);
    }
    c.strokeStyle = "#1b1712";
    c.globalAlpha = clamp((s - GRID) / 12, 0, 1) * 0.2;
    c.lineWidth = 1;
    c.stroke();
    c.globalAlpha = 1;
  }
  /** Postas, fords and passes along the roads. */
  stages(s) {
    const { c } = this,
      { innerWidth, innerHeight } = window,
      r = clamp(s * 0.67, 6, upTo(14, s));
    for (const [x, y, kind, name] of this.stops) {
      const [a, b] = this.screen(x + 0.5, y + 0.5);
      if (a < -60 || b < -20 || a > innerWidth + 60 || b > innerHeight + 20)
        continue;
      mark(c, kind, a, b, r * 2);
      if (s > 19) this.notes.push([name, a, b + r + 3]);
    }
  }
  /** Turns of a route, from one of them on, as a line on the screen. */
  line(points) {
    const { c } = this;
    c.beginPath();
    points.forEach(([x, y], n) => {
      const at = this.screen(x + 0.5, y + 0.5);
      if (!n) c.moveTo(...at);
      else if (n < points.length - 1) {
        const [a, b] = this.screen(
          (x + points[n + 1][0]) / 2 + 0.5,
          (y + points[n + 1][1]) / 2 + 0.5,
        );
        c.quadraticCurveTo(...at, a, b);
      } else c.lineTo(...at);
    });
  }
  dashes(points, css, alpha = 1, how = DOTS) {
    const { c } = this;
    c.lineCap = c.lineJoin = "round";
    c.globalAlpha = alpha;
    this.line(points);
    for (const [color, width] of [
      ["#140f0daa", 5],
      [css, 2.2],
    ]) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.setLineDash(how);
      c.stroke();
    }
    c.setLineDash([]);
    c.globalAlpha = 1;
  }
  /** The way somebody would take, before sending them. */
  way({ route, note, hostile }, s) {
    const points = turns(route);
    if (points.length < 2) return;
    this.line(points);
    const { c } = this;
    c.lineCap = c.lineJoin = "round";
    c.strokeStyle = "#140f0d99";
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = hostile ? "#ff8a6b" : "#f3d68c";
    c.lineWidth = 2.6;
    if (hostile) c.setLineDash(DASHES);
    c.stroke();
    c.setLineDash([]);
    if (!note) return;
    const [x, y] = points[Math.floor(points.length / 2)],
      [a, b] = this.screen(x + 0.5, y + 0.5);
    this.labels.push({
      text: note,
      x: a,
      below: b + s * 0.3 + 6,
      above: b - s * 0.3 - 24,
      rank: 98,
      look: { bar: "#f3d68c", bold: true },
    });
  }
  /** Everybody on the move: mine by their route, the rest where they are. */
  columns(s) {
    const now = this.clock(),
      size = clamp(s * 2.2, 26, upTo(48, s));
    this.walkers = [];
    for (const r of this.rides) {
      const { x, y, passed } = whereabouts(r, now);
      this.dashes(
        [[x, y], ...turns(r.route).slice(passed / 3)],
        "#d8e0b8",
        0.7,
      );
      this.rider(rideKey(r), x, y, this.me, size * 0.8, "chasqui");
    }
    for (const m of this.marches) {
      // Whoever comes from an unknown place is not on the map until seen.
      if (m.unseen || m.depart > now) continue;
      const { x, y, passed } = whereabouts(m, now);
      const ahead = turns(routeOf(m)).slice(passed / 3);
      const chasqui = m.kind === "chasqui";
      this.dashes(
        [[x, y], ...ahead],
        m.hostile ? "#e0432c" : chasqui ? "#d8e0b8" : "#fff3d6",
        chasqui ? 0.75 : 1,
        m.hostile ? DASHES : DOTS,
      );
      this.rider(
        String(m.id),
        x,
        y,
        m.hostile ? 2 : this.me,
        chasqui ? size * 0.8 : size,
        chasqui
          ? "chasqui"
          : CARTS.has(m.kind)
            ? "carreta"
            : isRaid(m.user)
              ? "lanza"
              : "jinete",
      );
    }
    for (const a of this.armies) {
      const [x, y] = drift(a, now);
      this.rider(
        String(a.id),
        x,
        y,
        a.faction >= 0 ? a.faction : NOBODY,
        size,
        a.cart ? "carreta" : "jinete",
      );
      if (s < 9) continue;
      const [px, py] = this.screen(x + 0.5, y + 0.5);
      this.labels.push({
        text: a.size === null ? a.user : `${a.user}: ${a.size}`,
        x: px,
        below: py + size * 0.36,
        above: py - size * 0.6 - 18,
        rank: 60,
        look: arms(a.faction),
      });
    }
  }
  rider(key, x, y, skin, size, icon = "jinete") {
    const [px, py] = this.screen(x + 0.5, y + 0.5),
      middle = py - size * 0.12;
    this.walkers.push({ key, x, y, px, py: middle });
    if (key === this.followed) {
      const { c } = this;
      c.beginPath();
      c.arc(px, middle, size * 0.62, 0, 7);
      for (const [css, width] of [
        ["#140f0d", 5],
        ["#ece4d2", 2.5],
      ]) {
        c.strokeStyle = css;
        c.lineWidth = width;
        c.stroke();
      }
    }
    this.icon(icon, skin, px, py, size);
  }
  /** A rich place: a coin of parchment with what there is, larger the more it
   * has. Around it goes what is left, and the colour of whoever works it. */
  lode(v, s) {
    const [x, y] = this.screen(v.x + 0.5, v.y + 0.5);
    if (x < -80 || y < -80 || x > innerWidth + 80 || y > innerHeight + 80)
      return;
    const { c } = this,
      skin = v.by?.faction,
      size = clamp(s * (1.5 + v.size * 0.3), 19 + v.size * 4, 38 + v.size * 7),
      full = v.left < 0 ? 1 : v.left / 100;
    c.globalAlpha = v.by?.at ? 0.65 : 1;
    c.beginPath();
    c.arc(x, y, size / 2, 0, 7);
    c.fillStyle = "#e9dcbbf2";
    c.fill();
    c.strokeStyle = "#2a2018";
    c.lineWidth = 4;
    c.stroke();
    if (full > 0) {
      c.beginPath();
      c.arc(x, y, size / 2, -Math.PI / 2, (full * 2 - 0.5) * Math.PI);
      c.strokeStyle = skin >= 0 ? livery[skin].css : FREE;
      c.lineWidth = 2.5;
      c.stroke();
    }
    this.icon(
      v.face,
      skin >= 0 ? skin : this.me,
      x,
      y + size * 0.1,
      size * 0.9,
    );
    this.arms(skin, x + size * 0.32, y - size * 0.55, size * 0.34);
    c.globalAlpha = 1;
    const of = `vein${v.x},${v.y}`;
    this.solid.push({
      of,
      box: [x - size * 0.5, y - size * 0.5, x + size * 0.5, y + size * 0.5],
    });
    if (!(s > 13 || v.by?.mine)) return;
    this.labels.push({
      of,
      text: v.note ? `${v.name}, ${v.note}` : v.name,
      x,
      below: y + size * 0.55,
      above: y - size * 0.6 - 14,
      rank: v.by?.mine ? 90 : 35,
      look: arms(skin),
    });
  }
  /** A mangrullo, an outpost or the guard of a pass. A closed one says by whom,
   * also from farther away. */
  lookout(p, s) {
    const [x, y] = this.screen(p.x + 0.5, p.y + 0.5);
    if (x < -80 || y < -80 || x > innerWidth + 80 || y > innerHeight + 80)
      return;
    const size = clamp(s * 2, 18, upTo(50, s));
    this.c.globalAlpha = p.at || p.empty ? 0.6 : 1;
    this.icon(
      { 2: "puesto", 4: "lancero" }[p.kind] ?? "atalaya",
      p.faction >= 0 ? p.faction : NOBODY,
      x,
      y,
      size,
    );
    if (p.shut) this.barred(x + size * 0.34, y - size * 0.34, size * 0.2);
    this.c.globalAlpha = 1;
    const of = "post" + p.id;
    this.solid.push({
      of,
      box: [x - size * 0.4, y - size * 0.4, x + size * 0.4, y + size * 0.3],
    });
    if (!(s > 15 || ((p.mine || p.shut) && s > 8))) return;
    const name = p.shut
      ? p.mine
        ? `${p.name}, cerrado`
        : `Cerrado por ${p.user}`
      : p.name;
    this.labels.push({
      of,
      text: p.at ? `${name}, ${ago(this.clock() - p.at)}` : name,
      x,
      below: y + size * 0.33,
      above: y - size * 0.6 - 14,
      rank: p.mine ? 90 : p.shut ? 60 : 30,
      look: {
        ...arms(p.faction),
        alpha: p.at ? 0.75 : 1,
      },
    });
  }
  /** Nobody goes through: the same sign for everybody, whatever its colour. */
  barred(x, y, r) {
    const { c } = this;
    c.beginPath();
    c.arc(x, y, Math.max(4, r), 0, 7);
    c.fillStyle = "#9c2a1e";
    c.fill();
    c.strokeStyle = "#fff3d6";
    c.lineWidth = Math.max(1.2, r * 0.3);
    c.stroke();
    c.beginPath();
    c.moveTo(x - r * 0.5, y);
    c.lineTo(x + r * 0.5, y);
    c.stroke();
  }
  /** The small shield of a faction, by what it holds. */
  arms(faction, x, y, size) {
    if (shielded(faction)) badge(this.c, faction, x, y, clamp(size, 8, 12));
  }
  /** Mine stand on a ring of their colour. */
  halo(x, y, size, skin) {
    const { c } = this;
    c.beginPath();
    c.ellipse(x, y + size * 0.06, size * 0.56, size * 0.38, 0, 0, 7);
    c.fillStyle = "#fff3d63d";
    c.fill();
    c.strokeStyle = "#140f0d99";
    c.lineWidth = 4;
    c.stroke();
    c.strokeStyle = livery[skin].css;
    c.lineWidth = 2;
    c.stroke();
  }
  /** Two rings, one through the other, over the towns of whoever has a pact with
   * this caudillo. Nobody else sees them. */
  bond(x, y, r) {
    const { c } = this;
    for (const [width, colour] of [
      [r * 0.95, "#1b1712"],
      [r * 0.45, "#ffd257"],
    ]) {
      c.lineWidth = width;
      c.strokeStyle = colour;
      for (const side of [-0.62, 0.62]) {
        c.beginPath();
        c.arc(x + side * r, y, r, 0, Math.PI * 2);
        c.stroke();
      }
    }
  }
  /** Tents around a town that somebody besieges: the circle is whole once nobody
   * gets through. */
  besieged(x, y, r, closed) {
    const { c } = this;
    c.save();
    for (const [width, colour] of [
      [clamp(r * 0.2, 4, 7), "#1b1712"],
      [clamp(r * 0.1, 2, 3.5), "#ff8a5c"],
    ]) {
      c.setLineDash(closed ? [] : [r * 0.42, r * 0.36]);
      c.lineWidth = width;
      c.strokeStyle = colour;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.setLineDash([]);
    const tent = clamp(r * 0.3, 4, 9);
    c.lineWidth = 1.5;
    c.strokeStyle = "#1b1712";
    c.fillStyle = "#f3ead6";
    for (const turn of [0.15, 0.85, 1.5]) {
      const a = turn * Math.PI,
        [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r];
      c.beginPath();
      c.moveTo(px, py - tent);
      c.lineTo(px + tent, py + tent * 0.6);
      c.lineTo(px - tent, py + tent * 0.6);
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.restore();
  }
  settlement(t, s) {
    const [x, y] = this.screen(t.x + 0.5, t.y + 0.5);
    if (x < -80 || y < -80 || x > innerWidth + 80 || y > innerHeight + 80)
      return;
    const weight = t.city ? this.rule(28, t.city) : 0;
    const empire = this.land[t.x + t.y * this.cols] >= 24;
    const skin = t.faction >= 0 ? t.faction : empire ? EMPIRE : NOBODY;
    const look = looks(t.size);
    const size = t.city
      ? clamp(s * (2 + weight * 0.35), 16 + weight * 2.4, upTo(74, s))
      : clamp(s * (1.75 + look * 0.22), 13 + look * 2, upTo(46 + look * 7, s));
    const siege = this.sieges.get(t.id),
      lonely = siege?.etapa === "libre";
    if (t.mine) this.halo(x, y, size, skin);
    // Places out of sight are drawn as they were, and paler.
    const { c } = this;
    c.globalAlpha = t.at > 0 ? 0.62 : t.at < 0 ? 0.8 : 1;
    if (t.city) this.icon("comandancia", skin, x, y, size);
    else this.hamlet(look, skin, x, y, size);
    c.globalAlpha = 1;
    if (siege && !lonely)
      this.besieged(x, y, clamp(size * 0.62, 11, 52), siege.cerrado);
    if (t.friend)
      this.bond(x - size * 0.34, y - size * 0.34, clamp(size * 0.13, 3.5, 7));
    this.solid.push({
      of: t.id,
      box: [x - size * 0.4, y - size * 0.4, x + size * 0.4, y + size * 0.3],
    });
    const label =
      siege && s > 6
        ? true
        : t.city
          ? s > 6 || (s > 4 && weight > 1) || weight > 3
          : t.mine || s > 15 - look;
    // Without its name, the shield says whose it is.
    if (!label && (t.city || (isClear() && s > 5)))
      this.arms(skin, x + size * 0.3, y - size * 0.5, size * 0.3);
    if (label)
      this.labels.push({
        text:
          t.at > 0 && s > 15
            ? `${t.name}, ${ago(this.clock() - t.at)}`
            : siege
              ? `${t.name}, ${lonely ? "sin dueño" : siege.etapa === "alzado" ? "sublevado" : "sitiado"}`
              : t.name,
        x,
        below: y + size * 0.33,
        above: y - size * 0.55 - 14,
        middle: y - 9,
        aside: size * 0.5,
        of: t.id,
        must: t.mine,
        rank: t.mine ? 99 : t.city ? 40 + weight : 10 + look,
        look: {
          ...arms(t.faction),
          bold: t.mine,
          alpha: t.at > 0 ? 0.72 : t.city || t.mine ? 1 : 0.85,
        },
      });
  }
}
