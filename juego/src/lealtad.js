// How loyal a town is to its caudillo: the number, with a word besides the
// colour, and what it is made of. The server sends the points of each cause and
// reglas/lealtad.blood has what they are worth.
import { ask, bookLink, points } from "./ayuda.js";

const [FOOD, WAGES, COLD, CHAPEL, LEADER, GUARD, FRIENDS] = [
  0, 1, 2, 3, 4, 5, 6,
];
const [WON, SACKED, BOYS, DROUGHT, VICES, SPREAD, NEGLECT, SEIZED, CHURCH] = [
  7, 8, 9, 10, 11, 12, 13, 14, 15,
];
/** All that a spy gets to know of it. */
export const BANDS = ["baja", "media", "alta"];
const LOOKS = ["low", "mid", "high"];
/** Where the points an hour of a siege are, among what the server sends. */
const GRIP = 9;

/** How loyal it is, in a word. */
export const band = (rule, value) => BANDS[rule(505, value)];
/** What the works and the shops of a town give for what they would. */
export const zeal = (rule, t) => (t.loyalty ? rule(501, t.loyalty.value) : 1);

/** What each cause is called, with the points it has, and what to do about it. */
const CAUSES = {
  [FOOD]: (n) => (n > 0 ? "No les falta comida" : "Pasan hambre"),
  [WAGES]: (n) => (n > 0 ? "Cobran todos" : "Hay sueldos sin pagar"),
  [COLD]: () => "Falta leña",
  [CHAPEL]: () => "Tienen capilla",
  [CHURCH]: () => "La capilla ya es una iglesia",
  [LEADER]: () => "Tu caudillo vive acá",
  [GUARD]: () => "Hay tropa que los cuida",
  [FRIENDS]: () => "Hay tropa de un amigo",
  [WON]: () => "Rechazaron un ataque",
  [SACKED]: () => "Los saquearon",
  [BOYS]: () => "Llamaste a los muchachos",
  [DROUGHT]: () => "Hay sequía",
  [VICES]: () => "No les faltan los vicios",
  [SPREAD]: () => "Tenés otros pueblos antes que este",
  [NEGLECT]: () => "Nadie los atiende",
  [SEIZED]: () => "Lo tomaste y falta tropa que lo cuide",
};
const ADVICE = {
  [FOOD]: "Que no falte alimento en el galpón.",
  [WAGES]: "Que alcance el oro para todos.",
  [COLD]: "Juntá madera.",
  [NEGLECT]: "Hacé algo en el pueblo: una obra, tropa o un envío.",
  [SEIZED]: "Dejá más soldados.",
};

/** The panel. `on` gives what the board already knows. */
export function loyalty({ draft, fmt, pace, plural, rule, span }) {
  const sign = (n) => `${n < 0 ? "−" : "+"}${fmt(Math.abs(n))}`;
  const look = (n) => (n < 0 ? "less" : "more");
  const badge = (value) =>
    `<b class="${LOOKS[rule()(505, value)]}">${fmt(Math.round(value))}<small>${band(rule(), value)}</small></b>`;
  /** What the works and the shops give more or less, for it. */
  const effect = (value) => {
    const n = Math.round((rule()(501, value) - 1) * 100);
    return n
      ? `Las obras y los negocios rinden un ${fmt(Math.abs(n))} % ${n < 0 ? "menos" : "más"}.`
      : "Las obras y los negocios rinden lo normal.";
  };
  /** Where it is going, and when it will be there. */
  function trend({ aim, slots, value }) {
    const gap = aim - value;
    if (slots?.[GRIP] > 0) return "Baja mientras dure el sitio.";
    return Math.abs(gap) < 0.5
      ? "Se mantiene así."
      : `${gap > 0 ? "Sube" : "Baja"} hasta ${fmt(Math.round(aim))} en ${span((Math.abs(gap) / rule()(508) / pace()) * 3600)}.`;
  }
  /** What else would raise it, among what is in the hands of whoever plays. */
  function missing(causes) {
    const there = new Set(causes.map(([k]) => k));
    return [
      [CHAPEL, "Una capilla"],
      [GUARD, `Un soldado cada ${rule()(509, 3)} vecinos`],
      [FRIENDS, "Tropa de un amigo de visita"],
    ]
      .filter(([k]) => !there.has(k))
      .map(([k, name]) => `${name}, ${sign(rule()(500, k, 1))}`);
  }
  function why({ causes }) {
    const all = rule(),
      base = all(504, 0),
      left = missing(causes),
      row = (name, n, how = "") =>
        `<div class="step"><span>${name}${how ? `<small>${how}</small>` : ""}</span><b class="${look(n)}">${sign(n)}</b></div>`;
    return ask(
      "¿Por qué está así y qué cambia?",
      `<div class="draws"><div class="step"><span>De base</span><b>${fmt(base)}</b></div>${causes
        .map(([k, n]) =>
          row(CAUSES[k]?.(n) ?? "Otra cosa", n, n < 0 ? ADVICE[k] : ""),
        )
        .join("")}</div>
      ${left.length ? `<p>También suman: ${left.join("; ")}.</p>` : ""}
      ${points([
        [
          "Con más",
          `Por encima de ${fmt(base)}, las obras y los negocios rinden más: hasta un ${Math.round((all(501, 100) - 1) * 100)} % con 100.`,
        ],
        [
          "Con menos",
          `Por debajo de ${fmt(base)} rinden menos, hasta la mitad con 0, y salen menos vecinos a defender el pueblo. Con menos de ${all(509, 1)}, viene la mitad de gente.`,
        ],
        [
          "El descuido",
          `Si pasás ${plural(all(509, 2), "hora", "horas")} sin hacer nada en el pueblo, pierde ${fmt(-all(500, NEGLECT, all(509, 2)))} por día, hasta ${fmt(-all(500, NEGLECT, 1e4))}. Entrar a mirar no alcanza.`,
        ],
        [
          "Cómo cambia",
          `De a ${plural(all(508), "punto", "puntos")} cada ${span(3600 / pace())}. Nadie pierde un pueblo solo por esto.`,
        ],
      ])}`,
      { key: "lealtad", draft: draft(), page: "lealtad" },
    );
  }
  return {
    /** That more neighbours would come out to defend it. */
    shy: (t) =>
      rule()(502, 100, t.loyalty?.value ?? 100) < 100
        ? " Con más lealtad saldrían más."
        : "",
    /** Why so few people come, if that is why. */
    few: (t) =>
      t.loyalty && rule()(503, t.loyalty.value) < 1
        ? " Por la poca lealtad viene la mitad."
        : "",
    /** In the panel of the town, and in that of its people. */
    section: (t) =>
      t.loyalty
        ? `<section class="loyal"><div class="step"><span><strong>Lealtad</strong>${bookLink("lealtad")}<small>${effect(t.loyalty.value)} ${trend(t.loyalty)}</small></span>${badge(t.loyalty.value)}</div>${why(t.loyalty)}</section>`
        : "",
    /** Below the button of the people, in a line. */
    tip: (t) =>
      t.loyalty
        ? `\nLealtad ${fmt(Math.round(t.loyalty.value))}, ${band(rule(), t.loyalty.value)}`
        : "",
  };
}
