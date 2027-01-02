// biome-ignore-all lint/complexity/useLiteralKeys: this is a part of the world that lives in its own file, and TypeScript only lets another file name what is private like this.

import type { Report } from "../../reglas/partes.js";
import { type Army, army, barrage, kept } from "./artilleria";
import { type Asedio, bears, type Task } from "./asedio";
import { portions } from "./auxilio";
import { loaded, vicesOf } from "./generos";
import { shaken } from "./lealtad";
import { type Outcome, rule, type Troops } from "./motor";
import type { Battle, Goods, March, Mundo, Player, Town } from "./mundo";
import { BLOW, type Camp, fresh, number, type Siege, soldiers } from "./sitio";

// The battles of a siege. An assault is the usual battle, with all the defences
// of the town, but whoever wins it takes nothing: they go back to their camp.
// The others are fought in the open, between those who camp and somebody who
// comes out of the town, arrives from somewhere else or camps there too.

/** Soldiers lent to the camp that attacks, who go with it. They do not leave
 * their place in it, and what they lose is taken out of there afterwards. */
interface Lent {
  id: number;
  owner: string;
  troops: Army;
}
/** What a battle has to do with a siege. */
export interface Campo {
  /** When it was announced. */
  at?: number;
  band?: Lent[];
  /** The camp of whoever attacks, if they come from one. */
  camp?: number;
  /** Those who camp there and defend themselves, once it begins. */
  camps?: { id: number; owner: string; troops: Army }[];
  /** Where whoever attacks comes from. */
  de?: "afuera" | "campamento" | "marcha" | "pueblo";
  errand?: Pick<Task, "enters" | "of">;
  /** Only these camps, and not all of them. */
  foes?: number[];
  hace: "asalto" | "campo";
  /** Whether the caudillo who is in the camp goes too. */
  leads?: boolean;
  /** The army that was getting there. */
  march?: March;
  /** Those of a camp who will go. They do not leave it until it begins, and
   * fight there if somebody comes first. */
  sent?: Army;
  town: number;
}
/** Whether those who besiege a town are to fight each other. */
const isFeud = ({ trip: { campo } }: Battle) => campo?.de === "campamento";

const nothing = (): Goods => [0, 0, 0, 0, 0];
const minus = (n: number) => -n;
/** What an army had with it when it found the circle closed, if anything. */
const bearing = (loot: Goods | undefined) =>
  loot?.some(Boolean) ? loot : undefined;
/** Nobody takes the walls of a city on horseback. */
const storms = (troops: Army) => troops[0] + troops[1] + troops[4] > 0;
const RIDERS =
  "Una ciudad no se asalta solo con caballería. Llevá infantería o cañones.";
const plus = (a: number[], b: number[]) =>
  a.map((n, k) => n + (b[k] ?? 0)) as Army;

/** What those who camped are told of a battle, and what is left of them. */
interface Told {
  allied?: { away?: unknown; left?: number };
  common: Report;
  guns: number;
  respect?: number;
}

export class Assaults {
  private readonly siege: Asedio;
  private readonly m: Mundo;

  constructor(siege: Asedio, m: Mundo) {
    this.siege = siege;
    this.m = m;
  }

  /** Battles of the siege of a town, those that are about to begin too. */
  of(town: number) {
    return this.m["rows"]<Battle>(
      "SELECT * FROM battle WHERE json_extract(trip,'$.campo.town')=?",
      town
    );
  }

  /** Whether they are fighting there at this moment. */
  isOn = (town: number) => this.of(town).some((b) => b.since > 0);

  /** Whoever defends a town always has time to walk in, whatever the others say. */
  isPatient = ({ trip, until }: Battle, now: number) =>
    trip.campo?.hace === "asalto" && until > now;

  /** What was announced in a siege and did not begin. */
  waiting(town: number) {
    const all = this.of(town).filter((b) => !b.since);
    const inField = all.filter((b) => b.trip.campo?.hace === "campo");
    return {
      assault: all.some((b) => b.trip.campo?.hace === "asalto"),
      feud: inField.some(isFeud),
      /** Those inside, or whoever came to help them. */
      relief: inField.filter((b) => !isFeud(b)),
    };
  }

  /** The soldiers and the caudillo of a battle, wherever they are now. */
  cast({ hero, trip: { campo }, troops }: Battle) {
    const { band, leads, sent } = campo ?? {};
    return {
      hero: leads ? 1 : hero,
      troops: sent ? this.joined(sent, band) : troops,
    };
  }

  private readonly joined = (troops: Army, band: Lent[] = []) =>
    band.reduce((n, c) => plus(n, c.troops), troops);

  /** The soldiers of whoever leads a battle. Those who were lent to them go too,
   * but are still counted in their own camps. */
  own({ trip: { campo }, troops }: Pick<Battle, "trip" | "troops">) {
    if (campo?.sent || !campo?.band) {
      return troops;
    }
    const lent = this.joined(army([]), campo.band);
    return troops.map((n, k) => n - (lent[k] ?? 0)) as Army;
  }

  /** Those of a camp who are out fighting, and eat there all the same. */
  outOf({ id, town }: Camp) {
    return this.of(town)
      .filter((b) => b.since > 0 && b.trip.campo?.camp === id)
      .map((b) => ({ trip: b.trip, troops: this.own(b) }));
  }

  /** Those lent to a camp who can go with it. */
  private follows(camp: Camp, now: number): Lent[] {
    return this.siege
      .band(camp)
      .map((c) => ({
        id: c.id,
        owner: c.owner,
        troops: fresh(c.troops, this.tiredness(c, now)),
      }))
      .filter((c) => soldiers(c.troops));
  }

  /** What part of its strength a camp has lost. */
  tiredness(camp: Camp, now: number) {
    return rule(556, this.siege.clock(camp.since, now), this.vices(camp));
  }

  /** The vices that a camp has: those of the town that it came from, or what it
   * took, which is worth there what it is to any town of that land. Whoever was
   * lent also has those of the camp where they are. */
  vices({ origin, town, trip }: Camp): number {
    const home = this.m["town"](origin);
    const place = this.m["town"](town);
    const host = trip.under && this.siege.hostOf(town, trip.under);
    return Math.max(
      home ? vicesOf(home) : 0,
      host ? this.vices(host) : 0,
      place && trip.wares
        ? vicesOf({ wares: { stock: trip.wares }, x: place.x, y: place.y })
        : 0
    );
  }

  // Assault ----------------------------------------------------------------------

  /** A camp goes for the walls. The defence has some time to come and lead. */
  assault(
    player: Player,
    camp: Camp,
    { hero, play }: { hero: boolean; play: boolean },
    now: number
  ) {
    const { m } = this;
    const { book } = this.siege;
    const town = m["town"](camp.town) as Town;
    const refuse = m.refuse;
    if (book.of(camp.town)?.stage !== "cerco") {
      refuse("El pueblo ya se sublevó: no hay a quién asaltar.");
    }
    if (this.isOn(camp.town) || m["fighting"](camp.town)) {
      refuse("Ya hay una batalla en ese lugar. Esperá a que termine.");
    }
    const { assault, feud } = this.waiting(camp.town);
    if (assault || feud) {
      refuse(
        assault
          ? "Ya hay un asalto en marcha contra ese pueblo."
          : "Están por pelear entre los que sitian. Esperá a que termine."
      );
    }
    const band = this.follows(camp, now);
    const all = this.joined(camp.troops, band);
    if (town.city && !storms(all)) {
      refuse(RIDERS);
    }
    m["worthy"](camp.troops[4], town);
    m["settle"](town, now);
    const sent = fresh(camp.troops, this.tiredness(camp, now));
    const many = soldiers(this.joined(sent, band));
    if (!many) {
      refuse("No queda nadie en condiciones de asaltar.");
    }
    this.insert(
      {
        foeowner: town.owner,
        hero: 0,
        origin: camp.origin,
        owner: player.id,
        play,
        town: town.id,
        trip: {},
        troops: army([]),
        until: now + m["patience"](),
      },
      town,
      {
        at: now,
        band,
        camp: camp.id,
        hace: "asalto",
        leads: hero && camp.hero > 0,
        sent,
        town: town.id,
      }
    );
    this.siege.tell(town.owner, now, "asalto", town, { user: player.user });
    for (const { owner } of band) {
      const { user } = player;
      this.siege.tell(owner, now, "asalto", town, { side: 0, user });
    }
    this.siege.ring(
      town.owner,
      town,
      `Asaltan ${town.name}`,
      `${player.user} manda ${many} soldados contra el pueblo.`
    );
    m["note"]("sitio:asalto", now);
  }

  /** Those who go to fight are not in the camp until it is over. */
  private leaveCamp(camp: Camp, sent: Army, leads: boolean) {
    const { allied: _, mounts: __, party: ___, ...trip } = camp.trip;
    this.siege.book.store({
      ...camp,
      hero: leads ? 0 : camp.hero,
      trip,
      troops: plus(
        camp.troops,
        sent.map((n) => -n)
      ),
    });
  }

  /** Who leaves a camp to fight, as it is now. Some may have gone hungry, or
   * home, or fallen, since it was announced. */
  private going(camp: Camp, campo: Campo, now: number) {
    const { band = [], sent } = campo;
    const own = this.able(camp, campo, now).map((n, k) =>
      Math.min(n, sent?.[k] ?? 0)
    ) as Army;
    const ready = this.follows(camp, now);
    const lent = band.flatMap((was) => {
      const is = ready.find((c) => c.id === was.id);
      const troops = was.troops.map((n, k) =>
        Math.min(n, is?.troops[k] ?? 0)
      ) as Army;
      return soldiers(troops) ? [{ ...was, troops }] : [];
    });
    return { lent, own, troops: this.joined(own, lent) };
  }

  /** Whether an assault on a city was left with cavalry alone. */
  private isRidersOnly({ trip: { campo } }: Battle, now: number) {
    const camp = this.siege.book.camp(campo?.camp);
    const isCity = (this.m["town"](campo?.town ?? 0)?.city ?? 0) > 0;
    if (!(campo?.hace === "asalto" && isCity && camp)) {
      return false;
    }
    this.siege.serve(camp.town, now);
    return !storms(this.going(camp, campo, now).troops);
  }

  /** A battle of a siege is about to begin: whoever waited in a camp goes. */
  begin(battle: Battle, now: number) {
    const { m } = this;
    const { campo } = battle.trip;
    if (!campo) {
      return;
    }
    if (this.isOn(campo.town)) {
      m.refuse("Ya hay otra batalla en ese lugar. Esperá a que termine.");
    }
    if (this.isRidersOnly(battle, now)) {
      m.refuse(RIDERS);
    }
    if (this.isIdle(battle, now)) {
      m.refuse("Ya no queda a quién enfrentar ahí.");
    }
    const camp = campo.sent && this.siege.book.camp(campo.camp);
    if (!camp) {
      return;
    }
    const { band: _, leads, sent: __, ...rest } = campo;
    const { allied, kit, mounts, party } = camp.trip;
    this.siege.serve(camp.town, now);
    const isLed = leads === true && camp.hero > 0;
    const { lent, own, troops } = this.going(camp, campo, now);
    battle.troops = troops;
    battle.hero = Number(isLed);
    battle.trip = {
      ...battle.trip,
      allied,
      campo: { ...rest, band: lent.length ? lent : undefined },
      hold: m["allies"].ready(battle.owner, allied)?.hold,
      kit,
      mounts,
      party,
    };
    m["sql"].exec(
      "UPDATE battle SET troops=?, hero=?, trip=? WHERE id=?",
      JSON.stringify(battle.troops),
      battle.hero,
      JSON.stringify(battle.trip),
      battle.id
    );
    this.leaveCamp({ ...camp, waits: 0 }, own, isLed);
  }

  /** What a battle left of whoever led it, without those who were lent. Each one
   * of these has their own dead and wounded, who go back to their own town. */
  partWith(battle: Battle, outcome: Outcome, now: number) {
    const { m } = this;
    const { book } = this.siege;
    const band = battle.trip.campo?.band ?? [];
    if (!band.length) {
      return { alone: { battle, outcome }, lent: [] };
    }
    const own = plus(battle.troops, this.joined(army([]), band).map(minus));
    const [mine, ...others] = portions(
      [own, ...band.map((c) => c.troops)].map((t) => t.slice(0, 3) as Troops),
      outcome.left
    );
    const { x, y } = battle;
    const lent = band.flatMap(({ id, owner, troops }, n) => {
      const fell = others[n].map((v, k) => troops[k] - v);
      const camp = book.camp(id);
      const chief = m["player"](owner);
      if (!(camp && chief)) {
        return [];
      }
      m["tend"](camp.origin, now);
      const place = { origin: camp.origin, x, y };
      const hurt = m["carry"](chief, place, fell, outcome.won, now);
      const next = this.thinned(camp, fell, 0);
      if (soldiers(next.troops)) {
        book.store(next);
      } else {
        // If there is still a caudillo or anything else, it goes home.
        this.siege.dismiss(next, battle, now);
      }
      return [{ hurt, owner }];
    });
    return {
      alone: {
        battle: { ...battle, troops: own },
        outcome: { ...outcome, left: mine },
      },
      lent,
    };
  }

  /** And they are told of it. */
  tellLent(
    lent: { hurt: unknown; owner: string }[],
    common: object,
    won: boolean,
    now: number
  ) {
    for (const { hurt, owner } of lent) {
      this.m["report"](owner, now, {
        ...(common as Report),
        hurt: hurt as Report["hurt"],
        side: 0,
        won,
      });
    }
  }

  /** Those of a camp who can fight. Whoever was thrown out of their town has
   * just come out of their beds. */
  private able(camp: Camp, { de }: Campo, now: number) {
    return de === "afuera"
      ? camp.troops
      : fresh(camp.troops, this.tiredness(camp, now));
  }

  private insert(
    battle: Pick<Battle, "foeowner" | "hero" | "origin" | "owner" | "town"> & {
      play: boolean;
      trip: Battle["trip"];
      troops: Army;
      until: number;
    },
    { x, y }: Town,
    campo: Campo
  ) {
    const { m } = this;
    const { hero, origin, owner, play, town, trip, troops, until } = battle;
    m["sql"].exec(
      "INSERT INTO battle (id,owner,origin,town,x,y,troops,hero,foeowner,foe,foehero,play,foeplay,until,since,post,trip) VALUES (?,?,?,?,?,?,?,?,?,'[0,0,0]',0,?,0,?,0,0,?)",
      crypto.randomUUID(),
      owner,
      origin,
      town,
      x,
      y,
      JSON.stringify(troops),
      hero,
      battle.foeowner,
      Number(play),
      until,
      JSON.stringify({
        ...trip,
        campo,
        // Those of a camp eat there, and not from the town they left.
        food: trip.food ?? (campo.camp ? 0.5 : undefined),
        hold: m["allies"].ready(owner, trip.allied)?.hold,
      })
    );
  }

  /** An assault is over, and those who are left go back to their camp. */
  backToCamp(
    attacker: Player,
    battle: Battle,
    outcome: Outcome,
    { followers, guns }: { followers: number; guns: number },
    now: number
  ) {
    const { campo, allied, horses = 0, mounts = 0, party, wares } = battle.trip;
    const camp = this.siege.book.camp(campo?.camp);
    const town = this.m["town"](battle.town);
    const left = plus(army(outcome.left, guns), [followers]);
    if (!(camp && town)) {
      const hero = Number(outcome.hero);
      this.m["goHome"](attacker, { ...battle, hero }, left, nothing(), now);
      return;
    }
    const { trip } = camp;
    this.siege.book.store({
      ...camp,
      hero: camp.hero + Number(outcome.hero),
      trip: {
        ...trip,
        allied: (trip.allied ?? 0) + (allied ?? 0) || undefined,
        horses: (trip.horses ?? 0) + horses || undefined,
        mounts: (trip.mounts ?? 0) + mounts || undefined,
        party: trip.party || party,
        wares: loaded(trip.wares, wares),
      },
      troops: plus(camp.troops, left),
    });
    const stood = soldiers(battle.foe) + (battle.trip.militia ?? 0) > 0;
    if (outcome.won && stood) {
      // Whoever saw the last defenders fall has little to hope for.
      this.m["settle"](town, now);
      const before = town.mood.value ?? 0;
      town.mood = shaken(town.mood, number(BLOW), now, this.m["tempo"]);
      this.m["store"](town);
      // A siege that has just begun may hold part of it back.
      const fell = Math.round(before - (town.mood.value ?? 0));
      this.siege.tell(town.owner, now, "golpe", town, { fell, side: 1 });
      this.siege.tell(attacker.id, now, "golpe", town, { fell, side: 0 });
      const siege = this.siege.book.of(town.id);
      if (siege) {
        const state = { ...siege.state, stormed: true };
        this.siege.book.keep({ ...siege, state });
      }
    }
    this.hasten(town.id, now);
    this.siege.review(town.id, now);
  }

  // In the open ------------------------------------------------------------------

  /** An army finds a closed circle, or was sent to break it. Only one waits for
   * its caudillo at a time: the others do not put anything off. */
  comeTo(
    player: Player,
    march: March,
    town: Town,
    errand: Pick<Task, "enters" | "of">,
    now: number
  ) {
    const { spoils, wares, ...rest } = march.trip;
    const trip = { ...rest, wares: loaded(wares, spoils) };
    march.trip = trip;
    const { hero, origin, troops } = march;
    const play = march.play > 0 && !this.waiting(town.id).relief.length;
    for (const { owner } of this.siege.besiegers(town.id)) {
      if (owner !== player.id) {
        this.siege.part(player.id, owner, now);
      }
    }
    this.clash(
      { hero, origin, owner: player.id, play, trip, troops },
      town,
      { de: "marcha", errand, hace: "campo", march, town: town.id },
      now
    );
  }

  /** The garrison comes out. Those that were thrown out of the town try again. */
  sally(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { m } = this;
    const { book } = this.siege;
    const siege = book.of(town.id);
    const play = order.play === true;
    if (!(siege && this.siege.besiegers(town.id).length)) {
      return m.refuse("No hay nadie sitiando ese pueblo.");
    }
    if (this.isOn(town.id) || m["fighting"](town.id)) {
      return m.refuse("Ya están peleando. Esperá a que termine la batalla.");
    }
    if (this.waiting(town.id).relief.length) {
      return m.refuse("Ya va tropa contra el cerco. Esperá a que peleen.");
    }
    if (siege.stage === "alzado") {
      const out = book
        .around(town.id)
        .find((c) => c.trip.thrown && c.owner === player.id);
      if (!out) {
        return m.refuse(
          "No te queda tropa afuera de ese pueblo. Mandá un ejército a romper el cerco."
        );
      }
      const { hero, origin, troops } = out;
      this.clash(
        { hero, origin, owner: player.id, play, trip: {}, troops },
        town,
        { camp: out.id, de: "afuera", hace: "campo", town: town.id },
        now
      );
      return;
    }
    m["settle"](town, now);
    const { party, troops } = m["muster"](player, town, order, now);
    const mounts = m["saddled"](town, troops, order.caballos);
    const hero = order.hero === true;
    const allied =
      order.auxiliares === true
        ? m["allies"].camped(player.id, town.id)?.n
        : undefined;
    town.troops = plus(
      town.troops,
      troops.map((n) => -n)
    );
    m["store"](town);
    if (hero) {
      m["storeHero"]({ ...player, home: 0 }, now);
    }
    if (party) {
      m["renown"].leave(player.id);
    }
    if (allied) {
      m["allies"].ride(player.id);
    }
    const kit = m["crafts"].kit(town.id);
    const trip = { allied, kit, mounts, party: party || undefined };
    this.clash(
      {
        hero: Number(hero),
        origin: town.id,
        owner: player.id,
        play,
        trip,
        troops,
      },
      town,
      { de: "pueblo", hace: "campo", town: town.id },
      now
    );
  }

  /** What its caudillo left said: the garrison goes out by itself when there are
   * fewer outside. */
  sallyAlone(town: Town, camps: Camp[], now: number) {
    const { m } = this;
    const party = m["renown"].camped(town.owner, town.id);
    const troops = army(
      [0, 1, 2].map((k) => Math.max(0, town.troops[k] - party[k]))
    );
    const outside = camps.reduce((n, c) => n + soldiers(c.troops), 0);
    const isReady = this.waiting(town.id).relief.length > 0;
    if (!town.owner || isReady || soldiers(troops) <= outside) {
      return;
    }
    town.troops = plus(
      town.troops,
      troops.map((n) => -n)
    );
    m["store"](town);
    this.clash(
      {
        hero: 0,
        origin: town.id,
        owner: town.owner,
        play: false,
        trip: { kit: m["crafts"].kit(town.id) },
        troops,
      },
      town,
      { de: "pueblo", hace: "campo", town: town.id },
      now
    );
  }

  /** Somebody who camps there goes for others who do too. */
  turnOn(camp: Camp, foes: Camp[], town: Town, now: number, play = false) {
    const { hero, origin, owner } = camp;
    const troops = fresh(camp.troops, this.tiredness(camp, now));
    this.clash(
      { hero, origin, owner, play, trip: {}, troops },
      town,
      {
        camp: camp.id,
        de: "campamento",
        foes: foes.map((c) => c.id),
        hace: "campo",
        town: town.id,
      },
      now
    );
  }

  private clash(
    force: Pick<Battle, "hero" | "origin" | "owner" | "troops"> & {
      play: boolean;
      trip: March["trip"];
    },
    { id }: Pick<Town, "id">,
    campo: Campo,
    now: number
  ) {
    const { m } = this;
    const { play, trip, ...who } = force;
    const town = m["town"](id) as Town;
    const foes = this.facing(campo, who.owner);
    const from = this.siege.book.camp(campo.camp);
    const band = from ? this.follows(from, now) : [];
    const waits = from && {
      band: band.length ? band : undefined,
      leads: who.hero > 0,
      sent: who.troops,
    };
    const { allied, dried, food, horses, kit, mounts, mules, party, wares } =
      trip;
    this.insert(
      {
        ...who,
        ...(waits && { hero: 0, troops: army([]) }),
        foeowner: foes[0]?.owner ?? null,
        play,
        town: 0,
        trip: {
          allied,
          dried,
          food,
          horses,
          kit,
          loot: bearing(campo.march?.loot),
          mounts,
          mules,
          party,
          wares,
        },
        until: now + (play ? m["patience"]() : 0),
      },
      town,
      { ...campo, ...waits, at: now }
    );
    if (campo.de === "campamento") {
      this.loosen(town, now);
    }
    const user = this.siege.nameOf(who.owner);
    if (play) {
      for (const owner of new Set(foes.map((c) => c.owner))) {
        this.siege.tell(owner, now, "atacado", town, { user });
        this.siege.ring(
          owner,
          town,
          `Atacan tu campamento en ${town.name}`,
          `${user} viene con ${soldiers(this.joined(who.troops, band))} soldados.`
        );
      }
    }
    m["note"](`sitio:campo:${campo.de}`, now);
  }

  /** While those who besiege fight each other, anybody goes in and out. Whoever
   * comes against them only opens the circle if too few are left afterwards. */
  private loosen(town: Town, now: number) {
    const { book } = this.siege;
    const siege = book.of(town.id);
    if (siege?.stage !== "cerco") {
      return;
    }
    this.m["settle"](town, now);
    if (town.mood.siege) {
      const { siege: held } = town.mood;
      town.mood = { ...town.mood, siege: { ...held, bottom: 0, grip: 0 } };
    }
    this.m["store"](town);
    const state: Siege["state"] = {
      ...siege.state,
      closed: false,
      cover: 0,
      forage: 0,
      paused: siege.state.paused ?? siege.state.closed,
    };
    book.keep({ ...siege, state });
    this.m["stalls"] = undefined;
  }

  /** The camps that somebody is going to find. Nobody fights their own people,
   * nor whoever they made peace with on the way. */
  facing({ camp, foes, town }: Campo, owner: string) {
    const all = this.siege.besiegers(town);
    /** Whoever was lent goes with the camp where they are. */
    const isFoe = ({ id, trip }: Camp) =>
      !foes ||
      foes.includes(id) ||
      all.some((c) => c.owner === trip.under && foes.includes(c.id));
    return all.filter(
      (c) =>
        c.id !== camp &&
        c.owner !== owner &&
        c.trip.under !== owner &&
        isFoe(c) &&
        !this.siege.peace(owner, c.owner)
    );
  }

  /** Those who camp take their places. */
  lineUp(battle: Battle, now: number) {
    const campo = battle.trip.campo as Campo;
    const camps = this.facing(campo, battle.owner);
    const [main] = camps;
    const ready = camps.map((c) => ({
      id: c.id,
      owner: c.owner,
      troops: fresh(c.troops, this.tiredness(c, now)),
    }));
    battle.foe = ready.reduce(
      (n, c) => n.map((v, k) => v + c.troops[k]) as Troops,
      [0, 0, 0] as Troops
    );
    battle.foeowner = main?.owner ?? battle.foeowner;
    battle.foehero = main?.hero ?? 0;
    battle.trip = {
      ...battle.trip,
      campo: { ...campo, camps: ready },
      foeallied: main && this.m["allies"].ready(main.owner, main.trip.allied),
      foekit: main?.trip.kit,
      guns: ready.reduce((n, c) => n + c.troops[4], 0) || undefined,
    };
  }

  /** Nobody is left to fight against, or to do it, so there is no battle. */
  isIdle(battle: Battle, now: number) {
    const { owner, since, trip } = battle;
    const { campo } = trip;
    if (since || !campo) {
      return false;
    }
    const { book } = this.siege;
    const camp = book.camp(campo.camp);
    if (campo.sent && !(camp && soldiers(camp.troops) + camp.hero)) {
      return true;
    }
    return campo.hace === "asalto"
      ? book.of(campo.town)?.stage !== "cerco" || this.isRidersOnly(battle, now)
      : !this.facing(campo, owner).length;
  }

  passBy(battle: Battle, now: number) {
    const { band = [], sent, town } = battle.trip.campo as Campo;
    this.m["sql"].exec("DELETE FROM battle WHERE id=?", battle.id);
    const place = this.m["town"](town);
    if (place && this.isRidersOnly(battle, now)) {
      const all = [battle.owner, place.owner, ...band.map((c) => c.owner)];
      for (const owner of new Set(all)) {
        const side = Number(owner === place.owner);
        const user = this.siege.nameOf(battle.owner);
        this.siege.tell(owner, now, "sinasalto", place, { side, user });
      }
    }
    const player = this.m["player"](battle.owner);
    if (player && !sent) {
      const isFree = !this.siege
        .besiegers(town)
        .some((c) => c.owner !== battle.owner);
      const { hero, troops } = battle;
      this.proceed(player, battle, troops, hero > 0, isFree, now);
      return;
    }
    // Those of a camp never left it.
    this.siege.review(town, now);
  }

  /** There will be no battle, and everybody goes back to where they were. */
  callOff(battle: Battle, now: number) {
    const { m } = this;
    const { camp: id, march, sent, town } = battle.trip.campo as Campo;
    const { allied, horses, loot = nothing(), mounts, party } = battle.trip;
    const player = m["player"](battle.owner);
    this.siege.serve(town, now);
    m["sql"].exec("DELETE FROM battle WHERE id=?", battle.id);
    if (!player || sent) {
      return;
    }
    const own = this.own(battle);
    const camp = this.siege.book.camp(id);
    if (camp) {
      this.siege.book.store(
        this.returned(
          camp,
          own,
          battle.hero,
          { allied, horses, mounts, party },
          loot
        )
      );
      return;
    }
    const trip = { ...march?.trip, ...battle.trip };
    m["goHome"](player, { ...battle, trip }, own, loot, now);
  }

  /** An account is about to go. What is fought over its towns ends there, and
   * its camps are not in anybody's way any more. */
  forget(id: string, towns: number[], now: number) {
    const { m } = this;
    for (const battle of m["rows"]<Battle>(
      "SELECT * FROM battle WHERE owner<>? AND json_extract(trip,'$.campo.town')>0",
      id
    )) {
      const campo = battle.trip.campo as Campo;
      if (towns.includes(campo.town)) {
        this.callOff(battle, now);
      } else if (battle.foeowner === id) {
        // They find whoever is left, or an open way.
        const [next] = this.facing(campo, battle.owner);
        if (campo.camp === undefined) {
          m["sql"].exec(
            "UPDATE battle SET foeowner=?, since=0, until=? WHERE id=?",
            next?.owner ?? null,
            now,
            battle.id
          );
        } else {
          this.callOff(battle, now);
        }
      }
    }
  }

  /** What a camp was about to do, once it leaves. */
  cancel({ id, town }: Camp, now: number) {
    for (const battle of this.of(town)) {
      if (battle.trip.campo?.camp === id && !battle.since) {
        this.callOff(battle, now);
      }
    }
  }

  /** What could not begin because of another battle does not wait any longer.
   * Nor does anything, when there is nobody left to fight against. */
  hasten(town: number, now: number, isOver = false) {
    for (const b of this.of(town)) {
      const isLed = (b.play || b.foeplay) && !isOver;
      if (!(b.since || isLed) && b.until > now) {
        this.m["sql"].exec("UPDATE battle SET until=? WHERE id=?", now, b.id);
      }
    }
  }

  /** A battle in the open is over. */
  finish(battle: Battle, outcome: Outcome, now: number, isLed: boolean) {
    const { m } = this;
    const { book } = this.siege;
    const campo = battle.trip.campo as Campo;
    const attacker = m["player"](battle.owner);
    this.siege.serve(campo.town, now);
    m["sql"].exec("DELETE FROM battle WHERE id=?", battle.id);
    m["tend"](battle.origin, now);
    const fight = m["fight"](battle);
    m["note"](isLed ? "batalla:dirigida" : "batalla:sola", now);
    m["tellBattle"](battle, undefined, outcome.won, now);
    const respect = m["praise"](battle, undefined, outcome, now);
    const { alone, lent } = this.partWith(battle, outcome, now);
    const { left } = alone.outcome;
    const { troops } = alone.battle;
    m["follow"](alone.battle, undefined, alone.outcome, now);
    const guns = barrage(
      { foe: battle.trip.guns ?? 0, sent: battle.troops[4] },
      outcome,
      false
    );
    const [ours, theirs] = kept(guns, outcome.won);
    const lost = troops.slice(0, 3).map((n, k) => n - left[k]);
    const hurt =
      attacker && m["carry"](attacker, battle, lost, outcome.won, now);
    const riders = Math.min(lost[2], hurt?.n ?? 0);
    const horses = m["roundUp"](
      alone.battle,
      undefined,
      alone.outcome,
      { horses: 0, riders },
      now
    );
    const allied = m["muchObliged"](battle, outcome, now);
    const common = {
      ...m["tale"](battle, outcome, fight, undefined),
      allied,
      conquered: false,
      guns,
      loot: nothing(),
      name: attacker?.user,
      place: fight.place,
    };
    if (attacker) {
      m["report"](attacker.id, now, {
        ...common,
        horses: horses[0],
        hurt,
        respect: respect[0],
        side: 0,
        won: outcome.won,
      });
    }
    this.tellLent(lent, common, outcome.won, now);
    const spoils = this.bear(
      battle,
      outcome,
      { allied: allied?.[1], common, guns: theirs, respect: respect[1] },
      now
    );
    if (attacker) {
      battle.trip.loot = plus(battle.trip.loot ?? nothing(), spoils) as never;
      if (battle.hero && !outcome.hero) {
        this.toBed(attacker, battle.origin, now);
      }
      const rest = army(left, ours);
      this.proceed(attacker, battle, rest, outcome.hero, outcome.won, now);
      return;
    }
    if (campo.camp) {
      book.strike(campo.camp);
    }
    this.siege.review(campo.town, now);
  }

  /** What a battle cost to those who camped. The beaten go home, and leave what
   * they had gathered. */
  private bear(battle: Battle, outcome: Outcome, told: Told, now: number) {
    const { m } = this;
    const { won } = outcome;
    const { book } = this.siege;
    const { camps = [] } = battle.trip.campo as Campo;
    const { x, y } = battle;
    const sent = camps.map((c) => c.troops.slice(0, 3) as Troops);
    const alive = portions(sent, outcome.foe);
    let spoils = nothing();
    for (const [n, { id: which, owner }] of camps.entries()) {
      const camp = book.camp(which);
      const chief = m["player"](owner);
      if (!(camp && chief)) {
        continue;
      }
      const fell = sent[n].map((v, k) => Math.max(0, v - alive[n][k]));
      m["tend"](camp.origin, now);
      const hurt = m["carry"](
        chief,
        { origin: camp.origin, x, y },
        fell,
        !won,
        now
      );
      // Those who hold the field have all the guns that are left.
      // And nobody takes those that got there in the meantime.
      const late = Math.max(0, camp.troops[4] - camps[n].troops[4]);
      const next = this.thinned(camp, fell, (n || won ? 0 : told.guns) + late);
      if (camp.trip.party) {
        m["renown"].cut(owner, camp.troops, next.troops);
      }
      if (!n) {
        this.led(next, chief, battle, outcome, told, now);
      }
      m["report"](owner, now, {
        ...told.common,
        hurt,
        respect: n ? undefined : told.respect,
        side: 1,
        won: !won,
      });
      if (won) {
        spoils = plus(spoils, camp.loot.map(Math.floor)) as never;
        const { trip } = battle;
        trip.wares = loaded(trip.wares, next.trip.wares);
        next.trip = { ...next.trip, wares: undefined };
        this.siege.dismiss({ ...next, loot: nothing() }, battle, now);
      } else {
        book.store(next);
      }
    }
    return spoils;
  }

  /** What became of the caudillo and the riders of the first of the camps. */
  private led(
    camp: Camp,
    chief: Player,
    { foehero, trip: { foeallied } }: Battle,
    { foeHero }: Outcome,
    { allied }: Told,
    now: number
  ) {
    if (foehero > 0 && !foeHero) {
      camp.hero = 0;
      this.toBed(chief, camp.origin, now);
    }
    if (camp.trip.allied && foeallied) {
      const late = Math.max(0, camp.trip.allied - foeallied.n);
      const riders = allied?.away ? 0 : (allied?.left ?? 0) + late;
      camp.trip = { ...camp.trip, allied: riders || undefined };
    }
  }

  private readonly thinned = (
    camp: Camp,
    fell: number[],
    guns: number
  ): Camp => ({
    ...camp,
    troops: army(
      fell.map((n, k) => Math.max(0, camp.troops[k] - n)),
      guns
    ),
  });

  /** A caudillo who fell goes home to heal. */
  private toBed(chief: Player, origin: number, now: number) {
    const { m } = this;
    const bed = m["homeFor"](chief, origin)?.id ?? 0;
    const healed = now + m["wound"](bed, now);
    m["storeHero"]({ ...chief, healed, home: bed }, now);
  }

  /** What whoever attacked those outside does once it is over. */
  private proceed(
    player: Player,
    battle: Battle,
    left: Army,
    hasHero: boolean,
    isWon: boolean,
    now: number
  ) {
    const { campo, loot = nothing(), ...trip } = battle.trip;
    const { camp: own, de, town: id } = campo as Campo;
    const {
      allied,
      dried,
      food = 0,
      horses,
      mounts,
      mules,
      party,
      wares,
    } = trip;
    const load = {
      allied,
      dried: food >= 1 ? dried : undefined,
      food: food >= 1 ? food : undefined,
      horses,
      mounts,
      mules,
      party,
      wares,
    };
    const hero = Number(hasHero);
    const camp = this.siege.book.camp(own);
    const town = this.m["town"](id);
    if (!town) {
      // There is nothing left to go back to.
      const back = { ...battle, hero, trip: load };
      this.m["goHome"](player, back, left, loot, now);
      if (camp) {
        this.siege.dismiss(camp, battle, now);
      }
      return;
    }
    const isFree = isWon && !this.siege.besiegers(id).some((c) => c.id !== own);
    if (camp) {
      this.siege.book.store(this.returned(camp, left, hero, load, loot));
    }
    if (isFree && de !== "campamento") {
      // Before anybody else goes in, so that they find it as it is now.
      this.siege.lift(town, "roto", now, true);
    }
    if (camp) {
      this.settleDown(camp.id, de !== "campamento" || isWon, now);
    } else if (soldiers(left) + hero + left[4]) {
      this.goOn(player, battle, { hero, left, load, loot }, isWon, now);
    }
    this.hasten(id, now);
    this.siege.review(id, now);
  }

  /** Those who came from a camp stay in it if they won, and go home if not. Those
   * who were thrown out of the town have no other place, whatever happens. */
  private settleDown(id: number, stays: boolean, now: number) {
    const { book } = this.siege;
    const camp = book.camp(id);
    if (!camp) {
      // The town took them in when the circle was broken.
      return;
    }
    if (!stays) {
      this.siege.dismiss(camp, this.m["town"](camp.town) as Town, now);
    } else if (!(soldiers(camp.troops) + camp.hero)) {
      book.strike(id);
    }
  }

  /** And those who came from the town or from somewhere else go in, or home. */
  private goOn(
    player: Player,
    battle: Battle,
    {
      hero,
      left,
      load,
      loot,
    }: { hero: number; left: Army; load: March["trip"]; loot: Goods },
    isWon: boolean,
    now: number
  ) {
    const { m } = this;
    const { de, errand, march, town: id } = battle.trip.campo as Campo;
    const town = m["town"](id);
    const isHome = town?.owner === player.id;
    const back = {
      ...battle,
      ...march,
      hero,
      loot,
      trip: { ...march?.trip, ...load },
      troops: left,
    } as March;
    const hasOther = m["townsOf"](player.id).some((t) => t.id !== id);
    // Who lives there knows where to get in, one by one.
    const slips = isHome && (de === "pueblo" || !(isWon || hasOther));
    if (town && slips) {
      this.receive(player, back, town, now);
    } else if (town && isWon) {
      this.afterwards(player, back, town, errand ?? {}, now);
    } else {
      this.siege.back(player, { ...back, x: battle.x, y: battle.y }, now);
    }
  }

  private returned(
    camp: Camp,
    left: Army,
    hero: number,
    load: March["trip"],
    loot: Goods
  ): Camp {
    const { party, wares } = load;
    const { trip } = camp;
    // Others may have got there while they fought.
    const both = (k: "allied" | "horses" | "mounts" | "mules") =>
      (trip[k] ?? 0) + (load[k] ?? 0) || undefined;
    return {
      ...camp,
      hero: camp.hero + hero,
      loot: camp.loot.map((n, r) => n + loot[r]),
      trip: {
        ...trip,
        allied: both("allied"),
        horses: both("horses"),
        mounts: both("mounts"),
        mules: both("mules"),
        party: trip.party || party,
        wares: loaded(trip.wares, wares),
      },
      troops: plus(camp.troops, left),
    };
  }

  /** The way is open for an army. */
  afterwards(
    player: Player,
    march: March,
    town: Town,
    { enters, of }: Pick<Task, "enters" | "of">,
    now: number
  ) {
    const { m } = this;
    const host = m["player"](town.owner);
    // They went to help whoever ruled it then.
    const isSame = of === undefined || of === host?.id;
    if (!(enters && host && isSame)) {
      this.siege.back(player, march, now);
      return;
    }
    if (host.id === player.id) {
      this.receive(player, march, town, now);
      return;
    }
    const { hero, trip, troops } = march;
    const { horses = 0, mounts = 0, mules = 0, spoils, wares } = trip;
    let stay = troops;
    let food = trip.food;
    const leaves = horses + mounts + mules + hero + troops[4] > 0;
    if (leaves && soldiers(troops) <= 1) {
      this.siege.back(player, march, now);
      return;
    }
    if (bears(march) && !leaves) {
      // What they took from those who camped goes to their own town by cart.
      m["turnBack"](
        player,
        {
          ...march,
          hero: 0,
          kind: "comercio",
          trip: { wares: loaded(wares, spoils) },
          troops: army([]),
        },
        now
      );
    }
    if (leaves) {
      // Somebody has to take the animals and the guns home.
      const k = [0, 1, 2].find((n) => troops[n]) ?? 0;
      const one = army(
        [0, 1, 2].map((n) => Number(n === k)),
        troops[4]
      );
      stay = troops.map((n, j) => n - one[j]) as Army;
      // Only one group takes the food.
      this.siege.back(
        player,
        {
          ...march,
          troops: one,
          trip: { ...trip, food: trip.offered ? undefined : food },
        },
        now
      );
      if (!trip.offered) {
        food = undefined;
      }
    }
    m["lodge"](
      player,
      {
        ...march,
        hero: 0,
        kind: "refuerzo",
        loot: nothing(),
        name: town.name,
        trip: {
          gift: host.id,
          mud: trip.mud,
          offered: trip.offered,
          food,
          dried: trip.dried,
        },
        troops: stay,
      },
      town,
      now
    );
  }

  /** An army goes into its own town. */
  receive(
    player: Player,
    army: Pick<March, "hero" | "loot" | "trip" | "troops">,
    town: Town,
    now: number
  ) {
    const fresh = this.m["player"](player.id) ?? player;
    this.m["receive"](
      fresh,
      { ...army, kind: "vuelta" } as March,
      this.m["town"](town.id) ?? town,
      now
    );
  }
}
