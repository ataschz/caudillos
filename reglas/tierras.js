// The land of each faction: the provinces where its caudillos begin. The server
// holds everybody to it and the game shows it, so changing who begins where is
// changing this list and nothing else.
//
// Numbers are those of the provinces in the rules, and the factions go as in
// everywhere: Unitarios porteños, Liga del Interior, Federales bonaerenses,
// Federales del Litoral and Federales del Interior. The first of each is their
// cradle: what the game offers, and the one they stay close to when their land
// is full. A province may belong to more than one.

/** @type {number[][]} */
export const HOMELANDS = [
  [14, 1], // The Banda Oriental of the exiles, with more room, and Buenos Aires
  [5, 6, 7, 8], // Córdoba, Santiago del Estero, Tucumán, Salta
  [1], // Buenos Aires
  [2, 3, 4], // Santa Fe, Entre Ríos, Corrientes
  [10, 9, 11, 12, 13], // La Rioja, Catamarca, San Juan, Mendoza, San Luis
];
/** Whether whoever was invited may begin beside their friend, wherever that is.
 * Only among those of a faction: with anybody else each goes to their land. */
export const joins = (
  /** @type {number | null | undefined} */ host,
  /** @type {number} */ guest,
) => host === guest;
