// How much the orders of an account look like those of a program. Only sums:
// it reads and writes nothing, and nothing here punishes anybody. The numbers
// come from outside, because whoever reads this code should not learn them.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Signals that share a cause share a family, and a family has a ceiling. */
const FAMILY = {
  cliente: "declarada",
  distinto: "resto",
  navegador: "entrada",
  reaccion: "ritmo",
  regular: "ritmo",
  sinentrada: "interfaz",
  sininterfaz: "interfaz",
  sinmover: "entrada",
  sinpausa: "horario",
  sintetica: "entrada",
  webdriver: "declarada",
} as const;
export type Signal = keyof typeof FAMILY;
type Family = (typeof FAMILY)[Signal];
const FAMILIES = [...new Set(Object.values(FAMILY))];
const SIGNALS = Object.keys(FAMILY) as Signal[];
export const familyOfSignal = (signal: Signal) => FAMILY[signal];

/** An order somebody gave, with what is known of how. */
export interface Deed {
  at: number;
  /** The browser says that a program runs it. */
  driven: boolean;
  /** The last click was made by a program, although there was a person. */
  fake: boolean;
  /** Since the last answer, in ms. Null without one, or if both overlap. */
  gap: number | null;
  /** Since the last thing done by hand: -1 is never, null is not told. */
  hand: number | null;
  /** What it says of itself does not fit together. */
  odd: boolean;
  op: string;
  /** It is not the same order again. */
  other: boolean;
  /** It says it is a tool and not a browser. */
  script: boolean;
  /** The mouse clicked without having moved. */
  still: boolean;
  /** It has what every order of the page has. */
  ui: boolean;
}

interface Weight {
  /** What each signal measures: ms, a share of the mean, hours or times. */
  limit: number;
  /** How many make it count whole. */
  need: number;
  points: number;
  /** Of the orders that were looked at, how many have to be like that. */
  share: number;
}
export interface Rules {
  /** When to warn the player, which asks for more than the queue. Without it
   * nobody is warned. */
  alert?: {
    declared: number;
    /** With fewer orders than these, nothing is said. */
    orders: number;
    score: number;
    /** Nothing from before this counts. */
    since: number;
  };
  caps: Record<Family, number>;
  /** So many orders that admit it go to the queue without another family. */
  declared: number;
  /** How many families the queue asks for. */
  families: number;
  /** With less than this, a family does not count as one. */
  floor: number;
  /** Days in which a signal loses half of its weight. */
  half: number;
  queue: number;
  signals: Record<Signal, Weight>;
  /** From when every page that is open tells how each order was given. */
  since: number;
  version: string;
  watch: number;
}

const amount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const positive = (value: unknown) => amount(value) && value > 0;

/** Nothing unless it is complete: half of the rules would judge badly. */
export function readRules(text: string | undefined): Rules | null {
  try {
    const rules = JSON.parse(text ?? "") as Rules;
    const good =
      typeof rules.version === "string" &&
      [rules.declared, rules.families, rules.floor, rules.half].every(
        positive
      ) &&
      [rules.watch, rules.queue, rules.since].every(positive) &&
      FAMILIES.every((family) => amount(rules.caps[family])) &&
      SIGNALS.every((signal) => {
        const { limit, need, points, share } = rules.signals[signal];
        return positive(need) && [limit, points, share].every(amount);
      });
    if (!good) {
      return null;
    }
    const { alert } = rules;
    const warns =
      alert &&
      [alert.declared, alert.orders, alert.score, alert.since].every(positive);
    return warns ? rules : { ...rules, alert: undefined };
  } catch {
    return null;
  }
}

export interface Mark {
  first: number;
  last: number;
  n: number;
  /** What it weighed at `last`. */
  points: number;
  /** Some of the orders that show it: when and which. */
  sample: [number, string][];
}
export type Marks = Partial<Record<Signal, Mark>>;

const SAMPLE = 10;
/** Once or twice happens to anybody. */
const CHANCE = 3;
const found = (deeds: Deed[], points: number): Mark => ({
  first: deeds[0].at,
  last: deeds.at(-1)?.at ?? 0,
  n: deeds.length,
  points,
  sample: deeds.slice(-SAMPLE).map(({ at, op }) => [at, op]),
});

/** Nobody was there. A click made by a program needs a hand right before it, as
 * when a key of the game presses a button: an older one does not explain it. */
const alone = ({ fake, hand }: Deed, { signals }: Rules) =>
  hand !== null &&
  (hand < 0 ||
    hand > (fake ? signals.sintetica.limit : signals.sinentrada.limit));

/** The signals that are a kind of order, seen often enough. */
const LIKE: Partial<
  Record<Signal, (deed: Deed, rules: Rules, limit: number) => boolean>
> = {
  cliente: (d) => d.script,
  navegador: (d) => d.odd,
  // The same button pressed many times is a person in a hurry.
  reaccion: (d, _, limit) => d.other && d.gap !== null && d.gap < limit,
  sinentrada: alone,
  sininterfaz: (d, { since }) => !d.ui || (d.hand === null && d.at >= since),
  // Without any hand at all it is already `sinentrada`: one fact, one family.
  sinmover: (d, rules) => d.still && !alone(d, rules),
  sintetica: (d, rules) => d.fake && d.hand !== null && !alone(d, rules),
  webdriver: (d) => d.driven,
};

/** Nobody waits the same time again and again. */
function regular(deeds: Deed[], { limit, need, points }: Weight) {
  const last = deeds.slice(-need - 1);
  const gaps = last.slice(1).map((d, i) => d.at - last[i].at);
  if (gaps.length < need) {
    return null;
  }
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  const spread = Math.sqrt(
    gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length
  );
  return mean > 0 && spread / mean < limit ? found(last, points) : null;
}

/** Days with orders at every hour, without time to sleep. `need` are days and
 * `limit` the hours of the longest rest. */
function sleepless(
  hours: number[],
  now: number,
  { limit, need, points }: Weight
): Mark | null {
  const end = Math.floor(now / HOUR);
  const from = end - need * 24;
  const awake = [from, ...hours.filter((h) => h >= from), end];
  if (!hours.some((h) => h <= from)) {
    return null;
  }
  const rested = awake.some((h, i) => i > 0 && h - awake[i - 1] > limit);
  return rested
    ? null
    : {
        first: from * HOUR,
        last: now,
        n: awake.length - 2,
        points,
        sample: [],
      };
}

const faded = ({ last, points }: Mark, now: number, { half }: Rules) =>
  points * 0.5 ** (Math.max(0, now - last) / (half * DAY));

/** Adds what was found to what was known. The same orders never add twice. */
function add(marks: Marks, signal: Signal, mark: Mark, rules: Rules): Marks {
  const old = marks[signal];
  if (!old) {
    return { ...marks, [signal]: mark };
  }
  return {
    ...marks,
    [signal]: {
      ...mark,
      first: Math.min(old.first, mark.first),
      n: Math.max(old.n, mark.n),
      points: Math.max(faded(old, mark.last, rules), mark.points),
    },
  };
}

/** What the orders of an account say, on top of what they said before. */
export function look(
  marks: Marks,
  deeds: Deed[],
  hours: number[],
  now: number,
  rules: Rules
): Marks {
  let seen = marks;
  for (const signal of SIGNALS) {
    const like = LIKE[signal];
    const { limit, need, points, share } = rules.signals[signal];
    const hits = like ? deeds.filter((d) => like(d, rules, limit)) : [];
    if (hits.length >= CHANCE && hits.length >= share * deeds.length) {
      const level = Math.min(1, hits.length / need);
      seen = add(seen, signal, found(hits, points * level), rules);
    }
  }
  const even = regular(deeds, rules.signals.regular);
  if (even) {
    seen = add(seen, "regular", even, rules);
  }
  const awake = sleepless(hours, now, rules.signals.sinpausa);
  return awake ? add(seen, "sinpausa", awake, rules) : seen;
}

/** Whoever does far more than those who came when they did. */
export const outlier = (
  marks: Marks,
  n: number,
  now: number,
  rules: Rules
): Marks =>
  add(
    marks,
    "distinto",
    {
      first: now,
      last: now,
      n,
      points: rules.signals.distinto.points,
      sample: [],
    },
    rules
  );

export interface Verdict {
  score: number;
  /** Something to watch, or something for a person to look at. */
  state: "cola" | "observacion" | null;
}
export function judge(marks: Marks, now: number, rules: Rules): Verdict {
  const sums = new Map<Family, number>();
  for (const signal of SIGNALS) {
    const mark = marks[signal];
    if (mark) {
      const family = FAMILY[signal];
      const sum = (sums.get(family) ?? 0) + faded(mark, now, rules);
      sums.set(family, Math.min(rules.caps[family], sum));
    }
  }
  const all = [...sums.values()];
  const score = Math.min(100, Math.round(all.reduce((a, b) => a + b, 0)));
  const apart = all.filter((sum) => sum >= rules.floor).length;
  const admitted =
    (sums.get("declarada") ?? 0) >= rules.floor &&
    Math.max(marks.webdriver?.n ?? 0, marks.cliente?.n ?? 0) >= rules.declared;
  if (admitted || (score >= rules.queue && apart >= rules.families)) {
    return { score, state: "cola" };
  }
  return { score, state: score >= rules.watch ? "observacion" : null };
}

/** What to warn somebody of, if their orders since the last warning are enough
 * on their own. What was known from before does not count, nor how much they
 * play or at what hours. */
export function warning(
  deeds: Deed[],
  after: number,
  now: number,
  rules: Rules
) {
  const { alert } = rules;
  if (!alert) {
    return null;
  }
  const from = Math.max(after, alert.since);
  const fresh = deeds.filter((d) => d.at > from);
  if (fresh.length < alert.orders) {
    return null;
  }
  const marks = look({}, fresh, [], now, rules);
  const { score, state } = judge(marks, now, {
    ...rules,
    declared: alert.declared,
    queue: alert.score,
  });
  return state === "cola" ? { marks, score } : null;
}
