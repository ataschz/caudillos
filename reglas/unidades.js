// The units of reglas/unidades.blood by name, for the server and the browser.
// An army is a list: lancers, riflemen, riders, carts and guns, and from place 5
// on, how many of those are of each of these, in the same order.
export const FIRST_UNIT = 5;
/** What the rules call the first of them. */
export const NAMED = 20;
/** `arm` is the one they are counted in: 2 lancers, 3 riflemen, 4 riders. */
export const UNITS = [
  {
    arm: 2,
    key: "milicia-lanza",
    one: "miliciano con lanza",
    many: "milicianos con lanza",
    title: "Milicia con lanza",
  },
  {
    arm: 3,
    key: "milicia-fusil",
    one: "miliciano con fusil",
    many: "milicianos con fusil",
    title: "Milicia con fusil",
  },
  {
    arm: 4,
    key: "milicia-caballo",
    one: "miliciano a caballo",
    many: "milicianos a caballo",
    title: "Milicia a caballo",
  },
  {
    arm: 4,
    key: "blandengue",
    one: "blandengue",
    many: "blandengues",
    title: "Blandengues",
  },
  {
    arm: 4,
    key: "montonero",
    one: "montonero",
    many: "montoneros",
    title: "Montoneros",
  },
  {
    arm: 2,
    key: "correntino",
    one: "lancero correntino",
    many: "lanceros correntinos",
    title: "Lanceros correntinos",
  },
  {
    arm: 3,
    key: "infante",
    one: "infante montado",
    many: "infantes montados",
    title: "Infantes montados",
  },
  {
    arm: 3,
    key: "cazador",
    one: "cazador",
    many: "cazadores",
    title: "Cazadores",
  },
  {
    arm: 2,
    key: "llanero",
    one: "llanero",
    many: "llaneros",
    title: "Llaneros",
  },
  {
    arm: 4,
    key: "granadero",
    one: "granadero a caballo",
    many: "granaderos a caballo",
    title: "Granaderos a caballo",
  },
  {
    arm: 4,
    key: "gaucho",
    one: "gaucho de Güemes",
    many: "gauchos de Güemes",
    title: "Gauchos de Güemes",
  },
];
/** An army with its units. Any other is 3 or 5 long. */
export const ARMY = FIRST_UNIT + UNITS.length;
