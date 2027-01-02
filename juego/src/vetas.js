// Rich places on the map: what each one has, the people who go to work it and
// how they are doing. The numbers are those of reglas/vetas.blood.
import { safe } from "./game.js";
import { ago } from "./niebla.js";

/** Kind of the posts of those who work one. */
export const CAMP = 3;
const WOOD = 1,
  MINERAL = 2, // the kinds under this one are mined
  REGROWS = 5,
  DAY = 24;
const [NEAR, FAR, , , CARTS, CHEST, , CLAIM] = [0, 1, 2, 3, 4, 5, 6, 7];
const [EACH_ONE, ENOUGH] = [11, 12];
const [WOMEN, MEN] = [6, 7];
const o = ["chico", "mediano", "grande"],
  a = ["chica", "mediana", "grande"];
/** As the server calls them, with their icon and how each size is said. */
export const KINDS = [
  { name: "Veta de plata", face: "veta", sizes: a, gives: "oro" },
  { name: "Veta de piedra", face: "cantera", sizes: a, gives: "piedra" },
  { name: "Monte tupido", face: "monte", sizes: o, gives: "madera" },
  {
    name: "Hacienda alzada",
    face: "vaqueria",
    sizes: a,
    gives: "cueros y alimento",
  },
  { name: "Campo fértil", face: "granja", sizes: o, gives: "alimento" },
];
const total = (list) => list.reduce((n, v) => n + v, 0);
/** One of them, from the row that comes in the map. */
export const read = ([id, x, y, kind, size, left, claim, ready]) => ({
  id,
  x,
  y,
  kind,
  size,
  left,
  claim,
  ready,
});
export const title = ({ kind, size }) =>
  `${KINDS[kind].name} ${KINDS[kind].sizes[size]}`;
/** Whose kind it is, from the name of somebody's camp. */
export const kindOf = (name) => KINDS.findIndex((k) => k.name === name);
export const reach = (rule, kind) => rule(395, kind < MINERAL ? FAR : NEAR);
/** Goods of a day at a place, of each kind. */
export const daily = (rule, { kind, size }, hands, pace = 1) =>
  [0, 1, 2, 3, 4].map((r) =>
    Math.round(rule(394, kind, size, hands) * rule(393, kind, r) * DAY * pace),
  );
/** Those of a town who could go. */
export const grown = (t) => t.folk[WOMEN] + t.folk[MEN];

/** What stops people from going there, or nothing. */
export function objection({
  rule,
  vein,
  home,
  town,
  hands,
  troops,
  far,
  busy,
}) {
  const { kind, size } = vein;
  const [least, most] = [rule(395, EACH_ONE), rule(392, size)],
    [few, many] = [rule(55, CAMP, 0), rule(55, CAMP, 1)],
    men = total(troops);
  if (busy)
    return "Ya tenés gente trabajando en otro lado. Es uno por caudillo.";
  if (home < rule(396, size, 1))
    return `Necesitás la comandancia en nivel ${rule(396, size, 1)}.`;
  if (home > rule(396, size, 2))
    return "Es chico para vos: queda para los pueblos que recién empiezan.";
  if (far > reach(rule, kind)) return `Queda demasiado lejos de ${town.name}.`;
  if (hands < least || hands > most)
    return `Tienen que ir entre ${least} y ${most} personas.`;
  if (hands > grown(town))
    return `En ${town.name} hay ${grown(town)} personas de 18 a 49 años.`;
  if (men < few || men > many)
    return `De guardia van entre ${few} y ${many} soldados.`;
  return "";
}

/** The panels. `on` gives what the rest of the board already knows how to do. */
export function veins(on) {
  const { fmt, span, tile, plural } = on;
  const all = () => on.found().map(read);
  const at = (x, y) => all().find((v) => v.x === x && v.y === y);
  const camp = () => on.state.posts?.find((p) => p.kind === CAMP);
  const going = () => on.state.marches.find((m) => m.kind === "veta");
  const distance = (t, v) => Math.hypot(t.x - v.x, t.y - v.y);
  const row = (name, value, note = "") =>
    `<div class="step"><span>${name}${note ? `<small>${note}</small>` : ""}</span><b>${value}</b></div>`;
  const goods = (list) => on.loot(list);
  const hours = (which) =>
    plural(on.rule(395, which) / on.pace(), "hora", "horas");
  const lode = (v) => on.rule(391, v.kind, v.size);
  const head = (v, text, skin = -1) =>
    on.head(KINDS[v.kind].face, skin, title(v), text, "", "lugares-ricos");
  /** What happens once there is nothing left. */
  const after = ({ kind }) =>
    kind < MINERAL
      ? "Cuando se termina no vuelve: aparece otra en otro lado."
      : `Se gasta, pero no se pierde: descansado, en ${plural(Math.max(1, Math.round(on.rule(393, kind, REGROWS) / on.pace())), "día vuelve", "días vuelve")} a estar entero.`;
  const lasting = (left, each) => {
    const days = left / Math.max(1, each) / DAY / on.pace();
    return days < 1.5
      ? span(days * 86_400)
      : plural(Math.round(days), "día", "días");
  };

  /** What is known about one that nobody of mine is working. */
  function facts(v) {
    const { rule } = on,
      most = rule(392, v.size),
      left = v.left < 0 ? lode(v) : (lode(v) * v.left) / 100;
    return `<p>${KINDS[v.kind].name === "Campo fértil" ? "Tierra buena sin dueño" : "Un lugar que no es de nadie"}. Mandás gente a trabajarlo para sacar ${KINDS[v.kind].gives}. ${after(v)}</p>
      ${row("Queda", v.left < 0 ? "No se sabe" : `${v.left} %`, v.left < 0 ? "Nadie tuyo lo está viendo." : "")}
      ${row(`Con ${most} personas`, lasting(left, rule(394, v.kind, v.size, most)), "Es lo que tardan en sacar todo.")}
      ${v.claim > on.now() ? `<p>Lo ganaste peleando: por ${on.clockTag(v.claim)} solo vos podés mandar gente.</p>` : ""}`;
  }
  const verdict = (v) => {
    const t = on.town(),
      { draft } = on;
    return (
      objection({
        busy: camp() || going(),
        far: distance(t, v),
        hands: draft.brazos ?? 0,
        home: Math.max(...on.state.towns.map((o) => o.levels[0])),
        rule: on.rule,
        town: { ...t, name: safe(t.name) },
        troops: on.going(t).troops,
        vein: v,
      }) ||
      (v.ready > on.now()
        ? `Todavía se está recuperando. Falta para ${on.day(v.ready)}.`
        : "") ||
      on.short(t, cabins(v))
    );
  };
  const cabins = (v) =>
    [0, 1, 2, 3, 4].map((r) => (r === WOOD ? on.rule(396, v.size) : 0));
  /** Who goes, who looks after them and what they are going to get. */
  function send(v) {
    const t = on.town(),
      { draft, rule } = on,
      most = rule(392, v.size),
      few = rule(55, CAMP, 0);
    if (draft.guard !== CAMP) {
      // As many as fit, with five to look after them if there are.
      draft.guard = CAMP;
      draft.brazos = Math.min(most, Math.max(rule(395, EACH_ONE), grown(t)));
      const spare = on.spare(t),
        kind = [0, 1, 2].find((i) => spare[i] >= few);
      draft.troops = [0, 1, 2].map((i) =>
        i === kind ? Math.min(5, spare[i]) : 0,
      );
    }
    const { kinds } = on.going(t),
      stop = verdict(v),
      hands = Math.min(most, draft.brazos),
      price = cabins(v),
      seconds = kinds.length
        ? on.march([...kinds, 2], v.x, v.y, false, t, true)
        : 0;
    return `<form data-form="faena" class="army"><h3>Mandar gente desde ${safe(t.name)}</h3>
      <label>${tile("peon")}<span>Personas</span><input type="number" name="brazos" min="${rule(395, EACH_ONE)}" max="${most}" value="${draft.brazos}"><small>hasta ${most}</small></label>
      <p>Salen de tu pueblo, de 18 a 49 años. Mientras tanto comen de tu galpón y no trabajan en otra cosa.</p>
      <h3>La guardia</h3>${on.muster(t)}
      ${hands > 0 ? `<h3>Por día sacan</h3>${goods(daily(rule, v, hands, on.pace()))}<p>Cada ${hours(CARTS)} sale sola una carreta con lo que haya.</p>` : ""}
      <h3>Para los ranchos</h3>${on.priceTag(t, price)}
      ${kinds.length ? on.passage() : ""}
      <p class="why" data-check="faena">${stop}</p>
      <button class="go" ${stop ? "disabled" : ""}>Mandar <small>${kinds.length ? span(seconds) : "elegí la guardia"}</small></button></form>
      <p>Otro caudillo puede atacarlos. Si pierde la guardia, tu gente vuelve sana y el que ganó se lleva lo que estaba listo para mandar y tiene ${hours(CLAIM)} de prioridad.</p>`;
  }
  /** A place with nobody of mine. */
  function place(v) {
    const mine = going();
    if (mine && mine.x === v.x && mine.y === v.y)
      return `${head(v, on.where(v.x, v.y))}${facts(v)}<div class="line">${tile("carreta")}<span>Tu gente va en camino</span>${on.clockTag(mine.arrive)}</div>`;
    return `${head(v, on.where(v.x, v.y))}${facts(v)}${on.choices([
      ["faena", "Mandar gente", () => send(v)],
      ["chasqui", "Chasqui", () => on.scout(v.x, v.y)],
    ])}`;
  }
  /** Those of mine who are at work. */
  function working(p) {
    const { draft, rule } = on,
      v = at(p.x, p.y) ?? { kind: Math.max(0, kindOf(p.name)), size: 0 },
      t = on.state.towns.find((o) => o.id === p.town) ?? on.town(),
      full = total(p.chest) >= p.each * rule(395, CHEST) - 1;
    return `${head(v, `Tu gente está trabajando. ${on.where(p.x, p.y)}`, on.me().faction)}
      ${p.busy ? '<p class="why">La guardia está peleando.</p>' : ""}
      ${row("Trabajan", plural(p.hands, "persona", "personas"), `De ${safe(t.name)}. Comen de su galpón.`)}
      ${row("Queda", `${Math.ceil((100 * p.left) / lode(v))} %`, v.kind < MINERAL ? "Después se termina para siempre." : "Después descansa y vuelve a crecer.")}
      ${row("Terminan en", on.clockTag(p.until))}
      ${row("Próxima carreta", on.clockTag(p.next), `Va sola a ${safe(t.name)}.`)}
      <h3>Por día sacan</h3>${goods(daily(rule, v, p.hands, on.pace()))}
      <h3>Listo para mandar</h3>${
        total(p.chest.map(Math.floor))
          ? `${goods(p.chest.map(Math.floor))}${full ? `<p class="why">No entra más en los ranchos: dejaron de juntar. Hacé lugar en el galpón de ${safe(t.name)}.</p>` : ""}<button class="go" data-pack="collect">Mandarlo ya a ${safe(on.town().name)}</button>`
          : "<p>Recién salió la última carreta.</p>"
      }
      <h3>La guardia</h3>${on.party(p.troops)}
      ${on.army(p.x, p.y, "refuerzo")}
      ${
        draft.pack
          ? `<div class="recall"><p>Vuelven todos, con lo que tengan listo. ${v.kind < MINERAL ? "Lo que queda en la veta queda ahí" : "El lugar queda ahí"}, para cualquiera.</p><button class="go" data-pack="1">Sí, que vuelvan</button><button class="quiet" data-pack="0">Dejarlos ahí</button></div>`
          : '<button class="quiet" data-pack="ask">Que vuelvan a casa</button>'
      }`;
  }
  /** Those of somebody else. */
  function theirs({ x, y, faction, name, user, at: seen }) {
    const v = at(x, y) ?? { kind: Math.max(0, kindOf(name)), size: -1 },
      known = v.size >= 0,
      text = `Lo trabaja gente de ${safe(user)}, ${on.side(faction)}. ${on.where(x, y)}`;
    return `${known ? head(v, text, faction) : on.head(KINDS[v.kind].face, faction, name, text)}
      ${seen ? on.stale(seen) : ""}
      ${known && v.left >= 0 && !seen ? row("Queda", `${v.left} %`) : ""}
      ${
        faction === on.me().faction
          ? "<p>Es de tu facción. No se atacan entre ustedes.</p>"
          : `<p>Si le ganás a la guardia, te llevás lo que tenían listo para mandar y tenés ${hours(CLAIM)} para mandar a los tuyos antes que nadie. Los que trabajan se vuelven sanos.</p>${on.road(x, y)}${on.army(x, y, "ataque")}`
      }
      ${seen ? on.scout(x, y) : ""}`;
  }

  /** My people, or where they could go. */
  function list() {
    const mine = camp();
    if (mine)
      return `<section><h3>Tu gente afuera</h3><button class="line" data-post="${mine.x},${mine.y}">${tile(KINDS[Math.max(0, kindOf(mine.name))].face)}<span>${safe(mine.name)}<small>${mine.busy ? "La guardia está peleando" : `${plural(mine.hands, "persona trabaja", "personas trabajan")}. Próxima carreta`}</small></span>${mine.busy ? "" : on.clockTag(mine.next)}</button></section>`;
    if (going()) return "";
    const { rule } = on,
      t = on.town(),
      home = Math.max(...on.state.towns.map((p) => p.levels[0]));
    const open = all()
      .filter(
        (v) =>
          v.left !== 0 &&
          v.ready <= on.now() &&
          home >= rule(396, v.size, 1) &&
          home <= rule(396, v.size, 2) &&
          distance(t, v) <= reach(rule, v.kind) &&
          !on.known().some((p) => p.x === v.x && p.y === v.y),
      )
      .sort((p, q) => distance(t, p) - distance(t, q))
      .slice(0, 3);
    return open.length
      ? `<section><h3>Para mandar gente a trabajar</h3><p>Juntan recursos ahí, y cada ${hours(CARTS)} una carreta te los trae sola. Tocá un lugar para verlo en el mapa y mandarlos.</p>${open
          .map(
            (v) =>
              `<button class="line" data-post="${v.x},${v.y}">${tile(KINDS[v.kind].face)}<span>${title(v)}<small>Para sacar ${KINDS[v.kind].gives}, a ${plural(Math.round(distance(t, v)), "legua", "leguas")}</small></span></button>`,
          )
          .join("")}</section>`
      : "";
  }
  const order = ([x, y]) => ({
    op: "faena",
    town: on.town().id,
    x,
    y,
    hands: on.draft.brazos,
    troops: on.going(on.town()).troops,
    paso: on.pass(),
  });
  /** Where to draw them. Those of others may be of a place not heard of. */
  const marks = () => {
    const posts = [
      ...(on.state.posts ?? [])
        .filter((p) => p.kind === CAMP)
        .map((p) => ({ ...p, faction: on.me().faction, mine: true })),
      ...on
        .known()
        .filter((p) => p.kind === CAMP)
        .map((p) => ({ ...p, mine: false })),
    ];
    const places = all().map((v) => ({
      ...v,
      face: KINDS[v.kind].face,
      name: title(v),
      by: posts.find((p) => p.x === v.x && p.y === v.y),
    }));
    return [
      ...places,
      ...posts
        .filter((p) => !places.some((v) => v.by === p))
        .map((p) => ({
          x: p.x,
          y: p.y,
          size: 0,
          left: -1,
          face: KINDS[Math.max(0, kindOf(p.name))].face,
          name: p.name,
          by: p,
        })),
    ].map((v) => ({
      ...v,
      note: v.by?.at ? ago(on.now() - v.by.at) : "",
    }));
  };

  // News ------------------------------------------------------------------------
  function headline(r) {
    const name = KINDS[r.what]?.name ?? "";
    if (r.kind === "veta")
      return `Apareció cerca: ${title({ kind: r.what, size: r.size }).toLowerCase()}`;
    if (r.kind === "faena") return `Tu gente ya trabaja: ${name.toLowerCase()}`;
    if (r.kind === "agotada")
      return r.mine
        ? `Se terminó la ${name.toLowerCase()}`
        : `No queda nada por ahora: ${name.toLowerCase()}`;
    if (r.kind === "dejada")
      return `Tu gente dejó el lugar: ${name.toLowerCase()}`;
    if (r.kind === "sinlugar") return "Tu gente vuelve sin haber empezado";
    if (r.kind === "batalla" && r.post === CAMP) {
      const place = safe(r.place).toLowerCase();
      return r.side
        ? r.won
          ? `Rechazaste a ${safe(r.name)}: ${place}`
          : `${safe(r.name)} echó a tu gente: ${place}`
        : r.won
          ? `Ganaste el lugar: ${place}`
          : `No pudiste con la guardia: ${place}`;
    }
  }
  const look = (r) =>
    `<button class="quiet" data-post="${r.x},${r.y}">Ver en el mapa</button>`;
  function detail(r) {
    return {
      veta: () =>
        `<p>Podés mandar gente a trabajar y sacar ${KINDS[r.what].gives}. Es de quien llegue primero, y del que lo sepa cuidar.</p>${look(r)}`,
      faena: () =>
        `<p>${plural(r.hands, "persona armó", "personas armaron")} los ranchos. Lo que saquen va solo a tu pueblo en carretas.</p>${look(r)}`,
      agotada: () =>
        `<p>Tu gente vuelve a casa con lo último que sacó. ${r.mine ? "Esa veta no vuelve, pero va a aparecer otra en otro lado." : "El lugar sigue ahí y se va a recuperar solo."}</p>`,
      dejada: () =>
        "<p>Pasaron varios días sin que entraras y volvieron a casa, con lo que tenían listo. Lo que quedaba sigue ahí, para cualquiera.</p>",
      sinlugar: () =>
        `<p>${
          {
            agotada: "Cuando llegaron ya no quedaba nada.",
            gente: "Cuando llegaron ya había otros.",
            ganada: "Otro caudillo lo ganó peleando y tiene la prioridad.",
            crece: "Cuando llegaron todavía se estaba recuperando.",
          }[r.why]
        } Vuelven todos, con la madera.</p>`,
    }[r.kind]?.();
  }
  return {
    at,
    check: ([x, y]) => (at(x, y) ? verdict(at(x, y)) : ""),
    detail,
    headline,
    list,
    marks,
    order,
    place,
    theirs,
    working,
  };
}
