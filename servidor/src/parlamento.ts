// biome-ignore-all lint/complexity/useLiteralKeys: this is a part of the world that lives in its own file, and TypeScript only lets another file name what is private like this.
import { army } from "./artilleria";
import type { Asedio } from "./asedio";
import { wholeLoad } from "./establo";
import { vicesIn, vicesOf } from "./generos";
import { vaultOf } from "./mayores";
import { rule } from "./motor";
import type { Goods, Mundo, Player, Town } from "./mundo";
import type { Letter } from "./pactos";
import { appetite } from "./provisiones";
import {
  type Camp,
  DAYS,
  type Deal,
  LOCKED,
  number,
  PAUSE,
  type Siege,
  SLIPS,
  soldiers,
  TALKS,
  WARY,
} from "./sitio";
import { mostReceived } from "./tributo";

// What those who besiege a town and those who are inside tell each other and
// the others: offers to end it, calls for help, pacts between those who camp,
// and what each one sees of it.

/** What the tribute of a deal is called among the others. */
export const YIELDED = "capitulacion";
const FOOD = 0;
const LOADS = 5;
/** What is done from a town, and not from a camp or with words. */
const SPENT = new Set<unknown>(["pedir", "salir", "vianda"]);
const DAY = 24;
const nothing = (): Goods => [0, 0, 0, 0, 0];
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const natural = (n: unknown, max: number): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;

export class Parley {
  private readonly siege: Asedio;
  private readonly m: Mundo;

  constructor(siege: Asedio, m: Mundo) {
    this.siege = siege;
    this.m = m;
  }

  // Orders -----------------------------------------------------------------------

  /** It tells in which of their towns something was done, or 0. */
  order(player: Player, order: Record<string, unknown>, now: number) {
    if (!this.m["isOpen"](now)) {
      this.m.refuse("Todavía no se puede sitiar a nadie en este mundo.");
    }
    const camp = this.siege.book.camp(order.camp);
    this.obey(player, order, now);
    if (SPENT.has(order.que)) {
      return Number(order.town);
    }
    // Whoever gives in pays from the town that was besieged.
    const town =
      order.que === "aceptar" ? this.m["town"](camp?.town ?? 0) : undefined;
    return town?.owner === player.id ? town.id : 0;
  }

  private obey(player: Player, order: Record<string, unknown>, now: number) {
    switch (order.que) {
      case "consigna":
        return this.instruct(this.townOf(player, order), order);
      case "salir":
        return this.siege.fights.sally(
          player,
          this.townOf(player, order),
          order,
          now
        );
      case "asaltar":
        return this.siege.fights.assault(
          player,
          this.campOf(player, order.camp),
          { hero: order.hero === true, play: order.play === true },
          now
        );
      case "levantar":
        return this.leave(player, order, now);
      case "aliar":
        return this.ally(player, order, now);
      case "pelear":
        return this.turn(player, order, now);
      case "ofrecer":
        return this.offer(player, order, now);
      case "aceptar":
        return this.accept(player, order, now);
      case "rechazar":
        return this.decline(player, order, now);
      case "pedir":
        return this.ask(player, this.townOf(player, order), order, now);
      case "vianda":
        return this.feed(player, this.townOf(player, order), order, now);
      default:
        return this.m.refuse("No entendimos qué hacer con ese sitio.");
    }
  }

  private townOf(player: Player, { town: id }: Record<string, unknown>) {
    const town = natural(id, 1e9) ? this.m["town"](id) : undefined;
    return town?.owner === player.id
      ? town
      : this.m.refuse("Ese asentamiento no es tuyo.");
  }

  private campOf(player: Player, id: unknown): Camp {
    const camp = this.siege.book.camp(id);
    if (camp?.owner !== player.id || camp.trip.thrown) {
      return this.m.refuse("Ese campamento ya no está.");
    }
    return camp.waits
      ? this.m.refuse("Todavía esperan a que los dejen sumarse.")
      : camp;
  }

  private instruct(town: Town, { aside, sally }: Record<string, unknown>) {
    const said = this.siege.book.standing(town.id);
    this.siege.book.say(town.id, {
      aside: typeof aside === "boolean" ? aside : said.aside,
      sally: typeof sally === "boolean" ? sally : said.sally,
    });
  }

  private calm(town: number) {
    if (this.siege.isBusy(town)) {
      this.m.refuse("Están peleando. Esperá a que termine la batalla.");
    }
  }

  /** An army goes home. Between several who camp, this is also how one of them
   * lets the others have the town. */
  private leave(
    player: Player,
    { camp: id }: Record<string, unknown>,
    now: number
  ) {
    const camp = this.siege.book.camp(id);
    if (camp?.owner !== player.id || camp.trip.thrown) {
      return this.m.refuse("Ese campamento ya no está.");
    }
    this.calm(camp.town);
    const town = this.m["town"](camp.town) as Town;
    this.siege.feed(camp, now);
    this.siege.dismiss(camp, town, now);
    for (const { owner } of this.siege.besiegers(town.id)) {
      this.siege.tell(owner, now, "sefue", town, { user: player.user });
    }
    this.siege.review(town.id, now);
    this.m["note"]("sitio:levanta", now);
  }

  /** Two who found each other there agree, and camp together from then on. */
  private ally(
    player: Player,
    { camp: id }: Record<string, unknown>,
    now: number
  ) {
    const camp = this.siege.book.camp(id);
    const other = camp && this.m["player"](camp.owner);
    const mine =
      camp &&
      this.siege.besiegers(camp.town).some((c) => c.owner === player.id);
    if (!(camp?.waits && other && mine)) {
      return this.m.refuse("Esa tropa ya no espera un pacto.");
    }
    this.calm(camp.town);
    this.m["embassy"].agree(player, other, now);
    this.siege.review(camp.town, now);
  }

  /** Somebody goes for another one who camps next to them. */
  private turn(
    player: Player,
    { contra, play }: Record<string, unknown>,
    now: number
  ) {
    const { book } = this.siege;
    const foe = book.camp(contra);
    const camp = book
      .around(foe?.town ?? 0)
      .find((c) => c.owner === player.id && !c.trip.thrown);
    const rival = foe && this.m["player"](foe.owner);
    if (!(foe && camp && rival) || rival.id === player.id || foe.trip.thrown) {
      return this.m.refuse("Ese campamento ya no está.");
    }
    this.calm(foe.town);
    const town = this.m["town"](foe.town) as Town;
    this.m["embassy"].betray(player, rival, now);
    if (this.m["bond"](rival, player, now)) {
      this.m.refuse(`${rival.user} está de tu lado: no pueden pelear.`);
    }
    if (foe.waits) {
      this.siege.tell(foe.owner, now, "negado", town);
      book.store({ ...foe, waits: 0 });
    }
    this.siege.fights.turnOn(camp, [foe], town, now, play === true);
  }

  // A deal -------------------------------------------------------------------------

  /** Both sides of a siege, as far as one of them is asking. */
  private sides(player: Player, id: unknown) {
    const camp = this.siege.book.camp(id);
    const town = camp && this.m["town"](camp.town);
    const outside = camp && this.m["player"](camp.owner);
    const inside = town && this.m["player"](town.owner);
    const isOurs = player.id === outside?.id || player.id === inside?.id;
    if (!(camp && town && outside && inside && isOurs) || camp.waits) {
      return this.m.refuse("Con ese campamento no hay nada que arreglar.");
    }
    if (this.siege.book.of(town.id)?.stage !== "cerco") {
      return this.m.refuse("El pueblo ya se sublevó: no queda qué negociar.");
    }
    return { camp, inside, isInside: player.id === inside.id, outside, town };
  }

  private readDeal({ dias, pago, parte }: Record<string, unknown>): Deal {
    const { refuse } = this.m;
    const share = Number(parte ?? 0);
    // By tenths, up to the most that a tribute may take.
    if (!natural(share * 10, rule(534) * 10)) {
      return refuse("Elegí qué parte de la producción, hasta la mitad.");
    }
    if (!(natural(dias, number(DAYS)) && dias > 0)) {
      return refuse(`Elegí por cuántos días, hasta ${number(DAYS)}.`);
    }
    const paid = pago ?? nothing();
    if (
      !(
        Array.isArray(paid) &&
        paid.length === LOADS &&
        paid.every((n) => natural(n, 1e9))
      )
    ) {
      return refuse("Elegí cuánto se paga.");
    }
    return { days: dias, paid, share };
  }

  private offer(player: Player, order: Record<string, unknown>, now: number) {
    const { m } = this;
    const { camp, inside, isInside, outside, town } = this.sides(
      player,
      order.camp
    );
    const deal = this.readDeal(order);
    if (!(deal.share || deal.paid.some(Boolean))) {
      m.refuse("Una oferta vacía no le sirve a nadie.");
    }
    const talks = camp.trip.talks ?? [0, 0];
    const side = Number(isInside);
    if (talks[side] > now) {
      m.refuse(
        `Ya hiciste una oferta hace poco. Podés hacer otra en ${this.siege.left(talks[side] - now)}.`
      );
    }
    this.mayPay(camp, inside, outside, deal, now);
    if (isInside) {
      this.canPay(m["settle"](town, now), deal);
    }
    talks[side] = now + this.siege.hours(number(TALKS));
    const trip = {
      ...camp.trip,
      deal: { ...deal, at: now, inside: isInside },
      talks,
    };
    this.siege.book.store({ ...camp, trip });
    const other = isInside ? outside : inside;
    this.siege.tell(other.id, now, isInside ? "oferta" : "intimacion", town, {
      deal,
      user: player.user,
    });
    this.siege.ring(
      other.id,
      town,
      isInside
        ? `${player.user} ofrece capitular en ${town.name}`
        : `${player.user} te intima a rendir ${town.name}`,
      "Podés aceptar, rechazar o contestar con otra oferta."
    );
    m["note"]("sitio:oferta", now);
  }

  /** What those inside may pay at once to whoever camps there: what the camp can
   * carry, and never more than its caudillo makes in a day. It is the same that
   * nobody goes over with tributes, so a siege between two accounts of the same
   * person gives nothing that a pact does not. */
  private ransom(camp: Camp, inside: Player, outside: Player, now: number) {
    if (inside.shield > now) {
      return { hasta: 0, nuevo: true };
    }
    const last = this.siege.book.paidAt(inside.id, outside.id);
    const next = last === undefined ? 0 : last + this.siege.days(number(PAUSE));
    if (next > now) {
      return { desde: next, hasta: 0 };
    }
    const carry =
      sum(camp.troops.slice(0, 3).map((n, k) => n * rule(11, k + 2))) +
      (camp.hero ? rule(11, 4) : 0);
    const day = mostReceived(this.m["made"](outside.id));
    return { hasta: Math.floor(Math.min(carry, day)) };
  }

  private mayPay(
    camp: Camp,
    inside: Player,
    outside: Player,
    { paid }: Deal,
    now: number
  ) {
    if (!sum(paid)) {
      return;
    }
    const { desde, hasta, nuevo } = this.ransom(camp, inside, outside, now);
    if (nuevo) {
      this.m.refuse(
        `${inside.user} tiene la protección de bienvenida: no paga de una vez.`
      );
    }
    if (desde) {
      this.m.refuse(
        `Ya hubo un pago entre ustedes. Puede haber otro en ${this.siege.left(desde - now)}.`
      );
    }
    if (sum(paid) > hasta) {
      this.m.refuse(
        `De una vez se pueden pagar hasta ${hasta} en total: lo que carga esa tropa, y no más que lo que ${outside.user} produce en un día.`
      );
    }
  }

  /** What is under lock in its store does not leave it, whatever is agreed. */
  private canPay(town: Town, { paid }: Deal) {
    const locked = vaultOf(town);
    if (paid.some((n, r) => n && n > town.res[r] - locked)) {
      this.m.refuse(
        locked
          ? `En ${town.name} no hay con qué hacer ese pago sin abrir el depósito real.`
          : `En ${town.name} no hay con qué hacer ese pago.`
      );
    }
  }

  private pending(player: Player, id: unknown) {
    const sides = this.sides(player, id);
    const { deal } = sides.camp.trip;
    return deal && deal.inside !== sides.isInside
      ? { ...sides, deal }
      : this.m.refuse("Esa oferta ya no está.");
  }

  private accept(
    player: Player,
    { camp: id }: Record<string, unknown>,
    now: number
  ) {
    const { m } = this;
    const { camp, deal, inside, outside, town } = this.pending(player, id);
    this.calm(town.id);
    m["settle"](town, now);
    this.mayPay(camp, inside, outside, deal, now);
    this.canPay(town, deal);
    if (sum(deal.paid)) {
      this.siege.book.pays(inside.id, outside.id, now);
    }
    town.res = town.res.map((n, r) => n - deal.paid[r]) as Goods;
    m["store"](town);
    const until = now + this.siege.days(deal.days);
    if (deal.share) {
      m["embassy"].tributes.impose(
        {
          payee: outside.id,
          payer: inside.id,
          share: deal.share,
          until,
          why: YIELDED,
        },
        now
      );
    }
    this.siege.book.truce(inside.id, outside.id, until);
    // Whoever takes the payment takes it home.
    const loot = camp.loot.map((n, r) => n + deal.paid[r]);
    this.siege.feed(camp, now);
    const { deal: _, ...trip } = camp.trip;
    this.siege.dismiss({ ...camp, loot, trip }, town, now);
    // Nobody else goes home because of it.
    const quedan = this.siege
      .besiegers(town.id)
      .filter((c) => c.owner !== outside.id)
      .map((c) => this.siege.nameOf(c.owner));
    for (const [who, other, side] of [
      [inside, outside, 1],
      [outside, inside, 0],
    ] as const) {
      this.siege.tell(who.id, now, "acuerdo", town, {
        deal,
        quedan: quedan.length ? quedan : undefined,
        side,
        until,
        user: other.user,
      });
    }
    // Any other siege between the two of them ends with this one.
    for (const [who, other] of [
      [outside.id, inside.id],
      [inside.id, outside.id],
    ]) {
      m["standDownFrom"](who, other, now);
      this.siege.standDown(who, other, now);
    }
    this.siege.ring(
      player.id === inside.id ? outside.id : inside.id,
      town,
      `Hay acuerdo en ${town.name}`,
      `${player.user} aceptó tu oferta. ${
        quedan.length
          ? `Sigue el sitio de ${quedan.join(", ")}.`
          : "El sitio se levanta."
      }`
    );
    this.siege.review(town.id, now);
    m["note"]("sitio:capitulacion", now);
  }

  private decline(
    player: Player,
    { camp: id }: Record<string, unknown>,
    now: number
  ) {
    const { camp, inside, isInside, outside, town } = this.pending(player, id);
    const { deal: _, ...trip } = camp.trip;
    this.siege.book.store({ ...camp, trip });
    const other = isInside ? outside : inside;
    this.siege.tell(other.id, now, "rechazo", town, { user: player.user });
  }

  // Help -----------------------------------------------------------------------------

  /** A chasqui leaves for a caudillo with how things are. Through a closed circle
   * only half of them get out. */
  private ask(
    player: Player,
    town: Town,
    { user }: Record<string, unknown>,
    now: number
  ) {
    const { m } = this;
    const siege = this.siege.book.of(town.id);
    const who = m["named"](user);
    if (siege?.stage !== "cerco") {
      return m.refuse("Ese pueblo no está sitiado.");
    }
    const { closed, quiet = 0 } = siege.state;
    if (closed && quiet > now) {
      return m.refuse(
        `Atraparon al último chasqui y están atentos. Probá en ${this.siege.left(quiet - now)}.`
      );
    }
    if (who?.id === player.id) {
      return m.refuse("Ese sos vos.");
    }
    const isAsked = m["marchesOf"](player.id).some(
      ({ trip: { carta } }) =>
        carta?.what === "auxilio" &&
        carta.town === town.id &&
        carta.who === who?.id
    );
    if (isAsked) {
      return m.refuse(`Ya va un chasqui a pedirle ayuda a ${who?.user}.`);
    }
    const { world } = m["embassy"] as unknown as {
      world: {
        known: (p: Player, now: number) => readonly unknown[][];
        ride: (
          p: Player,
          town: Town,
          goal: { x: number; y: number },
          letter: object,
          now: number,
          insists: boolean
        ) => void;
      };
    };
    const places = (who ? world.known(player, now) : [])
      .filter((p) => p[6] === who?.user)
      .map((p) => ({ x: Number(p[1]), y: Number(p[2]) }))
      .sort(
        (a, b) =>
          Math.hypot(a.x - town.x, a.y - town.y) -
          Math.hypot(b.x - town.x, b.y - town.y)
      );
    const [goal] = places;
    if (!(who && goal)) {
      return m.refuse("No conocés ningún pueblo de ese caudillo.");
    }
    m["settle"](town, now);
    const camps = this.siege.besiegers(town.id);
    const parte = {
      afuera: camps.reduce((n, c) => n + soldiers(c.troops), 0),
      cerrado: siege.state.closed,
      comida: Math.floor(town.res[FOOD]),
      lealtad: Math.round(town.mood.value ?? 0),
    };
    if (closed && Math.random() >= number(SLIPS)) {
      this.siege.book.keep({
        ...siege,
        state: { ...siege.state, quiet: now + this.siege.hours(number(WARY)) },
      });
      for (const { owner } of camps) {
        this.siege.tell(owner, now, "interceptado", town, {
          parte,
          user: who.user,
        });
      }
      this.siege.tell(player.id, now, "atrapado", town, { user: who.user });
      m["note"]("sitio:chasqui:atrapado", now);
      return;
    }
    const letter = { parte, town: town.id, what: "auxilio", who: who.id };
    world.ride(player, town, goal, letter, now, true);
    this.siege.tell(player.id, now, "pedido", town, { user: who.user });
    m["note"]("sitio:chasqui", now);
  }

  /** The chasqui got there. */
  plead(from: string, { parte, town: id, who }: Letter, now: number) {
    const town = this.m["town"](id ?? 0);
    if (town?.owner !== from) {
      return;
    }
    const user = this.siege.nameOf(from);
    this.siege.tell(who, now, "auxilio", town, { parte, user });
    this.siege.ring(
      who,
      town,
      `${user} te pide ayuda`,
      `Sitian a ${town.name} con ${parte?.afuera ?? 0} soldados. Mandale tropa o atacá el cerco.`
    );
  }

  /** Carts with food for a camp of theirs, or of a friend. */
  private feed(
    player: Player,
    town: Town,
    { camp: id, food }: Record<string, unknown>,
    now: number
  ) {
    const { m } = this;
    const camp = this.siege.book.camp(id);
    const isFriend =
      camp &&
      (camp.owner === player.id ||
        m["embassy"].pacts.have(camp.owner, player.id));
    if (!(camp && isFriend) || camp.trip.thrown) {
      return m.refuse("Ese campamento ya no está.");
    }
    if (!(natural(food, 1e6) && food > 0)) {
      return m.refuse("Elegí cuánto alimento mandar.");
    }
    this.siege.allow(town, "abastecer");
    const goal = m["town"](camp.town) as Town;
    if (camp.owner !== player.id) {
      const host = m["player"](goal.owner);
      if (host && this.siege.book.truceOf(player.id, host.id, now)) {
        m.refuse(
          `Tenés un acuerdo con ${host.user}. No podés ayudar a los que lo sitian.`
        );
      }
    }
    m["settle"](town, now);
    m["haul"](town, food);
    if (food > town.res[FOOD]) {
      m.refuse("No tenés tanto alimento en ese pueblo.");
    }
    m["pay"](town, [food, 0, 0, 0, 0]);
    m["store"](town);
    m["depart"](
      {
        fx: town.x,
        fy: town.y,
        hero: 0,
        kind: "abasto",
        loot: [food, 0, 0, 0, 0],
        name: goal.name,
        origin: town.id,
        owner: player.id,
        play: 0,
        trip: { cerco: { hace: "vianda" } },
        troops: army([]),
        x: goal.x,
        y: goal.y,
      },
      rule(12, 0, player.leader.faction, 0),
      now
    );
  }

  // What is seen ------------------------------------------------------------------------

  /** Hours of the clock that a town holds out from when a siege began. */
  private holdout(from: number) {
    let [low, high] = [0, 400];
    for (let n = 0; n < 30; n++) {
      const half = (low + high) / 2;
      if (rule(506, from, half) > 0) {
        low = half;
      } else {
        high = half;
      }
    }
    return high;
  }

  /** The sieges that somebody has something to do with. */
  view(player: Player, now: number) {
    const { book } = this.siege;
    const { pacts } = this.m["embassy"];
    return book.list().flatMap((siege): object[] => {
      const town = this.m["town"](siege.town);
      if (!town || siege.stage === "libre") {
        return [];
      }
      const camps = book.around(town.id);
      const isOwner = town.owner === player.id;
      const mine = camps.find((c) => c.owner === player.id);
      const isGuest = this.m["lent"]
        .in(town.id)
        .some((g) => g.owner === player.id);
      if (isOwner || mine) {
        return [this.show(siege, town, camps, player, { isOwner, mine }, now)];
      }
      return isGuest || pacts.have(town.owner, player.id)
        ? [this.brief(siege, town)]
        : [];
    });
  }

  /** What whoever helps the besieged knows of it: that there is a siege, whose,
   * and how many they are in all. The rest is theirs to tell. Those who have a
   * pact with a besieger know nothing but what their own map shows. */
  private brief(siege: Siege, { city, id, name, owner, x, y }: Town) {
    const camps = this.siege.besiegers(id);
    return {
      amigo: true,
      camps: [],
      cerrado: siege.state.closed,
      city,
      desde: siege.since,
      dueno: this.siege.nameOf(owner),
      etapa: siege.stage,
      place: name,
      propio: false,
      quienes: camps.map((c) => this.siege.nameOf(c.owner)),
      town: id,
      tropa: sum(camps.map((c) => soldiers(c.troops))),
      until: siege.until || undefined,
      x,
      y,
    };
  }

  /** Until when a town holds out at the very least, as things are now. */
  private atLeast({ since, stage, state }: Siege, town: Town, now: number) {
    const held = town.mood.siege;
    if (!held || stage !== "cerco") {
      return;
    }
    const lacks = Math.max(0, number(LOCKED) - (state.shut ?? 0));
    return Math.max(
      held.began + this.siege.hours(this.holdout(held.from)),
      state.stormed
        ? since + this.siege.hours(number(LOCKED))
        : now + this.siege.hours(lacks)
    );
  }

  private show(
    siege: Siege,
    town: Town,
    camps: Camp[],
    player: Player,
    { isOwner, mine }: { isOwner: boolean; mine?: Camp },
    now: number
  ) {
    const { conquest, fights } = this.siege;
    const { closed, cover, force, need, quiet = 0, shared } = siege.state;
    const value = this.valueOf(town, now);
    const holds = this.atLeast(siege, town, now);
    const waiting = fights.waiting(town.id);
    const camping = mine && !mine.trip.thrown ? mine : undefined;
    return {
      // Days that it holds out: 0, 1 or 2 and more. The hour, only its caudillo
      // knows.
      aguanta:
        isOwner || holds === undefined
          ? undefined
          : Math.min(2, Math.floor(this.siege.clock(now, holds) / DAY)),
      // What was announced and did not begin.
      asalto: waiting.assault || undefined,
      cae: isOwner ? holds : undefined,
      camps: camps
        .filter((c) => !c.trip.thrown || c.owner === player.id)
        .map((c) => this.tent(c, town, { isOwner, player }, now)),
      cerrado: closed,
      city: town.city,
      consigna: isOwner ? this.siege.book.standing(town.id) : undefined,
      cubierto: cover,
      desde: siege.since,
      dueno: this.siege.nameOf(town.owner),
      etapa: siege.stage,
      // What they count for, and what the circle needs.
      fuerza: force,
      hace: need,
      guarnicion: camping && conquest.keepers(town),
      // Only its caudillo knows the number. The others know how it looks.
      lealtad: isOwner ? value : undefined,
      obsequio: camping && conquest.gift(town, player),
      peleando: waiting.feud || fights.isOn(town.id),
      // When another chasqui can try to get through.
      pide: isOwner && closed && quiet > now ? quiet : undefined,
      place: town.name,
      propio: isOwner,
      reparto: shared,
      salen: waiting.relief.length > 0 || undefined,
      tono: rule(505, value),
      town: town.id,
      until: siege.until || undefined,
      x: town.x,
      y: town.y,
    };
  }

  private valueOf(town: Town, now: number) {
    if (town.owner) {
      const { loyalty } = this.m["grow"]({ ...town }, now);
      return loyalty?.value ?? town.mood.value ?? 0;
    }
    return town.mood.value ?? 0;
  }

  private tent(
    camp: Camp,
    town: Town,
    { isOwner, player }: { isOwner: boolean; player: Player },
    now: number
  ) {
    const { hero, id, origin, owner, trip, troops, waits } = camp;
    const isMine = owner === player.id;
    const chief = this.m["player"](owner);
    const each = appetite(troops, trip);
    const world = ((now - camp.at) * this.m["haste"]) / 3_600_000;
    const { forage } = this.siege.book.of(camp.town)?.state ?? { forage: 0 };
    const food = Math.max(0, camp.food - each * world);
    const home = this.m["town"](origin);
    const isParty = isMine || isOwner;
    const inside = this.m["player"](town.owner);
    return {
      afuera: trip.thrown,
      cansancio: fights(this.siege, camp, now),
      espera: waits || undefined,
      faction: chief?.leader.faction,
      hero: hero > 0,
      id,
      loot: isMine
        ? wholeLoad(camp.loot.map(Math.floor), {
            wares: trip.wares?.map(Math.floor),
          })
        : undefined,
      mio: isMine,
      // Offers are between the two of them.
      oferta:
        isParty && trip.deal
          ? {
              dias: trip.deal.days,
              mia: trip.deal.inside === isOwner,
              pago: trip.deal.paid,
              parte: trip.deal.share,
            }
          : undefined,
      // How much may be paid at once, and when or why not.
      pago:
        isParty && inside && chief
          ? this.ransom(camp, inside, chief, now)
          : undefined,
      puede: isParty ? (trip.talks?.[Number(isOwner)] ?? 0) : undefined,
      troops,
      user: chief?.user,
      vicios: isMine
        ? Math.max(home ? vicesOf(home) : 0, vicesIn(trip.wares ?? []))
        : undefined,
      viveres: isMine ? { come: each, campo: forage, food } : undefined,
    };
  }

  /** What somebody agreed on to end a siege, as long as it lasts. */
  deals(player: Player, now: number) {
    const { tributes } = this.m["embassy"];
    return this.siege.book
      .trucesOf(player.id, now)
      .flatMap(({ until, who }) => {
        const other = this.m["player"](who);
        const paid = tributes.between(player.id, who, YIELDED);
        return other
          ? [
              {
                faction: other.leader.faction,
                tributo: paid && {
                  dio: paid.took.map(Math.floor),
                  pago: paid.payer === player.id,
                  parte: paid.share,
                },
                until,
                user: other.user,
              },
            ]
          : [];
      });
  }

  /** Every siege and every town on its own, for the map of whoever sees them:
   * town, stage, whether it is closed, until when, and for a free town the
   * soldiers and the goods that it asks for. */
  marks(player: Player, sees: (x: number, y: number) => boolean) {
    return this.siege.book.list().flatMap((siege) => {
      const town = this.m["town"](siege.town);
      if (!(town && sees(town.x, town.y))) {
        return [];
      }
      const isFree = siege.stage === "libre";
      const camps = this.siege.besiegers(town.id);
      return [
        {
          cerrado: siege.state.closed,
          etapa: siege.stage,
          guarnicion: isFree ? this.siege.conquest.keepers(town) : undefined,
          obsequio: isFree ? this.siege.conquest.gift(town, player) : undefined,
          quienes: camps.map((c) => this.siege.nameOf(c.owner)),
          tropa: camps.reduce((n, c) => n + soldiers(c.troops), 0),
          town: town.id,
          until: siege.until || undefined,
        },
      ];
    });
  }
}

const fights = (siege: Asedio, camp: Camp, now: number) =>
  siege.fights.tiredness(camp, now);
