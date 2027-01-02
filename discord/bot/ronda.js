// One look at the server: who named the bot since the last one, and an answer
// for each. It remembers what it needs in `sql`, so a round that is cut short is
// taken up by the next one without saying anything twice.
import { FORUMS, GUILD, KNOWN } from "../plan.js";
import { sheets, signed } from "./cartilla.js";
import {
  CAP,
  MODEL,
  briefing,
  clean,
  guess,
  request,
  think,
  topic,
} from "./pensar.js";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Answers for each person in an hour. */
export const EACH = 6;
/** Answers in one round. The rest wait for the next. */
const TURNS = 5;
/** Times the model is asked for one message, and times the answer is sent. */
const TRIES = 3;
/** Whatever is older than this is not answered any more. */
const STALE = HOUR;
const CONTEXT = 10;
const PAGE = 100;
const PAGES = 5;

const FORUM = 15;
const CATEGORY = 4;
/** Shows no preview of the links. */
const PLAIN = 4;

export const SAY = {
  failed: "No pude contestarte esta vez. Probá de nuevo en un rato.",
  // The free neurons start again at 00:00 UTC.
  closed:
    "Por hoy ya contesté todo lo que puedo. Sigo después de las 21, hora de Argentina.",
  noted: "Lo dejo anotado para averiguarlo.",
  stays: "Queda acá para que lo revisen.",
};

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS dato (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS canal (id TEXT PRIMARY KEY, visto TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS gasto (dia TEXT PRIMARY KEY, neuronas REAL NOT NULL);
CREATE TABLE IF NOT EXISTS aviso (quien TEXT, dia TEXT, PRIMARY KEY (quien, dia));
CREATE TABLE IF NOT EXISTS mencion (
  id TEXT PRIMARY KEY, canal TEXT NOT NULL, quien TEXT NOT NULL,
  hora INTEGER NOT NULL, estado TEXT NOT NULL DEFAULT 'pendiente',
  veces INTEGER NOT NULL DEFAULT 0, texto TEXT);
`;

/** Discord numbers its messages by the time they were written. */
const EPOCH = 1_420_070_400_000n;
export const stamp = (ms) => String((BigInt(ms) - EPOCH) << 22n);
const written = (id) => Number((BigInt(id) >> 22n) + EPOCH);
const later = (a, b) => (BigInt(a) > BigInt(b) ? a : b);
const after = (a, b) => BigInt(a) > BigInt(b);

/** Whether a message is for the bot. */
export const isFor = (m, me) =>
  !m.author.bot &&
  !m.webhook_id &&
  (m.type === 0 || m.type === 19) &&
  Boolean(m.mentions?.some((u) => u.id === me));

/**
 * @param {object} with
 * @param {(query: string, ...values: any[]) => object[]} with.sql
 * @param {(work: () => void) => void} with.atomic  all of it or nothing
 * @param {Function} with.ask    Discord, without waiting when it says to
 * @param {Function} with.run    the model
 * @param {Function} with.find   the pages of the Cartilla about a question, from
 *   library(), which has to outlive the round so that it is not read each time
 * @param {string}   with.guide  guia.md, for what the Cartilla does not tell
 */
export async function round({
  sql,
  atomic,
  ask,
  run,
  find,
  guide,
  model = MODEL,
  cap = CAP,
  clock = Date.now,
}) {
  const get = (key) =>
    sql("SELECT valor FROM dato WHERE clave=?", key)[0]?.valor;
  const set = (key, value) =>
    sql("INSERT OR REPLACE INTO dato VALUES (?, ?)", key, String(value));
  const today = () => new Date(clock()).toISOString().slice(0, 10);

  const start = clock();
  if (Number(get("pausa") ?? 0) > start) return;
  try {
    if (!get("yo")) set("yo", (await ask("GET", "/users/@me")).id);
    const me = get("yo");
    const [channels, { threads }] = await Promise.all([
      ask("GET", `/guilds/${GUILD}/channels`),
      ask("GET", `/guilds/${GUILD}/threads/active`),
    ]);
    // The first time, or after being off for a while, it starts from now.
    if (!(start - Number(get("ronda") ?? 0) < STALE))
      set("desde", stamp(start));
    set("ronda", start);
    const floor = later(get("desde"), stamp(start - STALE));
    tidy(start, floor);
    await listen({ channels, threads, floor, me });
    await reply({ channels, threads, me });
  } catch (cause) {
    if (!cause.retry) throw cause;
    set("pausa", clock() + 1000 * cause.retry);
  }

  /** Forgets what is of no more use. */
  function tidy(now, floor) {
    sql("DELETE FROM mencion WHERE hora<?", now - DAY);
    sql("DELETE FROM aviso WHERE dia<?", today());
    sql("DELETE FROM gasto WHERE dia<?", new Date(now - 7 * DAY).toISOString());
    for (const { id, visto } of sql("SELECT id, visto FROM canal"))
      if (!after(visto, floor)) sql("DELETE FROM canal WHERE id=?", id);
  }

  /** Writes down who named the bot. */
  async function listen({ channels, threads, floor, me }) {
    const team = KNOWN.moderación;
    const places = [...channels, ...threads].filter(
      (c) =>
        c.last_message_id &&
        c.type !== FORUM &&
        c.type !== CATEGORY &&
        c.id !== team &&
        c.parent_id !== team,
    );
    for (const { id, last_message_id: last } of places) {
      const [row] = sql("SELECT visto FROM canal WHERE id=?", id);
      let seen = later(row?.visto ?? "0", floor);
      for (let page = 0; page < PAGES && after(last, seen); page++) {
        let messages;
        try {
          messages = await ask(
            "GET",
            `/channels/${id}/messages?after=${seen}&limit=${PAGE}`,
          );
        } catch (cause) {
          if (cause.retry) throw cause;
          // A place that is closed to the bot stays closed: it goes on to the
          // next. With any other failure it is read again in a minute.
          if (cause.status !== 403 && cause.status !== 404) break;
          messages = [];
        }
        for (const m of messages) seen = later(m.id, seen);
        if (messages.length < PAGE) seen = later(last, seen);
        atomic(() => {
          for (const m of messages.filter((m) => isFor(m, me)))
            sql(
              "INSERT OR IGNORE INTO mencion (id, canal, quien, hora) VALUES (?, ?, ?, ?)",
              m.id,
              id,
              m.author.id,
              written(m.id),
            );
          sql("INSERT OR REPLACE INTO canal VALUES (?, ?)", id, seen);
        });
      }
    }
  }

  async function reply({ channels, threads, me }) {
    const waiting = sql(
      "SELECT * FROM mencion WHERE estado IN ('pendiente', 'enviando') ORDER BY hora, id LIMIT ?",
      TURNS,
    );
    const names = Object.fromEntries(channels.map((c) => [c.id, c.name]));
    for (const m of waiting) {
      const close = (state) =>
        sql("UPDATE mencion SET estado=?, texto=NULL WHERE id=?", state, m.id);
      if (clock() - m.hora > STALE) {
        close("callada");
        continue;
      }
      try {
        if (m.estado === "pendiente") {
          m.texto = await decide(m, { channels, threads, names, me });
          if (!m.texto) {
            close("callada");
            continue;
          }
          sql(
            "UPDATE mencion SET estado='enviando', veces=0, texto=? WHERE id=?",
            m.texto,
            m.id,
          );
        } else if (await wasSent(m, me)) {
          close("hecha");
          continue;
        }
        await send(m);
        close("hecha");
      } catch (cause) {
        if (cause.retry) throw cause;
        const [now] = sql("SELECT * FROM mencion WHERE id=?", m.id);
        // Discord refuses it for good, or it failed too many times.
        const refused = cause.status >= 400 && cause.status < 500;
        if (now.estado === "enviando" && (refused || now.veces >= TRIES))
          close("callada");
      }
    }
  }

  /** What to say, or nothing. */
  async function decide(m, { channels, threads, names, me }) {
    if (!m.veces) {
      const [{ n }] = sql(
        "SELECT count(*) n FROM mencion WHERE quien=? AND estado<>'callada' AND id<>? AND hora BETWEEN ? AND ?",
        m.quien,
        m.id,
        m.hora - HOUR,
        m.hora,
      );
      if (n >= EACH) return null;
    }
    if (m.veces >= TRIES) return SAY.failed;

    const messages = await ask(
      "GET",
      `/channels/${m.canal}/messages?before=${BigInt(m.id) + 1n}&limit=${CONTEXT}`,
    ).catch((cause) => {
      if (cause.status === 403 || cause.status === 404) return [];
      throw cause;
    });
    // It was deleted meanwhile, or the place was closed.
    if (messages[0]?.id !== m.id) return null;
    const thread = threads.find((t) => t.id === m.canal);
    const parent = names[thread?.parent_id];
    const forum = FORUMS.includes(parent);
    const place = thread
      ? `#${parent}, hilo "${thread.name}"`
      : `#${names[m.canal]}`;
    messages.reverse();
    const tried = () =>
      sql("UPDATE mencion SET veces=veces+1 WHERE id=?", m.id);
    const { asked, before } = topic({ messages, me, title: thread?.name });
    const found = await find(asked, before).catch((cause) => {
      tried();
      throw cause;
    });
    const input = request(
      model,
      guide,
      sheets(found),
      briefing({
        place,
        messages,
        me,
        names,
        now: clock(),
      }),
    );

    const day = today();
    const most = guess(model, input);
    if (!reserve(day, most)) return closed(m.quien, day);
    // Counted before asking: if the round dies here, it does not ask forever.
    tried();
    let said;
    try {
      const { neurons, read } = await think(run, model, input);
      // Without a figure, the guess stays: it is never less.
      if (neurons !== undefined) spend(day, neurons - most);
      said = read();
    } catch (cause) {
      // The free ones of the account ran out, whoever used them.
      if (/\b4006\b|daily free allocation/i.test(cause.message)) {
        spend(day, cap);
        return closed(m.quien, day);
      }
      throw cause;
    }
    if (!said.answers) return null;
    const page = said.knows ? said.page : "";
    const answer = signed(clean(said.text, { names }), page, found.pages);
    if (!answer || said.knows) return answer;
    if (forum) return `${answer} ${SAY.stays}`;
    const noted = await note(m, said.question || said.text);
    return noted ? `${answer} ${SAY.noted}` : answer;
  }

  function reserve(day, most) {
    const [row] = sql("SELECT neuronas FROM gasto WHERE dia=?", day);
    if ((row?.neuronas ?? 0) + most > cap) return false;
    spend(day, most);
    return true;
  }
  function spend(day, neurons) {
    sql(
      "INSERT INTO gasto VALUES (?, ?) ON CONFLICT (dia) DO UPDATE SET neuronas=max(0, neuronas+excluded.neuronas)",
      day,
      neurons,
    );
  }

  /** Says once to each person that there is no more for today. */
  function closed(who, day) {
    if (sql("SELECT 1 FROM aviso WHERE quien=? AND dia=?", who, day).length)
      return null;
    sql("INSERT INTO aviso VALUES (?, ?)", who, day);
    return SAY.closed;
  }

  /** Leaves the question to the team. It is worth less than the answer: if it
   * fails, the answer goes out without promising anything. */
  async function note(m, question) {
    const link = `https://discord.com/channels/${GUILD}/${m.canal}/${m.id}`;
    try {
      await ask("POST", `/channels/${KNOWN.moderación}/messages`, {
        content: `**No lo supe contestar:** ${clean(question, { longest: 300 })}\n${link}`,
        allowed_mentions: { parse: [] },
        flags: PLAIN,
        nonce: `n${m.id}`,
        enforce_nonce: true,
      });
      return true;
    } catch {
      return false;
    }
  }

  async function wasSent(m, me) {
    const messages = await ask(
      "GET",
      `/channels/${m.canal}/messages?after=${m.id}&limit=${PAGE}`,
    );
    return messages.some(
      (o) => o.author.id === me && o.message_reference?.message_id === m.id,
    );
  }

  async function send(m) {
    sql("UPDATE mencion SET veces=veces+1 WHERE id=?", m.id);
    await ask("POST", `/channels/${m.canal}/messages`, {
      content: m.texto,
      allowed_mentions: { parse: [], replied_user: true },
      message_reference: { message_id: m.id, fail_if_not_exists: false },
      flags: PLAIN,
      // Discord drops a second one with the same number.
      nonce: m.id,
      enforce_nonce: true,
    });
  }
}
