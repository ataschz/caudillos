// The numbers of the Cartilla that no rule gives, which the pages write with
// {fijo ...}. All of them are here, with what each one is: a new one is not
// taken until somebody adds it, and has to say why it is not asked of the
// rules. Whatever the code can prove is proved in juego/tests/cartilla.test.js.
import { OUTER, PLACES } from "../../reglas/lugares.js";

/** A scale that begins and ends there. */
const SCALE = "es la escala, de una punta a la otra",
  /** The rest of the line is counted for so many. */
  EACH = "es para cuántos se dice lo demás del renglón",
  /** The level or the amount of an example, which the rule of that line is asked
   * about. */
  EXAMPLE = "es el ejemplo: el mismo que se le pide a la regla en ese renglón",
  /** Something that is counted by looking at the page or the screen. */
  SEEN = "es lo que se cuenta a la vista";
const text = (path) => ({ path });
/** From 14 and from 18, and up to 49. `in` is where it is written. */
const AGES = {
    why: "las edades son los grupos de gente",
    in: text("reglas/poblacion.blood"),
    says: /to 13, 14 to 17, 18 to 49, and 50 or more/,
  },
  TOWNS = {
    why: "un pueblo más por cada cinco niveles de comandancia, hasta el 10",
    in: text("servidor/src/mundo.ts"),
    says: /limit: 1 \+ sum\(towns\.map\(\(t\) => Math\.floor\(t\.levels\[HOME\] \/ 5\)\)\)/,
  },
  FAMILIES = {
    why: "las familias de tropa: lanceros, fusileros y jinetes",
    test: (rule) => rule(8, 2, 0) * rule(8, 3, 0) * rule(8, 4, 0) > 0,
  },
  POSTS = {
    why: "el primer nivel que deja tener uno más",
    test: (rule) =>
      rule(56, 2, 4) > rule(56, 2, 3) && rule(56, 2, 8) > rule(56, 2, 7),
  };

/** By page, what each one is: words, or how it is proved besides. */
export const FIXED = {
  "arbol-diplomacia": { dos: SEEN },
  "arbol-gente": { 13: AGES, 14: AGES, 17: AGES, 18: AGES, 49: AGES },
  "arbol-guerra": { 0: SCALE },
  "arbol-lealtad": { 0: SCALE, 100: SCALE },
  "arbol-metropolis": { dos: SEEN },
  "arbol-tropas": { tres: FAMILIES },
  batalla: { tres: SEEN },
  cabildo: { dos: SEEN },
  caminos: { cien: EACH },
  campo: {
    10: EXAMPLE,
    cinco: SEEN,
    diez: {
      why: "los lugares de alrededor del pueblo",
      test: () =>
        PLACES.filter((p, n) => p && "lot" in p && !OUTER.includes(n)).length +
          4 ===
        10,
    },
  },
  canones: { 1: EXAMPLE, 10: EXAMPLE },
  capital: { 100: SCALE },
  chasquis: { 10: EXAMPLE },
  "comercio-ciudades": {
    0: SCALE,
    100: SCALE,
    dos: EXAMPLE,
    tres: EXAMPLE,
    una: EXAMPLE,
  },
  conquista: { 1: EACH },
  contrabandistas: { 100: EACH },
  crisis: { 100: EACH },
  doctrinas: { tres: FAMILIES },
  empezar: { 1: TOWNS },
  envios: { 10: EXAMPLE },
  espiar: { 5: EXAMPLE, 50: EXAMPLE, tres: EXAMPLE },
  establo: { 6: EXAMPLE, 14: EXAMPLE, cuatro: SEEN },
  fundar: { 5: TOWNS, 10: TOWNS },
  generos: { cien: EACH },
  gente: { 1: EXAMPLE },
  hospital: { 10: EXAMPLE },
  iglesia: { 0: SCALE, 100: SCALE },
  lealtad: { 0: SCALE, 1: EACH, 100: SCALE },
  leva: { 14: AGES, 17: AGES, 18: AGES, 49: AGES },
  limite: { 400: EXAMPLE },
  "lugares-ricos": { uno: SEEN },
  malones: { 50: EXAMPLE },
  mangrullo: { 10: EXAMPLE },
  mapa: { 10: EXAMPLE, "«120, 85»": SEEN },
  mercado: { 100: EACH },
  minas: { 1: EXAMPLE, "la mitad": SEEN },
  montar: { 10: EXAMPLE },
  naciones: { 100: SCALE, "−100": SCALE },
  obras: { 5: EXAMPLE, 8: EXAMPLE, 9: EXAMPLE, 10: EXAMPLE },
  pactos: { dos: SEEN },
  provisiones: { 30: EXAMPLE },
  puestos: { 4: POSTS, 8: POSTS },
  respeto: { 0: SCALE, 100: SCALE },
  sitio: {
    0: SCALE,
    1: EACH,
    30: EXAMPLE,
    60: EXAMPLE,
    100: EXAMPLE,
    dos: SEEN,
    tres: {
      why: "los vicios distintos que cuentan",
      in: text("reglas/lealtad.blood"),
      says: /const VICES: f64 = 3\.0/,
    },
    "un día": {
      why: "lo más que se cobra de una vez",
      in: text("servidor/src/parlamento.ts"),
      says: /no más que lo que \$\{outside\.user\} produce en un día/,
    },
  },
  temporada: {
    1810: {
      why: "el año en que empieza la Crónica",
      in: text("juego/src/cronica.js"),
      says: /1810/,
    },
    1852: {
      why: "el año en que termina",
      in: text("docs/historia.md"),
      says: /1852/,
    },
  },
  tratos: { 3: EXAMPLE, 10: EXAMPLE },
  tropa: { 10: EXAMPLE, 18: AGES, 49: AGES, tres: FAMILIES },
  unidades: { dos: SEEN },
  viveres: {
    1: {
      why: "la carreta de víveres puede salir del camino hasta la casilla vecina en cada extremo",
      in: text("reglas/viveres.js"),
      says: /a = x - 1; a <= x \+ 1[^]*b = y - 1; b <= y \+ 1/,
    },
  },
  zanja: { tres: SEEN },
};

/** What is written in the pages and is not here, and the other way around. */
export function unlisted(pages) {
  const wrong = [];
  for (const { id, fixed } of pages) {
    const known = FIXED[id] ?? {};
    for (const value of fixed)
      if (!Object.hasOwn(known, value))
        wrong.push(
          `${id}.md: {fijo ${value}} es nuevo. Si lo da una regla, pedíselo a ella. Si no, sumalo a juego/tools/fijos.js y decí qué es`,
        );
    for (const value of Object.keys(known))
      if (!fixed.includes(value))
        wrong.push(`${id}.md ya no dice {fijo ${value}}: sacalo de fijos.js`);
  }
  for (const id of Object.keys(FIXED))
    if (!pages.some((p) => p.id === id))
      wrong.push(`${id}: está en fijos.js y no hay una página así`);
  return wrong;
}
