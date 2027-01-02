// What war costs, and what a second town does: where all that they make goes,
// for those who besiege and for the others who play as much, for those with one
// town and with more. See cuentas.mjs.
import { account } from "../cuentas.mjs";
import { CLASSES, sum } from "../jugadores.mjs";

export default {
  id: "guerra",
  what: "A dónde va lo que producen los que sitian y los demás",
  day({ memo, now, people, players, world }) {
    const out = { extras: extras({ memo, now, people, players, world }) };
    const given = world.mundo.score?.given?.(now) ?? new Map();
    memo.first ??= new Map(given);
    for (const [id, p] of players) {
      if (p.gone) continue;
      // Everybody's accounts begin the first night that they are seen.
      const { book } = p;
      if (book) p.book = {};
      else account(p);
      const has = people.get(id);
      if (!book?.horas || !has || !(p.kind in CLASSES)) continue;
      const own = has.towns.filter((t) => !t.city);
      const more = p.towns.slice(1),
        guard = own.slice(1).map((t) => sum(JSON.parse(t.troops).slice(0, 3)));
      for (const side of [
        Object.keys(p.memo.besieged ?? {}).length ? "sitia" : "resto",
        own.length > 1 ? "dos" : "uno",
        // Who wants another town is drawn by lot, so this compares alike with
        // alike, whether they got it or not.
        p.conducts.some((c) => c.id === "funda") ? "quiere" : "no quiere",
      ]) {
        const into = (out[`${p.kind}|${side}`] ??= {
          n: 0,
          tropa: 0,
          guardia: 0,
          puntos: 0,
          pueblos: 0,
          leales: [],
          cuentas: {},
        });
        into.n++;
        into.tropa += has.troops;
        into.guardia += sum(guard);
        into.pueblos += own.length;
        into.puntos += (given.get(id) ?? 0) - (memo.first.get(id) ?? 0);
        if (side === "dos")
          into.leales.push(
            ...more.flatMap((t) => Math.round(t.loyalty?.value ?? -1)),
          );
        for (const [k, v] of Object.entries(book))
          into.cuentas[k] = (into.cuentas[k] ?? 0) + v;
      }
    }
    return out;
  },
};

/** The towns that anybody got besides their first one, and what became of them:
 * in which day, how, and in which one they lost it and to whom. */
function extras({ memo, now, people, players, world }) {
  const day = Math.round((10 * (now - world.start)) / 86_400_000) / 10;
  const isFirst = !memo.extras;
  memo.extras ??= [];
  memo.owners ??= new Map();
  const owners = new Map();
  for (const [id, { towns }] of people)
    for (const t of towns) if (!t.city) owners.set(t.id, id);
  for (const e of memo.extras)
    if (e.pierde === undefined && owners.get(e.town) !== e.owner) {
      e.pierde = day;
      e.como = owners.has(e.town) ? "se lo toman" : "lo deja";
      e.activo = !players.get(e.owner)?.gone;
    }
  for (const [id, { towns }] of people) {
    const p = players.get(id);
    const own = towns.filter((t) => !t.city);
    if (!p || p.gone || own.length < 2) continue;
    const had = own.filter((t) => memo.owners.get(t.id) === id);
    // Of those they have when it begins, the first is the one they live in.
    for (const t of isFirst ? own.slice(1) : own)
      if (isFirst || !had.includes(t))
        memo.extras.push({
          town: t.id,
          owner: id,
          clase: p.kind,
          desde: day,
          origen: isFirst
            ? "ya lo tenía"
            : memo.owners.has(t.id)
              ? "lo tomó"
              : "lo fundó",
        });
  }
  for (const [town, id] of owners) memo.owners.set(town, id);
  // Nobody is named in the results.
  return memo.extras.map(({ owner: _, town: __, ...rest }) => ({
    ...rest,
    sigue: rest.pierde === undefined,
  }));
}
