// The units of reglas/unidades.blood by name, for the server and the browser.
// An army is a list: lancers, riflemen, riders, carts and guns, and from place 5
// on, how many of those are of each of these, in the same order.
export const FIRST_UNIT = 5;
/** What the rules call the first of them. */
export const NAMED = 20;
export const UNITS = [
  { key: "milicia-lanza", one: "miliciano con lanza", many: "milicianos con lanza", title: "Milicia con lanza" },
  { key: "milicia-fusil", one: "miliciano con fusil", many: "milicianos con fusil", title: "Milicia con fusil" },
  { key: "milicia-caballo", one: "miliciano a caballo", many: "milicianos a caballo", title: "Milicia a caballo" },
  { key: "blandengue", one: "blandengue", many: "blandengues", title: "Blandengues" },
  { key: "montonero", one: "montonero", many: "montoneros", title: "Montoneros" },
  { key: "correntino", one: "lancero correntino", many: "lanceros correntinos", title: "Lanceros correntinos" },
  { key: "infante", one: "infante montado", many: "infantes montados", title: "Infantes montados" },
  { key: "cazador", one: "cazador", many: "cazadores", title: "Cazadores" },
  { key: "llanero", one: "llanero", many: "llaneros", title: "Llaneros" },
  { key: "granadero", one: "granadero a caballo", many: "granaderos a caballo", title: "Granaderos a caballo" },
  { key: "gaucho", one: "gaucho de Güemes", many: "gauchos de Güemes", title: "Gauchos de Güemes" },
];
/** An army with its units. Any other is 3 or 5 long. */
export const ARMY = FIRST_UNIT + UNITS.length;
