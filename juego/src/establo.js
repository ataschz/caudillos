// The herd of a settlement: mares that breed, horses for the riders and mules
// for the road. The sums are made by reglas/establo.blood together with those of
// the people. Here is how it is told, and what its caudillo decides: only what
// the foals are for.
import { giftOf } from "../../reglas/mayores.js";
import { bookLink } from "./ayuda.js";
import { STABLE } from "./plano.js";

/** The stable, for the rules of the great works. */
const GREAT = 20;

export { STABLE };
/** Kinds, in the order of the rules. */
const KINDS = [
  { key: "mares", tile: "yegua", name: "Yeguas", one: "yegua", many: "yeguas" },
  {
    key: "horses",
    tile: "caballo",
    name: "Caballos",
    one: "caballo",
    many: "caballos",
  },
  { key: "mules", tile: "mula", name: "Mulas", one: "mula", many: "mulas" },
];
/** How a deal calls horses and mules, after the five goods. */
export const [HORSE, MULE] = [5, 6];
export const isBeast = (kind) => kind === HORSE || kind === MULE;
const beastOf = (kind) => KINDS[kind - HORSE + 1];
/** Their faces and names, in that order. */
export const BEASTS = [HORSE, MULE].map((kind) => beastOf(kind));
/** "3 mulas". */
export const drove = (kind, n) =>
  `${n} ${n === 1 ? beastOf(kind).one : beastOf(kind).many}`;
/** What the land of a place is known for. */
const RENOWN = [
  "",
  "Tierra de mulas: por cada dos que nacen en el Establo, nace una más.",
  "Tierra de caballos: con más pasto, mantiene más yeguas.",
];
export const renown = (rule, x, y) => RENOWN[rule(330, x, y)];
const PARTS = 4;
/** The six lots around the town. The outskirts have no grass to spare. */
const LOTS = 6;
const NONE = {
  horses: 0,
  mares: 0,
  mules: 0,
  owed: [0, 0, 0, 0],
  plan: [2, 1, 1],
};
const total = (list) => list.reduce((a, b) => a + b, 0);
export const herdOf = (t) => t.herd ?? NONE;
const heads = (t) => KINDS.map(({ key }) => herdOf(t)[key]);
/** What the land keeps on its grass, without counting a drought. */
export const grass = (rule, land) =>
  total(land.slice(0, LOTS).map((kind) => rule(270, kind, 0, 0, 0, 0)));
/** Room for each kind of animal, with the great works of the stable. */
export const stalls = (rule, t) =>
  rule(271, t.levels[STABLE] ?? 0, 0, 0, 0, 0) +
  giftOf((op, x, y, z) => rule(op, x, y, z, 0, 0), t, GREAT);
/** The herd as the rules read it, from slot 96 of a settlement. With so many new
 * `riders`, that many horses less. */
export const herdSlots = (rule, t, riders = 0) => {
  const { horses, mares, mules, owed, plan } = herdOf(t);
  return [
    ...[mares, Math.max(0, horses - riders), mules],
    ...owed.slice(0, 3),
    ...plan,
    stalls(rule, t),
    grass(rule, t.land),
    owed[3],
    // Those in the middle are for the rules to write.
    ...[0, 0, 0, 0, 0],
    rule(339, t.x, t.y),
  ];
};
const move = (plan, from, to) =>
  plan[from] ? plan.map((n, k) => n + (k === to) - (k === from)) : plan;
const others = (kind) => [0, 1, 2].filter((k) => k !== kind);
/** One more part of the foals for a kind, out of the one that has most. */
export const favour = (plan, kind) =>
  move(
    plan,
    others(kind).reduce((a, b) => (plan[b] > plan[a] ? b : a)),
    kind,
  );
/** One part less for a kind: it goes to the one that has least. */
export const spareFrom = (plan, kind) =>
  move(
    plan,
    kind,
    others(kind).reduce((a, b) => (plan[b] < plan[a] ? b : a)),
  );
/** Hours of the world between a foal and the next one, or why there are none. */
export function breeding(rule, t, sums) {
  const all = heads(t),
    level = t.levels[STABLE] ?? 0,
    room = stalls(rule, t);
  if (!level) return { why: "Sin un Establo no nacen crías." };
  if (!all[0]) return { why: "Sin yeguas no nacen crías." };
  if (sums.sated < 1)
    return {
      hungry: true,
      why: "Falta comida: no nacen crías y los animales se van perdiendo.",
    };
  const spare =
    total(all) < Math.floor(grass(rule, t.land) * Math.min(1, t.sky));
  if (!(spare || sums.net[0] >= rule(272)))
    return { why: "No nacen más crías: no hay pasto ni alimento de sobra." };
  if (!all.some((n, k) => n < room && herdOf(t).plan[k]))
    return {
      why:
        level < 10
          ? "Está lleno. Ampliá el Establo o cambiá para qué son las crías."
          : "Está lleno.",
    };
  return { hours: 1 / rule(273, all[0]) };
}
/** Hours of the world until the next one of each kind, or nothing if none is on
 * its way. The parts of a kind that is full are for the others, and the few
 * wild horses that are tamed count too: it is what `breed` does. */
export function arrivals(rule, t, sums, plan = herdOf(t).plan) {
  if (!breeding(rule, t, sums).hours) return [];
  const all = heads(t),
    room = stalls(rule, t),
    open = all.map((n, k) => (n < room ? plan[k] : 0));
  const wild =
    all[1] < rule(274) && total(all) < grass(rule, t.land) ? rule(275) : 0;
  return KINDS.map((_, k) => {
    const foals = open[k]
      ? ((rule(273, all[0]) * open[k]) / total(open)) *
        (k === 2 ? 1 + rule(339, t.x, t.y) : 1)
      : 0;
    const each = foals + (k === 1 ? wild : 0);
    return each && Math.max(0, 1 - herdOf(t).owed[k]) / each;
  });
}

/** "2 yeguas y 1 mula", for the reports. */
export function lostAnimals(list = []) {
  const parts = KINDS.flatMap(({ one, many }, k) =>
    list[k] ? [`${list[k]} ${list[k] === 1 ? one : many}`] : [],
  );
  return parts.length > 1
    ? `${parts.slice(0, -1).join(", ")} y ${parts.at(-1)}`
    : (parts[0] ?? "");
}

/** So many hours, the way people say them. */
export function about(hours) {
  const [n, one, many] =
    hours < 1
      ? [hours * 60, "minuto", "minutos"]
      : hours < 48
        ? [hours, "hora", "horas"]
        : [hours / 24, "día", "días"];
  const whole = Math.max(1, Math.round(n));
  return whole === 1 ? one : `${whole} ${many}`;
}
/** The window of the establo. It knows the board through what it is given. */
export function stable({ draft, fmt, market, pace, rule, sums, tile }) {
  const step = (name, value, note = "") =>
    `<div class="step"><span>${name}${note ? `<small>${note}</small>` : ""}</span><b>${value}</b></div>`;
  const NOTES = [
    "Tienen las crías.",
    "Para jinetes y para viajar.",
    "Para cargar.",
  ];
  const hours = (n) => about(n / pace());

  function counts(t) {
    const all = heads(t),
      away = [0, t.horsesAway ?? 0, t.mulesAway ?? 0];
    return `<div class="herd">${KINDS.map(
      ({ name, tile: face }, k) =>
        `<div>${tile(face)}<b>${fmt(all[k])}</b><span>${name}</span><small>${away[k] ? `y ${fmt(away[k])} de viaje` : NOTES[k]}</small></div>`,
    ).join("")}</div>`;
  }
  /** Where they are sold, and what the land gives. */
  function deals(t) {
    // The first town has the same grass everywhere, so only mules are told.
    const known = rule()(339, t.x, t.y) ? renown(rule(), t.x, t.y) : "";
    return `${known ? `<p>${known}</p>` : ""}${
      market(t)
        ? '<button class="quiet" data-drover>Vender o comprar animales</button>'
        : "<p>Con un mercado podés vender y comprar caballos y mulas.</p>"
    }`;
  }
  function plan(t) {
    const parts = draft().plan ?? herdOf(t).plan,
      soon = arrivals(rule(), t, sums()(t), parts),
      full = rule()(271, t.levels[STABLE]);
    const note = (k) =>
      heads(t)[k] >= full
        ? "No entran más: sus crías van para los otros."
        : soon[k]
          ? `${k === 1 ? "El próximo" : "La próxima"}, en ${hours(soon[k])}`
          : "";
    return `<section class="foals"><h3>¿Para qué son las crías?</h3><p>No hay que domarlas: cada cría ya es yegua, caballo o mula, según lo que elijas. De cada ${PARTS} que nacen:</p>${KINDS.map(
      ({ name, many }, k) =>
        `<div class="step"><span>${name}${note(k) && `<small>${note(k)}</small>`}</span><span class="parts" aria-hidden="true">${[0, 1, 2, 3].map((n) => `<i${n < parts[k] ? ' class="on"' : ""}></i>`).join("")}</span><button data-foals="${k}" data-less="1" aria-label="Menos crías para ${many}" ${parts[k] ? "" : "disabled"}>−</button><b>${parts[k]}</b><button data-foals="${k}" aria-label="Más crías para ${many}" ${parts[k] === PARTS ? "disabled" : ""}>+</button></div>`,
    ).join("")}</section>`;
  }
  function feed(t) {
    const s = sums()(t),
      grows = Math.floor(grass(rule(), t.land) * Math.min(1, t.sky)),
      eaten = s.eaten.animals * pace();
    return `${step(
      "Pasto",
      `para ${fmt(grows)}`,
      `${t.dry ? "Con la sequía hay menos. " : ""}Más chacras y vaquerías en tu tierra dan más.`,
    )}
      ${eaten >= 0.5 ? step("Comen del galpón", `${fmt(Math.round(eaten))} por hora`, "Los que no tienen pasto.") : ""}`;
  }
  /** Turning animals into hides, out of the way because it cannot be undone. */
  function slaughter(t) {
    const all = heads(t),
      kind = draft().beast ?? 0,
      count = Math.max(1, Math.min(draft().heads ?? 1, all[kind] || 1)),
      gives = rule()(279, count);
    if (!total(all)) return "";
    return `<details class="tuck" data-fold="cull" ${draft().cull ? "open" : ""}><summary>Faenar animales</summary><p>Da cueros y carne. No se puede deshacer.</p>
      <form data-form="faenar"><label>Animal<select name="beast">${KINDS.map(({ name }, k) => `<option value="${k}" ${k === kind ? "selected" : ""}>${name}: ${fmt(all[k])}</option>`).join("")}</select></label>
      <label>Cuántos<input type="number" name="heads" min="1" max="${all[kind] || 1}" value="${count}"></label>
      <button class="go" ${all[kind] ? "" : "disabled"}>Faenar</button></form><p>Te dan ${fmt(gives)} de cueros y ${fmt(gives)} de alimento.</p></details>`;
  }
  return {
    /** The whole window, for a town with an establo or without it. */
    window(t) {
      const level = t.levels[STABLE] ?? 0,
        next = breeding(rule(), t, sums()(t));
      const birth = next.hours
        ? step(
            "Nace una cría",
            `cada ${hours(next.hours)}`,
            "Con más yeguas nacen más seguido.",
          )
        : `<p class="${level ? "why" : ""}">${next.why}</p>`;
      return `${counts(t)}${deals(t)}
        ${level ? `${birth}${feed(t)}${plan(t)}${slaughter(t)}` : `<p>Con el primer nivel llegan ${fmt(rule()(276))} yeguas y empiezan a nacer crías.</p>`}
        <details class="tuck" data-fold="how" ${draft().how ? "open" : ""}><summary>Cómo funciona</summary><p>Las yeguas crían. Vos elegís cuántas crías son yeguas, caballos o mulas, y se suman solas. Cada nivel del Establo da lugar para ${fmt(rule()(271, 1))} más de cada una.</p>
        <p>Primero comen pasto. Los que sobran comen ${fmt(rule()(272) * pace())} de alimento por hora cada uno. Si falta, dejan de criar y se pierden de a poco.</p>
        <p>Cada jinete nuevo usa un caballo, y si lo licenciás, el caballo vuelve al pueblo. En una batalla, el que gana se queda con la mitad de los caballos de los caídos.</p>
        <p>Los lanceros y fusileros también pueden salir a caballo: elegís cuántos llevan cuando mandás la tropa, y vuelven con ellos.</p>
        <p>Si tenés menos de ${fmt(rule()(274))} caballos y hay pasto, tu gente amansa un cimarrón cada ${hours(1 / rule()(275))}, aunque no tengas Establo.</p><p>${bookLink("establo", "Más en la cartilla")}</p></details>`;
    },
    /** Before recruiting riders: the horses there are for them. */
    mounts(t, count) {
      const { horses } = herdOf(t),
        missing = count - horses;
      const text =
        missing > 0
          ? `${missing === 1 ? "Te falta un caballo" : `Te faltan ${fmt(missing)} caballos`}.`
          : `Cada jinete usa un caballo. Tenés ${fmt(horses)}.`;
      return `<p class="mounts${missing > 0 ? " lack" : ""}">${tile("caballo")}<span>${text}</span><button class="quiet" data-site="${STABLE}">${t.levels[STABLE] ? "Ver el Establo" : "Hacer un Establo"}</button></p>`;
    },
  };
}
