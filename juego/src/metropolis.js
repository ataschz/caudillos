// The fourteen great cities on screen. Nobody attacks or rules them: they buy
// and sell what each region makes, help the towns around and favour whoever
// they think best of. Only the time of today is told, because what comes later
// is a surprise. The words are in reglas/metropolis.js.
import { Landmark, Ship } from "lucide";
import { JERKY, WARES } from "../../reglas/generos.js";
import {
  amounts,
  GREAT,
  helpText,
  isMetropolis,
  timeOf,
  TIMES,
} from "../../reglas/metropolis.js";
import { bookLink } from "./ayuda.js";
import { FIRST_WARE, WARE_FACES, WARE_NAMES } from "./generos.js";
import { HORSE, isBeast, MULE } from "./establo.js";
import { crammed } from "./mercado.js";

const [GOLD, HIDES] = [2, 4],
  SHOP = 9,
  /** Dried meat, as a deal calls it. */
  DRIED_MEAT = FIRST_WARE + JERKY;
/** What can be used to pay for something, as it is said. */
const COINS = [
  [GOLD, "oro"],
  [HIDES, "cueros"],
  [HORSE, "caballos"],
  [MULE, "mulas"],
  [DRIED_MEAT, "tasajo"],
];
/** "40 de oro", and "2 caballos" on their own. */
const ofIt = (kind) => (isBeast(kind) ? "" : " de");
/** Cities told at the market, and buyers in the panel of the craft. */
const NEAR = 4;

/** `on` gives what the rest of the board already knows how to do. */
export function metropolises(on) {
  const { fmt, icon, span, tile } = on;
  const world = () => on.state?.metropolis;
  const great = (city) => !!world() && isMetropolis(on.rule, city);
  const time = (city) => timeOf(on.rule, city, world().chapter);
  const spot = (city) => [on.rule(22, city, 0), on.rule(22, city, 1)];
  const fame = (city) => on.state.comercio?.fama[city]?.[0] ?? on.rule(202);
  /** Up to two decimals, as people write prices. */
  const coin = (n) => String(Math.round(n * 100) / 100).replace(".", ",");
  const extra = (t) => on.extra(t);
  /** Whether the war has it shut, and whether it has a fair of animals. Any
   * other city is always open. */
  const isShut = (city) => great(city) && time(city).shut;
  const hasDroves = (city) => !great(city) || time(city).droves;

  /** Gold that a city gives for a ware, or asks for it. */
  const pays = (city, ware, t) =>
    on.rule(645, city, ware, world().chapter, fame(city), t ? extra(t) : 0);
  const asks = (city, ware) =>
    on.rule(646, city, ware, world().chapter, fame(city));
  /** What is left for today. */
  const left = (city, ware, buys) =>
    world().lonja.find(
      (l) => l.city === city && l.ware === ware && l.buys === buys,
    )?.left ?? on.rule(648, city, ware, world().chapter, buys ? 1 : 0);
  /** What a plain good is changed for, as the server does it. */
  const rate = (city, t, gold, value = fame(city)) =>
    Math.min(
      on.rule(652, 2),
      on.rule(650, city, world().chapter, value) *
        (1 + (gold && t ? extra(t) : 0)),
    );

  // What can be done --------------------------------------------------------------

  /** Everything that may be traded there today. `v` sells one of mine, `c` buys
   * one of theirs and `o` changes a plain good for gold. */
  function bargains(city) {
    const { buys, plain, sells } = time(city);
    return [
      ...sells.map((ware) => ({ id: `c${ware}`, kind: "c", ware })),
      ...buys.map((ware) => ({ id: `v${ware}`, kind: "v", ware })),
      ...plain.map((good) => ({ good, id: `o${good}`, kind: "o" })),
    ];
  }
  const label = ({ good, kind, ware }) =>
    kind === "c"
      ? `Comprar ${WARES[ware].name}`
      : kind === "v"
        ? `Vender ${WARES[ware].name}`
        : `Vender ${on.wares[good].toLowerCase()} por oro`;
  /** What they take for something, with how many of each go for one. */
  const coins = (city, ware) =>
    COINS.flatMap(([kind, name]) => {
      const worth = on.rule(647, city, ware, world().chapter, kind);
      return worth ? [{ each: asks(city, ware) / worth, kind, name }] : [];
    });
  /** What is in the form. */
  function chosen(city) {
    const t = on.town(),
      all = bargains(city),
      it = all.find(({ id }) => id === on.draft.trato) ?? all[0];
    if (!it) return;
    const count = Number(on.draft.cuanto ?? (it.kind === "o" ? 100 : 10)) || 0;
    if (it.kind === "o")
      return { ...it, all, count, gets: count * rate(city, t, true), t };
    if (it.kind === "v")
      return { ...it, all, count, gets: count * pays(city, it.ware, t), t };
    const ways = coins(city, it.ware),
      pay = ways.find(({ kind }) => kind === on.draft.paga) ?? ways[0];
    return {
      ...it,
      all,
      count,
      costs: pay ? Math.ceil(pay.each * count - 1e-6) : 0,
      pay,
      t,
      ways,
    };
  }
  /** What stops that from leaving, or nothing. */
  function check(city) {
    const it = great(city) && chosen(city);
    if (!it || isShut(city)) return "Hoy no hay nada para comerciar.";
    const { count, costs, good, kind, pay, t, ware } = it;
    if (!t.levels[SHOP])
      return `${on.safe(t.name)} no tiene mercado ni carretas.`;
    const least = kind === "o" ? on.rule(171) : 1;
    if (!Number.isInteger(count) || count < least)
      return `Elegí cuánto, desde ${fmt(least)}.`;
    if (kind !== "o") {
      const rest = left(city, ware, kind === "v");
      if (count > rest)
        return rest
          ? `Hoy te ${kind === "v" ? "compran" : "venden"} ${fmt(rest)} más.`
          : `Por hoy no te ${kind === "v" ? "compran" : "venden"} más. Probá más tarde.`;
    }
    const [what, much, name] =
      kind === "c"
        ? [pay?.kind, costs, pay?.name]
        : kind === "v"
          ? [FIRST_WARE + ware, count, WARES[ware].name]
          : [good, count, on.wares[good].toLowerCase()];
    if (what === undefined) return "Hoy no te reciben nada a cambio.";
    if (much > on.has(t, what))
      return `Hacen falta ${fmt(much)}${ofIt(what)} ${name}, y en ${on.safe(t.name)} tenés ${fmt(on.has(t, what))}.`;
    // Animals walk, and what they pay for comes back in the carts.
    const load = isBeast(what) ? count : Math.max(much, count);
    return load > on.carts(t)
      ? crammed({ carts: on.carts(t), fleet: on.fleet(t), load })
      : "";
  }
  function order(city) {
    const { count, good, kind, pay, t, ware } = chosen(city),
      base = { city, op: "comerciar", paso: on.draft.pass, town: t.id };
    return [
      kind === "o"
        ? { ...base, amount: count, give: good, oro: true }
        : { ...base, count, paga: kind === "c" ? pay.kind : undefined, ware },
      kind === "c" ? "Salieron a comprar." : "Salieron las carretas.",
    ];
  }
  function stall(city) {
    if (on.over()) return "<p>La temporada terminó: ya no se comercia.</p>";
    if (isShut(city))
      return "<p>Está cerrada: no compra, no vende ni deja abrir casas de comercio. Si alguna vez vuelve a abrir, lo vas a ver acá.</p>";
    const it = chosen(city);
    if (!it) return "<p>En estos años no compra ni vende géneros.</p>";
    const { all, costs, count, gets, kind, pay, t, ways } = it,
      stop = check(city);
    const deal =
      kind === "c"
        ? `<span>Pagás ${fmt(costs)}${ofIt(pay?.kind)}</span><select name="paga" aria-label="Con qué pagás">${ways.map((w) => `<option value="${w.kind}" ${w === pay ? "selected" : ""}>${w.name}</option>`).join("")}</select>`
        : `<span class="wide">Te pagan ${fmt(gets)} de oro</span>`;
    return `<form data-form="lonja" class="army"><h3>Mandar carretas desde ${on.safe(t.name)}</h3>
      <div class="swap"><select name="trato" class="wide" aria-label="Qué hacer">${all.map((b) => `<option value="${b.id}" ${b.id === it.id ? "selected" : ""}>${label(b)}</option>`).join("")}</select>
      <input name="cuanto" type="number" min="1" value="${count}" aria-label="Cantidad">${deal}</div>
      ${on.cross?.escort(t, "lonja") ?? ""}${on.passage(true)}<p class="why" data-check="lonja">${stop}</p>
      <button class="go" ${stop ? "disabled" : ""}>Mandar <small>${span(on.travel([0], ...spot(city)))} de ida</small></button>
      <p class="why">El precio queda arreglado cuando salen. Con más reputación, mejora.</p></form>`;
  }

  // What is told --------------------------------------------------------------------

  const line = (face, name, small, side) =>
    `<div class="line">${tile(face)}<span>${name}<small>${small}</small></span><b>${side}</b></div>`;
  const today = (n) => (n ? `Hoy, hasta ${fmt(n)}` : "Por hoy no hay más");
  function prices(city) {
    const { buys, plain, sells } = time(city),
      t = on.town();
    const sold = sells.map((w) =>
      line(
        WARE_FACES[w],
        WARE_NAMES[w],
        today(left(city, w, false)),
        `${coin(asks(city, w))} de oro`,
      ),
    );
    const bought = [
      ...buys.map((w) =>
        line(
          WARE_FACES[w],
          WARE_NAMES[w],
          today(left(city, w, true)),
          `${coin(pays(city, w, t))} de oro`,
        ),
      ),
      ...plain.map((r) =>
        line(
          on.goods[r],
          on.wares[r],
          "Lo que quieras",
          `${fmt(100 * rate(city, t, true))} por cada 100`,
        ),
      ),
    ];
    if (isShut(city)) return "";
    return `${sold.length ? `<h3>Vende</h3>${sold.join("")}` : ""}${bought.length ? `<h3>Compra</h3>${bought.join("")}` : ""}`;
  }
  /** What a town has for being near it. */
  function shade(city) {
    const { perk, share } = time(city),
      t = on.town();
    if (!perk) return "";
    const help = t?.region?.help;
    if (help?.city === city && help.kind)
      return `<p><b>${on.safe(t.name)} está cerca.</b> ${helpText(on.rule, help.kind, help.part)}${
        help.part < help.most - 0.005
          ? ` Con la mejor reputación, ${amounts(on.rule, help.kind, help.most)
              .map((n) => `${n} %`)
              .join(" y ")}.`
          : ""
      }</p>`;
    return `<p>A los pueblos de cerca los ayuda. Al que está al lado y tiene la mejor reputación: ${lower(helpText(on.rule, perk, on.rule(644, perk) * share))} A ${fmt(on.rule(652))} leguas en línea recta ya no llega.</p>`;
  }
  const lower = (text) => text[0].toLowerCase() + text.slice(1);
  /** Whom it favours, as everybody can see. */
  function favour(city) {
    const { faction = -1, sums = [] } = world().favor[city] ?? {},
      best = sums
        .map((n, f) => ({ f, n }))
        .filter(({ n }) => n > 0)
        .sort((a, b) => b.n - a.n)
        .slice(0, 3);
    return `<div class="step"><span>Su favor<small>Suma las ${on.rule(651)} mejores reputaciones de cada facción, desde ${on.rule(657)} y sin contar a quien tiene protección de bienvenida. Los puntos de la ciudad se reparten entre esos caudillos.</small></span><b>${faction < 0 ? "De nadie" : on.side(faction)}</b></div>
      ${best.length > 1 ? `<p>${best.map(({ f, n }) => `${on.side(f)}, ${fmt(n)}`).join(". ")}.</p>` : ""}`;
  }
  /** For the page of a city. */
  function card(city) {
    if (!great(city)) return "";
    const [title, why] = TIMES[time(city).row] ?? ["", ""];
    return `<section class="traffic metropolis"><h3>${icon(Landmark, 18)}${title}${bookLink("metropolis")}</h3><p>${why}</p>
      <p>Es una metrópoli: nadie la ataca ni la gobierna.</p>
      ${shade(city)}${favour(city)}${prices(city)}${on.town() ? stall(city) : ""}</section>`;
  }

  /** The closest ones that have something, each with what it says of it. */
  const closest = (t, say) =>
    GREAT.flatMap((city) => {
      const said = great(city) && say(city);
      const [x, y] = spot(city);
      return said ? [{ city, far: Math.hypot(x - t.x, y - t.y), said }] : [];
    })
      .sort((a, b) => a.far - b.far)
      .slice(0, NEAR);
  const row = ({ city, said }) =>
    `<button class="line place" data-post="${spot(city).join()}"><span>${on.safe(on.name(city))}<small>${said[0]}</small></span>${said[1] ? `<b>${said[1]}</b>` : ""}</button>`;
  /** Who pays for something, next to where it is made. */
  function buyers(t, ware) {
    const all = world()
      ? closest(t, (city) => {
          const n = !isShut(city) && pays(city, ware, t);
          return n && ["La compra por oro", coin(n)];
        })
      : [];
    return all.length
      ? `<h3>Dónde se vende cerca</h3>${all.map(row).join("")}`
      : "";
  }
  /** All of them together, at the market. */
  function summary(t) {
    if (!world()) return "";
    const list = (which) =>
      which.map((w) => WARES[w].name).join(", ") || "nada";
    return `<h3>${icon(Ship, 18)}Metrópolis cerca de ${on.safe(t.name)}</h3>${closest(
      t,
      (city) => {
        const { buys, sells, shut } = time(city);
        if (shut) return ["Cerrada en estos años", ""];
        return [`Vende ${list(sells)}. Compra ${list(buys)}`, ""];
      },
    )
      .map(row)
      .join("")}`;
  }

  // Reports ---------------------------------------------------------------------------

  const wares = (list) => (list ?? []).slice(FIRST_WARE);
  const any = (list) => wares(list).some(Boolean);
  function headline(r) {
    const place = on.safe(r.place ?? "");
    if (r.kind === "metropoli")
      return `${on.safe(r.left ?? "")} es una metrópoli: nadie la gobierna`;
    if (r.kind !== "comercio" || !r.stage) return;
    if (r.stage === "cambio")
      return `En ${place} cambiaron los tiempos y las carretas vuelven`;
    if (r.stage !== "trato") return;
    return any(r.gave) && !any(r.loot)
      ? `Vendiste géneros en ${place}`
      : any(r.loot)
        ? `Compraste géneros en ${place}`
        : undefined;
  }
  function detail(r) {
    if (r.kind === "comercio" && r.stage === "cambio")
      return `<p>Cuando llegaron ya no compraban ni vendían eso. La carga vuelve entera.</p>${on.loot(r.loot)}`;
    if (r.kind !== "metropoli") return "";
    return `<p>Desde hoy las catorce ciudades más grandes se ganan con comercio y no con tropa. Te quedaste con la mejor reputación y con una casa de comercio ahí, que no cuenta para el límite de casas.</p>
      <p>Todo lo que tenías se mudó a ${on.safe(r.place ?? "")}.</p>${on.moved(r)}`;
  }

  /** What some carts are doing. */
  function load(m) {
    const { buys, ware } = m.para?.trade ?? {};
    if (ware === undefined) return "";
    return `${buys ? "Carretas a vender" : "Carretas a comprar"} ${WARES[ware].name} en ${m.name}`;
  }

  return {
    buyers,
    card,
    check,
    detail,
    great,
    hasDroves,
    headline,
    isShut,
    load,
    order,
    rate,
    summary,
  };
}
