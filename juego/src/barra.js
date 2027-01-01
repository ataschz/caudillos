// The board on the side can be put away, to see more of the town and the map.
// It comes back by itself with whatever is chosen, and while it is away its tab
// tells what cannot wait.
const KEY = "caudillos-panel",
  HIDDEN = "escondido";

/** How they left it. A browser that cannot remember starts with it on screen. */
export function recall(store) {
  try {
    return store().getItem(KEY) === HIDDEN;
  } catch {
    return false;
  }
}
function keep(store, hidden) {
  try {
    if (hidden) store().setItem(KEY, HIDDEN);
    else store().removeItem(KEY);
  } catch {}
  return hidden;
}

/** `focus` is whatever is chosen, or nothing. */
export function sidebar(store = () => localStorage) {
  let hidden = recall(store);
  return {
    /** They want it away, though a card may be on screen. */
    get hidden() {
      return hidden;
    },
    shows: (focus) => !hidden || !!focus,
    /** The arrow. Says whether they changed their mind: with a card that came
     * by itself it only closes the card. */
    press(focus) {
      if (hidden && focus) return false;
      hidden = keep(store, !hidden);
      return true;
    },
  };
}

/** What goes under a good in the header. Nothing more fits in a full store, so
 * what the works give is not promised there. */
export const inflow = (kept, limit, rate, fmt) =>
  kept >= limit && rate >= 0
    ? "lleno"
    : `${rate < 0 ? "−" : "+"}${fmt(Math.abs(rate))}/h`;

/** What each danger says when it shows up, with the board away. */
export const SHOUTS = {
  batalla: "Hay una batalla para dirigir.",
  ataque: "Viene un ataque.",
  robo: "Se están llevando lo tuyo.",
};
/** Everything that somebody has to know at once. Battles go first, as the only
 * ones that wait for an order, and then whatever happens sooner. */
export function dangers({ battles, threats, alarms, robos }) {
  const coming = (list, kind) =>
    (list ?? []).map((m) => ({ id: m.id, kind, until: m.arrive }));
  const soon = (a, b) => a.until - b.until;
  return [
    ...(battles ?? [])
      .map((b) => ({
        id: b.id,
        kind: "batalla",
        until: b.live ? 0 : b.until,
        mine: b.side === 0,
      }))
      .sort(soon),
    ...[
      ...coming(threats, "ataque"),
      ...coming(alarms, "ataque"),
      ...coming(robos, "robo"),
    ].sort(soon),
  ];
}
/** What the tab shows: the first danger, or that there are `others`, things
 * that can wait a little. Nothing if all is quiet. */
export function signal(state, others = 0) {
  const all = dangers(state),
    count = all.length + others;
  if (!count) return null;
  return all.length
    ? { kind: all[0].kind, until: all[0].until, count }
    : { kind: "aviso", until: 0, count };
}
