// Las medallas de quienes ayudan con el juego, acuñadas con luz sobre un relieve:
//   CHROME=<chromium> node tools/insignia.mjs [colaborador cazador]
// Salen las grandes: art/insignia.webp, la de colaborador, y
// art/insignia-cazador.webp. Sin nombres hace todas. Las chicas son los SVG de
// src/insignia.js.
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const AQUI = path.dirname(fileURLToPath(import.meta.url)),
  ARTE = path.join(AQUI, "../art"),
  [W, H] = [600, 840],
  // El centro del disco y su radio.
  [X, Y, R] = [300, 618, 200];
const letra = (() => {
  for (const raiz of ["../node_modules", "../../node_modules"]) {
    const carpeta = path.join(AQUI, raiz, "@fontsource/unna/files");
    try {
      const nombre = readdirSync(carpeta).find((f) =>
        /latin-700-normal\.woff2$/.test(f),
      );
      return readFileSync(path.join(carpeta, nombre)).toString("base64");
    } catch {}
  }
  throw new Error("Falta la letra: corré bun install");
})();

// El alto de cada parte es su opacidad: 0 es el fondo del cuño y 1 lo que más sale.
const vuelta = (n, radio, dibujo) =>
  Array.from(
    { length: n },
    (_, i) =>
      `<g transform="rotate(${(360 * i) / n}) translate(0 ${-radio})">${dibujo}</g>`,
  ).join("");
const barbas = Array.from({ length: 13 }, (_, i) => {
  const y = -104 + i * 12.5;
  return `<path d="M0 ${y + 15}L46 ${y - 12}M0 ${y + 15}L-46 ${y - 12}"/>`;
}).join("");
const pluma = `<g mask="url(#barbas)"><path opacity=".62" d="M3 -136C40 -108 45 -30 17 44L12 34 9 54 2 58 -5 54C-34 28 -44 -40 -28 -92L-20 -82 -17 -106C-12 -118 -5 -128 3 -136Z"/></g>
  <path d="M2 -128Q7 -30 2.5 60L5 104 0 136 -5 104 -2.5 60Q2 -30 2 -128Z"/>`;
const pincel = `<path opacity=".8" d="M0 -136C7 -132 7 -112 5 -90L9 34H-9L-5 -90C-7 -112 -7 -132 0 -136Z"/>
  <path d="M-10 36H10L12 70H-12Z"/><path opacity=".5" d="M-13 44H13V49H-13ZM-13 58H13V63H-13Z"/>
  <path opacity=".75" d="M-12 72H12C19 92 8 112 0 136 -8 112 -19 92 -12 72Z"/>`;
const pata = (d) =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
const bicho = `<g opacity=".8">${[-1, 1]
  .map(
    (s) =>
      `<g transform="scale(${s} 1)">${["M40 -28L78 -48 92 -84", "M50 14H100L114 32", "M42 52L76 74 84 108", "M14 -88Q22 -116 48 -120"].map(pata).join("")}</g>`,
  )
  .join("")}</g>
  <path opacity=".9" d="M-34 -58C-34 -104 34 -104 34 -58Z"/>
  <g mask="url(#alas)"><path opacity=".72" d="M-46 -46H46C66 -6 60 88 0 106C-60 88 -66 -6 -46 -46Z"/></g>
  ${[
    [27, -12, 9],
    [31, 27, 11],
    [20, 63, 8],
  ]
    .flatMap(([x, y, r]) =>
      [-1, 1].map((s) => `<circle cx="${s * x}" cy="${y}" r="${r}"/>`),
    )
    .join("")}`;
/** Lo que cambia de una a otra: el archivo, lo que dice, el dibujo y el metal. */
const MEDALLAS = {
  colaborador: {
    archivo: "insignia.webp",
    dice: "COLABORADOR",
    cuerpo: 43,
    dibujo: `<g transform="translate(0 2) scale(.9)">
    <g transform="rotate(-41)">${pincel}</g>
    <g transform="rotate(41)">${pluma}</g>
  </g>`,
    cinta: "#5e97bd",
    disco: ["#fbf9f2", "#cfccc3", "#e9e6dc", "#a5a298", "#c9c5b9"],
    barra: ["#f7f5ee", "#b9b5aa", "#8d897e", "#d3cfc4"],
    remache: "#ddd9ce",
    luz: "#f3f0e6",
    patina: "#2a2118",
  },
  cazador: {
    archivo: "insignia-cazador.webp",
    dice: "CAZADOR DE BUGS",
    cuerpo: 35,
    dibujo: `<g transform="translate(0 4) scale(.8)">${bicho}</g>`,
    cinta: "#6b3fa0",
    disco: ["#efe0ff", "#b48be6", "#d3b4f7", "#8557c0", "#b48be6"],
    barra: ["#efe2ff", "#a985d6", "#6f489f", "#c3a3ea"],
    remache: "#d9c2f5",
    luz: "#e6d3ff",
    patina: "#2a1140",
  },
};
const relieve = ({ dice, dibujo }) => `
  <circle r="${R}" opacity=".3"/>
  <path fill-rule="evenodd" opacity=".85" d="M0 ${-R}A${R} ${R} 0 1 1 -.1 ${-R}ZM0 ${12 - R}A${R - 12} ${R - 12} 0 1 0 .1 ${12 - R}Z"/>
  ${vuelta(76, R - 21, '<ellipse rx="4.4" ry="8" transform="rotate(34)" opacity=".85"/>')}
  <circle r="${R - 33}" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>
  <circle r="${R - 74}" fill="none" stroke="#fff" stroke-width="2.5" opacity=".5"/>
  <g class="letra"><text><textPath href="#arriba" startOffset="50%">${dice}</textPath></text>
  <text><textPath href="#abajo" startOffset="50%">CAUDILLOS</textPath></text></g>
  ${[-1, 1].map((s) => `<path transform="translate(${s * 147} 22) scale(.8)" d="M0 -13L4 -4 13 0 4 4 0 13 -4 4 -13 0 -4 -4Z"/>`).join("")}
  ${dibujo}`;

const franja = (x, ancho, color) =>
  `<rect x="${x}" y="60" width="${ancho}" height="380" fill="${color}"/>`;
const tonos = (colores, cortes) =>
  colores
    .map((c, i) => `<stop offset="${cortes[i]}" stop-color="${c}"/>`)
    .join("");
const dibujar = (
  m,
) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <linearGradient id="plata" x1=".1" y1="0" x2=".85" y2="1">${tonos(m.disco, [0, 0.34, 0.55, 0.78, 1])}</linearGradient>
  <linearGradient id="barra" x1="0" y1="0" x2="0" y2="1">${tonos(m.barra, [0, 0.45, 0.6, 1])}</linearGradient>
  <linearGradient id="pliegue"><stop stop-color="#000" stop-opacity=".34"/><stop offset=".1" stop-color="#fff" stop-opacity=".18"/><stop offset=".3" stop-color="#000" stop-opacity=".1"/><stop offset=".52" stop-color="#fff" stop-opacity=".2"/><stop offset=".74" stop-color="#000" stop-opacity=".14"/><stop offset=".9" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>
  <linearGradient id="caida" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1a0d05" stop-opacity=".55"/><stop offset=".12" stop-color="#1a0d05" stop-opacity="0"/><stop offset=".7" stop-color="#1a0d05" stop-opacity="0"/><stop offset="1" stop-color="#1a0d05" stop-opacity=".5"/></linearGradient>
  <mask id="barbas" maskUnits="userSpaceOnUse" x="-60" y="-140" width="120" height="280"><rect x="-60" y="-140" width="120" height="280" fill="#fff"/><g stroke="#000" stroke-opacity=".5" stroke-width="3">${barbas}</g></mask>
  <mask id="alas" maskUnits="userSpaceOnUse" x="-80" y="-60" width="160" height="180"><rect x="-80" y="-60" width="160" height="180" fill="#fff"/><path d="M0 -50V110" stroke="#000" stroke-width="7"/></mask>
  <path id="arriba" d="M${-(R - 66)} 0A${R - 66} ${R - 66} 0 0 1 ${R - 66} 0"/>
  <path id="abajo" d="M${-(R - 41)} 0A${R - 41} ${R - 41} 0 0 0 ${R - 41} 0"/>
  <clipPath id="disco"><circle r="${R}"/></clipPath>
  <clipPath id="cinta"><path d="M194 60H406V356L322 426H278L194 356Z"/></clipPath>
  <filter id="cuno" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="8" result="uso"/>
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="alto"/>
    <feDiffuseLighting in="alto" surfaceScale="9" diffuseConstant="1.18" lighting-color="${m.luz}" result="luz"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting>
    <feSpecularLighting in="alto" surfaceScale="8" specularConstant=".85" specularExponent="22" lighting-color="#fffdf4" result="brillo"><feDistantLight azimuth="235" elevation="50"/></feSpecularLighting>
    <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="ancho"/>
    <feComposite in="ancho" in2="alto" operator="arithmetic" k2="2.6" k3="-2.6" result="hondo"/>
    <feFlood flood-color="${m.patina}"/><feComposite in2="hondo" operator="in" result="patina"/>
    <feColorMatrix in="uso" values="0 0 0 0 .2  0 0 0 0 .16  0 0 0 0 .1  1.1 0 0 0 -.62" result="manchas"/>
    <feMerge><feMergeNode in="luz"/><feMergeNode in="manchas"/><feMergeNode in="patina"/><feMergeNode in="brillo"/></feMerge>
  </filter>
  <filter id="trama" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".9 .22" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .06  0 1.5 0 0 -.62"/></filter>
  <filter id="sombra" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#120803" flood-opacity=".6"/></filter>
</defs>
<g filter="url(#sombra)"><g clip-path="url(#cinta)">
  ${franja(194, 212, "#f1ebdb")}${franja(194, 66, m.cinta)}${franja(340, 66, m.cinta)}
  ${[268, 329].map((x) => franja(x, 3, m.cinta)).join("")}
  <rect x="194" y="60" width="212" height="380" fill="url(#pliegue)"/><rect x="194" y="60" width="212" height="380" filter="url(#trama)" opacity=".45"/>
  <rect x="194" y="60" width="212" height="380" fill="url(#caida)"/>
  <path d="M194 356L278 426 194 440ZM406 356L322 426 406 440Z" fill="#0003"/>
</g></g>
<g filter="url(#sombra)"><rect x="176" y="38" width="248" height="34" rx="6" fill="url(#barra)" stroke="#4a443a" stroke-width="2"/><path d="M186 48H414" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>
  ${[192, 408].map((x) => `<circle cx="${x}" cy="55" r="6" fill="${m.remache}" stroke="#5a5347" stroke-width="2"/>`).join("")}</g>
<g filter="url(#sombra)" fill="none"><ellipse cx="300" cy="412" rx="30" ry="19" stroke="#4a443a" stroke-width="13"/><ellipse cx="300" cy="412" rx="30" ry="19" stroke="url(#barra)" stroke-width="9"/></g>
<g filter="url(#sombra)"><circle cx="300" cy="420" r="13" fill="url(#plata)" stroke="#4a443a" stroke-width="2.5"/><circle cx="${X}" cy="${Y}" r="${R}" fill="url(#plata)" stroke="#3d372d" stroke-width="4"/></g>
<g transform="translate(${X} ${Y})" clip-path="url(#disco)">
  <g filter="url(#cuno)" fill="#fff">${relieve(m)}</g>
  <circle r="${R}" fill="url(#plata)" style="mix-blend-mode:multiply" opacity=".55"/>
</g>
<circle cx="${X}" cy="${Y}" r="${R}" fill="none" stroke="#3d372d" stroke-width="2.5"/>
</svg>`;
const pagina = (m) =>
  `<!doctype html><style>@font-face{font-family:U;src:url(data:font/woff2;base64,${letra})}*{margin:0}body{background:none}svg{display:block}.letra{font:700 ${m.cuerpo}px U;letter-spacing:4px;text-anchor:middle}</style>${dibujar(m)}`;

const chrome = process.env.CHROME;
if (!chrome) throw new Error("Falta CHROME: el chromium que la dibuja");
const pedidas = process.argv.slice(2);
for (const nombre of pedidas)
  if (!Object.hasOwn(MEDALLAS, nombre))
    throw new Error(`Solo conozco: ${Object.keys(MEDALLAS).join(", ")}`);
for (const nombre of pedidas.length ? pedidas : Object.keys(MEDALLAS))
  await acunar(nombre, MEDALLAS[nombre]);

async function acunar(nombre, medalla) {
  const carpeta = mkdtempSync(path.join(tmpdir(), "insignia-"));
  try {
    const [entra, sale] = ["medalla.html", "medalla.png"].map((f) =>
      path.join(carpeta, f),
    );
    writeFileSync(entra, pagina(medalla));
    execFileSync(
      chrome,
      [
        "--headless",
        "--no-sandbox",
        "--disable-gpu",
        "--hide-scrollbars",
        "--default-background-color=00000000",
        `--user-data-dir=${path.join(carpeta, "perfil")}`,
        // Algunos Chromium sacan la foto más baja que la ventana: sobra y se corta.
        `--window-size=${W},${H + 200}`,
        "--virtual-time-budget=3000",
        `--screenshot=${sale}`,
        `file://${entra}`,
      ],
      { stdio: "ignore", timeout: 60_000 },
    );
    const { size, width, height } = await sharp(sale)
      .extract({ left: 0, top: 0, width: W, height: H })
      .webp({ quality: 82, alphaQuality: 90, effort: 6 })
      .toFile(path.join(ARTE, medalla.archivo));
    console.log(`${nombre} ${width}x${height}, ${Math.round(size / 1024)} KB`);
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}
