// Chasquis who look at the town of somebody else: on the sly or as a guest. What
// they bring is in their report, a picture of that moment, and nothing here
// knows more than that. The numbers are in reglas/miradas.blood.
import { safe } from "./game.js";
import { ago } from "./niebla.js";
import { BANDS } from "./lealtad.js";
import { TRADES } from "./negocios.js";

const TOWER = 8,
  TOP = 10,
  // No garrison counts for more than this in the rule.
  CROWD = 100;
export const [LOOK, SPY, VISIT] = ["mirar", "espiar", "visitar"];
const DOES = { [LOOK]: "Mirar", [SPY]: "Espiar", [VISIT]: "Visitar" };
/** How well they count, by how many go. */
const DETAIL = ["muy por encima", "más o menos", "bastante bien"];
/** How many soldiers there are, for whoever only saw them from far. */
const CROWDS = [
  [10, "Casi nadie"],
  [60, "Poca tropa"],
  [250, "Bastante tropa"],
  [Infinity, "Muchísima tropa"],
];

/** Between how many and how many of each hundred times they are found out,
 * going by what is known of that town: nothing, or the last picture of it. */
export function odds(rule, n, seen) {
  const { guardia: [low, high] = [0, 0], obras } = seen ?? {},
    // On the sly only whether there is a mangrullo; as a guest, also its level.
    tower = obras?.find((o) => (o[0] ?? o) === TOWER),
    [least, most] = !obras
      ? [0, TOP]
      : tower === undefined
        ? [0, 0]
        : [tower[1] ?? 1, tower[1] ?? TOP];
  return [
    rule(440, n, least, low),
    // With 60 as an end there are 59 of them at the most.
    rule(440, n, most, high ? Math.max(low, high - 1) : CROWD),
  ];
}
export const percent = ([low, high]) =>
  low === high ? `${low} %` : `${low} a ${high} %`;
/** The soldiers of a picture, in words. */
export function guarded([low, high], n) {
  const many = high
    ? low
      ? `unos ${low} a ${high}`
      : `menos de ${high}`
    : `más de ${low}`;
  if (n > 1) return `Tropa: ${many}`;
  return `${CROWDS.find(([end]) => low < end)[1]}, ${many}`;
}

/** The panels. `on` gives what the board already knows. */
export function glances(on) {
  const { clockTag, fmt, plural } = on;
  const doors = () => on.state.visitas ?? { espera: [], invitan: [] };
  const called = (r) => safe(r.place || "ese pueblo");

  /** The last picture of a place, while its report is still there. */
  const last = (x, y) =>
    on.state.reports.find(
      (r) => r.kind === "mirada" && r.obras && r.x === x && r.y === y,
    );
  /** What a chasqui can do in a town, as it is known: from `ally` to `near`,
   * which is in sight, so there is no need to go to have a look. */
  function ways({ ally, near, sheltered, user }) {
    if (!user) return near ? [] : [LOOK];
    return [
      ...(near ? [] : [LOOK]),
      ...(ally || (near && sheltered) ? [] : [SPY]),
      ...(ally || doors().invitan.includes(user) ? [VISIT] : []),
    ];
  }
  /** Which of them is chosen, and how many go. */
  const chosen = (all) =>
    all.includes(on.draft.mira) ? on.draft.mira : all[0];
  const count = (way) =>
    way === SPY ? Math.min(on.rule(441, 0), Number(on.draft.cuantos) || 1) : 1;
  /** Until when they have to wait to send to somebody again. */
  const wait = (user) =>
    doors().espera.find(
      ([who, until]) => who === user && until > on.now(),
    )?.[1];

  const choice = (all, way) =>
    all.length < 2
      ? ""
      : `<fieldset class="stance ways"><legend>A qué va</legend>${all.map((w) => `<label><input type="radio" name="mira" value="${w}" ${w === way ? "checked" : ""}><span>${DOES[w]}</span></label>`).join("")}</fieldset>`;
  /** What is going to happen, before sending them. */
  function plan(way, { user, x, y }) {
    if (way === VISIT)
      return `<p>Va de visita y te trae cada edificio con su nivel${on.state.revision ? ", y la lealtad" : ""}. ${safe(user)} se entera.</p>`;
    const { rule } = on,
      seen = last(x, y),
      n = count(way);
    return `<p>Mira con disimulo: qué edificios hay, sin el nivel, y cuánta tropa.</p>
      <fieldset class="stance spies"><legend>Cuántos van <small>Los descubren</small></legend>${DETAIL.slice(
        0,
        rule(441, 0),
      )
        .map(
          (detail, i) =>
            `<label><input type="radio" name="cuantos" value="${i + 1}" ${n === i + 1 ? "checked" : ""}><span>${["Uno", "Dos", "Tres"][i]}<small>Cuenta${i ? "n" : ""} la tropa ${detail}</small></span><b>${percent(odds(rule, i + 1, seen))}</b></label>`,
        )
        .join("")}</fieldset>
      <p class="why">${seen ? `Según lo que viste ${ago(on.now() - seen.when)}. ` : ""}La chance sube con su mangrullo y su guardia. Si los descubren, ${safe(user)} sabe que fuiste vos y no averiguás nada.</p>`;
  }

  const WHY = {
    cerrado: (r) => `${safe(r.user)} no recibe visitas.`,
    pacto: (r) =>
      `Tenés un pacto con ${safe(r.user)}: no se espían. El chasqui se volvió.`,
    descubierto: (r) =>
      `No averiguaste nada, y ${safe(r.user)} sabe que fuiste vos.`,
    nadie: (r) => `Ya no es de ${safe(r.user) || "quien vos creías"}.`,
    protegido: (r) =>
      `${safe(r.user)} recién empieza. Todavía no se lo puede espiar.`,
  };
  /** What they saw. */
  function picture(r) {
    const works = new Map();
    const add = (name, face, level) =>
      works.set(name, {
        face,
        levels: [...(works.get(name)?.levels ?? []), level],
      });
    for (const o of r.obras) {
      const [name, face] = on.works[o[0] ?? o] ?? [];
      if (name) add(name, face, o[1]);
    }
    for (const o of r.negocios ?? []) {
      const name = TRADES[o[0] ?? o];
      if (name) add(name, "casa", o[1]);
    }
    const loyal =
      r.lealtad === undefined
        ? ""
        : `<p>Lealtad: <b>${r.manner === VISIT ? fmt(Math.round(r.lealtad)) : BANDS[r.lealtad]}</b></p>`;
    return `${loyal}${r.guardia ? `<p><b>${guarded(r.guardia, r.n)}.</b></p>` : ""}<ul class="works">${[
      ...works,
    ]
      .map(
        ([name, { face, levels }]) =>
          `<li>${on.tile(face)}<span>${name}</span>${levels[0] ? `<b>${levels.sort((a, b) => b - a).join(" · ")}</b>` : ""}</li>`,
      )
      .join("")}</ul>`;
  }
  /** The last picture, for the panel of the place. */
  function memory(x, y) {
    const r = last(x, y);
    if (!r) return "";
    return `<details class="tuck" data-fold="recuerdo" ${on.draft.recuerdo ? "open" : ""}><summary>${r.manner === VISIT ? "Tu última visita" : "Lo que espiaste"}, ${ago(on.now() - r.when)}</summary>${picture(r)}</details>`;
  }

  /** The pacts that a spy heard of, which may not be all of them. */
  const friends = ({ pactos, user }) =>
    pactos?.length
      ? `<p><b>${safe(user)} tiene un pacto con ${pactos.map(safe).join(", ")}.</b> Puede tener otros.</p>`
      : "";
  const mine = (r) => `${r.n > 1 ? "tus chasquis" : "tu chasqui"}`;
  function headline(r) {
    if (r.kind === "intruso")
      return `Descubriste a un chasqui de ${safe(r.user)} en ${called(r)}`;
    if (r.kind === "visitante")
      return `Un chasqui de ${safe(r.user)} visitó ${called(r)}`;
    if (r.kind !== "mirada") return;
    if (r.why === "descubierto")
      return `Descubrieron a ${mine(r)} en ${called(r)}`;
    if (r.why) return `Tu chasqui volvió de ${called(r)} sin noticias`;
    return r.manner === VISIT
      ? `Tu chasqui visitó ${called(r)}`
      : `Lo que ${r.n > 1 ? "vieron" : "vio"} ${mine(r)} en ${called(r)}`;
  }
  function detail(r) {
    if (r.kind === "intruso")
      return "<p>Venía a mirar qué tenés y se fue sin averiguar nada. Con más mangrullo y más guardia es más fácil descubrirlos.</p>";
    if (r.kind === "visitante")
      return `<p>Vio tus edificios${on.state.revision?.desde <= r.at ? ", sus niveles y la lealtad" : " y sus niveles"}. No vio tu tropa ni tus recursos.</p><button class="quiet" data-doors="ver">Elegir quién te visita</button>`;
    if (r.kind !== "mirada") return;
    return `${r.why ? `<p>${WHY[r.why]?.(r) ?? ""}</p>` : `<p>Así estaba a las ${on.hour(r.when)}${r.user ? `, de ${safe(r.user)}` : ""}. Desde entonces puede haber cambiado.</p>${friends(r)}${picture(r)}`}<button class="quiet" data-go="${r.x},${r.y}">Ver en el mapa</button>`;
  }

  /** Who visits without being named: a faction, only until the revision opens. */
  const circle = () =>
    on.opened?.()
      ? "Con quienes tenés un pacto y la Coalición"
      : on.pacts?.()
        ? "Los de tu facción, tus pactos y la Coalición"
        : "Los de tu facción y la Coalición";
  /** Who may come to visit, in the page of the posta. */
  function guests() {
    const { aliados, salvo } = doors();
    if (!salvo) return "";
    return `<details class="tuck" data-fold="puerta" ${on.draft.puerta ? "open" : ""}><summary>Quién puede visitarte</summary>
      <p>Una visita ve tus edificios y sus niveles, nunca tu tropa ni tus recursos. Te enterás de cada una.</p>
      <label class="check"><input type="checkbox" data-doors="aliados" ${aliados ? "checked" : ""}><span>${circle()}</span></label>
      ${salvo.map((user, n) => `<div class="named"><span>${safe(user)}</span><button type="button" class="quiet" data-doors="${n}">Quitar</button></div>`).join("")}
      <div class="named"><input name="visita" type="text" maxlength="24" placeholder="También puede…" value="${safe(on.draft.visita ?? "")}" aria-label="Nombre de otra persona"><button type="button" class="quiet" data-doors="add">Agregar</button></div></details>`;
  }
  /** The order that one of those buttons gives, or nothing. */
  function admit(what, checked) {
    const { aliados, salvo } = doors(),
      name = (on.draft.visita ?? "").trim();
    const say = (order, said) => [
      { op: "visitas", aliados, salvo, ...order },
      said,
    ];
    if (what === "aliados")
      return say(
        { aliados: checked },
        checked ? "Los tuyos pueden visitarte." : "Ya no te visitan.",
      );
    if (what === "add")
      return name
        ? say({ salvo: [...salvo, name] }, `${name} puede visitarte.`)
        : null;
    return say(
      { salvo: salvo.filter((_, n) => n !== Number(what)) },
      "Ya no te visita.",
    );
  }
  /** What a line of the road says of them. */
  const errand = (m) => ({
    what:
      m.mira === VISIT
        ? "Visita"
        : m.jinetes > 1
          ? `${fmt(m.jinetes)} chasquis`
          : "Chasqui",
    how:
      m.mira === VISIT
        ? "Va de visita"
        : m.jinetes > 1
          ? "Van a mirar con disimulo"
          : "Va a mirar con disimulo",
  });
  /** What stops so many of them, or nothing. */
  const objection = (way, user, free) => {
    const until = way !== LOOK && wait(user);
    if (until)
      return `Hace poco mandaste a alguien con ${safe(user)}. Podés volver a mandar en ${clockTag(until)}`;
    return free < count(way)
      ? `Solo ${plural(free, "chasqui libre", "chasquis libres")} en este pueblo.`
      : "";
  };
  /** What is added to the order, once they are sent. */
  const order = (way) =>
    way === LOOK
      ? {}
      : { modo: way, ...(way === SPY && { cuantos: count(way) }) };
  return {
    admit,
    choice,
    chosen,
    count,
    detail,
    errand,
    guests,
    headline,
    memory,
    objection,
    order,
    plan,
    ways,
  };
}
