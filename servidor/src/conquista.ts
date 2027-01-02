// biome-ignore-all lint/complexity/useLiteralKeys: this is a part of the world that lives in its own file, and TypeScript only lets another file name what is private like this.
import { type Army, army } from "./artilleria";
import type { Asedio } from "./asedio";
import { breach, wallsOf } from "./mayores";
import { rule } from "./motor";
import type { Goods, Happening, Mundo, Player, Town } from "./mundo";
import { headcount } from "./poblacion";
import {
  AS_IF,
  CALMED,
  type Camp,
  DECAY,
  EXILE,
  keepers,
  MOVING,
  number,
  PRESENT,
  REMAIN,
  soldiers,
} from "./sitio";

// A town changes hands, or is left with nobody. What hangs from it goes with it
// or stays with whoever lost it, and a caudillo with no towns left is out.

/** Those who work a rich place, among the posts of the map. */
const CREW = 3;
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const nothing = (): Goods => [0, 0, 0, 0, 0];
export const only = (r: number, n: number) =>
  nothing().map((_, k) => (k === r ? n : 0)) as Goods;
const whole = (town: Town) => army([0, 0, 0], town.troops[4]);

export class Conquest {
  private readonly siege: Asedio;
  private readonly m: Mundo;

  constructor(siege: Asedio, m: Mundo) {
    this.siege = siege;
    this.m = m;
  }

  /** Some hours of the work of a town, which its people are given by whoever
   * goes in to rule it. */
  gift(town: Town, player: Player) {
    const { gives } = this.siege.lifted(() => this.m["tilled"](town, player));
    return gives.map((n) => Math.ceil(Math.max(0, n) * number(PRESENT)));
  }

  /** Soldiers that whoever goes in has to leave in it. */
  keepers = (town: Town) => keepers(town.people * this.remain(town));

  /** The part of its people who stay when it changes hands. Those of a town that
   * nobody rules left when it was let go. */
  private readonly remain = ({ city, owner }: Town) =>
    owner || city ? number(REMAIN) : 1;

  /** Somebody goes in, if they can pay for it and have whom to leave. Tells what
   * is missing if they do not. */
  enter(
    town: Town,
    player: Player,
    { origin, troops }: { origin: number; troops: Army },
    now: number
  ): { left?: Army; short?: "obsequio" | "tropa" } {
    const needs = this.keepers(town);
    if (soldiers(troops) < needs) {
      return { short: "tropa" };
    }
    const price = this.gift(town, player);
    const purse = this.m["townsOf"](player.id)
      .sort((a, b) => Number(b.id === origin) - Number(a.id === origin))
      .filter((t) => !this.siege.isBesieged(t.id))
      .map((t) => this.m["settle"](t, now))
      .find((t) => price.every((n, r) => t.res[r] >= n));
    if (!purse) {
      return { short: "obsequio" };
    }
    this.m["pay"](purse, price as Goods);
    this.m["store"](purse);
    // First those who walk: the riders are of more use somewhere else.
    let missing = needs;
    const stay = army([0, 0, 0]);
    for (const k of [0, 1, 2]) {
      stay[k] = Math.min(missing, troops[k]);
      missing -= stay[k];
    }
    this.change(town.id, player, stay, now);
    return { left: troops.map((n, k) => n - stay[k]) as Army };
  }

  /** Nobody went in. An old city goes back to its militia, and the others stay
   * on their own for some days. */
  free(town: Town, foe: string, now: number) {
    const { book } = this.siege;
    this.change(town.id, undefined, army([0, 0, 0]), now, foe);
    if (town.city) {
      book.end(town.id);
      return;
    }
    const until = now + this.siege.days(number(DECAY));
    book.keep({
      due: until,
      since: now,
      stage: "libre",
      state: {
        closed: false,
        cover: 0,
        forage: 0,
        force: 0,
        need: 0,
        place: { host: null, x: town.x, y: town.y },
        told: [],
        worn: 0,
      },
      town: town.id,
      until,
    });
  }

  /** What is left of a place that nobody wanted. */
  ruin(town: Town, now: number) {
    const { m } = this;
    for (const battle of m["battlesAt"](town.id)) {
      m["standEasy"](battle, now);
    }
    m["witness"](town.x, town.y, now);
    m["choices"].ruin({
      at: now,
      name: town.name,
      owner: "",
      x: town.x,
      y: town.y,
    });
    this.siege.book.lose(town.id);
    m["church"].lose(town.id);
    for (const table of ["espera", "herido", "job", "lanza", "mejora"]) {
      m["sql"].exec(`DELETE FROM ${table} WHERE town=?`, town.id);
    }
    m["sql"].exec("DELETE FROM town WHERE id=?", town.id);
    m["crafts"].drop();
    m["wards"].drop();
    m["waiting"].drop();
    m["roots"].clear();
    m["refresh"]();
    m["note"]("sitio:ruina", now);
  }

  /** The caudillo of a town that rose goes back in. */
  giveBack(town: Town, camps: Camp[], now: number) {
    const { m } = this;
    const { book } = this.siege;
    m["settle"](town, now);
    const { siege: _, ...mood } = town.mood;
    town.mood = { ...mood, tended: now, value: number(CALMED) };
    m["store"](town);
    const chief = m["player"](town.owner);
    if (chief && !chief.home && !this.siege.isOut(chief.id)) {
      // He was healing when they lost it, and had no other bed.
      m["storeHero"]({ ...chief, home: town.id }, now);
    }
    book.end(town.id);
    if (!chief) {
      m["rally"](town, now);
      m["store"](town);
    }
    for (const camp of camps.filter((c) => c.trip.thrown)) {
      book.strike(camp.id);
      this.siege.goIn(camp, town, now);
    }
    this.siege.tell(town.owner, now, "volvio", town);
    m["note"]("sitio:recuperado", now);
  }

  // A new owner -------------------------------------------------------------------

  /** A town is of somebody else from now on, or of nobody. */
  private change(
    id: number,
    heir: Player | undefined,
    stay: Army,
    now: number,
    foe = heir?.id ?? ""
  ) {
    const { m } = this;
    const { book } = this.siege;
    const before = m["town"](id) as Town;
    const chief = m["player"](before.owner);
    // Until now each of their towns was one among so many.
    for (const who of [heir, chief]) {
      if (who) {
        m["renamed"](who.id, now);
      }
    }
    const town = m["settle"](m["town"](id) as Town, now);
    if (town.city) {
      m["settleAll"](
        [heir, chief].flatMap((p) => (p ? [p.leader.faction] : [])),
        now
      );
      m["score"].settle(now);
    }
    m["witness"](town.x, town.y, now);
    if (chief) {
      this.part(chief, town, now);
    }
    this.empty(town, chief, now);
    m["church"].inherit(id, heir?.id ?? "", now);
    const joins =
      heir && town.city ? m["joining"](town, heir, chief, now) : [0, 0, 0];
    this.settleNew(town, heir, stay, joins, now);
    if (!town.city) {
      this.takeRoot(town, heir, chief, now);
    }
    book.end(id);
    book.say(id, { aside: false, sally: false });
    book.handover({
      at: now,
      loser: chief?.id ?? null,
      name: town.name,
      town: id,
      winner: heir?.id ?? null,
    });
    m["gains"].clear();
    m["refresh"]();
    m["redirect"](town, now);
    m["overtaken"](town);
    if (heir) {
      this.welcome(heir, town, now);
    }
    if (chief && m["player"](chief.id)) {
      this.mourn(chief, heir, foe, town, now);
    }
  }

  /** What was being done in a town by order of whoever lost it is not done. */
  private empty(town: Town, chief: Player | undefined, now: number) {
    const { m } = this;
    const { id } = town;
    m["leaveUndone"](chief?.id ?? null, town, now);
    m["sql"].exec("DELETE FROM job WHERE town=?", id);
    m["sql"].exec("DELETE FROM happening WHERE kind='trato' AND town=?", id);
    for (const offer of m["rows"]<Happening>(
      "SELECT * FROM happening WHERE kind='oferta' AND level=?",
      id
    )) {
      // What others offered was for whoever ruled it.
      m["expire"](offer, now);
    }
    m["waiting"].forget(id);
    m["smithy"].empty(id);
    m["wards"].empty(id);
    m["crafts"].lose(id);
    m["crossing"].guards.remove(id);
    m["withdraw"](town);
  }

  /** Who is left in it, and what they think of whoever comes. */
  private settleNew(
    town: Town,
    heir: Player | undefined,
    stay: Army,
    joins: number[],
    now: number
  ) {
    // Half of its people do not want to live there any more.
    const part = this.remain(town);
    town.folk = town.folk.map((n) => Math.floor(n * part));
    town.people = headcount(town.folk);
    const guns = heir ? whole(town) : army([0, 0, 0]);
    town.troops = stay.map((n, k) => n + guns[k] + (joins[k] ?? 0)) as Army;
    town.hands = nothing();
    town.riders = 0;
    town.barred = 0;
    town.rest = now;
    town.at = Math.max(town.at, now);
    town.mood = heir
      ? { seized: true, tended: now, value: number(CALMED) }
      : {};
    town.owner = heir?.id ?? null;
    if (!heir) {
      // They look after themselves, and nobody else comes to do it.
      town.troops = army(
        town.city
          ? this.m["garrison"](town.city)
          : [rule(561, town.people), 0, 0]
      );
    }
    this.m["store"](town);
    this.m["holdings"].clear();
  }

  private welcome(heir: Player, { city, id }: Town, now: number) {
    const { m } = this;
    m["note"](city ? "conquista" : "sitio:toma", now);
    if (heir.home === 0 && !this.siege.isOut(heir.id)) {
      m["storeHero"]({ ...heir, home: id }, now);
    }
    if (!city) {
      this.siege.book.admit(heir.id);
    }
  }

  private mourn(
    chief: Player,
    heir: Player | undefined,
    foe: string,
    town: Town,
    now: number
  ) {
    const { m } = this;
    const que = heir ? "perdido" : "suelto";
    // Nobody was outside: it went away by itself.
    const alone = !(heir || foe || town.city) || undefined;
    this.siege.tell(
      chief.id,
      now,
      que,
      town,
      heir ? { user: heir.user } : { alone }
    );
    const isLast = !(town.city || m["townsOf"](chief.id).some((t) => !t.city));
    this.siege.ring(
      chief.id,
      town,
      heir
        ? `${heir.user} se quedó con ${town.name}`
        : `${town.name} ya no es tuyo`,
      isLast
        ? "Era tu último pueblo. Entrá y fundá otro con la misma cuenta."
        : "Tus otros pueblos siguen igual."
    );
    // Nobody was protecting them, whoever has it now.
    m["embassy"].fell(chief.id, now);
    // Whoever is out already leaves the cities, one by one.
    if (isLast) {
      this.expel(chief, foe, town, now);
    }
  }

  /** Everything that whoever lost a town had in it goes to another one of
   * theirs, if there is any. */
  private part(chief: Player, town: Town, now: number) {
    const { m } = this;
    const { book } = this.siege;
    const { id, x, y } = town;
    m["lookBack"](chief.id, [x, y, rule(53, 0, town.levels[8])], now);
    const refuge = m["townsOf"](chief.id).find((t) => t.id !== id);
    for (const guest of m["lent"].in(id)) {
      m["dislodge"](guest, "pueblo", now);
    }
    for (const march of m["heading"](x, y)) {
      if (march.kind === "refuerzo" && march.trip.gift === chief.id) {
        m["turnRound"](march, "pueblo", now);
      }
    }
    if (m["allies"].camped(chief.id, id)) {
      m["partWays"](chief.id, "pueblo", now, town);
    }
    if (sum(m["renown"].camped(chief.id, id))) {
      m["renown"].scatter(chief.id);
    }
    if (refuge) {
      m["tend"](refuge.id, now);
      for (const guest of m["lent"].from(id, chief.id)) {
        m["lent"].keep({ ...guest, origin: refuge.id });
      }
      book.rehome(id, chief.id, refuge.id);
    }
    m["sql"].exec("DELETE FROM convoy WHERE town=?1 OR target=?1", id);
    m["sql"].exec("DELETE FROM pedido WHERE town=?", id);
    m["convoy"] = undefined;
    for (const post of m["postsOf"](chief.id)) {
      if (post.town === id) {
        m["storePost"]({ ...post, town: refuge?.id ?? 0 });
      }
    }
    const { healed, home } = m["player"](chief.id) ?? chief;
    if (home === id) {
      const back = m["player"](chief.id) ?? chief;
      m["storeHero"]({ ...back, healed, home: refuge?.id ?? 0 }, now);
    }
  }

  // Capitals ------------------------------------------------------------------------

  /** The town of somebody that gives everything it can. */
  capitalOf(owner: string) {
    return this.m["townsOf"](owner)
      .filter((t) => !(t.city || this.m["roots"].of(t.id)))
      .sort((a, b) => a.id - b.id)[0];
  }

  /** A town that was taken gives what one more town gives, and already has roots.
   * If whoever lost it has nothing that gives it all, the oldest one does. */
  private takeRoot(
    { id }: Town,
    heir: Player | undefined,
    chief: Player | undefined,
    now: number
  ) {
    const { m } = this;
    m["roots"].pull(id);
    if (chief) {
      this.inherit(chief.id, now);
    }
    const first = heir && this.capitalOf(heir.id);
    if (heir && first && first.id !== id) {
      const rank = m["townsOf"](heir.id).filter((t) => !t.city).length - 1;
      m["roots"].settle(id, first.id, rank);
    }
  }

  private readonly since = (id: number) => this.siege.book.takenAt(id) ?? 0;

  private inherit(owner: string, now: number) {
    const { m } = this;
    if (!this.capitalOf(owner)) {
      const [next] = m["townsOf"](owner)
        .filter((t) => !t.city)
        // The one that has been theirs for longer.
        .sort((a, b) => this.since(a.id) - this.since(b.id) || a.id - b.id);
      if (!next) {
        return;
      }
      m["tend"](next.id, now);
      m["roots"].pull(next.id);
      this.siege.tell(owner, now, "capital", next);
    }
    m["promote"](owner, now);
  }

  /** Somebody moves their capital to the town where they are. */
  moveCapital(player: Player, town: Town, now: number) {
    const { m } = this;
    const { book } = this.siege;
    const refuse = m.refuse;
    const old = this.capitalOf(player.id);
    const root = m["roots"].of(town.id);
    if (!m["isOpen"](now)) {
      refuse("Todavía no se puede mudar la capital en este mundo.");
    }
    if (town.city) {
      refuse("Una ciudad histórica no puede ser tu capital.");
    }
    if (!(old && root)) {
      return refuse("Ese pueblo ya es tu capital.");
    }
    if (root.at) {
      refuse("Ese pueblo todavía está echando raíces.");
    }
    if (player.home !== town.id) {
      refuse("Para mudar la capital, tu caudillo tiene que estar ahí.");
    }
    if (book.of(town.id) || book.of(old.id)) {
      refuse("No se muda la capital con un sitio encima.");
    }
    const next =
      (book.movedAt(player.id) ?? 0) + this.siege.days(number(MOVING));
    if (next > now) {
      refuse(
        `Mudaste la capital hace poco. Podés volver a mudarla en ${this.siege.left(next - now)}.`
      );
    }
    m["renamed"](player.id, now);
    m["roots"].pull(town.id);
    m["roots"].settle(old.id, town.id, root.rank);
    book.move(player.id, now);
    m["note"]("capital", now);
  }

  /** Towns that went from hand to hand between the same people, by name, for
   * the team to look at. */
  swaps() {
    const { nameOf } = this.siege;
    return this.siege.book.swaps().flatMap(({ list, who }) => {
      const between = who.map(nameOf);
      return between.every(Boolean)
        ? [
            {
              between,
              towns: list.map(({ at, name, to }) => ({
                at,
                name,
                winner: nameOf(to),
              })),
            },
          ]
        : [];
    });
  }

  /** When somebody may move their capital again, or 0. */
  movesAt(owner: string, now: number) {
    const at = this.siege.book.movedAt(owner);
    const next = at === undefined ? 0 : at + this.siege.days(number(MOVING));
    return next > now ? next : 0;
  }

  // Out ------------------------------------------------------------------------------

  /** Somebody lost their last town. Nothing of what they had is left but what
   * their faction owes them, and what others had already paid for. */
  private expel(chief: Player, foe: string, lost: Town, now: number) {
    const { m } = this;
    const { book } = this.siege;
    const { id } = chief;
    for (const camp of book.campsOf(id)) {
      this.siege.serve(camp.town, now);
      book.strike(camp.id);
      this.siege.review(camp.town, now);
    }
    for (const battle of m["battlesOf"](id)) {
      // Also when it was an assault, those who defend go back to their places.
      m["standBack"](battle, now);
      if (battle.trip.campo) {
        this.siege.review(battle.trip.campo.town, now);
      }
    }
    for (const guest of m["lent"].of(id)) {
      m["tend"](guest.town, now);
      m["lent"].leave(guest.id);
    }
    for (const march of m["marchesOf"](id)) {
      if (march.kind !== "venta") {
        const { carta } = march.trip;
        if (carta) {
          m["embassy"].lost(id, carta);
        }
        m["untrack"](march.id, now);
      }
    }
    for (const post of m["postsOf"](id)) {
      if (post.kind === CREW) {
        m["dropPost"](post, now);
        continue;
      }
      // It stands for a while with nobody in it, and then it falls.
      const empty = {
        at: now,
        chest: nothing(),
        food: 0,
        refill: 0,
        warned: 0,
      };
      m["ration"]({ ...post, ...empty, town: 0, troops: [0, 0, 0] });
    }
    for (const city of m["townsOf"](id)) {
      this.change(city.id, undefined, army([0, 0, 0]), now);
    }
    m["embassy"].leave(id, now);
    m["partWays"](id, "pueblo", now);
    m["renown"].scatter(id);
    for (const part of [
      m["allies"],
      m["church"],
      m["commerce"],
      m["council"],
      m["peoples"],
      m["renown"],
      m["support"],
      m["veins"],
      m["volunteers"],
      m["choices"],
      m["fortunes"],
      m["crossing"].guards,
    ]) {
      part.forget(id);
    }
    m["sql"].exec("DELETE FROM happening WHERE owner=?", id);
    m["sql"].exec("DELETE FROM convoy WHERE owner=?", id);
    m["convoy"] = undefined;
    m["storeHero"]({ ...chief, healed: 0, home: 0, shield: 0 }, now);
    book.forget(id);
    book.banish(id, foe, lost.x, lost.y, now);
    m["refresh"]();
    this.siege.tell(id, now, "afuera", lost, {
      user: m["player"](foe)?.user,
    });
    m["note"]("sitio:afuera", now);
  }

  /** Since when somebody has no town left, and who took the last one. */
  out(owner: string) {
    const out = this.siege.book.exile(owner);
    return out && { desde: out.at, user: this.siege.nameOf(out.rival) };
  }

  /** Looks for a place where somebody may begin, away from whoever threw them
   * out, if anybody did. */
  farOff<T>(owner: string, look: () => T): T {
    this.m.banned = this.forbidden(owner);
    try {
      return look();
    } finally {
      this.m.banned = undefined;
    }
  }

  /** Places close to whoever threw somebody out, where they may not begin. */
  private forbidden(owner: string) {
    const out = this.siege.book.exile(owner);
    if (!out) {
      return;
    }
    const far = number(EXILE);
    const places = [out, ...this.m["townsOf"](out.rival)];
    return (x: number, y: number) =>
      places.some((p) => Math.hypot(p.x - x, p.y - y) < far);
  }

  /** What a town that was just taken holds out as if it had. */
  holdsAs = () => number(AS_IF);
  /** Soldiers that the works of a town make the circle ask for, as a part more:
   * 0.25 is a quarter more. */
  moreFor = (town: Town) => wallsOf(town);
  /** Whether the walls of a town take a blow of the guns, so that its ditch does
   * not. */
  breaks = (town: Town) => breach(town);
}
