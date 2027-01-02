// Each siege, from the camp to its end: how big the town was, how long it took
// to close the circle, to rise and to change hands, and who was left with
// nothing. Everything in hours of the clock, and without names.
import { DAY, HOUR, rule } from "../mundo.mjs";

const NEWS = "main.sitio";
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
    // was not there.
    db.exec(`CREATE TEMP TABLE cerco (town INTEGER, since REAL, owner TEXT, city INTEGER, gente INTEGER, tropa INTEGER, lealtad REAL, unico INTEGER, pide REAL, cierra REAL, alza REAL, termina REAL, como TEXT, PRIMARY KEY (town, since));
      CREATE TEMP TABLE trato (at REAL);
      CREATE TEMP TABLE expulsado (at REAL, owner TEXT);
      CREATE TEMP TRIGGER cercan AFTER INSERT ON ${NEWS} WHEN NEW.stage<>'libre' BEGIN
        INSERT OR IGNORE INTO cerco SELECT id, NEW.since, owner, city, people, troops->>0+troops->>1+troops->>2, mood->>'value', owner IS NOT NULL AND (SELECT count(*) FROM town o WHERE o.owner=t.owner AND o.city=0)=1, NULL, NULL, NULL, NULL, NULL FROM town t WHERE id=NEW.town;
        UPDATE cerco SET pide=NEW.state->>'need', cierra=ifnull(cierra, CASE WHEN NEW.state->>'closed' THEN ahora() END), alza=ifnull(alza, CASE WHEN NEW.stage='alzado' THEN ahora() END) WHERE ${WHERE};
      END;
      CREATE TEMP TRIGGER levantan AFTER DELETE ON ${NEWS} WHEN OLD.stage<>'libre' BEGIN
        UPDATE cerco SET termina=ahora() WHERE town=OLD.town AND since=OLD.since;
      END;
      CREATE TEMP TRIGGER cambian AFTER INSERT ON main.traspaso BEGIN
        UPDATE cerco SET termina=ahora(), como=CASE WHEN NEW.winner IS NULL THEN 'libre' ELSE 'tomado' END WHERE town=NEW.town AND since=(SELECT max(since) FROM cerco WHERE town=NEW.town);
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
    const sieges = world.all("SELECT * FROM cerco ORDER BY since").map((s) => {
      const key = `${s.town} ${s.since}`;
      // Whether somebody was there when it began, and not now.
      if (!memo.active.has(key)) memo.active.set(key, plays(s.owner));
      const hours = (t) =>
        t === null ? undefined : Math.round((10 * (t - s.since)) / HOUR) / 10;
      return {
        activo: memo.active.get(key),
        alza: hours(s.alza),
        cierra: hours(s.cierra),
        ciudad: s.city > 0,
        como:
          s.como ??
          (s.termina === null
            ? "sigue"
            : s.alza === null
              ? "levantado"
              : "recuperado"),
        empieza: day(s.since),
        gente: s.gente,
        lealtad: Math.round(s.lealtad ?? 0),
        pide: s.pide,
        termina: hours(s.termina),
        tropa: s.tropa,
        unico: Boolean(s.unico),
      };
    });
    const outs = world.all("SELECT * FROM expulsado ORDER BY at");
    for (const o of outs)
      if (!memo.active.has(`${o.owner} ${o.at}`))
        memo.active.set(`${o.owner} ${o.at}`, plays(o.owner));
    return {
      afuera: outs.map((o) => ({
        activo: memo.active.get(`${o.owner} ${o.at}`),
        dia: day(o.at),
      })),
      sitios: sieges,
      tratos: world.all("SELECT count(*) AS n FROM trato")[0].n,
    };
  },
};
