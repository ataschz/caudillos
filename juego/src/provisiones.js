// What an expedition takes to eat: how much, on how many mules, who can come
// back with them and what is left. The numbers are in reglas/provisiones.blood
// and the server has the last word (servidor/src/provisiones.ts).
import { GUNS, kindOf, teams } from "./artilleria.js";
import { herdOf, STABLE } from "./establo.js";
import { FIRST_WARE } from "./generos.js";
import { OPENS } from "./mercado.js";
import { JERKY } from "../../reglas/generos.js";
import { onFoot } from "./unidades.js";

const KEY = "caudillos-provisiones";
/** Of food that one of dried meat is worth, among the rules of the wares. */
export const DRIED = 3;
export const FILLING = 4;
const total = (list) => list.reduce((a, b) => a + b, 0);

/** What some horses eat in an hour. */
const fodder = (rule, horses) => horses * (rule(7, 4) - rule(7, 2));
/** And its people, those on horseback too. */
const rations = (rule, troops) =>
  total(troops.map((n, i) => n * rule(7, kindOf(i)))) -
  fodder(rule, troops[2] ?? 0);
/** Food that an army goes through in an hour. Some may ride horses of the town,
 * and riders of an ally may go with them. */
export const appetite = (rule, troops, mounts = 0, allied = 0) =>
  rations(rule, troops) +
  fodder(rule, (troops[2] ?? 0) + mounts) +
  allied * rule(7, 4);

/** What an army loads for a way there and back of so many hours of the world,
 * and how many people could come back with it. */
export function outfit(rule, troops, hours, more, mounts = 0, allied = 0) {
  const each = appetite(rule, troops, mounts, allied),
    people = rule(294, total(troops)),
    extra = rule(290, people * rule(7, 2), hours / 2),
    light = hours <= rule(292);
  if (!each || (light && !more))
    return { extra, food: 0, light: true, mules: teams(rule, troops), people };
  const food = rule(290, each, hours) + (more ? extra : 0);
  return {
    extra,
    food,
    light: false,
    mules: rule(291, food, each, hours) + teams(rule, troops),
    people,
  };
}

/** The same with dried meat, which feeds more and weighs less: the animals that
 * pull the guns are as many as always. */
export function salted(rule, load, troops) {
  if (!load.food) return load;
  const guns = teams(rule, troops);
  return {
    ...load,
    food: Math.ceil(load.food / rule(639, FILLING)),
    mules: Math.ceil((load.mules - guns) / rule(639, DRIED)) + guns,
  };
}

/** The most of the chosen soldiers that can go with what there is, in the same
 * parts as they were chosen. `party` are those who go with the caudillo whoever
 * else goes, and the guns. */
export function fewer(
  rule,
  { allied = 0, chosen, dried, hours, more, mounts = 0, party, stock },
) {
  const all = total(chosen);
  for (let n = all - 1; n > 0; n--) {
    const some = chosen.map((k) => Math.floor((k * n) / all));
    if (!total(some)) break;
    const troops = party.map((n, i) => n + (some[i] ?? 0));
    const load = outfit(
        rule,
        troops,
        hours,
        more,
        Math.min(mounts, onFoot(troops)),
        allied,
      ),
      { food, mules } = dried ? salted(rule, load, troops) : load;
    if (food <= stock.food && mules <= stock.mules) return some;
  }
}

/** The panels. `on` gives what the rest of the board already knows how to do. */
export function provisions(on) {
  const { fmt, plural, safe, span, tile } = on;
  const store = on.store ?? (() => localStorage);
  const mules = (n) => plural(n, "mula", "mulas");
  const people = (n) => plural(n, "persona", "personas");
  const known = () => {
    try {
      return !!store().getItem(KEY);
    } catch {
      return true;
    }
  };
  /** Whether the explanation is open: the first time, on its own. */
  const lesson = () => on.draft.lesson ?? !known();
  function press(open) {
    on.draft.lesson = open;
    if (open) return;
    try {
      store().setItem(KEY, "1");
    } catch {
      // It will be explained again.
    }
  }

  const steps = () =>
    `<div class="steps"><ol>
      <li>${tile("alimento")}<span><b>Salen con comida</b>De tu galpón, a lomo de mula. Si van cerca no hace falta.</span></li>
      <li>${tile("mula")}<span><b>Comen en el camino</b>Cuanta más gente y más lejos, más comida.</span></li>
      <li>${tile("galpon")}<span><b>Vuelve lo que sobra</b>Y las mulas. Si alcanza la comida, algunos de los vencidos se vienen a vivir a tu pueblo.</span></li>
    </ol><button type="button" class="quiet" data-lesson="0">Entendido</button></div>`;

  const jerky = (t) => Math.floor(on.has(t, FIRST_WARE + JERKY) || 0);
  /** Whether they eat dried meat on the way. */
  const dries = (t) => !!on.draft.tasajo && jerky(t) > 0;

  /** What the army in the form needs. `seconds` is how long it takes to arrive.
   * It returns its part of the form, and whether something stops it. */
  function pack(t, { all, allied = 0, mounts, troops }, seconds) {
    if (!seconds || !total(all)) return { html: "", stop: false };
    const { rule } = on,
      // Mud only holds back those who set out: see temporal.js.
      both = seconds + seconds / on.slow(),
      hours = (both * on.pace()) / 3600,
      more = !!on.draft.demas,
      dried = dries(t),
      fresh = outfit(rule, all, hours, more, mounts, allied),
      load = dried ? salted(rule, fresh, all) : fresh,
      stock = {
        food: dried ? jerky(t) : Math.floor(on.has(t, 0)),
        mules: herdOf(t).mules,
      },
      what = dried ? "tasajo" : "alimento";
    const lacks = {
      food: load.food > stock.food,
      mules: load.mules > stock.mules,
    };
    const need = (face, text, have, lack) =>
      `<div class="need${lack ? " lack" : ""}">${tile(face)}<span><b>${text}</b><small>${have}</small></span></div>`;
    const team = need(
      "mula",
      mules(load.mules),
      `Tenés ${fmt(stock.mules)}`,
      lacks.mules,
    );
    const board = load.light
      ? `<p><b>Hasta acá van con lo puesto.</b> ${load.mules ? `No hace falta comida. Las mulas son para los cañones.</p><div class="needs">${team}</div>` : "No hacen falta mulas ni comida.</p>"}`
      : `<div class="needs">${need(what, `${fmt(load.food)} de ${what}`, `Tenés ${fmt(stock.food)}`, lacks.food)}${load.mules ? team : ""}</div><p>Es para ${span(both)} de ida y vuelta. Lo que sobra vuelve al galpón.</p>`;
    return {
      html: `<div class="rations"><h3>Comida para el viaje${lesson() ? "" : '<button type="button" class="quiet" data-lesson="1">¿Cómo es?</button>'}</h3>
        ${lesson() ? steps() : ""}${board}
        <label class="check"><input type="checkbox" name="demas" ${more ? "checked" : ""}><span>Llevar comida de más<small>${gain(fresh, more)}</small></span></label>
        ${jerky(t) && !fresh.light ? `<label class="check"><input type="checkbox" name="tasajo" ${dried ? "checked" : ""}><span>Llevar tasajo<small>Uno alimenta como ${fmt(rule(639, FILLING))}, y hacen falta menos mulas. Tenés ${fmt(jerky(t))}.</small></span></label>` : ""}
        ${lacks.food || lacks.mules ? wanting(t, { all, allied, chosen: troops, dried, hours, lacks, load, more, mounts, stock, what }) : ""}</div>`,
      stop: lacks.food || lacks.mules,
    };
  }
  /** What taking more is good for, with the numbers of this trip. */
  function gain({ extra, light, people: some }, more) {
    if (more)
      return `Si ganan, pueden traer hasta ${people(some)} que se rindan. Van a vivir a tu pueblo.`;
    return light
      ? `Sirve para traer vencidos a vivir a tu pueblo: hasta ${fmt(some)}. Con lo puesto viene uno por cada soldado que pierdas.`
      : `Con lo justo vuelven los tuyos. Con ${fmt(extra)} de alimento más podés traer hasta ${people(some)} que se rindan.`;
  }
  /** What to do when there is not enough: send fewer, or get more. */
  function wanting(
    t,
    {
      all,
      allied,
      chosen,
      dried,
      hours,
      lacks,
      load,
      more,
      mounts,
      stock,
      what,
    },
  ) {
    const some = fewer(on.rule, {
        allied,
        chosen,
        dried,
        hours,
        more,
        mounts,
        party: all.map((n, i) => n - (chosen[i] ?? 0)),
        stock,
      }),
      missing = [
        lacks.mules && mules(load.mules - stock.mules),
        lacks.food && `${fmt(load.food - stock.food)} de ${what}`,
      ].filter(Boolean),
      one =
        missing.length === 1 && lacks.mules && load.mules - stock.mules === 1;
    // Salta sells to any market; other people, once it makes deals.
    const shop = on.market(t),
      buy = !lacks.mules
        ? ""
        : shop
          ? `<p>También se compran con oro: en Salta${shop < OPENS ? "" : ", o a otro caudillo en Tratos"}.</p>`
          : "<p>Con un mercado también las podés comprar.</p>";
    return `<p class="why">Te ${one ? "falta" : "faltan"} ${missing.join(" y ")} en ${safe(t.name)}.${some ? "" : lacks.mules && all[GUNS] ? " Podés llevar menos cañones." : " Con lo que hay no pueden ir tan lejos."}</p>${buy}
      <div class="orders">${some ? `<button type="button" class="quiet" data-fit="${some.join()}">Mandar solo ${fmt(total(some))}</button>` : ""}${lacks.mules ? `<button type="button" class="quiet" data-site="${STABLE}">Criar mulas</button>${shop ? '<button type="button" class="quiet" data-muleteer>Comprar mulas</button>' : ""}` : ""}</div>`;
  }

  /** The line of those who are on their way. */
  function line({ depart, comieron, viveres }) {
    if (!viveres) return "";
    const { each, food, guests } = viveres,
      hours =
        (Math.max(0, on.now() - (comieron ?? depart)) * on.pace()) / 3_600_000,
      left = Math.max(0, (food ?? 0) - each * hours);
    const told = [
      food !== undefined &&
        each > 0 &&
        `Les queda${left >= 1 && left < 2 ? "" : "n"} ${fmt(left)} de alimento, para ${span(((left / each) * 3600) / on.pace())} de viaje${viveres.dried ? ". Llevan tasajo" : ""}`,
      guests &&
        `${guests === 1 ? "Viene" : "Vienen"} con ellos ${people(guests)}`,
    ].filter(Boolean);
    return told.length ? `<small>${told.join(". ")}</small>` : "";
  }

  const headline = (r) =>
    r.kind === "sinviveres"
      ? `No les alcanzaba la comida para llegar a ${safe(r.place)}. Se vuelven.`
      : undefined;
  /** What a report says about it. */
  function detail(r) {
    if (r.kind === "sinviveres")
      return "<p>El camino se hizo más largo que la comida que llevaban.</p>";
    const { dropped, guests = 0, surplus, yielded } = r,
      freed = Math.max(0, (yielded ?? 0) - guests),
      told = [];
    if (guests)
      told.push(
        `<b>${guests === 1 ? "Se sumó 1 de los vencidos." : `Se sumaron ${fmt(guests)} de los vencidos.`}</b> ${guests === 1 ? "Va" : "Van"} a vivir a tu pueblo.`,
      );
    if (freed)
      told.push(
        `${guests ? (freed === 1 ? "A otro lo" : `A otros ${fmt(freed)} los`) : freed === 1 ? "A uno que se rindió lo" : `A ${fmt(freed)} que se rindieron los`} soltaron: no había comida para la vuelta.`,
      );
    if (surplus >= 1)
      told.push(
        `${surplus < 2 ? "Va a sobrar" : "Van a sobrar"} ${fmt(surplus)} de alimento, que ${surplus < 2 ? "vuelve" : "vuelven"} al galpón.`,
      );
    if (dropped)
      told.push(
        `Dejaron atrás ${[dropped.food >= 1 && `${fmt(dropped.food)} de alimento`, dropped.mules && mules(dropped.mules)].filter(Boolean).join(" y ")}. Ahora es tuyo.`,
      );
    return told.map((text) => `<p>${text}</p>`).join("");
  }

  return { detail, dries, headline, line, pack, press };
}
