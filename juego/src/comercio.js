// Trade with the historic cities: how well one is known in each, what their
// carts change there, the trading houses and what the ruler of a city charges.
// The numbers are in reglas/comercio.blood and the words about each city in
// trato.js. Nothing here says who rules a city.
import { ChevronDown, Handshake, Warehouse } from "lucide";
import { safe } from "./game.js";
import { FAIR } from "./crisis.js";
import { BEASTS, drove, HORSE, MULE } from "./establo.js";
import { pick, wording } from "./cambio.js";
import { crammed, fleetOf } from "./mercado.js";
import { RUNGS, TYPICAL } from "./trato.js";

const SHOP = 9,
  GOLD = 2,
  GOODS = 5,
  TRUSTED = 2;
/** Hours between two carts that go on their own. 0 is only once, and now. */
const EVERY = [0, 4, 6, 8, 12, 24];
const TAXES = [0, 5, 10, 15, 20];
/** Terms of a house, in the order of the rules. */
const [FILL, NOTICE, BACK] = [1, 2, 3];
const WHY = {
  cerrada:
    "La ciudad está cerrada en estos años. Las carretas esperan a que abra.",
  carretas: "La última vez faltaron carretas libres para traer todo.",
  demora: "Las anteriores todavía están en viaje. Salen en la próxima vuelta.",
  destino: "El pueblo que la recibía ya no es tuyo. Elegí otro.",
  lleno: "La última vez no entraba todo en tu galpón.",
  poco: "La última vez no salieron: había muy poco para traer.",
};

/** `on` gives what the rest of the board already knows how to do. */
export function commerce(on) {
  const { clockTag, fmt, icon, span } = on;
  const mine = () => on.state?.comercio;
  const spot = (city) => [on.rule(22, city, 0), on.rule(22, city, 1)];
  const houses = () => mine()?.casas ?? [];
  const houseIn = (city) => houses().find((h) => h.city === city);
  const good = (city) => on.rule(200, city);
  const typical = (city) => TYPICAL[city][0];
  const wants = (city) =>
    on.wares.flatMap((_, r) => (on.rule(201, city, r) ? [r] : []));
  const low = (r) => on.wares[r].toLowerCase();
  const lacks = (city) => wants(city).map(low).join(" y ");
  /** What it is in the game, unless it is already called like that. */
  const asGood = (city) =>
    typical(city) === low(good(city))
      ? typical(city)
      : `${typical(city)} (${low(good(city))})`;
  const known = (city) => {
    const [value, room] = mine()?.fama[city] ?? [
      on.rule(202),
      on.rule(207, 1e9),
    ];
    return { value, room, rung: on.rule(203, value) };
  };
  const points = (n) => fmt(Math.round(n));
  const least = () => on.rule(171);
  /** The great cities have a change of their own, which goes with the times. */
  const great = (city) => !!on.great?.(city);
  /** Shut by the war: nothing gets in or out of it for now. */
  const isShut = (city) => !!on.isShut?.(city);
  const SHUT = "Está cerrada en estos años: no comercia.";
  /** What is given for each one of a good. */
  const rateOf = (city, value = known(city).value) =>
    great(city)
      ? on.rate(city, on.town(), good(city) === GOLD, value)
      : on.rule(205, value);
  const percent = (city, value) => Math.round(rateOf(city, value) * 100);
  /** What all the carts of a market take. */
  const fleet = (t) => on.fleet?.(t) ?? fleetOf(on.rule, t);
  const seconds = (city) => on.travel([0], ...spot(city));
  const shopless = (t) =>
    t.levels[SHOP] ? "" : `${safe(t.name)} no tiene mercado ni carretas.`;

  /** Something to unfold. Only one is open, and it stays so when the board is
   * drawn again. */
  function fold(id, face, title, small, side, body) {
    const open = on.draft.fold === id;
    return `<button class="fold" data-comercio="abrir" data-que="${id}" aria-expanded="${open}">${typeof face === "string" ? on.tile(face) : icon(face, 18)}<span><b>${title}</b><small>${small}</small></span>${side ? `<b>${side}</b>` : ""}${icon(ChevronDown, 16)}</button>${open ? `<div class="unfolded">${body()}</div>` : ""}`;
  }
  const bar = (value, label, steps = []) =>
    `<div class="fund" role="img" aria-label="${label}"><i style="width:${Math.min(100, value)}%"></i>${steps.map((n) => `<s style="left:${n}%"></s>`).join("")}</div>`;

  // Changing goods ------------------------------------------------------------

  /** What is in the form. Once the good is chosen, it begins with what still
   * counts today. */
  function barter(city) {
    const t = on.town(),
      { give: chosen } = on.draft,
      list = wants(city);
    const give = list.includes(chosen) ? chosen : undefined;
    const ready =
      give === undefined
        ? 0
        : Math.floor(Math.min(counts(city), on.has(t, give) / 2, on.carts(t)));
    const amount = on.draft.amount ?? Math.max(least(), ready);
    return { amount: Number(amount) || 0, give, list, t };
  }
  /** How much still adds to their name today. */
  function counts(city) {
    const { room, value } = known(city),
      each = on.rule(208, value, 1, 100);
    // What is already on its way will count first.
    const sent = (on.state.marches ?? [])
      .filter(({ para }) => para?.trade?.city === city)
      .reduce((all, m) => all + m.loot.reduce((a, b) => a + b, 0), 0);
    return each > 0 ? Math.max(0, Math.ceil(room / each) - sent) : 0;
  }
  /** The words of the button. */
  function deal(city) {
    const { amount, give } = barter(city);
    return wording("Mandar", {
      amount,
      give,
      got: amount * rateOf(city),
      into: (n) => `${fmt(n)} de ${asGood(city)}`,
    });
  }
  function unsold(city) {
    const { amount, give, t } = barter(city);
    if (isShut(city)) return SHUT;
    if (shopless(t)) return shopless(t);
    if (give === undefined) return "Elegí qué das.";
    if (!Number.isInteger(amount) || amount < least())
      return `Elegí cuánto, desde ${fmt(least())}.`;
    if (amount > on.has(t, give))
      return `En ${safe(t.name)} tenés ${fmt(on.has(t, give))}.`;
    if (amount > on.carts(t))
      return crammed({
        carts: on.carts(t),
        load: amount,
        fleet: fleet(t),
      });
    return "";
  }
  function stall(city) {
    if (on.over()) return "<p>La temporada terminó: ya no se comercia.</p>";
    if (isShut(city))
      return `<p>${SHUT} Con una ayuda en una crisis igual sumás reputación.</p>`;
    const fair = on.state.ciudades?.find((e) => e.city === city);
    if (fair?.kind === FAIR && fair.stage === 1)
      return "<p>Hay feria: cambiá ahí, que pagan mejor. También suma reputación.</p>";
    const { amount, give, list, t } = barter(city),
      stop = unsold(city),
      // Which ways there are to choose from comes out of this trip.
      far = span(seconds(city)),
      rate = rateOf(city),
      some = counts(city);
    return `<form data-form="comerciar" class="army"><h3>Mandar carretas desde ${safe(t.name)}</h3>
      <div class="swap"><input name="amount" type="number" min="1" value="${amount}" aria-label="Cantidad"><select name="give" aria-label="Das">${pick(on.wares, give, { hint: "Das…", only: list })}</select><span class="wide">por <output data-rate="${rate}">${fmt(amount * rate)}</output> de ${asGood(city)}</span></div>
      ${on.cross?.escort(t, "comerciar") ?? ""}${on.passage(true)}<p class="why" data-check="comerciar">${stop}</p>
      <button class="go" ${stop ? "disabled" : ""}><span data-words="comerciar">${deal(city)}</span> <small>${far} de ida</small></button>
      <p class="why">${some > 1 ? `Hoy suman reputación los próximos ${fmt(some)}. Lo que mandes de más se cambia igual.` : "Por hoy ya no suma más reputación. Se cambia igual."}</p></form>`;
  }
  const gives = (city, rung) =>
    [
      `Cambian a ${percent(city, on.rule(204, rung))} por cada 100.`,
      rung === TRUSTED ? "Te dejan abrir una casa de comercio." : "",
      rung > TRUSTED ? "Tu casa rinde más." : "",
    ]
      .filter(Boolean)
      .join(" ");
  function standing(city) {
    const { rung, value } = known(city),
      steps = RUNGS.map((_, n) => on.rule(204, n));
    const next = rung + 1;
    return `${bar(value, `${points(value)} de 100`, steps.slice(1))}
      <p>${gives(city, rung)}${RUNGS[next] ? ` Desde ${steps[next]} sos <b>${RUNGS[next].toLowerCase()}</b>: ${lower(gives(city, next))}` : ""}</p>
      <p class="epoca">${TYPICAL[city][1]}</p>
      ${on.town() ? stall(city) : ""}
      <p class="why">También sube si la ayudás en una crisis. Baja si ${great(city) ? "" : "la atacás o si "}saqueás un pueblo muy cerca. Si no entrás por un tiempo, baja muy de a poco y nunca del todo.</p>`;
  }
  const lower = (text) => text[0].toLowerCase() + text.slice(1);

  // Animals ---------------------------------------------------------------------

  /** The kinds that change hands in a city, and whether it sells them. */
  function drovers(city) {
    if (on.hasDroves?.(city) === false) return { kinds: [], sells: false };
    const sold = on.rule(333, city);
    if (sold) return { kinds: [sold], sells: true };
    return { kinds: on.rule(334, city) ? [HORSE, MULE] : [], sells: false };
  }
  const beast = (kind) => BEASTS[kind - HORSE];
  const dealt = (city) =>
    drovers(city)
      .kinds.map((kind) => beast(kind).many)
      .join(" y ");
  /** Gold for one, for what is known of whoever asks. */
  const each = (city, kind) => {
    const { sells } = drovers(city),
      gold = on.rule(sells ? 335 : 336, kind, known(city).value),
      t = on.town();
    // Whoever lives close to a great city may sell for more.
    if (!sells) return gold * (1 + ((t && on.extra?.(t)) || 0));
    // And whoever lives by the fair gets the mules for less.
    return kind === MULE && t && on.cheapMules
      ? Math.ceil(gold * (1 - on.cheapMules(t)))
      : gold;
  };
  /** What is in that form. */
  function herding(city) {
    const { kinds, sells } = drovers(city),
      { beast: chosen, heads } = on.draft,
      kind = kinds.includes(chosen) ? chosen : kinds.at(-1);
    return {
      count: heads ?? 1,
      gold: Math.floor(each(city, kind) * (heads ?? 1) + 1e-6),
      kind,
      kinds,
      sells,
      t: on.town(),
    };
  }
  function unherded(city) {
    const { count, gold, kind, sells, t } = herding(city);
    if (shopless(t)) return shopless(t);
    if (!(Number.isInteger(count) && count > 0)) return "Elegí cuántos.";
    if (!sells)
      return count > on.has(t, kind)
        ? `En ${safe(t.name)} tenés ${on.has(t, kind) ? drove(kind, on.has(t, kind)) : `cero ${beast(kind).many}`}.`
        : "";
    const left = mine().arreos?.[city] ?? 0;
    if (count > left)
      return left
        ? `Hoy te venden ${left} más.`
        : "Por hoy no te venden más. Mañana hay otra vez.";
    if (gold > on.has(t, GOLD))
      return `Son ${fmt(gold)} de oro, y en ${safe(t.name)} tenés ${fmt(on.has(t, GOLD))}.`;
    return gold > on.carts(t)
      ? crammed({
          carts: on.carts(t),
          load: gold,
          fleet: fleet(t),
          need: "el oro son",
        })
      : "";
  }
  function yard(city) {
    if (on.over()) return "<p>La temporada terminó: ya no se comercia.</p>";
    const { count, gold, kind, kinds, sells, t } = herding(city),
      stop = unherded(city),
      far = span(seconds(city));
    const what =
      kinds.length > 1
        ? `<select name="beast" aria-label="Animal">${kinds.map((k) => `<option value="${k}" ${k === kind ? "selected" : ""}>${beast(k).name}: ${fmt(on.has(t, k))}</option>`).join("")}</select>`
        : `<span>${beast(kind).many}</span>`;
    return `<form data-form="arrear" class="army"><h3>${sells ? "Comprar para" : "Vender desde"} ${safe(t.name)}</h3>
      <div class="swap"><input name="heads" type="number" min="1" value="${count}" aria-label="Cuántos">${what}<span class="wide">${sells ? "Pagás" : "Te pagan"} ${fmt(gold)} de oro</span></div>
      ${on.cross?.escort(t, "arrear") ?? ""}${on.passage(true)}<p class="why" data-check="arrear">${stop}</p>
      <button class="go" ${stop ? "disabled" : ""}>${sells ? "Mandar a comprar" : "Mandar el arreo"} <small>${far} de ida</small></button>
      <p class="why">${sells ? "Vuelven caminando con tus carretas. Otro caudillo te los puede dejar más baratos." : "Van caminando y no ocupan carretas. A otro caudillo se los podés vender más caros."}</p></form>`;
  }
  /** The part of a city where animals change hands, if there is one. */
  function corral(city) {
    const { kinds, sells } = drovers(city);
    if (!(kinds.length && on.town())) return "";
    const price = kinds.map((k) => fmt(Math.floor(each(city, k)))).join(" y ");
    return fold(
      "arreo",
      beast(kinds.at(-1)).tile,
      `${sells ? "Venden" : "Compran"} ${dealt(city)}`,
      sells
        ? `A ${price} de oro. Hoy quedan ${mine().arreos?.[city] ?? 0}`
        : `A ${price} de oro`,
      "",
      () => yard(city),
    );
  }

  // Houses ----------------------------------------------------------------------

  const price = (n) =>
    Array.from({ length: GOODS }, (_, r) => on.rule(213, n, r));
  /** Those that were paid for. One given by a great city counts for nothing. */
  const bought = () => houses().filter((h) => !h.gift).length;
  /** Why they cannot open one there, or nothing. */
  function unopened() {
    const t = on.town(),
      n = bought() + 1;
    if (n > on.rule(218))
      return `Podés tener hasta ${on.rule(218)} casas, y ya las tenés.`;
    if (n > mine().limite)
      return `Necesitás un mercado de nivel ${on.rule(217, n)}.`;
    return price(n).some((v, r) => v > on.has(t, r))
      ? `En ${safe(t.name)} no te alcanza.`
      : "";
  }
  /** Hours of the rules, as they are lived in this world. */
  const hours = (n) => `${fmt(n / on.pace())} horas`;
  /** Units per real hour. */
  const hourly = (rate) => fmt(Math.round(rate * on.pace()));
  function offer(city) {
    const { rung, value } = known(city);
    const what = `<p>Junta ${hourly(on.rule(214, value))} de ${asGood(city)} por hora, hasta lo de ${hours(on.rule(216, FILL))}, y lo traen tus carretas.</p>`;
    if (rung < TRUSTED)
      return `${what}<p>Para abrir una tienen que tenerte confianza: hacen falta ${on.rule(204, TRUSTED)} puntos de reputación y tenés ${points(value)}.</p>`;
    if (on.over()) return what;
    if (isShut(city)) return `${what}<p>${SHUT}</p>`;
    const stop = unopened(),
      t = on.town(),
      n = Math.min(bought() + 1, on.rule(218));
    return `${what}${on.priceTag(t, price(n))}
      <p class="why">${stop}</p><button class="go" data-comercio="abrircasa" data-city="${city}" ${stop ? "disabled" : ""}>Abrir una casa <small>${hours(on.rule(216, 0))}</small></button>
      <p class="why">No ocupa lugar en tu pueblo.${great(city) ? "" : ` Quien gobierne la ciudad le puede cobrar hasta un ${on.rule(216, 4)} %, o cerrarla con aviso. Si atacás la ciudad, la perdés.`}</p>`;
  }
  /** What carts that leave now would find there. */
  const waiting = (h) =>
    Math.floor(
      Math.min(
        Math.max(h.cap, h.stock),
        h.stock + (h.rate * on.pace() * seconds(h.city)) / 3600,
      ),
    );
  function unfetched(city) {
    const h = houseIn(city),
      t = on.town();
    if (!h) return "Esa casa ya no está.";
    if (isShut(city)) return SHUT;
    if (shopless(t)) return shopless(t);
    if (on.draft.every) return "";
    if (waiting(h) < least())
      return `Esperá a que junte por lo menos ${fmt(least())}.`;
    return on.carts(t) < least()
      ? crammed({
          carts: on.carts(t),
          load: least(),
          fleet: fleet(t),
          need: "hacen falta",
          fixed: true,
        })
      : "";
  }
  function fetching(h) {
    h.escolta?.forEach((n, i) => {
      on.draft["acopiar_" + i] ??= n;
    });
    const t = on.town(),
      stop = unfetched(h.city),
      far = span(seconds(h.city)),
      every = EVERY.includes(on.draft.every) ? on.draft.every : 0;
    const from = on.state.towns.find((o) => o.id === h.town);
    const plan = h.every
      ? `<div class="line pledge"><span>${from ? `Van desde ${safe(from.name)} cada` : "Cada"} ${h.every} horas${h.escolta ? `<small>Escolta programada de ${h.escolta.reduce((a, b) => a + b, 0)}</small>` : ""}<small>${h.next ? `Salen en ${clockTag(h.next)}` : ""}</small>${h.why ? `<small class="why">${WHY[h.why]}</small>` : ""}</span><button class="quiet" data-comercio="parar" data-city="${h.city}">Cancelar</button></div>`
      : "";
    if (isShut(h.city))
      return `${plan}<p>${SHUT} Tu casa sigue juntando, y lo guardado te espera.</p>`;
    return `${plan}<form data-form="acopiar" class="army"><h3>${h.every ? "Cambiar el envío" : "Traerlo"} a ${safe(t.name)}</h3>
      <div class="again"><span>Cuándo</span><select name="every" aria-label="Cuándo van las carretas">${EVERY.map(
        (n) =>
          `<option value="${n}" ${n === every ? "selected" : ""}>${n ? `Cada ${n} horas` : "Ahora, una vez"}</option>`,
      ).join("")}</select></div>
      ${every ? "<p>Las primeras salen ahora, y siguen yendo aunque cierres el juego.</p>" : ""}
      ${on.cross?.escort(t, "acopiar") ?? ""}${on.passage(true)}<p class="why" data-check="acopiar">${stop}</p>
      <button class="go" ${stop ? "disabled" : ""}>${every ? "Programar" : `Traer ${fmt(Math.min(waiting(h), on.carts(t)))}`} <small>${far} de ida</small></button></form>`;
  }
  function trouble(city) {
    const e = on.state.ciudades?.find((c) => c.city === city);
    return e?.stage === 1 && e.kind !== FAIR
      ? `<p class="why">Con lo que pasa en la ciudad produce menos${e.mine ? ". Como ayudaste, a tu casa le afecta poco" : ". Si ayudás, a tu casa le va a afectar poco"}.</p>`
      : "";
  }
  function house(h) {
    if (h.done > on.now())
      return `<p>La están levantando. Abre en ${clockTag(h.done)}.</p>`;
    const doom = h.shut
      ? `<p class="why">La ciudad la cierra en ${clockTag(h.shut)}. Te van a mandar lo guardado y la mitad de lo que costó.</p>`
      : "";
    const last = h.seen
      ? `<p>La última vez trajeron ${fmt(h.took)}${h.paid ? `, después de pagar ${fmt(h.paid)} de impuesto` : ""}.</p>`
      : "";
    const leave =
      on.draft.closing === h.city
        ? `<div class="recall"><p>Te mandan lo que hay guardado. Lo que costó no se recupera.</p><button class="go" data-comercio="cerrarcasa" data-city="${h.city}">Sí, cerrarla</button><button class="quiet" data-comercio="seguir">Que siga</button></div>`
        : `<button class="quiet" data-comercio="cerrar" data-city="${h.city}">Cerrar la casa</button>`;
    return `${doom}${bar((h.stock / h.cap) * 100, `${fmt(h.stock)} de ${fmt(h.cap)}`)}
      <div class="step"><span>Guardado, en ${asGood(h.city)}</span><b>${fmt(h.stock)} de ${fmt(h.cap)}</b></div>
      <div class="step"><span>Junta por hora</span><b>${hourly(h.rate)}</b></div>
      ${trouble(h.city)}${last}${on.over() ? "" : fetching(h)}${leave}`;
  }
  /** How a house is doing, in a few words. */
  const brief = (h) =>
    h.done > on.now()
      ? `Abre en ${clockTag(h.done)}`
      : h.shut
        ? `Cierra en ${clockTag(h.shut)}`
        : `${fmt(h.stock)} de ${fmt(h.cap)} guardados`;

  // Whoever rules it ------------------------------------------------------------

  function office({ city, casas, got, tax }) {
    const all = [...new Set([...TAXES, tax])].sort((a, b) => a - b);
    const row = (h) => {
      const what =
        h.done > on.now()
          ? "La están levantando"
          : h.shut
            ? `Cierra en ${clockTag(h.shut)}`
            : "";
      const ask =
        what || on.over()
          ? ""
          : on.draft.closing === h.id
            ? `<button class="quiet" data-comercio="clausurar" data-city="${city}" data-casa="${h.id}">Sí, cerrarla</button>`
            : `<button class="quiet" data-comercio="cerrar" data-city="${h.id}">Cerrar</button>`;
      return `<div class="line pledge"><span>${safe(h.user)}<small>${on.side(h.faction)}${what ? `. ${what}` : ""}</small></span>${ask}</div>`;
    };
    return `${
      on.over()
        ? ""
        : `<div class="again"><span>Impuesto</span><select name="tax" data-tax="${city}" aria-label="Impuesto a las casas de comercio">${all.map((n) => `<option value="${n}" ${n === tax ? "selected" : ""}>${n ? `${n} %` : "No cobrar"}</option>`).join("")}</select></div>
      <p>Es igual para todas. Se cobra en ${asGood(city)} cuando sus carretas cargan, y va al galpón de la ciudad. Hasta ahora juntaste ${fmt(got)}.</p>`
    }
      ${casas.map(row).join("")}
      ${casas.length ? `<p class="why">Si cerrás una, le avisan ${hours(on.rule(216, NOTICE))} antes. A quien la abrió le vuelven lo guardado y ${on.rule(216, BACK) === 0.5 ? "la mitad" : "una parte"} de lo que costó, y no sale de tu galpón.</p>` : "<p>Todavía nadie abrió una acá.</p>"}`;
  }

  /** What it buys and sells, in a line. */
  const offers = (city) =>
    isShut(city)
      ? "Cerrada en estos años"
      : `Vende ${asGood(city)}. Compra ${lacks(city)}`;

  /** For the page of a city. */
  function card(city) {
    if (!mine()) return "";
    const rules = mine().gobierno.find((g) => g.city === city);
    if (rules)
      return `<section class="traffic">${fold("gobierno", Warehouse, "Casas de comercio", rules.casas.length ? `${on.plural(rules.casas.length, "casa", "casas")} de otros caudillos` : "Ninguna todavía", on.over() ? "" : `${rules.tax} %`, () => office(rules))}</section>`;
    const { rung, value } = known(city),
      h = houseIn(city);
    return `<section class="traffic">${fold("trato", Handshake, `Reputación: ${RUNGS[rung].toLowerCase()}`, offers(city), points(value), () => standing(city))}${fold(
      "casa",
      Warehouse,
      h ? "Tu casa de comercio" : "Casa de comercio",
      h
        ? brief(h)
        : rung < TRUSTED
          ? `Desde ${on.rule(204, TRUSTED)} de reputación`
          : isShut(city)
            ? "Cerrada en estos años"
            : "Podés abrir una",
      "",
      () => (h ? house(h) : offer(city)),
    )}${corral(city)}</section>`;
  }

  /** All of it together, at the market. */
  function summary(t) {
    const { casas, fama, gobierno, limite } = mine() ?? {};
    if (!casas) return "";
    const line = (city, small, side = "") =>
      `<button class="line place" data-post="${spot(city).join()}"><span>${safe(on.name(city))}<small>${small}</small></span>${side ? `<b>${side}</b>` : ""}</button>`;
    const friends = Object.keys(fama)
      .map((city) => ({ city: Number(city), ...known(city) }))
      .filter(({ city, value }) => value > on.rule(202) || houseIn(city))
      .sort((a, b) => b.value - a.value);
    const ruled = new Set(gobierno.map((g) => g.city)),
      seen = new Set(friends.map((f) => f.city));
    const near = TYPICAL.flatMap((it, city) => {
      if (!it || ruled.has(city) || seen.has(city)) return [];
      const [x, y] = spot(city);
      return [{ city, far: Math.hypot(x - t.x, y - t.y) }];
    })
      .sort((a, b) => a.far - b.far)
      .slice(0, 3);
    const herds = TYPICAL.flatMap((it, city) => {
      const { kinds, sells } = it && !ruled.has(city) ? drovers(city) : {};
      return kinds?.length
        ? line(
            city,
            `${sells ? "Vende" : "Compra"} ${dealt(city)}`,
            kinds.map((k) => fmt(Math.floor(each(city, k)))).join(" y "),
          )
        : [];
    });
    const most = on.rule(218),
      paid = bought();
    return `<h3>Tus casas de comercio</h3>${casas
      .map((h) =>
        line(
          h.city,
          `${typical(h.city)[0].toUpperCase()}${typical(h.city).slice(1)}. ${brief(h)}`,
          h.every ? `cada ${h.every} h` : "",
        ),
      )
      .join(
        "",
      )}<p>${paid >= most ? "Ya tenés todas las que se puede." : limite > paid ? `Podés abrir ${on.plural(limite - paid, "casa", "casas")} donde te tengan confianza.` : `Para ${paid ? "otra" : "abrir una"} necesitás un mercado de nivel ${on.rule(217, paid + 1)}.`}${paid < casas.length ? " La que te quedó en una metrópoli no cuenta." : ""}</p>
      ${friends.length ? `<h3>Donde te conocen</h3>${friends.map(({ city, rung, value }) => line(city, `${RUNGS[rung]}. ${offers(city)}`, points(value))).join("")}` : ""}
      <h3>${friends.length ? "Otras cerca de" : "Ciudades cerca de"} ${safe(t.name)}</h3>${near.map(({ city }) => line(city, offers(city))).join("")}
      ${herds.length ? `<h3 data-herds>Caballos y mulas, en oro</h3>${herds.join("")}` : ""}
      <p class="why">Tocá una ciudad para mandarle carretas. Cuanto más te conocen, mejor te pagan.</p>`;
  }

  /** Before an army leaves: what it would cost them among merchants. */
  function warning(x, y) {
    if (!mine() || on.over()) return "";
    const city = on.rule(14, x, y);
    if (city) {
      const h = houseIn(city),
        { value } = known(city);
      if (!h && value <= on.rule(202)) return "";
      const harm = Math.min(Math.round(value), on.rule(210, 0));
      return `<p class="why">${h ? `<b>Si atacás, tu casa de comercio en ${safe(on.name(city))} cierra apenas salga la tropa y perdés lo que guarda.</b> También perdés` : `Si atacás ${safe(on.name(city))}, perdés`} ${harm} de reputación ahí, aunque después la hagas volver.</p>`;
    }
    if (!on.settled(x, y)) return "";
    const close = TYPICAL.flatMap((it, c) => {
      if (!it) return [];
      const [a, b] = spot(c);
      return Math.hypot(a - x, b - y) <= on.rule(211) &&
        known(c).value > on.rule(202)
        ? [safe(on.name(c))]
        : [];
    });
    return close.length
      ? `<p class="why">Está muy cerca de ${close.join(" y ")}: si lo saqueás, ahí perdés ${on.rule(210, 1)} de reputación.</p>`
      : "";
  }

  // Reports ---------------------------------------------------------------------

  const about = (r) => r.kind === "comercio" && r.stage;
  function headline(r) {
    const place = safe(r.place ?? "");
    if (!about(r)) return;
    return {
      trato:
        r.gave?.length > GOODS
          ? `Vendiste animales en ${place}`
          : r.loot?.length > GOODS
            ? `Compraste animales en ${place}`
            : `Tus carretas cambiaron en ${place}`,
      carga: `Tus carretas cargaron en la casa de ${place}`,
      nada: `Tus carretas no encontraron la casa de ${place}`,
      quieto: `En ${place} ya no se comercia`,
      casa: `Abrió tu casa de comercio en ${place}`,
      aviso: `Te van a cerrar la casa de comercio de ${place}`,
      sigue: `Tu casa de comercio en ${place} no se cierra`,
      cerrada: `Cerraron tu casa de comercio en ${place}`,
      perdida: `Perdiste tu casa de comercio en ${place}`,
    }[r.stage];
  }
  function detail(r) {
    if (!about(r)) return "";
    const see = r.city
      ? `<button class="quiet" data-post="${spot(r.city).join()}">Ver en el mapa</button>`
      : "";
    const loot = r.loot ? on.loot(r.loot) : "";
    return (
      {
        trato: () =>
          `<p>Dejaron:</p>${on.loot(r.gave)}<p>Y vuelven con:</p>${loot}<p>${r.more >= 0.1 ? `Sumaste ${String(r.more).replace(".", ",")} de reputación.` : "Por hoy ya no suma más reputación."}</p>`,
        carga: () =>
          `<p>Vuelven con:</p>${loot || "<p>Nada: no había qué cargar.</p>"}${r.paid ? `<p>La ciudad cobró ${fmt(r.paid)} de impuesto.</p>` : ""}`,
        nada: () => "<p>Vuelven vacías.</p>",
        quieto: () =>
          `<p>La temporada terminó. La carga vuelve entera.</p>${loot}`,
        casa: () =>
          `<p>Ya junta ${typical(r.city)}. Mandá carretas cuando quieras, o dejalas yendo solas.</p>${see}`,
        aviso: () =>
          `<p>La ciudad decidió que se vaya. Cierra ${on.day(r.until)}. Te van a mandar lo guardado y la mitad de lo que costó, y mientras tanto podés seguir trayendo.</p>${see}`,
        sigue: () => "<p>El cierre quedó en la nada y todo sigue igual.</p>",
        cerrada: () =>
          `<p>Te mandan lo que había guardado y la mitad de lo que costó:</p>${loot}`,
        perdida: () =>
          `<p>Atacaste la ciudad y la cerraron.${loot ? " Se quedaron con esto:" : ""}</p>${loot}`,
      }[r.stage]?.() ?? ""
    );
  }

  // Orders ----------------------------------------------------------------------

  /** What a form asks for, and what to say once it is done. */
  function order(form, city) {
    const { every, pass } = on.draft,
      t = on.town(),
      base = { op: form, city, town: t.id, paso: pass };
    if (form === "arrear") {
      const { count, kind, sells } = herding(city);
      return [
        { ...base, op: "comerciar", animal: kind, count },
        sells ? "Salieron a comprar." : "Salió el arreo.",
      ];
    }
    if (form === "comerciar") {
      const { amount, give } = barter(city);
      return [{ ...base, amount, give }, "Salieron las carretas."];
    }
    return EVERY.includes(every) && every
      ? [{ ...base, every }, `Listo: van cada ${every} horas.`]
      : [base, "Salieron las carretas."];
  }
  /** A button of these panels. Most only change what is on screen. */
  function press({ casa, city, comercio, que }) {
    const { draft } = on,
      at = Number(city),
      town = on.town()?.id;
    if (comercio === "abrir") draft.fold = draft.fold === que ? "" : que;
    else if (comercio === "cerrar") draft.closing = at;
    else if (comercio === "seguir") delete draft.closing;
    else if (comercio === "abrircasa")
      return [{ op: comercio, city: at, town }, "Empezaron a levantarla."];
    else if (comercio === "cerrarcasa")
      return [{ op: comercio, city: at }, "Cerraste la casa de comercio."];
    else if (comercio === "parar")
      return [
        { op: "acopiar", city: at, town, every: 0 },
        "Ya no salen solas.",
      ];
    else if (comercio === "clausurar")
      return [{ op: "gobernar", city: at, casa: Number(casa) }, "Le avisaron."];
  }
  const check = (form, city) =>
    form === "comerciar"
      ? unsold(city)
      : form === "arrear"
        ? unherded(city)
        : unfetched(city);
  /** What a cart that trades is doing. */
  function load(m) {
    const trade = m.para?.trade;
    if (!trade) return "";
    if (trade.animal)
      return `${trade.price ? "A comprar" : "Arreo de"} ${beast(trade.animal).many}${trade.price ? " en" : " a"} ${m.name}`;
    return trade.hold === undefined
      ? `Carretas a cambiar en ${m.name}`
      : `Carretas a tu casa de ${m.name}`;
  }
  /** When any of this changes, to look again. */
  const dates = () => houses().flatMap((h) => [h.done, h.next, h.shut]);

  return {
    card,
    check,
    deal,
    dates,
    detail,
    headline,
    load,
    order,
    press,
    summary,
    warning,
  };
}
