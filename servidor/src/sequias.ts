import { rule } from "./motor";
import type { Host } from "./pueblos";

// Droughts: the sky sends them to a whole province, however many play there.
// Every few hours it is looked at, and maybe one is announced, which begins a
// day later and then stops the rain for two. The numbers are those of
// reglas/sequias.blood. Three kinds of happening tell how it goes: "raso" is the
// wait for the next look, which keeps how many the sky owes, "amago" the
// announcement and "sequia" the drought itself.
const HOUR = 3_600_000;
const [LASTS, NOTICE, , LEAST, WHIM, NEVER] = [0, 1, 2, 3, 4, 5];
const [AT_ONCE] = [0];

/** A drought of a province, from when to when. */
export interface Drought {
  from: number;
  province: number;
  until: number;
}
interface Row {
  kind: "amago" | "sequia";
  province: number;
  since: number;
  until: number;
}
/** What a province remembers: when the last one ended and how many it had. */
interface Past {
  ended: number;
  had: number;
  province: number;
}

const landOf = ({ x, y }: { x: number; y: number }) => rule(13, x, y) % 32;

/** The provinces where some caudillo has a town. Whoever only rules the old city
 * of one does not live there. */
export const peopled = ({ rows }: Pick<Host, "rows">) =>
  new Set(
    rows<{ x: number; y: number }>(
      "SELECT x, y FROM town WHERE owner IS NOT NULL AND city=0"
    ).map(landOf)
  );

/** One of some provinces, each with its odds, or nothing if all are zero. */
export function pick(options: [land: number, odds: number][], roll: number) {
  const likely = options.filter(([, odds]) => odds > 0);
  let left = roll * likely.reduce((all, [, odds]) => all + odds, 0);
  return (likely.find(([, odds]) => {
    left -= odds;
    return left < 0;
  }) ?? likely.at(-1))?.[0];
}

export class Droughts {
  private readonly host: Host;
  /** Test worlds only have those that are asked for. */
  private readonly drawn: boolean;
  /** Those of now, and those that were announced. */
  private known: { ahead: Drought[]; now: Drought[] } | undefined;

  constructor(host: Host, drawn: boolean) {
    this.host = host;
    this.drawn = drawn;
  }

  drop() {
    this.known = undefined;
  }

  private span(which: number, luck = 1) {
    return Math.round((rule(520, which) * luck * HOUR) / this.host.haste);
  }

  lasts() {
    return this.span(LASTS);
  }

  notice() {
    return this.span(NOTICE);
  }

  /** When the sky is looked at again. */
  gap() {
    return this.span(LEAST) + this.span(WHIM, Math.random());
  }

  /** Whether a world has to begin to look at the sky. */
  idle() {
    return (
      this.drawn &&
      !this.host.rows("SELECT 1 FROM happening WHERE kind='raso' LIMIT 1")
        .length
    );
  }

  private all() {
    if (!this.known) {
      const rows = this.host.rows<Row>(
        "SELECT kind, province, since, until FROM happening WHERE kind IN ('amago','sequia') ORDER BY until"
      );
      const only = (kind: Row["kind"]) => rows.filter((r) => r.kind === kind);
      this.known = {
        ahead: only("amago").map(({ province, until: from }) => ({
          from,
          province,
          until: from + this.lasts(),
        })),
        now: only("sequia").map(({ province, since: from, until }) => ({
          from,
          province,
          until,
        })),
      };
    }
    return this.known;
  }

  now() {
    return this.all().now;
  }

  ahead() {
    return this.all().ahead;
  }

  /** The one over a province, if it has one. */
  over(province: number) {
    return this.now().find((d) => d.province === province);
  }

  /** The one that was announced for a province. */
  coming(province: number) {
    return this.ahead().find((d) => d.province === province);
  }

  /** Whether the province of a town is under a drought right now. An announced
   * one does not count yet. For whatever else depends on it, as the loyalty. */
  parches(town: { x: number; y: number }) {
    return this.over(landOf(town)) !== undefined;
  }

  /** Whether a province has one, or is about to. No storm falls there. */
  spoken(province: number) {
    return Boolean(this.over(province) ?? this.coming(province));
  }

  /** Looks at the sky: what it owes after some time, and the province whose
   * drought is announced now, if there is any. */
  look(
    now: number,
    day: (at: number) => number,
    before: number,
    waited: number
  ) {
    const from = now + this.notice();
    const lands = [...peopled(this.host)];
    const hours = (waited * this.host.haste) / HOUR;
    const owed = rule(522, before, lands.length, day(from), hours);
    const then = [...this.ahead(), ...this.now()].filter((d) => d.until > from);
    if (then.length >= rule(521, AT_ONCE) || Math.random() >= owed) {
      return { owed };
    }
    const past = this.remember(lands, from);
    const land = pick(
      lands.map((p) => {
        const { ended = from, had = 0 } = past.get(p) ?? {};
        const rested = ((from - ended) * this.host.haste) / (24 * HOUR);
        return [p, this.spoken(p) ? 0 : rule(523, p, day(from), rested, had)];
      }),
      Math.random()
    );
    return land ? { land, owed: owed - 1 } : { owed };
  }

  /** What each province remembers. Those where nobody lived until now begin. */
  private remember(lands: number[], at: number) {
    const past = new Map(
      this.host
        .rows<Past>("SELECT province, ended, had FROM seca")
        .map((p) => [p.province, p])
    );
    for (const province of lands.filter((p) => !past.has(p))) {
      const fresh = { ended: at - this.span(NEVER), had: 0, province };
      this.rest(province, fresh.ended);
      past.set(province, fresh);
    }
    return past;
  }

  /** One more for a province. */
  count(province: number) {
    this.host.write("UPDATE seca SET had=had+1 WHERE province=?", province);
  }

  /** It is over, and the province begins to rest. */
  rest(province: number, now: number) {
    this.host.write(
      "INSERT INTO seca (province,ended,had) VALUES (?1,?2,0) ON CONFLICT(province) DO UPDATE SET ended=?2",
      province,
      now
    );
  }
}
