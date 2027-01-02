// A copy like the one of the real world, with nobody real in it: some simulated
// caudillos play for a few days and the server makes the copy itself. It is for
// trying the rest without anybody's data.
//
//   node simulacion/inventar.mjs --gente 40 --dias 2
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { WORLDS } from "./carpetas.mjs";
import { clock, DAY, seed, world } from "./mundo.mjs";
import { CLASSES, Player } from "./jugadores.mjs";

const args = process.argv.slice(2);
const value = (name, other) =>
  args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : other;
const many = Number(value("gente", 40)),
  days = Number(value("dias", 2)),
  file = resolve(value("salida", `${WORLDS}/inventada.json.gz`));

const from = Date.UTC(2027, 0, 1, 12);
clock.now = from;
const w = world({ brisk: true, start: from }),
  rnd = seed(Number(value("semilla", 1)));
await w.ask("caudillos");
const kinds = Object.keys(CLASSES);
const turns = Array.from({ length: many }, (_, n) => {
  const leader = {
    emblem: 0,
    faction: n % 5,
    first: "Sim",
    last: String(n),
    portrait: 0,
    skill: n % 4,
  };
  const kind = kinds[n % 4];
  return [
    from + (rnd() * DAY) / 4,
    new Player(w, `sim-${n}`, { kind, leader, rnd, user: `Inventado${n}` }),
  ];
});
const end = from + days * DAY;
for (;;) {
  turns.sort((a, b) => a[0] - b[0]);
  const [t, p] = turns[0];
  if (t > end) break;
  await w.until(t);
  await p.visit();
  turns[0][0] = p.next();
}
await w.until(end);
// So that there is also an offer waiting and somebody on the way to fight.
const late = turns
  .map(([, p]) => p)
  .filter((p) => p.kind === "fuerte" && p.towns?.length);
for (const [n, p] of late.entries()) {
  await p.order("estado");
  const [t] = p.towns;
  if (n % 2)
    await p.order("ofrecer", {
      town: t.id,
      give: 1,
      given: 20,
      ask: 0,
      asked: 20,
      to: 0,
    });
  else await p.hunt();
}
const { data } = await w.ask("respaldo");
const minutes = { casual: 40, liviano: 200, medio: 600, fuerte: 2000 };
const visits = turns.map(([, p]) => ({
  id: p.id,
  began: from,
  last: end,
  minutes: minutes[p.kind],
  days: 1 + Math.floor(days),
}));
mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
writeFileSync(file, gzipSync(JSON.stringify({ ...data, visits })), {
  mode: 0o600,
});
console.log(
  `Copia inventada en ${file}: ${many} caudillos, ${days} días, ${w.faults.total} fallas`,
);
w.close();
if (w.faults.total) {
  console.error([...w.faults.seen]);
  process.exit(1);
}
