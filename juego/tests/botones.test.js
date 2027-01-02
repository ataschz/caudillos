import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const src = new URL("../src/", import.meta.url);

test("Todo lo que lleva a un lugar del mapa es un botón que responde", () => {
  const board = readFileSync(new URL("mundo.js", src), "utf8");
  assert.match(board, /e\.target\.closest\("button\b/);
  assert.match(board, /d\.post\b/);
  let found = 0;
  for (const file of readdirSync(src).filter((f) => f.endsWith(".js")))
    for (const [, tag] of readFileSync(new URL(file, src), "utf8").matchAll(
      /<(\w+)[^<>]*\sdata-post=/g,
    )) {
      found++;
      assert.equal(tag, "button", file);
    }
  assert(found >= 8, String(found));
});

test("Lo que dice un botón no se confunde con un reloj", () => {
  // `verify` in mundo.js writes the words of each: a mark with nothing in it
  // would be read as a deal with a place, and there may be no place chosen.
  let found = 0;
  for (const file of readdirSync(src).filter((f) => f.endsWith(".js")))
    for (const [tag, said] of readFileSync(new URL(file, src), "utf8").matchAll(
      /<\w+ [^<>]*?data-words(="\w+")?/g,
    )) {
      found++;
      assert.ok(said, `${file}: ${tag}`);
    }
  assert.ok(found >= 3);
});
