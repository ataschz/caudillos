// Who the indigenous nations were, where they lived and how to say it. Their
// numbers are in reglas/pueblos.blood, and the sources in docs/pueblos.md.
import { ask, points } from "./ayuda.js";
import { ago } from "./niebla.js";
import { safe } from "./game.js";

/** How each one builds, in the order of the rules. */
export const HOMES = ["toldos", "chozas", "ogas", "rukas", "techos"];
/** Who takes which name, what they call their land and who they were. */
export const NATIONS = [
  null,
  {
    name: "Ranqueles",
    self: "Rankülche, gente del carrizal",
    land: "Mamüll Mapu",
    camp: "Toldos ranqueles",
    text: "Viven en el país del monte, junto a las lagunas del caldenal, con sus caballadas y algo de siembra. Firmaron tratados con Buenos Aires y con Córdoba desde 1796 y dieron refugio a los unitarios vencidos.",
    war: "Sus malones reclaman raciones, responden a las entradas del ejército y buscan ganado.",
  },
  {
    name: "Gente de Salinas Grandes",
    self: "Boroganos. Desde 1834, los salineros de Calfucurá",
    land: "Salinas Grandes",
    camp: "Toldos de Salinas",
    text: "Llegaron de la Araucanía y manejan la sal, los tejidos y los caminos del ganado hacia la cordillera. Con Buenos Aires hacen un trato: raciones a cambio de paz.",
    war: "Cuando las raciones no llegan, el malón es también una forma de negociar.",
  },
  {
    name: "Pampas",
    self: "La gente de Catriel y Cachul",
    land: "Tapalqué",
    camp: "Toldos pampas",
    text: "Acampan sobre el arroyo Tapalqué y comercian ponchos y cueros en los pueblos de la frontera. Tienen tratados con Buenos Aires desde 1820 y a veces pelearon a su lado.",
    war: "",
  },
  {
    name: "Pehuenches",
    self: "Gente del pehuén",
    land: "Malargüe y Neuquén",
    camp: "Toldos pehuenches",
    text: "Suben a la cordillera en verano y bajan en invierno con su ganado, y viven del piñón y de la sal. Son aliados de Mendoza desde el siglo anterior y parlamentaron con San Martín antes del cruce de los Andes.",
    war: "",
  },
  {
    name: "Mapuche",
    self: "Gente de la tierra",
    land: "Araucanía",
    camp: "Rukas mapuche",
    text: "Son agricultores, tejedores y plateros, y viven en casas dispersas entre el Biobío y el Toltén. Defendieron esa frontera por casi tres siglos y en 1825 la acordaron con Chile en el parlamento de Tapihue.",
    war: "",
  },
  {
    name: "Manzaneros",
    self: "Huilliches de los valles del Limay",
    land: "País de las Manzanas",
    camp: "Toldos manzaneros",
    text: "Crían ganado en los valles del Limay y cuidan los pasos a Chile. Comercian con Carmen de Patagones y prefieren el parlamento a la guerra.",
    war: "",
  },
  {
    name: "Tehuelches",
    self: "Günün a küna, los del norte",
    land: "Río Negro y meseta",
    camp: "Toldos tehuelches",
    text: "Siguen a caballo al guanaco y al ñandú, y cambian de campamento con las estaciones. Venden cueros, quillangos y plumas en Carmen de Patagones.",
    war: "",
  },
  {
    name: "Moqoit",
    self: "En los papeles de la época, mocovíes",
    land: "Chaco austral",
    camp: "Casas moqoit",
    text: "Cazan y recolectan a caballo en bandas que deciden cada una por su cuenta. Con Santa Fe alternan años de paz y de guerra, y la frontera avanza sobre sus campos.",
    war: "Sus malones responden a ese avance y buscan ganado.",
  },
  {
    name: "Qom",
    self: "En los papeles de la época, tobas",
    land: "Entre el Bermejo y el arroyo del Rey",
    camp: "Casas qom",
    text: "Viven de la pesca, la caza, la algarroba y la miel, y son jinetes desde hace generaciones. Tratan y pelean con las ciudades del borde del Chaco según cómo las reciben.",
    war: "Sus malones responden a las entradas de los ejércitos y buscan ganado.",
  },
  {
    name: "Abipones",
    self: "De San Jerónimo del Sauce",
    land: "El Sauce",
    camp: "San Jerónimo del Sauce",
    text: "Acordaron con Santa Fe en 1824 y se instalaron en San Jerónimo del Sauce. Sus lanceros pelean junto a la provincia, que no siempre cumplió con ellos.",
    war: "",
  },
  {
    name: "Wichí",
    self: "Antes los llamaban matacos, un nombre despectivo",
    land: "Bermejo y Pilcomayo",
    camp: "Casas wichí",
    text: "Pescan en el Bermejo y el Pilcomayo, juntan algarroba y miel y tejen el chaguar. Muchos van por temporadas a trabajar en la zafra de Salta.",
    war: "",
  },
  {
    name: "Pilagá",
    self: "Gente del estero",
    land: "Estero del Pilcomayo",
    camp: "Casas pilagá",
    text: "Viven de la pesca, la caza y la recolección en los bañados del Pilcomayo. De ellos en esta época se sabe poco: casi nadie de las ciudades llegó hasta ahí.",
    war: "",
  },
  {
    name: "Ava guaraní",
    self: "En los papeles de la época, chiriguanos",
    land: "Pie de los Andes",
    camp: "Comunidad ava",
    text: "Cultivan maíz en comunidades al pie de la cordillera, entre Tarija y Santa Cruz. Cumbay, uno de sus jefes, apoyó la independencia, y hubo flecheros ava con Padilla.",
    war: "",
  },
  {
    name: "Charrúas",
    self: "Charrúas y minuanes",
    land: "Norte del río Negro",
    camp: "Toldos charrúas",
    text: "Pelearon junto a Artigas y son jinetes de los campos del norte oriental. En 1831 el ejército uruguayo los convocó y los atacó en Salsipuedes. Hubo sobrevivientes, y hoy hay comunidades charrúas.",
    war: "",
  },
  {
    name: "Kaingang",
    self: "Gente del monte",
    land: "Campos de Palmas y Guarapuava",
    camp: "Aldea kaingang",
    text: "Viven del piñón, la caza y la siembra en las tierras altas del sur del Brasil. Los estancieros avanzan sobre sus campos y sus jefes negocian para conservarlos.",
    war: "",
  },
];
/** Those who live inside the provinces: name, column, row, provinces, words. */
export const WITHIN = [
  [
    "Guaraníes de las Misiones",
    149,
    127,
    [4],
    "En Corrientes y las Misiones viven muchos guaraníes. Andresito Guacurarí, uno de ellos, gobernó las Misiones entre 1815 y 1819 y peleó con Artigas contra los portugueses.",
  ],
  [
    "Aymaras y quechuas",
    65,
    44,
    [16, 17, 18, 19],
    "Acá la mayoría de la gente es quechua o aymara. Trabajan las tierras de sus comunidades, llevan las recuas y pelean en todos los ejércitos, y en los tribunales por sus tierras.",
  ],
  [
    "Collas",
    69,
    80,
    [8],
    "En la Puna viven comunidades collas de pastores, salineros y arrieros. La disputa por la propiedad de esas tierras siguió todo el siglo.",
  ],
  [
    "Huarpes laguneros",
    55,
    165,
    [11, 12],
    "En las lagunas de Guanacache viven familias huarpes. Defendieron sus tierras con pleitos y con las armas, y muchos pelearon con Quiroga y con el Chacho.",
  ],
];
export const STANCES = [
  "En guerra con vos",
  "Desconfían de vos",
  "Ni amigos ni enemigos",
  "Amigos",
  "Aliados",
];
const COURSES = [
  "norte",
  "noreste",
  "este",
  "sudeste",
  "sur",
  "sudoeste",
  "oeste",
  "noroeste",
];
/** Where something is, seen from a place. */
export function course(from, to) {
  const angle = Math.atan2(to.x - from.x, from.y - to.y);
  return COURSES[(Math.round(angle / (Math.PI / 4)) + 8) % 8];
}
/** "Malón ranquel" in the middle of a sentence. */
export const raid = (name) => safe(name).replace(/^M/, "el m");
export const isRaid = (name) => /^Malón /.test(name ?? "");

/** Territories in cells: their corners and where the name goes. */
export function territories(rule) {
  return NATIONS.map((nation, id) => {
    if (!nation) return null;
    const corners = [];
    for (let i = 0; i < 40 && rule(110, id, i, 0) >= 0; i++)
      corners.push([rule(110, id, i, 0), rule(110, id, i, 1)]);
    let [area, x, y] = [0, 0, 0];
    corners.forEach(([a, b], i) => {
      const [c, d] = corners[(i + 1) % corners.length],
        k = a * d - c * b;
      area += k;
      x += (a + c) * k;
      y += (b + d) * k;
    });
    return { id, corners, x: x / area / 3, y: y / area / 3 };
  }).filter(Boolean);
}

/** A nation in the middle of a sentence, and what goes after it. */
export const they = (n) =>
  n === 2
    ? "la gente de Salinas Grandes"
    : `los ${NATIONS[n].name.replace(/^./, (c) => c.toLowerCase())}`;
export const They = (n) => they(n).replace(/^l/, "L");
export const verb = (n, many, one) => (Number(n) === 2 ? one : many);

/** What a raid is, when one comes and what can be done about it. */
export function raids({ draft, fmt, pace, rule, state }, n) {
  // Since the revision droughts come on their own, and the rest more apart.
  const hours = (which) => rule(40, which, state?.revision ? 1 : 0),
    long = (which) => fmt(hours(which) / pace()),
    temper = rule(94, n, 0),
    camps = `${fmt(rule(107, 0))} leguas`;
  const said = {
    0: `${They(n)} no ${verb(n, "mandan", "manda")} malones.`,
    1: `${They(n)} solo ${verb(n, "mandan", "manda")} malones cuando el trato está muy mal.`,
    2: `${They(n)} los ${verb(n, "mandan", "manda")} mientras no haya tratado ni amistad.`,
  }[temper];
  return ask(
    "¿Cómo funcionan los malones?",
    `<p>Un malón es una partida de una nación que viene a saquear un pueblo tuyo. Sale de un campamento a ${camps} o menos, hacia pueblos cercanos a tierra indígena. Cuanto más grande es el pueblo, más son. ${said}</p>
    ${points([
      [
        "Cuándo vienen",
        `Cada ${long(3)} a ${fmt((hours(3) + hours(4)) / pace())} horas pasa algo en uno de tus pueblos, y a veces es un malón. Avisa al menos ${long(0)} horas antes, o ${fmt((hours(0) + rule(150, 2)) / pace())} si ahí hay una capilla. Mientras dura tu protección no vienen.`,
      ],
      [
        "Evitarlo",
        `Con un tratado hay paz por ${String(rule(106, 3) / 24 / pace()).replace(".", ",")} días, y si un malón suyo ya venía, se vuelve. Si son amigos tampoco vienen. Y desde el aviso podés parlamentar: les pagás y se vuelven.`,
      ],
      [
        "Esperarlo",
        `Dejá tropa en el pueblo. La defensa la podés dirigir vos. Si lo rechazás, dejan animales y plata, y ganás hasta ${fmt(rule(233, 5))} de respeto. Defenderte no empeora el trato.`,
      ],
      [
        "Si ganan ellos",
        "Se llevan lo que el galpón no esconde, hasta lo que puedan cargar. El pueblo no se pierde. Vuelven despacio: los podés perseguir para recuperarlo, aunque eso baja un poco el trato.",
      ],
    ])}`,
    { key: "malones", draft, page: "malones" },
  );
}

/** Who saw some warriors and where, in words. */
export function sighting(threat, town, now) {
  const { seen } = threat;
  if (seen === undefined) return "";
  if (!seen)
    return "Se sabe que vienen, pero nadie tuyo los vio. Un mangrullo, un puesto, una marcha o un pueblo aliado te dirían cuántos son y por dónde andan.";
  const { by, x, y, at } = seen,
    far = Math.round(Math.hypot(x - town.x, y - town.y));
  const who =
    {
      aliado: () =>
        NATIONS[by.name]
          ? `Te ${verb(by.name, "avisan", "avisa")} ${they(Number(by.name))}`
          : "Te avisan tus aliados",
      mangrullo: () => `Los vieron desde ${safe(by.name)}`,
      puesto: () => `Los vio la guardia de ${safe(by.name)}`,
      pueblo: () => `Los vieron desde ${safe(by.name)}`,
      marcha: () =>
        ({
          chasqui: "Los vio un chasqui tuyo",
          comercio: "Los vieron tus carretas",
          venta: "Los vieron tus carretas",
          abasto: "Los vieron tus carretas",
          fundar: "Los vieron tus colonos",
        })[by.name] ?? "Los vio tu tropa en marcha",
    }[by.kind]?.() ?? "Los vieron";
  const since = now - at < 90_000 ? "ahora" : ago(now - at);
  return far < 2
    ? `${who} ${since}, a las puertas de ${safe(town.name)}.`
    : `${who} ${since}, ${far} leguas al ${course(town, seen)} de ${safe(town.name)}.`;
}
/** Moves a name up or down, whichever is nearer, until it is clear of the
 * names of the provinces: [left, middle, right, height] of each one. */
export function aside(signed, [x, y], [half, size]) {
  let top = y;
  for (const [left, middle, right, height] of signed) {
    const room = (height + size) * 0.5;
    if (x + half < left || x - half > right || Math.abs(top - middle) >= room)
      continue;
    top = middle + (top > middle ? room : -room);
  }
  return [x, top];
}
