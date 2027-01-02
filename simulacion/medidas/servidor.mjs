// What the server counts by itself, in `annal`. Whatever a new mechanic notes
// there shows up in the report without touching anything here.
export default {
  id: "servidor",
  what: "Todo lo que el servidor anota por su cuenta",
  begin({ memo, world }) {
    memo.was = totals(world);
  },
  day({ memo, world }) {
    const now = totals(world);
    const more = Object.fromEntries(
      [...now]
        .map(([what, n]) => [what, n - (memo.was.get(what) ?? 0)])
        .filter(([, n]) => n),
    );
    memo.was = now;
    return more;
  },
};
const totals = (world) =>
  new Map(
    world
      .all("SELECT what, sum(n) AS n FROM annal GROUP BY what")
      .map((r) => [r.what, r.n]),
  );
