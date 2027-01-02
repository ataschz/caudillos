import type { Spot } from "./camino";
import { rule } from "./motor";
import { type Manner, WAYS } from "./peaje";

// The way that somebody chose: where to go by, whom to keep off and what to do
// if it turns out to be closed. The server finds it again with what they know,
// so a browser only sends the choice and never the way.

/** The shortest, the one with the least tolls or the one among friends. */
export const MODES = ["corta", "barata", "aliada"] as const;
export type Mode = (typeof MODES)[number];
/** What to do in front of a closed way. */
export const SHUT = ["otra", "esperar", "volver"] as const;
export type Shut = (typeof SHUT)[number];

export interface Way {
  mode?: Mode;
  shut?: Shut;
  via?: Spot[];
}
/** The column of those that leave again and again. */
export const WAY = "way TEXT NOT NULL DEFAULT '{}'";
/** And whether their owner knows that they take longer than that. */
export const WARNED = "warned INTEGER NOT NULL DEFAULT 0";
/** What is said of the way when something is sent. */
export interface Choice {
  pass: Manner;
  way?: Way;
}
/** Standing in front of an outpost until it opens. */
export interface Wait {
  /** When they look again. */
  next: number;
  post: number;
  since: number;
}

const CITIES = 36;
/** Whether one can ask to go by there: a posta, a pass or a city. */
export const isLandmark = (x: number, y: number) =>
  rule(52, x, y) > 0 ||
  Array.from({ length: CITIES }).some(
    (_, n) => rule(22, n + 1, 0) === x && rule(22, n + 1, 1) === y
  );

/** Only so many places can be kept off at once: those next to where they are
 * going. The browser takes the same ones, in juego/src/rutas.js. */
export const nearest = (spots: Spot[], { x, y }: { x: number; y: number }) =>
  spots
    .map((spot) => ({ far: Math.hypot(spot[0] - x, spot[1] - y), spot }))
    .sort(
      (a, b) => a.far - b.far || a.spot[0] - b.spot[0] || a.spot[1] - b.spot[1]
    )
    .slice(0, 300)
    .map(({ spot }) => spot);

/** What is still to be done of the way that was chosen. */
export const isChosen = ({ mode, shut, via }: Way = {}) =>
  Boolean(mode || shut || via);

const readVia = (value: unknown) =>
  (Array.isArray(value) ? value : []).filter(
    (spot): spot is Spot =>
      Array.isArray(spot) &&
      spot.length === 2 &&
      spot.every(Number.isInteger) &&
      isLandmark(spot[0], spot[1])
  );

/** What an order says of the way. Whatever is not understood is not asked for:
 * they take the shortest one. */
export function readWay({ paso, ruta }: Record<string, unknown>): Choice {
  const pass = WAYS.find((way) => way === paso) ?? "pagar";
  const { cierre, modo, por } = (ruta ?? {}) as Record<string, unknown>;
  const mode = MODES.find((m) => m === modo);
  const shut = SHUT.find((s) => s === cierre);
  const via = readVia(por).slice(0, rule(606));
  const way: Way = {
    mode: mode === "corta" ? undefined : mode,
    shut: shut === "otra" ? undefined : shut,
    via: via.length ? via : undefined,
  };
  return isChosen(way) ? { pass, way } : { pass };
}
