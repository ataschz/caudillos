// The people of a settlement: who looks after the works, who is hired and who
// was recruited, and what they all eat and are paid. The sums are the same the
// server makes, in reglas/poblacion.blood, so that whoever is about to give an
// order can be told first what will come of it.
import { ask, bookLink, points } from "./ayuda.js";
import { less, more } from "./cuenta.js";
import { start } from "./motor.js";
import { herdSlots } from "./establo.js";
import { saltingOf, slotsOf } from "./generos.js";
import { zeal } from "./lealtad.js";
import { chill, hearth } from "./lena.js";
import { manned } from "./minas.js";
import { claimed } from "./obras.js";
import { DRESSED, KEPT, waresFrom } from "../../reglas/generos.js";
import { OUTER } from "../../reglas/lugares.js";
import { finery, giftOf } from "../../reglas/mayores.js";
import { street } from "../../reglas/negocios.js";
import { armOf, forNothing, isMilitia } from "./unidades.js";
import { placesOf } from "./tierra.js";

const HOUSES = 6,
  HOME = 0,
  STORE = 5,
  FOOD = 0,
  WOOD = 1,
  GOLD = 2,
  HIDES = 4,
  CART = 5,
  LANCER = 2;
/** Numbers that a settlement takes in the memory of the rules. */
export const LIFE = 200;
const FIVE = [0, 1, 2, 3, 4];
/** The groups of age and sex, as the rules count them: the women first in each
 * pair. After them comes the part of a person each is owed. */
const GROUPS = 10,
  YOUNG = 4,
  LADS = 5,
  WOMEN = 6,
  MEN = 7;
const AGES = ["0 a 9", "10 a 13", "14 a 17", "18 a 49", "50 y más"];
const sum = (list) => list.reduce((a, b) => a + b, 0);
const NOBODY = [0, 0, 0, 0, 0];
/** Levels of the works that give each of the goods. */
const crops = (t, levels = t.levels) =>
  FIVE.map((r) => sum(placesOf(r, t.land).map((n) => levels[n])));

/** Those of the works in the outskirts, which ask for fewer peons. */
const beyond = (levels) => sum(OUTER.map((n) => levels[n] ?? 0));

/** The villagers of each group. */
export const folkOf = (t) => t.folk.slice(0, GROUPS);
/** Soldiers of a place, wherever they are. They are counted among its men. */
const soldiers = (t) => t.mouths - (t.wagons ?? 0);
/** Those of them who are in bed. They are not at anybody's orders until then. */
const abed = (t) => sum((t.beds ?? []).map((b) => b.n));
/** Neighbours in bed, and when the last of them goes back to work. */
function mending(t) {
  const beds = (t.beds ?? []).filter((b) => b.folk);
  return {
    hurt: sum(beds.map((b) => b.folk)),
    until: Math.max(0, ...beds.map((b) => b.until)),
  };
}
/** For how many days a town is told of the neighbours who died for it. */
const MOURNED = 7;
/** How many died defending a town these days, from what its reports say. */
const mourned = (t, reports, now) =>
  sum(
    reports
      .filter(
        (r) =>
          r.kind === "batalla" &&
          r.side === 1 &&
          r.x === t.x &&
          r.y === t.y &&
          r.at > now - MOURNED * 864e5,
      )
      .map((r) => r.militia?.dead ?? 0),
  );
/** Men who are missing for the people there are, soldiers included. Growing
 * never leaves a gap: only a war does, and it closes little by little. */
export const fallen = (rule, t) =>
  Math.max(
    0,
    Math.floor(rule(125, MEN, t.people + t.mouths) - t.folk[MEN] - soldiers(t)),
  );

/** Makes the sums of a settlement as it is now, or as it would be with other
 * `hands`, with `recruits` of each kind [lancers, riflemen, riders, carts], who
 * are men unless they are `lads`, and with those who are still in `training`
 * already at their posts. With `wait` it also lets up to so many hours go by, as
 * the server would, until all the peons are there, and with `mend`, until there
 * are as many men as is usual. */
export function ledger(module) {
  const { memory, live, rule } = start(module),
    page = memory.grow(1) * 65_536;
  return (
    t,
    {
      hands,
      lads = false,
      mend = 0,
      plain = 0,
      recruits = [0, 0, 0, 0],
      saddles = recruits[2],
      training = false,
      unpaid = 0,
      wait = 0,
    } = {},
  ) => {
    const saved = (k) => rule(87, armOf(k)) - rule(685, k);
    const queued = [0, 0, 0, 0];
    if (training)
      for (const j of t.jobs)
        if (j.kind === "tropa") queued[armOf(j.what) - 2] += j.qty;
    const extra = recruits.map((n, i) => n + queued[i]);
    const from = lads ? LADS : MEN;
    const folk = t.folk.map((n, g) =>
      g < GROUPS
        ? n -
          recruits[3] * rule(127, g, 0, 0, 0, 0) -
          (g === from ? sum(recruits.slice(0, 3)) : 0)
        : n,
    );
    const people = sum(folk.slice(0, GROUPS));
    const a = new Float64Array(memory.buffer, page, LIFE);
    a.fill(0);
    a.set([
      ...t.gives,
      ...crops(t, manned(t)),
      ...(hands ?? t.hands),
      ...t.res,
      t.meat,
      t.sky,
      t.room,
      rule(4, t.levels[STORE], 0, 0, 0, 0),
      people,
      t.mouths + sum(recruits),
      ...t.troops.slice(0, 3).map((n, i) => n + extra[i]),
      t.rations + extra[3] * rule(7, CART, 0, 0, 0, 0),
      t.wages,
    ]);
    a[35] = (t.wagons ?? 0) + recruits[3];
    a[36] = sum(t.draw ?? []);
    a[37] = beyond(manned(t));
    // The militia is not paid, and neither are those who are about to join it.
    a[39] =
      forNothing(rule, t.troops) +
      unpaid +
      (training
        ? t.jobs.reduce(
            (n, j) => n + (j.kind === "tropa" ? j.qty * saved(j.what) : 0),
            0,
          )
        : 0);
    a.set(folk, 64);
    // Every new rider takes a horse out of the herd.
    a.set(herdSlots(rule, t, saddles), 96);
    a.set(t.fire ?? [0, 0], 120);
    a.set(
      street(
        { levels: t.levels, shops: t.shops ?? [] },
        t.traffic ?? 0,
        finery((op, x, y, z) => rule(op, x, y, z, 0, 0), t),
        saltingOf(rule, t),
      ),
      128,
    );
    if (t.loyalty) a.set(t.loyalty.slots, 144);
    a.set(slotsOf(rule, t), KEPT);
    // `plain` are the recruits who come with their own clothes, as the militia.
    a[DRESSED] -=
      plain +
      (training
        ? sum(
            t.jobs.map((j) =>
              j.kind === "tropa" && isMilitia(rule, j.what) ? j.qty : 0,
            ),
          )
        : 0);
    live(page, LIFE);
    const needed = a[55],
      at = [...a.slice(50, 55)],
      // Whoever looks after a shop, or after the craft, is not in the country.
      posted = () => (a[128] + a[181]) * rule(307, 0, 0, 0, 0, 0) * a[140],
      clerks = posted(),
      left = a[84] - clerks;
    const result = {
      people,
      /** What comes in, and what is left after eating and paying. */
      gross: [...a.slice(40, 45)],
      net: [...a.slice(45, 50)],
      /** Hired hands that are working, for each of the goods. */
      hands: at,
      needed,
      /** Villagers who are old enough to work, and not too old. */
      able: a[84],
      covered: Math.min(left, needed),
      /** Those of them with nothing to do. */
      idle: Math.max(0, left - needed - sum(at)),
      /** Part of the harvest that is left when hands or wages are missing. */
      share: a[85],
      /** What loyalty leaves of it, or adds. */
      zeal: zeal(rule, t),
      /** Part of the peons who are paid. */
      honest: a[87],
      // What a place without roots needs is told apart.
      eaten: {
        people: a[56],
        troops: a[57] - (t.raiz?.needs ?? 0),
        camp: t.raiz?.needs ?? 0,
        animals: a[108],
      },
      /** Part of the animals without grass that have something to eat. */
      sated: a[109],
      /** Firewood, and the part of it that is missing, from 0 to 1. */
      burnt: a[123],
      cold: a[124],
      paid: { hands: a[58], troops: a[59], peons: a[86] },
      /** What everybody leaves in shops and taxes. */
      duties: a[88],
      /** The shops: their people, the gold they leave, and what they buy. */
      clerks,
      shops: { gold: a[137], [FOOD]: a[138], [HIDES]: a[139] },
      wares: waresFrom(a),
    };
    /** Hours until something is no longer short, at most so many. */
    const until = (short, most) => {
      let hours = 0;
      while (short() && hours < most) {
        // One hour in which nobody leaves: this is only about who comes.
        a[31] = 1;
        a[33] = 2;
        live(page, LIFE);
        hours++;
      }
      return short() ? Infinity : hours;
    };
    if (wait) result.wait = until(() => a[84] - posted() < a[55], wait);
    if (mend)
      result.mend = until(
        () =>
          fallen(rule, {
            folk: a.subarray(64, 64 + GROUPS),
            mouths: t.mouths,
            people: a[24],
            wagons: t.wagons,
          }) > 0,
        mend,
      );
    return result;
  };
}
/** How many people would fit with a work at another level. */
export function roomAt(rule, t, site, level) {
  const levels = t.levels.with(site, level);
  return (
    rule(82, levels[HOUSES], levels[HOME], sum(crops(t, levels))) +
    giftOf(rule, t, HOUSES)
  );
}
/** Part of the harvest that reaches the store, with the works as they are or
 * with others: whatever a work gives, the peons who are missing take from it, and
 * loyalty takes or adds. */
export function reaped(sums, t, levels = t.levels) {
  const { share, zeal: will } = sums({ ...t, levels }, { hands: NOBODY });
  return share * will;
}
/** The peons that the works need, with their levels as they are or with others:
 * how many are missing, or how many villagers are left once they are all there. */
export function brigade(sums, t, levels = t.levels) {
  const s = sums({ ...t, levels }, { hands: NOBODY }),
    left = s.able - s.clerks - s.needed;
  return {
    left: Math.max(0, Math.floor(left + 1e-6)),
    missing: Math.max(0, Math.ceil(-left - 1e-6)),
    needed: s.needed,
    share: s.share,
  };
}
/** Whether the town would not have the peons it needs even when full. */
export function cramped(rule, t, sums) {
  const s = sums(t),
    adults = (g) => rule(125, g, t.room);
  const full =
    adults(YOUNG) +
    adults(LADS) +
    adults(WOMEN) +
    Math.max(0, adults(MEN) - soldiers(t));
  return s.needed + s.clerks > Math.max(full, s.able);
}
/** Hours until the peons who are missing are there, which are endless if they
 * are not in ten days. Men take much longer than families, so the rules
 * themselves tell it, hour by hour. */
export const relief = (t, sums) => sums(t, { wait: 240 }).wait;
/** Hours until there are as many men as is usual, which are endless if it takes
 * more than two months. */
export const mended = (t, sums) => sums(t, { mend: 1440 }).mend;
/** Peons that the works of a good need. */
export function peonsFor(rule, t, good) {
  const levels = manned(t),
    there = placesOf(good, t.land).filter((n) => OUTER.includes(n));
  return rule(
    124,
    crops(t, levels)[good],
    sum(there.map((n) => levels[n] ?? 0)),
  );
}
/** Hired hands that fit in the works of a good. */
export const jobsFor = (rule, t, good) => rule(84, crops(t, manned(t))[good]);
/** How many of a kind can be recruited: soldiers from among the men, and carts
 * from among the families. */
export const recruitable = (rule, t, kind) =>
  kind === CART
    ? Math.min(
        ...folkOf(t).flatMap((n, g) =>
          rule(127, g) ? [Math.floor(n / rule(127, g))] : [],
        ),
      )
    : t.folk[MEN];
/** Boys who could be called to the war, and only when no men are left. */
export const callable = (t) => (t.folk[MEN] ? 0 : t.folk[LADS]);
/** What the buttons of the levy do. It gives the order to send, and only when
 * somebody asked for it in this town and then confirmed it: the second half of a
 * double tap on the first button does not count. */
export function callUp(button, { draft, least, taps = 1, town }) {
  if (button.do === "leva")
    return draft.sure === town && taps < 2
      ? {
          op: "entrenar",
          town,
          what: LANCER,
          count: Number(button.count),
          leva: least,
          segura: true,
        }
      : undefined;
  draft.sure = button.do === "llamar" ? town : undefined;
}
/** What makes people come, and how much each thing adds to the usual pace or
 * takes from it: the Church, a chapel, the nations, the cities, the bread to
 * spare, the soldiers at home, the want of firewood and a Guaraní town. */
export function draws(rule, t, sums) {
  const [church = 0, chapel = 0, nations = 0, cities = 0, mission = 0] =
    t.draw ?? [];
  return [
    ...[church, chapel, nations, cities],
    rule(
      134,
      4,
      sums.net[FOOD],
      sums.eaten.people + sums.eaten.troops + sums.eaten.camp,
    ),
    rule(134, 5, sum(t.troops.slice(0, 3)), t.people),
    chill(rule, sums),
    mission,
  ];
}
/** People who come to live in an hour, and children who are born: nobody if
 * there is no room, or nothing for them to eat. Families only come while some of
 * them are missing. The men and boys the war took come back little by little, as
 * `settle_in` does in the rules, and `only` tells which when nobody else is
 * missing. */
export function arriving(rule, t, sums) {
  if (t.res[FOOD] <= 0 && sums.net[FOOD] < 0)
    return { come: 0, born: 0, only: [] };
  const bread = Math.max(
    sums.needed - sums.able,
    Math.floor(sums.net[FOOD] / rule(88) + 1e-6),
  );
  const most = Math.max(0, Math.min(bread, t.room - t.people - t.mouths)),
    usually = rule(83, t.room, sum(draws(rule, t, sums))),
    // To a town that is not loyal only some of them come.
    more = Math.min(
      usually * (t.loyalty ? rule(503, t.loyalty.value) : 1),
      most,
    );
  const usual = t.folk.slice(0, GROUPS).map((_, g) => rule(125, g, t.room)),
    lack = usual.map((n, g) =>
      Math.max(0, n - t.folk[g] - (g === MEN ? soldiers(t) : 0)),
    );
  const places = sum(lack) - lack[MEN] - lack[LADS],
    normal = (g) => rule(125, g, 1000) / 1000,
    families = Math.min(more, places / (1 - normal(MEN) - normal(LADS)));
  const back = [MEN, LADS].map((g) =>
    Math.min(lack[g], families * normal(g) + usual[g] * rule(133)),
  );
  const cradles = [0, 1].some((g) => t.folk[g] < rule(125, g, t.room));
  return {
    come: Math.min(more, places + sum(back)),
    only: places ? [] : [MEN, LADS].filter((g) => lack[g]),
    born: cradles
      ? Math.min(
          rule(135, t.folk[WOMEN]) * (1 + chill(rule, sums)),
          most - more,
        )
      : 0,
  };
}
/** What is being spent faster than it comes in, and the hours it will last. */
export const shortages = (sums, stock) =>
  [FOOD, GOLD].flatMap((good) =>
    sums.net[good] < -0.01
      ? [{ good, hours: Math.max(0, stock[good]) / -sums.net[good] }]
      : [],
  );

/** The panels about the people. They know the board through what they are given. */
export function household({
  day,
  draft,
  fmt,
  goods,
  has,
  heart,
  icon,
  now,
  plague,
  pace,
  plural,
  rule,
  safe,
  span,
  state,
  sums,
  tile,
  wares,
  clockTag,
  works,
}) {
  const fire = hearth({
    clockTag,
    day,
    fmt,
    goods,
    now,
    pace,
    rule,
    safe,
    span,
    sums,
    tile,
  });
  /** An amount each real hour, with its sign. */
  const each = (n) => fmt(Math.round(Math.abs(n) * pace()));
  const signed = (n) => `${n * pace() < -0.5 ? "−" : "+"}${each(n)}`;
  const row = (name, value, note = "") =>
    `<div class="step"><span>${name}${note ? `<small>${note}</small>` : ""}</span><b>${value}</b></div>`;
  /** Whether nothing but another level of the houses would bring the peons. */
  const packed = (t) =>
    t.levels[HOUSES] < 10 &&
    !claimed(t).includes(HOUSES) &&
    cramped(rule(), t, sums());
  /** How long the peons who are missing take, in words, if they are coming. */
  const coming = (t) => {
    const hours = Math.ceil(relief(t, sums()) / pace());
    return !hours || hours >= 1000 ? "" : lapse(hours);
  };
  const lapse = (hours) =>
    hours === 1
      ? "una hora"
      : hours < 48
        ? `unas ${hours} horas`
        : `unos ${Math.round(hours / 24)} días`;
  /** When there will be enough peons, or what it takes. */
  const until = (t) => {
    if (packed(t))
      return "<p>Aunque se llene el pueblo, no alcanzan: hacen falta más casas.</p>";
    // While nobody can come, the panel tells why by itself.
    if (t.barred > now()) return "";
    const time = coming(t);
    return time
      ? `<p>Con la gente que llega, se completan en ${time}.</p>`
      : "";
  };
  const lacking = (t, s) => {
    const n = Math.ceil(s.needed - s.covered),
      why = [
        n > 0 && (n === 1 ? "Falta un peón" : `Faltan ${fmt(n)} peones`),
        s.honest < 0.995 &&
          "No hay oro para todos los peones, y el que no cobra trabaja a media fuerza",
      ].filter(Boolean);
    return why.length
      ? `<p class="why">${why.join(". ")}: todo el pueblo rinde un ${Math.round((1 - s.share) * 100)} % menos.</p>${n > 0 ? until(t) : ""}`
      : "";
  };
  const missing = (t) => brigade(sums(), t).missing;
  /** What to do first when peons are missing: a place to go and why. Nothing if
   * they are on their way. */
  function counsel(t) {
    const n = missing(t),
      many = n === 1 ? "Falta un peón" : `Faltan ${fmt(n)} peones`;
    return n && packed(t)
      ? [
          HOUSES,
          `${many} y todo el pueblo rinde menos. ${t.levels[HOUSES] ? "Ampliá las casas" : "Hacé casas"} para que venga más gente.`,
        ]
      : undefined;
  }
  /** Before another level of a work: the peons it asks for, and who is there.
   * Both are the levels once everything that was ordered is done. */
  function asks(t, before, after) {
    const a = brigade(sums(), t, before),
      b = brigade(sums(), t, after),
      more = b.needed - a.needed;
    if (more <= 0) return "";
    const what = `Pide ${plural(more, "peón", "peones")} más`,
      idle = Math.max(0, a.left - sum(t.hands));
    if (b.missing)
      return `<p class="why">${what} y ${
        a.missing
          ? `ya ${a.missing === 1 ? "falta uno" : `faltan ${fmt(a.missing)}`}`
          : a.left
            ? `solo te ${a.left === 1 ? "sobra uno" : `sobran ${fmt(a.left)}`}`
            : "no te sobra nadie"
      }: todo el pueblo va a rendir un ${Math.max(1, Math.round((1 - b.share) * 100))} % menos.</p>`;
    return `<p>${what}: ${
      idle >= more
        ? `te sobran ${fmt(idle)}`
        : `${plural(Math.ceil(more - idle), "conchabado deja", "conchabados dejan")} su trabajo`
    }.</p>`;
  }
  /** Until when nobody leaves for lack of pay, or dies of hunger. */
  const calm = (t) => Math.max(t.calm, state().shield);
  const ending = (t, good, empty) => {
    const then = good
      ? "paran los conchabados, los peones trabajan a media fuerza y la tropa se va yendo"
      : t.raiz?.at
        ? "la gente se va volviendo al pueblo del que vino"
        : "la gente empieza a morir de hambre y la tropa se va yendo";
    return calm(t) > now()
      ? `Hasta dentro de ${clockTag(calm(t))} nadie se va ni pasa hambre. Después, si no queda, ${then}.`
      : `${empty ? "Por eso" : "Cuando no quede,"} ${then}.`;
  };

  /** Why nobody comes for a while. The server keeps until when, but not whether
   * it was a levy or an expedition, so nobody is told that they made a levy: only
   * when it lasts longer than any of them is it known. */
  function shut(t) {
    const until = clockTag(t.barred);
    if (plague?.(t))
      return `Por la epidemia no viene nadie hasta dentro de ${until}.`;
    if (((t.barred - now()) / 3.6e6) * pace() > rule()(128))
      return `Porque mandaste gente a fundar, no viene nadie a vivir hasta dentro de ${until}.`;
    return `No viene nadie a vivir hasta dentro de ${until}. Pasa después de mandar gente a fundar un pueblo, y también después de llamar a los muchachos a la guerra. Si no confirmaste una leva, es por la fundación.`;
  }
  const growth = (t, s) => {
    const hour = arriving(rule(), t, s),
      n = hour.come * pace(),
      born = hour.born * pace();
    if (t.barred > now()) return shut(t);
    if (t.people + t.mouths >= t.room)
      return "Está lleno. Para que venga más gente, ampliá las casas.";
    if (n && hour.only.length) {
      const who = hour.only.map((g) => (g === MEN ? "hombres" : "muchachos")),
        many = Math.max(1, Math.round(n * 24));
      return `Solo faltan ${who.join(" y ")}, y llegan de a poco: ${many === 1 ? "uno" : `unos ${fmt(many)}`} por día, mientras haya lugar y comida.`;
    }
    const many = Math.max(1, Math.round(n));
    return n
      ? `${many === 1 ? "Llega una persona" : `Llegan ${fmt(many)} personas`} por hora${born ? ` y ${births(born)}` : ""}, mientras haya lugar y comida.${heart?.few(t) ?? ""}`
      : "No viene nadie más: no alcanza el alimento.";
  };
  /** Children, by the hour or, where there are few women, by the day. */
  const births = (n) => {
    const day = n < 1,
      many = Math.round(day ? n * 24 : n);
    return `${many === 1 ? "nace un chico" : `nacen ${fmt(many)} chicos`}${day ? " por día" : ""}`;
  };
  /** What brings people, or keeps them away, and what to do about it. */
  function calling(t, s) {
    // Rounded one by one, so what is seen adds up.
    const all = draws(rule(), t, s).map((n) => Math.round(n * 100)),
      total = sum(all),
      sign = (n) => (n ? `${n < 0 ? "−" : "+"}${Math.abs(n)} %` : "0 %");
    const rows = [
      [4, "Alimento de sobra", "Que entre bastante más de lo que se come."],
      [5, "Tropa en el pueblo", "Soldados que lo cuiden, sin salir de ahí."],
      [
        3,
        "Tu nombre en las ciudades",
        "Comerciá con ellas y ayudalas. Atacarlas espanta.",
      ],
      [
        0,
        "Trato con la Iglesia",
        "Visitas y limosnas. La leva de muchachos lo baja.",
      ],
      [1, "Capilla", "Dale un terreno a la Iglesia cuando te lo pida."],
      [
        2,
        "Pueblos originarios",
        "Regalos y tratados. Pelear con ellos espanta.",
      ],
      ...(t.region
        ? [
            [
              7,
              "Misión cercana",
              `Un pueblo guaraní de misión a menos de ${rule()(654, 1)} leguas. Su gente se muda a los pueblos de alrededor.`,
            ],
          ]
        : []),
      ...(all[6] ? [[6, "Falta de leña", "Pasa cuando haya madera."]] : []),
    ];
    return `<div class="draws"><div class="step total"><span>Qué trae gente<small>${total ? `Hoy crece ${total < 0 ? "más lento" : "más rápido"} de lo normal.` : "Hoy crece al ritmo normal."}</small></span><b class="${total < 0 ? "less" : total ? "more" : ""}">${sign(total)}</b></div>
      ${rows
        .map(([k, name, how]) => {
          const n = all[k];
          return `<div class="step"><span>${name}<small>${how}</small></span><b class="${n < 0 ? "less" : n ? "more" : ""}">${sign(n)}</b></div>`;
        })
        .join("")}
      <p>También nacen chicos: cuantas más mujeres de 18 a 49 haya, más nacen. Y las casas dan lugar: un pueblo más grande crece más rápido.</p></div>`;
  }
  /** Why a town grows, what brings more people and what stops them. */
  function why(t) {
    const all = rule(),
      top = (...a) => `${Math.round(all(134, ...a) * 100)} %`,
      hours = all(128) / pace();
    return ask(
      "¿Por qué crece la población?",
      `<p>Llega gente sola, a toda hora, hasta llenar el lugar que hay. Con lugar para ${fmt(t.room)}, el ritmo normal es de ${fmt(all(83, t.room, 0) * pace())} por hora.</p>
      ${points([
        [
          "Más lugar",
          "Es lo que más pesa: entran más personas y llegan más rápido. Lo dan sobre todo las casas, y también la comandancia y las obras del campo.",
        ],
        [
          "Alimento",
          "Vienen mientras lo que sobra por hora alcance para darles de comer. Si faltan peones, esos vienen igual.",
        ],
        [
          "Lo que apura la llegada",
          `Alimento de sobra, hasta ${top(4, 1, 1)} más. Tropa en el pueblo, hasta ${top(5, 1, 1)}: el tope es un soldado cada cinco habitantes. Una capilla, ${top(1, 1)}.`,
        ],
        [
          "Lo que apura o frena",
          `Tu nombre en las ciudades, hasta ${top(3, 100)} más o menos. El trato con la Iglesia y con los pueblos originarios, hasta ${top(0, 100)} cada uno. Si falta leña, llega hasta un ${Math.round(all(384) * 100)} % menos.`,
        ],
        [
          "Lo que la corta",
          `No viene nadie si el pueblo está lleno, si no queda alimento, ni en una epidemia. Tampoco por ${plural(hours, "hora", "horas")} después de llamar a los muchachos, ni por un tiempo si mandaste gente a fundar.`,
        ],
        [
          "Por qué baja",
          "Salen vecinos cuando reclutás tropa o mandás a fundar. Y con hambre, mueren.",
        ],
      ])}`,
      { key: "crece", draft: draft?.(), page: "gente" },
    );
  }
  /** The men of a town who are soldiers, with the wounded apart. */
  function serving(t) {
    const hurt = abed(t),
      armed = soldiers(t) - hurt;
    return [
      (armed || !hurt) && `${fmt(armed)} en la tropa`,
      hurt && plural(hurt, "herido", "heridos"),
    ]
      .filter(Boolean)
      .join(" y ");
  }
  /** Why there is nobody to recruit. */
  const nobody = (t) =>
    `No quedan hombres para reclutar. ${fallen(rule(), t) ? "Los que mueren en una batalla se reponen de a poco." : "Con más casas viene más gente."}`;
  /** Where the men are who are not at home, and why some are missing though the
   * place is as full as before. */
  function absent(t) {
    const hurt = abed(t),
      armed = soldiers(t) - hurt,
      gone = fallen(rule(), t);
    const key = [
      armed &&
        `${fmt(armed)} ${armed === 1 ? "está" : "están"} en la tropa, también en camino o entrenando.`,
      hurt &&
        `${fmt(hurt)} ${hurt === 1 ? "está herido y se está" : "están heridos y se están"} curando.`,
    ].filter(Boolean);
    return `${key.length ? `<p class="key"><i class="men armed"></i>${key.join(" ")}</p>` : ""}${gone ? recovering(t, gone) : ""}`;
  }
  /** What the men of a town are measured against after a war, why they take so
   * long to come back and until when. */
  function recovering(t, gone) {
    const s = sums()(t),
      here = t.folk[MEN] + soldiers(t),
      barred = Math.max(0, (t.barred - now()) / 3.6e6),
      starved = t.res[FOOD] <= 0 && s.net[FOOD] < 0,
      hours = Math.ceil(barred + mended(t, sums()) / pace());
    const reason = barred
      ? `Hoy no se reponen: no viene nadie hasta dentro de ${clockTag(t.barred)}.`
      : starved
        ? "Hoy no se reponen porque no queda alimento."
        : t.people + t.mouths >= t.room
          ? "Hoy van lento porque el pueblo está lleno: cada hombre ocupa el lugar de otro vecino."
          : arriving(rule(), t, s).come
            ? "Hoy van lento porque las familias que llegan son de todas las edades, y hombres solos vienen pocos."
            : "Hoy van lento porque no sobra alimento para más gente.";
    const time = starved
      ? "Cuando haya, vuelven de a poco."
      : hours < Infinity
        ? `Si no hay más bajas, se completan en ${lapse(hours)}.`
        : "A este ritmo, van a tardar más de dos meses.";
    return `<section class="verdict"><h3>El pueblo se repone de las bajas</h3>
      <p>Sin las bajas, entre ${fmt(t.people + t.mouths)} habitantes habría unos ${fmt(here + gone)} hombres de 18 a 49 años. Hay ${fmt(here)}, contando la tropa: ${gone === 1 ? "falta uno" : `faltan ${fmt(gone)}`}.</p>
      <p>${reason} ${time}</p></section>`;
  }
  /** The neighbours who fell for their town: it is why there are fewer people at
   * work, though nobody was recruited. */
  function defenders(t) {
    const { hurt, until } = mending(t),
      dead = mourned(t, state().reports ?? [], now());
    if (!(dead || hurt)) return "";
    const died =
      dead &&
      `En los últimos ${MOURNED} días ${dead === 1 ? "murió uno" : `murieron ${fmt(dead)}`}: ya no ${dead === 1 ? "cuenta" : "cuentan"} entre los habitantes.`;
    const lying =
      hurt &&
      `${plural(hurt, "está herido y no trabaja: vuelve", "están heridos y no trabajan: vuelven todos")} en ${clockTag(until)}.`;
    return `<section class="verdict"><h3>Cayeron vecinos defendiendo el pueblo</h3><p>Salieron con las lanzas de la herrería. ${[died, lying].filter(Boolean).join(" ")}</p></section>`;
  }
  /** Everybody by age, the women on one side and the men on the other. It is a
   * table with a bar behind each number, so it can also be read aloud. */
  function pyramid(t) {
    const folk = folkOf(t),
      armed = soldiers(t),
      most = Math.max(1, ...folk.with(MEN, folk[MEN] + armed));
    const bar = (n, look) =>
      n ? `<i class="${look}" style="width:${(n / most) * 100}%"></i>` : "";
    const rows = AGES.map((age, n) => {
      const [women, men] = [folk[n * 2], folk[n * 2 + 1]],
        away = n * 2 + 1 === MEN ? armed : 0;
      return `<tr><td><b>${fmt(women)}</b><span>${bar(women, "women")}</span></td><th scope="row">${age}</th><td><span>${bar(men, "men")}${bar(away, "men armed")}</span><b>${fmt(men + away)}</b>${away ? `<em>, ${serving(t)}</em>` : ""}</td></tr>`;
    }).reverse();
    return `<table class="pyramid"><caption>Cuántas personas hay de cada edad</caption>
      <thead><tr><th scope="col">Mujeres</th><th scope="col">Años</th><th scope="col">Hombres</th></tr></thead><tbody>${rows.join("")}</tbody></table>
      ${absent(t)}`;
  }
  /** Who can work, in words. */
  function able(t) {
    const [girls, lads, women, men] = folkOf(t).slice(YOUNG, MEN + 1),
      young = girls + lads;
    const all = [
      women && plural(women, "mujer", "mujeres"),
      men && plural(men, "hombre", "hombres"),
      young && `${fmt(young)} de 14 a 17 años`,
    ].filter(Boolean);
    const missing = men < rule()(125, MEN, t.people + t.mouths) / 3;
    return all.length
      ? `Pueden trabajar ${all.length > 1 ? `${all.slice(0, -1).join(", ")} y ${all.at(-1)}` : all[0]}.${missing && women ? " Con tantos hombres en la guerra, las mujeres sostienen el campo y el pueblo." : ""}`
      : "No queda nadie en edad de trabajar.";
  }
  /** The first thing to know about the people: whether anybody is missing, and
   * the one thing to do about it. What the button opens comes after it. */
  function verdict(t, s) {
    const n = Math.ceil(s.needed - s.covered - 1e-6),
      less = `todo el pueblo rinde un ${Math.max(1, Math.round((1 - s.share) * 100))} % menos`,
      spend = (good) =>
        `<button class="quiet" data-good="${good}">Ver en qué se gasta</button>`;
    const say = (title, what, button = "", look = "") =>
      `<section class="verdict ${look}"><h3>${title}</h3><p>${what}</p>${button}</section>`;
    if (n > 0) {
      const short = (what, button) =>
        say(
          n === 1 ? "Falta un peón" : `Faltan ${fmt(n)} peones`,
          `Por eso ${less}. ${what}`,
          button,
          "short",
        );
      if (packed(t))
        return short(
          `${t.levels[HOUSES] ? "Ampliá las casas" : "Hacé casas"}: con las que hay, aunque se llene el pueblo no alcanzan.`,
          roomier(t),
        );
      if (t.barred > now()) return short(growth(t, s));
      if (t.res[FOOD] <= 0 && s.net[FOOD] < 0)
        return short(
          "No viene nadie porque no queda alimento: eso es lo primero que hay que arreglar.",
          spend(FOOD),
        );
      const time = coming(t);
      if (time)
        return short(
          `No tenés que hacer nada: con la gente que llega, se completan en ${time}.`,
        );
      if (claimed(t).includes(HOUSES) && cramped(rule(), t, sums()))
        return short(
          "Ya mandaste a hacer más casas: cuando estén, viene más gente.",
        );
      // Soldiers go back to work as soon as they are dismissed.
      return sum(t.troops.slice(0, 3)) && t.levels[7]
        ? short(
            "La gente llega muy de a poco. Lo más rápido es licenciar tropa: vuelve a trabajar.",
            '<button class="quiet" data-site="7">Ir al cuartel</button>',
          )
        : short(
            "La gente va a tardar en llegar. Mientras tanto, no amplíes obras.",
          );
    }
    if (s.honest < 0.995)
      return say(
        "No hay oro para los peones",
        `Están todos, pero el que no cobra trabaja a media fuerza: ${less}.`,
        spend(GOLD),
        "short",
      );
    const idle = Math.floor(s.idle + 1e-6),
      good = FIVE.find((r) => jobsFor(rule(), t, r) > t.hands[r]);
    if (!idle)
      return say(
        "Está todo cubierto",
        "Trabajan todos los que pueden, y no sobra nadie. Cada obra que amplíes pide más peones.",
      );
    return say(
      "Está todo cubierto",
      `Y ${idle === 1 ? "sobra una persona" : `sobran ${fmt(idle)} personas`}: podés ampliar obras${good === undefined ? "" : ", conchabar gente para que una rinda más"} o reclutar soldados.`,
      good === undefined
        ? ""
        : `<button class="quiet" data-site="${placesOf(good, t.land).find((k) => t.levels[k])}">Conchabar gente para ${works[good].the}</button>`,
    );
  }
  function census(t) {
    const s = sums()(t),
      young = sum(folkOf(t).slice(0, YOUNG)),
      first = verdict(t, s),
      // It is told once: with the peons who are missing, or by itself.
      closed = t.barred > now(),
      told = closed && first.includes(shut(t));
    return `<header>${tile("casa")}<div><h2>La gente${bookLink("gente")}</h2><small>${plural(t.people + t.mouths, "habitante", "habitantes")} en ${safe(t.name)}. Hay lugar para ${fmt(t.room)}.</small></div></header>
      ${first}
      ${defenders(t)}
      ${heart?.section(t) ?? ""}
      ${closed && !told ? `<section class="verdict short"><h3>Por ahora no viene gente</h3><p>${shut(t)}</p></section>` : ""}
      <section><h3>Trabajan ${fmt(s.covered + s.clerks + sum(s.hands))}</h3>
      ${row("Peones", `${fmt(s.covered)} de ${fmt(s.needed)}`, "Cuidan las obras.")}
      ${row("Conchabados", fmt(sum(s.hands)), "A sueldo, para que una obra rinda más.")}
      ${s.clerks >= 1 ? row("Dependientes", fmt(s.clerks), "Atienden los negocios.") : ""}
      ${row("Sin tarea", fmt(s.idle))}
      <p>${able(t)}</p></section>
      <section><h3>Crece</h3><p>${closed ? "Por ahora no viene nadie. Arriba dice por qué y hasta cuándo." : growth(t, s)}</p>${why(t)}${calling(t, s)}${first.includes("houses") ? "" : roomier(t)}</section>
      ${pyramid(t)}
      <section><h3>Comen por hora</h3>
      <button class="line" data-good="${FOOD}">${tile(goods[FOOD])}<span>El pueblo${young ? "<small>Hasta los 13 años, media ración</small>" : ""}</span><b>${each(s.eaten.people)}</b></button>
      ${s.eaten.troops ? row("La tropa", each(s.eaten.troops)) : ""}
      ${s.eaten.animals ? row("Los animales", each(s.eaten.animals), "Los que no tienen pasto.") : ""}
      ${s.eaten.camp ? row("Echar raíces", each(s.eaten.camp), "Hasta que se sostenga solo") : ""}</section>
      ${fire.section(t)}
      <section><h3>Cobran por hora</h3>
      <button class="line" data-good="${GOLD}">${tile(goods[GOLD])}<span>Los peones</span><b>${each(s.paid.peons)}</b></button>
      ${s.paid.hands ? row("Los conchabados", each(s.paid.hands)) : ""}
      ${s.paid.troops ? row("La tropa", each(s.paid.troops)) : ""}</section>`;
  }
  /** Everything that comes in and goes out of a good. */
  function account(t, r) {
    const s = sums()(t),
      bare = sums()(t, { hands: [0, 0, 0, 0, 0] }),
      limit = rule()(4, t.levels[STORE]),
      kept = has(t, r),
      net = s.net[r];
    const out = [
      ...(r === WOOD ? [["Leña del pueblo", s.burnt]] : []),
      ...(r === HIDES ? [["Compra la curtiembre", s.shops[HIDES]]] : []),
      ...(r === FOOD
        ? [
            ["Come el pueblo", s.eaten.people],
            ["Come la tropa", s.eaten.troops],
            ["Compra el saladero", s.shops[FOOD]],
            ["Comen los animales", s.eaten.animals],
            ["Para echar raíces", s.eaten.camp],
          ]
        : []),
      ...(r === GOLD
        ? [
            ["Cobran los peones", s.paid.peons],
            ["Cobran los conchabados", s.paid.hands],
            ["Cobra la tropa", s.paid.troops],
          ]
        : []),
    ].filter(([, n]) => n * pace() >= 0.5);
    const more = (s.gross[r] - bare.gross[r]) / s.zeal,
      // What loyalty adds to all that, or takes from it.
      will = s.gross[r] * (1 - 1 / s.zeal),
      site = placesOf(r, t.land).find((n) => t.levels[n]);
    const wanted = sum(t.hands),
      working = sum(s.hands);
    return `<header>${tile(goods[r])}<div><h2>${wares[r]}</h2><small>${fmt(kept)} en el galpón, entran ${fmt(limit)}.</small></div></header>
      ${row("Dan las obras", signed(bare.gross[r] / s.zeal))}
      ${more * pace() >= 0.5 ? row("Suman los conchabados", signed(more)) : ""}
      ${Math.abs(will) * pace() >= 0.5 ? row(`Lealtad ${fmt(Math.round(t.loyalty.value))}`, signed(will), will < 0 ? "La gente trabaja con pocas ganas." : "La gente trabaja con más ganas.") : ""}
      ${r === GOLD && s.duties * pace() >= 0.5 ? row("Compras e impuestos", signed(s.duties), "Lo que deja la gente del pueblo.") : ""}
      ${r === GOLD && s.shops.gold * pace() >= 0.5 ? row("Los negocios", signed(s.shops.gold), "Lo que dejan, ya pagados sus dependientes.") : ""}
      ${out.map(([name, n]) => row(name, signed(-n))).join("")}
      <div class="step total"><span>Queda por hora<small>${signed(net * 24)} por día</small></span><b>${signed(net)}</b></div>
      ${lacking(t, s)}
      <p>${
        net < -0.01
          ? `${kept < 1 ? "Ya no queda nada." : `Se termina en ${span((kept / -net / pace()) * 3600)}.`} ${r === FOOD || r === GOLD ? ending(t, r, kept < 1) : ""}`
          : kept >= limit
            ? "El galpón está lleno: lo que entra se pierde."
            : net > 0.01
              ? `El galpón se llena en ${span(((limit - kept) / net / pace()) * 3600)}.`
              : ""
      }</p>
      ${r === WOOD ? fire.note(t) : ""}
      ${r === GOLD && working < wanted - 0.5 && kept < 1 ? `<p class="why">No alcanza para pagar a todos los conchabados: trabajan ${fmt(working)} de ${fmt(wanted)}.</p>` : ""}
      ${site === undefined ? "" : `<button class="quiet" data-site="${site}">Conchabar gente para ${works[r].the}</button>`}`;
  }
  /** What so many hired hands add to what a kind of work gives, and cost. */
  function deal(t, good, count) {
    const hands = t.hands.with(good, count),
      s = sums()(t, { hands }),
      none = sums()(t, { hands: hands.with(good, 0) });
    const more = s.gross.flatMap((n, r) => {
      const plus = (n - none.gross[r]) * pace();
      return (r === good || r === FOOD) && plus >= 0.5
        ? [`${fmt(Math.round(plus))} de ${wares[r].toLowerCase()}`]
        : [];
    });
    const paid = s.hands[good] * rule()(87, 1) * pace(),
      out = count - Math.floor(s.hands[good] + 0.01);
    const why = !out
      ? ""
      : s.able - s.clerks - s.needed < sum(hands)
        ? s.able - s.clerks - s.needed < 1
          ? "Hoy no trabaja ninguno. Empiezan solos cuando sobre gente."
          : `No alcanza la gente: trabajan ${fmt(s.hands[good] + 0.01)}.`
        : `No alcanza el oro: trabajan ${fmt(s.hands[good] + 0.01)}.`;
    return `<b>${fmt(count)} de ${fmt(jobsFor(rule(), t, good))}</b>${
      more.length
        ? `<span>Dan ${more.join(" y ")} más por hora. Cobran ${fmt(Math.round(paid))} de oro.</span>`
        : `<span>${count ? "" : `Cada uno cobra ${fmt(rule()(87, 1) * pace())} de oro por hora.`}</span>`
    }${why ? `<span class="lack">${why}</span>` : ""}`;
  }
  /** How many people are left to be hired, and how to get more of them. */
  function spare(t, s, good) {
    const left = Math.max(0, Math.floor(s.able - s.clerks - s.needed)),
      others = sum(t.hands) - t.hands[good],
      reach = Math.max(0, left - others);
    const sums = `De ${plural(t.people + t.mouths, "habitante", "habitantes")}, ${fmt(s.able)} pueden trabajar${s.clerks >= 1 ? ` y ${fmt(s.clerks)} atienden los negocios` : ""}. Las obras piden ${plural(s.needed, "peón", "peones")}: ${
      left
        ? `${left === 1 ? "sobra" : "sobran"} ${fmt(left)}`
        : "no queda nadie"
    } para conchabar${left && others ? `, y en otras obras ya pediste ${fmt(others)}` : ""}.`;
    return { left, reach, sums };
  }
  /** What another level of the houses brings, when it is room that is missing. */
  function roomier(t) {
    const level = t.levels[HOUSES],
      more = roomAt(rule(), t, HOUSES, level + 1) - t.room;
    if (level >= 10 || (t.room - t.people - t.mouths >= more && !packed(t)))
      return "";
    const fit = [4, 5, 6, 7].reduce((n, g) => n + rule()(125, g, more), 0);
    return `<button class="houses" data-site="${HOUSES}"><b>Ir a las casas</b><small>Un nivel más da lugar a ${fmt(more)} personas: unas ${fmt(fit)} pueden trabajar.</small></button>`;
  }
  /** Who works in a kind of work, and how many are hired to get more of it. */
  function crew(t, good, count = t.hands[good]) {
    const most = jobsFor(rule(), t, good);
    if (!most) return "";
    const s = sums()(t),
      all = peonsFor(rule(), t, good),
      peons = Math.floor(all * (s.needed ? s.covered / s.needed : 1) + 0.01),
      { left, reach, sums: tally } = spare(t, s, good),
      short = reach < most;
    return `<section class="crew">${row(`Peones ${works[good].at}`, `${fmt(peons)} de ${fmt(all)}`, `Cada uno cobra ${fmt(rule()(87, 0) * pace())} de oro por hora.`)}
      ${lacking(t, s)}
      <h3>Conchabados</h3><p>Cobran más que un peón. Trabajan a la par de los peones y ${works[good].the} ${works[good].many ? "rinden" : "rinde"} hasta la mitad más.</p>
      <p class="tally">${tally}</p>
      <div class="hire"><button data-hire="-1" aria-label="Sacar un conchabado">−</button><span class="${left ? "" : "off"}" style="--reach:${Math.min(1, reach / most)}"><input type="range" name="hire" data-good="${good}" min="0" max="${most}" value="${count}" ${left ? "" : "disabled"} aria-label="Conchabados ${works[good].at}">${left && short ? "<i></i>" : ""}</span><button data-hire="1" ${left ? "" : "disabled"} aria-label="Sumar un conchabado">+</button></div>
      ${left && short ? `<p class="mark">La marca es hasta donde alcanza la gente de hoy: ${fmt(reach)}.</p>` : ""}
      <p class="deal" aria-live="polite">${deal(t, good, count)}</p>
      ${short ? `<p>${growth(t, s)}</p>${roomier(t)}` : ""}</section>`;
  }
  /** What recruiting some of a kind brings, before it is done. */
  function toll(t, kind, count, lads = false) {
    const recruits = [0, 0, 0, 0];
    recruits[armOf(kind) - 2] = count;
    const before = sums()(t, { training: true }),
      gold = count * rule()(685, kind),
      unpaid = count * rule()(87, armOf(kind)) - gold,
      after = sums()(t, {
        lads,
        plain: isMilitia(rule(), kind) ? count : 0,
        recruits,
        // The militia comes on a horse of its own.
        saddles: count * rule()(676, kind),
        training: true,
        unpaid,
      });
    const food = count * rule()(7, armOf(kind)),
      many = count > 1;
    const left = Math.round(sum(before.hands) - sum(after.hands)),
      missing = Math.ceil(after.needed - after.covered),
      worse = Math.round((1 - after.share / before.share) * 100);
    const warnings = [
      missing > 0 && worse > 0
        ? `${missing === 1 ? "Va a faltar un peón" : `Van a faltar ${fmt(missing)} peones`}: el pueblo va a producir un ${worse} % menos.`
        : left > 0 &&
          `${left === 1 ? "Un conchabado deja" : `${fmt(left)} conchabados dejan`} su trabajo.`,
      ...[FOOD, GOLD].map(
        (r) =>
          after.net[r] < -0.01 &&
          `${r ? "El oro" : "El alimento"} va a quedar en ${signed(after.net[r])} por hora.`,
      ),
    ].filter(Boolean);
    const costs = `${each(food)} de alimento${gold ? ` y ${many ? "cobran" : "cobra"} ${each(gold)} de oro` : ""} por hora.`;
    const men = t.folk[MEN] - count;
    const who = lads
      ? ""
      : `${men ? `En el pueblo ${men === 1 ? "queda un hombre" : `quedan ${fmt(men)} hombres`}` : "En el pueblo no quedan hombres"} de 18 a 49 años. `;
    return `${who}${many ? "Comen" : "Come"} ${costs}${warnings.length ? ` <b>${warnings.join(" ")}</b>` : ""}`;
  }
  /** A town that spends more than it makes, while there is time to do something. */
  function alarm(t, visiting) {
    const s = sums()(t),
      stock = [has(t, FOOD), 0, has(t, GOLD)],
      soon = shortages(s, stock).filter(
        ({ good, hours }) =>
          // A place without roots has its own panel for that.
          !(good === FOOD && t.raiz?.at) &&
          (calm(t) > now() || hours / pace() < (good === FOOD ? 48 : 24)),
      );
    if (!soon.length) return "";
    const what = soon
      .map(({ good }) => wares[good].toLowerCase())
      .join(" ni el ");
    const [{ good, hours }, other] = soon.sort((a, b) => a.hours - b.hours);
    const until = (h) => span((h / pace()) * 3600),
      out = hours * 60 < 1;
    return `<section class="alarm event">${icon}<div><h3>En ${safe(t.name)} no alcanza el ${what}</h3>
      <small>${out ? `Ya no queda ${wares[good].toLowerCase()}.` : `Entra menos de lo que se gasta: ${other ? `el ${wares[good].toLowerCase()} ` : ""}se acaba en ${until(hours)}.`} ${ending(t, good, out)}${other ? (other.hours * 60 < 1 ? ` Tampoco queda ${wares[other.good].toLowerCase()}.` : ` El ${wares[other.good].toLowerCase()} se acaba en ${until(other.hours)}.`) : ""}</small>
      ${visiting ? `<button class="go" data-visit="${t.id}">Ir a ${safe(t.name)}</button>` : `<button class="go" data-good="${good}">Ver en qué se gasta</button>${sum(t.troops.slice(0, 3)) && t.levels[7] ? '<button class="quiet" data-site="7">Licenciar tropa en el cuartel</button>' : ""}`}</div></section>`;
  }
  /** What a caudillo can do when there are no men left. It tells everything it
   * costs before asking for the order, and asks twice. */
  function lastResort(
    t,
    { afford, count, least, places = Infinity, price, sure, time },
  ) {
    const most = Math.min(50, callable(t), places);
    if (!(most && least)) return "";
    const many = Math.max(1, Math.min(count, most, afford)),
      lower = 50 - rule()(142, 50, 5),
      costs = `<li>El trato con la Iglesia baja ${fmt(lower)} puntos.</li>
      <li>Tu respeto baja ${fmt(Math.abs(rule()(233, 7)))}.</li>
      <li>Por ${plural(rule()(128) / pace(), "hora", "horas")} no viene nadie a vivir a ${safe(t.name)}.</li>
      <li>Su lugar tarda varios días en volver a llenarse.</li>`;
    return `<section class="last"><h3>La leva de muchachos</h3>
      <p>En ${safe(t.name)} no quedan hombres de 18 a 49 años. Como último recurso podés llamar a los muchachos de ${least} a 17. Hay ${fmt(callable(t))}.</p>
      ${sure ? "" : `<ul><li>Solo van de lanceros y tardan el doble en estar listos: ${time} cada uno.</li>${costs}</ul>`}
      ${price}
      ${
        sure
          ? `<div class="toll">${icon}<div><b>${many === 1 ? "Se va un muchacho" : `Se van ${fmt(many)} muchachos`} a la guerra. No se puede deshacer.</b><ul>${costs}</ul></div></div><div class="sure"><button class="go" data-do="leva" data-count="${many}">Confirmar la leva</button><button class="quiet" data-do="noleva">No llamarlos</button></div>`
          : `<div class="count">${less}<input type="number" name="leva" min="1" max="${most}" value="${many}" aria-label="Cantidad de muchachos">${more}<span></span><button class="go" data-do="llamar" ${afford < 1 ? "disabled" : ""}>Llamarlos</button></div>${afford < 1 ? '<p class="why">No te alcanzan los recursos.</p>' : ""}`
      }
      <p class="why" data-levy>${toll(t, LANCER, many, true)}</p></section>`;
  }
  return {
    account,
    alarm,
    asks,
    census,
    counsel,
    crew,
    deal,
    detail: fire.detail,
    headline: fire.headline,
    lastResort,
    missing,
    nobody,
    serving,
    toll,
  };
}
