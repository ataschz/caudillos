import type { Report } from "../../reglas/partes.js";
import { rule } from "./motor";
import type { Place as Known } from "./niebla";
import {
  type Letter,
  most,
  Pacts,
  PROTECTION,
  type Proposal,
  readShare,
  shares,
} from "./pactos";
import type { Host } from "./pueblos";
import {
  levy,
  mostReceived,
  type Ripe,
  type Tribute,
  Tributes,
} from "./tributo";

// What two caudillos do about a pact: to propose it, to answer, to end it and to
// pay for it. Who has one with whom is in pactos.ts, and what is paid in
// tributo.ts. Here is what comes of it in the world.

interface Person {
  id: string;
  leader: { faction: number };
  /** Until when they are under the protection of whoever begins. */
  shield: number;
  user: string;
}
interface Town {
  id: number;
  levels: number[];
  name: string;
  owner: string | null;
  res: number[];
  x: number;
  y: number;
}
/** An army on its way to a place of somebody. */
export interface Danger {
  arrive: number;
  foe: string;
  id: number;
  place: string;
}
export interface World<T extends Town> extends Host {
  /** Pages and outposts have to look again at who is a friend of whom. */
  changed: () => void;
  dangers: (owner: string) => Danger[];
  /** Somebody by the name that everybody knows them by. */
  found: (user: unknown) => Person | undefined;
  /** The towns that somebody sees or remembers. */
  known: (player: Person, now: number) => Known[];
  /** Brings a town up to date. */
  live: (town: T, now: number) => { gives: number[]; rates: number[] };
  /** What the towns of somebody make in an hour. */
  makes: (owner: string) => number;
  /** Whether anything gets into a town. If nobody tells, it does. */
  open?: (town: T) => boolean;
  /** The soldiers that one of them lent to the other go home. */
  part: (a: string, b: string, now: number) => void;
  player: (id: string) => Person | undefined;
  refuse: (text: string) => never;
  report: (owner: string, at: number, data: Report) => void;
  /** Open requests of somebody for goods or soldiers, as their friends see them. */
  requests: (player: Person, owners: string[], now: number) => object[];
  /** A chasqui leaves with a letter. If there is none free, whoever `insists`
   * sends a neighbour, and the rest are refused. */
  ride: (
    player: Person,
    town: T,
    goal: { x: number; y: number },
    letter: Letter,
    now: number,
    insists: boolean
  ) => void;
  space: (town: T) => number[];
  /** Armies that one of them had sent against the other turn round. */
  stand: (a: string, b: string, now: number) => void;
  store: (town: T) => void;
  townsOf: (owner: string) => T[];
}

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const apart = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

export class Embassy<T extends Town> {
  readonly pacts: Pacts;
  readonly tributes: Tributes;
  private readonly world: World<T>;

  constructor(world: World<T>, rush: number) {
    this.world = world;
    this.pacts = new Pacts(world, rush);
    this.tributes = new Tributes(world);
  }

  drop() {
    this.pacts.drop();
    this.tributes.drop();
  }

  private tell(
    owner: string,
    que: string,
    who: string,
    at: number,
    more: object = {}
  ) {
    const user = this.world.player(who)?.user ?? "";
    this.world.report(owner, at, { kind: "alianza", que, user, ...more });
  }

  // Letters ---------------------------------------------------------------------

  order(
    player: Person,
    order: Record<string, unknown>,
    mine: () => T,
    now: number
  ) {
    switch (order.que) {
      case "proponer":
        return this.propose(player, mine(), order, now);
      case "aceptar":
        return this.accept(player, order.id, now);
      case "rechazar":
        return this.decline(player, order.id, now);
      case "denunciar":
        return this.denounce(player, order.user, now);
      default:
        return this.world.refuse("No entendimos qué hacer con ese pacto.");
    }
  }

  private propose(
    player: Person,
    town: T,
    { parte, user }: Record<string, unknown>,
    now: number
  ) {
    const { refuse } = this.world;
    const share = readShare(parte);
    if (share === undefined) {
      return refuse("Elegí qué parte de tu producción ofrecés.");
    }
    const who = this.world.found(user);
    // The same answer whoever it is, or it would tell who is in the country.
    const places = who
      ? this.world.known(player, now).filter((p) => p[6] === who.user)
      : [];
    const [goal] = places
      .map(([, x, y]) => ({ x, y }))
      .sort((a, b) => apart(a, town) - apart(b, town));
    if (!(who && goal)) {
      return refuse(
        "No conocés ningún pueblo de ese caudillo. Mandá a mirar primero."
      );
    }
    if (who.id === player.id) {
      refuse("Ese sos vos.");
    }
    const stop = this.pacts.objection(player, who, now);
    if (stop) {
      refuse(stop);
    }
    const id = this.pacts.propose(player.id, who.id, share, now);
    const letter: Letter = { id, what: "propuesta", who: who.id };
    this.world.ride(player, town, goal, letter, now, false);
  }

  /** It is over once the other one is told. Somebody always rides with it: a
   * pact is never a trap. Whoever knows none of their towns cannot be shown the
   * way to one, so then the news flies and it is over at once. */
  private denounce(player: Person, user: unknown, now: number) {
    const who = this.world.found(user);
    const pact = this.pacts.of(player.id).find((p) => p.who === who?.id);
    if (!(who && pact)) {
      return this.world.refuse("No tenés un pacto con ese caudillo.");
    }
    if (pact.ending) {
      this.world.refuse("Ya sale de camino un chasqui con tu denuncia.");
    }
    const goals = this.world
      .known(player, now)
      .filter((p) => p[6] === who.user)
      .map(([, x, y]) => ({ x, y }));
    const ways = this.world
      .townsOf(player.id)
      .flatMap((town) => goals.map((goal) => ({ goal, town })))
      .sort((a, b) => apart(a.goal, a.town) - apart(b.goal, b.town));
    if (!ways.length) {
      this.finish(player.id, who.id, now);
      return;
    }
    const [{ goal, town }] = ways;
    const letter: Letter = {
      since: pact.since,
      what: "denuncia",
      who: who.id,
    };
    this.pacts.renounce(player.id, pact, true);
    this.world.ride(player, town, goal, letter, now, true);
  }

  /** The pact that a letter says is over, if it is not over already. */
  private ended(from: string, { since, who }: Letter) {
    return this.pacts.of(from).find((p) => p.who === who && p.since === since);
  }

  /** A chasqui got there with a letter. `place` is who rules there now. */
  arrived(from: string, letter: Letter, place: unknown, now: number) {
    const { id, what, who } = letter;
    if (what === "auxilio") {
      return;
    }
    if (what === "denuncia") {
      // When both said it, the first one to get there ends it.
      if (this.ended(from, letter)) {
        this.finish(from, who, now);
      }
      return;
    }
    const offer = id === undefined ? undefined : this.pacts.find(id);
    if (!offer) {
      return;
    }
    if (place !== who || !this.world.player(who)) {
      this.pacts.withdraw(offer.id);
      this.tell(from, "nadie", who, now);
      return;
    }
    const until = this.pacts.deliver(offer.id, now);
    this.tell(who, "propuesta", from, now, {
      parte: offer.share,
      propuesta: offer.id,
      until,
    });
  }

  /** It will not get there: whoever had it was called back. */
  lost(from: string, letter: Letter) {
    if (letter.what === "denuncia") {
      const pact = this.ended(from, letter);
      if (pact) {
        this.pacts.renounce(from, pact, false);
      }
    } else if (letter.id !== undefined) {
      this.pacts.withdraw(letter.id);
    }
  }

  // Answers ---------------------------------------------------------------------

  private open(player: Person, id: unknown): Proposal {
    const found = this.pacts.sentTo(player.id).find((p) => p.id === id);
    return found ?? this.world.refuse("Esa propuesta ya no está.");
  }

  private accept(player: Person, id: unknown, now: number) {
    const { owner, share } = this.open(player, id);
    if (this.pacts.of(player.id).length >= most()) {
      this.world.refuse(
        `Ya tenés ${most()} pactos, que es lo más que se puede.`
      );
    }
    if (this.pacts.of(owner).length >= most()) {
      // Nobody is told how many the other one has.
      this.world.refuse("Este pacto no se puede firmar en este momento.");
    }
    this.pacts.sign(owner, player.id, now);
    if (share > 0) {
      this.tributes.impose(
        {
          payee: player.id,
          payer: owner,
          share,
          until: null,
          why: PROTECTION,
        },
        now
      );
    }
    this.world.stand(owner, player.id, now);
    this.world.changed();
    const terms = { espera: this.waits(owner, now), parte: share };
    this.tell(owner, "firmado", player.id, now, { pago: true, ...terms });
    this.tell(player.id, "firmado", owner, now, terms);
  }

  private decline(player: Person, id: unknown, now: number) {
    const proposal = this.open(player, id);
    this.pacts.refuse(proposal, now);
    this.tell(proposal.owner, "rechazo", player.id, now);
  }

  /** Nobody answered these in time. */
  /** The time comes for a pact to end or for a tribute to be paid. */
  pass(kind: string, now: number) {
    if (kind === "tribute") {
      this.collect(now);
    } else {
      this.lapse(now);
    }
  }
  lapse(now: number) {
    for (const { id, owner, who } of this.pacts.expired(now)) {
      this.pacts.withdraw(id);
      this.tell(owner, "vencida", who, now);
    }
  }

  // The end ---------------------------------------------------------------------

  private undo(a: string, b: string, now: number) {
    this.pacts.end(a, b);
    for (const [payer, payee] of [
      [a, b],
      [b, a],
    ]) {
      this.tributes.lift({ payee, payer, why: PROTECTION });
    }
    this.world.part(a, b, now);
    this.world.changed();
  }

  private finish(from: string, who: string, now: number) {
    this.undo(from, who, now);
    this.tell(who, "denuncia", from, now);
    this.tell(from, "terminado", who, now);
  }

  /** Somebody attacks whoever they have a pact with. It breaks there and then,
   * and everybody will know that they are capable of it. */
  betray(player: Person, foe: Person, now: number) {
    if (!this.pacts.have(player.id, foe.id)) {
      return;
    }
    this.undo(player.id, foe.id, now);
    this.pacts.brand(player.id, now);
    this.tell(foe.id, "traicion", player.id, now);
  }

  /** Another caudillo won an assault on a town of somebody, so nobody was protecting
   * them. They go on having the pact, and pay nothing. */
  fell(owner: string, now: number) {
    for (const { payee, why } of this.tributes.paidBy(owner)) {
      if (why === PROTECTION) {
        this.tributes.lift({ payee, payer: owner, why });
        this.tell(owner, "caida", payee, now, { pago: true });
        this.tell(payee, "caida", owner, now);
      }
    }
  }

  /** Two who besiege the same town agree on the spot, with nobody riding. */
  agree(player: Person, other: Person, now: number) {
    for (const [who, name] of [
      [player.id, "Ya tenés"],
      [other.id, `${other.user} ya tiene`],
    ]) {
      if (this.pacts.of(who).length >= most()) {
        this.world.refuse(
          `${name} ${most()} pactos, que es lo más que se puede.`
        );
      }
    }
    this.pacts.sign(other.id, player.id, now);
    this.world.stand(other.id, player.id, now);
    this.world.changed();
    this.tell(other.id, "firmado", player.id, now, { pago: true });
    this.tell(player.id, "firmado", other.id, now);
  }

  /** Somebody has no towns left. Nothing that they had agreed on goes on, but
   * nobody forgets whom they betrayed. */
  leave(id: string, now: number) {
    for (const { who } of this.pacts.of(id)) {
      this.undo(id, who, now);
      this.tell(who, "terminado", id, now);
    }
    for (const { id: letter } of [
      ...this.pacts.sentBy(id),
      ...this.pacts.sentTo(id),
    ]) {
      this.pacts.withdraw(letter);
    }
    this.tributes.forget(id);
  }

  forget(id: string) {
    this.pacts.forget(id);
    this.tributes.forget(id);
  }

  /** The pacts and tributes that some accounts have with each other, with what
   * was paid, for the team to see who signs with themselves. */
  among(ids: string[]) {
    const some = new Set(ids);
    return ids.flatMap((a) => {
      const signed = new Map(this.pacts.of(a).map((p) => [p.who, p.since]));
      // Whoever gave in to a siege pays without any pact.
      const others = new Set([
        ...signed.keys(),
        ...this.tributes.paidBy(a).map((t) => t.payee),
        ...this.tributes.paidTo(a).map((t) => t.payer),
      ]);
      return [...others]
        .filter((b) => a < b && some.has(b))
        .map((b) => {
          const paid = this.tributes.between(a, b);
          return {
            a,
            b,
            pact: signed.has(b),
            since: signed.get(b) ?? paid?.since ?? 0,
            tribute: paid && {
              payer: paid.payer,
              share: paid.share,
              since: paid.since,
              took: Math.floor(sum(paid.took)),
            },
          };
        });
    });
  }

  /** Whether somebody took on to protect somebody else for a tribute. Nothing
   * makes them keep their word. */
  protects(protector: string, whom: string) {
    return this.tributes
      .paidBy(whom)
      .some((t) => t.payee === protector && t.why === PROTECTION);
  }

  // The tribute -----------------------------------------------------------------

  /** When somebody will begin to pay, if they are still under the protection of
   * whoever begins. */
  private waits(payer: string, now: number) {
    const shield = this.world.player(payer)?.shield ?? 0;
    return shield > now ? shield : undefined;
  }

  /** Which part of what is asked for each caudillo gets, so that all their
   * tributes together do not go over what they may be given. */
  private quotas(all: Ripe[], now: number) {
    const due = new Map<string, { asked: number; hours: number }>();
    for (const { hours, part, payee, payer } of all) {
      const last = due.get(payee) ?? { asked: 0, hours: 0 };
      for (const town of hours ? this.world.townsOf(payer) : []) {
        const { gives, rates } = this.world.live(town, now);
        last.asked += sum(levy({ gives, rates, res: town.res }, part, hours));
      }
      due.set(payee, { ...last, hours: Math.max(hours, last.hours) });
    }
    return new Map(
      [...due].map(([payee, { asked, hours }]) => {
        const most = asked && mostReceived(this.world.makes(payee), hours);
        return [payee, asked > most ? most / asked : 1];
      })
    );
  }

  /** Everything that is due, all at once. What does not fit in the stores of
   * whoever gets it, or is more than they may get, stays with whoever pays.
   * Returns those that ended. */
  collect(now: number): Tribute[] {
    const all = this.tributes.ripe(
      now,
      (payer) => this.world.player(payer)?.shield ?? 0
    );
    const quotas = this.quotas(all, now);
    for (const payer of new Set(all.map((t) => t.payer))) {
      const towns = this.world
        .townsOf(payer)
        .map((town) => ({ town, ...this.world.live(town, now) }));
      for (const tribute of all.filter((t) => t.payer === payer)) {
        const { hours } = tribute;
        const took = [0, 0, 0, 0, 0];
        for (const { gives, rates, town } of towns) {
          const asked = levy(
            { gives, rates, res: town.res },
            tribute.part,
            hours
          );
          const quota = quotas.get(tribute.payee) ?? 1;
          const given = this.receive(
            tribute.payee,
            asked.map((n) => n * quota),
            now
          );
          town.res = town.res.map((v, r) => v - given[r]);
          given.forEach((n, r) => {
            // The next one is paid with what this one left.
            rates[r] -= hours ? n / hours : 0;
            took[r] += n;
          });
          this.world.store(town);
        }
        this.tributes.collected(tribute, took, now);
      }
    }
    const over = all.filter(({ until }) => until !== null && until <= now);
    for (const tribute of over) {
      this.tributes.lift(tribute);
    }
    return over;
  }

  /** It goes to the first town with room where carts can get in. Says how much of
   * it fitted. */
  private receive(owner: string, load: number[], now: number) {
    const given = load.map(() => 0);
    const open = this.world
      .townsOf(owner)
      .filter((t) => this.world.open?.(t) ?? true);
    for (const town of sum(load) > 0 ? open : []) {
      this.world.live(town, now);
      const space = this.world.space(town);
      const part = load.map((n, r) => Math.min(n - given[r], space[r]));
      town.res = town.res.map((v, r) => v + part[r]);
      this.world.store(town);
      part.forEach((n, r) => {
        given[r] += n;
      });
    }
    return given;
  }

  // What is seen ----------------------------------------------------------------

  /** Caudillos with a bigger town than any of theirs, among those they know of.
   * It tells nothing that is not already on their map. */
  private protectors(player: Person, now: number) {
    const towns = this.world.townsOf(player.id);
    const size = (levels: number[]) => sum(levels.slice(0, 10));
    const mine = Math.max(0, ...towns.map((t) => size(t.levels)));
    const best = new Map<
      string,
      { bulk: number; faction: number; far: number }
    >();
    for (const [, x, y, , faction, , user, bulk] of this.world.known(
      player,
      now
    )) {
      const far = Math.min(...towns.map((t) => apart(t, { x, y })));
      const last = best.get(user);
      if (user && user !== player.user && far <= rule(532, 0)) {
        best.set(user, {
          bulk: Math.max(bulk, last?.bulk ?? 0),
          faction,
          far: Math.min(far, last?.far ?? far),
        });
      }
    }
    const friends = new Set(
      this.pacts.of(player.id).map(({ who }) => this.world.player(who)?.user)
    );
    return [...best]
      .filter(([user, { bulk }]) => bulk > mine && !friends.has(user))
      .sort(([, a], [, b]) => b.bulk - a.bulk || a.far - b.far)
      .slice(0, rule(532, 1))
      .map(([user, { bulk, faction, far }]) => ({
        bulk,
        faction,
        far: Math.round(far),
        user,
      }));
  }

  /** Everything about the pacts of somebody, for them and nobody else. */
  view(player: Person, now: number, withProtectors: boolean) {
    const { id } = player;
    const named = (who: string) => {
      const found = this.world.player(who);
      return found && { faction: found.leader.faction, user: found.user };
    };
    const of = this.pacts.of(id);
    return {
      esperan: this.pacts.refusals(id, now).flatMap(({ until, who }) => {
        const person = named(who);
        return person ? [{ until, user: person.user }] : [];
      }),
      mandadas: this.pacts.sentBy(id).flatMap((p) => {
        const person = named(p.who);
        return person
          ? [{ ...person, at: p.at, id: p.id, parte: p.share, until: p.until }]
          : [];
      }),
      partes: shares(),
      pedidos: this.world.requests(
        player,
        of.map(({ who }) => who),
        now
      ),
      // They hear of it at the same time as whoever is attacked.
      peligros: of.flatMap(({ who }) =>
        this.world
          .dangers(who)
          .map((danger) => ({ ...danger, user: named(who)?.user }))
      ),
      protectores: withProtectors ? this.protectors(player, now) : undefined,
      recibidas: this.pacts.sentTo(id).flatMap((p) => {
        const person = named(p.owner);
        return person
          ? [
              {
                ...person,
                espera: p.share ? this.waits(p.owner, now) : undefined,
                id: p.id,
                parte: p.share,
                until: p.until,
              },
            ]
          : [];
      }),
      tope: most(),
      vigentes: of.flatMap(({ ending, since, who }) => {
        const person = named(who);
        const paid = this.tributes.between(id, who, PROTECTION);
        return person
          ? [
              {
                ...person,
                // Only whoever denounced it knows that it is about to end.
                denunciado: ending || undefined,
                since,
                tributo: paid && {
                  dio: paid.took.map(Math.floor),
                  espera: this.waits(paid.payer, now),
                  parte: paid.share,
                  pago: paid.payer === id,
                  since: paid.since,
                },
              },
            ]
          : [];
      }),
    };
  }
}
