import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const at = (path) => new URL("../public/" + path, import.meta.url),
  { icons } = JSON.parse(readFileSync(at("manifest.webmanifest"), "utf8"));

test("Cada ícono existe y mide lo que dice", () => {
  for (const { src, sizes } of icons) {
    const png = readFileSync(at(src.slice(1)));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes);
  }
});
test("Hay un dibujo entero y otro que Android puede recortar", () => {
  const sizes = (purpose) =>
    icons.filter((i) => (i.purpose ?? "any") === purpose).map((i) => i.sizes);
  for (const purpose of ["any", "maskable"])
    assert.deepEqual(sizes(purpose), ["192x192", "512x512"]);
});
