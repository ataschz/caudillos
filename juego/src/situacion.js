// What the Cartilla may say of whoever reads it: the town they have on screen
// and who they are. It is only ever asked with their own town, never with
// somebody else's. To show something more, add it to `values`: that name can
// then be used in the pages, as docs/cartilla/LEEME.md tells.
import { craftOf, knownFor, WARES } from "../../reglas/generos.js";
import { OUTER, PLACES, workAt } from "../../reglas/lugares.js";
import { greatAt, raisedAt } from "../../reglas/mayores.js";
import { GREAT, helpText } from "../../reglas/metropolis.js";
import { counters } from "../../reglas/negocios.js";
import { safe } from "./game.js";
import { zeal } from "./lealtad.js";

/** The works as the pages call them, with their number. */
export const WORKS = {
  comandancia: [0, "la comandancia"],
  chacra: [1, "la chacra"],
  aserradero: [2, "el aserradero"],
  mina: [3, "la mina"],
  cantera: [4, "la cantera"],
  galpon: [5, "el galpón"],
  casas: [6, "las casas"],
  cuartel: [7, "el cuartel"],
  mangrullo: [8, "el mangrullo"],
  mercado: [9, "el mercado"],
  vaqueria: [10, "la vaquería"],
  posta: [11, "la posta"],
  herreria: [12, "la herrería"],
  hospital: [13, "el hospital"],
  parque: [14, "el parque de artillería"],
  establo: [20, "el establo"],
  zanja: [21, "la zanja"],
  oficio: [22, "el oficio de la tierra"],
};

const placesOf = ({ land }, work) =>
  PLACES.flatMap((_, n) => (workAt(n, land) === work ? [n] : []));
/** The highest level of a work in a town: there may be many chacras. */
export const levelOf = (town, work) =>
  Math.max(0, ...placesOf(town, work).map((n) => town.levels[n] ?? 0));
/** The level of the first one, the one of the town itself: it is what the rules
 * look at when they ask for the chacra of a town and not for its best one. */
export const centerOf = (town, work) =>
  town.levels[placesOf(town, work)[0]] ?? 0;
/** Where to ask about a work: the best one there is, or the first place for it.
 * The outskirts go last, because they may still be shut. Nothing if the land of
 * the town does not have it. */
export function placeOf(town, work) {
  const all = placesOf(town, work);
  return all.sort(
    (a, b) =>
      (town.levels[b] ?? 0) - (town.levels[a] ?? 0) ||
      OUTER.includes(a) - OUTER.includes(b) ||
      a - b,
  )[0];
}

// What only the world being played knows -------------------------------------------
const list = new Intl.ListFormat("es", { type: "conjunction" });
const whole = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const say = (n) => whole.format(Math.round(n));
const some = (n, one, more) => `${say(n)} ${n === 1 ? one : more}`;
const total = (amounts) => amounts.reduce((a, b) => a + b, 0);
const TOP = 10,
  CRAFT = 22,
  RIDER = 4;

/** What its people think of them, and what it does to their work. */
function loyal(rule, town) {
  const { loyalty } = town;
  if (!loyalty) return "";
  const { aim, value } = loyalty,
    gap = Math.round(aim) - Math.round(value);
  const part = (good) => {
    const n = Math.round((zeal(rule, town, good) - 1) * 100);
    return n
      ? `un ${say(Math.abs(n))} % ${n > 0 ? "más" : "menos"}`
      : "lo normal";
  };
  const gives = loyalty.spare
    ? `Como no es tu capital, de madera, oro, piedra, cueros y géneros rinde ${part(1)}. De alimento y en los negocios, ${part(0)}.${loyalty.until ? " Además le falta guarnición y se puede sublevar: en su panel dice cuándo y cómo frenarlo." : ""}`
    : `Las obras y los negocios rinden ${part(0)}.`;
  return `La lealtad está en ${say(value)} y ${gap ? `${gap > 0 ? "sube" : "baja"} hasta ${say(aim)}` : "se mantiene"}. ${gives}`;
}
/** What the land makes, what there is of everything and what arms cost. */
function wares(rule, town, { city, now }) {
  if (!town.region) return "";
  const land = rule(13, town.x, town.y) % 32,
    own = knownFor(rule, land),
    level = levelOf(town, CRAFT),
    has = (town.wares?.stock ?? []).flatMap((n, g) =>
      n >= 1 ? [`${say(n)} de ${WARES[g].name}`] : [],
    );
  const { far, free, port } = town.region,
    craft = own >= 0 && WARES[own].craft.toLowerCase();
  const makes =
    own < 0
      ? "En tu tierra no se hace ningún género: se consiguen comerciando."
      : craftOf(rule, land) < 0
        ? `En tu tierra se hace ${WARES[own].name}, en el ${craft}.`
        : `En tu tierra se hace ${WARES[own].name}. El oficio es el ${craft}: ${level ? `lo tenés en nivel ${level}` : "te falta levantarlo"}.`;
  const arms =
    free > now
      ? "Todavía no te piden ropa ni armas."
      : `Tu puerto es ${safe(city(port))}: sin efectos de ultramar, las armas te salen ${far > 0.005 ? `${say(far * 100)} % más` : "al precio de siempre"}.`;
  return `${makes} ${has.length ? `Tenés guardado ${list.format(has)}.` : "No tenés ninguno guardado."} ${arms}`;
}
/** The great city that they have near, and where their name already counts. */
function cities(rule, town, { city, fame }) {
  if (!town.region) return "";
  const { help } = town.region,
    known = GREAT.filter((n) => fame(n) >= rule(657)).map((n) => safe(city(n)));
  const near = help?.kind
    ? `Te ayuda ${safe(city(help.city))}: ${helpText(rule, help.kind, help.part).toLowerCase()}`
    : "Ninguna metrópoli te ayuda: están lejos, o la más cercana no da nada.";
  return `${near} ${known.length ? `Tu reputación ya cuenta para el favor de ${list.format(known)}.` : `Tu reputación todavía no cuenta para el favor de ninguna: hace falta ${say(rule(657))}.`}`;
}
/** What can begin today, or what is missing for it. */
function works(town, going) {
  const begun = going
    ? "Ya tenés una en marcha: la próxima, cuando termine."
    : "";
  const centre = town.levels[0] ?? 0;
  if (centre < TOP)
    return `${begun} Te falta la comandancia en nivel ${TOP}: la tenés en ${centre}.`;
  const names = new Map(Object.values(WORKS)),
    ready = new Set(
      town.levels.flatMap((level, n) => {
        const work = level >= TOP ? greatAt(n, town.land) : -1;
        return raisedAt(town, n) < 5 && names.has(work)
          ? [names.get(work)]
          : [];
      }),
    );
  return `${begun} ${ready.size ? `Ya llegaron al nivel ${TOP}: ${list.format(ready)}.` : `Te falta un edificio en nivel ${TOP}.`}`;
}
/** Those who hold a road or a pass, among all their towns. */
function posts({ posts: all }) {
  if (!all) return "";
  const [have, most] = all;
  return most
    ? `Entre todos tus pueblos podés tener ${some(most, "puesto o guardia", "puestos o guardias")}, y ${have ? `tenés ${say(have)}` : "todavía no tenés ninguno"}.`
    : "Con tu comandancia todavía no podés tener puestos ni guardias lejos del pueblo.";
}
/** Who could go out of this town now. */
function ready(town, { guarded }) {
  const all = total(Object.values(town.troops ?? {})),
    riding = town.troops?.[RIDER] ?? 0;
  return `En casa ${all ? `tenés ${some(all, "soldado", "soldados")}, ${riding ? some(riding, "jinete", "jinetes") : "ninguno a caballo"}` : "no tenés soldados"}.${guarded ? " Todavía tenés la protección de bienvenida: al salir la perdés." : ""}`;
}
const roads = ({ free, moving }) =>
  `${moving ? `Tenés ${some(moving, "viaje", "viajes")} en camino` : "No tenés a nadie en camino"}, y ${free ? `hay ${some(free, "chasqui libre", "chasquis libres")}` : "no hay ningún chasqui libre"} en este pueblo para cambiarles el rumbo.`;
const pacts = ({ pacts: all }) =>
  all
    ? `${all.have ? `Tenés ${some(all.have, "pacto", "pactos")}` : "No tenés ningún pacto"}, de ${say(all.most)} que podés tener.${all.asked ? ` Te ${all.asked === 1 ? "espera una propuesta" : "esperan propuestas"} sin contestar.` : ""}`
    : "";

/** What the pages may ask for, each one a phrase, with nothing to say until the
 * world that is being played gives it. */
export const OWN = [
  ...["mi_lealtad", "mis_generos", "mis_ciudades", "mis_mayores"],
  ...["mis_puestos", "mi_tropa", "mis_viajes", "mis_pactos"],
];
/** `leader` has the faction and the skill. `many`: there are more towns. `world`
 * is what is known of their game besides the town: see `standing` in mundo.js.
 * It never has anything of anybody else, not even a name. */
export const situation = ({ leader, many, rule, town, world }) => ({
  center: (work) => centerOf(town, work),
  level: (work) => levelOf(town, work),
  town: many ? town.name : "",
  values: {
    faccion: leader.faction,
    habilidad: leader.skill,
    negocios: counters(town.levels),
    ...(world && {
      mi_lealtad: loyal(rule, town),
      mi_tropa: ready(town, world),
      mis_ciudades: cities(rule, town, world),
      mis_generos: wares(rule, town, world),
      mis_mayores: town.region ? works(town, world.raising) : "",
      mis_pactos: pacts(world),
      mis_puestos: posts(world),
      mis_viajes: roads(world),
    }),
  },
});
