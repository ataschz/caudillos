// The first days nobody can attack a caudillo. On the last one the game says
// when that ends and what to do about it, once; closed, a line stays until it
// is over. Whoever comes back later without having seen it reads less. It all
// comes from what the page already knows, and what was read stays in this device.
const KEY = "caudillos-proteccion",
  HOUR = 3_600_000,
  /** How long before it ends it is told, and how long after it is still news. */
  LAST = 24 * HOUR;

const GOLD = 2,
  STORE = 5;
/** Less than this in sight is not worth a word. */
const LITTLE = 100;

/** "mañana a las 9:05", for whoever reads it. */
export function moment(at, now) {
  const [then, today] = [new Date(at), new Date(now)],
    days = Math.round(
      (new Date(then.getFullYear(), then.getMonth(), then.getDate()) -
        new Date(today.getFullYear(), today.getMonth(), today.getDate())) /
        (24 * HOUR),
    ),
    clock = `${then.getHours()}:${String(then.getMinutes()).padStart(2, "0")}`;
  return `${["ayer", "hoy", "mañana"][days + 1]} a la${then.getHours() === 1 ? "" : "s"} ${clock}`;
}
/** What an attacker sees of what is stored: the storehouse hides the same of
 * each good, though less of the gold that is on the counters. A great one keeps
 * so many more in its `vault`. */
export const inSight = (rule, stock, level, shops, vault = 0) =>
  stock.reduce(
    (all, v, r) =>
      all +
      Math.max(
        0,
        Math.floor(
          v - vault - rule(5, level) * (r === GOLD ? rule(306, shops) : 1),
        ),
      ),
    0,
  );

/** `hoard` is what a town has now, `shops` the levels of its shops, `spend` the
 * place to use it and `bell` whether the notice of attacks can still be turned
 * on here. The store is asked for each time: each world has its own. */
export function shelter({
  bell,
  clockTag,
  fmt,
  hoard,
  icon,
  now,
  over,
  planned,
  rule,
  safe,
  shops,
  spend,
  state,
  store,
  vault = () => 0,
}) {
  let marks = null;
  const recall = () => {
    try {
      const { seen, closed } = JSON.parse(store().getItem(KEY)) ?? {};
      return { closed: Number(closed) || 0, seen: Number(seen) || 0 };
    } catch {
      return marks ?? { closed: 0, seen: 0 };
    }
  };
  /** Until when what they read was about. An attack only makes it end sooner. */
  const mark = (what) => {
    const { shield } = state();
    marks = { ...recall(), [what]: shield };
    try {
      store().setItem(KEY, JSON.stringify(marks));
    } catch {
      // It lasts until the page is left.
    }
  };
  /** The settlements that can be plundered. Cities are never under this. */
  const towns = () => state().towns.filter((t) => !t.city);
  /** "vispera" on the last day, "vencida" for a while after, or nothing. */
  function stage() {
    const { shield } = state(),
      left = shield - now();
    if (!shield || over() || !towns().length || Math.abs(left) >= LAST)
      return "";
    return left > 0 ? "vispera" : "vencida";
  }
  const button = (what, text, more = "") =>
    `<button class="go" data-truce="${what}"${more}>${text}</button>`;
  const at = (t, site) => ` data-town="${t.id}" data-place="${site}"`;
  /** What there is still to do, each thing with the way to get there. */
  function chores() {
    const mine = towns(),
      named = (t) => (mine.length > 1 ? ` en ${safe(t.name)}` : ""),
      out = [];
    const bare = mine.find((t) => !planned(t, STORE));
    if (bare)
      out.push(
        `<li>Un galpón esconde parte de lo que guardás.${button("ir", `Hacer un galpón${named(bare)}`, at(bare, STORE))}</li>`,
      );
    const [[richest, loose]] = mine
      .map((t) => [
        t,
        inSight(rule(), hoard(t), t.levels[STORE], shops(t), vault(t)),
      ])
      .sort((a, b) => b[1] - a[1]);
    if (loose >= LITTLE) {
      const { site, label } = spend(richest);
      out.push(
        `<li>Hay ${fmt(loose)} de recursos a la vista${named(richest)}, y eso se lo pueden llevar. Gastalo antes.${button("ir", label, at(richest, site))}</li>`,
      );
    }
    if (bell())
      out.push(
        `<li>Enterate acá cuando alguien sale a atacarte, con el juego cerrado.${button("avisos", "Prender los avisos de ataque")}</li>`,
      );
    return out.length ? `<ul>${out.join("")}</ul>` : "";
  }
  /** The card, until it is closed. */
  function card() {
    const which = stage();
    if (!which) return "";
    const { shield } = state(),
      { closed, seen } = recall(),
      eve = which === "vispera";
    // Afterwards it is only for whoever did not see it in time.
    if (closed >= shield || (!eve && seen >= shield)) return "";
    const when = moment(shield, now()),
      says = eve
        ? `Termina ${when}. Desde ahí te pueden atacar otros caudillos. Si antes atacás a otro jugador, termina en ese momento.`
        : `Tu protección terminó ${when}.`;
    return `<section class="alarm event truce" data-stage="${which}">${icon}<div><h3>${eve ? "Se termina tu protección" : "Ya te pueden atacar"}</h3>
      <small>${says}</small>${chores()}
      <button class="quiet" data-truce="cerrar">Entendido</button></div></section>`;
  }
  /** What stays on the last day, with the card closed. */
  const line = () =>
    stage() === "vispera" && !card()
      ? `<p class="truce">Protección hasta ${moment(state().shield, now())}. Quedan ${clockTag(state().shield)}</p>`
      : "";
  return {
    card,
    close: () => mark("closed"),
    line,
    /** It was on screen. Later there is no need to tell it again. */
    saw(which) {
      if (which === "vispera" && recall().seen < state().shield) mark("seen");
    },
    /** Whether the last day is being told above, so nobody repeats it below. */
    tells: () => stage() === "vispera",
  };
}
