// The loyalty of each class of town, once the server keeps it. `leer` is the
// only thing to change if it ends up in another place.
import { sum } from "../jugadores.mjs";

const read = (row) => {
  const mood = JSON.parse(row.mood || "{}");
  return typeof mood === "number" ? mood : (mood.value ?? mood.v);
};
export default {
  id: "lealtad",
  what: "Lealtad según la clase del pueblo",
  begin({ memo, world }) {
    memo.has = world
      .all("SELECT name FROM pragma_table_info('town')")
      .some((c) => c.name === "mood");
  },
  day({ memo, players, world }) {
    if (!memo.has) return null;
    const groups = {};
    for (const row of world.all(
      "SELECT t.id, t.owner, t.city, t.mood, p.home FROM town t JOIN player p ON p.id=t.owner",
    )) {
      const p = players.get(row.owner);
      const value = read(row);
      if (!p || !Number.isFinite(value)) continue;
      const what = p.gone
        ? "de gente que se fue"
        : row.city
          ? "ciudad"
          : row.home === row.id
            ? `propio, ${p.kind}`
            : "otro pueblo";
      (groups[what] ??= []).push(value);
    }
    return Object.fromEntries(
      Object.entries(groups).map(([what, list]) => [
        what,
        {
          pueblos: list.length,
          promedio: Math.round(sum(list) / list.length),
          bajo60: list.filter((v) => v < 60).length,
          bajo25: list.filter((v) => v < 25).length,
        },
      ]),
    );
  },
};
