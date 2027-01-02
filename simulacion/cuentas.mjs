// Where everything that a caudillo makes goes: what people, soldiers and animals
// eat, wages, each kind of order, and what is lost because it does not fit in
// the store. It is worked out from what the page tells them in each visit, and
// what an order costs is what it leaves out of the stores.
import { clock, HOUR, rule } from "./mundo.mjs";
import { LOST, MADE } from "./partes.mjs";
import { FIVE, sum, sums, WORKS } from "./jugadores.mjs";

/** What each order is for. The others go together. */
const ORDERS = {
  construir: "obras",
  mayor: "obras mayores",
  cambiar: "cambios en el mercado",
  comerciar: "géneros y tratos",
  ofrecer: "géneros y tratos",
  aceptar: "géneros y tratos",
  entrenar: "reclutar y herrería",
  mejorar: "reclutar y herrería",
  criar: "reclutar y herrería",
  cerco: "comida que va al campamento",
  "marchar:ataque": "comida de marcha",
  "marchar:fundar": "fundar",
  apoyar: "géneros y tratos",
  cabildo: "el Cabildo",
};
const QUIET = new Set(["estado", "leer"]);
/** The goods do not weigh the same, but they are changed one for another. */
const stock = (p) => sum(p.now.towns.map((t) => sum(t.res)));

/** All that comes in to a town in an hour, with what shops and taxes leave. */
export const income = ({ gross, duties, shops }) =>
  sum(gross) + (duties ?? 0) + (shops?.gold ?? 0);

/** Keeps the accounts of somebody from now on, in `p.book`: units of any good,
 * by what they went to. Whoever reads it may begin a new one. */
export function account(p) {
  p.book = {};
  const add = (what, n) => {
    if (n) p.book[what] = (p.book[what] ?? 0) + n;
  };
  const kept = new Map(),
    drawn = new Map();
  /** What a great work took meanwhile, see obras.mjs. */
  p.drained = (town, goods) => {
    const was = drawn.get(town)?.all ?? FIVE.map(() => 0);
    drawn.set(town, { all: was.map((v, r) => v + goods[r]), last: goods });
  };
  /** What each town was making when they left it. */
  const leave = () => {
    kept.clear();
    drawn.clear();
    for (const t of p.now?.towns ?? [])
      kept.set(t.id, { at: clock.now, res: [...t.res], s: sums(t) });
  };
  const back = () => {
    for (const t of p.now.towns) {
      const was = kept.get(t.id);
      if (!was) continue;
      const hours = (clock.now - was.at) / HOUR,
        { s } = was;
      if (!hours) continue;
      const { eaten, net, paid } = s;
      const went = {
        "comida de la gente": eaten.people + (eaten.camp ?? 0),
        "comida de la tropa": eaten.troops,
        "comida de los animales": eaten.animals ?? 0,
        "sueldos de la tropa": paid.troops,
        "sueldos de peones y conchabados": paid.hands + (paid.peons ?? 0),
        leña: s.burnt ?? 0,
      };
      add("produce", income(s) * hours);
      for (const [what, n] of Object.entries(went)) add(what, n * hours);
      // What is left is what the shops buy to sell.
      add(
        "lo que compran los negocios",
        (income(s) - sum(net) - sum(Object.values(went))) * hours,
      );
      for (const r of FIVE) add(`${MADE}${r}`, s.gross[r] * hours);
      // Shops and taxes leave gold.
      add(`${MADE}2`, (income(s) - sum(s.gross)) * hours);
      const cap = rule(4, t.levels[WORKS.STORE]);
      for (const r of FIVE) {
        const { all, last } = drawn.get(t.id) ?? {};
        const more = net[r] * hours - (t.res[r] - was.res[r]) - (all?.[r] ?? 0);
        // A full store: what was going to come in and did not is lost.
        if (more > 0 && t.res[r] + (last?.[r] ?? 0) >= cap * 0.995) {
          add("se pierde", more);
          add(`${LOST}${r}`, more);
        } else add("llega de afuera", -more);
      }
      add("horas", hours);
      add(
        "lleno",
        hours * (sum(t.res.map((v) => Math.min(1, v / cap))) / FIVE.length),
      );
    }
  };
  const order = p.order.bind(p);
  p.order = async (op, rest = {}) => {
    const had = p.now?.towns ? stock(p) : 0;
    const done = await order(op, rest);
    if (!done || !p.now?.towns) return done;
    if (op === "estado" && kept.size) back();
    else if (!QUIET.has(op)) {
      const name = typeof rest.kind === "string" ? `${op}:${rest.kind}` : op;
      add(ORDERS[name] ?? "otras órdenes", had - stock(p));
    }
    // From here on everything is counted from this moment.
    leave();
    return done;
  };
}
