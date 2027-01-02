// The fourteen great cities, for the server and the game: who is helped by which
// one, and what is told of each of their times. The sums are in
// reglas/metropolis.blood, and whoever calls these passes its `rule`. Only the
// time of today is ever shown: what comes later is a surprise.

/** @typedef {import("./generos.js").Rule} Rule */

export const GREAT = [1, 14, 5, 7, 8, 12, 4, 15, 19, 16, 17, 18, 22, 31];
/** What a town has for living near one, as PERK counts them. */
export const [
  CHANGE,
  SOONER,
  CARTS,
  MULES,
  REACH,
  SALES,
  HEALING,
  RIDERS,
  RIFLES,
  GUNS,
] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** What each of them does, with its amount as a percentage. */
export const PERKS = [
  () => "",
  (/** @type {number} */ n) => `Cambiás en tu mercado con ${n} % más.`,
  (/** @type {number} */ n) =>
    `El Cabildo y la herrería tardan ${n} % menos.`,
  (/** @type {number} */ n) => `Tus carretas llevan ${n} % más.`,
  (/** @type {number} */ n) => `Comprás mulas ${n} % más baratas.`,
  (/** @type {number} */ n) => `Tus tratos llegan ${n} % más lejos.`,
  (/** @type {number} */ n) => `Te dan ${n} % más de oro por lo que vendés.`,
  (/** @type {number} */ n) => `El hospital cura en ${n} % menos de tiempo.`,
  (/** @type {number} */ n) => `Los jinetes te cuestan ${n} % menos.`,
  (/** @type {number} */ n) => `Los fusileros te cuestan ${n} % menos.`,
  (/** @type {number} */ n) =>
    `Los cañones y las mulas te cuestan ${n} % menos.`,
];

/** What is going on in each of them, in the order of TIME in the rules: a title
 * and why it is so.
 * @type {[string, string][]} */
export const TIMES = [
  // Buenos Aires.
  ["Puerto abierto", "Entran efectos de ultramar y salen cueros y tasajo."],
  ["Bloqueo brasileño", "La escuadra del Brasil cierra el río: no entra nada de ultramar."],
  ["Puerto abierto", "Volvieron los barcos. El puerto compra y vende como antes."],
  ["Bloqueo francés", "Los franceses cierran el puerto: no entra nada de ultramar."],
  ["El auge de los cueros", "Nunca salieron tantos cueros. El puerto los paga mejor que nunca."],
  ["Bloqueo anglofrancés", "Ingleses y franceses cierran el puerto: no entra nada de ultramar."],
  ["Los años de la lana", "Las estancias se llenan de ovejas, y la ciudad compra también alimento."],
  // Montevideo.
  ["Puerto abierto", "El otro puerto del Río de la Plata compra y vende de todo."],
  ["Plaza realista sitiada", "La ciudad está cercada y casi no comercia por tierra."],
  ["Años revueltos", "La ocupación portuguesa deja el puerto abierto, pero con la mitad del movimiento."],
  ["En manos del enemigo", "En la guerra con el Brasil el puerto está cerrado para este lado."],
  ["Capital de un país nuevo", "Son sus mejores años: el puerto está lleno de barcos."],
  ["El Sitio Grande", "La ciudad está cercada por tierra y vive del mar."],
  ["Puerto abierto", "Terminó el sitio y vuelven las carretas."],
  // Córdoba.
  ["Años flacos", "Sin el mercado del Alto Perú vende menos, pero la universidad sigue."],
  ["La ciudad se recupera", "Vuelve a pagar bien los tejidos y los cueros."],
  // Tucumán.
  ["Ciudad de carretas", "Sus talleres arman las carretas que cruzan el país."],
  ["Cuartel del Ejército del Norte", "Hay una fábrica de fusiles que trabaja para la guerra."],
  ["Carretas y azúcar", "Se fue el ejército y volvieron los carreteros."],
  ["Años de guerra civil", "La pelea entre provincias frena los talleres."],
  ["Carretas y azúcar", "Los talleres vuelven a trabajar."],
  // Salta.
  ["La guerra gaucha", "No hay feria. Toda la frontera anda a caballo y armada."],
  ["La feria vuelve", "Hay mulas otra vez, aunque menos que antes de la guerra."],
  // Mendoza.
  ["Vino para el Litoral", "Salen arrias con vino y aguardiente."],
  ["El Ejército de los Andes", "La maestranza hace cañones y junta mulas para cruzar la cordillera."],
  ["Aduana en la cordillera", "El paso a Chile está abierto, con impuesto."],
  ["El engorde", "El ganado engorda acá y cruza a Chile: paga muy bien el alimento."],
  // Corrientes.
  ["Puerto del alto Paraná", "Salen tabaco y maderas río abajo."],
  ["La puerta de la yerba", "Revende la yerba que baja por el río Uruguay."],
  ["Guerra en el río", "Sigue vendiendo yerba, pero la guerra frena el río."],
  // Asunción.
  ["Yerba y tabaco", "Bajan baratos por el río."],
  ["El Paraguay de Francia", "El país está cerrado: vende poco y solo por trueque."],
  ["El país se abre", "Vuelven a bajar la yerba y el tabaco."],
  // Potosí.
  ["En manos realistas", "La guerra la tiene cerrada para este lado."],
  ["Los patriotas en Potosí", "La Casa de Moneda compra de todo y paga en plata."],
  ["En manos realistas", "La guerra la tiene cerrada para este lado."],
  ["Los patriotas en Potosí", "La Casa de Moneda compra de todo y paga en plata."],
  ["En manos realistas", "La guerra la tiene cerrada para este lado."],
  ["Plata buena", "Bolivia es un país nuevo, y Potosí paga en plata buena."],
  ["Moneda feble", "Sigue comprando, pero su plata rinde menos."],
  // La Paz.
  ["La guerra", "Casi siempre está cerrada. Algo de coca sale igual."],
  ["Coca y comercio con el Perú", "La ciudad más grande del Alto Perú vende su coca."],
  ["La quina", "Sale cáscara de quina para todo el mundo, y los hospitales la usan."],
  // Cochabamba.
  ["La guerra", "El granero del Alto Perú guarda para sí lo que tiene."],
  ["El granero de Bolivia", "Vende alimento barato."],
  // Chuquisaca.
  ["La guerra", "La universidad sigue, a media voz."],
  ["Capital de Bolivia", "Gobierno y universidad: salen leyes y maestros."],
  // Santiago de Chile.
  ["En manos realistas", "Está cerrada para los de este lado de la cordillera."],
  ["Chile independiente", "La casa de moneda compra y paga en oro."],
  ["La plata de Chañarcillo", "Hay más plata que nunca, y se nota en lo que paga."],
  // Valparaíso.
  ["Puerto chico", "Entran pocos efectos de ultramar, pero nunca se cierra."],
  ["El gran puerto del Pacífico", "Entran efectos de ultramar todo el año, y paga bien lo que cruza."],
];

/** Which part of the season it is, as the rules of these cities count it.
 * @param {number} begun how many chapters have begun */
export const chapterOf = (begun) => Math.max(0, begun - 1);

/** @param {Rule} rule
 * @param {number} city */
export const isMetropolis = (rule, city) => city > 0 && rule(640, city) === 1;

/** What a city is like in a chapter.
 * @param {Rule} rule
 * @param {number} city
 * @param {number} chapter */
export function timeOf(rule, city, chapter) {
  const row = rule(641, city, chapter);
  const said = (/** @type {number} */ what) => rule(642, row, what);
  const list = (/** @type {number} */ mask) =>
    [0, 1, 2, 3, 4, 5, 6].filter((n) => Math.floor(mask / 2 ** n) % 2);
  return {
    buys: list(said(5)),
    perk: said(2),
    row,
    sells: list(said(4)),
    share: said(3),
    /** The plain goods that it takes for gold: 0 food and 4 hides. */
    plain: [0, 4].filter((_, n) => Math.floor(said(7) / 2 ** n) % 2),
  };
}

/** The great city that helps a place, with what and how much. Only the nearest
 * counts.
 * @param {Rule} rule
 * @param {{ x: number, y: number }} place
 * @param {number} chapter
 * @param {(city: number) => number} fame what each city thinks of its caudillo */
export function helpFor(rule, { x, y }, chapter, fame) {
  let [city, cells] = [0, Number.POSITIVE_INFINITY];
  for (const n of GREAT) {
    const far = Math.hypot(rule(22, n, 0) - x, rule(22, n, 1) - y);
    if (far < cells) [city, cells] = [n, far];
  }
  const { perk, share } = timeOf(rule, city, chapter);
  const most = rule(644, perk) * share;
  if (!most || cells >= rule(652)) return { city, kind: 0, most: 0, part: 0 };
  return {
    city,
    kind: perk,
    /** With the best name there, from the same place. */
    most: rule(643, most, cells, 100),
    part: rule(643, most, cells, fame(city)),
  };
}
