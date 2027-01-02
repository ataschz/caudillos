// What a public page of the Cartilla does besides being read: it looks for
// words, says the times of another world and asks the server whether something
// has begun there since it was written.
import { search } from "../src/hojas.js";
import { hits } from "../src/indice.js";

const KEY = "caudillos-cartilla-mundo";
/** How something is today in a world, or nothing if it is as it was written. */
async function today(world, want, page) {
  const asked = new URLSearchParams({ mundo: world.id, ver: want });
  if (page) asked.set("pagina", page);
  const answer = await fetch(`/api/dominios/cartilla?${asked}`);
  return answer.status === 200 ? answer.text() : null;
}

function read() {
  const root = document.querySelector(".hojas"),
    leaf = root.querySelector(".lectura"),
    { buscar, mas, mundos } = JSON.parse(root.dataset.cartillaDatos),
    open = mundos.filter((w) => w.since <= Date.now()),
    begins = leaf.innerHTML;
  let world = open[0] ?? mundos[0];
  try {
    const kept = localStorage.getItem(KEY);
    world = open.find((w) => w.name === kept) ?? world;
  } catch {}

  /** The leaf as it is today in the world that they chose. */
  async function turn() {
    const now = world;
    try {
      const html =
        (mas && (await today(now, "hoja", document.body.dataset.pagina))) ||
        begins;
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
    const { id } = world,
      written = async () => (await fetch(buscar)).json();
    if (!files.has(id))
      files.set(
        id,
        (mas ? today(world, "buscar") : Promise.resolve())
          .then((text) => (text ? JSON.parse(text) : written()))
          .catch((err) => {
            files.delete(id);
            throw err;
          }),
      );
    return files.get(id);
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
read();
