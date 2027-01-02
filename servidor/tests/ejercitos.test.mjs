import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

// An army that has units keeps twice each one of them: in their arm and in their
// unit. Whoever adds a list up by hand counts them double, and whoever adds two
// place by place may lose them. This reads the code and looks for it.

const ROOT = new URL("../../", import.meta.url);
/** What a list of soldiers is called around here. */
const ARMY =
  "(?:troops|crowd|foe|foeLeft|party|apart|sent|left|fell|fallen|losses|army|men|away|back|hurt|dead|crew|guard|escort)";
const WHOLE = new RegExp(`\\b${ARMY}\\??\\.reduce\\(`, "g");
const PAIRED = new RegExp(
  `\\b${ARMY}(?:\\?)?\\.map\\(\\s*\\((\\w+), (\\w+)\\)\\s*=>([^;]{0,90})`,
  "g"
);
/** Or one place at a time, from somewhere else. */
const PLACED = /[+-]\s*\(*[\w.?]+\.(?:troops|left|foe)\[[a-z]\w*\]/g;
const CODE = /\.(js|ts)$/;
/** What is fine as it is: lists that are not an army, or that have no units. */
const FINE = new Map([
  ["servidor/src/mundo.ts", ["away.reduce("]], // towns
  ["juego/src/main.js", ["men.reduce("]], // soldiers of a battle
  ["juego/src/mundo.js", ["troops.map((n, i) => n + party[i])"]], // `attach`
  ["juego/src/obras.js", ["back.map((v, r) => v - fits[r])"]], // goods
  ["juego/src/provisiones.js", ["party.map((n, i) => n + (some[i] ?? 0))"]],
]);

function byHand(code) {
  const found = [...code.matchAll(WHOLE)].map(([text]) => text);
  found.push(...[...code.matchAll(PLACED)].map(([text]) => text));
  for (const [text, , place, body] of code.matchAll(PAIRED)) {
    if (new RegExp(`[+\\-]\\s*\\(*[\\w.?]+\\[${place}\\]`).test(body)) {
      found.push(text.replace(/\s+/g, " "));
    }
  }
  return found;
}

test("Nobody adds up an army by hand", async () => {
  for (const folder of ["servidor/src", "juego/src", "admin/src"]) {
    for (const name of await readdir(new URL(folder, ROOT))) {
      const path = `${folder}/${name}`;
      if (!CODE.test(name) || name.startsWith("unidades")) {
        continue;
      }
      const fine = FINE.get(path) ?? [];
      const code = await readFile(new URL(path, ROOT), "utf8");
      assert.deepEqual(
        byHand(code).filter((text) => !fine.some((ok) => text.startsWith(ok))),
        [],
        `${path}: use sum, add, less or spared of servidor/src/unidades.ts`
      );
    }
  }
});

test("And it would be seen", () => {
  for (const code of [
    "troops: stays.troops.map((n, k) => n + move.troops[k]),",
    "town.troops = town.troops.map((n, i) =>\n  Math.max(0, n - (party[i] ?? 0))\n)",
    "const all = t.troops.reduce((a, b) => a + b, 0);",
    "const all = camps.reduce((n, c) => n.map((v, k) => v + c.troops[k]))",
    "const lost = sent.map((n, k) => n - outcome.left[k]);",
    "const away = r.apart?.reduce((a, b) => a + b, 0);",
  ]) {
    assert.ok(byHand(code).length, code);
  }
  for (const code of [
    "troops: add(stays.troops, move.troops),",
    "res: stays.res.map((v, r) => v + move.res[r]),",
  ]) {
    assert.deepEqual(byHand(code), []);
  }
});
