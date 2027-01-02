// The wares of each region, for the server, the game and the admin: what they
// are called, where a town keeps them and what it takes to arm somebody. All the
// sums are in reglas/generos.blood, and whoever calls these passes its `rule`.

/** @typedef {(op: number, a?: number, b?: number, c?: number, d?: number, e?: number) => number} Rule */
/** How much there is of each ware, always in this order.
 * @typedef {number[]} Wares */

export const [TOBACCO, LIQUOR, YERBA, COCA, CLOTH, JERKY, IMPORTS] = [
  0, 1, 2, 3, 4, 5, 6,
];
/** Their names, in the middle of a sentence, and that of whoever makes them. */
export const WARES = [
  { craft: "Tabacal", name: "tabaco" },
  { craft: "Bodega", name: "aguardiente" },
  { craft: "Yerbal", name: "yerba" },
  { craft: "Cocal", name: "coca" },
  { craft: "Telar", name: "tejidos" },
  { craft: "Saladero", name: "tasajo" },
  { craft: "", name: "efectos de ultramar" },
];
/** The vices come first. */
export const VICES = 4;
/** In a deal, wares go after the goods, the horses and the mules. */
export const FIRST_WARE = 7;
export const LAST_KIND = FIRST_WARE + WARES.length - 1;
/** Place of a town where its people work what their land gives, and the building
 * that it is. */
export const CRAFT_PLACE = 34;
export const CRAFT_WORK = 22;

/** Which ware a kind of a deal is, or -1.
 * @param {number} kind */
export const wareIn = (kind) =>
  kind >= FIRST_WARE && kind <= LAST_KIND ? kind - FIRST_WARE : -1;
/** What one of them counts as in a deal. Vices are dearer there than in the great
 * cities, because a town pays well for what it does not have.
 * @param {Rule} rule
 * @param {number} ware */
export const dealWorth = (rule, ware) =>
  ware < VICES ? rule(639, 7) : rule(633, ware);
/** @returns {Wares} */
export const noWares = () => WARES.map(() => 0);
/** So much of a single ware.
 * @param {number} ware
 * @param {number} amount
 * @returns {Wares} */
export const bale = (ware, amount) =>
  WARES.map((_, n) => (n === ware ? amount : 0));
/** A price or a load, by name.
 * @param {{ tobacco?: number, liquor?: number, yerba?: number, coca?: number, cloth?: number, jerky?: number, imports?: number }} each
 * @returns {Wares} */
export const bill = ({
  tobacco = 0,
  liquor = 0,
  yerba = 0,
  coca = 0,
  cloth = 0,
  jerky = 0,
  imports = 0,
}) => [tobacco, liquor, yerba, coca, cloth, jerky, imports];

/** The ware that people can work in a province, or -1. On the plains it is dried
 * meat, and the Saladero that makes it stands where the craft of the land does.
 * @param {Rule} rule
 * @param {number} land */
export const knownFor = (rule, land) => rule(630, land) - 1;
/** The same, only if it comes out of the ground: a Saladero works what is left of
 * the harvest, as the shop that it was.
 * @param {Rule} rule
 * @param {number} land */
export function craftOf(rule, land) {
  const ware = knownFor(rule, land);
  return ware === JERKY ? -1 : ware;
}

/** The level at which the Saladero of the plains works, in the place of the craft,
 * or 0. In other lands it is one more shop.
 * @param {Rule} rule
 * @param {{ land: number, level: number, wares?: { shut?: number } }} town */
export const saltingAt = (rule, { land, level, wares }) =>
  knownFor(rule, land) === JERKY && !wares?.shut ? level : 0;

/** Whether some troop is a firearm, which comes by sea and is dearer far from a
 * port: riflemen, cannons and whoever else carries one. Whoever asks it, asks it
 * here.
 * @param {Rule} rule
 * @param {number} kind */
export const isFirearm = (rule, kind) => rule(636, kind) > 0;

/** What `live` wants to know of a town, from its number 172: see
 * reglas/generos.blood.
 * @param {Rule} rule
 * @param {{ level: number, land: number, clad: number, spare: number, wares: { stock: Wares, shut?: number, dry?: number } }} town
 *   `clad` are its soldiers who are not at home, less the militia that is, and `spare` the hours left in
 *   which nobody is asked for anything. */
export function waresSlots(rule, { level, land, clad, spare, wares }) {
  const ware = craftOf(rule, land);
  const works = ware >= 0 && !wares.shut ? level : 0;
  return [
    ...wares.stock,
    works ? rule(631, works, ware) : 0,
    ware,
    works,
    rule(632, land),
    wares.dry && knownFor(rule, land) === JERKY ? 1 : 0,
    clad,
    Math.max(0, spare),
  ];
}
/** Where they begin, and where `live` leaves what it worked out. */
export const KEPT = 172;
/** Among them, those who are dressed from there besides the ones at home. */
export const DRESSED = 184;
/** @param {number[]} a */
export const waresFrom = (a) => ({
  /** Gold that the army asks for besides, for want of cloth. */
  disgrace: a[195],
  /** How much more or less there is of each in an hour.
   * @type {Wares} */
  flow: a.slice(186, 193),
  /** Part of the army without clothes. */
  naked: a[194],
  /** @type {Wares} */
  stock: a.slice(KEPT, KEPT + WARES.length),
  /** Different vices that are not missing. */
  vices: a[193],
});

/** How a town gets arms and clothes today: the part that arms cost more there
 * without anything from overseas, and the same for a recruit without clothes.
 * @typedef {{ far: number, shame: number }} Armoury */
/** When nobody is asked for anything.
 * @type {Armoury} */
export const AT_EASE = { far: 0, shame: 0 };

/** What it takes to clothe and arm some people: what leaves the store, and the
 * gold that is paid for whatever is missing. What comes from overseas is only
 * spent where the gold would cost more than it is worth.
 * @param {Rule} rule
 * @param {{ stock: Wares }} wares
 * @param {{ cloth?: number, imports?: number, owned?: number, price: number }} needs
 *   `price` is all that they already cost, adding up every good, and `owned` how
 *   many of those imports somebody brought back from the road.
 * @param {Armoury} armoury
 * @returns {{ arms: number, bare: number, gold: number, wares: Wares }} `bare` is
 *   the gold for want of cloth, `arms` that of the arms, and `gold` both. */
export function outfitting(
  rule,
  { stock },
  { cloth = 0, imports = 0, owned = 0, price },
  { far, shame },
) {
  const dressed = shame ? Math.min(cloth, Math.floor(stock[CLOTH])) : 0;
  const each = imports ? (price * far) / imports : 0;
  const brought =
    each >= rule(633, IMPORTS)
      ? Math.min(imports - owned, Math.floor(stock[IMPORTS]))
      : 0;
  const bare = cloth ? (price * shame * (cloth - dressed)) / cloth : 0;
  const gold = Math.ceil(bare + each * (imports - owned - brought)),
    naked = Math.min(gold, Math.ceil(bare));
  return {
    arms: gold - naked,
    bare: naked,
    gold,
    wares: bill({ cloth: dressed, imports: brought }),
  };
}
