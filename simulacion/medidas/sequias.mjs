// How long the towns of those who play go without rain.
import { DAY, HOUR } from "../mundo.mjs";

export default {
  id: "sequias",
  what: "Horas sin lluvia en los pueblos de los que juegan",
  begin({ world: { db } }) {
    db.exec(`CREATE TEMP TABLE seco (province INTEGER, since REAL, until REAL);
      INSERT INTO seco SELECT province, since, until FROM main.happening WHERE kind='sequia';
      CREATE TEMP TRIGGER seca AFTER INSERT ON main.happening WHEN NEW.kind='sequia' BEGIN
        INSERT INTO seco VALUES (NEW.province, NEW.since, NEW.until);
      END;`);
  },
  day({ land, now, people, players, world }) {
    const dry = world.all("SELECT * FROM seco");
    world.db.prepare("DELETE FROM seco WHERE until<?").run(now);
    let towns = 0,
      hours = 0,
      hit = 0;
    for (const [id, { towns: own }] of people) {
      if (!players.has(id) || players.get(id).gone) continue;
      for (const t of own) {
        const where = land(t.x, t.y);
        const lost = dry
          .filter((d) => d.province === where)
          .reduce(
            (n, d) =>
              n +
              Math.max(
                0,
                Math.min(now, d.until) - Math.max(now - DAY, d.since),
              ),
            0,
          );
        towns++;
        hours += Math.min(24, lost / HOUR);
        hit += Number(lost > 0);
      }
    }
    return {
      pueblos: towns,
      horas: Math.round(hours),
      tocados: hit,
      provincias: new Set(dry.map((d) => d.province)).size,
    };
  },
};
