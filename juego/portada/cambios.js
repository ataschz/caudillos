// Turns the list of updates into the changelog, when the pages are built.
const MONTHS =
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(
    " ",
  );
const safe = (text) =>
  String(text).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const day = (id) => id.slice(0, 10);
function when(id) {
  const [year, month, date] = day(id).split("-").map(Number);
  return `<time datetime="${day(id)}">${date} de ${MONTHS[month - 1]} de ${year}</time>`;
}
const path = (file) => "/" + file.replace(/^\//, "");

/** A still picture, and the clip that takes its place once it moves. */
const clip = ({ video, poster, alt }) =>
  video
    ? `<div class="clip"><img src="${path(poster)}" width="960" height="540" loading="lazy" decoding="async" alt="${safe(alt ?? "")}"><video src="${path(video)}" muted loop playsinline preload="none" aria-hidden="true" hidden></video></div>`
    : "";
/** The pages of the Cartilla that explain it. */
const read = ({ more }) =>
  more
    ? `<p class="leer">${more.map(([says, page]) => `<a href="/cartilla${page && `/${page}`}">${safe(says)}</a>`).join(" ")}</p>`
    : "";
const item = (it, level) =>
  `<li>${clip(it)}<h${level}>${safe(it.title)}</h${level}><p>${safe(it.text)}</p>${read(it)}</li>`;

/** Every update, for its own page. */
export const changelog = (updates) =>
  updates
    .map(
      (u, n) =>
        `<section class="cambio" id="${updates.findIndex((o) => o.id === u.id) === n ? u.id : `${u.id}-b`}">
<header>${when(u.id)}<h2>${safe(u.title)}</h2></header>
<ul>${u.items.map((it) => item(it, 3)).join("\n")}</ul>
</section>`,
    )
    .join("\n");

/** The newest one, for the landing. Of a long one, how it begins: the rest is
 * in the page of the changelog. */
const FEW = 4;
export const latest = ([u]) =>
  `${clip(u.items.find((it) => it.video) ?? {})}
<p class="cuando">${when(u.id)}</p>
<h3>${safe(u.title)}</h3>
<dl>${u.items
    .slice(0, FEW)
    .map((it) => `<dt>${safe(it.title)}</dt><dd>${safe(it.text)}</dd>`)
    .join("\n")}</dl>`;
