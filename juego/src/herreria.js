// The smithy on the board: the lances of the neighbours, who take them when
// somebody attacks their town. Whatever else it makes is another section below,
// with its own orders. The numbers are in reglas/milicia.blood.
import { less, more } from "./cuenta.js";
import { SOONER } from "../../reglas/metropolis.js";
import { helped } from "./generos.js";
import { FORGE, HOSPITAL } from "./plano.js";
import { recruitable } from "./poblacion.js";

const LANCER = 2;
const BATCH = 7; // the box where the order is typed: draft.n7
const total = (list) => list.reduce((a, b) => a + b, 0);

/** What the rack of a town is like: lances, room for more and who comes out. */
export function rack(rule, t) {
  const { lances, out } = t.forge,
    room = rule(250, t.levels[FORGE]),
    coming = total(t.jobs.filter((j) => j.kind === "lanza").map((j) => j.qty)),
    able = out
      ? rule(
          253,
          lances,
          recruitable(rule, t, LANCER),
          total(t.troops.slice(0, 3)),
        )
      : 0,
    // Not all of them would risk their lives for a caudillo they do not want.
    ready = t.loyalty ? rule(502, able, t.loyalty.value) : able;
  return {
    able,
    coming,
    free: Math.max(0, room - lances - coming),
    ready,
    room,
  };
}
/** How it went for the neighbours, for whoever reads about a battle. */
export function defence({ militia, side }, { clockTag, left, plural }) {
  if (!militia) return "";
  const { dead, hurt, out, until } = militia,
    came = `${plural(out, "vecino salió", "vecinos salieron")} con lanza a defender el pueblo.`;
  if (!(dead + hurt)) return `<p>${came} Volvieron todos a su casa.</p>`;
  const fell = [
    dead && plural(dead, "murió", "murieron"),
    hurt && plural(hurt, "quedó herido", "quedaron heridos"),
  ].filter(Boolean);
  // Older reports do not say when.
  const back =
    !hurt || !until
      ? ""
      : left(until) > 0
        ? ` ${hurt === 1 ? "El herido no trabaja: vuelve" : "Los heridos no trabajan: vuelven"} en ${clockTag(until)}.`
        : ` ${hurt === 1 ? "El herido ya volvió" : "Los heridos ya volvieron"} al trabajo.`;
  return `<p>${came} ${fell.join(" y ").replace(/^./, (c) => c.toUpperCase())}.${back}${side ? " Las lanzas de los que cayeron se perdieron." : ""}</p>`;
}

/** The panels. `on` gives what the rest of the board already knows how to do. */
export function smithy(on) {
  const { clockTag, plural, span } = on;

  /** Lances for whoever has no other weapon. */
  function militia(t) {
    const { rule } = on,
      { lances, out } = t.forge,
      { able, coming, free, ready, room } = rack(rule, t),
      price = on.each((r) => rule(251, r)),
      most = Math.max(
        0,
        Math.min(
          50,
          free,
          ...price.map((v, r) => (v ? Math.floor(on.has(t, r) / v) : 50)),
        ),
      ),
      count = Math.max(1, Math.min(on.draft[`n${BATCH}`] ?? 1, 50)),
      each =
        (rule(252, t.levels[FORGE]) * (1 - helped(rule, t, SOONER))) /
        on.pace();
    const now = !out
      ? "Ahora nadie sale: se quedan en sus casas."
      : !lances
        ? "Todavía no hay lanzas para repartir."
        : ready
          ? `Si te atacan ahora, ${ready === 1 ? "sale un vecino" : `salen ${ready} vecinos`}.${ready < able ? on.shy(t) : ready < lances ? " Hay más lanzas que manos libres." : ""}`
          : `Si te atacan ahora no sale nadie: ${able ? "el pueblo te quiere poco." : "faltan hombres en el pueblo o ya hay soldados de sobra."}`;
    const order = t.jobs.filter((j) => j.kind === "lanza").at(-1);
    return `<section class="rack"><h3>Lanzas para los vecinos</h3>
      <p>Tener lanzas no le saca gente al pueblo: siguen trabajando y no cobran. Cuando atacan el pueblo, cada hombre toma una lanza y pelea al lado de tu tropa. Valen la mitad que un lancero, y no salen de campaña.</p>
      <div class="step"><span>Guardadas</span><b>${lances} de ${room}</b></div>
      <label class="check"><input type="checkbox" data-muster="${t.id}" ${out ? "checked" : ""}><span>Que salgan a defender</span></label>
      <p>${now}</p>
      ${order ? `<div class="line">${on.tile("herreria")}<span>${plural(coming, "lanza", "lanzas")} en la fragua</span>${clockTag(order.done + (order.qty - 1) * order.each)}</div>` : ""}
      ${
        free
          ? `${on.priceTag(t, price)}
      <div class="count">${less}<input type="number" name="n${BATCH}" min="1" max="${Math.min(50, free)}" value="${count}" aria-label="Cantidad de lanzas">${more}<button data-max="${BATCH}" data-n="${most}">Máx. ${most}</button><button class="go" data-do="lanzas">Forjar <small>${span(each)} cada una</small></button></div>
      <p class="why">${on.short(t, price)}</p>`
          : `<p class="why">${coming ? "Ya encargaste todas las que entran." : "No entran más. Ampliá la herrería."}</p>`
      }
      <p class="why">Salir a pelear sí puede costar gente. De los que caen, la mitad muere y la otra queda herida y no trabaja por ${span(rule(267, t.levels[HOSPITAL] ?? 0) / on.pace())}. Si el pueblo pierde, pueden caer todos los que salieron. Sus lanzas se pierden.</p></section>`;
  }
  /** Everything it makes, one thing below the other. */
  const sections = [militia];
  const panel = (t) => sections.map((section) => section(t)).join("");

  /** What one of its buttons orders, and what is said when it is done. */
  const order = (t) => [
    {
      count: Math.max(1, Math.min(on.draft[`n${BATCH}`] ?? 1, 50)),
      op: "lanzas",
      town: t.id,
    },
    "El herrero ya está en eso.",
  ];
  const muster = (town, sale) => [
    { op: "milicia", sale, town },
    sale ? "Van a salir a defender." : "Se quedan en sus casas.",
  ];
  return { muster, order, panel };
}
