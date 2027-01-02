// Each siege, from the camp to its end: how big the town was, how long it took
// to close the circle, to rise and to change hands, and who was left with
// nothing. Everything in hours of the clock, and without names.
import { DAY, HOUR, rule } from "../mundo.mjs";

const NEWS = "main.sitio";
const men = (row) => `${row}.troops->>0+${row}.troops->>1+${row}.troops->>2`;
const WHERE = "town=NEW.town AND since=NEW.since";
export default {
  id: "sitios",
  what: "Sitios, cuánto aguantan y quiénes quedan afuera",
  begin({ memo, world: { all, bindings, db } }) {
    memo.has = all("SELECT name FROM sqlite_master WHERE name='afuera'").length;
    const began = Date.parse(bindings.DOMINIOS_REVISION ?? "");
    if (!(memo.has && began)) return void (memo.has = false);
    memo.opens = began + rule(530) * HOUR;
    // The server writes the whole row again each hour, so what begins is what
    // was not there. It has to be asked: an OR IGNORE in here would not count,
    // because the one of the server wins.
    db.exec(`CREATE TEMP TABLE cerco (town INTEGER, since REAL, owner TEXT, city INTEGER, gente INTEGER, tropa INTEGER, lealtad REAL, unico INTEGER, pide REAL, cierra REAL, alza REAL, termina REAL, como TEXT, escudo REAL, PRIMARY KEY (town, since));
      CREATE TEMP TABLE tropa (camp INTEGER PRIMARY KEY, town INTEGER, since REAL, fue INTEGER, queda INTEGER, hambre REAL, vianda REAL);
      CREATE TEMP TABLE trato (at REAL);
      CREATE TEMP TABLE expulsado (at REAL, owner TEXT);
      CREATE TEMP TRIGGER cercan AFTER INSERT ON ${NEWS} WHEN NEW.stage<>'libre' BEGIN
        INSERT INTO cerco SELECT id, NEW.since, owner, city, people, troops->>0+troops->>1+troops->>2, mood->>'value', owner IS NOT NULL AND (SELECT count(*) FROM town o WHERE o.owner=t.owner AND o.city=0)=1, NULL, NULL, NULL, NULL, NULL, (SELECT shield FROM player p WHERE p.id=t.owner) FROM town t WHERE id=NEW.town AND NOT EXISTS (SELECT 1 FROM cerco WHERE ${WHERE});
        UPDATE cerco SET pide=NEW.state->>'need', cierra=ifnull(cierra, CASE WHEN NEW.state->>'closed' THEN ahora() END), alza=ifnull(alza, CASE WHEN NEW.stage='alzado' THEN ahora() END) WHERE ${WHERE};
      END;
      CREATE TEMP TRIGGER levantan AFTER DELETE ON ${NEWS} WHEN OLD.stage<>'libre' BEGIN
        UPDATE cerco SET termina=ahora() WHERE town=OLD.town AND since=OLD.since;
      END;
      CREATE TEMP TRIGGER cambian AFTER INSERT ON main.traspaso BEGIN
        UPDATE cerco SET termina=ahora(), como=CASE WHEN NEW.winner IS NULL THEN 'libre' ELSE 'tomado' END WHERE town=NEW.town AND since=(SELECT max(since) FROM cerco WHERE town=NEW.town);
      END;
      CREATE TEMP TRIGGER acampan AFTER INSERT ON main.campamento BEGIN
        INSERT INTO tropa VALUES (NEW.id, NEW.town, NEW.since, ${men("NEW")}, ${men("NEW")}, NULL, NULL);
      END;
      CREATE TEMP TRIGGER quedan_menos AFTER UPDATE OF troops ON main.campamento BEGIN
        UPDATE tropa SET fue=max(fue, ${men("NEW")}), queda=${men("NEW")} WHERE camp=NEW.id;
        UPDATE tropa SET hambre=ahora() WHERE camp=NEW.id AND hambre IS NULL AND NEW.food<=0 AND ${men("NEW")}<${men("OLD")};
        UPDATE tropa SET vianda=ahora() WHERE camp=NEW.id AND vianda IS NULL AND NEW.food>OLD.food;
      END;
      CREATE TEMP TRIGGER pactan AFTER INSERT ON main.tregua BEGIN
        INSERT INTO trato VALUES (ahora());
      END;
      CREATE TEMP TRIGGER quedan AFTER INSERT ON main.afuera BEGIN
        INSERT INTO expulsado VALUES (ahora(), NEW.owner);
      END;`);
  },
  day({ memo, players, world }) {
    if (!memo.has) return null;
    const plays = (id) => Boolean(players.get(id) && !players.get(id).gone);
    memo.active ??= new Map();
    /** Days since sieges were open: three after the revision. */
    const day = (t) => Math.round((100 * (t - memo.opens)) / DAY) / 100;
    const camps = world.all("SELECT * FROM tropa");
    const sieges = world.all("SELECT * FROM cerco ORDER BY since").map((s) => {
      const key = `${s.town} ${s.since}`;
      // Whether somebody was there when it began, and not now.
      if (!memo.active.has(key)) memo.active.set(key, plays(s.owner));
      // All who camped there until it ended, whoever they were.
      const mine = camps.filter(
        (c) =>
          c.town === s.town &&
          c.since >= s.since &&
          c.since <= (s.termina ?? Infinity),
      );
      const hours = (t) =>
        t === null ? undefined : Math.round((10 * (t - s.since)) / HOUR) / 10;
      const first = (list, what) => {
        const all = list.flatMap((c) => c[what] ?? []);
        return all.length ? hours(Math.min(...all)) : undefined;
      };
      return {
        activo: memo.active.get(key),
        acampan: mine.reduce((n, c) => n + c.fue, 0),
        alza: hours(s.alza),
        cierra: hours(s.cierra),
        ciudad: s.city > 0,
        clase: players.get(s.owner)?.kind,
        como:
          s.como ??
          (s.termina === null
            ? "sigue"
            : s.alza === null
              ? "levantado"
              : "recuperado"),
        empieza: day(s.since),
        // Days since their welcome ended, or under 0 if it had not.
        escudo:
          s.escudo === null
            ? undefined
            : Math.round((10 * (s.since - s.escudo)) / DAY) / 10,
        gente: s.gente,
        // When they began to leave for lack of food, and when a cart came.
        hambre: first(mine, "hambre"),
        lealtad: Math.round(s.lealtad ?? 0),
        pide: s.pide,
        pierden: mine.reduce((n, c) => n + c.fue - c.queda, 0),
        termina: hours(s.termina),
        tropa: s.tropa,
        unico: Boolean(s.unico),
        vianda: first(mine, "vianda"),
      };
    });
    const outs = world.all("SELECT * FROM expulsado ORDER BY at");
    for (const o of outs)
      if (!memo.active.has(`${o.owner} ${o.at}`))
        memo.active.set(`${o.owner} ${o.at}`, plays(o.owner));
    return {
      afuera: outs.map((o) => ({
        activo: memo.active.get(`${o.owner} ${o.at}`),
        clase: players.get(o.owner)?.kind,
        dia: day(o.at),
      })),
      sitios: sieges,
      tratos: world.all("SELECT count(*) AS n FROM trato")[0].n,
    };
  },
};
