// What of the Cartilla counts today. The rules of the general revision begin on
// a date that only the server knows, and it says how far that got: "no" before
// it, "rige" from then on and "abierta" once caudillos of the same faction may
// fight (stageOf, in servidor/src/revision.ts). A piece of a page that waits for
// one of them carries `data-rige`, and one that is over by then, `data-hasta`.
// The game, the public pages, the server and the bot of Discord all ask here.

/** What has come at each stage. */
export const COME = {
  no: [],
  rige: ["revision"],
  abierta: ["revision", "pelea"],
};
export const known = (stage) => Object.hasOwn(COME, stage);
/** Whether a page counts, all of it. */
export const counts = (stage) => (page) =>
  !page.rige || COME[stage].includes(page.rige);
/** Whether a piece is read, by its mark: "rige" or "hasta", and what. */
export const isRead = (stage, mark, what) =>
  COME[stage].includes(what) === (mark === "rige");
/** The mark of a piece, as it goes in its tag. */
export const marked = (mark, what) => ` data-${mark}="${what}"`;

/** The same html with what is not for that stage hidden. */
export const ruled = (html, stage) =>
  html.replace(
    / data-(rige|hasta)="(\w+)"(?: hidden)?/g,
    (_, mark, what) =>
      marked(mark, what) + (isRead(stage, mark, what) ? "" : " hidden"),
  );
/** And without it, for whoever reads words and not a screen. */
export function visible(html) {
  const HIDDEN = /<(\w+)(?: [^<>]*)? data-(?:rige|hasta)="\w+" hidden[^<>]*>/g;
  let out = "",
    from = 0;
  for (let found; (found = HIDDEN.exec(html));) {
    out += html.slice(from, found.index);
    // Up to where that same tag ends, with the ones inside it.
    const tags = new RegExp(`<(/?)${found[1]}(?=[ >])`, "g");
    tags.lastIndex = found.index;
    let depth = 0,
      tag;
    while ((tag = tags.exec(html)) && (depth += tag[1] ? -1 : 1));
    from = tag ? html.indexOf(">", tag.index) + 1 : html.length;
    HIDDEN.lastIndex = from;
  }
  return out + html.slice(from);
}
/** What a page says above everything else while it waits. */
export const waiting = (what) =>
  `<p class="aun"${marked("hasta", what)}><b>Todavía no rige.</b> Así va a ser cuando empiecen las reglas nuevas. Hoy no está en el juego.</p>`;
/** The same, next to its name in a list. */
export const badge = (what) =>
  what
    ? `<small class="aun"${marked("hasta", what)}>Todavía no rige</small>`
    : "";
