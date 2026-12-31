// Talking with other players: the whole world, your faction, closed groups and
// letters to one person. The server decides who hears what; here it is only kept
// and shown.

const HISTORY = 80,
  PING = 50_000,
  FACES = 12;

/** What a reaction can be: how the server calls it, how it looks and reads. */
export const KINDS = [
  ["bien", "👍", "Bien"],
  ["amor", "❤️", "Me encanta"],
  ["risa", "😂", "Risa"],
  ["aplauso", "👏", "Aplauso"],
  ["asombro", "😮", "Asombro"],
  ["mate", "🧉", "Mate"],
  ["caballo", "🐎", "A caballo"],
  ["espadas", "⚔️", "A las armas"],
];

/** The @ being written just before the cursor, or nothing. */
export function calling(text, caret) {
  const found = /(?:^|[^\w@])@(\w{0,20})$/.exec(text.slice(0, caret));
  return found && { start: caret - found[1].length - 1, text: found[1] };
}

/** What only an admin can write to call everybody in a room. */
export const CROWD = ["todos", "all"];

function count(message, { kind, user, on }, mine) {
  const all = (message.reactions ??= []);
  let r = all.find((o) => o.kind === kind);
  // It may have been drawn already. Beyond the first names only the number is
  // known, so somebody missing from them can still take theirs away.
  const had = mine
    ? Boolean(r?.mine)
    : Boolean(r && (r.who.includes(user) || (!on && r.n > r.who.length)));
  if (on === had) return;
  if (!r) all.push((r = { kind, n: 0, who: [] }));
  r.n += on ? 1 : -1;
  r.who = r.who.filter((u) => u !== user);
  if (on && r.who.length < FACES) r.who.push(user);
  if (mine) r.mine = on;
  if (r.n < 1) message.reactions = all.filter((o) => o !== r);
}

const isGroup = (room) => room.startsWith("g:");
/** Where each conversation goes: the open ones, the groups and the letters. */
const place = (room) =>
  room === "mundo" ? 0 : room === "faccion" ? 1 : isGroup(room) ? 2 : 3;

/** Whether a letter was closed and nothing was said in it since. */
const isShut = (r) =>
  Boolean(r?.shut) && (r.messages.at(-1)?.id ?? 0) <= r.shut;
/** The last thing said, or just now if nothing was yet. */
const recent = (r) => r.messages.at(-1)?.id ?? Infinity;

/** The rooms, the messages and the connection. Knows nothing about the page. */
export class Talk {
  constructor({ change, warn, socket = (url) => new WebSocket(url) }) {
    this.change = change;
    this.warn = warn;
    this.make = socket;
    this.reset();
  }
  reset() {
    this.rooms = new Map();
    this.muted = [];
    this.on = false;
    this.wanted = false;
    this.tries = 0;
    this.sent = null;
    // A server without these is older than the page, which then hides them.
    this.settings = null;
    this.threads = new Map(); // the ones you take part in
    this.thread = null; // the one being read
    this.mentions = [];
    this.mentionsSeen = 0;
    this.met = new Set(); // mentions already read where they were said
    this.mark = null; // where reading stopped in the room on screen
    this.names = [];
    // Without these too the server is older than the page.
    this.grouped = false;
    this.shuts = false;
    this.invites = [];
  }
  open(url) {
    this.url = url;
    this.wanted = true;
    if (!this.socket) this.connect();
  }
  close() {
    this.wanted = false;
    this.on = false;
    clearTimeout(this.timer);
    clearInterval(this.beat);
    const socket = this.socket;
    this.socket = null;
    socket?.close(1000);
  }
  connect() {
    clearTimeout(this.timer);
    const socket = (this.socket = this.make(this.url));
    let heard = true;
    clearInterval(this.beat);
    this.beat = setInterval(() => {
      // Nothing came back since the last one: the line is dead.
      if (!heard) return this.lost(socket);
      heard = false;
      if (socket.readyState === 1) socket.send("p");
    }, PING);
    socket.onmessage = (e) => {
      if (socket !== this.socket) return;
      heard = true;
      if (e.data !== "p") this.receive(JSON.parse(e.data));
    };
    socket.onclose = (e) => this.lost(socket, e?.reason);
  }
  lost(socket, reason) {
    if (socket !== this.socket) return;
    this.socket = null;
    this.on = false;
    clearInterval(this.beat);
    socket.onclose = null;
    socket.close(1000);
    this.change("line");
    // Another tab took this place: come back only when this one is looked at.
    if (!this.wanted || reason) return;
    this.timer = setTimeout(
      () => this.connect(),
      Math.min(30_000, 1000 * 2 ** this.tries++) * (0.7 + Math.random() * 0.6),
    );
  }
  /** Whoever comes back to the page should not wait for the next try. */
  wake() {
    if (this.wanted && !this.socket) this.connect();
  }
  receive(m) {
    if (m.t === "hola") {
      const before = this.rooms;
      this.rooms = new Map(m.rooms.map((r) => [r.room, r]));
      // A letter not yet written is only known here.
      for (const [id, r] of before)
        if (r.draft && !this.rooms.has(id)) this.rooms.set(id, r);
      this.settings = m.settings ?? null;
      this.threads = new Map((m.threads ?? []).map((o) => [o.id, o]));
      this.mentions = m.mentions ?? [];
      this.mentionsSeen = m.mentionsSeen ?? 0;
      this.muted = m.muted;
      this.user = m.user;
      this.grouped = Boolean(m.groups);
      this.shuts = Boolean(m.shuts);
      this.group(m);
      this.on = true;
      this.tries = 0;
      if (this.thread) this.tell({ t: "abrir", id: this.thread.id });
      this.change("all");
    } else if (m.t === "mensaje") {
      const { room, mine, id } = m.message;
      let r = this.rooms.get(room);
      if (!r)
        this.rooms.set(
          room,
          (r = { room, other: m.other, messages: [], seen: 0 }),
        );
      if (r.messages.some((o) => o.id === id)) return;
      r.draft = false;
      r.messages.push(m.message);
      r.messages.splice(0, r.messages.length - HISTORY);
      if (mine) {
        this.sent = null;
        // Whoever answers has caught up.
        if (this.mark?.room === room) this.mark = null;
      }
      this.called(m.message);
      this.change("message", m.message);
    } else if (m.t === "respuesta") this.answered(m);
    else if (m.t === "reaccion") {
      for (const o of this.copies(m.id)) count(o, m, m.user === this.user);
      this.change("reaction");
    } else if (m.t === "hilo") {
      // Another one may have been opened since.
      const { root, messages } = m,
        wanted = this.thread?.id;
      if (root.id !== wanted && !messages.some((o) => o.id === wanted)) return;
      this.thread = { id: root.id, root, messages };
      this.change("all");
    } else if (m.t === "ajustes") {
      this.settings = m.settings;
      this.change("all");
    } else if (m.t === "grupos") {
      for (const name of this.group(m)) this.warn(`Ya no estás en ${name}.`);
      this.change("all");
    } else if (m.t === "creado") {
      this.made = m.room;
      this.change("made");
    } else if (m.t === "cerrado") {
      const r = this.rooms.get(m.room);
      if (r) this.stamp(r, m.id);
      this.change("all");
    } else if (m.t === "nombres") {
      this.names = m.people;
      this.change("names");
    } else if (m.t === "borrado") this.removed(m);
    else if (m.t === "aviso") {
      const back = this.sent;
      this.sent = null;
      // The thread that was being opened is not there.
      if (!back && this.thread && !this.thread.messages) this.thread = null;
      this.warn(m.text, back);
      this.change("warning");
    }
  }

  /** Keeps the groups as the server says they are now, and the rest of the rooms
   * as they were. Returns the names of those you are no longer in. */
  group({ groups = [], invites = [] }) {
    const lost = [];
    this.invites = invites;
    for (const [id, r] of this.rooms)
      if (isGroup(id) && !groups.some((g) => g.room === id)) {
        this.rooms.delete(id);
        const others = (o) => o.room !== id;
        for (const o of this.threads.values())
          if (!others(o)) this.threads.delete(o.id);
        this.mentions = this.mentions.filter(others);
        if (this.thread?.root && !others(this.thread.root)) this.thread = null;
        lost.push(r.group.name);
      }
    for (const group of groups) {
      const r = this.rooms.get(group.room);
      if (r) r.group = group;
      else
        this.rooms.set(group.room, {
          room: group.room,
          group,
          messages: [],
          seen: 0,
        });
    }
    this.rooms = new Map(
      [...this.rooms].sort(([a], [b]) => place(a) - place(b)),
    );
    return lost;
  }
  /** The rooms in sight, in the order they are shown: the letters by the last
   * thing said in them, newest first. */
  get shown() {
    const all = [...this.rooms.values()].filter((r) => !isShut(r)),
      letters = all.filter((r) => place(r.room) === 3);
    return [
      ...all.filter((r) => place(r.room) < 3),
      // Between two that nobody wrote in yet there is no number.
      ...letters.sort((a, b) => recent(b) - recent(a) || 0),
    ];
  }
  /** A room in sight, or nothing. */
  visible(room) {
    const r = this.rooms.get(room);
    return isShut(r) ? undefined : r;
  }
  /** The letters that were closed. What was said in them is still there. */
  get closed() {
    return [...this.rooms.values()].filter(isShut);
  }
  /** Closed up to that message, or open again with a zero. */
  stamp(r, id) {
    r.shut = id;
    r.seen = Math.max(r.seen, id);
  }
  /** Puts a letter away, only for who does it. It comes back by itself with the
   * next message. Returns whether it could. */
  shut(room) {
    const r = this.rooms.get(room);
    if (!r || place(room) < 3) return false;
    const id = r.messages.at(-1)?.id;
    // Nothing was said: the server does not know about it.
    if (!id) return this.rooms.delete(room);
    if (!this.tell({ t: "guardar", room, id })) return false;
    this.stamp(r, id);
    return true;
  }
  /** Takes out again one that was closed. */
  reopen(room) {
    const r = this.rooms.get(room);
    if (!isShut(r)) return;
    this.tell({ t: "guardar", room, id: 0 });
    this.stamp(r, 0);
  }
  /** The same message may be in a room and at the head of its thread. */
  copies(id) {
    const { thread } = this;
    const all = [...this.rooms.values()].flatMap((r) => r.messages);
    if (thread?.root) all.push(thread.root, ...(thread.messages ?? []));
    return new Set(all.filter((o) => o.id === id));
  }
  forMe(m) {
    return !m.mine && Boolean(m.called || m.names?.includes(this.user));
  }
  called(message) {
    if (this.forMe(message)) this.mentions.push(message);
  }
  answered({ message, root }) {
    const { id, mine, thread, name, user, text, at } = message;
    for (const o of this.copies(thread)) {
      if (o.answers?.last?.id >= id) return;
      o.answers = {
        n: (o.answers?.n ?? 0) + 1,
        last: { id, name, user, text, at },
      };
    }
    if (this.thread?.id === thread && this.thread.messages)
      this.thread.messages.push(message);
    // The server sends how it began only to those who take part in it.
    if (root) {
      const own = this.threads.get(thread) ?? { ...root, unread: 0 };
      own.last = id;
      if (!mine && !this.forMe(message)) own.unread++;
      this.threads.set(thread, own);
    }
    this.called(message);
    if (mine) this.sent = null;
    this.change("message", message);
  }
  removed({ id, thread }) {
    const others = (o) => o.id !== id;
    for (const r of this.rooms.values()) r.messages = r.messages.filter(others);
    for (const o of this.copies(thread))
      if (o.answers) {
        if (--o.answers.n < 1) delete o.answers;
        else if (o.answers.last?.id === id) o.answers.last = null;
      }
    if (this.thread?.id === id) this.thread = null;
    else if (this.thread?.messages)
      this.thread.messages = this.thread.messages.filter(others);
    this.threads.delete(id);
    this.mentions = this.mentions.filter((o) => others(o) && o.thread !== id);
    this.change("all");
  }
  tell(message) {
    if (!this.on || this.socket?.readyState !== 1) return false;
    this.socket.send(JSON.stringify(message));
    return true;
  }
  say(room, text, thread) {
    if (!text.trim() || !this.tell({ t: "decir", room, text, thread }))
      return false;
    this.sent = { room, text, ...(thread && { thread }) };
    return true;
  }
  /** Adds your reaction or takes it away. The page does not wait to show it. */
  react(id, kind) {
    const all = this.copies(id),
      [one] = all;
    if (!one) return;
    const on = !one.reactions?.some((r) => r.kind === kind && r.mine);
    if (!this.tell({ t: "reaccionar", id, kind, on })) return;
    for (const o of all) count(o, { kind, user: this.user, on }, true);
    this.change("reaction");
  }
  /** Opens the thread of a message, known here or not. */
  unfold(id) {
    const [root] = this.copies(id);
    this.thread = { id, root, messages: null };
    return this.tell({ t: "abrir", id });
  }
  fold() {
    this.thread = null;
  }
  adjust(change) {
    return this.tell({ t: "ajustar", ...change });
  }
  /** Who can be meant by an @: those who wrote here, then who is connected. */
  meant(room, text) {
    const start = text.toLowerCase(),
      found = new Map();
    const past = [
      ...(this.rooms.get(room)?.messages ?? []),
      ...(this.thread?.messages ?? []),
    ].reverse();
    for (const { user, name, faction, mine } of [...past, ...this.names])
      if (
        !mine &&
        user !== this.user &&
        user.toLowerCase().startsWith(start) &&
        !this.muted.includes(user) &&
        !found.has(user)
      )
        found.set(user, { user, name, faction });
    for (const p of this.rooms.get(room)?.group?.people ?? [])
      if (
        p.user !== this.user &&
        p.user.toLowerCase().startsWith(start) &&
        !this.muted.includes(p.user) &&
        !found.has(p.user)
      )
        found.set(p.user, p);
    const whole = (p) => p.user.toLowerCase() === start;
    const all = [...found.values()].sort((a, b) => whole(b) - whole(a));
    const crowd =
      this.settings?.admin &&
      (CROWD.find((w) => w === start) ?? CROWD[0].startsWith(start));
    if (!crowd) return all.slice(0, 6);
    // Last, so that nobody calls everybody by mistake, unless it is written.
    const one = { user: crowd === true ? CROWD[0] : crowd, all: true };
    return crowd === true
      ? [...all.slice(0, 5), one]
      : [one, ...all.slice(0, 5)];
  }
  /** A new letter, before the first word. */
  write(other) {
    const room = "@" + other.user;
    if (!this.rooms.has(room))
      this.rooms.set(room, { room, other, messages: [], seen: 0, draft: true });
    else this.reopen(room);
    return room;
  }
  read(room) {
    const r = this.rooms.get(room),
      last = r?.messages.at(-1)?.id ?? 0;
    if (!r || last <= r.seen) return;
    if (this.tell({ t: "visto", room, id: last })) r.seen = last;
  }
  unread(room) {
    const r = this.rooms.get(room);
    // What was said before your first visit is not news.
    if (!r || (!r.seen && place(room) < 2)) return 0;
    return r.messages.filter((m) => !m.mine && m.id > r.seen).length;
  }
  /** Fixes where reading stopped, before what is new counts as read. What comes
   * later does not move it. Returns whether there was something new. */
  pin(room) {
    if (!this.unread(room)) return false;
    const { seen, messages } = this.rooms.get(room);
    this.mark = { room, after: seen, last: messages.at(-1).id };
    return true;
  }
  /** The message under the mark, the next one if it was deleted, or nothing. */
  firstNew(room) {
    const { mark } = this;
    if (mark?.room !== room) return undefined;
    return this.rooms
      .get(room)
      ?.messages.find((m) => !m.mine && m.id > mark.after && m.id <= mark.last)
      ?.id;
  }
  readThread() {
    const { thread } = this,
      own = this.threads.get(thread?.id),
      last = thread?.messages?.at(-1)?.id;
    if (
      own?.unread &&
      last &&
      this.tell({ t: "visto", thread: own.id, id: last })
    )
      own.unread = 0;
  }
  /** Mentions among these messages have been read. */
  saw(messages) {
    for (const m of messages) if (this.forMe(m)) this.met.add(m.id);
    // The server only keeps up to which one everything was read.
    let last = this.mentionsSeen;
    for (const { id } of this.mentions) {
      if (id > last && !this.met.has(id)) break;
      last = Math.max(last, id);
    }
    if (
      last > this.mentionsSeen &&
      this.tell({ t: "visto", room: "menciones", id: last })
    )
      this.mentionsSeen = last;
  }
  get newMentions() {
    return this.mentions.filter(
      (m) => m.id > this.mentionsSeen && !this.met.has(m.id),
    );
  }
  /** What is new in your groups and who wants you in theirs. */
  get gathered() {
    let n = this.invites.length;
    for (const id of this.rooms.keys()) if (isGroup(id)) n += this.unread(id);
    return n;
  }
  /** What was said to you: your name with @ and answers in your threads. */
  get yours() {
    let n = this.newMentions.length;
    for (const o of this.threads.values()) n += o.unread;
    return n;
  }
  /** What deserves a number outside: your people, not the whole world. */
  get waiting() {
    let n = this.yours + this.invites.length;
    for (const [id, r] of this.rooms)
      if (id !== "mundo" && this.unread(id))
        // A mention was already counted.
        n += r.messages.filter(
          (m) => !m.mine && m.id > r.seen && !this.forMe(m),
        ).length;
    return n;
  }
}
