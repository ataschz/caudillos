// The keys that move the camera of a town, of a battle and of the map.
import { clamp } from "./game.js";

/** Where letters are for writing, or for choosing. */
export const WRITING = "input, select, textarea, [contenteditable]";
/** What a key does somewhere else: a list or a page that has the focus moves
 * with the arrows. */
const OTHERS = `${WRITING}, #board, #talk, #news, dialog, [role="dialog"]`;
const PACE = 600; // pixels per second, as in a town

/** Whether a key pressed on `target` is for the camera. The map also hears
 * those pressed on a button, which does nothing with them: it is where the
 * focus stays after opening it. So does the header, where the focus comes back
 * after the menu. */
export const steers = (target, body, tab) =>
  target === body ||
  Boolean(target.closest?.("#asa, #crown button")) ||
  (tab === "mapa" &&
    Boolean(target.closest?.("button, a, canvas")) &&
    !target.closest(OTHERS));

/** Where the keys that are held point to: across and down. Without `letters`,
 * only the arrows count. */
export function heading(keys, letters = true) {
  const down = (a, b) => Number((letters && keys.has(a)) || keys.has(b));
  return [
    down("d", "arrowright") - down("a", "arrowleft"),
    down("s", "arrowdown") - down("w", "arrowup"),
  ];
}

/** Where the middle of the map is after `dt` seconds. As fast in every
 * direction, from near and from far, and it ends where dragging does. */
export function sail({ x, y, scale, cols, rows }, [dx, dy], dt) {
  const far = (PACE * dt) / scale / (Math.hypot(dx, dy) || 1);
  return [clamp(x + dx * far, 0, cols), clamp(y + dy * far, 0, rows)];
}

/** Of the letters that hold the camera, in the order they were pressed, those
 * still down. The last one is in charge. */
export const grip = (held, keys) => held.filter(({ key }) => keys.has(key));

/** Of some places, the one nearest the middle of them all. */
export function heart(places) {
  const mean = (n) => places.reduce((sum, p) => sum + p[n], 0) / places.length,
    x = mean(0),
    z = mean(1),
    far = (p) => Math.hypot(p[0] - x, p[1] - z);
  return places.reduce((a, b) => (far(b) < far(a) ? b : a));
}
