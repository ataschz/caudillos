// Pacts with other caudillos: the panel, what the card of somebody else's place
// says about them, how one is broken and the reports. Only the two who signed
// it know. The numbers are in reglas/pactos.blood and the reasons in
// docs/pactos.md.
import { ask, bookLink, points } from "./ayuda.js";

const POSTA = 16,
  RIDER = 6;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const percent = (share) => `${Math.round(share * 100)} %`;
/** When somebody begins to pay, if it is not yet. */
const begins = (espera, pago) =>
  espera
    ? `, desde que termine ${pago ? "tu" : "su"} protección de bienvenida`
    : "";
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Who broke a pact by attacking, and how many times, in words. */
export const branded = (marks, user) => {
  const times = marks?.find(([who]) => who === user)?.[1] ?? 0;
  return times
    ? `Rompió ${times === 1 ? "un pacto" : `${times} pactos`} atacando`
    : "";
};

/** The chasquis of a town who are at home. */
export const idle = ({ marches, riders = 0 }, t) =>
  Math.max(
    0,
    Math.min(
      riders,
      (t.riders ?? 0) -
        sum(
          marches
            .filter((m) => m.kind === "chasqui" && m.origin === t.id)
            .map((m) => m.jinetes ?? 1),
        ),
    ),
  );

/** From which town to which place of somebody a letter goes: the shortest way
 * among the towns that have a chasqui free. And the same without looking at
 * that, to say what is missing. */
export function route(state, places) {
  const ways = state.towns
    .flatMap((town) =>
      places.map((goal) => ({ far: apart(town, goal), goal, town })),
    )
    .sort((a, b) => a.far - b.far);
  return ways.find(({ town }) => idle(state, town)) ?? ways[0];
}

/** What stops somebody from proposing a pact, or nothing. */
export function objection(
  { clockTag, now, range, rule, safe, state },
  user,
  way,
) {
  const { esperan, mandadas, tope, vigentes } = state.pactos;
  const name = safe(user);
  if (vigentes.length >= tope)
    return `Ya tenés ${tope} pactos, que es lo más que se puede.`;
  if (mandadas.length >= rule(531, 3))
    return `Ya tenés ${rule(531, 3)} propuestas sin contestar. Esperá una respuesta.`;
  const until = esperan.find((w) => w.user === user && w.until > now)?.until;
  if (until)
    return `Hace poco ${name} te dijo que no. Podés insistir en ${clockTag(until)}`;
  if (!way) return `No conocés ningún pueblo de ${name}.`;
  if (!state.towns.some((t) => t.levels[POSTA]))
    return "Necesitás una posta: la propuesta la lleva un chasqui.";
  if (!idle(state, way.town))
    return "No tenés ningún chasqui libre para llevar la propuesta.";
  if (way.far > range) return "Queda demasiado lejos para un chasqui.";
  return "";
}

/** The panels. `on` gives what the board already knows. */
export function diplomacy(on) {
  const { clockTag, fmt, safe } = on;
  const view = () => on.state?.pactos;
  /** Those who could protect them, until they ask again. */
  let strong = null;

  /** Whether a faction no longer keeps anybody from fighting. */
  const opened = () =>
    !!on.state.revision && on.state.revision.abre <= on.now();
  const pact = (user) => view()?.vigentes.find((p) => p.user === user);
  /** What keeps somebody and me from fighting, if anything does. */
  function bond(user, faction) {
    if (!user) return "";
    if (pact(user)) return "pacto";
    if (on.sworn(user)) return "coalicion";
    return faction === on.faction() && !opened() ? "faccion" : "";
  }
  /** Those who may help each other with soldiers and goods. */
  const helps = (user, faction) =>
    !!user && (faction === on.faction() || !!pact(user));

  const marked = (user) => branded(on.traitors(), user);
  const brand = (user) =>
    marked(user) ? `<p class="why halt">${marked(user)}.</p>` : "";

  // Before signing ------------------------------------------------------------
  const button = (what, label, { kind = "quiet", ...data } = {}) =>
    `<button class="${kind}" data-bond="${what}"${Object.entries(data)
      .map(([key, value]) => ` data-${key}="${value}"`)
      .join("")}>${label}</button>`;
  const shares = (least) => [
    ...(least ? [] : [[0, "Sin tributo", "Ninguno le debe nada al otro"]]),
    ...view().partes.map((share, n) => [
      n + 1,
      `${percent(share)} de tu producción`,
      "A cambio de que te proteja",
    ]),
  ];
  /** Which share is chosen: none, or the smallest to ask for protection. */
  const offered = (least) => Math.max(least ? 1 : 0, on.draft.parte ?? 0);
  /** The form that sends the proposal. */
  function letter(user, least = false) {
    const way = route(on.state, on.places(user)),
      stop = objection(
        { ...on, now: on.now(), range: on.rule(59, 5) },
        user,
        way,
      ),
      n = offered(least);
    const seconds = way && on.travel([RIDER], way.goal.x, way.goal.y, way.town);
    return `<div class="recall"><fieldset class="stance spies"><legend>Qué le ofrecés</legend>${shares(
      least,
    )
      .map(
        ([value, name, what]) =>
          `<label><input type="radio" name="parte" value="${value}" ${value === n ? "checked" : ""}><span>${name}<small>${what}</small></span></label>`,
      )
      .join("")}</fieldset>
      ${n ? "<p>Se descuenta cada hora, solo de lo que te sobra después de comer y pagar sueldos. Nada obliga al otro a defenderte: vale su palabra. Si cae un pueblo tuyo, el tributo termina.</p>" : ""}
      ${n && on.state.shield > on.now() ? '<p class="why">Empezás a pagar cuando termine tu protección de bienvenida.</p>' : ""}
      <p>Mientras dure no se atacan, no se saquean ni se espían. Tiene ${on.rule(531, 1)} horas para contestar.</p>
      ${stop ? `<p class="why">${stop}</p>` : ""}
      <button class="go" data-bond="mandar" data-user="${safe(user)}" data-parte="${n}" ${stop ? "disabled" : ""}>Mandar el chasqui <small>${seconds ? `llega en ${on.span(seconds)}` : ""}</small></button>
      ${button("no", "Ahora no")}</div>`;
  }
  const answers = (id) =>
    `${button("aceptar", "Aceptar el pacto", { kind: "go", id })}${button("rechazar", "Rechazar", { id })}`;
  /** What somebody who proposed one gives. */
  const terms = (share, espera) =>
    share
      ? `Te paga el ${percent(share)} de lo que produce${begins(espera)}, a cambio de que lo protejas.`
      : "No se atacan, no se saquean ni se espían.";
  const received = (p) =>
    `<section class="alarm event pact">${on.icon}<div><h3>${safe(p.user)} te ${p.parte ? "pide protección" : "propone un pacto"}</h3>
      <small>${on.side(p.faction)}. ${terms(p.parte, p.espera)} Vence en ${clockTag(p.until)}</small>${brand(p.user)}
      ${answers(p.id)}</div></section>`;

  // While it lasts --------------------------------------------------------------
  function tribute({ tributo, user }) {
    if (!tributo) return "";
    const { dio, espera, pago, parte } = tributo;
    return `<p>${pago ? `Le pagás el ${percent(parte)} de tu producción${begins(espera, pago)}, para que te proteja.` : `Te paga el ${percent(parte)} de su producción${begins(espera)}. Prometiste protegerlo.`}${sum(dio) ? ` Hasta ahora ${pago ? "le diste" : "te dio"}:` : ""}</p>${on.loot(dio)}${!pago ? `<p class="why">Si cae un pueblo de ${safe(user)}, deja de pagarte. Entre todos tus tributos recibís por día, como mucho, lo que producís en ${on.rule(537, 1, 24)} horas.</p>` : `<p class="why">Entre todos tus tributos nunca se te va más del ${percent(on.rule(534))} de lo que producís.</p>`}`;
  }
  /** How to end it with a word. */
  function farewell(p) {
    if (p.denunciado)
      return `<p class="why">Un chasqui lleva tu denuncia. El pacto termina cuando llega.</p>`;
    return on.draft.denuncia === p.user
      ? `<div class="recall"><p>${on.places(p.user).length ? `Un chasqui le lleva la denuncia y el pacto termina cuando llega. ${safe(p.user)} se entera antes de que puedas atacar.` : `No sabés dónde queda ningún pueblo de ${safe(p.user)}. La noticia le llega por otros y el pacto termina ahora.`} Los soldados que se prestaron vuelven a casa.</p>${button("denunciar", "Sí, terminar el pacto", { kind: "go", user: safe(p.user) })}${button("no", "Dejarlo como está")}</div>`
      : button("denuncia", "Terminar el pacto", { user: safe(p.user) });
  }
  /** One of them in the panel, with the way to their nearest town. */
  function signed(p) {
    const way = route(on.state, on.places(p.user));
    return `<section class="pact"><div class="line">${on.icon}<span>${safe(p.user)}<small>${on.side(p.faction)}. Desde ${on.day(p.since)}</small></span></div>${brand(p.user)}${tribute(p)}
      <div class="orders">${way ? `<button class="quiet" data-post="${way.goal.x},${way.goal.y}">Ver su pueblo</button>` : "<span></span>"}${on.draft.denuncia === p.user || p.denunciado ? "" : farewell(p)}</div>${on.draft.denuncia === p.user || p.denunciado ? farewell(p) : ""}</section>`;
  }
  /** Somebody goes against one of them. */
  function danger(d) {
    const at = on.places(d.user).find((p) => p.name === d.place);
    return `<section class="alarm event pact">${on.icon}<div><h3>Atacan a ${safe(d.user)}, que tiene un pacto con vos</h3>
      <small>${safe(d.foe)} marcha hacia ${safe(d.place)}. Llega en ${clockTag(d.arrive)}</small>
      ${at ? `<button class="go" data-post="${at.x},${at.y}">Ver cómo ayudar</button>` : ""}</div></section>`;
  }
  const coming = () =>
    (view()?.peligros ?? []).filter((d) => d.arrive > on.now());

  // In the card of somebody else's place ------------------------------------------
  const TRUCES = {
    coalicion: () =>
      "<p>Está con vos en la Coalición. No se atacan entre ustedes.</p>",
    faccion: () =>
      on.state.revision
        ? `<p>Es de tu facción. Todavía no se pueden atacar: falta ${clockTag(on.state.revision.abre)}</p>`
        : "<p>Es de tu facción. No se atacan entre ustedes.</p>",
    pacto: () =>
      "<p>Tienen un pacto. No se atacan, no se saquean ni se espían.</p>",
  };
  /** What keeps the peace there, or `attack` if nothing does. Whoever wants to
   * attack a friend has to say first that they break their word. */
  function gate(user, faction, attack) {
    const why = bond(user, faction);
    if (!why) return attack();
    const words = TRUCES[why]();
    // Without the pact something else may still keep them apart.
    if (
      why !== "pacto" ||
      on.sworn(user) ||
      (faction === on.faction() && !opened())
    )
      return words;
    if (on.draft.traicion !== user)
      return `${words}${button("traicion", "Romper el pacto y atacar", { user: safe(user) })}`;
    return `<div class="recall"><p><b>Vas a traicionar a ${safe(user)}.</b> El pacto se rompe en cuanto salga tu tropa. Queda a la vista de todos en tu ficha, y los soldados que se prestaron vuelven a casa.</p>${button("no", "Mejor no")}</div>${attack()}`;
  }
  /** What an order says when it breaks a pact. */
  const betrayal = () => (on.draft.traicion ? { traicion: true } : {});
  /** The part of the card about the pact with whoever rules there. */
  function card(user) {
    if (!(view() && user)) return "";
    const mine = pact(user);
    if (mine)
      return `<section class="pact"><h3>Su pacto con vos</h3>${tribute(mine)}${farewell(mine)}</section>`;
    const asks = view().recibidas.find((p) => p.user === user);
    if (asks) return received(asks);
    const sent = view().mandadas.find((p) => p.user === user);
    if (sent)
      return `<section class="pact"><p>${sent.until ? `Le propusiste un pacto. Tiene ${clockTag(sent.until)} para contestar.` : "Un chasqui le lleva tu propuesta de pacto."}</p></section>`;
    return `<section class="pact">${on.draft.pactar === user ? `<h3>Proponerle un pacto a ${safe(user)}</h3>${letter(user)}` : button("proponer", `Proponerle un pacto a ${safe(user)}`, { kind: "write", user: safe(user) })}</section>`;
  }

  // The panel -------------------------------------------------------------------
  function sent(p) {
    return `<div class="line">${on.tile("chasqui")}<span>${safe(p.user)}<small>${p.parte ? `Le pediste protección por el ${percent(p.parte)}` : "Le propusiste un pacto"}${p.until ? "" : ". El chasqui está en camino"}</small></span>${p.until ? clockTag(p.until) : ""}</div>`;
  }
  /** Caudillos with a bigger town who are near, to be protected by one. */
  function protection() {
    const { draft } = on;
    if (!draft.amparo)
      return `<section><h3>Protección</h3><p>Podés pagarle a un caudillo fuerte para que te proteja. Le das una parte de lo que producís.</p>${button("amparo", "Pedir protección", { kind: "write" })}</section>`;
    return `<section><h3>A quién pedirle protección</h3>${
      strong === null
        ? "<p>Buscando quién hay cerca…</p>"
        : strong.length
          ? `<p>Son los que conocés a ${on.rule(532, 0)} leguas o menos, con un pueblo más grande que el tuyo.</p>${strong
              .map(
                (s) =>
                  `<div class="line">${on.tile("casa", s.faction)}<span>${safe(s.user)}<small>${on.side(s.faction)}, a ${fmt(s.far)} leguas${marked(s.user) ? `. ${marked(s.user)}` : ""}</small></span>${draft.pactar === s.user ? "" : button("proponer", "Pedirle", { user: safe(s.user) })}</div>${draft.pactar === s.user ? letter(s.user, true) : ""}`,
              )
              .join("")}`
          : "<p>No conocés a nadie cerca con un pueblo más grande que el tuyo. Mandá chasquis a mirar.</p>"
    }${button("sinamparo", "Cerrar")}</section>`;
  }
  const lessons = () =>
    ask(
      "¿Qué es un pacto?",
      points([
        ["Paz", "Ninguno puede atacar, saquear ni espiar al otro."],
        [
          "Ayuda",
          "Se pueden mandar tropa y recursos, y visitarse, aunque sean de facciones distintas. Cuando a uno lo atacan, el otro recibe el aviso.",
        ],
        [
          "Caminos",
          "Pasan gratis por los puestos del otro, salvo que el dueño ponga un trato aparte.",
        ],
        [
          "Secreto",
          "Lo saben solo ustedes dos. Un espía que no descubran puede enterarse. Nunca se comparte lo que ve cada uno en el mapa.",
        ],
        [
          "Hasta dónde llega",
          "Cubre lo que es de cada uno, no a sus amigos. Si tu socio ataca un pueblo ajeno donde hay soldados tuyos, pelean igual.",
        ],
      ]),
      { draft: on.draft, key: "pactos", page: "pactos" },
    ) +
    ask(
      "¿Cómo se termina?",
      points([
        [
          "Avisando",
          "Un chasqui lleva la denuncia y termina cuando llega. El otro se entera antes de que puedas hacer nada. Si no conocés ningún pueblo suyo, termina en el momento.",
        ],
        [
          "Traicionando",
          "Si lo atacás se rompe en ese momento. No hay castigo, pero queda a la vista de todos en tu ficha.",
        ],
      ]),
      { draft: on.draft, key: "romper", page: "pactos" },
    );
  function requests() {
    const all = view().pedidos ?? [];
    if (!all.length) return "";
    return `<section><h3>Te piden ayuda</h3>${all
      .map(({ id, user }) =>
        on.draft.dar === id
          ? `<div class="give">${on.give(id)}${button("no", "Ahora no")}</div>`
          : `<p class="why">${safe(user)} pide:</p>${on.request(id)}`,
      )
      .join("")}</section>`;
  }
  function panel() {
    const all = view();
    if (!all) return "";
    const { mandadas, recibidas, tope, vigentes } = all;
    return `<header>${on.icon}<div><h2>Pactos${bookLink("pactos")}</h2><small>${fmt(vigentes.length)} de ${tope}. Cada uno lo saben solo ustedes dos.</small></div></header>
      ${recibidas.map(received).join("")}${coming().map(danger).join("")}
      ${vigentes.length ? `<section><h3>Con quiénes tenés</h3>${vigentes.map(signed).join("")}</section>` : "<p>Todavía no tenés ninguno. Tocá en el mapa el pueblo de otro caudillo para proponerle uno.</p>"}
      ${requests()}
      ${mandadas.length ? `<section><h3>Los que propusiste</h3>${mandadas.map(sent).join("")}</section>` : ""}
      ${protection()}${lessons()}`;
  }
  /** The way into the panel, from the page of a town. */
  function brief() {
    const all = view();
    if (!all) return "";
    const n = all.vigentes.length,
      asked = (all.pedidos ?? []).length;
    return `<section><h3>Pactos</h3><button class="line" data-bond="ver">${on.icon}<span>${n ? `${on.plural(n, "pacto", "pactos")} con otros caudillos` : "Hacer un pacto con otro caudillo"}<small>${asked ? `${on.plural(asked, "pedido de ayuda", "pedidos de ayuda")}` : n ? "Tocá para verlos" : "No se atacan y se ayudan, aunque sean de otra facción"}</small></span></button></section>`;
  }

  // What is pressed ---------------------------------------------------------------
  /** What a button asks for: an order and what to say once it is done, or nothing
   * if it was only about the panel. */
  function press({ id, bond: what, parte, user }) {
    const { draft } = on;
    const order = (que, more, said) => [{ op: "pactar", que, ...more }, said];
    const close = () => {
      for (const key of ["denuncia", "pactar", "parte", "dar", "traicion"])
        delete draft[key];
    };
    if (what === "aceptar")
      return order("aceptar", { id: Number(id) }, "Firmaste el pacto.");
    if (what === "rechazar")
      return order("rechazar", { id: Number(id) }, "Le dijiste que no.");
    if (what === "denunciar")
      return order(
        "denunciar",
        { user },
        on.places(user).length
          ? "Salió un chasqui con la denuncia."
          : "El pacto terminó.",
      );
    if (what === "mandar") {
      const way = route(on.state, on.places(user));
      return order(
        "proponer",
        {
          parte: view().partes[Number(parte) - 1],
          town: way?.town.id,
          user,
        },
        "Salió un chasqui con tu propuesta.",
      );
    }
    close();
    if (what === "proponer") draft.pactar = user;
    if (what === "denuncia") draft.denuncia = user;
    if (what === "traicion") draft.traicion = user;
    if (what === "amparo") {
      draft.amparo = true;
      strong = null;
    }
    if (what === "sinamparo") draft.amparo = false;
    return null;
  }
  /** Keeps what the world says only when it is asked. */
  function learn({ pactos }) {
    if (pactos?.protectores) strong = pactos.protectores;
  }

  // Reports ---------------------------------------------------------------------
  const TITLES = {
    caida: (user, r) =>
      r.pago
        ? `Ya no le pagás tributo a ${user}`
        : `${user} ya no te paga tributo`,
    denuncia: (user) => `${user} terminó el pacto que tenía con vos`,
    firmado: (user) => `Tenés un pacto con ${user}`,
    nadie: (user) => `Tu chasqui no encontró a ${user}`,
    propuesta: (user, r) =>
      r.parte
        ? `${user} te pide protección a cambio de un tributo`
        : `${user} te propone un pacto`,
    rechazo: (user) => `${user} no quiso hacer un pacto`,
    terminado: (user) => `Terminó tu pacto con ${user}`,
    traicion: (user) => `${user} rompió el pacto y te ataca`,
    vencida: (user) => `${user} no contestó tu propuesta de pacto`,
  };
  const TALES = {
    caida: (user, r) =>
      r.pago
        ? `Cayó un pueblo tuyo y ${user} no lo evitó. El tributo terminó. El pacto sigue.`
        : "Cayó un pueblo suyo mientras lo protegías. El tributo terminó. El pacto sigue.",
    denuncia: () =>
      "Desde ahora se pueden atacar. Los soldados que se prestaron vuelven a casa.",
    firmado: (_, r) =>
      `${
        r.parte
          ? r.pago
            ? `Le pagás el ${percent(r.parte)} de tu producción, cada hora${begins(r.espera, true)}. `
            : `Te paga el ${percent(r.parte)} de su producción, cada hora${begins(r.espera)}. `
          : ""
      }No se atacan, no se saquean ni se espían, y se pueden mandar ayuda. Lo saben solo ustedes dos.`,
    nadie: (user) =>
      `En el pueblo al que fue ya no manda ${user}. La propuesta quedó en nada.`,
    rechazo: () => `Podés volver a proponerle uno en ${on.rule(531, 2)} horas.`,
    terminado: () =>
      "Ya sabe que terminó. Desde ahora se pueden atacar. Los soldados que se prestaron vuelven a casa.",
    traicion: () =>
      "Su tropa ya salió. Los soldados que se prestaron vuelven a casa, y lo que hizo queda a la vista de todos en su ficha.",
    vencida: () => "Se venció el plazo. Le podés proponer otro cuando quieras.",
  };
  function headline(r) {
    if (r.kind !== "alianza") return;
    return TITLES[r.que]?.(safe(r.user || "Un caudillo"), r);
  }
  function detail(r) {
    if (r.kind !== "alianza") return;
    const user = safe(r.user || "ese caudillo");
    if (r.que === "propuesta") {
      const waits = view()?.recibidas.some((p) => p.id === r.propuesta);
      return `<p>${terms(r.parte)}</p>${brand(r.user)}${waits ? answers(r.propuesta) : '<p class="why">Ya no espera respuesta.</p>'}`;
    }
    return `<p>${TALES[r.que]?.(user, r) ?? ""}</p>${button("ver", "Ver tus pactos")}`;
  }

  return {
    /** What is added to the board when something cannot wait. */
    alarms: () => [
      ...(view()?.recibidas ?? []).map((p) => () => received(p)),
      ...coming().map((d) => () => danger(d)),
    ],
    betrayal,
    bond,
    brand,
    brief,
    card,
    detail,
    gate,
    headline,
    helps,
    learn,
    /** Who has one with me, for the marks of the map. */
    mates: () => new Set((view()?.vigentes ?? []).map((p) => p.user)),
    opened,
    panel,
    press,
    /** Whether anything about pacts exists yet. */
    started: () => !!view(),
  };
}
