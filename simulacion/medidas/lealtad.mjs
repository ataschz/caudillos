// The loyalty of each class of town, as the server left it the last time it
// looked at it. Before that it is -1.
import { DAY, rule } from "../mundo.mjs";
import { sum } from "../jugadores.mjs";

/** How many of some towns are low, and what they give for it. */
const low = (values) => ({
  pueblos: values.length,
  promedio: Math.round((10 * sum(values)) / (values.length || 1)) / 10,
  bajo60: values.filter((v) => v < 60).length,
  bajo30: values.filter((v) => v < 30).length,
  rinde: sum(values.map((v) => rule(501, v))) / (values.length || 1),
});

export default {
  id: "lealtad",
  what: "Lealtad según la clase del pueblo",
  begin({ memo, world }) {
    memo.has = world
      .all("SELECT name FROM pragma_table_info('town')")
      .some((c) => c.name === "mood");
  },
  day({ memo, now, players, world }) {
    if (!memo.has) return null;
    memo.days = (memo.days ?? 0) + 1;
    const groups = {};
    for (const row of world.all(
      "SELECT id, owner, city, mood, id=MIN(id) FILTER (WHERE city=0) OVER (PARTITION BY owner) AS first FROM town WHERE owner IS NOT NULL",
    )) {
      const p = players.get(row.owner);
      const { value = -1 } = JSON.parse(row.mood);
      if (!p || value < 0) continue;
      const what = p.gone
        ? "de gente que se fue"
        : row.city
          ? "ciudad"
          : row.first
            ? `propio, ${p.kind}`
            : "otro pueblo";
      (groups[what] ??= []).push(value);
    }
    const answer = Object.fromEntries(
      Object.entries(groups).map(([what, list]) => [what, low(list)]),
    );
    if (memo.days !== 1 && memo.days % 7) return answer;
    // Once a week, as it is right now for each of those who still play: what is
    // kept is from the last time somebody looked.
    const all = [...players]
      .filter(([, p]) => !p.gone && p.now?.towns?.length)
      .map(([id, p]) => ({
        often: p.often ?? p.class.visits * (1 - p.class.skip),
        recent: p.came > now - 2 * DAY,
        towns: world.mundo
          .view(id, now, false)
          .towns.filter((t) => !t.city && t.loyalty)
          .sort((a, b) => a.id - b.id)
          .map((t) => t.loyalty.value),
      }));
    const values = (some) => low(some.flatMap((p) => p.towns));
    const people = (some) => ({
      caudillos: some.length,
      conAlgunoBajo60: some.filter((p) => p.towns.some((v) => v < 60)).length,
      conAlgunoBajo30: some.filter((p) => p.towns.some((v) => v < 30)).length,
    });
    answer.ahora = {
      juegan: values(all),
      entraronHace48: values(all.filter((p) => p.recent)),
      primeros: low(all.flatMap((p) => p.towns.slice(0, 1))),
      deMas: low(all.flatMap((p) => p.towns.slice(1))),
      menosDeUnaVez: people(all.filter((p) => p.often < 1)),
      unaVezOMas: people(all.filter((p) => p.often >= 1)),
    };
    return answer;
  },
};
