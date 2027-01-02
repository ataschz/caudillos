// Riders that an allied nation sends for as long as a treaty lasts: how to ask
// for them, how they set out, when they go back and what the reports say. The
// numbers are in reglas/auxiliares.blood and the reasons in docs/auxiliares.md.
import { NATIONS, they } from "./naciones.js";

// How the engine marks them in slot 11 of a unit, and once they turn back.
const [ALLIED, LEAVING] = [-3, -4];
export const isAllied = (w, i) =>
  w[i] === 4 && (w[i + 11] === ALLIED || w[i + 11] === LEAVING);
export const homebound = (w, i) => w[i] === 4 && w[i + 11] === LEAVING;
/** Whether somebody is where those who go home leave the field. */
export const atEdge = ({ x, z }) => Math.abs(x) > 32 || Math.abs(z) > 24;
/** What a rider who is not of the house is called in a battle. */
export const RIDER = {
  [ALLIED]: "Auxiliar",
  [LEAVING]: "Se vuelve a su tierra",
};

const SPEARS = 3; // The trust they ask for, in rule 108.

/** Those who are in a town, ready to go with an army. */
export const camped = ({ auxiliares: a }, t) =>
  a && a.town === t.id && !a.busy ? a.n : 0;
/** Whether an army has too few soldiers of its own for them to go along. */
export const alone = (rule, allied, own) =>
  allied > 0 && own < rule(403, allied);

/** Why they went home, as the report tells it. */
const WHY = {
  comida: (place) => `En ${place} no quedaba comida para darles.`,
  pueblo: () => "El pueblo donde estaban ya no es tuyo.",
  roto: () => "Para ellos el tratado terminó.",
  tratado: () =>
    "Se venció el tratado. Si lo renovás, podés volver a pedirlos.",
  volver: () => "Los mandaste de vuelta, y el trato con ellos sigue igual.",
};

/** The panels. `on` gives what the board already knows. */
export function auxiliaries(on) {
  const { clockTag, fmt, plural, safe, tile } = on;
  const mine = () => on.state.auxiliares;
  const riders = (n) => plural(n, "jinete", "jinetes");
  const treaty = (nation) =>
    (on.state.pueblos ?? []).find((p) => p.id === nation)?.until ?? 0;

  /** To ask a nation for them, or nothing if it sends nobody. */
  function offer(n, p, size) {
    const { rule } = on,
      now = on.now();
    if (!rule(400, n)) return;
    const many = rule(105, size, 0);
    return {
      food: rule(105, size, 1),
      stop: mine()
        ? `Ya tenés auxiliares de ${they(mine().nation)}. Podés pedir otros cuando se vuelvan.`
        : p.until <= now
          ? "Primero hace falta un tratado."
          : p.value < rule(108, SPEARS)
            ? "Todavía no confían tanto en vos."
            : p.spears > now
              ? `Hay que esperar ${clockTag(p.spears)}`
              : "",
      text: `${riders(many)} ${many === 1 ? "suyo pelea" : "suyos pelean"} con vos mientras dure el tratado. No cobran, comen de tu galpón y salen con cualquier ejército, vaya o no tu caudillo.</p><p>Se vuelven a su tierra si el tratado se vence o se rompe, si te quedás sin comida o si cae la mitad. Cada caído enfría el trato.`,
    };
  }

  /** In the form of an army, to take them along. `own` are the soldiers of the
   * house who go. */
  function along(t, own, attack) {
    const n = camped(on.state, t);
    if (!n) return "";
    const { hold, nation } = mine(),
      going = !!on.draft.auxiliares;
    return `<label class="check"><input type="checkbox" name="auxiliares" ${going ? "checked" : ""}><span>Con ${fmt(n)} ${n === 1 ? "auxiliar" : "auxiliares"} de ${they(nation)}</span></label>${
      !going || !attack
        ? ""
        : alone(on.rule, n, own)
          ? `<p class="why">No van solos: mandá al menos ${fmt(on.rule(403, n))} soldados tuyos.</p>`
          : `<p class="why">Si ${hold === 1 ? "queda uno" : `quedan ${fmt(hold)}`} o menos, dejan la batalla y se vuelven a su tierra.</p>`
    }`;
  }

  /** Where they are and what would make them go, for the page of a town. */
  function list(t) {
    const a = mine();
    if (!a) return "";
    const until = treaty(a.nation),
      here = a.town === t.id,
      where = on.state.towns.find((o) => o.id === a.town);
    const line = `<div class="line">${tile("jinete")}<span>De ${they(a.nation)}<small>${a.n < a.came ? `Quedan ${fmt(a.n)} de ${fmt(a.came)}` : riders(a.n)}${here ? "" : where ? `. Están en ${safe(where.name)}` : ". Andan con tu ejército"}</small></span>${until > on.now() ? clockTag(until) : ""}</div>`;
    if (!here)
      return `<section class="lent"><h3>Auxiliares</h3>${line}</section>`;
    return `<section class="lent"><h3>Auxiliares en ${safe(t.name)}</h3>${line}${
      a.busy
        ? "<p>Están peleando.</p>"
        : on.draft.thanks
          ? `<div class="recall"><p>Se vuelven a su tierra. Hay que esperar para pedir otros.</p><button class="go" data-thanks="volver">Sí, que se vuelvan</button><button class="quiet" data-thanks="">Que se queden</button></div>`
          : '<div class="orders"><button class="quiet" data-thanks="1">Que se vuelvan</button></div>'
    }<p class="why">Defienden el pueblo y salen con tu tropa si los elegís. Se vuelven a su tierra si:</p><ul class="gives"><li>se vence o se rompe el tratado</li><li>te quedás sin comida acá</li><li>${a.hold === 1 ? "queda uno" : `quedan ${fmt(a.hold)}`} o menos</li></ul></section>`;
  }

  const headline = (r) =>
    r.kind === "auxiliares" && NATIONS[r.nation]
      ? `Los auxiliares de ${they(r.nation)} se volvieron a su tierra`
      : undefined;
  function detail(r) {
    if (r.kind !== "auxiliares" || !NATIONS[r.nation]) return;
    const why = WHY[r.why]?.(safe(r.place ?? "tu pueblo"));
    return `<p>${r.n === 1 ? "Era 1 jinete" : `Eran ${riders(r.n)}`}. ${why ?? ""}</p><button class="quiet" data-nation="${r.nation}">Ver a ${they(r.nation)}</button>`;
  }
  /** What the report of a battle says about those of each side. */
  function stood({ allied }) {
    return (allied ?? [])
      .map((a, side) => {
        if (!a) return "";
        const fell = a.n - a.left,
          who = `${side ? "Del otro lado, " : ""}${fmt(a.n)} de los jinetes ${a.n === 1 ? "era auxiliar" : "eran auxiliares"} de ${they(a.nation)}.`;
        const loss = fell
          ? ` ${fell === 1 ? "Cayó 1" : `Cayeron ${fmt(fell)}`}${side ? "" : ", y eso enfría el trato"}.`
          : " No cayó ninguno.";
        return `<p>${who}${loss}${a.away ? (a.left ? " Los demás se volvieron a su tierra." : "") : ""}</p>`;
      })
      .join("");
  }
  return { along, detail, headline, list, offer, stood };
}
