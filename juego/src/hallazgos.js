// What a chasqui found on his way: a short report, only about what is new, and
// each place opens on the map. The same is already drawn there, no more no less.
import { safe } from "./game.js";
import { MISSIONS } from "./misiones.js";
import { NATIONS } from "./naciones.js";
import { CAMP, KINDS, kindOf } from "./vetas.js";

const MANGRULLO = 1;

/** The report. `on` gives what the board already knows. */
export function findings(on) {
  const { tile } = on;
  const whose = ({ user, faction }) =>
    user ? `de ${safe(user)}, ${on.side(faction)}` : "";
  /** The picture, the name and what happened with a place. */
  function tell(f) {
    const { what, how, name, id } = f,
      gone = how === "falta",
      person = whose(f);
    if (what === "mision")
      return MISSIONS[id] && ["mision", MISSIONS[id].short, "No la conocías"];
    if (what === "toldos") {
      const camp = NATIONS[on.rule(92, id, 0)]?.camp;
      return (
        camp && ["toldos", camp, how === "mudado" ? "Se mudaron" : "Son nuevos"]
      );
    }
    if (what === "puesto") {
      if (id === CAMP)
        return [
          KINDS[Math.max(0, kindOf(name))].face,
          safe(name),
          gone ? "Ya no trabaja nadie" : `Trabaja gente ${person}`,
        ];
      const kind = { [MANGRULLO]: "Mangrullo", 4: "Guardia" }[id] ?? "Puesto";
      return [
        id === 4 ? "lancero" : kind.toLowerCase(),
        safe(name),
        gone
          ? "Ya no está"
          : how === "otro"
            ? `Ahora es ${person}`
            : `${kind} ${person}`,
      ];
    }
    if (what !== "pueblo") return;
    return [
      f.city ? "comandancia" : "casa",
      safe(name),
      {
        achico: "Se achicó",
        crecio: "Creció",
        falta: "Ya no está",
        nuevo: f.city
          ? person
            ? `Es ${person}`
            : "No tiene caudillo"
          : `Pueblo nuevo${person && `, ${person}`}`,
        otro: person ? `Ahora es ${person}` : "Se quedó sin caudillo",
      }[how],
    ];
  }

  const amount = (r) => r.lista.length + (r.mas ?? 0);
  function headline(r) {
    if (r.kind !== "hallazgo") return;
    const n = amount(r),
      news = n === 1 ? "una novedad" : `${n} novedades`;
    if (r.orden) return `El chasqui que llevó la orden trajo ${news}`;
    if (r.vuelta) return `Tu chasqui volvió antes de llegar, con ${news}`;
    return `Tu chasqui volvió${r.place ? ` de ${safe(r.place)}` : ""} con ${news}`;
  }
  function detail(r) {
    if (r.kind !== "hallazgo") return;
    const lines = r.lista.flatMap((f) => {
      const said = tell(f);
      if (!said) return [];
      const [face, name, text] = said;
      return `<button class="line" data-post="${f.x},${f.y}">${tile(face)}<span>${name}<small>${text}</small></span></button>`;
    });
    return `${lines.join("")}${r.mas ? `<p>Y ${on.plural(r.mas, "lugar", "lugares")} más, en el mapa.</p>` : ""}`;
  }
  return { detail, headline };
}
