// The titles of the reports. Every kind the server sends is in
// reglas/partes.js, and each one has its title here or in the module it is about.
import { isRaid, raid } from "./naciones.js";
import { GUARDIA } from "./puestos.js";

/** A page left open while the game changes may be sent a kind it does not know. */
export const UNKNOWN =
  "Hay una novedad en el juego. Recargá la página para verla.";
const GOODS = 5;
/** Why an army came back without a fight. Older reports do not say it. */
const REFUSALS = {
  apartado: ": su dueño no puede jugar por unos días",
  coalicion: ": su dueño está con vos en la Coalición",
  metropoli: ": es una metrópoli",
  faccion: ": su dueño es de tu facción",
  pacto: ": tenés un pacto con su dueño",
  nuevo: ": su dueño tiene la protección de los recién llegados",
  libre: ": no tiene dueño, así que no se sitia",
  paz: ": la guerra terminó",
  propia: ": ya está en tus manos",
  tregua: ": tenés un acuerdo con su dueño",
};
/** Who took the city they were going to attack. */
const TAKERS = {
  coalicion: "alguien de la Coalición",
  faccion: "alguien de tu facción",
  pacto: "alguien que tiene un pacto con vos",
  propia: "otro ejército tuyo",
  tregua: "alguien con quien tenés un acuerdo",
};
/** An army that came back because its own side had taken the city: while it
 * waited to fight, or on its way there. */
const taken = ({ reason, taken: when }, place) =>
  reason === "metropoli"
    ? when &&
      `${place} ya es una metrópoli y no se ataca. Tu tropa vuelve entera`
    : when === "espera"
      ? `Mientras tu ejército esperaba para pelear, ${TAKERS[reason] ?? "alguien de los tuyos"} tomó ${place}. Tu tropa vuelve entera`
      : when === "viaje" &&
        `Mientras tu ejército viajaba, ${TAKERS[reason] ?? "alguien de los tuyos"} tomó ${place}. Tu tropa vuelve entera`;
const sum = (list) => list.reduce((a, b) => a + b, 0);

export function reports({ provinces, safe, tellers }) {
  const first = (r) => {
    for (const { headline } of tellers) {
      const said = headline(r);
      if (said) return said;
    }
  };
  const outlaws = {
    Bandoleros: "los bandoleros",
    "Patrulla imperial": "la patrulla imperial",
    Contrabandistas: "los contrabandistas",
  };
  // Those who come without a caudillo: a malón or a gang.
  const gang = (name) => name === "Bandoleros";
  const the = (name) =>
    gang(name) ? "Los bandoleros" : safe(name).replace(/^M/, "El m");
  /** Nobody leads them, though a caudillo may call his town the same. */
  const wild = (place) => isRaid(place) || place in outlaws;
  const facing = (place) =>
    isRaid(place)
      ? raid(place).replace(/^el/, "al")
      : "a " + (outlaws[place] ?? safe(place));
  const versus = (place) =>
    isRaid(place)
      ? `contra ${raid(place)}`
      : outlaws[place]
        ? `contra ${outlaws[place]}`
        : `en ${place}`;
  /** Whether a report tells of animals and nothing else. */
  const flock = ({ loot = [] }) =>
    loot.length > GOODS &&
    !sum(loot.slice(0, GOODS)) &&
    !sum(loot.slice(GOODS + 2));
  function title(r) {
    const place = safe(r.place ?? "");
    const theirs = first(r);
    if (theirs) return theirs;
    if (r.kind === "batalla") {
      if (r.side === 0 && !r.won && r.freeCity)
        return `La guarnición de ${place} rechazó tu ataque`;
      if (r.side === 0)
        return r.won
          ? r.conquered
            ? `${place} es tuya`
            : r.post
              ? r.post === GUARDIA
                ? `Sacaste a la guardia de ${place}`
                : `Quemaste ${place}`
              : `Ganaste ${versus(place)}`
          : `Perdiste ${versus(place)}`;
      if (r.raid)
        return r.won
          ? `Rechazaste ${gang(r.name) ? "a los bandoleros" : safe(r.name).replace(/^M/, "al m")} en ${place}`
          : `${the(r.name)} ${gang(r.name) ? "saquearon" : "saqueó"} ${place}`;
      if (r.post && !r.won)
        return r.post === GUARDIA
          ? `${safe(r.name)} sacó a tu guardia de ${place}`
          : `${safe(r.name)} quemó ${place}`;
      return r.won
        ? `Rechazaste a ${safe(r.name)} en ${place}`
        : r.conquered
          ? `${safe(r.name)} te quitó ${place}`
          : `${safe(r.name)} saqueó ${place}`;
    }
    const where = provinces[r.province];
    return {
      cruce: safe(r.text ?? "Noticias del camino"),
      malon: `${the(r.name ?? "")} ${gang(r.name) ? "van" : "va"} hacia ${place}`,
      pacto: `${the(r.name ?? "")} ${gang(r.name) ? "cobraron y se fueron" : "aceptó tus raciones y se volvió"}`,
      trato: `Hay contrabandistas cerca de ${place}`,
      amago: `Se viene una sequía en ${where}: todavía podés cavar pozos`,
      sequia: `Sequía en ${where}: las chacras rinden la mitad`,
      lluvia: `Volvió a llover en ${where}`,
      temporal: `Temporal en ${where}: los caminos están embarrados`,
      llegada: `Fundaste ${place}`,
      fundar: `Fundaste ${place}`,
      ocupado:
        r.post === GUARDIA
          ? `El paso para ${place} ya lo tiene alguien que no podés atacar. Tu guardia vuelve.`
          : `El lugar para ${place} ya estaba ocupado. ${r.post ? "Tu gente vuelve" : "Los colonos vuelven"}.`,
      comercio: `${flock(r) ? "Llegaron animales" : "Llegaron recursos"} a ${place}`,
      venta: `Llegó a ${place} ${flock(r) ? "el arreo" : `la ${r.ayuda ? "ayuda" : "mercadería"}`} de ${safe(r.user ?? "")}`,
      oferta: `${safe(r.user ?? "")} le propone un trato a ${place}`,
      vencida: `Nadie tomó tu trato. Lo que ofrecías volvió a ${place}.`,
      refuerzo: `Llegaron refuerzos a ${place}`,
      retirada: `Quien atacaba ${place} se retiró. Tu tropa vuelve entera a su puesto`,
      rezagados: `Por ir fuera del camino ${r.lost + r.ill === 1 ? "se quedó atrás 1 soldado" : `se quedaron atrás ${r.lost + r.ill} soldados`}${r.place ? `, rumbo a ${place}` : ""}`,
      sobra: `En ${place} no llegaron a pelear todos. Los que esperaban en la reserva salieron y vuelven enteros`,
      tarde: r.place
        ? `Tu tropa llegó tarde a ${place} y vuelve entera`
        : "Tu tropa ya no encontró el lugar y vuelve entera",
      vacio: "Tu ejército no encontró a nadie y vuelve",
      levantado:
        r.post === GUARDIA
          ? `${place} ya cuida el paso`
          : `${place} ya está en pie`,
      partida: r.back
        ? `Volvió gente de ${place}`
        : r.dead
          ? `Hambre en ${place}`
          : sum(r.gone ?? [])
            ? `Se fue gente de ${place}`
            : `Se perdieron animales en ${place}`,
      escasez: `En ${place} se están quedando sin comida`,
      abandono: `Sin víveres, la guardia dejó ${place}`,
      quemado: `Quemaste ${place}, que estaba vacío`,
      peaje: `Pagaste peaje en ${r.tolls?.length === 1 ? safe(r.tolls[0].place) : "dos puestos"}`,
      cerrado: r.why
        ? `No pagaron el peaje de ${place}. Se vuelven.`
        : `No te dejaron pasar por ${place}. Se vuelven.`,
      desvio: `No pasaron por ${place} y siguen por otro camino`,
      demora: `El envío de ${safe(r.from ?? "")} a ${place} ${r.cause === undefined ? "tarda más de lo que elegiste" : "no pudo salir"}`,
      envios: "Tus envíos programados tienen camino nuevo",
      protegido:
        taken(r, place) ||
        `${place} no se puede atacar${REFUSALS[r.reason] ?? ""}. Tu ejército vuelve.`,
      sincanones: `${place} recién empieza y no se le tiran cañonazos. Tu ejército vuelve.`,
      paz: "La guerra terminó en Caseros. Tu ejército vuelve.",
    }[r.kind];
  }
  return {
    facing,
    gang,
    headline: (r) => title(r) ?? UNKNOWN,
    /** Whether this page has words for it. */
    knows: (r) => title(r) !== undefined,
    the,
    wild,
  };
}
