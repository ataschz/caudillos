// The command of a battle for a phone: a big button for each kind of troops and
// three orders, all under the thumbs. Over the field, a banner for each group
// says how many are left, and touching one of the others sends people at it.
import { heart } from "./teclas.js";

/** Where it is worth it: a finger, or a window as small as a phone. */
const SMALL = "(max-width: 860px), (max-height: 480px)";
export const small = () => matchMedia(SMALL).matches;

/** How far a retreat goes at once. */
export const BACK = 15;
/** Where a group falls back to: away from who presses it and towards its own
 * side. `free` says whether somebody can stand at a place. */
export function refuge(men, foes, home, free) {
  const mean = (list, n) => list.reduce((s, p) => s + p[n], 0) / list.length,
    at = [mean(men, 0), mean(men, 1)],
    unit = ([x, z]) => {
      const d = Math.hypot(x, z);
      return d > 0.01 ? [x / d, z / d] : [0, 0];
    };
  const near = foes.filter((f) => Math.hypot(f[0] - at[0], f[1] - at[1]) < 22),
    away = near.length
      ? unit([at[0] - mean(near, 0), at[1] - mean(near, 1)])
      : [0, 0],
    back = unit([home[0] - at[0], home[1] - at[1]]);
  let [x, z] = unit([away[0] + back[0] * 0.6, away[1] + back[1] * 0.6]);
  if (!x && !z) [x, z] = back;
  // With water or a hill behind, to one side or the other.
  for (const reach of [BACK, BACK * 0.6, BACK * 0.3])
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const c = Math.cos(turn),
        s = Math.sin(turn),
        to = [at[0] + (x * c - z * s) * reach, at[1] + (x * s + z * c) * reach];
      if (Math.abs(to[0]) < 37 && Math.abs(to[1]) < 29 && free(...to))
        return to;
    }
  return null;
}
/** What most of a group is doing, in a word. */
export function doing(w, ids, fleeing) {
  const count = (is) => ids.filter(is).length * 2 >= ids.length;
  if (fleeing && count((i) => w[i + 18] === 1)) return "Se retiran";
  if (ids.filter((i) => w[i + 7] && w[i + 18] !== 1).length * 3 >= ids.length)
    return "Pelean";
  if (count((i) => w[i + 18] === 1)) return "Marchan";
  if (count((i) => w[i + 12] >= 2)) return "Aguantan";
  return "Esperan";
}

export class Thumb {
  /** `orders` are { attack, hold, retreat }; `pick` hears a kind, or 0 for all,
   * and `strike` the enemies of a banner. */
  constructor({ kinds, orders, tile, pick, strike, icons }) {
    Object.assign(this, { kinds, tile, pick, strike });
    this.bar = document.createElement("section");
    this.bar.id = "mando";
    this.bar.innerHTML = `<div class="tropas" role="group" aria-label="Tropas"></div>
      <div class="ordenes" role="group" aria-label="Órdenes">${[
        ["attack", "Atacar"],
        ["hold", "Aguantar"],
        ["retreat", "Retirarse"],
      ]
        .map(
          ([id, name]) =>
            `<button data-order="${id}">${icons[id]}<em>${name}</em></button>`,
        )
        .join(
          "",
        )}<button data-more aria-expanded="false" aria-label="Posturas y formaciones">${icons.more}</button></div>`;
    document.querySelector("#interface").append(this.bar);
    this.flags = document.createElement("div");
    this.flags.id = "banderines";
    document.querySelector("#interface").before(this.flags);
    this.troops = this.bar.querySelector(".tropas");
    this.troops.onclick = (e) => {
      const b = e.target.closest("button");
      if (b) this.pick(Number(b.dataset.kind));
    };
    for (const b of this.bar.querySelectorAll("[data-order]"))
      b.onclick = () => orders[b.dataset.order]();
    const more = this.bar.querySelector("[data-more]");
    more.onclick = () => {
      const open = document.body.classList.toggle("mando-largo");
      more.setAttribute("aria-expanded", open);
    };
    this.flags.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.side === "0") this.pick(Number(b.dataset.kind));
      else this.strike(Number(b.dataset.kind));
    };
    this.chips = new Map();
    this.on = false;
  }
  show(on) {
    if (this.on === on) return;
    this.on = on;
    document.body.classList.toggle("pulgar", on);
    if (!on) {
      document.body.classList.remove("mando-largo");
      this.bar
        .querySelector("[data-more]")
        .setAttribute("aria-expanded", "false");
    }
  }
  begin() {
    this.first = new Map(); // the most life each kind has had
    this.fleeing = new Set();
    this.html = "";
    this.flags.replaceChildren();
    this.chips.clear();
  }
  /** The buttons. `groups` are the ids of each kind, and `selected` who has the
   * orders now. */
  draw(w, groups, selected, skin) {
    const chosen = new Set(selected),
      life = (ids) => ids.reduce((s, i) => s + Math.max(0, w[i + 4]), 0),
      all = groups.flatMap(([, ids]) => ids);
    const rows = [[0, all], ...groups].map(([kind, ids]) => {
      const now = life(ids),
        most = Math.max(this.first.get(kind) ?? 0, now),
        n = ids.filter((i) => chosen.has(i)).length;
      this.first.set(kind, most);
      return {
        kind,
        count: ids.length,
        part: most ? now / most : 0,
        on: n > 0 && n === ids.length && (kind ? true : n === chosen.size),
        whole: n === all.length && n > 0,
        what: ids.length ? doing(w, ids, this.fleeing.has(kind)) : "Cayeron",
      };
    });
    // With everybody chosen, only the button of all is lit.
    const everybody = rows[0].on;
    // A kind that fell keeps its place, or the others would move under a thumb.
    const html = rows
      .filter((r) => this.first.get(r.kind))
      .map(
        ({ kind, count, part, on, what }) =>
          `<button data-kind="${kind}" aria-pressed="${kind ? on && !everybody : on}" ${count ? "" : "disabled"}><span class="cara">${kind ? this.tile(kind, skin) : this.kinds.all}<b>${count}</b></span><em>${kind ? this.kinds[kind] : "Todos"}</em><small>${kind ? what : "&nbsp;"}</small><i style="--vida:${part.toFixed(2)}"></i></button>`,
      )
      .join("");
    if (html === this.html) return;
    this.html = html;
    this.patch(html);
  }
  /** Changes only what is different: a finger may be on a button. */
  patch(html) {
    const next = document.createElement("div");
    next.innerHTML = html;
    if (next.children.length !== this.troops.children.length)
      return this.troops.replaceChildren(...next.children);
    [...next.children].forEach((b, n) => {
      const old = this.troops.children[n];
      if (old.dataset.kind !== b.dataset.kind) return old.replaceWith(b);
      if (old.innerHTML !== b.innerHTML) old.innerHTML = b.innerHTML;
      old.disabled = b.disabled;
      old.setAttribute("aria-pressed", b.getAttribute("aria-pressed"));
    });
  }
  /** The banners over the field. `sides` are [[kind, places]] of each side, and
   * `skins` their colours. */
  wave(sides, skins, screen, chosen) {
    const now = new Set(),
      put = [];
    sides.forEach((groups, side) => {
      for (const [kind, places] of groups) {
        if (!places.length) continue;
        const key = side + ":" + kind,
          [x, z] = heart(places),
          at = screen(x, z);
        if (
          at[0] < 0 ||
          at[0] > innerWidth ||
          at[1] < 60 ||
          at[1] > innerHeight
        )
          continue;
        now.add(key);
        let el = this.chips.get(key);
        if (!el) {
          el = document.createElement("button");
          el.dataset.side = side;
          el.dataset.kind = kind;
          el.innerHTML = this.tile(kind, skins[side]) + "<b></b>";
          el.setAttribute(
            "aria-label",
            (side ? "Atacar a los " : "Elegir a los ") +
              this.kinds[kind].toLowerCase(),
          );
          this.flags.append(el);
          this.chips.set(key, el);
          el.spot = at;
        }
        // The nearest to the middle changes from one to another: it glides.
        el.spot = el.spot.map((v, n) => v + (at[n] - v) * 0.18);
        const count = String(places.length);
        if (el.lastChild.textContent !== count)
          el.lastChild.textContent = count;
        const lit = !side && chosen.has(kind);
        if (el.classList.contains("elegido") !== lit)
          el.classList.toggle("elegido", lit);
        put.push(el);
      }
    });
    for (const [key, el] of this.chips)
      if (!now.has(key)) {
        el.remove();
        this.chips.delete(key);
      }
    // Two that would cover each other: the one behind goes up.
    put.sort((a, b) => b.spot[1] - a.spot[1]);
    const placed = [];
    for (const el of put) {
      let [x, y] = el.spot;
      y -= 34;
      for (const [a, b] of placed)
        if (Math.abs(a - x) < 58 && Math.abs(b - y) < 32) y = b - 32;
      placed.push([x, y]);
      el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
  }
}
