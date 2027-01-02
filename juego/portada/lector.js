// What a public page of the Cartilla does besides being read: it looks for
// words, says the times of another world and brings what has begun since.
import { search } from "../src/hojas.js";
import { hits } from "../src/indice.js";

const DAY = 86_400_000,
  KEY = "caudillos-cartilla-mundo";
/** The day of the season that a world goes through, as its own calendar says:
 * `long` days at its pace, and `rest` more before the next one. */
export function dayIn({ long, pace, rest, since }, now = Date.now()) {
  const turn = long / pace + rest,
    gone = (now - since) / DAY;
  return gone < 0 ? 0 : (gone % turn) * pace;
}
/** Of a list of [day, file], the one for today. */
export const due = (list, day) =>
  list.filter(([from]) => from <= day).at(-1)?.[1];

function read() {
  const root = document.querySelector(".hojas"),
    leaf = root.querySelector(".lectura"),
    { buscar, dias, mundos } = JSON.parse(root.dataset.cartillaDatos),
    open = mundos.filter((w) => w.since <= Date.now()),
    begins = leaf.innerHTML;
  let world = open[0] ?? mundos[0];
  try {
    const kept = localStorage.getItem(KEY);
    world = open.find((w) => w.name === kept) ?? world;
  } catch {}

  /** The leaf as it is today in the world that they chose. */
  async function turn() {
    const file = due(dias, dayIn(world));
    const now = world;
    try {
      const html = file ? await (await fetch(file)).text() : begins;
      if (now !== world) return;
      if (leaf.innerHTML !== html) leaf.innerHTML = html;
    } catch {
      // Without a connection what was already here is enough.
    }
    for (const el of leaf.querySelectorAll(".plazo"))
      el.textContent = el.getAttribute(`data-x${world.pace}`);
    const name = leaf.querySelector("[data-mundo]");
    if (name) name.textContent = world.name;
    unfold();
  }
  /** An address may point to something that is folded. */
  function unfold() {
    const at = document.getElementById(location.hash.slice(1)),
      fold = at?.closest("details");
    if (!at) return;
    if (fold) fold.open = true;
    at.scrollIntoView();
  }
  if (open.length > 1) {
    const box = root.querySelector(".mundos");
    box.hidden = false;
    for (const w of open) {
      const label = document.createElement("label"),
        pick = document.createElement("input");
      pick.type = "radio";
      pick.name = "mundo";
      pick.checked = w === world;
      pick.onchange = () => {
        world = w;
        try {
          localStorage.setItem(KEY, w.name);
        } catch {}
        turn();
      };
      label.append(pick, w.name);
      box.append(label);
    }
  }
  turn();
  addEventListener("hashchange", unfold);

  const copy = root.querySelector("[data-copia]");
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(
          document.querySelector("link[rel=canonical]").href,
        );
        copy.textContent = "Enlace copiado";
      } catch {
        copy.textContent = "No se pudo copiar";
      }
    };
  }
  const box = root.querySelector("input[type=search]");
  if (!box) return;
  const found = root.querySelector(".hallado"),
    files = new Map();
  /** What there is to look into, which is only fetched when somebody asks. */
  const entries = () => {
    const file = due(buscar, dayIn(world));
    if (!files.has(file))
      files.set(
        file,
        fetch(file)
          .then((answer) => answer.json())
          .catch((err) => {
            files.delete(file);
            throw err;
          }),
      );
    return files.get(file);
  };
  box.hidden = false;
  box.onfocus = () => entries().catch(() => {});
  box.oninput = async () => {
    const asked = box.value.trim();
    leaf.hidden = !!asked;
    if (!asked) return (found.innerHTML = "");
    try {
      const all = await entries();
      if (box.value.trim() === asked)
        found.innerHTML = hits(search(all, asked));
    } catch {
      leaf.hidden = false;
      found.innerHTML =
        "<p>Sin conexión no se puede buscar. Lo que ya leíste se abre igual.</p>";
    }
  };
  box.onkeydown = (e) => {
    if (e.key === "Enter") found.querySelector("a")?.click();
  };
  // The browser may bring back what was typed before going to a page.
  if (box.value) box.oninput();
}
if (typeof document !== "undefined") read();
