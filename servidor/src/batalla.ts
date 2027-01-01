import type { DurableObjectState, WebSocket } from "@cloudflare/workers-types";
import type { Bindings } from "./cuentas";
import {
  beforeSaving,
  command,
  Field,
  LEAVE,
  readOrder,
  SAVE_EVERY,
  TAKE,
  type Turn,
  version,
} from "./motor";
import { world } from "./mundo";
import { realmAt } from "./mundos";

declare const WebSocketPair: new () => { 0: WebSocket; 1: WebSocket };

// One room per battle of the world. It runs the engine itself: the browsers
// follow the same turns, but only what happens here counts. A side without a
// person connected is led by its lieutenant, inside the engine.
const TURN = 100;
const GRACE = 12_000;
const SILENCE = 25_000;
const LIMIT = 11 * 60_000;
const KEEP = 60_000;
const PER_TURN = 20;
/** How long a message may be, with a whole army in one order, and how many
 * soldiers all the orders of a side in a turn may name: a turn has to fit where it
 * is written down. */
const LONGEST = 64_000;
const NAMED = 12_000;

export interface Side {
  leader: Record<string, unknown> | null;
  name: string;
}
export interface Fight {
  id: string;
  /** How hard it rains there, from 0 to 1. It is only seen. */
  lluvia?: number;
  place: string;
  /** Of its world. Before there were several, none. */
  season?: number;
  setup: number[];
  sides: [Side, Side];
  /** The world it belongs to. Before there were several, none. */
  world?: string;
}
interface Room extends Fight {
  done: boolean;
  manned: [boolean, boolean];
  turn: number;
  version: string;
}
interface Badge {
  player: string;
  ready: boolean;
  team: number;
}

const key = (turn: number) => `t${String(turn).padStart(7, "0")}`;

export class Batalla {
  private readonly ctx: DurableObjectState;
  private readonly env: Bindings;
  private room: Room | undefined;
  private field: Field | undefined;
  private log: [number, Turn][] = [];
  private pending: Turn = [];
  private timer: ReturnType<typeof setInterval> | undefined;
  private readonly heard = new Map<WebSocket, number>();
  private readonly missing: [number, number] = [0, 0];
  private engine = "";
  /** The last turn that a restart may have forgotten. */
  private forgotten = 0;

  constructor(ctx: DurableObjectState, env: Bindings) {
    this.ctx = ctx;
    this.env = env;
    ctx.blockConcurrencyWhile(async () => {
      this.engine = await version();
      this.room = await ctx.storage.get<Room>("room");
      const turns = await ctx.storage.list<Turn>({ prefix: "t" });
      this.log = [...turns].map(([k, turn]) => [Number(k.slice(1)), turn]);
      this.replay();
      // The restart may bring a new engine, and the battle goes on with it: now
      // it is for whoever has that one, after reloading the page.
      if (this.room && !this.room.done) {
        this.room.version = this.engine;
      }
    });
  }

  fetch(request: Request): Response {
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    this.enter(pair[1], request);
    return new Response(null, {
      status: 101,
      webSocket: pair[0],
    } as unknown as ResponseInit);
  }

  /** After a restart, the log brings the field back to where it was. */
  private replay() {
    const { room } = this;
    if (!room || room.done) {
      return;
    }
    this.forgotten = beforeSaving(room.turn);
    room.turn = Math.max(room.turn, this.log.at(-1)?.[0] ?? 0);
    this.field = new Field(room.setup);
    const orders = new Map(this.log);
    for (let turn = 1; turn <= room.turn && !this.field.over; turn++) {
      this.field.turn(orders.get(turn) ?? []);
    }
    // Nobody is connected yet. Whoever returns takes the command again.
    room.manned = [false, false];
    this.pending = [
      [0, command(LEAVE)],
      [1, command(LEAVE)],
    ];
  }

  private enter(socket: WebSocket, request: Request) {
    const query = new URL(request.url).searchParams;
    const { fight, player, team } = JSON.parse(
      decodeURIComponent(request.headers.get("x-seat") ?? "null")
    ) as { fight: Fight; player: string; team: number };
    const theirs = query.get("version") ?? "";
    if (this.room?.done) {
      return this.refuse(socket, "Esa batalla ya terminó.");
    }
    // Only the engine that runs here counts, whoever comes first.
    if (theirs !== (this.room?.version ?? this.engine)) {
      return this.refuse(
        socket,
        "Hay una versión nueva del juego. Recargá la página para entrar."
      );
    }
    if (!this.room) {
      this.room = {
        ...fight,
        done: false,
        manned: [false, false],
        turn: 0,
        version: this.engine,
      };
      this.field = new Field(fight.setup);
      this.ctx.storage.setAlarm(Date.now() + LIMIT);
      this.save();
    }
    const { room } = this;
    for (const other of this.seated(team)) {
      this.refuse(other, "Abriste esta batalla en otra pestaña.");
    }
    socket.serializeAttachment({ player, ready: false, team } satisfies Badge);
    this.heard.set(socket, Date.now());
    // Turns the room forgot in a restart were empty for everyone. No other turn
    // comes from a browser.
    const said = Number(query.get("desde")) || 0;
    const seen = said <= this.forgotten ? said : Math.min(said, room.turn);
    this.send(socket, {
      t: "inicio",
      lluvia: room.lluvia,
      log: this.log.filter(([n]) => n > seen),
      place: room.place,
      setup: room.setup,
      sides: room.sides,
      team,
      turn: Math.max(room.turn, seen),
    });
    while (room.turn < seen) {
      room.turn += 1;
      this.field?.turn([]);
    }
  }

  webSocketMessage(socket: WebSocket, data: string | ArrayBuffer) {
    const badge = this.badge(socket);
    const { room } = this;
    if (!(room && badge) || typeof data !== "string" || data.length > LONGEST) {
      return;
    }
    this.heard.set(socket, Date.now());
    let message: { c?: unknown; h?: unknown; n?: unknown; t?: unknown };
    try {
      message = JSON.parse(data) ?? {};
    } catch {
      return;
    }
    const { team } = badge;
    if (message.t === "listo") {
      socket.serializeAttachment({ ...badge, ready: true } satisfies Badge);
      this.missing[team] = 0;
      this.timer ??= setInterval(() => this.tick(), TURN);
    } else if (message.t === "o") {
      const order = readOrder(message.c);
      const queued = this.pending.filter(([owner]) => owner === team);
      const named = queued.reduce((n, [, [, ids]]) => n + ids.length, 0);
      if (
        order &&
        queued.length < PER_TURN &&
        named + order[1].length <= NAMED
      ) {
        this.pending.push([team, order]);
      }
    }
  }

  webSocketClose(socket: WebSocket) {
    socket.close(1000);
    this.heard.delete(socket);
  }

  webSocketError(socket: WebSocket) {
    this.heard.delete(socket);
  }

  async alarm() {
    if (this.room && !this.room.done) {
      return this.close();
    }
    for (const socket of this.ctx.getWebSockets()) {
      socket.close(1000);
    }
    await this.ctx.storage.deleteAll();
    this.room = undefined;
  }

  private tick() {
    const { field, room } = this;
    if (!(room && field) || room.done) {
      clearInterval(this.timer);
      return;
    }
    for (const team of [0, 1]) {
      const here = this.here(team);
      this.missing[team] = here ? 0 : this.missing[team] + TURN;
      if (here !== room.manned[team] && (here || this.missing[team] > GRACE)) {
        room.manned[team] = here;
        // After a restart its lieutenant was about to take over.
        this.pending = this.pending.filter(
          ([owner, [op]]) => !(owner === team && here && op === LEAVE)
        );
        this.pending.unshift([team, command(here ? TAKE : LEAVE)]);
      }
    }
    this.advance();
    const gone = this.missing.every((ms) => ms > GRACE);
    if (field.over || gone) {
      this.close();
    }
  }

  private advance() {
    const { field, pending, room } = this;
    if (!(room && field)) {
      return;
    }
    room.turn += 1;
    this.pending = [];
    if (pending.length > 0) {
      // Outgoing messages wait until this write is safe.
      this.ctx.storage.put(key(room.turn), pending);
      this.log.push([room.turn, pending]);
    }
    field.turn(pending);
    if (room.turn % SAVE_EVERY === 0) {
      this.save();
      this.broadcast({ t: "h", h: field.hash(), n: room.turn });
    }
    this.broadcast(pending.length > 0 ? [room.turn, pending] : [room.turn]);
  }

  /** Plays out whatever is left, tells the world and closes the room. */
  private async close() {
    clearInterval(this.timer);
    this.timer = undefined;
    const { field, room } = this;
    if (!(room && field) || room.done) {
      return;
    }
    if (!field.over) {
      field.turn([
        [0, command(LEAVE)],
        [1, command(LEAVE)],
      ]);
      field.finish();
    }
    room.done = true;
    await world(
      this.env,
      "resultado",
      { id: room.id, outcome: field.outcome() },
      realmAt(this.env, room.world, room.season)
    );
    // A spare turn lets browsers that keep one in reserve reach the last.
    this.broadcast([room.turn + 1]);
    this.broadcast([room.turn + 2]);
    this.broadcast({ t: "parte" });
    this.save();
    this.ctx.storage.setAlarm(Date.now() + KEEP);
  }

  private here(team: number) {
    return this.seated(team).some((socket) => {
      const heard = this.heard.get(socket) ?? Date.now();
      this.heard.set(socket, heard);
      if (Date.now() - heard > SILENCE) {
        socket.close(1000);
        socket.serializeAttachment(null);
        this.heard.delete(socket);
        return false;
      }
      return Boolean(this.badge(socket)?.ready);
    });
  }

  private badge(socket: WebSocket) {
    return socket.deserializeAttachment() as Badge | null;
  }

  private seated(team: number) {
    return this.ctx
      .getWebSockets()
      .filter((s) => s.readyState === 1 && this.badge(s)?.team === team);
  }

  private send(socket: WebSocket, message: unknown) {
    try {
      socket.send(JSON.stringify(message));
    } catch {
      // Already closing.
    }
  }

  private broadcast(message: unknown) {
    for (const team of [0, 1]) {
      for (const socket of this.seated(team)) {
        this.send(socket, message);
      }
    }
  }

  private refuse(socket: WebSocket, text: string) {
    this.send(socket, { t: "fin", text });
    socket.serializeAttachment(null);
    this.heard.delete(socket);
    socket.close(1000);
  }

  private save() {
    if (this.room) {
      this.ctx.storage.put("room", this.room);
    }
  }
}
