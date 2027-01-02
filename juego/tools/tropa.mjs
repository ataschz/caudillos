// Cuts the painted troops out of art/caudillos.png and frames them, side by
// side, in art/tropa.webp. The panels show these; the map keeps the renders.
//   node tools/tropa.mjs
import sharp from "sharp";
const N = 176,
  BIG = N * 4,
  FROM = "art/caudillos.png",
  TILE = (await sharp(FROM).metadata()).width / 4;
/** How much of each picture is used, in the order of TROOPS in src/icons.js.
 * The lancer is on foot in the game, so his stops before the horse. */
const TROOPS = [1, 0.68, 1, 1];
const box = (inset, radius, more) =>
  `<rect x="${inset}" y="${inset}" width="${BIG - 2 * inset}" height="${BIG - 2 * inset}" rx="${radius}" ${more}/>`;
const svg = (body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${BIG}" height="${BIG}">${body}</svg>`,
  );
const frame = svg(
    box(26, 50, 'fill="none" stroke="#d6aa5c" stroke-width="10"') +
      box(12, 62, 'fill="none" stroke="#603e1e" stroke-width="18"'),
  ),
  shape = svg(box(4, 68, 'fill="#fff"'));

async function framed(part, col) {
  const side = Math.floor((TILE - 6) * part);
  const picture = await sharp(FROM)
    .extract({
      left: Math.round(col * TILE) + 3,
      top: Math.round(2 * TILE) + 3,
      width: side,
      height: side,
    })
    .resize(BIG, BIG)
    .ensureAlpha()
    .composite([{ input: frame }, { input: shape, blend: "dest-in" }])
    .png()
    .toBuffer();
  return sharp(picture).resize(N, N).png().toBuffer();
}

await sharp({
  create: {
    width: N * TROOPS.length,
    height: N,
    channels: 4,
    background: "#0000",
  },
})
  .composite(
    await Promise.all(
      TROOPS.map(async (part, i) => ({
        input: await framed(part, i),
        left: i * N,
        top: 0,
      })),
    ),
  )
  .webp({ quality: 90, alphaQuality: 90, effort: 6 })
  .toFile("art/tropa.webp");
