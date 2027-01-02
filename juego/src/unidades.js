// The units: the militia and those that belong to a land. What they are called,
// whom they beat, which ones a town can recruit and how they are chosen for an
// errand. The numbers are in reglas/unidades.blood and the server has the last
// word (servidor/src/unidades.ts).
import { ARMY, FIRST_UNIT, NAMED, UNITS } from "../../reglas/unidades.js";
import { less, more } from "./cuenta.js";

export { NAMED, UNITS };
const ARMS = 3;
const [CART, CANNON] = [5, 3.5];
const SORTS = UNITS.length;
const MILITIA = 3; // The first ones: one for each arm.
const none = () => new Array(SORTS).fill(0);
const some = (list) => !!list?.some((n) => n > 0);
/** All of this begins with the revision. Until its day the board goes on as it
 * was: prices, pace, lent horses and who there is to recruit. */
let begun = true;
/** What the last thing the server sent says of that. */
export const keep = ({ revision }) => {
  begun = !!revision;
};
export const hasBegun = () => begun;

/** An army with its units. Whoever only looks at the list still sees everybody,
 * each one in their arm. */
export const attach = (troops, units) =>
  some(units) ? Object.assign([...troops], { units: [...units] }) : troops;
const LISTS = new Set(
  "troops sent left foe foeLeft gone away back party apart".split(" "),
);
/** The server sends the units after the rest of an army. Here they are kept on
 * the side, so that nobody adds them twice. */
export function unpack(value, key) {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value) && value.length === ARMY && LISTS.has(key)) {
    const carts = key === "troops" || value[ARMS] || value[ARMS + 1];
    return attach(
      value.slice(0, carts ? FIRST_UNIT : ARMS),
      value.slice(FIRST_UNIT),
    );
  }
  // The country has no armies with units, and it is large.
  for (const k of Object.keys(value))
    if (k !== "map" && value[k] && typeof value[k] === "object")
      value[k] = unpack(value[k], k);
  return value;
}

/** How many are in an army, also in a list that still has its units after. */
export const heads = (troops) =>
  troops.slice(0, FIRST_UNIT).reduce((a, b) => a + b, 0);
export const isUnit = (kind) => kind >= NAMED && kind < NAMED + SORTS;
/** The arm of anybody: 2 lancer, 3 rifleman, 4 rider. */
export const armOf = (kind) => UNITS[kind - NAMED]?.arm ?? kind;
export const isMilitia = (rule, kind) => isUnit(kind) && rule(671, kind) > 0;
/** The units that come from a province, if any does. */
export const native = (rule, province) => rule(672, province) || undefined;

/** An army as groups that share nobody, each with its kind. */
export function groups(troops) {
  const units = troops.units ?? [],
    common = troops.slice(0, ARMS);
  for (const [n, many] of units.entries())
    if (many) common[armOf(NAMED + n) - 2] -= many;
  return [
    ...common.map((n, arm) => ({ k: arm + 2, n })),
    ...units.map((n, unit) => ({ k: NAMED + unit, n })),
  ].filter(({ n }) => n > 0);
}
/** What the rules call each of those who are in an army. */
export const kindsIn = (troops) => [
  ...groups(troops).map(({ k }) => k),
  ...(troops[ARMS] ? [CART] : []),
  ...(troops[ARMS + 1] ? [CANNON] : []),
];
/** Common soldiers who walk and can take a horse: riflemen, and lancers too until
 * they had one of their own. */
export const onFoot = (troops) =>
  groups(troops).reduce(
    (sum, { k, n }) => (k === 3 || (k === 2 && !begun) ? sum + n : sum),
    0,
  );
/** As whom each one treads the mud: see treads in servidor/src/temporales.ts. */
export const treadOf = (k) =>
  begun && (k === 26 || armOf(k) === 2) ? 4 : armOf(k);
/** What a cell of the country takes them. */
export const paceIn = (rule, kind, faction, guide) =>
  rule(begun ? 684 : 12, kind, faction, guide);
/** What one costs in a town, of each good. */
export const priceOf = (rule, kind, faction, { x, y }) =>
  [0, 1, 2, 3, 4].map((r) =>
    begun ? rule(673, kind, r, faction, x, y) : rule(8, kind, r, faction),
  );
/** What a whole army adds up to, each one for what they are. */
export const reckoned = (troops, each) =>
  groups(troops).reduce((sum, { k, n }) => sum + n * each(k), 0);
/** Gold that the militia of a town does not ask for. */
export const forNothing = (rule, troops) =>
  reckoned(troops, (k) => rule(87, armOf(k)) - rule(685, k));

/** Who can be sent, out of those who are free of each arm: common ones, and then
 * of each unit. */
export function reserve(troops, free) {
  const units = (troops.units ?? none()).map((n, unit) =>
    Math.min(n, free[armOf(NAMED + unit) - 2]),
  );
  const common = free.map(
    (n, arm) =>
      n -
      units.reduce(
        (sum, many, unit) => sum + (armOf(NAMED + unit) === arm + 2 ? many : 0),
        0,
      ),
  );
  return { common: common.map((n) => Math.max(0, n)), units };
}
/** The army that was chosen, and never more than there are. */
export function chosen(draft, { common, units }) {
  const troops = common.map((n, arm) => Math.min(draft.troops[arm], n)),
    going = units.map((n, unit) => Math.min(draft.units?.[unit] ?? 0, n));
  for (const [unit, n] of going.entries()) troops[armOf(NAMED + unit) - 2] += n;
  return attach(troops, going);
}
/** Whoever can look after a place: some of the first kind with enough people, or
 * nobody. */
export function picket(troops, free, least, most = least) {
  const { common, units } = reserve(troops, free),
    all = [...common, ...units],
    first = all.findIndex((n) => n >= least),
    go = all.map((n, i) => (i === first ? Math.min(n, most) : 0));
  return { troops: go.slice(0, ARMS), units: go.slice(ARMS) };
}
/** What an order says of them. Without units there is nothing to say. */
export const told = (troops, home) =>
  home?.units ? { unidades: troops.units ?? none() } : {};
/** Shares a smaller army among the kinds that were chosen. `few` is how many of
 * each arm can go. */
export function shrink(draft, few) {
  const left = [...few],
    units = none();
  const common = draft.troops.map((n, arm) => {
    const many = Math.min(n, left[arm]);
    left[arm] -= many;
    return many;
  });
  for (const [unit, n] of (draft.units ?? []).entries()) {
    const arm = armOf(NAMED + unit) - 2;
    units[unit] = Math.min(n, left[arm]);
    left[arm] -= units[unit];
  }
  return { troops: common, units };
}

const FACES = { 2: "lancero", 3: "fusilero", 4: "jinete" };
/** Two letters on a face, which tell a unit from the rest of its arm without any
 * colour and in any size. */
const SEALS = [
  "Mi",
  "Mi",
  "Mi",
  "Bl",
  "Mo",
  "Co",
  "In",
  "Ca",
  "Ll",
  "Gr",
  "Ga",
];
export const sealOf = (kind) => (isUnit(kind) ? SEALS[kind - NAMED] : "");
/** Battles with the units of each land add this to their ground. In them every
 * lancer but the neighbours rides, as in `reformed` of the rules. */
const REFORMED = 1280;
export const reformed = (w) =>
  w[31] === -1 && Math.floor((w[28] - 1) / REFORMED) % 2 === 1;
/** How a battle writes the n of a unit in slot 11 of a soldier. */
export const inField = (mark) => (mark <= -11 ? NAMED - 11 - mark : 0);

/** Whom each one beats and whom it loses to, as `contras` of the harness measures
 * it: see docs/unidades.md. */
const CARDS = [
  {
    prey: "Cuida tu pueblo: en su casa pelea con más ganas. Frena a los jinetes.",
    bane: "Pierde con los lanceros y los fusileros de línea en campo abierto.",
  },
  {
    prey: "Cuida tu pueblo: en su casa pelea con más ganas.",
    bane: "Pierde con cualquier tropa de línea en campo abierto.",
  },
  {
    prey: "Cuida tu pueblo y no te pide caballos. Alcanza a los fusileros sueltos.",
    bane: "Pierde con los lanceros y los jinetes de línea en campo abierto.",
  },
  {
    prey: "Le gana a la caballería ligera: malones, montoneros, gauchos y milicia a caballo.",
    bane: "Pierde con los lanceros y con los fusileros en fila cerrada.",
  },
  {
    prey: "Les gana a los fusileros sueltos en campo abierto.",
    bane: "Pierde con los lanceros, con los fusileros en fila cerrada y cuando ataca una zanja con fusileros adentro. El monte y las lomas lo frenan.",
  },
  {
    prey: "Les gana a los jinetes en terreno difícil: monte, lomas y zanja.",
    bane: "Pierde con los fusileros.",
  },
  {
    prey: "Les gana a los montoneros, a los gauchos y a la milicia a caballo. Viaja casi como un jinete y se baja para pelear, como los dragones: cuenta como infantería para cerrar un cerco y asaltar.",
    bane: "No cierra filas: pierde con los jinetes de línea, y no le saca ventaja a quien lo espera en fila cerrada.",
  },
  {
    prey: "Aguanta de frente a los jinetes, que a un fusilero común lo pasan por arriba.",
    bane: "Pierde si lo atacan por la espalda, y con los montoneros y los granaderos.",
  },
  {
    prey: "Les gana a los jinetes, a la milicia y a los vecinos con lanza. El primer golpe pega más.",
    bane: "Pierde con los fusileros de línea.",
  },
  {
    prey: "Les gana a los fusileros que no cerraron filas. Su carga es la más dura.",
    bane: "Pierde con los lanceros y con los fusileros en fila cerrada. Carga peor en el monte.",
  },
  {
    prey: "En el monte les gana a los fusileros y no les cede a los jinetes de línea.",
    bane: "Pierde con los lanceros y, en campo abierto, con los jinetes de línea.",
  },
];
/** The same in one line, for whoever wants to check it. */
export const cardOf = (k) => Object.values(CARDS[k - NAMED]).join(" ");
/** What the doctrine of each faction does, in the same order as the factions. */
export const DOCTRINES = [
  {
    name: "El puerto",
    says: (r) =>
      `Tus cañones y tu tropa con arma de fuego, salvo la milicia, piden un ${part(1 - r(686, 4))} menos de todo, salvo alimento.`,
  },
  {
    name: "Las tres armas",
    says: (r) =>
      `Si llevás lanceros, fusileros y jinetes juntos, con al menos un ${part(r(686, 5))} de cada uno, todos pegan más. Más todavía los que siguen intactos, que son tu reserva.`,
  },
  {
    name: "Veteranos",
    says: (r) =>
      `Tu tropa de línea aguanta un ${part(r(686, 2) - 1)} más, salvo contra quien le gana, y se va la mitad si falta comida o sueldo.`,
  },
  {
    name: "La montonera",
    says: (r) =>
      `De tu milicia que cae, se vuelve a juntar el ${part(r(680, 1, 3))}. Con las otras facciones es el ${part(r(680, 1, 0))}. También vuelve el ${part(r(680, 0, 3))} de la línea.`,
  },
  {
    name: "Caballos de remonta",
    says: (r) =>
      `Tu tropa montada marcha un ${part(r(686, 7) - 1)} más rápido, y cada carga con el caballo descansado pega un ${part(r(686, 3) - 1)} más.`,
  },
];
const part = (n) => `${Math.round(n * 100)} %`;
/** What a faction gives, in words, with `before` as what was said of it until
 * there were units, which is what is still said without them. Two of them hit much
 * harder then, and the Interior fed its lancers for less. */
export const edgeOf = (faction, rule, before) => {
  if (!begun) return before;
  if (faction === 4) {
    const food = (who) => rule(673, 2, 0, who, -1, -1);
    return before.replace(/cuestan \d+/, `cuestan ${food(-1) - food(faction)}`);
  }
  return faction < 2
    ? `${["Caballería", "Fusileros"][faction]} con un ${part(rule(686, 9 + faction) - 1)} más de ataque.`
    : before;
};

/** The panels. `on` gives what the board already knows. */
export function units(on) {
  const { fmt, plural, span, tile } = on;
  const title = (k) => UNITS[k - NAMED]?.title ?? on.names[k];
  /** So many of a kind, in words. */
  const count = (k, n) => plural(n, name(k, 1), name(k, 2));
  /** What one of them is called, or many. */
  const name = (k, n) =>
    isUnit(k)
      ? UNITS[k - NAMED][n === 1 ? "one" : "many"]
      : on.words(k)[n === 1 ? 0 : 1];
  /** The face of a kind, with its seal. */
  const face = (k, faction) =>
    isUnit(k)
      ? `<span class="sealed">${tile(FACES[armOf(k)], faction)}<i aria-hidden="true">${SEALS[k - NAMED]}</i></span>`
      : tile(on.faces[k], faction);

  /** An army, each kind with its face. */
  const list = (troops) =>
    [
      ...groups(troops),
      ...troops
        .slice(ARMS, FIRST_UNIT)
        .map((n, i) => ({ k: ARMS + 2 + i, n }))
        .filter(({ n }) => n),
    ]
      .map(
        ({ k, n }) =>
          `<span title="${title(k)}">${face(k, on.faction())}${fmt(n)}</span>`,
      )
      .join("");
  /** And in words, one by one. */
  const words = (troops) =>
    [
      ...groups(troops),
      ...troops
        .slice(ARMS, FIRST_UNIT)
        .map((n, i) => ({ k: ARMS + 2 + i, n }))
        .filter(({ n }) => n),
    ].map(({ k, n }) => count(k, n));

  /** A row for each kind in a town, to say how many go. */
  function muster(t, free) {
    const { common, units: here } = reserve(t.troops, free);
    const row = (k, name, most, value, all) =>
      `<label>${face(k, on.faction())}<span>${title(k)}</span><input type="number" name="${name}" min="0" max="${most}" value="${Math.min(value, most)}"><button type="button" ${all}>de ${fmt(most)}</button></label>`;
    return [
      ...common.map((n, i) =>
        n ? row(i + 2, `t${i}`, n, on.draft.troops[i], `data-all="${i}"`) : "",
      ),
      ...here.map((n, u) =>
        n
          ? row(
              NAMED + u,
              `u${u}`,
              n,
              on.draft.units?.[u] ?? 0,
              `data-unit="${u}"`,
            )
          : "",
      ),
    ].join("");
  }

  /** What a card says: whom they beat, whom they lose to. */
  const versus = (k) => {
    const { bane, prey } = CARDS[k - NAMED];
    return `<p class="versus"><b>${prey}</b> ${bane}</p>`;
  };
  /** And how they serve. */
  const service = (k) => {
    const { rule } = on;
    return [
      isMilitia(rule, k)
        ? `No cobra sueldo. Si cae en batalla, el ${part(rule(680, 1, on.faction()))} se junta otra vez en ${plural(Math.ceil(rule(681) / on.pace()), "hora", "horas")}.`
        : "Cobra sueldo, como toda la línea.",
      rule(676, k)
        ? "Usa un caballo del pueblo."
        : armOf(k) === 4
          ? "Viene con su caballo."
          : "",
    ]
      .filter(Boolean)
      .join(" ");
  };
  /** Which units a town can recruit: its own first, and then the militia. */
  const offered = (province) =>
    begun
      ? [
          ...[native(on.rule, province)].filter(Boolean),
          ...Array.from({ length: MILITIA }, (_, n) => NAMED + n),
        ]
      : [];
  /** Why horses cost what they cost in a town. What arms cost is told with the
   * wares: see `supply` in generos.js. */
  function haul({ x, y }) {
    if (!begun) return "";
    const horse = on.rule(678, x, y),
      said = [
        horse < 1 &&
          "Es tierra de caballos: los de a caballo salen más baratos.",
        horse > 1 &&
          "Acá los caballos escasean: los de a caballo salen más caros.",
      ].filter(Boolean);
    return said.length ? `<p class="why">${said.join(" ")}</p>` : "";
  }
  /** The doctrine of the house, in the barracks. */
  function doctrine() {
    const { name, says } = DOCTRINES[on.faction()] ?? {};
    return begun && name
      ? `<div class="step doctrine"><span>${name}<small>${says(on.rule)}</small></span></div>`
      : "";
  }
  /** One of them in the barracks. */
  function card(t, k, { level, max, outfit, price, ranks, seconds, value }) {
    const need = on.rule(675, k),
      head = `${face(k, on.faction())}<div><h3>${title(k)}</h3>`;
    if (level < need)
      return `<section class="recruit off">${head}<small>Con el cuartel en nivel ${need}</small></div>${versus(k)}</section>`;
    return `<section class="recruit">${head}<small>${span(seconds)} cada uno</small></div>
      ${versus(k)}<p class="versus">${service(k)}</p>
      ${on.priceTag(t, price)}
      <div class="count">${less}<input type="number" name="n${k}" min="1" max="50" value="${value}" aria-label="Cantidad de ${UNITS[k - NAMED].many}">${more}<button data-max="${k}" data-n="${max}">Máx. ${max}</button><button class="go" data-do="train" data-k="${k}" ${ranks ? "" : "disabled"}>Reclutar</button></div>
      <p class="why" data-outfit="${k}">${outfit(value)}</p>
      <p class="why" data-toll="${k}">${on.levying(t, k, value)}</p></section>`;
  }
  /** What a report says of those who scattered. */
  const gathered = ({ juntan }) =>
    juntan
      ? `<p>${plural(juntan.n, "solo se dispersó y se junta", "solo se dispersaron y se juntan")} otra vez en el pueblo${on.left(juntan.until) > 0 ? ` en ${on.clockTag(juntan.until)}` : ""}.</p>`
      : "";
  /** Who was there, when somebody brought more than common soldiers. */
  const roll = (r) => {
    const line = (name, before, after) =>
      before?.units
        ? `<p>${name}: ${before.units
            .flatMap((n, u) =>
              n
                ? [
                    `${count(NAMED + u, n)} (${n === 1 ? "quedó" : "quedaron"} ${fmt(after?.units?.[u] ?? 0)})`,
                  ]
                : [],
            )
            .join(", ")}.</p>`
        : "";
    return (
      line(on.safe(r.name), r.sent, r.left) +
      line(on.safe(r.foeName), r.foe, r.foeLeft)
    );
  };
  return {
    card,
    count,
    doctrine,
    face,
    gathered,
    haul,
    list,
    muster,
    name,
    offered,
    roll,
    title,
    versus,
    words,
  };
}
