// What a person said, ready to sit inside HTML: their words are always text, the
// names they call stand out and their web addresses can be opened.
import { CROWD } from "./charla.js";
import { safe } from "./game.js";

export function author({ name, user }) {
  const caudillo = name?.trim();
  return safe(caudillo ? `${caudillo} (${user})` : user);
}

const EVERYBODY = new RegExp(
  `(^|[^\\p{L}\\p{M}\\p{N}_@])(@(?:${CROWD.join("|")}))(?![\\p{L}\\p{M}\\p{N}_])`,
  "giu",
);
// Only http and https. Quotes, angles and the marks that turn the text around end
// an address: none of them belongs in one, and the last could disguise it.
const ADDRESS =
  /\bhttps?:\/\/[^\s<>"“”«»`\\\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]+/gi;
const PAIRS = { ")": "(", "]": "[", "}": "{" };

/** Without what closes the sentence around it. A bracket stays if it was opened
 * inside, as in the addresses of Wikipedia. */
function trimmed(url) {
  const spare = {};
  for (const [shut, open] of Object.entries(PAIRS))
    spare[shut] = url.split(shut).length - url.split(open).length;
  let end = url.length;
  for (; end; end--) {
    const c = url[end - 1];
    if (spare[c] > 0) spare[c]--;
    else if (!".,;:!?'’…*".includes(c)) break;
  }
  return url.slice(0, end);
}
/** `URL.canParse` is missing in phones that still play. */
function valid(url) {
  try {
    return Boolean(new URL(url));
  } catch {
    return false;
  }
}
/** The text in pieces, `[text, whether it is an address]`. Together they are the
 * same text. */
export function pieces(text) {
  const all = [];
  let from = 0;
  for (const { 0: found, index } of text.matchAll(ADDRESS)) {
    const url = trimmed(found);
    if (!valid(url)) continue;
    if (index > from) all.push([text.slice(from, index), false]);
    all.push([url, true]);
    from = index + url.length;
  }
  if (from < text.length) all.push([text.slice(from), false]);
  return all;
}

function named(text, m, user) {
  const plain = safe(text),
    called = m.all
      ? plain.replace(
          EVERYBODY,
          `$1<mark${m.called ? ' class="me"' : ""}>$2</mark>`,
        )
      : plain;
  return m.names?.length
    ? called.replace(
        new RegExp(`(^|[^\\w@])@(${m.names.join("|")})(?!\\w)`, "gi"),
        (_, before, name) =>
          `${before}<mark${name.toLowerCase() === user?.toLowerCase() ? ' class="me"' : ""}>@${name}</mark>`,
      )
    : called;
}
/** What was said, with the names it calls. They are only letters and numbers.
 * Without `links` it can go inside a button. */
export function said(m, user, links = true) {
  if (!links) return named(m.text, m, user);
  let n = 0;
  return pieces(m.text)
    .map(([text, address]) =>
      address
        ? `<a href="${safe(text)}" target="_blank" rel="noopener noreferrer nofollow" data-link="${n++}">${safe(text)}</a>`
        : named(text, m, user),
    )
    .join("");
}
