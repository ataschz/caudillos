// biome-ignore-all lint/complexity/useLiteralKeys: this is a part of the world that lives in its own file, and TypeScript only lets another file name what is private like this.

import type { Report } from "../../reglas/partes.js";
import { type Army, army, barrage, kept } from "./artilleria";
import type { Asedio, Task } from "./asedio";
import { portions } from "./auxilio";
import { loaded, vicesIn, vicesOf } from "./generos";
import { shaken } from "./lealtad";
import { type Outcome, rule, type Troops } from "./motor";
import type { Battle, Goods, March, Mundo, Player, Town } from "./mundo";
import { BLOW, type Camp, fresh, number, type Siege, soldiers } from "./sitio";
import {
  add,
  fighters,
  hasInfantry,
  herded,
  less,
  onFootFirst,
  spared,
  within,
  written,
} from "./unidades";

// The battles of a siege. An assault is the usual battle, with all the defences
// of the town, but whoever wins it takes nothing: they go back to their camp.
// The others are fought in the open, between those who camp and somebody who
// comes out of the town, arrives from somewhere else or camps there too.

/** What a battle has to do with a siege. */
export interface Campo {
  /** When it was announced. */
  at?: number;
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

/** What those who camped are told of a battle, and what is left of them. */
interface Told {
  allied?: { away?: unknown; left?: number };
  common: Report;
  guns: number;
  respect?: number;
}

const ONLY_RIDERS =
  "Una ciudad no se asalta solo con caballería, y los lanceros van a caballo. Llevá infantería o cañones, y que no estén cansados.";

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
    return {
      hero: campo?.leads ? 1 : hero,
      troops: campo?.sent ?? troops,
    };
  }

  /** What part of its strength a camp has lost. */
  tiredness(camp: Camp, now: number) {
    const home = this.m["town"](camp.origin);
    return rule(
      556,
      this.siege.clock(camp.since, now),
      Math.max(home ? vicesOf(home) : 0, vicesIn(camp.trip.wares ?? []))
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
    m["worthy"](camp.troops[4], town);
    m["settle"](town, now);
    const sent = fresh(camp.troops, this.tiredness(camp, now));
    if (!soldiers(sent)) {
      refuse("No queda nadie en condiciones de asaltar.");
    }
    if (this.onlyRiders(town, sent, now)) {
      refuse(ONLY_RIDERS);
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
        camp: camp.id,
        hace: "asalto",
        leads: hero && camp.hero > 0,
        sent,
        town: town.id,
      }
    );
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
      troops: less(camp.troops, sent),
    });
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
    if (this.isIdle(battle, now)) {
      m.refuse(
        this.isUnfit(battle, now)
          ? ONLY_RIDERS
          : "Ya no queda a quién enfrentar ahí."
      );
    }
    const camp = campo.sent && this.siege.book.camp(campo.camp);
    if (!camp) {
      return;
    }
    const { leads, sent, ...rest } = campo;
    const { allied, kit, mounts, party } = camp.trip;
    this.siege.feed(camp, now);
    // Some may have gone hungry, or fallen, since it was announced.
    const able = this.able(camp, campo, now);
    const isLed = leads === true && camp.hero > 0;
    battle.troops = within(able, sent ?? []);
    battle.hero = Number(isLed);
    battle.trip = {
      ...battle.trip,
      allied,
      campo: rest,
      hold: m["allies"].ready(battle.owner, allied)?.hold,
      kit,
      mounts,
      party,
    };
    m["sql"].exec(
      "UPDATE battle SET troops=?, hero=?, trip=? WHERE id=?",
      written(battle.troops),
      battle.hero,
      JSON.stringify(battle.trip),
      battle.id
    );
    this.leaveCamp({ ...camp, waits: 0 }, battle.troops, isLed);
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
      written(troops),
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
    const { campo, allied, horses = 0, mounts = 0, party, wares } = battle.trip;
    const camp = this.siege.book.camp(campo?.camp);
    const town = this.m["town"](battle.town);
    const left = add(army(outcome.left, guns), [followers]);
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
      troops: add(camp.troops, left),
    });
    const stood = soldiers(battle.foe) + (battle.trip.militia ?? 0) > 0;
    if (outcome.won && stood) {
      // Whoever saw the last defenders fall has little to hope for.
      this.m["settle"](town, now);
      town.mood = shaken(town.mood, number(BLOW), now, this.m["tempo"]);
      this.m["store"](town);
      this.siege.tell(town.owner, now, "golpe", town, { side: 1 });
      this.siege.tell(attacker.id, now, "golpe", town, { side: 0 });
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
    town.troops = less(town.troops, troops);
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
    const troops = army(spared(fighters(town.troops), party));
    const outside = camps.reduce((n, c) => n + soldiers(c.troops), 0);
    const isReady = this.waiting(town.id).relief.length > 0;
    if (!town.owner || isReady || soldiers(troops) <= outside) {
      return;
    }
    town.troops = less(town.troops, troops);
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
    const waits = campo.camp !== undefined && {
      leads: who.hero > 0,
      sent: who.troops,
    };
    const { allied, food, horses, kit, mounts, mules, party, wares } = trip;
    this.insert(
      {
        ...who,
        ...(waits && { hero: 0, troops: army([]) }),
        foeowner: foes[0]?.owner ?? null,
        play,
        town: 0,
        trip: { allied, food, horses, kit, mounts, mules, party, wares },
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
          `${user} viene con ${soldiers(who.troops)} soldados.`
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
    return this.siege
      .besiegers(town)
      .filter(
        (c) =>
          c.id !== camp &&
          c.owner !== owner &&
          (!foes || foes.includes(c.id)) &&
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
    battle.foe = ready.reduce((all, c) => add(all, fighters(c.troops)), [
      0, 0, 0,
    ] as Troops);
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

  /** An old city is not stormed by cavalry alone: see hasInfantry. It is asked of
   * those who fight, and not of all who camp, since some are too tired. */
  onlyRiders(town: Pick<Town, "city">, troops: number[], now: number) {
    return (
      town.city > 0 &&
      !(troops[4] || hasInfantry(troops, this.m["musters"](now)))
    );
  }

  /** Whether those who were going to storm a city cannot do it any more. */
  private isUnfit({ trip: { campo } }: Battle, now: number) {
    const camp = campo?.sent && this.siege.book.camp(campo.camp);
    const town = campo && this.m["town"](campo.town);
    if (!(camp && town && campo.hace === "asalto")) {
      return false;
    }
    const going = within(this.able(camp, campo, now), campo.sent ?? []);
    return this.onlyRiders(town, going, now);
  }

  /** Nobody is left to fight against, or to do it, so there is no battle. */
  isIdle(battle: Battle, now: number) {
    const {
      owner,
      since,
      trip: { campo },
    } = battle;
    if (since || !campo) {
      return false;
    }
    const { book } = this.siege;
    const camp = book.camp(campo.camp);
    if (campo.sent && !(camp && soldiers(camp.troops) + camp.hero)) {
      return true;
    }
    return campo.hace === "asalto"
      ? book.of(campo.town)?.stage !== "cerco" || this.isUnfit(battle, now)
      : !this.facing(campo, owner).length;
  }

  passBy(battle: Battle, now: number) {
    const { sent, town } = battle.trip.campo as Campo;
    const place = this.isUnfit(battle, now) && this.m["town"](town);
    this.m["sql"].exec("DELETE FROM battle WHERE id=?", battle.id);
    if (place) {
      this.siege.tell(battle.owner, now, "sininfantes", place);
      this.siege.tell(place.owner, now, "sininfantes", place, { side: 1 });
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
    const { camp: id, sent } = battle.trip.campo as Campo;
    const { allied, horses, loot = nothing(), mounts, party } = battle.trip;
    const player = m["player"](battle.owner);
    m["sql"].exec("DELETE FROM battle WHERE id=?", battle.id);
    if (!player || sent) {
      return;
    }
    const camp = this.siege.book.camp(id);
    if (camp) {
      this.siege.book.store(
        this.returned(
          camp,
          battle.troops,
          battle.hero,
          { allied, horses, mounts, party },
          loot
        )
      );
      return;
    }
    m["goHome"](player, battle, battle.troops, loot, now);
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
    const lost = spared(fighters(battle.troops), outcome.left);
    const mine =
      attacker && m["carry"](attacker, battle, lost, outcome.won, now);
    const riders = herded(mine?.saved ?? []);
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
        hurt: mine?.hurt,
        juntan: mine?.loose,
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
      battle.trip.loot = add(battle.trip.loot ?? nothing(), spoils);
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
    const { camps = [] } = battle.trip.campo as Campo;
    const { x, y } = battle;
    const sent = camps.map((c) => fighters(c.troops));
    const alive = portions(sent, outcome.foe);
    let spoils = nothing();
    for (const [n, { id: which, owner }] of camps.entries()) {
      const camp = book.camp(which);
      const chief = m["player"](owner);
      if (!(camp && chief)) {
        continue;
      }
      const fell = spared(sent[n], alive[n]);
      m["tend"](camp.origin, now);
      const { hurt, loose } = m["carry"](
        chief,
        { origin: camp.origin, trip: battle.trip, x, y },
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
        juntan: loose,
        respect: n ? undefined : told.respect,
        side: 1,
        won: !won,
      });
      if (won) {
        spoils = add(spoils, camp.loot.map(Math.floor));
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
    troops: army(spared(fighters(camp.troops), fell), guns),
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
    const { allied, food = 0, horses, mounts, mules, party, wares } = trip;
    const load = {
      allied,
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
    const { allied, horses = 0, mounts, mules = 0, party, wares } = load;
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
        wares: loaded(trip.wares, wares),
      },
      troops: add(camp.troops, left),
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
    const { horses = 0, mounts = 0, mules = 0 } = trip;
    let stay = troops;
    let food = trip.food;
    if (horses + mounts + mules + hero + troops[4] && soldiers(troops) > 1) {
      // Somebody has to take the animals and the guns home.
      const one = army(onFootFirst(troops, 1, m["musters"](now)), troops[4]);
      stay = less(troops, one);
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
