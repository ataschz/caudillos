// biome-ignore-all lint/complexity/useLiteralKeys: this is a part of the world that lives in its own file, and TypeScript only lets another file name what is private like this.

import { bale, JERKY } from "../../reglas/generos.js";
import { type Army, army } from "./artilleria";
import { Assaults } from "./asalto";
import { Conquest } from "./conquista";
import { wholeLoad } from "./establo";
import { asJerky, driedFrom, larder, loaded, some, vicesOf } from "./generos";
import { besiege, cheered, freed, seatOf, shaken } from "./lealtad";
import { rule } from "./motor";
import type { Goods, March, Mundo, Player, Town } from "./mundo";
import { Parley } from "./parlamento";
import { appetite, salted } from "./provisiones";
import type { Host } from "./pueblos";
import {
  BREACH,
  BREACHERS,
  type Camp,
  CHEERS,
  LARDER,
  LEAST,
  LOCKED,
  leads,
  number,
  PATIENCE,
  pantry,
  RECENT,
  RISEN,
  SHAKY,
  SHARING,
  type Siege,
  Sieges,
  soldiers,
} from "./sitio";

// Sieges, from when an army camps around a town until somebody goes in or
// everybody leaves. A siege is looked at every time that something happens in it
// and every time that the loyalty of the town may have moved, which is once in
// each hour of the world: `review` is the one that does it. The battles are in
// asalto.ts, what is talked in parlamento.ts, and who keeps the town in
// conquista.ts. What is stored is in sitio.ts and the numbers in
// reglas/sitio.blood. See docs/sitio.md.

const HOUR = 3_600_000;
const MOAT = 33;
const FOOD = 0;
const MARCHING = "ataque";
/** What an army was told to do when it gets to a besieged town: to camp around
 * it, to join the camp of a friend, to fight those who camp there, to take them
 * food, or to go into a town that nobody rules. */
export interface Task {
  /** If others are already there without a pact, fight them. Otherwise it is
   * proposed to them, and `fights` says what to do if they do not want it. */
  attacks?: boolean;
  /** Whether those who break a circle go into the town afterwards. */
  enters?: boolean;
  fights?: boolean;
  hace: "reforzar" | "romper" | "sitiar" | "tomar" | "vianda";
  /** How much food a friend was sent, which counts as help for that day. */
  n?: number;
  /** Who ruled the town that they went to help, or whose camp they feed or
   * join. */
  of?: string;
}
/** Whether some carts, or an army, carry anything that can be taken from them. */
export const bears = ({ loot, trip }: March) =>
  loot.some((n) => n >= 1) ||
  (trip.horses ?? 0) + (trip.mules ?? 0) > 0 ||
  some(trip.wares) ||
  some(trip.spoils);
/** What soldiers may be told to do about a siege. */
const TASKS = new Set<unknown>(["reforzar", "romper", "sitiar", "tomar"]);
/** Those who do not go into a town, or go around whoever is outside. */
const PASSES = new Set(["chasqui", "fundar", "persecucion"]);
/** Soldiers that somebody sent to help defend a town. */
const isHelp = ({ kind, trip, troops }: March) =>
  kind === "refuerzo" && trip.gift !== undefined && soldiers(troops) > 0;
/** Every order of the world, and whether a town with its circle closed still
 * follows it: those that take something or somebody out, or bring it in, do not.
 * A test looks for the ones that are not here, and nobody follows them. */
const ORDERS: Record<string, boolean> = {
  abastecer: false,
  abrircasa: false,
  aceptar: false,
  acopiar: false,
  alcruzarse: true,
  apoyar: false,
  bando: true,
  cabildo: true,
  cambiar: false,
  cancelarobra: true,
  capital: true,
  cerco: true,
  cerrarcasa: true,
  chasqui: false,
  chasquidetenido: true,
  chasquis: true,
  coalicion: true,
  comerciar: false,
  conchabar: true,
  construir: true,
  criar: true,
  cruce: false,
  defender: false,
  desarmar: true,
  desistir: true,
  desviar: true,
  devolver: true,
  elegir: true,
  entrenar: true,
  enviar: false,
  especializar: true,
  estado: true,
  faena: false,
  faenar: true,
  feriar: false,
  fundacion: true,
  gobernar: true,
  iglesia: false,
  lanzas: true,
  leer: true,
  levantar: false,
  licenciar: true,
  marchar: false,
  mayor: true,
  mejorar: true,
  milicia: true,
  negocio: true,
  nombrar: true,
  oficio: true,
  ofrecer: false,
  pactar: true,
  parlamentar: false,
  partida: true,
  pausarmina: true,
  pedir: true,
  perseguir: false,
  piezas: true,
  postura: true,
  pozos: true,
  programar: false,
  pueblo: false,
  quitarobra: true,
  recaudar: false,
  reglas: true,
  retirar: true,
  socorrer: false,
  suspender: true,
  tranquera: true,
  tratar: false,
  vigilar: true,
  visitas: true,
  viveres: false,
  volver: true,
};
const nothing = (): Goods => [0, 0, 0, 0, 0];
/** What a camp takes with it when it leaves. */
const packed = ({ food, trip }: Camp): March["trip"] => {
  const { allied, dried, horses, mounts, mules, party, wares } = trip;
  return { allied, dried, food, horses, mounts, mules, party, wares };
};
/** Some of them, and luck decides about the last one. */
const roughly = (n: number) =>
  Math.floor(n) + Number(Math.random() < n - Math.floor(n));

export class Asedio {
  readonly book: Sieges;
  readonly conquest: Conquest;
  readonly fights: Assaults;
  readonly parley: Parley;
  private readonly m: Mundo;
  private readonly haste: number;
  private readonly rush: number;

  constructor(m: Mundo, host: Host, rush: number) {
    this.m = m;
    this.haste = host.haste;
    this.rush = rush;
    this.book = new Sieges(host);
    this.conquest = new Conquest(this, m);
    this.fights = new Assaults(this, m);
    this.parley = new Parley(this, m);
  }

  drop() {
    this.book.drop();
  }

  due = () => this.book.due();

  // Time --------------------------------------------------------------------------

  /** Milliseconds of so many hours of the clock, whatever the pace of the world. */
  hours = (n: number) => Math.round((n * HOUR) / this.rush);
  days = (n: number) => this.hours(24 * n);
  /** And the hours of the clock between two moments. */
  clock = (from: number, to: number) =>
    (Math.max(0, to - from) * this.rush) / HOUR;
  /** "3 h" or "5 días", to tell how long something takes. */
  left(ms: number) {
    const hours = Math.ceil((ms * this.rush) / HOUR);
    return hours > 48 ? `${Math.ceil(hours / 24)} días` : `${hours} h`;
  }
  private get beat() {
    return HOUR / this.haste;
  }
  private next(now: number) {
    return (Math.floor(now / this.beat) + 1) * this.beat + 1;
  }

  // What the rest of the world asks ------------------------------------------------

  private isLifted = false;
  /** What a town would give with nobody around it. */
  lifted<T>(sum: () => T): T {
    this.isLifted = true;
    try {
      return sum();
    } finally {
      this.isLifted = false;
    }
  }
  /** The part of its work that a town gets to gather. */
  share = (town: number) => (this.isLifted ? 1 : this.book.share(town));
  isShut = (town: number) => this.book.isShut(town);
  isBesieged = (town: number) => {
    const stage = this.book.of(town)?.stage;
    return stage === "cerco" || stage === "alzado";
  };

  /** Armies of a town that camp somewhere. They eat what they took. */
  away = (town: Town) =>
    this.book.from(town.id, town.owner).map(({ trip, troops }) => ({
      trip: {
        allied: trip.allied,
        food: 1,
        horses: trip.horses,
        mounts: trip.mounts,
        mules: trip.mules,
      },
      troops,
    }));

  /** What those who camp see around them. */
  eyes = (owner: string) =>
    this.book.campsOf(owner).flatMap((c): [number, number, number][] => {
      const town = this.m["town"](c.town);
      return town ? [[town.x, town.y, rule(53, 3)]] : [];
    });

  /** Whether the caudillo of somebody is away from every town. */
  isOut = (owner: string) =>
    this.book.campsOf(owner).some((c) => c.hero > 0) ||
    this.m["marchesOf"](owner).some((m) => m.hero > 0) ||
    this.m["battlesOf"](owner).some((b) => b.hero > 0);

  /** Stops an order that a besieged town cannot follow. */
  allow(town: Town, op: unknown) {
    const siege = this.book.of(town.id);
    if (!siege || op === "cerco") {
      return;
    }
    if (siege.stage === "alzado") {
      this.m.refuse(
        `${town.name} se sublevó y no te obedece. Vencé al campamento para recuperarlo.`
      );
    }
    if (siege.state.closed && !ORDERS[String(op)]) {
      this.m.refuse(
        `${town.name} tiene el cerco cerrado: no sale ni entra nada. Para abrirlo hay que salir a pelear.`
      );
    }
  }

  // Notices ------------------------------------------------------------------------

  /** A report about a siege. */
  tell(
    owner: string | null,
    at: number,
    que: string,
    town: Pick<Town, "name" | "x" | "y">,
    more: object = {}
  ) {
    if (owner && this.m["player"](owner)) {
      const { name: place, x, y } = town;
      this.m["report"](owner, at, { kind: "sitio", place, que, x, y, ...more });
    }
  }

  /** And a notice to the phone. */
  ring(owner: string | null, town: Town, title: string, body: string) {
    if (owner) {
      this.m["outbox"].push({
        body,
        kind: "ataque",
        owner,
        tag: `sitio-${town.id}`,
        title,
      });
    }
  }

  nameOf = (id: string | null) => this.m["player"](id)?.user ?? "";

  // Setting out --------------------------------------------------------------------

  /** What an army is told to do about a siege, as the page says it. */
  read(order: Record<string, unknown>): Task | undefined {
    const said = order.sitio as (Partial<Task> & { a?: unknown }) | undefined;
    if (!said || order.kind !== MARCHING) {
      return;
    }
    const { hace } = said;
    if (!(hace && TASKS.has(hace))) {
      return this.m.refuse("No entendimos qué tiene que hacer esa tropa.");
    }
    if (hace === "reforzar") {
      const host = this.m["named"](said.a);
      return host
        ? { hace, of: host.id }
        : this.m.refuse("Elegí a quién le mandás la tropa.");
    }
    return {
      attacks: said.attacks === true,
      enters: said.enters === true,
      fights: said.fights === true,
      hace,
    };
  }

  /** Whether an army may set out for that, as far as its caudillo knows. */
  check(
    player: Player,
    errand: Task,
    {
      betrays,
      extras,
      troops,
      x,
      y,
    }: {
      /** Whether they break a pact to do it. */
      betrays: boolean;
      extras: boolean;
      troops: Army;
      x: number;
      y: number;
    },
    now: number
  ) {
    const { m } = this;
    const town = this.known(player, x, y, now);
    if (errand.hace === "romper") {
      if (errand.enters && town?.owner !== player.id && extras) {
        m.refuse(
          "Para quedarse a defender a otro no van el caudillo, los cañones, los caballos ni los auxiliares."
        );
      }
      if (town) {
        this.challenge(player, town, betrays, now);
      }
      if (player.shield > now && town?.owner !== player.id) {
        m["storeHero"]({ ...player, shield: now }, now);
      }
      errand.of = m["townAt"](x, y)?.owner ?? "";
    } else if (errand.hace === "tomar") {
      this.checkEntry(town, soldiers(troops));
    } else if (errand.hace === "reforzar") {
      this.checkHelp(player, errand.of ?? "", town, extras);
    } else {
      this.checkSite(player, town, troops);
    }
  }

  /** The town where an army is being sent, if somebody sees it now. What is out
   * of sight does not change the answer: it is found out there. */
  private known(player: Player, x: number, y: number, now: number) {
    const { m } = this;
    const known = m["spot"](player, x, y, now);
    const town = known === "live" ? m["townAt"](x, y) : undefined;
    if (!m["isOpen"](now)) {
      m.refuse("Todavía no se puede sitiar a nadie en este mundo.");
    }
    if (m["regions"].isGreat(rule(14, x, y), now)) {
      m.refuse("Es una metrópoli: no se sitia, no se ataca ni se gobierna.");
    }
    if (!(known || rule(14, x, y))) {
      m.refuse("Ahí no ves a nadie. Mandá a mirar antes de atacar.");
    }
    if (known === "live" && !town) {
      m.refuse("Ahí no hay ningún pueblo.");
    }
    return town;
  }

  /** Whether somebody may go to rule a town that nobody does. */
  private checkEntry(town: Town | undefined, men: number) {
    const { m } = this;
    if (town && this.book.of(town.id)?.stage !== "libre") {
      m.refuse("Ese pueblo no está libre.");
    }
    const needs = town ? this.conquest.keepers(town) : 0;
    if (men < needs) {
      m.refuse(
        `Para quedarte con ese pueblo llevá al menos ${needs} soldados.`
      );
    }
  }

  /** Whether somebody may lend soldiers to the camp of a friend. */
  private checkHelp(
    player: Player,
    of: string,
    town: Town | undefined,
    extras: boolean
  ) {
    const { m } = this;
    const user = this.nameOf(of);
    if (!m["embassy"].pacts.have(of, player.id)) {
      m.refuse(
        `Solo se refuerza el campamento de un pactado, y ${user} no lo es.`
      );
    }
    if (extras) {
      m.refuse(
        "A reforzar a otro no van el caudillo, los cañones, los caballos ni los auxiliares."
      );
    }
    if (!town) {
      return;
    }
    const own = this.campOf(town.id, player.id);
    if (own && leads(own)) {
      m.refuse("Ya tenés tu campamento en ese sitio.");
    }
    if (!this.hostOf(town.id, of)) {
      m.refuse(`${user} no está sitiando ese pueblo.`);
    }
  }

  /** Whether an army may go to camp around a town. */
  private checkSite(player: Player, town: Town | undefined, troops: Army) {
    const { m } = this;
    const there = this.campOf(town?.id, player.id);
    const isShort = soldiers(troops) + this.lent(there) < number(LEAST);
    if (isShort && !(there && leads(there))) {
      m.refuse(`Para acampar hacen falta al menos ${number(LEAST)} soldados.`);
    }
    if (town && this.book.of(town.id)?.stage === "libre") {
      m.refuse(
        "Ese pueblo no tiene dueño: se puede atacar o tomar, no sitiar."
      );
    }
  }

  /** Somebody goes for those who besiege a town, and has to be free to fight all
   * of them. */
  private challenge(player: Player, town: Town, betrays: boolean, now: number) {
    const { m } = this;
    const camps = this.besiegers(town.id);
    if (!camps.length) {
      m.refuse("Ahí no hay ningún cerco que romper.");
    }
    if (camps.some((c) => c.owner === player.id)) {
      m.refuse(
        "Vos también sitiás ese pueblo. Para pelear contra otro, hacelo desde el sitio."
      );
    }
    for (const { owner } of camps) {
      const foe = m["player"](owner);
      if (foe) {
        if (betrays) {
          m["embassy"].betray(player, foe, now);
        }
        m["confront"](player, foe, false, now);
      }
    }
  }

  /** What keeps two people from fighting, or nothing. */
  peace(one: string, other: string, now = Date.now()) {
    const [a, b] = [this.m["player"](one), this.m["player"](other)];
    return a && b ? this.m["bond"](a, b, now) : "";
  }

  /** The first of some camps that somebody may not fight. */
  private truceWith(player: Player, camps: Camp[], now: number) {
    return camps.find((c) => this.peace(player.id, c.owner, now));
  }

  /** They got there to fight, and it is somebody they are at peace with. */
  private spare(
    player: Player,
    march: March,
    town: Town,
    camp: Camp,
    now: number
  ) {
    const user = this.nameOf(camp.owner);
    const { troops } = march;
    this.tell(player.id, now, "nopelea", town, { troops, user });
    this.back(player, march, now);
  }

  private readonly campOf = (town: number | undefined, owner: string) =>
    this.book.around(town ?? 0).find((c) => c.owner === owner);
  /** Somebody who besieges a town on their own account. */
  hostOf = (town: number, owner: string | undefined) =>
    this.leaders(town).find((c) => c.owner === owner);
  /** The camp of somebody who feeds their own people there, also while they
   * wait for an answer from the others. */
  private readonly tableOf = (town: number, owner: string) =>
    this.book
      .around(town)
      .find((c) => c.owner === owner && leads(c) && !c.trip.thrown);
  /** Those lent to a camp. */
  band = (camp: Camp) =>
    leads(camp)
      ? this.book.around(camp.town).filter((c) => c.trip.under === camp.owner)
      : [];
  /** Soldiers that somebody has in the camp of a friend. */
  private readonly lent = (camp: Camp | undefined) =>
    camp && !leads(camp) ? soldiers(camp.troops) : 0;

  /** More food for those who are going to stay there, and the mules for it. The
   * caller stores the town. */
  provide(
    town: Town,
    army: { allied?: number; mounts: number; troops: Army },
    load: March["trip"],
    asked: unknown
  ): March["trip"] {
    const { m } = this;
    const hours = asked === undefined ? number(LARDER) : Number(asked);
    if (!(Number.isInteger(hours) && hours >= 0 && hours <= 24 * 14)) {
      return m.refuse("Elegí para cuántas horas llevan comida.");
    }
    if (!hours) {
      return load;
    }
    // They eat by the pace of the world, and a siege goes by the clock.
    const each = (appetite(army.troops, army) * this.haste) / this.rush;
    const extra = Math.ceil(each * hours);
    const food = (load.food ?? 0) + extra;
    // Dried meat weighs less, and it is only for the way.
    const dried = salted(load);
    const weight = food - dried + dried / driedFrom();
    const mules = Math.max(load.mules ?? 0, rule(291, weight, each, hours));
    if (extra > town.res[FOOD]) {
      m.refuse(
        `Para quedarse ${hours} h necesitan ${extra} de alimento más, y en tu galpón hay ${Math.floor(town.res[FOOD])}.`
      );
    }
    const more = mules - (load.mules ?? 0);
    if (more > town.herd.mules) {
      m.refuse(
        `Para llevar esa comida te faltan ${more - town.herd.mules} mulas. Llevá para menos horas.`
      );
    }
    town.herd.mules -= more;
    if (extra) {
      m["pay"](town, [extra, 0, 0, 0, 0]);
    }
    return { ...load, food, light: undefined, mules: mules || undefined };
  }

  // Getting there --------------------------------------------------------------------

  /** Somebody gets to a town that has to do with a siege. Tells whether it was
   * seen to, or it goes on as always. */
  meet(
    player: Player,
    march: March,
    town: Town | undefined,
    now: number
  ): boolean {
    const errand = march.trip.cerco;
    if (errand) {
      this.fulfil(player, march, errand, town, now);
      return true;
    }
    const siege = town && this.book.of(town.id);
    if (!(town && siege) || siege.stage === "libre") {
      return false;
    }
    if (march.kind === MARCHING && this.campOf(town.id, player.id)) {
      this.gather(player, march, town, now);
      return true;
    }
    if (siege.stage === "alzado" && isHelp(march)) {
      // Whoever ruled it does not any more, so there is nobody to help.
      const { troops } = march;
      this.tell(player.id, now, "nopasan", town, { alzado: true, troops });
      this.back(player, march, now);
      return true;
    }
    return !PASSES.has(march.kind) && this.isShut(town.id)
      ? this.bar(player, march, town, siege.stage === "alzado", now)
      : false;
  }

  /** More soldiers of somebody who already has some there. */
  private gather(player: Player, march: March, town: Town, now: number) {
    const of = this.campOf(town.id, player.id)?.trip.under;
    if (of) {
      this.support(player, march, of, town, now);
    } else {
      this.pitch(player, march, { hace: "sitiar" }, town, now);
    }
  }

  /** Soldiers that somebody lends to the camp of a friend. They are still
   * theirs, and eat what there is in that camp. */
  private support(
    player: Player,
    march: March,
    of: string,
    town: Town,
    now: number
  ) {
    const { book } = this;
    const { troops } = march;
    const old = this.campOf(town.id, player.id);
    if (old && leads(old)) {
      this.pitch(player, march, { hace: "sitiar" }, town, now);
      return;
    }
    const isFriend = this.m["embassy"].pacts.have(of, player.id);
    const user = this.nameOf(of);
    if (march.hero || troops[4] || march.trip.mounts || march.trip.allied) {
      // They had set out for something else, and nobody lends these.
      this.tell(player.id, now, "nopresta", town, { troops, user });
      this.back(player, march, now);
      return;
    }
    if (!(this.hostOf(town.id, of) && isFriend)) {
      this.tell(player.id, now, "noesta", town, { troops, user });
      this.back(player, march, now);
      return;
    }
    const reason = this.objection(player, town, now);
    if (reason) {
      const kind = "protegido" as const;
      this.m["report"](player.id, now, { kind, place: town.name, reason });
      this.back(player, march, now);
      return;
    }
    if (town.owner) {
      this.part(player.id, town.owner, now);
    }
    this.serve(town.id, now);
    if (old) {
      const trip = { ...old.trip, under: of };
      this.swell({ ...old, trip }, march, now);
    } else {
      const { dried, food = 0, horses, mules, wares } = march.trip;
      book.pitch({
        at: now,
        food,
        hero: 0,
        loot: march.loot,
        origin: march.origin,
        owner: player.id,
        since: now,
        town: town.id,
        trip: { dried, horses, mules, under: of, wares },
        troops,
        waits: 0,
      });
    }
    this.tell(player.id, now, "refuerzo", town, { side: 0, troops, user });
    this.tell(of, now, "refuerzo", town, {
      side: 1,
      troops,
      user: player.user,
    });
    this.m["note"]("sitio:refuerzo", now);
    this.review(town.id, now);
  }

  /** Somebody gets to a town that nobody goes into. The same as `meet`. */
  private bar(
    player: Player,
    march: March,
    town: Town,
    hasRisen: boolean,
    now: number
  ) {
    const { kind, trip, troops } = march;
    const isOwn = town.owner === player.id;
    const other = isOwn ? this.elsewhere(player, town) : undefined;
    if (kind === MARCHING) {
      this.tell(player.id, now, "nopasan", town, { troops });
      this.back(player, march, now);
      return true;
    }
    if (soldiers(troops) + march.hero && isOwn) {
      if (other && (hasRisen || this.book.standing(town.id).aside)) {
        this.tell(player.id, now, "desviados", town, { to: other.name });
        this.back(player, { ...march, origin: other.id }, now);
      } else {
        this.fights.comeTo(player, march, town, { enters: true }, now);
      }
      return true;
    }
    if (isHelp(march)) {
      return this.breakIn(player, march, town, now);
    }
    if (!isOwn || bears(march)) {
      if (isOwn && this.redirect(player, march, town, now)) {
        return true;
      }
      this.seize(march, town, now);
    }
    // Neighbours who come home find a way in, with nothing on them.
    march.loot = nothing();
    march.trip = {
      ...trip,
      horses: undefined,
      mules: undefined,
      spoils: undefined,
      wares: undefined,
    };
    return !isOwn;
  }

  /** Carts that find a town of their owner closed go on, with all that they
   * carry, to another one that nobody closed: the one they left from, if it is
   * not this one. Tells whether there is any. */
  private redirect(player: Player, march: March, town: Town, now: number) {
    const { crew, horses, mules, spoils, wares } = march.trip;
    const open = this.m["townsOf"](player.id).filter(
      (t) => t.id !== town.id && !this.isShut(t.id)
    );
    const refuge = open.find((t) => t.id === march.origin) ?? open[0];
    if (!refuge) {
      return false;
    }
    const bales = loaded(wares, spoils);
    const loot = wholeLoad(march.loot, { horses, mules, wares: bales });
    this.tell(player.id, now, "desviados", town, { loot, to: refuge.name });
    const there = { ...march, origin: refuge.id };
    if (crew) {
      this.back(player, there, now);
    } else {
      this.m["turnBack"](player, there, now, refuge.id === march.origin);
    }
    return true;
  }

  /** Soldiers that somebody sent to help fight to go in. What was sent in peace
   * does not become a war with a friend, nor does a beginner lose their
   * protection for it. */
  private breakIn(player: Player, march: March, town: Town, now: number) {
    const camps = this.besiegers(town.id);
    const friend = this.truceWith(player, camps, now);
    const other = friend ?? (player.shield > now ? camps[0] : undefined);
    if (other) {
      this.spare(player, march, town, other, now);
    } else {
      const of = town.owner ?? undefined;
      this.fights.comeTo(player, march, town, { enters: true, of }, now);
    }
    return true;
  }

  /** Carts that somebody had sold get to a closed town. */
  stops(march: March, town: Town | undefined, now: number) {
    if (!(town && this.isShut(town.id))) {
      return false;
    }
    this.seize(march, town, now);
    this.m["missed"](march, now);
    return true;
  }

  /** Another town of theirs, which did not rise too. Those that nobody closed
   * come first. */
  private readonly elsewhere = (player: Player, town: Town) =>
    this.m["townsOf"](player.id)
      .filter((t) => t.id !== town.id && !this.hasRisen(t.id))
      .sort((a, b) => Number(this.isShut(a.id)) - Number(this.isShut(b.id)))[0];
  private readonly hasRisen = (town: number) =>
    this.book.of(town)?.stage === "alzado";

  back(player: Player, march: March, now: number) {
    this.m["goHome"](player, march, march.troops, march.loot, now);
  }

  /** What was going to a closed town stays with those outside. */
  private seize(march: March, town: Town, now: number) {
    const [camp] = this.leaders(town.id);
    if (!(camp && bears(march))) {
      return;
    }
    const load = march.loot.map(Math.floor);
    const { horses = 0, mules = 0, spoils, wares } = march.trip;
    const bales = loaded(wares, spoils);
    const [food, ...others] = load;
    this.serve(town.id, now);
    this.book.store({
      ...camp,
      food: camp.food + food,
      loot: camp.loot.map((n, r) => n + (r ? others[r - 1] : 0)),
      trip: {
        ...camp.trip,
        horses: (camp.trip.horses ?? 0) + horses || undefined,
        mules: (camp.trip.mules ?? 0) + mules || undefined,
        wares: loaded(camp.trip.wares, bales),
      },
    });
    const all = wholeLoad(load, { horses, mules, wares: bales });
    this.tell(camp.owner, now, "captura", town, { loot: all });
    for (const who of new Set([march.owner, town.owner])) {
      if (who !== camp.owner) {
        this.tell(who, now, "capturado", town, { loot: all });
      }
    }
    this.m["note"]("sitio:captura", now);
  }

  /** There is no town any more where they went. */
  private nowhere(player: Player, march: March, now: number) {
    const { x, y } = march;
    this.m["report"](player.id, now, { kind: "vacio", x, y });
    if (march.kind === "abasto") {
      this.m["missed"](march, now);
      this.m["turnBack"](player, { ...march, kind: "comercio" }, now);
    } else {
      this.back(player, march, now);
    }
  }

  private fulfil(
    player: Player,
    march: March,
    errand: Task,
    town: Town | undefined,
    now: number
  ) {
    const siege = town && this.book.of(town.id);
    if (!town) {
      this.nowhere(player, march, now);
      return;
    }
    if (errand.hace === "vianda") {
      this.supply(player, march, town, now);
    } else if (errand.hace === "reforzar") {
      this.support(player, march, errand.of ?? "", town, now);
    } else if (errand.hace === "tomar") {
      if (siege?.stage === "libre") {
        this.claim(player, march, town, now);
      } else {
        this.tell(player.id, now, "yatiene", town);
        this.back(player, march, now);
      }
    } else if (errand.hace === "romper") {
      const camps = siege ? this.besiegers(town.id) : [];
      const friend = this.truceWith(player, camps, now);
      if (camps.some((c) => c.owner === player.id)) {
        this.gather(player, march, town, now);
      } else if (friend) {
        this.spare(player, march, town, friend, now);
      } else if (camps.length) {
        this.fights.comeTo(player, march, town, errand, now);
      } else {
        this.tell(player.id, now, "sincerco", town);
        this.fights.afterwards(player, march, town, errand, now);
      }
    } else {
      this.pitch(player, march, errand, town, now);
    }
  }

  /** Food for a camp of theirs, or of the friend it was sent to. Nobody else
   * gets it, as what a friend is given counts for that day when it sets out. */
  private supply(player: Player, march: March, town: Town, now: number) {
    const of = march.trip.cerco?.of;
    const isFriend =
      of !== undefined &&
      this.m["embassy"].pacts.have(of, player.id) &&
      !this.book.truceOf(player.id, town.owner ?? "", now);
    const host = isFriend ? this.tableOf(town.id, of) : undefined;
    const camp = host ?? this.tableOf(town.id, player.id);
    // What does not get to them does not count.
    this.m["missed"](march, now, host ? march.loot[FOOD] : 0);
    if (!camp) {
      this.tell(player.id, now, "nadie", town, { loot: march.loot });
      this.m["turnBack"](player, { ...march, kind: "comercio" }, now);
      return;
    }
    this.serve(town.id, now);
    const [food] = march.loot;
    const trip = { ...camp.trip, told: undefined };
    this.book.store({ ...camp, food: camp.food + food, trip });
    this.tell(camp.owner, now, "vianda", town, { food, user: player.user });
  }

  /** Somebody goes into a town that nobody rules. */
  private claim(player: Player, march: March, town: Town, now: number) {
    if (this.m["reign"].over(now)) {
      const kind = "protegido" as const;
      this.m["report"](player.id, now, {
        kind,
        place: town.name,
        reason: "paz",
      });
      this.back(player, march, now);
      return;
    }
    this.m["settle"](town, now);
    if (this.m["fighting"](town.id)) {
      this.tell(player.id, now, "peleando", town);
      this.back(player, march, now);
      return;
    }
    const { left, short } = this.conquest.enter(town, player, march, now);
    if (!left) {
      this.tell(player.id, now, "falta", town, { short });
      this.back(player, march, now);
      return;
    }
    this.tell(player.id, now, "tomado", town, { free: !town.city });
    this.moveIn(player, { ...march, troops: left }, town, now);
  }

  /** What an army had with it stays in the town that it has just taken. Those
   * who are not in its garrison go home with what they need for the road, and if
   * nobody does, everything stays. */
  private moveIn(
    player: Player,
    rest: Pick<March, "hero" | "loot" | "origin" | "trip"> & {
      troops: Army;
    },
    town: Town,
    now: number
  ) {
    const { hero, loot, trip, troops } = rest;
    const { horses, spoils, wares, ...road } = trip;
    const leaves = soldiers(troops) + hero > 0;
    const here = leaves ? { horses, spoils, wares } : trip;
    const { x, y } = town;
    this.fights.receive(
      player,
      {
        hero: leaves ? 0 : hero,
        loot: nothing(),
        trip: here,
        troops: leaves ? army([]) : troops,
      },
      town,
      now
    );
    // It is theirs also if there is no room for it.
    const found = this.m["town"](town.id) as Town;
    found.res = found.res.map((n, r) => n + loot[r]) as Goods;
    this.m["store"](found);
    if (leaves) {
      const back = { hero, origin: rest.origin, trip: road, x, y };
      this.m["goHome"](player, back, troops, nothing(), now);
    }
  }

  /** Why nobody can camp there, or nothing if they can. */
  private objection(player: Player, town: Town, now: number) {
    const { m } = this;
    if (m["reign"].over(now)) {
      return "paz";
    }
    if (town.owner === player.id) {
      return "propia";
    }
    if (!m["isOpen"](now) || m["regions"].isGreat(town.city, now)) {
      return "metropoli";
    }
    if (!(town.owner || town.city)) {
      return "libre";
    }
    const foe = m["player"](town.owner);
    return foe
      ? this.hindrance(town, player, now) ||
          m["barred"](foe, player, now, town.city > 0)
      : "";
  }

  /** Whether an army may camp there. It is told if not. */
  private welcomes(
    player: Player,
    { troops }: March,
    town: Town,
    there: Camp | undefined,
    now: number
  ) {
    const reason = this.objection(player, town, now);
    if (reason) {
      const kind = "protegido" as const;
      this.m["report"](player.id, now, { kind, place: town.name, reason });
      return false;
    }
    const isShort = soldiers(troops) + this.lent(there) < number(LEAST);
    if (isShort && !(there && leads(there))) {
      this.tell(player.id, now, "pocos", town);
      return false;
    }
    return true;
  }

  /** More soldiers, food and animals for somebody who already camps there, once
   * everybody has eaten. */
  private swell(
    old: Camp,
    { hero, loot, trip: more, troops }: March,
    now: number
  ) {
    // The town that pays them may not be the one they come from.
    this.m["tend"](old.origin, now);
    const { trip } = old;
    const both = (k: "allied" | "horses" | "mounts" | "mules") =>
      (trip[k] ?? 0) + (more[k] ?? 0) || undefined;
    this.book.store({
      ...old,
      food: old.food + (more.food ?? 0),
      hero: old.hero + hero,
      loot: old.loot.map((n, r) => n + loot[r]),
      trip: {
        ...trip,
        allied: both("allied"),
        dried: salted({ ...trip, food: old.food }) + salted(more) || undefined,
        horses: both("horses"),
        mounts: both("mounts"),
        mules: both("mules"),
        party: trip.party || more.party,
        told: undefined,
        wares: loaded(trip.wares, more.wares),
      },
      troops: old.troops.map((n, k) => n + troops[k]) as Army,
    });
  }

  /** Two that are at war have no soldiers in the towns of each other. */
  part(one: string, other: string, now: number) {
    this.m["recallFrom"](one, other, "ataque", now);
    this.m["recallFrom"](other, one, "ataque", now);
  }

  /** An army camps around a town, next to those who were there if they have a
   * pact with all of them. */
  private pitch(
    player: Player,
    march: March,
    errand: Task,
    town: Town,
    now: number
  ) {
    const { book } = this;
    this.serve(town.id, now);
    const old = this.campOf(town.id, player.id);
    if (!this.welcomes(player, march, town, old, now)) {
      this.back(player, march, now);
      return;
    }
    if (town.owner) {
      // Nobody besieges a town from inside.
      this.part(player.id, town.owner, now);
    }
    if (old) {
      // Whoever had lent some may go on with the siege on their own account.
      const { under, ...trip } = old.trip;
      // Until now they ate what their friend had.
      this.swell({ ...old, at: now, trip }, march, now);
      const { troops } = this.book.camp(old.id) as Camp;
      const many = under ? troops : march.troops;
      this.tell(player.id, now, under ? "acampo" : "sumados", town, {
        troops: many,
      });
      this.review(town.id, now);
      return;
    }
    const {
      allied,
      dried,
      food = 0,
      horses,
      kit,
      mounts,
      mules,
      party,
      wares,
    } = march.trip;
    const strangers = this.strangers(town.id, player.id);
    const camp = book.pitch({
      at: now,
      food,
      hero: march.hero,
      loot: march.loot,
      origin: march.origin,
      owner: player.id,
      since: now,
      town: town.id,
      trip: {
        allied,
        dried,
        fights: errand.fights,
        horses,
        kit,
        mounts,
        mules,
        party,
        wares,
      },
      troops: march.troops,
      waits: strangers.length ? now + this.hours(number(PATIENCE)) : 0,
    });
    if (strangers.length) {
      this.arrange(camp, strangers, errand, town, now);
      return;
    }
    this.begin(town, camp, now);
  }

  /** Those who were there first and have no pact with somebody. */
  strangers(town: number, owner: string, camps = this.leaders(town)) {
    const { pacts } = this.m["embassy"];
    return camps.filter(
      (c) => c.owner !== owner && !pacts.have(c.owner, owner)
    );
  }

  /** Somebody finds others there. They fight them, or wait to be accepted. */
  private arrange(
    camp: Camp,
    strangers: Camp[],
    { attacks }: Task,
    town: Town,
    now: number
  ) {
    if (attacks && !this.holdsBack(camp, strangers, now)) {
      this.fights.turnOn(camp, strangers, town, now);
      return;
    }
    const { troops, waits: until } = camp;
    const user = this.nameOf(camp.owner);
    this.tell(camp.owner, now, "espera", town, {
      until,
      user: this.nameOf(strangers[0].owner),
    });
    for (const { owner } of strangers) {
      this.tell(owner, now, "quiere", town, { troops, until, user });
      this.ring(
        owner,
        town,
        `${user} quiere sumarse al sitio de ${town.name}`,
        "Aceptale un pacto o se va. Si no, puede pelear."
      );
    }
    this.review(town.id, now);
  }

  /** Whether somebody may not fight some of those who were there first. */
  private holdsBack({ owner }: Camp, camps: Camp[], now: number) {
    return camps.some((c) => this.peace(owner, c.owner, now));
  }

  /** How loyal a town is when a siege begins. A city without a caudillo goes back
   * to its own little by little, and nobody counts it meanwhile. */
  private calmed({ city, mood, owner }: Town, now: number) {
    const seat = seatOf(city);
    const { tended = now, value = seat } = mood;
    const hours = ((now - tended) * this.haste) / HOUR;
    return owner || value >= seat
      ? value
      : Math.min(seat, value + Math.max(0, hours) * rule(508));
  }

  private begin(town: Town, camp: Camp, now: number) {
    const { book, m } = this;
    if (this.isBesieged(town.id)) {
      this.tell(camp.owner, now, "acampo", town, { troops: camp.troops });
      this.review(town.id, now);
      return;
    }
    m["settle"](town, now);
    const taken = book.takenAt(town.id);
    const isRecent =
      taken !== undefined && now - taken < this.days(number(RECENT));
    const value = this.calmed(town, now);
    const holds = Math.max(
      rule(564, town.city, value),
      isRecent ? this.conquest.holdsAs() : 0
    );
    town.mood = besiege(
      { ...freed(town.mood), value },
      { bottom: rule(555, 0), from: holds, grip: 0 },
      now
    );
    m["store"](town);
    book.keep({
      due: now,
      since: now,
      stage: "cerco",
      state: {
        closed: false,
        cover: 0,
        forage: 0,
        force: 0,
        need: 0,
        place: { host: town.owner, x: town.x, y: town.y },
        told: [50, number(SHAKY)].filter((n) => value <= n),
        worn: 0,
      },
      town: town.id,
      until: 0,
    });
    m["note"]("sitio:empieza", now);
    const user = this.nameOf(camp.owner);
    this.tell(camp.owner, now, "acampo", town, { troops: camp.troops });
    const many = soldiers(camp.troops);
    this.tell(town.owner, now, "sitiado", town, { many, user });
    if (town.owner) {
      this.ring(
        town.owner,
        town,
        `Sitian a ${town.name}`,
        `${user} acampó con ${many} soldados. Pedí ayuda, negociá o salí a pelear.`
      );
      for (const { who } of m["embassy"].pacts.of(town.owner)) {
        const friend = this.nameOf(town.owner);
        this.tell(who, now, "amigo", town, { foe: user, user: friend });
        this.ring(
          who,
          town,
          `Sitian a ${friend} en ${town.name}`,
          `Lo hace ${user}. Podés mandarle tropa o atacar el cerco.`
        );
      }
    }
    this.review(town.id, now);
  }

  // Every hour -----------------------------------------------------------------------

  /** Those who camp against a town on their own account. */
  leaders = (town: number) =>
    this.book
      .around(town)
      .filter((c) => !(c.waits || c.trip.thrown || c.trip.under));
  /** And everybody who does, with the soldiers that their friends lent them. */
  besiegers = (town: number) => {
    const hosts = new Set(this.leaders(town).map((c) => c.owner));
    return this.book
      .around(town)
      .filter(
        ({ owner, trip, waits }) =>
          !(waits || trip.thrown) && hosts.has(trip.under ?? owner)
      );
  };

  /** Food an hour for a camp and for those who were lent to it. */
  appetite = (camp: Camp) =>
    [camp, ...this.band(camp), ...this.fights.outOf(camp)].reduce(
      (n, c) => n + appetite(c.troops, c.trip),
      0
    );

  /** Food an hour that a camp has from the fields: its part, by how many men eat
   * there, of what they give to all of those who besiege the town. */
  gathers({ id, town }: Camp) {
    const tables = this.leaders(town).map((c) => {
      const all = [c, ...this.band(c), ...this.fights.outOf(c)];
      return { id: c.id, men: all.reduce((n, o) => n + soldiers(o.troops), 0) };
    });
    const men = tables.reduce((n, c) => n + c.men, 0);
    const some = tables.find((c) => c.id === id)?.men ?? 0;
    const forage = this.book.of(town)?.state.forage ?? 0;
    return men ? (forage * some) / men : 0;
  }

  /** Everybody around a town eats until now, each camp with its part of what the
   * fields give. It goes before anybody gets there, leaves or falls, so that
   * nobody eats for the hours that they were not there. */
  serve(id: number, now: number) {
    // All the parts first, since those who leave for lack of food change them.
    const tables = this.leaders(id).map((camp) => ({
      camp,
      part: this.gathers(camp),
    }));
    for (const { camp, part } of tables) {
      this.feed(camp, now, part);
    }
    for (const camp of this.book.around(id)) {
      if (leads(camp) && (camp.waits || camp.trip.thrown)) {
        this.feed(camp, now);
      }
    }
  }

  /** What a camp ate since the last time, and those who left for lack of it.
   * Those who were lent eat with it, and keep what they brought for the way
   * home. */
  private feed(camp: Camp, now: number, forage = 0) {
    const world = (Math.max(0, now - camp.at) * this.haste) / HOUR;
    camp.at = Math.max(camp.at, now);
    // What they gather is eaten there, and nobody takes the rest home.
    const each = Math.max(0, this.appetite(camp) - forage);
    const rest = this.unsalt(camp, each * world);
    if (rest < 0 && world > 0) {
      const hungry = (-rest / each) * (this.rush / this.haste);
      for (const one of [camp, ...this.band(camp)]) {
        this.starve(one, hungry, now);
      }
    }
    this.book.store(camp);
  }

  private starve(camp: Camp, hours: number, now: number) {
    this.m["tend"](camp.origin, now);
    const before = camp.troops;
    camp.troops = before.map((n, k) =>
      k < 3 ? roughly(n * (1 - rule(559)) ** hours) : n
    ) as Army;
    if (camp.trip.party) {
      this.m["renown"].cut(camp.owner, before, camp.troops);
    }
    this.book.store(camp);
  }

  /** Takes so much out of the food of a camp, and tells what is left, or what is
   * missing if it is less than nothing. The dried meat that they took from
   * others is opened last. */
  private unsalt(camp: Camp, eaten: number) {
    let rest = camp.food - eaten;
    let { wares } = camp.trip;
    const bales = Math.min(wares?.[JERKY] ?? 0, asJerky(Math.max(0, -rest)));
    if (bales) {
      const opened = bale(JERKY, bales);
      wares = loaded(
        wares,
        opened.map((n) => -n)
      );
      rest += larder({ res: [0], wares: { stock: opened } });
    }
    camp.food = Math.max(0, rest);
    // What is left of the last one is still dried meat.
    const dried = bales ? camp.food : salted({ ...camp.trip, food: camp.food });
    camp.trip = { ...camp.trip, dried: dried || undefined, wares };
    return rest;
  }

  private inside(town: Town) {
    const lent = this.m["lent"].in(town.id).map((g) => soldiers(g.troops));
    const friends = lent.reduce((a, b) => a + b, 0);
    const riders = this.m["allies"].camped(town.owner, town.id)?.n ?? 0;
    return { all: soldiers(town.troops) + friends + riders, friends };
  }

  /** Whether they are fighting in a siege right now. What was only announced
   * keeps nobody from doing anything. */
  isBusy = (town: number) => this.fights.isOn(town);

  /** The town where somebody is going in right now. */
  private closing = 0;
  /** Brings a siege up to date, and does whatever comes of it. */
  review(id: number, now: number) {
    if (id === this.closing) {
      return;
    }
    const { book, m } = this;
    const siege = book.of(id);
    const town = m["town"](id);
    if (!siege) {
      // Somebody was waiting to join others who have left.
      this.settleIn(id, now);
      return;
    }
    if (!town) {
      book.lose(id);
      return;
    }
    if (siege.stage === "libre") {
      if (now >= siege.until && !m["fighting"](id)) {
        this.conquest.ruin(town, now);
      } else {
        book.keep({ ...siege, due: Math.max(siege.until, now + 60_000) });
      }
      return;
    }
    const since = Math.max(siege.since, siege.state.seen ?? siege.since);
    const hours = this.clock(since, now);
    book.keep({ ...siege, due: this.next(now) });
    m["settle"](town, now);
    this.serve(id, now);
    for (const camp of this.leaders(id)) {
      this.warnHungry(camp, town, now);
    }
    if (this.isBusy(id)) {
      // Nobody counts anybody until it is over.
      return;
    }
    m["rally"](town, now);
    this.disband(town, now);
    if (book.of(id)) {
      this.attend(siege, town, hours, now);
    }
  }

  /** What is going on in a siege, once everybody in it is up to date. */
  private attend(siege: Siege, town: Town, hours: number, now: number) {
    const { book } = this;
    const { id } = town;
    const { feud } = this.fights.waiting(id);
    if (feud && siege.stage === "cerco") {
      // The circle is open until those who besiege have settled it.
      siege.state.seen = now;
      return;
    }
    if (!feud) {
      this.expire(town, now);
    }
    const camps = this.besiegers(id);
    if (!book.of(id) || this.isBusy(id)) {
      return;
    }
    if (!camps.length) {
      this.lift(town, "levantado", now);
      return;
    }
    if (siege.stage === "alzado") {
      // What is announced once the time is over does not put it off.
      const isPending = this.fights
        .of(id)
        .some((b) => (b.trip.campo?.at ?? 0) <= siege.until);
      if (!isPending) {
        this.resolve(siege, town, this.leaders(id), now);
      }
      return;
    }
    if (this.fights.waiting(id).feud) {
      // Somebody got tired of waiting for a pact.
      return;
    }
    this.press(siege, town, camps, hours, now);
  }

  private warnHungry(camp: Camp, town: Town, now: number) {
    if (pantry(camp) > 0 || camp.trip.told) {
      return;
    }
    this.book.store({ ...camp, trip: { ...camp.trip, told: true } });
    this.tell(camp.owner, now, "hambre", town);
    for (const { owner } of this.band(camp)) {
      const user = this.nameOf(camp.owner);
      this.tell(owner, now, "hambre", town, { user });
    }
    this.ring(
      camp.owner,
      town,
      `Tu campamento en ${town.name} se quedó sin comida`,
      "La tropa se empieza a ir. Mandales alimento o levantá el sitio."
    );
  }

  /** Why somebody has to leave a siege, or nothing. */
  private hindrance(town: Town, chief: Player, now: number) {
    const { m } = this;
    const foe = m["player"](town.owner);
    // After the last battle of the season nobody takes anything, not even a city
    // that belongs to nobody.
    if (m["reign"].over(now)) {
      return "paz";
    }
    if (foe && this.book.awayUntil(foe.id) > now) {
      return "apartado";
    }
    return foe ? m["bond"](foe, chief, now) : "";
  }

  /** Soldiers that were lent go home once their friend is not there, or is not a
   * friend any more. */
  private release(town: Town, now: number) {
    const { pacts } = this.m["embassy"];
    const all = this.book.around(town.id);
    for (const camp of all) {
      const { under } = camp.trip;
      if (!under) {
        continue;
      }
      const isThere = all.some((c) => c.owner === under && leads(c));
      if (!(isThere && pacts.have(under, camp.owner))) {
        this.tell(camp.owner, now, "devuelta", town, {
          user: this.nameOf(under),
        });
        this.dismiss(camp, town, now);
      } else if (!soldiers(camp.troops)) {
        this.book.strike(camp.id);
      }
    }
  }

  /** Those who may not be there any more, or are too few, go home. */
  private disband(town: Town, now: number) {
    const { m } = this;
    this.release(town, now);
    for (const camp of this.book.around(town.id)) {
      const chief = m["player"](camp.owner);
      if (!chief) {
        this.book.strike(camp.id);
      } else if (!camp.trip.thrown) {
        const bond = this.hindrance(town, chief, now);
        if (bond) {
          this.tell(camp.owner, now, "bond", town, { reason: bond });
          this.dismiss(camp, town, now);
        }
      }
    }
    this.release(town, now);
    const camps = this.besiegers(town.id);
    const men = camps.reduce((n, c) => n + soldiers(c.troops), 0);
    if (camps.length && men < number(LEAST)) {
      for (const camp of camps) {
        this.tell(camp.owner, now, "deshecho", town);
        this.dismiss(camp, town, now);
      }
    }
  }

  /** Whoever waited for a pact gets tired of it. And those whose pact ended have
   * to agree again. */
  private expire(town: Town, now: number) {
    const camps = this.leaders(town.id);
    for (const [n, camp] of camps.entries()) {
      if (this.strangers(town.id, camp.owner, camps.slice(0, n)).length) {
        const waits = now + this.hours(number(PATIENCE));
        this.book.store({ ...camp, waits });
      }
    }
    for (const camp of this.book.around(town.id)) {
      if (!camp.waits) {
        continue;
      }
      const strangers = this.strangers(town.id, camp.owner);
      if (!strangers.length) {
        this.join(camp, town, now);
      } else if (camp.waits <= now) {
        if (camp.trip.fights && !this.holdsBack(camp, strangers, now)) {
          this.fights.turnOn({ ...camp, waits: 0 }, strangers, town, now);
          return;
        }
        this.tell(camp.owner, now, "negado", town);
        this.dismiss(camp, town, now);
      }
    }
  }

  private join(camp: Camp, town: Town, now: number) {
    this.book.store({ ...camp, waits: 0 });
    this.tell(camp.owner, now, "acampo", town, { troops: camp.troops });
  }

  /** Nobody is around a town but some who were waiting. */
  private settleIn(id: number, now: number) {
    const town = this.m["town"](id);
    if (town) {
      this.release(town, now);
    }
    const [camp] = this.book.around(id).filter(leads);
    if (!camp) {
      return;
    }
    if (
      !town ||
      this.objection(this.m["player"](camp.owner) as Player, town, now)
    ) {
      if (town) {
        this.dismiss(camp, town, now);
      } else {
        this.book.strike(camp.id);
      }
      return;
    }
    this.book.store({ ...camp, waits: 0 });
    this.begin(town, { ...camp, waits: 0 }, now);
  }

  /** What those who camp do to a town: how much they cover, what comes of it for
   * its loyalty, its fields, its ditch and its soldiers. */
  private press(
    siege: Siege,
    town: Town,
    camps: Camp[],
    hours: number,
    now: number
  ) {
    const { m } = this;
    const { state } = siege;
    state.seen = now;
    state.shut = (state.shut ?? 0) + (state.closed ? hours : 0);
    const { all, friends } = this.inside(town);
    const troops = camps.reduce(
      (n, c) => n.map((v, k) => v + c.troops[k]) as Army,
      army([0, 0, 0])
    );
    const guns = troops[4];
    state.force = rule(552, soldiers(troops), guns);
    state.need = rule(
      551,
      town.people,
      all,
      Number(town.city > 0),
      this.conquest.moreFor(town)
    );
    const cover = rule(553, state.force, state.need);
    // Riders alone do not close the streets of an old city.
    const onlyRiders = town.city > 0 && !(troops[0] + troops[1] + guns);
    const closed = cover >= 1 && !onlyRiders;
    state.cover = onlyRiders ? Math.min(0.9, cover) : cover;
    // Dried meat is food too.
    const isHungry = Boolean(town.owner) && larder(town) < 1;
    const grip = rule(
      554,
      state.cover,
      Number(closed),
      friends,
      vicesOf(town),
      Number(isHungry)
    );
    if (!town.owner) {
      // Nobody else counts the hours of a city without a caudillo.
      const before = town.mood.value ?? 0;
      const { bottom = 0, grip: held = 0 } = town.mood.siege ?? {};
      const { value = 0, ...mood } = shaken(
        town.mood,
        held * hours,
        now,
        m["tempo"]
      );
      const least = Math.min(before, bottom);
      town.mood = { ...mood, value: Math.max(least, value) };
    }
    const isNews = closed !== (state.paused ?? state.closed);
    state.closed = closed;
    state.paused = undefined;
    this.m["stalls"] = undefined;
    if (isNews) {
      this.toll(town, camps, closed, now);
    }
    this.batter(siege, town, { guns, hours });
    this.desert(town, hours, now);
    town.mood = besiege(
      town.mood,
      { bottom: rule(555, Number(closed)), grip },
      now
    );
    m["store"](town);
    state.forage = this.forage(town, state.cover);
    this.book.keep({ ...siege, due: this.next(now), state });
    const value = town.mood.value ?? 0;
    if (value <= 0 && this.gives(siege, now)) {
      this.rise(town, now);
      return;
    }
    this.warn(siege, town, camps, value, now);
    if (this.book.standing(town.id).sally) {
      this.fights.sallyAlone(town, camps, now);
    }
  }

  /** Whether a town with no loyalty left gives in: after so many hours of a
   * closed circle, or if its defenders fell. Nobody takes one that was already
   * like that in less than that time. */
  private gives({ since, state, town }: Siege, now: number) {
    const least = number(LOCKED);
    const isHeld = state.closed && (state.shut ?? 0) >= least - 1e-6;
    const hasFallen = state.stormed && this.clock(since, now) >= least;
    // Those who went out to fight have to come back first.
    return (
      (isHeld || hasFallen) &&
      !this.fights
        .waiting(town)
        .relief.some((b) => b.trip.campo?.de === "pueblo")
    );
  }

  /** Food an hour that the camps take from the fields of a town. */
  private forage(town: Town, cover: number) {
    const player = this.m["player"](town.owner);
    if (!player) {
      return 0;
    }
    const { gives, sky } = this.lifted(() => this.m["tilled"](town, player));
    return rule(557, gives[FOOD] * sky * cover);
  }

  private toll(town: Town, camps: Camp[], closed: boolean, now: number) {
    const que = closed ? "cerrado" : "abierto";
    for (const { owner } of camps) {
      this.tell(owner, now, que, town, { side: 0 });
    }
    this.tell(town.owner, now, que, town, { side: 1 });
    if (closed) {
      this.m["note"]("sitio:cerrado", now);
      this.ring(
        town.owner,
        town,
        `Cerraron el cerco de ${town.name}`,
        "No entra ni sale nada. El pueblo vive de lo que hay en el galpón."
      );
    }
  }

  /** Two guns or more wear the ditch down, a level each day. */
  private batter(
    siege: Siege,
    town: Town,
    { guns, hours }: { guns: number; hours: number }
  ) {
    const { state } = siege;
    if (guns < number(BREACHERS) || !town.levels[MOAT]) {
      state.worn = 0;
      return;
    }
    state.worn += hours;
    while (state.worn >= number(BREACH) && town.levels[MOAT] > 0) {
      state.worn -= number(BREACH);
      // The walls come first, and while they hold the ditch is not touched.
      if (!this.conquest.breaks(town)) {
        town.levels[MOAT] -= 1;
      }
    }
  }

  /** Nobody wants to die for a caudillo that the town does not want. */
  private desert(town: Town, hours: number, now: number) {
    const share = rule(558, town.mood.value ?? 100);
    if (!(share && town.owner) || town.city) {
      return;
    }
    const before = [...town.troops];
    const gone = [0, 1, 2].map((k) =>
      Math.min(town.troops[k], roughly(town.troops[k] * share * hours))
    );
    if (gone.some(Boolean)) {
      town.troops = town.troops.map((n, k) => n - (gone[k] ?? 0)) as Army;
      if (soldiers(this.m["renown"].camped(town.owner, town.id))) {
        this.m["renown"].cut(town.owner, before, town.troops);
      }
      this.m["note"]("sitio:desertores", now);
    }
  }

  private warn(
    siege: Siege,
    town: Town,
    camps: Camp[],
    value: number,
    now: number
  ) {
    const { state } = siege;
    for (const mark of [50, number(SHAKY)]) {
      if (value > mark || state.told.includes(mark)) {
        continue;
      }
      state.told.push(mark);
      this.book.keep({ ...siege, due: this.next(now), state });
      this.tell(town.owner, now, "lealtad", town, { side: 1, value: mark });
      for (const { owner } of camps) {
        this.tell(owner, now, "lealtad", town, { side: 0, value: mark });
      }
      this.ring(
        town.owner,
        town,
        `La lealtad de ${town.name} bajó a ${mark}`,
        mark === 50 || town.city
          ? "Si llega a 0, el pueblo se subleva."
          : "Los soldados se empiezan a ir. Si llega a 0, el pueblo se subleva."
      );
    }
  }

  // The end of a siege ------------------------------------------------------------------

  /** An army that camped goes home with what it has. */
  dismiss(camp: Camp, town: { x: number; y: number }, now: number) {
    const player = this.m["player"](camp.owner);
    this.serve(camp.town, now);
    this.book.strike(camp.id);
    this.fights.cancel(camp, now);
    if (!player) {
      return;
    }
    const { x, y } = town;
    const { hero, origin, troops } = camp;
    this.m["tend"](origin, now);
    this.m["goHome"](
      player,
      {
        hero,
        origin,
        trip: packed(camp),
        x,
        y,
      },
      troops,
      camp.loot.map(Math.floor) as Goods,
      now
    );
  }

  /** Nobody is around a town any more. */
  lift(town: Town, why: string, now: number, isBeaten = false) {
    const { book, m } = this;
    const siege = book.of(town.id);
    if (!siege || siege.stage === "libre") {
      return;
    }
    if (siege.stage === "alzado") {
      this.conquest.giveBack(town, book.around(town.id), now);
    } else {
      m["settle"](town, now);
      town.mood = freed(town.mood);
      if (!town.owner) {
        town.mood.tended = now;
      }
      if (isBeaten) {
        town.mood = cheered(town.mood, number(CHEERS));
      }
      m["store"](town);
      book.end(town.id);
      this.sendHome(town, now);
      this.tell(town.owner, now, why, town);
      this.ring(
        town.owner,
        town,
        `Se levantó el sitio de ${town.name}`,
        "El pueblo vuelve a trabajar y las carretas pueden pasar."
      );
      m["note"]("sitio:levantado", now);
    }
    m["stalls"] = undefined;
    // Whoever had gone out to fight finds the way open.
    this.fights.hasten(town.id, now, true);
    // Those who waited for somebody to answer have the place for themselves.
    this.settleIn(town.id, now);
  }

  /** Whoever was asked for help stays only as long as the siege does. */
  private sendHome(town: Town, now: number) {
    const { m } = this;
    const host = m["player"](town.owner);
    for (const guest of m["lent"].in(town.id)) {
      const lender = m["player"](guest.owner);
      if (!(host && lender && m["helps"](lender, host))) {
        m["dislodge"](guest, "sitio", now);
      }
    }
  }

  /** Whether those inside asked somebody for help in this siege, so that they
   * may go in even if nothing else ties them. */
  isCalled = (town: number, who: string) =>
    this.book.of(town)?.state.called?.includes(who) ?? false;

  /** Soldiers of a town, who were outside, go in. */
  goIn(camp: Camp, town: Town, now: number) {
    const player = this.m["player"](camp.owner);
    if (player) {
      const trip = packed(camp);
      this.fights.receive(
        player,
        {
          hero: camp.hero,
          loot: camp.loot as Goods,
          trip,
          troops: camp.troops,
        },
        town,
        now
      );
    }
  }

  /** Nobody stays in a town to defend it, nor waits at its gates. */
  private scatter(town: Town, now: number) {
    const { m } = this;
    for (const guest of m["lent"].in(town.id)) {
      m["dislodge"](guest, "pueblo", now);
    }
    for (const battle of m["battlesAt"](town.id)) {
      if (battle.trip.campo) {
        this.fights.callOff(battle, now);
      } else {
        m["standEasy"](battle, now);
      }
    }
  }

  /** A town that nobody kept goes free, with nobody outside to take it. Whoever
   * was in it goes to another town of their caudillo. */
  letGo(town: Town, now: number) {
    const chief = this.m["player"](town.owner);
    this.scatter(town, now);
    if (chief && this.elsewhere(chief, town)) {
      this.throwOut(chief, town, now);
    }
    this.conquest.free(town, "", now);
  }

  /** Nothing holds its people any more. Whoever ruled it has a day to beat those
   * outside. */
  private rise(town: Town, now: number) {
    const { book, m } = this;
    const chief = m["player"](town.owner);
    this.scatter(town, now);
    const until = now + this.hours(number(RISEN));
    const camps = this.leaders(town.id);
    if (chief) {
      this.throwOut(chief, town, now);
    } else {
      town.troops = army([0, 0, 0]);
    }
    town.mood = besiege(
      { ...town.mood, value: 0 },
      { bottom: 0, grip: rule(565, 3) },
      now
    );
    m["store"](town);
    const siege = book.of(town.id) as Siege;
    siege.state.closed = true;
    book.keep({ ...siege, due: this.next(now), stage: "alzado", until });
    m["note"]("sitio:sublevado", now);
    m["stalls"] = undefined;
    this.tell(chief?.id ?? null, now, "sublevado", town, { side: 1, until });
    this.ring(
      chief?.id ?? null,
      town,
      `${town.name} se sublevó`,
      `Ya no te obedece. Tenés ${number(RISEN)} horas para vencer al campamento.`
    );
    for (const camp of camps) {
      const player = m["player"](camp.owner) as Player;
      const gift = this.conquest.gift(town, player);
      const keepers = this.conquest.keepers(town);
      this.tell(camp.owner, now, "sublevado", town, {
        gift,
        keepers,
        shared: camps.length > 1,
        side: 0,
        until,
      });
      this.ring(
        camp.owner,
        town,
        `${town.name} se sublevó`,
        `En ${number(RISEN)} horas entrás, si tenés el obsequio y ${keepers} soldados para dejar.`
      );
    }
  }

  /** Its soldiers and its caudillo go to another town, or wait outside if there
   * is no other. */
  private throwOut(chief: Player, town: Town, now: number) {
    const { book, m } = this;
    const refuge = this.elsewhere(chief, town);
    const isHome = chief.home === town.id;
    const hero = Number(isHome && chief.healed <= now);
    const troops = army(town.troops.slice(0, 3));
    const party = soldiers(m["renown"].camped(chief.id, town.id)) > 0;
    const allied = m["allies"].camped(chief.id, town.id)?.n;
    town.troops = army([0, 0, 0], town.troops[4]);
    if (!(soldiers(troops) + hero)) {
      if (isHome && refuge) {
        m["storeHero"]({ ...chief, home: refuge.id }, now);
      }
      return;
    }
    m["store"](town);
    if (party) {
      m["renown"].leave(chief.id);
    }
    if (allied) {
      m["allies"].ride(chief.id);
    }
    if (isHome) {
      m["storeHero"]({ ...chief, home: hero ? 0 : (refuge?.id ?? 0) }, now);
    }
    const { x, y } = town;
    if (refuge) {
      m["tend"](refuge.id, now);
      m["goHome"](
        chief,
        { hero, origin: refuge.id, trip: { allied, party }, x, y },
        troops,
        nothing(),
        now
      );
      return;
    }
    book.pitch({
      at: now,
      // What they could carry on their backs.
      food:
        (appetite(troops, { allied }) * number(RISEN) * this.haste) / this.rush,
      hero,
      loot: nothing(),
      origin: town.id,
      owner: chief.id,
      since: now,
      town: town.id,
      trip: { allied, party, thrown: true },
      troops,
      waits: 0,
    });
  }

  /** The day is over: somebody goes in, or nobody does. */
  private resolve(siege: Siege, town: Town, camps: Camp[], now: number) {
    this.closing = town.id;
    try {
      this.conclude(siege, town, camps, now);
    } finally {
      this.closing = 0;
    }
  }

  private conclude(siege: Siege, town: Town, camps: Camp[], now: number) {
    const { state } = siege;
    const isAlone = camps.length === 1;
    if (now < siege.until && !(isAlone && state.shared)) {
      const due = Math.min(this.next(now), siege.until);
      this.book.keep({ ...siege, due, state });
      return;
    }
    if (!(isAlone || state.shared)) {
      const until = now + this.hours(number(SHARING));
      this.book.keep({
        ...siege,
        due: this.next(now),
        state: { ...state, shared: true },
        until,
      });
      for (const { owner } of camps) {
        this.tell(owner, now, "reparto", town, { until });
        this.ring(
          owner,
          town,
          `Falta decidir quién entra a ${town.name}`,
          `Uno cede el pueblo o pelean. Tienen ${number(SHARING)} horas.`
        );
      }
      return;
    }
    const [camp] = camps;
    const player = this.m["player"](camp.owner) as Player;
    if (isAlone) {
      this.m["tend"](camp.origin, now);
      const { left, short } = this.conquest.enter(town, player, camp, now);
      if (left) {
        this.book.strike(camp.id);
        this.disperse(town, now);
        this.tell(camp.owner, now, "tomado", town);
        this.ring(
          camp.owner,
          town,
          `${town.name} es tuyo`,
          "Dejá su guarnición adentro o va a perder lealtad."
        );
        const { hero, origin } = camp;
        const trip = packed(camp);
        const loot = camp.loot.map(Math.floor) as Goods;
        this.fights.cancel(camp, now);
        this.moveIn(
          player,
          { hero, loot, origin, trip, troops: left },
          town,
          now
        );
        return;
      }
      this.tell(camp.owner, now, "falta", town, { short });
    } else {
      for (const { owner } of camps) {
        this.tell(owner, now, "sinarreglo", town);
      }
    }
    for (const each of camps) {
      this.dismiss(each, town, now);
    }
    this.disperse(town, now);
    this.conquest.free(town, camps[0].owner, now);
  }

  /** There is nothing left to wait for outside a town. */
  private disperse(town: Town, now: number) {
    for (const camp of this.book.around(town.id)) {
      if (camp.trip.thrown) {
        // They have nowhere to go back to.
        this.book.strike(camp.id);
      } else {
        if (camp.trip.under) {
          const user = this.nameOf(camp.trip.under);
          this.tell(camp.owner, now, "devuelta", town, { user });
        }
        this.dismiss(camp, town, now);
      }
    }
  }

  /** A pact between two ended, and neither keeps soldiers of the other. */
  parted(one: string, other: string, now: number) {
    for (const { town, trip } of [
      ...this.book.campsOf(one),
      ...this.book.campsOf(other),
    ]) {
      if (trip.under === one || trip.under === other) {
        this.review(town, now);
      }
    }
  }

  /** Two of them agreed on something, so neither camps against the other. */
  standDown(owner: string, foe: string, now: number) {
    for (const camp of this.book.campsOf(owner)) {
      const town = this.m["town"](camp.town);
      if (town?.owner === foe && !this.isBusy(town.id)) {
        this.dismiss(camp, town, now);
        this.review(town.id, now);
      }
    }
  }

  /** The team took an account out for some days, or let it back in. Nobody
   * takes a town from who cannot defend it. */
  lookAgain(id: string, now: number) {
    for (const town of this.m["townsOf"](id)) {
      if (this.book.around(town.id).length && !this.isBusy(town.id)) {
        this.review(town.id, now);
      }
    }
  }

  /** An account is gone, and its camps with it. */
  forget(id: string, now: number) {
    const camps = this.book.campsOf(id);
    const theirs = this.m["townsOf"](id);
    for (const town of [
      ...camps.map((c) => c.town),
      ...theirs.map((t) => t.id),
    ]) {
      this.serve(town, now);
    }
    for (const camp of camps) {
      this.book.strike(camp.id);
    }
    this.fights.forget(
      id,
      theirs.map((t) => t.id),
      now
    );
    for (const town of theirs) {
      for (const camp of this.book.around(town.id)) {
        this.dismiss(camp, town, now);
      }
      this.book.lose(town.id);
    }
    for (const { town } of camps) {
      this.review(town, now);
    }
    this.book.erase(id);
    this.book.admit(id);
  }
}
