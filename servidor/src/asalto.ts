// biome-ignore-all lint/complexity/useLiteralKeys: this is a part of the world that lives in its own file, and TypeScript only lets another file name what is private like this.

import type { Report } from "../../reglas/partes.js";
import { type Army, army, barrage, kept } from "./artilleria";
import type { Asedio, Task } from "./asedio";
import { portions } from "./auxilio";
import { shaken, vicesOf } from "./lealtad";
import { type Outcome, rule, type Troops } from "./motor";
import type { Battle, Goods, March, Mundo, Player, Town } from "./mundo";
import { BLOW, type Camp, fresh, number, type Siege, soldiers } from "./sitio";

// The battles of a siege. An assault is the usual battle, with all the defences
// of the town, but whoever wins it takes nothing: they go back to their camp.
// The others are fought in the open, between those who camp and somebody who
// comes out of the town, arrives from somewhere else or camps there too.

/** What a battle has to do with a siege. */
export interface Campo {
  /** The camp of whoever attacks, if they come from one. */
  camp?: number;
  /** Those who camp there and defend themselves, once it begins. */
  camps?: { id: number; owner: string; troops: Army }[];
  /** Where whoever attacks comes from. */
  de?: "afuera" | "campamento" | "marcha" | "pueblo";
  errand?: Pick<Task, "enters">;
  /** Only these camps, and not all of them. */
  foes?: number[];
  hace: "asalto" | "campo";
  /** The army that was getting there. */
  march?: March;
  town: number;
}

const nothing = (): Goods => [0, 0, 0, 0, 0];
const plus = (a: number[], b: number[]) =>
  a.map((n, k) => n + (b[k] ?? 0)) as Army;

/** What goes with an army that leaves its camp. Loose animals stay there. */
const gear = ({
  trip: { allied, kit, mounts, party },
}: Camp): March["trip"] => ({ allied, kit, mounts, party });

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

  /** What part of its strength a camp has lost. */
  tiredness(camp: Camp, now: number) {
    const home = this.m["town"](camp.origin);
    return rule(
      556,
      this.siege.clock(camp.since, now),
      home ? vicesOf(home) : 0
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
    if (this.siege.isBusy(camp.town) || m["fighting"](camp.town)) {
      refuse("Ya hay una batalla en ese lugar. Esperá a que termine.");
    }
    if (town.city && !(camp.troops[0] + camp.troops[1] + camp.troops[4])) {
      refuse(
        "Una ciudad no se asalta solo con caballería. Llevá infantería o cañones."
      );
    }
    m["worthy"](camp.troops[4], town);
    m["settle"](town, now);
    const sent = fresh(camp.troops, this.tiredness(camp, now));
    if (!soldiers(sent)) {
      refuse("No queda nadie en condiciones de asaltar.");
    }
    const leads = hero && camp.hero > 0;
    const { allied, kit, mounts, party } = camp.trip;
    this.insert(
      {
        foeowner: town.owner,
        hero: Number(leads),
        origin: camp.origin,
        owner: player.id,
        play,
        town: town.id,
        trip: { allied, kit, mounts, party },
        troops: sent,
        until: now + m["patience"](),
      },
      town,
      { camp: camp.id, hace: "asalto", town: town.id }
    );
    this.leaveCamp(camp, sent, leads);
    this.siege.tell(town.owner, now, "asalto", town, { user: player.user });
    this.siege.ring(
      town.owner,
      town,
      `Asaltan ${town.name}`,
      `${player.user} manda ${soldiers(sent)} soldados contra el pueblo.`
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
        // They eat from the camp, and not from the town they left.
        food: trip.food ?? 0.5,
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
    const { campo, allied, horses = 0, mounts = 0, party } = battle.trip;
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
      },
      troops: plus(camp.troops, left),
    });
    const stood = soldiers(battle.foe) + (battle.trip.militia ?? 0) > 0;
    if (outcome.won && stood) {
      // Whoever saw the last defenders fall has little to hope for.
      this.m["settle"](town, now);
      town.mood = shaken(town.mood, number(BLOW), now, this.m["tempo"]);
      this.m["store"](town);
      this.siege.tell(town.owner, now, "golpe", town, { side: 1 });
      this.siege.tell(attacker.id, now, "golpe", town, { side: 0 });
    }
    this.siege.review(town.id, now);
  }

  // In the open ------------------------------------------------------------------

  /** An army finds a closed circle, or was sent to break it. */
  comeTo(
    player: Player,
    march: March,
    town: Town,
    errand: Pick<Task, "enters">,
    now: number
  ) {
    const { hero, origin, play, trip, troops } = march;
    this.clash(
      { hero, origin, owner: player.id, play: play > 0, trip, troops },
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
    if (this.siege.isBusy(town.id) || m["fighting"](town.id)) {
      return m.refuse("Ya están peleando. Esperá a que termine la batalla.");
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
      const trip = gear(out);
      this.leaveCamp(out, troops, hero > 0);
      this.clash(
        { hero, origin, owner: player.id, play, trip, troops },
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
    if (!town.owner || soldiers(troops) <= outside) {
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
    const trip = gear(camp);
    const sent = fresh(camp.troops, this.tiredness(camp, now));
    this.leaveCamp({ ...camp, waits: 0 }, sent, hero > 0);
    this.clash(
      { hero, origin, owner, play, trip, troops: sent },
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
    army: Pick<Battle, "hero" | "origin" | "owner" | "troops"> & {
      play: boolean;
      trip: March["trip"];
    },
    { id }: Pick<Town, "id">,
    campo: Campo,
    now: number
  ) {
    const { m } = this;
    const { play, trip, ...who } = army;
    const town = m["town"](id) as Town;
    const foes = this.facing(campo);
    const { allied, food, horses, kit, mounts, mules, party } = trip;
    this.insert(
      {
        ...who,
        foeowner: foes[0]?.owner ?? null,
        play,
        town: 0,
        trip: { allied, food, horses, kit, mounts, mules, party },
        until: now + (play ? m["patience"]() : 0),
      },
      town,
      campo
    );
    this.loosen(town, now);
    const user = this.siege.nameOf(army.owner);
    if (play) {
      for (const owner of new Set(foes.map((c) => c.owner))) {
        this.siege.tell(owner, now, "atacado", town, { user });
        this.siege.ring(
          owner,
          town,
          `Atacan tu campamento en ${town.name}`,
          `${user} viene con ${soldiers(army.troops)} soldados.`
        );
      }
    }
    m["note"](`sitio:campo:${campo.de}`, now);
  }

  /** While they fight outside, anybody goes in and out. */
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

  /** The camps that somebody is going to find. */
  facing({ camp, foes, town }: Campo) {
    return this.siege
      .besiegers(town)
      .filter((c) => c.id !== camp && (!foes || foes.includes(c.id)));
  }

  /** Those who camp take their places. */
  lineUp(battle: Battle, now: number) {
    const campo = battle.trip.campo as Campo;
    const camps = this.facing(campo);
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

  /** Nobody is left in the camps, so there is no battle. */
  isIdle({ since, trip: { campo } }: Battle) {
    return !since && campo?.hace === "campo" && !this.facing(campo).length;
  }

  passBy(battle: Battle, now: number) {
    this.m["sql"].exec("DELETE FROM battle WHERE id=?", battle.id);
    const player = this.m["player"](battle.owner);
    if (player) {
      this.proceed(player, battle, battle.troops, battle.hero > 0, true, now);
    }
  }

  /** A battle in the open is over. */
  finish(battle: Battle, outcome: Outcome, now: number, isLed: boolean) {
    const { m } = this;
    const { book } = this.siege;
    const campo = battle.trip.campo as Campo;
    const attacker = m["player"](battle.owner);
    m["sql"].exec("DELETE FROM battle WHERE id=?", battle.id);
    m["tend"](battle.origin, now);
    const fight = m["fight"](battle);
    m["note"](isLed ? "batalla:dirigida" : "batalla:sola", now);
    m["tellBattle"](battle, undefined, outcome.won, now);
    const respect = m["praise"](battle, undefined, outcome, now);
    m["follow"](battle, undefined, outcome, now);
    const guns = barrage(
      { foe: battle.trip.guns ?? 0, sent: battle.troops[4] },
      outcome,
      false
    );
    const [ours, theirs] = kept(guns, outcome.won);
    const lost = battle.troops.slice(0, 3).map((n, k) => n - outcome.left[k]);
    const hurt =
      attacker && m["carry"](attacker, battle, lost, outcome.won, now);
    const riders = Math.min(lost[2], hurt?.n ?? 0);
    const horses = m["roundUp"](battle, undefined, outcome, {
      horses: 0,
      riders,
    });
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
      const left = army(outcome.left, ours);
      this.proceed(attacker, battle, left, outcome.hero, outcome.won, now);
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
    const { camps = [], town: id } = battle.trip.campo as Campo;
    const town = m["town"](id) as Town;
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
      const { x, y } = town;
      const hurt = m["carry"](
        chief,
        { origin: camp.origin, x, y },
        fell,
        !won,
        now
      );
      // Those who hold the field have all the guns that are left.
      const next = this.thinned(camp, fell, n || won ? 0 : told.guns);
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
        this.siege.dismiss({ ...next, loot: nothing() }, town, now);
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
    { foehero }: Battle,
    { foeHero }: Outcome,
    { allied }: Told,
    now: number
  ) {
    if (foehero > 0 && !foeHero) {
      camp.hero = 0;
      this.toBed(chief, camp.origin, now);
    }
    if (camp.trip.allied) {
      const riders = allied?.away ? undefined : allied?.left;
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
    const { allied, food = 0, horses, mounts, mules, party } = trip;
    const load = {
      allied,
      food: food >= 1 ? food : undefined,
      horses,
      mounts,
      mules,
      party,
    };
    const hero = Number(hasHero);
    const camp = this.siege.book.camp(own);
    const isFree = isWon && !this.siege.besiegers(id).some((c) => c.id !== own);
    if (camp) {
      this.siege.book.store(this.returned(camp, left, hero, load, loot));
    }
    if (isFree && de !== "campamento") {
      // Before anybody else goes in, so that they find it as it is now.
      this.siege.lift(this.m["town"](id) as Town, "roto", now, true);
    }
    if (camp) {
      this.settleDown(camp.id, de !== "campamento" || isWon, now);
    } else if (soldiers(left) + hero + left[4]) {
      this.goOn(player, battle, { hero, left, load, loot }, isWon, now);
    }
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
    const { allied, horses = 0, mounts, mules = 0, party } = load;
    const { trip } = camp;
    return {
      ...camp,
      hero: camp.hero + hero,
      loot: camp.loot.map((n, r) => n + loot[r]),
      trip: {
        ...trip,
        allied,
        horses: (trip.horses ?? 0) + horses || undefined,
        mounts,
        mules: (trip.mules ?? 0) + mules || undefined,
        party,
      },
      troops: plus(camp.troops, left),
    };
  }

  /** The way is open for an army. */
  afterwards(
    player: Player,
    march: March,
    town: Town,
    { enters }: Pick<Task, "enters">,
    now: number
  ) {
    const { m } = this;
    const host = m["player"](town.owner);
    if (!(enters && host)) {
      this.siege.back(player, march, now);
      return;
    }
    if (host.id === player.id) {
      this.receive(player, march, town, now);
      return;
    }
    const { hero, trip, troops } = march;
    const { horses = 0, mounts = 0, mules = 0 } = trip;
    let stay = troops;
    if (horses + mounts + mules + hero + troops[4] && soldiers(troops) > 1) {
      // Somebody has to take the animals and the guns home.
      const k = [0, 1, 2].find((n) => troops[n]) ?? 0;
      const one = army(
        [0, 1, 2].map((n) => Number(n === k)),
        troops[4]
      );
      stay = troops.map((n, j) => n - one[j]) as Army;
      this.siege.back(player, { ...march, troops: one }, now);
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
          food: trip.food,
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
