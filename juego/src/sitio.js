// Sieges: what an army may be told to do about a town, the panel for those who
// are inside and for those who camp outside, what the map and the cards say,
// where the capital is and the reports. The numbers are in reglas/sitio.blood
// and the reasons in docs/sitio.md.
import { ask, bookLink, points } from "./ayuda.js";
import { safe as plain } from "./game.js";
import { isMetropolis } from "../../reglas/metropolis.js";
import { herdOf } from "./establo.js";
import { FIRST_WARE } from "./generos.js";
import { DRIED, FILLING, appetite, outfit, salted } from "./provisiones.js";
import { JERKY } from "../../reglas/generos.js";

const FOOD = 0,
  CANNONS = 4;
const HOURS = [0, 3, 6, 12, 24, 48, 72, 120];
const GOODS = ["alimento", "madera", "oro", "piedra", "cueros"];
const sum = (list) => list.reduce((a, b) => a + b, 0);
const percent = (share) => `${Math.round(share * 100)} %`;
/** "Ana", "Ana y Beto", "Ana, Beto y Ciro". */
export const listed = (names) =>
  names.join(", ").replace(/, ([^,]*)$/, " y $1");

/** What a siege is left without when they do not let somebody through. */
export const unmet = ({ sitio }) =>
  sitio
    ? `<p>${sitio.food ? "Llevaban la comida para el campamento" : "Iban al sitio"} en ${plain(sitio.place)}, y no llegaron.</p>`
    : "";

/** What an army can be told to do at a town. `mark` is what the map knows of a
 * siege there, `mine` whether I camp there, `lent` whether those of mine who are
 * there are in the camp of somebody else, `friends` whether I have a pact with
 * some of those who camp, and `side` whether the town is mine or of somebody I
 * do not fight. */
export function errands({ city, friends, lent, mark, mine, open, rule, side }) {
  if (!open) return ["atacar"];
  if (isMetropolis(rule, city)) return [];
  if (mark?.etapa === "libre") return ["atacar", "tomar"];
  const others = mark && (!mine || mark.quienes.length > 1);
  if (side) return others ? ["romper"] : [];
  // Whoever camps there fights from the camp, and sends it more people.
  return [
    ...(mine || lent ? [] : ["atacar"]),
    "sitiar",
    ...(friends && !mine ? ["reforzar"] : []),
    ...(others && !lent ? ["romper"] : []),
  ];
}

/** Food and mules for an army that stays so many real hours besides the trip.
 * With dried meat for the trip, all the food of the store is to stay. */
export function larder(
  rule,
  { allied, hours, jerky, mounts, pace, rush, trip, troops },
) {
  const fresh = outfit(rule, troops, trip, false, mounts, allied),
    dried = !!jerky && fresh.food > 0,
    load = dried ? salted(rule, fresh, troops) : fresh,
    each = (appetite(rule, troops, mounts, allied) * pace) / rush,
    extra = Math.ceil(each * hours),
    weight = extra + fresh.food / (dried ? rule(639, DRIED) : 1);
  return {
    dried,
    extra,
    food: extra + (dried ? 0 : load.food),
    mules: hours
      ? Math.max(load.mules, rule(291, weight, each, hours))
      : load.mules,
  };
}

/** The panels. `on` gives what the board already knows. */
export function sieges(on) {
  const { clockTag, fmt, plural, safe, span } = on;
  const open = () => !!on.state.revision && on.state.revision.abre <= on.now();
  const all = () => on.state.cercos ?? [];
  const of = (town) => all().find((s) => s.town === town);
  const mark = (town) => on.marks().find((m) => m.town === town);
  const camping = (s) => s.camps.find((c) => c.mio && !c.afuera && !c.con);
  /** Soldiers of mine in the camp of a friend. */
  const lending = (s) => s.camps.find((c) => c.mio && c.con);
  const waiting = (s) => s.camps.filter((c) => c.espera);
  const around = (s) => s.camps.filter((c) => !c.afuera && !c.espera && !c.con);
  const n = (k) => on.rule(550, k);
  const told = (k) => on.rule(565, k);
  /** Those lent to a camp, which are seen with it. */
  const band = (camp, s) => s.camps.filter((c) => c.con && c.con === camp.user);
  const people = (k) => plural(k, "soldado", "soldados");
  const times = (k) => `${fmt(k)} veces`;
  /** How much less a camp with vices wears out. */
  const eased = () => percent(1 - on.rule(556, 1e6, 1) / on.rule(556, 1e6, 0));
  const button = (what, label, { kind = "quiet", stop, ...data } = {}) =>
    `<button type="button" class="${kind}" data-cerco="${what}"${Object.entries(
      data,
    )
      .map(([key, value]) => ` data-${key}="${value}"`)
      .join("")}${stop ? " disabled" : ""}>${label}</button>`;

  // Setting out ---------------------------------------------------------------
  const WORDS = {
    atacar: ["Atacar", "Pelean al llegar y vuelven con lo que saqueen"],
    reforzar: [
      "Reforzar el campamento de un pactado",
      "Comen de ahí y pelean con ellos. Siguen siendo tuyos",
    ],
    romper: ["Atacar el cerco", "Pelean contra los que acampan afuera"],
    sitiar: ["Sitiar", "Acampan alrededor hasta que el pueblo se rinda"],
    tomar: ["Quedarse con el pueblo", "Pagás el obsequio y dejás guarnición"],
  };
  /** Which one is chosen among those that there are. */
  const chosen = (list) =>
    list.includes(on.draft.sitio) ? on.draft.sitio : list[0];
  const radio = (name, value, now, label, what = "") =>
    `<label><input type="radio" name="${name}" value="${value}" ${String(value) === String(now) ? "checked" : ""}><span>${label}${what ? `<small>${what}</small>` : ""}</span></label>`;
  /** For how many hours the army on screen takes food. */
  let lasts = 0;
  /** And to whose camp it goes. */
  let friend = "";

  /** `mine` is my camp there, and `lent` the soldiers that I have in that of a
   * friend: they come with those who get there. */
  function stay(t, { allied, mounts, troops }, seconds, mine, lent) {
    const men = sum(troops),
      there = sum((lent?.troops ?? []).slice(0, 3)),
      fighters = sum(troops.slice(0, 3)) + there;
    const few =
      fighters > there && !mine && fighters < n(0)
        ? `<p class="why">Para acampar hacen falta al menos ${n(0)} soldados. ${there ? `Con los ${fmt(there)} que tenés ahí serían` : "Elegiste"} ${fmt(fighters)}.</p>`
        : "";
    const has = Math.floor(on.has(t, FOOD)),
      mules = herdOf(t).mules;
    const pack = (hours) => {
      const load = larder(on.rule, {
        allied,
        hours,
        jerky: on.dries(t),
        mounts,
        pace: on.pace(),
        rush: on.rush(),
        trip: ((seconds + seconds / on.slow()) * on.pace()) / 3600,
        troops,
      });
      return { ...load, lacks: load.food > has || load.mules > mules };
    };
    // Unless somebody chooses, as much as there are mules for, up to two days.
    const hours = Number(
      on.draft.dura ??
        HOURS.findLast((h) => h <= n(19) && (!h || !pack(h).lacks)),
    );
    lasts = hours;
    const load = pack(hours),
      lacks = !!men && load.lacks;
    const html = `<label>${on.tile("alimento")}<span>Comida</span><select name="dura" class="wide">${HOURS.map(
      (h) =>
        `<option value="${h}" ${h === hours ? "selected" : ""}>${h ? (h < 72 ? `${h} horas` : `${h / 24} días`) : "Solo la del viaje"}</option>`,
    ).join("")}</select></label>
      ${men && (hours || lacks) ? `<p${lacks ? ' class="why"' : ""}>${load.dried ? "Además del tasajo son" : "Con el viaje son"} ${fmt(load.food)} de alimento${load.mules ? ` en ${plural(load.mules, "mula", "mulas")}` : ""}. Tenés ${fmt(has)}${load.mules ? ` y ${plural(mules, "mula", "mulas")}` : ""}.</p>` : ""}<p>Con carretas les podés mandar más cuando ya estén acampados. Sin comida se va el ${percent(on.rule(559))} por hora.</p>
      <fieldset class="stance"><legend>Si ya hay otro acampado</legend>
        ${radio("vecino", "pacto", on.draft.vecino ?? "pacto", "Proponerle un pacto y sitiar juntos", `Esperan hasta ${plural(n(6), "hora", "horas")} y si no quiere se vuelven`)}
        ${radio("vecino", "insiste", on.draft.vecino ?? "pacto", "Proponerle un pacto, y pelear si no quiere")}
        ${radio("vecino", "pelea", on.draft.vecino ?? "pacto", "Pelearle el lugar")}</fieldset>${few}`;
    return { html, stop: !!few || lacks };
  }
  /** Cavalry does not hold the streets of an old city. The infantry that goes on
   * horseback gets off for it, and lancers do not. */
  const onlyRiders = (city, ...armies) =>
    !!city &&
    sum(armies.map((a) => sum(a.slice(0, 3)))) > 0 &&
    !armies.some((a) => a[1] || a[CANNONS]);
  const PLAIN = {
    /** Whether they may have to fight on getting there. */
    fights: true,
    hace: "atacar",
    html: "",
    label: "Marchar",
    stop: false,
    supplies: "",
  };
  /** The part of an attack about all this. `side` is whether the town is mine or
   * of a friend, and `own` only if it is mine. */
  function errand({ city, helps, id, own, party, seconds, side, t }) {
    const siege = of(id),
      here = siege && camping(siege),
      seen =
        mark(id) ?? (siege && { quienes: around(siege).map((c) => c.user) }),
      friends = (seen?.quienes ?? []).filter(on.pact),
      list = errands({
        city,
        friends: friends.length > 0,
        lent: !!(siege && lending(siege)),
        mark: seen,
        mine: !!here,
        open: open(),
        rule: on.rule,
        side,
      }),
      what = chosen(list);
    if (list.length < 2 && !["romper", "sitiar"].includes(what))
      return { ...PLAIN };
    const pick =
      list.length > 1
        ? `<fieldset class="stance"><legend>A qué van</legend>${list
            .map((k) =>
              radio(
                "sitio",
                k,
                what,
                k === "sitiar" && here ? "Reforzar tu campamento" : WORDS[k][0],
                k === "sitiar" && here
                  ? "Se suman a los que ya están"
                  : WORDS[k][1],
              ),
            )
            .join("")}</fieldset>`
        : "";
    const out = { ...PLAIN, hace: what, html: pick };
    if (what === "sitiar") {
      const lent = siege && lending(siege),
        more = stay(t, party, seconds, here, lent),
        there = [here, lent].flatMap((c) => (c?.troops ? [c.troops] : []));
      out.supplies = `${
        onlyRiders(city, party.troops, ...there)
          ? '<p class="why">La caballería sola no cierra el cerco de una ciudad ni la asalta, y los lanceros van a caballo. Sumá fusileros, infantes montados o cañones.</p>'
          : ""
      }${more.html}`;
      out.fights = (on.draft.vecino ?? "pacto") !== "pacto";
      out.stop = more.stop;
      out.label = here ? "Mandar refuerzos" : "Salir a sitiar";
    }
    if (what === "romper") {
      // Only those who may defend it can stay inside.
      const may = own || helps || !!siege?.llamado,
        enters = may && !!on.draft.entra,
        heavy =
          enters &&
          !own &&
          (party.hero || party.troops[CANNONS] || party.mounts || party.allied);
      out.supplies = `${may ? `<label class="check"><input type="checkbox" name="entra" ${enters ? "checked" : ""}><span>Si ganan, entran al pueblo<small>${own ? "Si no, vuelven a donde salieron" : "Se quedan a defenderlo. Comen lo que llevan"}</small></span></label>` : ""}${
        heavy
          ? '<p class="why">Para quedarse a defender a otro no van el caudillo, los cañones, los caballos ni los auxiliares.</p>'
          : ""
      }`;
      // Whoever camps there may be somebody they have promised not to fight.
      const kept = (seen?.quienes ?? []).map(on.peace).filter(Boolean);
      out.supplies += kept.map(({ html }) => html).join("");
      out.stop = !!heavy || kept.some(({ stop }) => stop);
      out.label = "Atacar el cerco";
    }
    if (what === "reforzar") {
      friend = friends.includes(on.draft.aliado) ? on.draft.aliado : friends[0];
      const heavy =
        party.hero || party.troops[CANNONS] || party.mounts || party.allied;
      out.supplies = `${
        friends.length > 1
          ? `<label>A quién<select name="aliado">${friends.map((user) => `<option value="${safe(user)}" ${user === friend ? "selected" : ""}>${safe(user)}</option>`).join("")}</select></label>`
          : ""
      }<p>Van al campamento de ${safe(friend)}, que decide qué hacer. Los hacés volver cuando quieras, y vuelven solos si el pacto termina.</p>${
        heavy
          ? '<p class="why">A reforzar a otro no van el caudillo, los cañones, los caballos ni los auxiliares.</p>'
          : ""
      }`;
      out.fights = false;
      out.stop = !!heavy;
      out.label = "Mandar refuerzos";
    }
    if (what === "tomar") {
      const needs = seen.guarnicion ?? 0,
        few = sum(party.troops) && sum(party.troops) < needs;
      if (few)
        out.supplies = `<p class="why">Tienen que quedarse ${people(needs)}.</p>`;
      out.stop = !!few;
      out.label = "Ir a tomarlo";
    }
    return out;
  }
  /** What the order says of it. */
  function order(what) {
    if (!what || what === "atacar") return {};
    if (what === "reforzar") return { sitio: { a: friend, hace: what } };
    const how = on.draft.vecino ?? "pacto";
    return {
      sitio: {
        attacks: how === "pelea",
        enters: !!on.draft.entra,
        fights: how !== "pacto",
        hace: what,
      },
      ...(what === "sitiar" && { viveres: lasts }),
    };
  }
  const SENT = {
    reforzar: "La tropa salió a reforzar el campamento.",
    romper: "La tropa salió a atacar el cerco.",
    sitiar: "La tropa salió a sitiarlo.",
    tomar: "La tropa salió a tomarlo.",
  };

  // The circle ------------------------------------------------------------------
  /** How much of it is closed, with a bar. */
  function circle(s) {
    const lacks = Math.max(0, Math.ceil(s.hace - s.fuerza));
    return `<div class="step"><span>${s.cerrado ? "Cerco cerrado" : "Cerco abierto"}<small>${
      s.cerrado
        ? "No entra ni sale nada"
        : lacks
          ? `Faltan ${people(lacks)} para cerrarlo`
          : "Se abrió por la pelea"
    }</small></span><b>${fmt(s.fuerza)} de ${fmt(s.hace)}</b></div><progress class="yield" max="1" value="${s.cubierto}" aria-label="Cuánto del pueblo está rodeado"></progress>`;
  }
  const MOODS = ["baja", "media", "alta"];
  /** What those who are not its caudillo know of how long it takes at least. */
  const LASTS = [
    "Puede aguantar menos de un día",
    "Aguanta por lo menos un día",
    "Aguanta por lo menos dos días",
  ];
  function spirits(s) {
    if (s.etapa !== "cerco") return "";
    return `<div class="step"><span>Lealtad${s.propio ? "" : " del pueblo"}<small>${
      s.cae > on.now()
        ? `Aguanta por lo menos hasta ${on.when(s.cae)}`
        : s.cerrado
          ? (LASTS[s.aguanta] ?? "Se puede sublevar en cualquier momento")
          : `Con el cerco abierto no baja de ${told(5)}`
    }</small></span><b>${s.lealtad === undefined ? MOODS[s.tono] : fmt(Math.round(s.lealtad))}</b></div>`;
  }
  /** A camp, as anybody may see it. */
  const tent = (c, s) =>
    `<div class="camp"><div class="line">${on.tile("lancero", c.faction)}<span>${c.con ? (c.mio ? "Tu tropa" : `Tropa de ${safe(c.user)}`) : c.mio ? "Tu campamento" : safe(c.user)}<small>${
      c.con
        ? `Refuerza el campamento de ${safe(c.con)}`
        : c.espera
          ? `Quiere sumarse. Espera ${clockTag(c.espera)}`
          : c.afuera
            ? "Los que salieron del pueblo"
            : `${on.side(c.faction)}${c.hero ? ". Está su caudillo" : ""}`
    }</small></span></div>${c.troops ? on.party(c.troops) : `<p>Son ${people(c.tropa)}. Un mangrullo cerca cuenta de qué son.</p>`}${s.propio && !c.afuera && !c.espera && !c.con && s.etapa === "cerco" ? talks(c, s) : ""}</div>`;

  // A deal ------------------------------------------------------------------------
  /** What one of the two gives, in words. */
  function terms({ dias, pago, parte }) {
    const paid = sum(pago);
    return [
      parte &&
        `el ${percent(parte)} de su producción por ${plural(dias, "día", "días")}`,
      paid && "un pago de una vez",
    ]
      .filter(Boolean)
      .join(", más ");
  }
  /** Those who go on with the siege if one of the camps comes to terms. */
  const staying = (c, s) =>
    around(s)
      .filter(({ id }) => id !== c.id)
      .map(({ mio, user }) => (mio ? "Tu campamento" : user));
  /** How much can be paid at once, or why not. */
  function payment({ pago, user }, s) {
    if (pago?.nuevo)
      return `<p>${s.propio ? "Tenés" : `${safe(s.dueno)} tiene`} la protección de bienvenida: no hay pago de una vez.</p>`;
    if (pago?.desde > on.now())
      return `<p>Ya hubo un pago entre ustedes. Puede haber otro en ${clockTag(pago.desde)}</p>`;
    const most = pago?.hasta ?? 0;
    return `<p>Y de una vez, hasta ${fmt(most)} en total. Es lo que puede cargar esa tropa, y no más que lo que ${s.propio ? safe(user) : "tus pueblos"} produce${s.propio ? "" : "n"} en un día.</p><div class="pay">${GOODS.map((face, k) => `<label>${on.tile(face)}<input type="number" name="cpago${k}" min="0" max="${most}" value="${safe(on.draft[`cpago${k}`] ?? 0)}" aria-label="${face}"></label>`).join("")}</div>`;
  }
  function pending(c, s) {
    const { oferta } = c;
    if (!oferta) return "";
    const stay = staying(c, s);
    const peace = `${
      stay.length
        ? `${c.mio ? "Tu tropa" : `La tropa de ${safe(c.user)}`} se vuelve y`
        : "Se levanta el sitio y"
    } no se pueden atacar por ${plural(oferta.dias, "día", "días")}.${
      stay.length
        ? ` <b>${listed(stay.map(safe))} ${stay.length > 1 ? "se quedan" : "se queda"}: el sitio sigue.</b>`
        : ""
    }`;
    const body = `<p>${
      oferta.mia
        ? s.propio
          ? "Ofreciste "
          : "Pediste "
        : s.propio
          ? `${safe(c.user)} te pide `
          : `${safe(s.dueno)} te ofrece `
    }${terms(oferta).replace("su producción", s.propio ? "tu producción" : "su producción")}. ${peace}</p>${on.loot(oferta.pago)}`;
    return `<div class="recall">${body}<p class="why">${oferta.mia ? "Falta que conteste. " : ""}Vence en ${clockTag(oferta.hasta)}</p>${
      oferta.mia
        ? button("retirar", "Retirar la oferta", { camp: c.id })
        : button("aceptar", "Aceptar", {
            kind: "go",
            camp: c.id,
            oferta: oferta.id,
          }) + button("rechazar", "Rechazar", { camp: c.id, oferta: oferta.id })
    }</div>`;
  }
  /** From nothing to the most that a tribute may be, by tenths. */
  const shares = () =>
    Array.from({ length: Math.round(on.rule(534) * 10) + 1 }, (_, k) => k / 10);
  function bargain(c, s) {
    if (c.puede > on.now())
      return `<p class="why">Podés hacer otra oferta en ${clockTag(c.puede)}</p>`;
    const { draft } = on;
    if (draft.tienda !== `trato${c.id}`)
      return button(
        "ver",
        c.oferta && !c.oferta.mia
          ? "Contestar con otra oferta"
          : s.propio
            ? "Ofrecer un trato"
            : "Pedir la rendición",
        { kind: "write", tienda: `trato${c.id}` },
      );
    return `<form data-form="cerco" data-que="ofrecer" data-camp="${c.id}" class="deal-form"><h3>${s.propio ? `Qué le ofrecés a ${safe(c.user)}` : `Qué le pedís a ${safe(s.dueno)}`}</h3>
      <label>Parte de ${s.propio ? "tu" : "su"} producción<select name="cparte">${shares()
        .map(
          (v) =>
            `<option value="${v}" ${v === Number(draft.cparte ?? 0.2) ? "selected" : ""}>${v ? percent(v) : "Nada"}</option>`,
        )
        .join("")}</select></label>
      <label>Cuántos días dura la paz<input type="number" name="cdias" min="1" max="${n(5)}" value="${safe(draft.cdias ?? 7)}" required></label>
      ${payment(c, s)}
      <p class="why">${staying(c, s).length ? `Si aceptan, ${listed(staying(c, s).map(safe))} ${staying(c, s).length > 1 ? "se quedan" : "se queda"} y el sitio sigue.` : "Si aceptan, se levanta el sitio."} La parte se descuenta sola cada hora. Una oferta cada ${plural(n(4), "hora", "horas")}, y vence a las ${n(25)}.</p>
      <button class="go">${s.propio ? "Ofrecer" : "Intimar la rendición"}</button>${button("ver", "Ahora no")}</form>`;
  }
  const talks = (c, s) => `${pending(c, s)}${bargain(c, s)}`;

  // Inside ----------------------------------------------------------------------
  /** A form that is opened with its button, one at a time. */
  const tuck = (id, label, body) =>
    on.draft.tienda === id
      ? `<div class="counter">${body()}</div>`
      : button("ver", label, { kind: "write", tienda: id });
  function goOut(s, t) {
    if (s.etapa === "alzado") {
      const left = s.camps.find((c) => c.mio && c.afuera);
      return left
        ? `<form data-form="cerco" data-que="salir" data-town="${s.town}" class="army"><p>Tu gente espera afuera: es la última oportunidad de recuperar el pueblo.</p>${on.stance()}<button class="go">Atacar el campamento</button></form>`
        : '<p class="why">No te queda tropa afuera. Mandá un ejército desde otro pueblo a atacar el cerco.</p>';
    }
    if (s.salen)
      return '<p class="why">Ya hay una salida en marcha: esperá a que se decida.</p>';
    if (!t) return "";
    const { all: men, hero } = on.going(t);
    return tuck(
      "salir",
      "Salir a pelear",
      () =>
        `<form data-form="cerco" data-que="salir" data-town="${s.town}" class="army"><h3>Salir a pelear</h3><p>Pelean a campo abierto, sin zanja ni vecinos. Si ganan, se levanta el sitio.</p>${on.muster(t)}${on.horses(t)}${on.guns(t)}${on.commander(t)}${on.stance()}
        <button class="go" ${sum(men) + hero ? "" : "disabled"}>Salir a pelear</button>${button("ver", "Ahora no")}</form>`,
    );
  }
  function plea(s) {
    if (s.pide > on.now())
      return `<p class="why">Atraparon a tu chasqui y están atentos. Podés mandar otro en ${clockTag(s.pide)}</p>`;
    return tuck("pedir", "Pedir ayuda", () => {
      const who = on
        .people(s)
        .filter(({ user }) => !s.camps.some((c) => c.user === user));
      return who.length
        ? `<form data-form="cerco" data-que="pedir" data-town="${s.town}"><h3>Pedir ayuda</h3><label>A quién<select name="cquien">${who
            .map(
              ({ note, user }) =>
                `<option value="${safe(user)}" ${user === on.draft.cquien ? "selected" : ""}>${safe(user)} (${note})</option>`,
            )
            .join(
              "",
            )}</select></label><p>Un chasqui le lleva cuántos hay afuera, tu lealtad y tu comida. Cuando llega, puede mandarte tropa aunque no tengan un pacto. A cada uno le podés pedir cada ${plural(n(4), "hora", "horas")}.${s.cerrado ? ` Con el cerco cerrado, ${percent(1 - n(12))} de las veces lo atrapan, leen lo que lleva y hay que esperar ${plural(n(22), "hora", "horas")} para mandar otro.` : ""}</p><button class="go">Mandar el chasqui</button>${button("ver", "Ahora no")}</form>`
        : `<p>Todavía no conocés a nadie a quien pedirle ayuda.</p>${button("ver", "Cerrar")}`;
    });
  }
  const either = (key, now, no, yes, town) =>
    `<div class="counter"><div role="group">${[
      [0, no],
      [1, yes],
    ]
      .map(
        ([v, label]) =>
          `<button type="button" data-cerco="consigna" data-town="${town}" data-${key}="${v}" aria-pressed="${!!now === !!v}">${label}</button>`,
      )
      .join("")}</div></div>`;
  const absence = (s) =>
    s.consigna
      ? `<section><h3>Cuando no estás</h3><p>Tu guarnición:</p>${either("sally", s.consigna.sally, "Aguanta adentro", "Sale si son menos", s.town)}<p>La tropa tuya que vuelve y encuentra el cerco:</p>${either("aside", s.consigna.aside, "Pelea para entrar", "Va a otro pueblo", s.town)}</section>`
      : "";
  /** Once a battle has begun nobody else gets into it. */
  const busy = (s) =>
    s.peleando
      ? '<p class="why">Están peleando.</p>'
      : s.rencilla
        ? `<p class="why">${s.propio ? "Los de afuera están por pelear entre ellos. Todavía podés salir." : "Están por pelear entre los que sitian."}</p>`
        : "";
  /** What there is to eat in a town, the dried meat too. */
  function pantry(t) {
    const food = Math.floor(on.has(t, FOOD)),
      dried = Math.floor(on.has(t, FIRST_WARE + JERKY) || 0),
      fills = on.rule(639, FILLING);
    return `<div class="step"><span>Comida adentro<small>${dried ? `${fmt(food)} de alimento y ${fmt(dried)} de tasajo, que alimenta como ${fmt(dried * fills)}` : "Alimento. El tasajo también cuenta"}</small></span><b>${fmt(food + dried * fills)}</b></div>`;
  }
  function inside(s) {
    const t = on.state.towns.find((o) => o.id === s.town);
    return `${t && s.etapa === "cerco" ? pantry(t) : ""}${busy(s)}<section><h3>Afuera</h3>${s.camps.map((c) => tent(c, s)).join("")}</section>
      <section><h3>Qué podés hacer</h3><div class="doings">${s.peleando ? "" : goOut(s, t)}${s.etapa === "cerco" ? plea(s) : ""}</div></section>${absence(s)}`;
  }

  // Outside -----------------------------------------------------------------------
  function provisions({ viveres }) {
    const { campo, come, food } = viveres,
      net = come - campo;
    return `<div class="step"><span>Comida<small>${
      net <= 0
        ? "Con lo que juntan del campo les alcanza"
        : food > 0
          ? `Les alcanza para ${span((food / net / on.pace()) * 3600)}`
          : `No tienen: se va el ${percent(on.rule(559))} por hora`
    }</small></span><b>${fmt(food)}</b></div>`;
  }
  const weary = ({ cansancio, vicios }) =>
    `<div class="step"><span>Cansancio<small>${vicios ? `Con vicios se cansan un ${eased()} menos` : `Con vicios guardados en tu pueblo se cansarían un ${eased()} menos`}</small></span><b>${cansancio ? `−${percent(cansancio)} de fuerza` : "Ninguno"}</b></div>`;
  /** What going in asks for, and whether there is enough. */
  function price(s, mine) {
    const have = on.state.towns.find(
        (t) => !of(t.id) && s.obsequio.every((v, r) => on.has(t, r) >= v),
      ),
      men = sum(mine.troops.slice(0, 3));
    return `<section><h3>Para quedártelo${bookLink("conquista")}</h3><p>Cuando se subleve, tus soldados entran solos si tenés las dos cosas. Si no, el pueblo queda libre.</p>
      <div class="needs"><div class="need${men < s.guarnicion ? " lack" : ""}">${on.tile("lancero")}<span><b>${people(s.guarnicion)} de guarnición</b><small>Tenés ${fmt(men)} acampados</small></span></div></div>
      <p>${have ? `El obsequio sale de ${safe(have.name)}:` : "Juntá todo esto en uno de tus pueblos que no esté sitiado:"}</p>${on.loot(s.obsequio)}</section>`;
  }
  function feed(mine, s) {
    return tuck("vianda", "Mandarles comida", () => {
      const from = on.town();
      return `<form data-form="cerco" data-que="vianda" data-camp="${mine.id}"><h3>Mandarles comida</h3><label>Desde ${safe(from.name)}, que tiene ${fmt(on.has(from, FOOD))}<input type="number" name="cfood" min="1" max="${Math.floor(on.has(from, FOOD))}" value="${safe(on.draft.cfood ?? "")}" placeholder="Alimento" required></label><p>Van en carretas: pagan peaje y se las puede frenar en el camino. Para mandar más soldados, tocá ${safe(s.place)} en el mapa.</p><button class="go">Mandar las carretas</button>${button("ver", "Ahora no")}</form>`;
    });
  }
  function storm(mine, s) {
    if (s.etapa !== "cerco" || busy(s)) return "";
    if (s.asalto)
      return '<p class="why">Ya hay un asalto en marcha: esperá a que se decida.</p>';
    // Those that friends lent go too.
    const riders = onlyRiders(
      s.city,
      mine.troops,
      ...band(mine, s).map((c) => c.troops),
    );
    return tuck("asaltar", "Asaltar el pueblo", () =>
      riders
        ? `<p>La caballería sola no asalta una ciudad, y los lanceros van a caballo. Mandales fusileros, infantes montados o cañones.</p>${button("ver", "Cerrar")}`
        : `<form data-form="cerco" data-que="asaltar" data-camp="${mine.id}" class="army"><h3>Asaltar el pueblo</h3><p>Pelean contra todos los que están adentro y sus defensas. Si los vencen, la lealtad baja ${n(14)}. Si pierden, los que queden vuelven al campamento.</p>${mine.hero ? `<label class="check"><input type="checkbox" name="hero" ${on.draft.hero ? "checked" : ""}><span>Va tu caudillo</span></label>` : ""}${on.stance()}<button class="go">Asaltar</button>${button("ver", "Ahora no")}</form>`,
    );
  }
  const quit = (mine, s) => {
    const yields = s.reparto;
    return on.draft.tienda === "levantar"
      ? `<div class="recall"><p>${yields ? "Tu tropa se vuelve y el pueblo queda para el otro." : "Tu tropa se vuelve con lo que le quede. Si volvés a sitiarlo, empieza todo de nuevo."}</p>${button("levantar", yields ? "Sí, cederlo" : "Sí, levantar el sitio", { camp: mine.id, kind: "go" })}${button("ver", "Mejor no")}</div>`
      : button("ver", yields ? "Ceder el pueblo" : "Levantar el sitio", {
          tienda: "levantar",
        });
  };
  /** Somebody else who is out there with me. */
  function fellow(c, s) {
    if (c.mio || c.afuera || c.con || busy(s)) return "";
    const fight =
      on.draft.tienda === `pelear${c.id}`
        ? `<div class="recall"><p>${c.espera ? "" : "Si tenían un pacto, se rompe. "}Mientras pelean, el cerco queda abierto.</p>${button("pelear", "Sí, pelear", { contra: c.id, kind: "go" })}${button("ver", "Mejor no")}</div>`
        : button("ver", `Pelear contra ${safe(c.user)}`, {
            tienda: `pelear${c.id}`,
          });
    return `${c.espera ? button("aliar", "Hacer un pacto y sitiar juntos", { camp: c.id, kind: "go" }) : ""}${fight}`;
  }
  function outside(s, mine) {
    const others = s.camps.filter((c) => c !== mine);
    return `<section><h3>Tu campamento</h3>${on.party(mine.troops)}${mine.espera ? `<p class="why">Esperan a que los que llegaron antes acepten un pacto. Quedan ${clockTag(mine.espera)}</p>` : ""}${provisions(mine)}${weary(mine)}${mine.loot && sum(mine.loot) ? `<p>Capturaron:</p>${on.loot(mine.loot)}` : ""}</section>
      ${s.etapa === "cerco" && s.dueno && !mine.espera ? `<section><h3>Negociar</h3>${talks(mine, s)}</section>` : ""}
      <section><h3>Qué podés hacer</h3><div class="doings">${mine.espera ? "" : storm(mine, s)}${feed(mine, s)}${busy(s) || quit(mine, s)}</div></section>
      ${others.length ? `<section><h3>También están</h3>${others.map((c) => tent(c, s) + fellow(c, s)).join("")}</section>` : ""}
      ${mine.espera ? "" : price(s, mine)}`;
  }

  /** For whoever lent some soldiers to one of the camps. */
  function helping(s, mine) {
    const host = safe(mine.con);
    return `<section><h3>Tu tropa con ${host}</h3>${on.party(mine.troops)}<p>Come de ese campamento y va a las peleas con ${host}, que decide qué hacer. Si entra al pueblo, es para ${host}.</p>${weary(mine)}</section>
      <section><h3>Qué podés hacer</h3><div class="doings">${feed(mine, s)}${
        busy(s) ||
        (on.draft.tienda === "levantar"
          ? `<div class="recall"><p>Tu tropa deja el campamento de ${host} y vuelve a tu pueblo.</p>${button("levantar", "Sí, que vuelva", { camp: mine.id, kind: "go" })}${button("ver", "Mejor no")}</div>`
          : button("ver", "Hacer volver a tu tropa", { tienda: "levantar" }))
      }</div></section>
      <section><h3>También están</h3>${s.camps
        .filter((c) => c !== mine)
        .map((c) => tent(c, s))
        .join("")}</section>`;
  }

  // The panel -----------------------------------------------------------------------
  const lessons = () =>
    ask(
      "¿Cómo funciona un sitio?",
      points([
        [
          "El cerco",
          `Se cierra con un soldado cada ${told(0)} vecinos, o ${told(2).toLocaleString("es-AR")} por cada uno de adentro si son más. Un cañón cuenta por ${n(1)}. En las ciudades es uno cada ${told(1)} vecinos.`,
        ],
        [
          "Cerrado",
          `No entra ni sale nada y la lealtad baja ${told(3).toLocaleString("es-AR")} por hora. Sin alimento ni tasajo adentro, ${times(told(8))} más rápido.`,
        ],
        [
          "Abierto",
          `El campo rinde menos y la lealtad nunca baja de ${told(5)}. Solo un cerco cerrado o los asaltos tumban un pueblo.`,
        ],
        [
          "Con lealtad 0",
          `El pueblo se subleva, si el cerco lleva ${n(24)} horas cerrado. También si vencieron a sus defensores y el sitio empezó hace ${n(24)} horas. Su dueño tiene ${n(7)} horas para vencer a los de afuera. Si no, entra el que sitia.`,
        ],
        [
          "Un arreglo",
          "Los dos pueden ofrecer un trato. Si aceptan, el sitio se levanta y no se pueden atacar mientras dure.",
        ],
      ]),
      { draft: on.draft, key: "sitios", page: "sitio" },
    );
  function risen(s) {
    if (s.etapa !== "alzado") return "";
    const mine = camping(s);
    return `<p class="why"><b>${safe(s.place)} se sublevó.</b> ${
      s.propio
        ? `Ya no te obedece. Tenés ${clockTag(s.until)} para vencer a los que sitian.`
        : s.reparto
          ? `Son varios. Uno cede el pueblo o pelean: quedan ${clockTag(s.until)}. Sin arreglo, queda libre.`
          : mine
            ? `Tus soldados entran en ${clockTag(s.until)}`
            : `Falta ${clockTag(s.until)} para saber de quién es.`
    }</p>`;
  }
  /** What a friend of the besieged sees: that there is a siege, and no more. */
  const seenBy = (s) =>
    `Lo sitia${s.quienes.length > 1 ? "n" : ""} ${listed(s.quienes.map(safe))}${s.tropa === undefined ? "" : ` con ${people(s.tropa)}`}. ${s.cerrado ? "El cerco está cerrado." : "El cerco está abierto."}`;
  function panel(id) {
    const s = of(id);
    if (!s)
      return "<header><div><h2>El sitio terminó</h2><small>Mirá los partes para saber cómo.</small></div></header>";
    const mine = camping(s),
      lent = lending(s);
    return `<header>${on.icon}<div><h2>Sitio de ${safe(s.place)}${bookLink("sitio")}</h2><small>${s.propio ? "Es tuyo" : s.dueno ? `De ${safe(s.dueno)}` : "Sin caudillo"}. Desde ${on.when(s.desde)}</small></div></header>
      ${risen(s)}${s.amigo ? `<p>${seenBy(s)}${s.llamado ? " Te pidieron ayuda: tu tropa puede entrar a defenderlo mientras dure." : ""}</p>` : s.etapa === "cerco" ? circle(s) + spirits(s) : ""}
      ${s.propio ? inside(s) : mine ? outside(s, mine) : lent ? helping(s, lent) : ""}
      <button class="quiet" data-post="${s.x},${s.y}">${s.propio || mine || lent ? "Ver en el mapa" : "Ver cómo ayudar"}</button>${lessons()}`;
  }

  // Elsewhere ---------------------------------------------------------------------
  function alarm(s) {
    const mine = camping(s),
      offer = s.camps.find(
        (c) => c.oferta && !c.oferta.mia && (s.propio || c.mio),
      ),
      risenNow = s.etapa === "alzado";
    const title = risenNow
      ? `${safe(s.place)} se sublevó`
      : s.propio
        ? `Sitian ${safe(s.place)}`
        : mine
          ? `Tu sitio a ${safe(s.place)}`
          : lending(s)
            ? `Tu tropa sitia ${safe(s.place)} con ${safe(lending(s).con)}`
            : `Sitian ${safe(s.place)}, de ${safe(s.dueno || "nadie")}`;
    const lacks = s.amigo ? 0 : Math.max(0, Math.ceil(s.hace - s.fuerza));
    const text = risenNow
      ? s.propio
        ? `Tenés ${clockTag(s.until)} para vencer a los que sitian`
        : s.reparto
          ? `Falta decidir quién entra. Quedan ${clockTag(s.until)}`
          : `${mine ? "Entrás" : "Se decide"} en ${clockTag(s.until)}`
      : mine?.espera
        ? "Esperan a que los otros acepten un pacto"
        : s.amigo
          ? seenBy(s).replace(/\.$/, "")
          : `${s.cerrado ? "El cerco está cerrado" : `Cerco abierto: faltan ${people(lacks)}`}${s.propio ? `. Lealtad ${fmt(Math.round(s.lealtad))}` : ""}`;
    const waits = mine && !mine.espera && waiting(s).length;
    return `<section class="alarm${s.propio ? "" : " event"}">${on.icon}<div><h3>${title}</h3><small>${text}${offer ? `. ${safe(s.propio ? offer.user : s.dueno)} te ofrece un trato` : ""}${waits ? `. ${safe(waiting(s)[0].user)} quiere sumarse` : ""}</small>${button("panel", "Ver el sitio", { kind: "go", town: s.town })}</div></section>`;
  }
  /** What the card of a place says about it. */
  function card(id) {
    const s = of(id),
      seen = mark(id);
    if (s)
      return `<section class="siege">${s.etapa !== "cerco" ? risen(s) : s.amigo ? `<p class="why">${seenBy(s)}</p>` : circle(s)}${button("panel", "Ver el sitio", { kind: "go", town: id })}</section>`;
    if (!seen) return "";
    if (seen.etapa === "libre")
      return `<section class="siege"><p>Nadie lo gobierna y no produce para nadie. Lo defienden sus vecinos con lanza. Si nadie lo toma, en ${clockTag(seen.until)} queda en ruinas.</p><p>Para quedártelo mandá ${people(seen.guarnicion)} y este obsequio, que sale de uno de tus pueblos:</p>${on.loot(seen.obsequio)}</section>`;
    return `<section class="siege"><p class="why">${seen.etapa === "alzado" ? "Se sublevó. " : ""}${seenBy(seen)}</p></section>`;
  }
  /** Who rules a place that has no caudillo, and how it can be had. */
  const orphan = (id, city) => {
    if (mark(id)?.etapa === "libre") return "No tiene dueño.";
    return open() && city ? "Sin caudillo que la gobierne." : "";
  };
  /** How one of the old cities can be had. */
  const how = (city) =>
    open()
      ? `<p>Para quedártela hay que sitiarla hasta que se subleve.${on.rule(563, city) ? " Tiene puerto: aguanta más, porque le entra comida por el agua." : ""}</p>`
      : "";
  const ROADS = {
    reforzar: "A reforzar el sitio de ",
    romper: "A atacar el cerco de ",
    sitiar: "A sitiar ",
    tomar: "A tomar ",
    vianda: "Comida al campamento frente a ",
  };

  // The capital ---------------------------------------------------------------------
  function capital(t) {
    const { capital: now, hero, towns } = on.state;
    if (!now?.town || towns.filter((o) => !o.city).length < 2) return "";
    if (now.town === t.id)
      return `<section><h3>Capital${bookLink("capital")}</h3><p>${safe(t.name)} es tu capital y rinde entera. Tus otros pueblos rinden menos.</p></section>`;
    // Nobody moves it until there are sieges.
    if (t.city || !open()) return "";
    const old = towns.find((o) => o.id === now.town),
      stop =
        now.desde > on.now()
          ? `Podés volver a mudarla en ${clockTag(now.desde)}`
          : hero.home !== t.id
            ? "Para mudarla, tu caudillo tiene que estar acá."
            : of(t.id) || of(now.town)
              ? "No se muda con un sitio encima."
              : "";
    return `<section><h3>Capital${bookLink("capital")}</h3><p>Tu capital es ${safe(old?.name ?? "otro pueblo")}.</p>${
      on.draft.tienda === "capital" && !stop
        ? `<div class="recall"><p>${safe(t.name)} pasa a rendir entero y ${safe(old?.name ?? "el otro")} rinde como pueblo de más. Podés cambiarla de nuevo en ${n(10)} días.</p>${button("capital", "Sí, mudar la capital", { kind: "go", town: t.id })}${button("ver", "Mejor no")}</div>`
        : button("ver", `Mudar la capital a ${safe(t.name)}`, {
            kind: "write",
            stop: !!stop,
            tienda: "capital",
          })
    }${stop ? `<p class="why">${stop}</p>` : ""}</section>`;
  }

  /** What was agreed to end a siege, while it lasts. */
  function deals() {
    const list = on.state.acuerdos ?? [];
    if (!list.length) return "";
    return `<section><h3>Rendiciones</h3>${list
      .map(
        ({ faction, tributo, until, user }) =>
          `<div class="line">${on.tile("casa", faction)}<span>${safe(user)}<small>No se pueden atacar.${tributo ? ` ${tributo.pago ? "Le pagás" : "Te paga"} el ${percent(tributo.parte)} de ${tributo.pago ? "tu" : "su"} producción.` : ""}</small></span>${clockTag(until)}</div>${tributo && sum(tributo.dio) ? `<p>${tributo.pago ? "Ya le diste:" : "Ya te dio:"}</p>${on.loot(tributo.dio)}` : ""}`,
      )
      .join("")}</section>`;
  }
  /** For whoever lost their last town, on the page where they begin again. */
  const farewell = () => {
    const { fuera } = on.state;
    return fuera
      ? `<p class="why"><b>Perdiste tu último pueblo${fuera.user ? `: lo tomó ${safe(fuera.user)}` : ""}.</b> Podés empezar de nuevo con esta misma cuenta. Arrancás de cero, lejos de ahí, y elegís tu facción.</p>`
      : "";
  };

  // What is pressed -------------------------------------------------------------------
  const send = (que, more, said) => [{ op: "cerco", que, ...more }, said];
  const accepted = (camp) => {
    const s = all().find(({ camps }) => camps.some((c) => c.id === camp));
    const stay = s ? staying({ id: camp }, s) : [];
    return stay.length
      ? `Hay acuerdo, pero el sitio sigue: ${listed(stay)}.`
      : "Hay acuerdo. El sitio se levanta.";
  };
  /** What a button asks for: an order and what to say then, or nothing if it was
   * only about the panel. */
  function press(d) {
    const { draft } = on,
      id = { camp: Number(d.camp) },
      // Which offer they saw: another one may have come since then.
      seen = { ...id, oferta: Number(d.oferta) };
    switch (d.cerco) {
      case "aceptar":
        return send("aceptar", seen, accepted(id.camp));
      case "rechazar":
        return send("rechazar", seen, "Le dijiste que no.");
      case "retirar":
        return send("retirar", id, "Retiraste tu oferta.");
      case "levantar":
        return send("levantar", id, "La tropa se vuelve.");
      case "aliar":
        return send("aliar", id, "Tienen un pacto. Sitian juntos.");
      case "pelear":
        return send(
          "pelear",
          { contra: Number(d.contra), play: on.leads() },
          "Salen a pelear.",
        );
      case "capital":
        return [{ op: "capital", town: Number(d.town) }, "Mudaste la capital."];
      case "consigna":
        return send(
          "consigna",
          {
            town: Number(d.town),
            ...(d.sally && { sally: d.sally === "1" }),
            ...(d.aside && { aside: d.aside === "1" }),
          },
          "La guarnición ya lo sabe.",
        );
      default:
        draft.tienda = d.tienda ?? "";
        return null;
    }
  }
  /** What a form sends. */
  function submit({ camp, que, town }) {
    const { draft } = on;
    const where = { town: Number(town) },
      id = { camp: Number(camp) };
    if (que === "salir") {
      const s = of(where.town),
        t = on.state.towns.find((o) => o.id === where.town),
        who = s?.etapa === "cerco" && t ? on.going(t) : null;
      return send(
        "salir",
        {
          ...where,
          play: on.leads(),
          ...(who && {
            auxiliares: !!who.allied,
            caballos: who.mounts,
            canones: who.guns,
            hero: !!who.hero,
            partida: who.partida,
            troops: who.troops,
          }),
        },
        "Salieron a pelear.",
      );
    }
    if (que === "asaltar")
      return send(
        "asaltar",
        { ...id, hero: !!draft.hero, play: on.leads() },
        "Van al asalto.",
      );
    if (que === "pedir") {
      const user =
        draft.cquien ??
        on
          .people(of(where.town))
          .find((p) => !of(where.town)?.camps.some((c) => c.user === p.user))
          ?.user;
      return send("pedir", { ...where, user }, "Salió un chasqui.");
    }
    if (que === "vianda")
      return send(
        "vianda",
        {
          ...id,
          food: Math.floor(Number(draft.cfood)) || 0,
          town: on.town().id,
        },
        "Salieron las carretas.",
      );
    return send(
      "ofrecer",
      {
        ...id,
        dias: Math.floor(Number(draft.cdias ?? 7)) || 0,
        pago: GOODS.map((_, k) =>
          Math.max(0, Math.floor(Number(draft[`cpago${k}`])) || 0),
        ),
        parte: Number(draft.cparte ?? 0.2),
      },
      "Mandaste tu oferta.",
    );
  }

  // Reports ---------------------------------------------------------------------------
  const LACK = {
    obsequio: "no te alcanzaba el obsequio",
    tropa: "no te alcanzaba la guarnición",
  };
  const TITLES = {
    abierto: (p) => `Se abrió el cerco de ${p}`,
    acampo: (p) => `Tu tropa acampó frente a ${p}`,
    acuerdo: (p, r) => `Hay acuerdo con ${safe(r.user)} por ${p}`,
    afuera: (p) => `Perdiste ${p}, tu último pueblo`,
    amigo: (p, r) => `${safe(r.foe)} sitia ${p}, de ${safe(r.user)}`,
    asalto: (p, r) => `${safe(r.user)} asalta ${p}`,
    atacado: (p, r) => `${safe(r.user)} ataca tu campamento en ${p}`,
    atrapado: (p) => `Atraparon al chasqui que salió de ${p}`,
    auxilio: (p, r) => `${safe(r.user)} te pide ayuda: sitian ${p}`,
    bond: (p) => `Tu tropa dejó el sitio de ${p}`,
    capital: (p) => `${p} es tu nueva capital`,
    captura: (p) => `Capturaste carretas que iban a ${p}`,
    capturado: (p) => `Capturaron tus carretas en ${p}`,
    cerrado: (p, r) =>
      `${r.side ? "Te cerraron" : "Cerraste"} el cerco de ${p}`,
    devuelta: (p, r) =>
      `Tu tropa dejó el campamento de ${safe(r.user)} en ${p}`,
    deshecho: (p) => `Tu campamento en ${p} se deshizo`,
    desviados: (p, r) =>
      r.loot
        ? `Tus carretas no pudieron entrar a ${p} y van a ${safe(r.to)}`
        : `Tu tropa no pudo entrar a ${p} y va a ${safe(r.to)}`,
    falta: (p, r) => `No entraste a ${p}: ${LACK[r.short] ?? "no te alcanzó"}`,
    golpe: (p, r) =>
      r.side
        ? `Vencieron a los defensores de ${p}`
        : `Venciste a los defensores de ${p}`,
    hambre: (p, r) =>
      r.user
        ? `El campamento de ${safe(r.user)} en ${p} no tiene comida`
        : `Tu campamento en ${p} no tiene comida`,
    interceptado: (p) => `Atrapaste un chasqui que salía de ${p}`,
    retiro: (p, r) => `${safe(r.user)} retiró su oferta por ${p}`,
    intimacion: (p, r) => `${safe(r.user)} te intima a rendir ${p}`,
    lealtad: (p, r) => `La lealtad de ${p} bajó a ${fmt(r.value)}`,
    levantado: (p) => `Se levantó el sitio de ${p}`,
    nadie: (p) => `Tu comida no encontró a nadie en ${p}`,
    negado: (p) => `No te dejaron sumarte al sitio de ${p}`,
    noesta: (p, r) => `Tu tropa no encontró a ${safe(r.user)} en ${p}`,
    nopasan: (p) => `Tu tropa no pudo entrar a ${p}`,
    nopresta: (p) => `Tu tropa no se quedó en ${p}`,
    nopelea: (p, r) => `Tu tropa no peleó con ${safe(r.user)} en ${p}`,
    oferta: (p, r) => `${safe(r.user)} ofrece un trato por ${p}`,
    espera: (p, r) => `Tu tropa espera un pacto con ${safe(r.user)} en ${p}`,
    pedido: (p, r) => `Salió de ${p} un chasqui para ${safe(r.user)}`,
    peleando: (p) => `Tu tropa llegó a ${p} en medio de una pelea`,
    perdido: (p, r) => `${safe(r.user)} se quedó con ${p}`,
    pocos: (p) => `Tu tropa no alcanzó para sitiar ${p}`,
    quiere: (p, r) => `${safe(r.user)} quiere sumarse al sitio de ${p}`,
    rechazo: (p, r) => `${safe(r.user)} no quiso tu trato por ${p}`,
    refuerzo: (p, r) =>
      r.side
        ? `${safe(r.user)} reforzó tu campamento en ${p}`
        : `Tu tropa se sumó al campamento de ${safe(r.user)} en ${p}`,
    reparto: (p) => `Falta decidir quién entra a ${p}`,
    roto: (p) => `Vencieron al campamento que sitiaba ${p}`,
    sefue: (p, r) => `${safe(r.user)} dejó el sitio de ${p}`,
    sinarreglo: (p) => `Nadie entró a ${p} y quedó libre`,
    sincerco: (p) => `Ya no había cerco en ${p}`,
    sinasalto: (p) => `No hubo asalto en ${p}`,
    sitiado: (p, r) => `${safe(r.user)} sitia ${p}`,
    sublevado: (p) => `${p} se sublevó`,
    suelto: (p) => `Perdiste ${p}, que quedó sin dueño`,
    sumados: (p) => `Llegaron refuerzos a tu campamento en ${p}`,
    tomado: (p) => `${p} es tuyo`,
    vianda: (p) => `Llegó comida a tu campamento en ${p}`,
    volvio: (p) => `Recuperaste ${p}`,
    yatiene: (p) => `${p} ya tiene dueño`,
  };
  /** What a deal says, for whoever pays or for the other one. */
  const deal = ({ deal: d }, pays) =>
    d
      ? `${terms({ dias: d.days, pago: d.paid, parte: d.share }).replace("su producción", pays ? "tu producción" : "su producción")}.</p>${on.loot(d.paid)}<p>`
      : "";
  /** A siege that has just begun holds part of it back. */
  const blow = (fell = n(14)) =>
    fell > 0
      ? ` y la lealtad bajó ${fmt(fell)}`
      : ", pero la lealtad no bajó: el sitio recién empieza";
  const TALES = {
    abierto: (r) =>
      r.side
        ? "Las carretas y los refuerzos pueden entrar de nuevo."
        : "Vuelven a entrar carretas y refuerzos. Mandá más soldados para cerrarlo.",
    acampo: () =>
      "Mientras les dure la comida se quedan ahí. Mirá en el sitio si alcanzan para cerrar el cerco.",
    acuerdo: (r) =>
      `${r.side ? "Le das" : "Te da"} ${deal(r, r.side)}${r.quedan?.length ? `El sitio sigue: ${r.quedan.length > 1 ? "se quedan" : "se queda"} ${listed(r.quedan.map(safe))}.` : "El sitio se levantó."} No se pueden atacar hasta ${on.when(r.until)}.`,
    afuera: (r) =>
      `${r.user ? `Lo tomó ${safe(r.user)}. ` : ""}Podés volver a empezar de cero con esta misma cuenta.`,
    amigo: () => "Podés mandarle tropa o atacar el cerco.",
    asalto: (r) =>
      r.side === 0 ? "Tu tropa va con los suyos." : "Podés dirigir la defensa.",
    atacado: () => "Podés dirigir la pelea.",
    atrapado: () => "Leyeron lo que llevaba. Podés mandar otro.",
    auxilio: ({ parte }) =>
      parte
        ? `Afuera hay ${people(parte.afuera)} y el cerco está ${parte.cerrado ? "cerrado" : "abierto"}. Le quedan ${fmt(parte.lealtad)} de lealtad y ${fmt(parte.comida)} de comida, contando el tasajo. Podés mandarle tropa o atacar el cerco.`
        : "",
    bond: ({ reason }) =>
      `${{ apartado: "Su dueño no puede jugar por unos días", paz: "La guerra terminó" }[reason] ?? "Ya no pueden atacar a su dueño"}. Vuelven a casa.`,
    capital: () => "Desde ahora rinde entera.",
    captura: () => "Se la queda tu campamento:",
    capturado: () => "El cerco estaba cerrado. Se quedaron con la carga:",
    cerrado: (r) =>
      r.side
        ? "No entra ni sale nada, y la lealtad baja más rápido. Salí a pelear, pedí ayuda o negociá."
        : "No entra ni sale nada. La lealtad del pueblo baja más rápido.",
    devuelta: () =>
      "El sitio terminó para ellos, o ya no hay un pacto entre ustedes. Vuelven a casa.",
    deshecho: () => "Quedaban muy pocos. Vuelven a casa.",
    desviados: (r) =>
      r.loot
        ? "El cerco estaba cerrado. Llevan toda la carga:"
        : "El cerco estaba cerrado.",
    falta: () => "Tu tropa vuelve. El pueblo quedó sin dueño.",
    golpe: (r) =>
      r.side
        ? `El pueblo quedó sin defensores${blow(r.fell)}.`
        : `El pueblo quedó sin defensores${blow(r.fell)}.`,
    hambre: (r) =>
      r.user
        ? `Tu tropa come de ahí y se va el ${percent(on.rule(559))} por hora. Mandales comida o hacela volver.`
        : `Se va el ${percent(on.rule(559))} por hora. Mandales comida o levantá el sitio.`,
    interceptado: ({ parte, user, what }) =>
      `${{ denuncia: "Le avisaba que terminaba un pacto a", propuesta: "Le proponía un pacto a" }[what] ?? "Iba a pedirle ayuda a"} ${safe(user)}.${parte ? ` Dice que les quedan ${fmt(parte.lealtad)} de lealtad y ${fmt(parte.comida)} de comida.` : ""}`,
    intimacion: (r) =>
      `Pide ${deal(r, true)}Podés aceptar, rechazar o contestar con otra oferta.`,
    lealtad: (r) =>
      r.side
        ? "Si llega a 0, el pueblo se subleva."
        : "Cuando llegue a 0, se subleva.",
    levantado: () => "El pueblo vuelve a trabajar y las carretas pueden pasar.",
    nadie: () => "Las carretas vuelven con la carga.",
    negado: () => "Vuelven a casa.",
    noesta: () =>
      "Ya no acampa ahí, o no hay un pacto entre ustedes. Vuelven a casa.",
    nopasan: (r) =>
      r.alzado
        ? "El pueblo se sublevó y ya no hay a quién ayudar. Vuelven a casa."
        : "El cerco está cerrado. Vuelven a casa.",
    nopresta: (r) =>
      `Ahí tu gente está en el campamento de ${safe(r.user)}, y a reforzar a otro no van el caudillo, los cañones, los caballos ni los auxiliares. Vuelven a casa.`,
    nopelea: () =>
      "Está sitiando el pueblo. Hay un pacto o un acuerdo entre ustedes, o todavía te dura la protección. Vuelven a casa.",
    oferta: (r) =>
      `Ofrece ${deal(r)}Podés aceptar, rechazar o contestar con otra oferta.`,
    espera: (r) => `Espera hasta ${on.when(r.until)}.`,
    pedido: () => "Lleva cómo está el pueblo.",
    peleando: () => "Vuelven a casa.",
    perdido: () => "Se quedó con el pueblo y todo lo que había.",
    pocos: () => `Para acampar hacen falta al menos ${n(0)} soldados. Vuelven.`,
    quiere: (r) =>
      `Trae ${people(sum(r.troops))} y espera hasta ${on.when(r.until)}. Podés hacer un pacto o pelear.`,
    rechazo: () => "El sitio sigue.",
    refuerzo: (r) =>
      r.side
        ? "Cuenta para cerrar el cerco y come de tu comida."
        : "Come de ese campamento. La podés hacer volver cuando quieras.",
    reparto: (r) =>
      `Uno cede el pueblo o pelean. Tienen hasta ${on.when(r.until)}. Sin arreglo, queda libre.`,
    roto: (r) =>
      r.side === 0
        ? "Los que quedaron vuelven a casa."
        : `El pueblo recuperó ${n(13)} de lealtad.`,
    sefue: () => "Fijate si todavía alcanzan para cerrar el cerco.",
    sinarreglo: () => "Nadie cedió a tiempo. Vuelven a casa.",
    sincerco: () => "Tu tropa vuelve.",
    retiro: () => "Ya no se puede aceptar. Podés hacer otra.",
    sinasalto: (r) =>
      r.side
        ? `A ${safe(r.user)} le quedaba solo caballería en condiciones de pelear, y así no se asalta una ciudad.`
        : "Quedaba solo caballería en condiciones de pelear, y así no se asalta una ciudad. Siguen acampados. Llevá más infantería o cañones.",
    sitiado: ({ many }) =>
      `${many ? `Acamparon ${people(many)}. ` : ""}Pedí ayuda, negociá o salí a pelear.`,
    sublevado: (r) =>
      r.side
        ? `Ya no te obedece. Hasta ${on.when(r.until)} lo recuperás si vencés a los que sitian.`
        : r.shared
          ? "Son varios. Uno cede el pueblo o pelean."
          : `Entrás ${on.when(r.until)} si tenés ${people(r.keepers)} acampados y este obsequio:`,
    sumados: () => "Ya acampan con los demás.",
    suelto: () => "Lo defienden sus vecinos. Cualquiera puede ir a tomarlo.",
    tomado: ({ free }) =>
      `Te quedaste con sus edificios y su galpón. ${free ? "" : `Se fue el ${percent(1 - n(18))} de la gente. `}Dejá siempre guarnición o va a perder lealtad.`,
    vianda: (r) => `Son ${fmt(r.food)} de alimento de ${safe(r.user)}.`,
    volvio: () => `Su gente te aceptó de nuevo, con ${n(15)} de lealtad.`,
    yatiene: () => "Tu tropa vuelve.",
  };
  const headline = (r) =>
    r.kind === "sitio"
      ? TITLES[r.que]?.(safe(r.place ?? "el pueblo"), r)
      : undefined;
  function detail(r) {
    if (r.kind !== "sitio") return;
    const s = all().find((o) => o.x === r.x && o.y === r.y);
    return `<p>${TALES[r.que]?.(r) ?? ""}</p>${on.loot(r.loot ?? r.gift)}${r.troops ? on.party(r.troops) : ""}${s ? button("panel", "Ver el sitio", { kind: "quiet", town: s.town }) : r.x === undefined ? "" : `<button class="quiet" data-post="${r.x},${r.y}">Ver en el mapa</button>`}`;
  }

  return {
    alarms: () => all().map((s) => () => alarm(s)),
    /** Whether they asked me for help from there. */
    called: (id) => !!of(id)?.llamado,
    capital,
    card,
    /** When something about a siege changes by itself. */
    dates: () =>
      all().flatMap((s) => [
        ...(s.until ? [s.until] : []),
        ...s.camps.flatMap((c) =>
          [c.espera, c.oferta?.hasta].filter((at) => at),
        ),
      ]),
    deals,
    detail,
    errand,
    farewell,
    /** Whether somebody else than me camps against a town. */
    held: (id) => {
      const seen = mark(id) ?? of(id);
      return open() && !!seen && seen.etapa !== "libre";
    },
    headline,
    how,
    open,
    order,
    orphan,
    panel,
    press,
    road: (what) => ROADS[what],
    sent: (what) => SENT[what],
    submit,
  };
}
