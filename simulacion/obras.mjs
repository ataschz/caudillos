// Other ways of paying for the great works, to see what would happen before
// changing any rule. Nothing of the game is touched: the numbers of the rules
// are changed on their way, here only. It is for dedicado.mjs.
//
//   second   two at once, and what the second one costs next to the usual (1.5)
//   hourly   the usual is paid to begin with, and the rest up to so many times
//            that bit by bit meanwhile. Without goods for an hour it waits
//   haste    with hourly: the rest is only for going so many times faster, and
//            without goods it goes on at its usual pace
//   short    so many times shorter, and as many times dearer
import { clock, HOUR, rule, STALLS, workAt } from "./mundo.mjs";
import { FIVE, sum } from "./jugadores.mjs";
import { dearer, PRICE } from "./variante.mjs";

/** Makes a world work like that. `tick` is for every hour. */
export function rework({ mundo }, people) {
  const ways = globalThis.__obras,
    { masters } = mundo,
    { begin } = masters;
  const jobs = (owner) =>
    mundo.sql
      .exec(
        "SELECT * FROM job WHERE kind='mayor' AND town IN (SELECT id FROM town WHERE owner=?) ORDER BY id",
        owner,
      )
      .toArray();
  masters.begin = (town, order, now) => {
    const going = jobs(town.owner);
    ways.now = dearer(going.length);
    try {
      return begin.call(masters, town, order, now);
    } finally {
      ways.now = 1;
      // The server puts those of a town one after the other.
      const last = jobs(town.owner).at(-1);
      if (going.length && last && last.id !== going.at(-1).id)
        mundo.sql.exec(
          "UPDATE job SET start=?, done=? WHERE id=?",
          now,
          now + last.each,
          last.id,
        );
    }
  };
  return {
    tick() {
      if (ways.hourly <= 1) return;
      for (const p of people)
        for (const job of jobs(p.id)) {
          const town = mundo.town(job.town);
          mundo.settle(town, clock.now);
          const level = 11 + (town.grand[job.what] ?? 0),
            work = STALLS.includes(job.what) ? 30 : workAt(job.what, town.land);
          const hours = (job.each / HOUR) * (1 - 1e-9);
          const due = FIVE.map(
            (r) =>
              ((Math.max(0, rule(PRICE, work, level, r)) * (ways.hourly - 1)) /
                hours) *
              ways.haste,
          );
          const lacks = due.some((n, r) => town.res[r] < n);
          // What is missing for the hour that went by, or what it goes ahead.
          const moves = lacks
            ? ways.haste > 1
              ? 0
              : HOUR
            : (1 - ways.haste) * HOUR;
          if (moves)
            mundo.sql.exec(
              "UPDATE job SET done=max(?, done+?) WHERE id=?",
              clock.now + 1000,
              moves,
              job.id,
            );
          const count = (what, n) => (p.book[what] = (p.book[what] ?? 0) + n);
          if (lacks) count("obra parada, horas", 1);
          else {
            town.res = town.res.map((v, r) => v - due[r]);
            p.drained(town.id, due);
            count("obras mayores", sum(due));
          }
          mundo.store(town);
        }
    },
  };
}
