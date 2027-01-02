// Over the field, two letters and a number for each unit: militia and those of a
// land look like the rest of their arm, and this says which ones they are. A
// square is yours and a diamond is the other side's, so no colour is needed.
import { inField, sealOf, UNITS, NAMED } from "./unidades.js";

/** The units that can be seen: whose they are, which one, and who they are. */
export function gathering(w, seen) {
  const all = new Map();
  for (const i of seen) {
    const kind = w[i] > 0 && w[i] <= 4 ? inField(w[i + 11]) : 0;
    if (!kind) continue;
    const key = `${w[i + 1]}:${kind}`;
    if (!all.has(key)) all.set(key, { key, team: w[i + 1], kind, ids: [] });
    all.get(key).ids.push(i);
  }
  return [...all.values()];
}
/** Who carries the letters: whoever is nearest to the middle, and the same one
 * as before unless somebody else is much nearer. */
export function bearer(w, ids, before) {
  const mean = (n) => ids.reduce((s, i) => s + w[i + n], 0) / ids.length,
    [x, z] = [mean(2), mean(3)],
    far = (i) => Math.hypot(w[i + 2] - x, w[i + 3] - z),
    best = ids.reduce((a, b) => (far(b) < far(a) ? b : a));
  return ids.includes(before) && far(before) < far(best) + 2.5 ? before : best;
}

const [WIDE, TALL] = [46, 24];
/** Moves up whoever would be over another, from the lowest one. */
export function apart(spots) {
  const placed = [];
  for (const at of [...spots].sort((a, b) => b[1] - a[1])) {
    for (const other of placed)
      if (Math.abs(other[0] - at[0]) < WIDE && other[1] - at[1] < TALL)
        at[1] = Math.min(at[1], other[1] - TALL);
    placed.push(at);
    placed.sort((a, b) => b[1] - a[1]);
  }
  return spots;
}

/** The letters over the field. `pick` hears the soldiers of a unit of yours. */
export function seals(box, pick) {
  const tags = new Map();
  const tag = (key, kind, own) => {
    const el = document.createElement(own ? "button" : "span"),
      { title } = UNITS[kind - NAMED];
    el.innerHTML = `<i>${sealOf(kind)}</i><b></b>`;
    el.className = own ? "" : "rival";
    el.dataset.tip = own ? title : `${title} del otro lado`;
    el.setAttribute("aria-label", el.dataset.tip);
    const t = { el, ids: [] };
    if (own) el.onclick = () => pick(t.ids);
    box.append(el);
    tags.set(key, t);
    return t;
  };
  return {
    /** Puts each one in its place. `known` says who is in sight. */
    draw(w, me, seen, place) {
      const now = gathering(w, seen);
      for (const [key, t] of tags)
        if (!now.some((g) => g.key === key)) {
          t.el.remove();
          tags.delete(key);
        }
      const spots = [];
      for (const { key, team, kind, ids } of now) {
        const t = tags.get(key) ?? tag(key, kind, team === me);
        t.ids = ids;
        t.by = bearer(w, ids, t.by);
        t.at = place(t.by);
        t.el.hidden = !t.at;
        if (!t.at) continue;
        spots.push(t.at);
        const many = String(ids.length);
        if (t.el.lastChild.textContent !== many)
          t.el.lastChild.textContent = many;
      }
      apart(spots);
      for (const { el, at } of tags.values())
        if (at)
          el.style.transform = `translate(${at[0]}px,${at[1]}px) translate(-50%,-100%)`;
    },
    clear() {
      for (const { el } of tags.values()) el.remove();
      tags.clear();
    },
  };
}
