// Lays the old roads over the table of cells of reglas/country.blood: post
// roads and postas of around 1829. Run it after tools/mapa.mjs, and then
// tools/pasos.mjs, which says where the rivers and the Andes are crossed.
//   node tools/caminos.mjs [picture.svg]
import { readFileSync, writeFileSync } from "node:fs";
const COLS = 228,
  ROWS = 248,
  WEST = -74.6,
  NORTH = -14.2,
  DLON = 0.125,
  DLAT = 0.11,
  ROAD = 128;
const file = "../reglas/country.blood";
const source = readFileSync(file, "utf8");
const table = source.match(/COUNTRY: \[u8; \d+\] = \[([^\]]*)\]/);
const cells = table[1].match(/\d+(?=u8)/g).map((v) => Number(v) & 127);
const list = (name) =>
  source
    .match(new RegExp(`${name}: \\[u8; 36\\] = \\[([^\\]]*)\\]`))[1]
    .match(/\d+(?=u8)/g)
    .map(Number);
const [cx, cy] = [list("CITY_X"), list("CITY_Y")];
const cities = {
  BuenosAires: 1,
  SantaFe: 2,
  Parana: 3,
  Corrientes: 4,
  Cordoba: 5,
  Santiago: 6,
  Tucuman: 7,
  Salta: 8,
  Catamarca: 9,
  LaRioja: 10,
  SanJuan: 11,
  Mendoza: 12,
  SanLuis: 13,
  Montevideo: 14,
  Asuncion: 15,
  LaPaz: 16,
  Cochabamba: 17,
  Chuquisaca: 18,
  Potosi: 19,
  SantaCruz: 20,
  LaSerena: 21,
  SantiagoChile: 22,
  Concepcion: 23,
  PortoAlegre: 24,
  SaoPaulo: 25,
  Cuiaba: 26,
  Jujuy: 27,
  Tarija: 28,
  Oruro: 29,
  Colonia: 30,
  Valparaiso: 31,
  Arroyo: 32,
  RioCuarto: 33,
  VillaRica: 34,
  Copiapo: 35,
  RioGrande: 36,
};
// Kinds of stop: 0 posta and 2 mountain pass. Where the road crosses a river or
// the ridge it only goes by: those are of tools/pasos.mjs.
const [P, F, M] = [0, null, 2];
const stops = {
  Lujan: ["Posta de Luján", P, -59.12, -34.57],
  Arrecifes: ["Posta de Arrecifes", P, -60.1, -34.06],
  CruzAlta: ["Posta de Cruz Alta", P, -61.81, -33.01],
  Fraile: ["Posta del Fraile Muerto", P, -62.69, -32.63],
  Segundo: ["Posta del Río Segundo", P, -63.91, -31.65],
  Yaco: ["Posta de Sinsacate", P, -64.09, -30.94],
  Portezuelo: ["Posta del Portezuelo", P, -64.0, -29.9],
  Loreto: ["Posta de Loreto", P, -64.19, -28.3],
  Trancas: ["Posta de Trancas", P, -65.28, -26.23],
  Yatasto: ["Posta de Yatasto", P, -64.97, -25.55],
  Humahuaca: ["Quebrada de Humahuaca", M, -65.35, -23.2],
  Quiaca: ["Posta de La Quiaca", P, -65.59, -22.1],
  Tupiza: ["Posta de Tupiza", P, -65.72, -21.44],
  Cotagaita: ["Paso de Cotagaita", M, -65.66, -20.82],
  Challapata: ["Posta de Challapata", P, -66.77, -18.9],
  Sica: ["Posta de Sica Sica", P, -67.74, -17.33],
  Aiquile: ["Posta de Aiquile", P, -65.18, -18.2],
  Samaipata: ["Paso de Samaipata", M, -63.87, -18.18],
  Morro: ["Posta de El Morro", P, -65.47, -33.2],
  Desaguadero: ["Vado del Desaguadero", F, -67.15, -33.4],
  Uspallata: ["Posta de Uspallata", P, -69.35, -32.6],
  Cumbre: ["Paso de la Cumbre", F, -70.02, -32.83],
  Andes: ["Posta de Los Andes", P, -70.6, -32.83],
  Nicolas: ["Posta de San Nicolás", P, -60.22, -33.36],
  Rosario: ["Posta del Rosario", P, -60.68, -32.95],
  Tio: ["Posta del Tío", P, -62.83, -31.38],
  Bajada: ["Cruce del Paraná", F, -60.52, -31.68],
  Esquina: ["Posta de Esquina", P, -59.45, -30.05],
  Goya: ["Posta de Goya", P, -59.2, -29.14],
  Patria: ["Paso de la Patria", F, -58.57, -27.28],
  Neembucu: ["Posta de Ñeembucú", P, -58.2, -26.6],
  Itapua: ["Paso de Itapúa", F, -55.95, -27.38],
  Nogoya: ["Posta de Nogoyá", P, -59.79, -32.4],
  Paysandu: ["Paso de Paysandú", F, -58.05, -32.35],
  Salto: ["Paso del Salto Grande", F, -57.95, -31.3],
  Yapeyu: ["Posta de Yapeyú", P, -56.86, -29.47],
  Borja: ["Paso de São Borja", F, -56.02, -28.66],
  Durazno: ["Paso del Durazno", F, -56.52, -33.38],
  Plata: ["Cruce del Plata", F, -58.12, -34.5],
  Maldonado: ["Posta de Maldonado", P, -55.0, -34.8],
  Teresa: ["Posta de Santa Teresa", P, -53.55, -33.95],
  RioPardo: ["Posta de Rio Pardo", P, -52.4, -29.99],
  Lages: ["Posta de Lages", P, -50.33, -27.8],
  Curitiba: ["Posta de Curitiba", P, -49.35, -25.43],
  Sorocaba: ["Posta de Sorocaba", P, -47.46, -23.5],
  Franca: ["Posta de Franca", P, -47.6, -20.54],
  Paranaiba: ["Paso del Paranaíba", F, -51.2, -19.7],
  Chiquitos: ["Posta de Chiquitos", P, -60.74, -17.85],
  Matias: ["Posta de San Matías", P, -58.4, -16.36],
  Villa: ["Posta de Villa Real", P, -57.35, -23.4],
  Corumba: ["Paso de Corumbá", F, -57.55, -19.1],
  Fertil: ["Posta del Valle Fértil", P, -67.47, -30.63],
  Chamical: ["Posta de los Llanos", P, -66.31, -30.36],
  CruzEje: ["Posta de Cruz del Eje", P, -64.8, -30.73],
  AguaNegra: ["Paso de Agua Negra", F, -69.8, -30.2],
  Belen: ["Posta de Belén", P, -67.03, -27.65],
  SanFrancisco: ["Paso de San Francisco", F, -68.3, -26.9],
  Vallenar: ["Posta del Huasco", P, -70.76, -28.57],
  Illapel: ["Posta de Illapel", P, -71.1, -31.63],
  Quillota: ["Posta de Quillota", P, -71.25, -32.83],
  Rancagua: ["Posta de Rancagua", P, -70.75, -34.17],
  Talca: ["Paso del Maule", F, -71.66, -35.5],
  Chillan: ["Posta de Chillán", P, -72.1, -36.6],
  Monte: ["Guardia del Monte", P, -58.8, -35.44],
  Dolores: ["Posta de Dolores", P, -57.75, -36.31],
  Tandil: ["Fuerte Independencia", P, -59.13, -37.32],
  Salto2: ["Guardia del Salto", P, -60.25, -34.3],
  Melincue: ["Fortín Melincué", P, -61.45, -33.66],
  Carlota: ["Fortín La Carlota", P, -63.3, -33.42],
  SanCarlos: ["Fuerte San Carlos", P, -69.04, -33.77],
  SanRafael: ["Fuerte San Rafael", P, -68.35, -34.6],
};
const roads = [
  "BuenosAires Lujan Arrecifes CruzAlta Fraile Segundo Cordoba Yaco Portezuelo Loreto Santiago Tucuman Trancas Yatasto Salta Jujuy Humahuaca Quiaca Tupiza Cotagaita Potosi Challapata Oruro Sica LaPaz",
  "Potosi Chuquisaca Aiquile Cochabamba Oruro",
  "Aiquile Samaipata SantaCruz",
  "Tupiza Tarija",
  "Fraile RioCuarto Morro SanLuis Desaguadero Mendoza Uspallata Cumbre Andes SantiagoChile",
  "SantiagoChile Valparaiso",
  "Arrecifes Nicolas Rosario SantaFe Bajada Parana Esquina Goya Corrientes Patria Neembucu Asuncion",
  "SantaFe Tio Cordoba",
  "Asuncion VillaRica Itapua Corrientes",
  "Parana Nogoya Arroyo Paysandu Durazno Montevideo",
  "Paysandu Salto Yapeyu Borja RioPardo PortoAlegre",
  "Borja Itapua",
  "BuenosAires Plata Colonia Montevideo Maldonado Teresa RioGrande PortoAlegre Lages Curitiba Sorocaba SaoPaulo",
  "SaoPaulo Franca Paranaiba Cuiaba",
  "SantaCruz Chiquitos Matias Cuiaba",
  "Asuncion Villa Corumba Cuiaba",
  "Mendoza SanJuan Fertil LaRioja Catamarca Tucuman",
  "LaRioja Chamical CruzEje Cordoba",
  "SanJuan AguaNegra LaSerena",
  "Catamarca Belen SanFrancisco Copiapo Vallenar LaSerena Illapel Quillota SantiagoChile Rancagua Talca Chillan Concepcion",
  "Quillota Andes",
  "BuenosAires Monte Dolores Tandil",
  "Lujan Salto2 Melincue Carlota RioCuarto",
  "Mendoza SanCarlos SanRafael",
];
const at = (name) => {
  if (cities[name]) return [cx[cities[name] - 1], cy[cities[name] - 1]];
  const [, , lon, lat] = stops[name];
  return [Math.floor((lon - WEST) / DLON), Math.floor((NORTH - lat) / DLAT)];
};
const laid = new Set();
/** The easiest way between two places, by land unless there is no other. */
function lay(from, to) {
  const [ax, ay] = at(from),
    [bx, by] = at(to);
  const goal = by * COLS + bx,
    first = ay * COLS + ax;
  const toil = (i) => {
    if (laid.has(i)) return 0.55;
    const t = cells[i];
    if (!t) return 7;
    return [1, 1.15, 2, 1.7][t >> 5] + (i % 7) * 0.012;
  };
  const cost = new Map([[first, 0]]),
    back = new Map(),
    open = [[0, first]];
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i;
    const [d, i] = open.splice(k, 1)[0];
    if (i === goal) break;
    if (d > cost.get(i)) continue;
    const [x, y] = [i % COLS, Math.floor(i / COLS)];
    for (let n = 0; n < 9; n++) {
      const [u, v] = [x + (n % 3) - 1, y + Math.floor(n / 3) - 1];
      if (n === 4 || u < 0 || v < 0 || u >= COLS || v >= ROWS) continue;
      const j = v * COLS + u,
        c = d + ((toil(i) + toil(j)) / 2) * Math.hypot(u - x, v - y);
      if (c >= (cost.get(j) ?? Infinity)) continue;
      cost.set(j, c);
      back.set(j, i);
      open.push([c, j]);
    }
  }
  const way = [goal];
  while (way[0] !== first) way.unshift(back.get(way[0]));
  return way;
}
const lines = roads.map((text) => {
  const names = text.split(" ");
  const way = [];
  for (let n = 1; n < names.length; n++) {
    const part = lay(names[n - 1], names[n]);
    for (const i of part) laid.add(i);
    way.push(...(n > 1 ? part.slice(1) : part));
  }
  return way;
});
const marked = cells.map((v, i) => v + (laid.has(i) ? ROAD : 0));
const fords = Object.entries(stops).flatMap(([key, [name, kind]]) =>
  kind === F ? [] : [[...at(key), kind, name]],
);
for (const [x, y, , name] of fords)
  if (!laid.has(y * COLS + x)) throw new Error(`${name} is off the road`);
const rows = Array.from(
  { length: ROWS },
  (_, r) =>
    "    " +
    marked
      .slice(r * COLS, r * COLS + COLS)
      .map((v) => v + "u8")
      .join(","),
).join(",\n");
const head =
  "/// The highest bit: the cell is on one of the old roads (tools/caminos.mjs).\n";
writeFileSync(
  file,
  (source.includes(head)
    ? source
    : source.replace("/// Written by", head + "/// Written by")
  ).replace(table[0], `COUNTRY: [u8; ${cells.length}] = [\n${rows}\n]`),
);
const column = (k) => fords.map((f) => f[k] + "u8").join(",");
writeFileSync(
  "../reglas/postas.blood",
  `/// Places of the old roads where an outpost is worth the trouble: 0 posta and 2
/// mountain pass. The crossings are in rios.blood. Written by tools/caminos.mjs.
namespace dominios

const STOPS: u64 = ${fords.length}
const STOP_X: [u8; ${fords.length}] = [${column(0)}]
const STOP_Y: [u8; ${fords.length}] = [${column(1)}]
const STOP_KIND: [u8; ${fords.length}] = [${column(2)}]
`,
);
// The browser draws the lines. Each one is a first cell and a digit per step.
const chain = (way) =>
  way
    .slice(1)
    .map((i, n) => {
      const j = way[n];
      const dx = (i % COLS) - (j % COLS),
        dy = Math.floor(i / COLS) - Math.floor(j / COLS);
      return (dy + 1) * 3 + dx + 1;
    })
    .join("");
writeFileSync(
  "src/postas.js",
  `// The old roads, written by tools/caminos.mjs. Do not edit by hand.
/** First column and row, and a digit for each step: row * 3 + column, both from -1. */
export const lines = ${JSON.stringify(lines.map((w) => [w[0] % COLS, Math.floor(w[0] / COLS), chain(w)]))};
/** Column, row, kind (0 posta, 2 mountain pass) and name, as in postas.blood. */
export const stops = ${JSON.stringify(fords)};
`,
);
console.log(laid.size, "cells of road,", fords.length, "stops");
if (process.argv[2])
  writeFileSync(
    process.argv[2],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COLS * 9} ${ROWS * 9}">${lines
      .map(
        (w) =>
          `<polyline fill="none" stroke="#c22" stroke-width="6" points="${w.map((i) => `${(i % COLS) * 9 + 4},${Math.floor(i / COLS) * 9 + 4}`).join(" ")}"/>`,
      )
      .join("")}</svg>`,
  );
