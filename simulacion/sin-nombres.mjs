// What the server refuses sometimes names a caudillo or a town. Nothing of that
// may reach a report.
import { readdirSync, readFileSync } from "node:fs";
import { REPO } from "./mundo.mjs";

/** Every word that the server has in its own code. */
export function wordsOf() {
  const words = new Set(["N"]);
  for (const n of readdirSync(`${REPO}servidor/src`))
    if (n.endsWith(".ts")) {
      const code = readFileSync(`${REPO}servidor/src/${n}`, "utf8");
      for (const word of code.match(/\p{L}+/gu) ?? []) words.add(word);
    }
  return words;
}
/** Whoever makes this gives the names there are. What comes out takes those
 * away, and then every word that the server does not have in its own code. */
export function unnamed(names) {
  const words = wordsOf();
  const known = [...new Set(names)]
    .filter((n) => n && n.length > 2)
    .sort((a, b) => b.length - a.length);
  return (text) => {
    const [what, ...why] = text.split(": ");
    let left = why.join(": ");
    for (const n of known) left = left.replaceAll(n, "…");
    const plain = left
      .replace(/[\p{L}\p{N}_-]+/gu, (word) => (words.has(word) ? word : "…"))
      .replace(/…(?:[ .]*…)+/g, "…");
    return `${what}: ${plain}`;
  };
}
