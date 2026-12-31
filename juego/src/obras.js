// The works of a town: those that go on now and the one that waits for a crew.
// The one that waits is not paid for until it begins, and the server begins it
// whether somebody is looking or not. See docs/espera.md.

const TOP = 10;
/** How long a work takes: the last levels take days, and those are told in
 * words. Anything shorter, as everywhere else. */
export const inWords = (span) => (seconds) => {
  const hours = Math.floor(Math.max(0, Math.ceil(seconds)) / 3600),
    [d, h] = [Math.floor(hours / 24), hours % 24];
  return d
    ? `${d} ${d === 1 ? "día" : "días"}${h ? ` y ${h} h` : ""}`
    : span(seconds);
};
/** What is being built now, two levels of the same thing included. */
export const under = (t) => t.jobs.filter((j) => j.kind === "obra");
/** The work that waits and can still begin, if there is one. */
export const held = (t) => (t.espera && !t.espera.why ? t.espera : undefined);
/** Places with a work, also those that wait for theirs. */
export const claimed = (t) => [
  ...under(t).map((j) => j.what),
  ...(held(t) ? [held(t).what] : []),
];
/** How many levels a place will gain with all that is asked for. */
export const coming = (t, what) => claimed(t).filter((n) => n === what).length;

/** Whether a work can begin now ("ya"), be left waiting ("espera"), or neither,
 * because another one waits ("lleno"). */
export function turn(rule, t, what) {
  const works = under(t);
  if (works.length < rule(470) && !works.some((j) => j.what === what))
    return "ya";
  return held(t) ? "lleno" : "espera";
}

/** The same for the next level of a place, if there is also enough to pay for it
 * today: what its sign in the town promises. Otherwise nothing. */
export function offer(rule, t, what, { has, level, price }) {
  const when = turn(rule, t, what);
  return level > TOP || when === "lleno" || price.some((v, r) => has(t, r) < v)
    ? ""
    : when;
}

/** The one that began by itself between two looks at a town, if any. */
export const begun = (old, fresh) =>
  held(old) &&
  held(fresh)?.what !== held(old).what &&
  under(fresh).find(
    (j) =>
      j.sola &&
      j.what === held(old).what &&
      !under(old).some((o) => o.id === j.id),
  );

const KEY = "caudillos-espera";
/** Whether somebody already knows that a work can be left waiting: they did it
 * once. It is kept in this device, and what is seen in their towns counts. */
export function lesson(store = () => localStorage) {
  let known = false;
  try {
    known = store().getItem(KEY) === "1";
  } catch {}
  return {
    /** Looks at their towns, and says if it is time to teach it in this one. */
    due(rule, t, towns) {
      if (
        !known &&
        towns.some((o) => o.espera || under(o).some((j) => j.sola))
      ) {
        known = true;
        try {
          store().setItem(KEY, "1");
        } catch {
          // It lasts until the game is closed.
        }
      }
      return !known && under(t).length >= rule(470);
    },
  };
}

/** What goes on the screen. It knows the board through what it is given. */
export function worklist(on) {
  const { each, icons, priceTag, rule, safe, short, span } = on;
  /** The button to build, and what is said under it. */
  function ask(t, what, { price, label, takes, never = false }) {
    const when = turn(rule, t, what),
      other = held(t);
    if (when === "ya")
      return `<button class="go" data-do="build" data-level="${on.next(t, what)}" data-price="${price}" ${never ? "disabled" : ""}>${label} <small>${span(takes)}</small></button>
        <p class="why" data-why="${price}">${short(t, price)}</p>`;
    if (when === "lleno")
      return `<button class="go" disabled>Dejar en espera <small>${span(takes)}</small></button>
        <p class="why">Ya tenés una obra en espera: ${safe(on.name(t, other.what, other.trade))}.</p>`;
    // The works that go on may make room for it.
    const tight = price.some((v, r) => v > Math.max(on.room(t), on.has(t, r)));
    return `<button class="go wait" data-do="wait" data-level="${on.next(t, what)}" ${never || tight ? "disabled" : ""}>Dejar en espera <small>${span(takes)}</small></button>
      <p class="why">${tight ? "No entra en tu galpón. Ampliálo." : `Empieza sola cuando termine ${after(t, what)}. Se paga recién ahí, y hasta entonces la podés quitar.`}</p>`;
  }
  const after = (t, what) =>
    under(t).some((j) => j.what === what)
      ? "el nivel anterior"
      : "una de tus obras";
  /** What the one that waits is waiting for. */
  function state(t, price) {
    const { what, why } = t.espera;
    if (why) return `No pudo empezar. ${safe(why)}`;
    if (turn(rule, t, what) !== "ya")
      return `Empieza sola cuando termine ${after(t, what)}, y se paga ahí.`;
    const lack = each((r) => price[r] - on.has(t, r)).flatMap((n, r) =>
      n > 0 ? [`${on.fmt(Math.ceil(n))} de ${on.wares[r].toLowerCase()}`] : [],
    );
    return lack.length
      ? `Falta ${lack.length > 1 ? `${lack.slice(0, -1).join(", ")} y ${lack.at(-1)}` : lack[0]}. Empieza sola cuando lo juntes.`
      : "Está por empezar.";
  }
  /** The level that it would bring, and its price. */
  const goal = (t) => {
    const { what } = t.espera,
      level = on.next(t, what) - (held(t) ? 1 : 0);
    return { level, price: on.price(t, what, level) };
  };
  /** Its line again, as the goods come in. */
  const now = (t) => state(t, goal(t).price);
  const takeOff = (what) =>
    `<button class="quiet" data-do="unwait" data-what="${what}">Quitar</button>`;
  /** In the panel of the place where it waits. */
  function panel(t) {
    const { trade, what } = t.espera,
      { level, price } = goal(t);
    return `<section class="held">${icons.wait}<div><h3>En espera: nivel ${level}</h3>${priceTag(t, price)}<p data-held>${state(t, price)}</p>${takeOff(what)}</div></section>${held(t) ? on.glimpse(t, what, level, trade) + on.bring(t, price) : ""}`;
  }
  /** In the list of what goes on in the town. */
  function row(t) {
    if (!t.espera) return "";
    const { trade, what, why } = t.espera,
      { level, price } = goal(t);
    return `<div class="line held">${icons.wait}<span>${safe(on.name(t, what, trade))}, nivel ${level}<small>${why ? "" : "En espera. "}<i data-held>${state(t, price)}</i></small>${why ? "" : priceTag(t, price)}</span>${takeOff(what)}</div>`;
  }
  /** What a work in progress took, if it began while nobody was looking. */
  const alone = (t, j) =>
    j.sola ? "<small>Empezó sola y ya se pagó.</small>" : "";
  /** What the place would be left at, or 0 if this one cannot be called off:
   * only the last level of a place can, or the next would have no ground. */
  const reaches = (t, j) => {
    const same = under(t).filter((o) => o.what === j.what);
    return same.at(-1)?.id === j.id ? t.levels[j.what] + same.length : 0;
  };
  /** The button to call off a work that began, which asks before doing it. */
  const halt = (t, j) =>
    reaches(t, j) && on.halting() !== j.id
      ? `<button class="quiet halt" data-do="halt" data-job="${j.id}" aria-label="Cancelar la obra: ${safe(on.name(t, j.what))}">Cancelar</button>`
      : "";
  /** What comes back of its price: what fits in the store, and what is lost
   * because it does not. The server counts it the same way. */
  function salvage(t, j) {
    const back = on
      .price(t, j.what, reaches(t, j))
      .map((v) => Math.floor(v * rule(472)));
    const fits = back.map((v, r) =>
      Math.floor(Math.min(v, Math.max(0, on.cap(t) - on.has(t, r)))),
    );
    return { fits, lost: back.map((v, r) => v - fits[r]) };
  }
  /** And the question, with all that would happen. */
  function sure(t, j) {
    const level = reaches(t, j);
    if (!level || on.halting() !== j.id) return "";
    const { fits, lost } = salvage(t, j),
      other = held(t);
    return `<section class="halting"><h3>¿Cancelar esta obra?</h3>
      <p>${safe(on.name(t, j.what))} ${level > 1 ? `se queda en nivel ${level - 1}` : "no se construye"}. Vuelve la mitad de lo que costó${fits.some(Boolean) ? ":" : ", pero no entra en tu galpón y se pierde."}</p>${on.loot(fits)}
      ${fits.some(Boolean) && lost.some(Boolean) ? `<p class="why">No entra en tu galpón y se pierde:</p>${on.loot(lost)}` : ""}
      ${
        other
          ? `<p>${
              other.what === j.what
                ? "También se quita el nivel que esperaba. Por ese no habías pagado nada."
                : `Con la cuadrilla libre empieza la que espera, ${safe(on.name(t, other.what, other.trade))}, si te alcanza para pagarla.`
            }</p>`
          : ""
      }
      <div class="sure"><button class="go" data-do="halted" data-job="${j.id}">Sí, cancelar</button><button class="quiet" data-do="unhalt">Seguir la obra</button></div></section>`;
  }
  /** That one more can be left, for whoever does not know. */
  const hint = (t) =>
    under(t).length >= rule(470) && !t.espera
      ? '<p class="why">Podés dejar una obra más en espera: elegí un edificio.</p>'
      : "";
  return { alone, ask, halt, hint, now, panel, row, sure };
}
