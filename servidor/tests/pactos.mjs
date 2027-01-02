// Two pairs of neighbours with the revision going on, for the tests of pacts.
import { open, row, town } from "./niebla.mjs";

export const HASTE = 8000;
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export const [HOME, THEIRS, FRIEND, THIRD] = row(0, 6, 3, 9);
export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const WIDE = [3, 4, 4, 4, 4, 8, 8, 5, 2, 3, ...new Array(6).fill(0), 3];

/** Persona0 and Persona2 are of the same faction, and the rest are not. `since`
 * is how long ago the revision began, or nothing if it has no date. */
export async function country(
  t,
  { haste = HASTE, since = 400 * DAY, ...more } = {}
) {
  const env =
    since === null
      ? {}
      : { DOMINIOS_REVISION: new Date(Date.now() - since).toISOString() };
  const all = await open(t, {
    env,
    factions: [2, 3, 2, 4],
    haste,
    riders: 3,
    rows: [
      town(1, 0, HOME),
      town(2, 1, THEIRS, {
        levels: WIDE,
        res: new Array(5).fill(1000),
      }),
      town(3, 2, FRIEND),
      town(4, 3, THIRD),
    ],
    ...more,
  });
  await all.edit(["UPDATE town SET riders=3 WHERE id=2"]);
  const pact = (n, order, refused) =>
    all.ask(n, { op: "pactar", ...order }, refused);
  const propose = (user, parte, refused) =>
    pact(0, { parte, que: "proponer", town: 1, user }, refused);
  /** Persona0 proposes it to somebody, who says yes. */
  const sign = async (n = 1, parte = 0) => {
    await propose(`Persona${n}`, parte);
    const { pactos } = await all.wait(n, (s) => s.pactos.recibidas.length);
    return await pact(n, { id: pactos.recibidas[0].id, que: "aceptar" });
  };
  const attack = ([x, y], order = {}, refused = undefined) =>
    all.ask(
      0,
      {
        kind: "ataque",
        op: "marchar",
        town: 1,
        troops: [5, 0, 0],
        x,
        y,
        ...order,
      },
      refused
    );
  return { ...all, attack, pact, propose, sign };
}
export const heard = ({ reports }, que) =>
  reports.filter((r) => r.kind === "alianza" && r.que === que);
export const spying = ([x, y]) => ({
  modo: "espiar",
  op: "chasqui",
  town: 1,
  x,
  y,
});
/** Writes pacts straight on the disk. */
export const signed = (a, b) => [
  "INSERT INTO alianza (a,b,since) VALUES (?,?,?)",
  [`persona-${a}`, `persona-${b}`, Date.now()],
];
