// Who is in the game, who was left without a town, and who takes them.
import { DAY } from "../mundo.mjs";
import { CLASSES, sum } from "../jugadores.mjs";

const KINDS = Object.keys(CLASSES);
const zero = () => Object.fromEntries(KINDS.map((k) => [k, 0]));
const mean = (list) => (list.length ? sum(list) / list.length : 0);
const middle = (list) =>
  [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;
const round = (n) => Math.round(n * 10) / 10;

export default {
  id: "pueblos",
  what: "Activos, pueblos que cambian de dueño y tropa",
  begin({ world: { db } }) {
    // `quedan` is how many towns are left to whoever lost this one.
    db.exec(`CREATE TEMP TABLE cambio (at REAL, town INTEGER, city INTEGER, was TEXT, now TEXT, quedan INTEGER);
      CREATE TEMP TRIGGER pasa AFTER UPDATE OF owner ON main.town WHEN OLD.owner IS NOT NEW.owner BEGIN
        INSERT INTO cambio VALUES (ahora(), NEW.id, NEW.city, OLD.owner, NEW.owner, (SELECT count(*) FROM town WHERE owner=OLD.owner));
      END;
      CREATE TEMP TRIGGER cae AFTER DELETE ON main.town WHEN OLD.owner IS NOT NULL BEGIN
        INSERT INTO cambio VALUES (ahora(), OLD.id, OLD.city, OLD.owner, NULL, (SELECT count(*) FROM town WHERE owner=OLD.owner));
      END;`);
  },
  day({ memo, now, people, players, world }) {
    const taken = (memo.taken ??= new Map());
    const out = {
      pueblos: 0,
      ciudades: 0,
      deActivos: 0,
      deIdos: 0,
      perdidos: 0,
      afuera: zero(),
      afueraIdos: 0,
    };
    for (const c of world.all("SELECT * FROM cambio ORDER BY at")) {
      const old = players.get(c.was);
      if (c.now) {
        out[c.city ? "ciudades" : "pueblos"]++;
        taken.set(c.town, c.now);
      } else {
        out.perdidos++;
        taken.delete(c.town);
      }
      if (!c.was) continue;
      const played = old && !old.gone;
      if (c.now) out[played ? "deActivos" : "deIdos"]++;
      if (c.quedan) continue;
      if (played) out.afuera[old.kind]++;
      else out.afueraIdos++;
    }
    world.db.exec("DELETE FROM cambio");
    const active = zero(),
      troops = Object.fromEntries(KINDS.map((k) => [k, []])),
      levels = Object.fromEntries(KINDS.map((k) => [k, []])),
      all = [];
    for (const [id, p] of players) {
      if (p.gone) continue;
      active[p.kind]++;
      const has = people.get(id);
      if (!has) continue;
      troops[p.kind].push(has.troops);
      levels[p.kind].push(
        Math.max(0, ...has.towns.map((t) => (t.city ? 0 : sum(t.levels)))),
      );
      // Each town that was taken needs a garrison: one for every six
      // neighbours and never less than fifteen, as the plan says.
      const won = has.towns.filter((t) => taken.get(t.id) === id);
      const guard = sum(won.map((t) => Math.max(15, Math.ceil(t.people / 6))));
      all.push({
        towns: has.towns.length,
        won: won.length,
        troops: has.troops,
        free: has.troops - guard,
      });
    }
    const top = [...all]
      .sort((a, b) => b.won - a.won || b.towns - a.towns || b.troops - a.troops)
      .slice(0, 10);
    const [most] = [...all].sort(
      (a, b) => b.towns - a.towns || b.troops - a.troops,
    );
    return {
      ...out,
      activos: active,
      niveles: Object.fromEntries(KINDS.map((k) => [k, middle(levels[k])])),
      tropa: Object.fromEntries(KINDS.map((k) => [k, middle(troops[k])])),
      mayores: {
        pueblos: round(mean(top.map((c) => c.towns))),
        tomados: round(mean(top.map((c) => c.won))),
        tropa: round(mean(top.map((c) => c.troops))),
        libre: round(mean(top.map((c) => c.free))),
      },
      // The one who has the most towns, and what they could still send out.
      primero: most && {
        pueblos: most.towns,
        tomados: most.won,
        tropa: most.troops,
        libre: most.free,
      },
      mayor: {
        pueblos: Math.max(0, ...all.map((c) => c.towns)),
        tropa: Math.max(0, ...all.map((c) => c.troops)),
      },
      dia: round((now - world.start) / DAY),
    };
  },
};
