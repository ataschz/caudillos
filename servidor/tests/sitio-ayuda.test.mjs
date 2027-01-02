import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  HOUR,
  march,
  open,
  PLACES,
  RICH,
  RUSH,
  sleep,
  still,
  told,
  town,
} from "./cerco.mjs";

// Who is asked for help in a siege, what they may do about it, and what those
// outside find out. See servidor/src/parlamento.ts.

const plea = { op: "cerco", que: "pedir", town: 2, user: "Persona2" };
const help = {
  ...march(2, [60, 0, 0]),
  food: 4000,
  op: "defender",
  town: 3,
};
/** The besieger, the besieged and somebody who has no pact with them. */
const THREE = [
  town(1, 0, [300, 20, 0, 0], RICH),
  town(2, 1, [30, 0, 0, 0], RICH),
  town(3, 2, [200, 20, 0, 0], RICH),
];

test("Whoever was asked for help goes in, until the siege is over", async (t) => {
  const { ask, camp, until } = await open(t, { rows: THREE });
  // Sixty do not close it, so every chasqui gets out.
  const { camps } = await camp(0, besiege(2, [60, 0, 0]));
  await ask(2, help, "ningún pueblo de tu facción");
  await ask(1, plea);
  // To each one, only one at a time.
  await ask(1, plea, "Ya va un chasqui a pedirle ayuda a Persona2");
  const friend = await until(2, (s) => told(s, "auxilio"), 30);
  const [known] = friend.cercos;
  assert.ok(known.llamado && known.amigo && !known.camps.length);
  await ask(2, help);
  const gone = await until(2, (s) => !s.marches.length, 30);
  assert.ok(gone.towns[0].troops[0] < 150, "they stay there");
  await sleep(HOUR);
  assert.ok((await ask(2)).towns[0].troops[0] < 150);
  await ask(0, { camp: camps[0].id, op: "cerco", que: "levantar" });
  const back = await until(
    2,
    (s) => !s.marches.length && s.towns[0].troops[0] === 200,
    30
  );
  const why = back.reports.find((r) => r.kind === "auxilio" && r.why);
  assert.equal(why?.why, "sitio", JSON.stringify(back.reports));
  await ask(2, help, "ningún pueblo de tu facción");
});

test("Those inside see how many camp there, and a mangrullo what they are", async (t) => {
  const { ask, camp, edit } = await open(t, { rows: THREE });
  await camp(0, besiege(2, [60, 0, 0]));
  const tent = async () => (await ask(1)).cercos[0].camps[0];
  const few = await tent();
  assert.deepEqual([few.tropa, few.troops], [60, undefined]);
  // Their own soldiers, they always know.
  assert.equal((await ask(0)).cercos[0].camps[0].troops[0], 60);
  const around = (await ask(2, { mapa: true, op: "estado" })).map.sitios;
  assert.deepEqual(
    around.map((s) => [s.town, s.quienes, s.tropa]),
    [[2, ["Persona0"], undefined]]
  );
  const [x, y] = PLACES[1];
  await edit([
    "INSERT INTO post (owner,town,kind,name,x,y,troops,food,at,refill,chest,warned,due,passed) VALUES ('persona-1',2,1,'Atalaya',?,?,'[5,0,0]',900,?,0,'[0,0,0,0,0]',0,0,'[]')",
    [x + 1, y + 1, Date.now()],
  ]);
  assert.equal((await tent()).troops?.[0], 60);
});

test("A proposal that leaves a closed town may be read by those outside", async (t) => {
  const { ask, camp, edit } = await open(t, {
    rows: THREE,
    // Those outside only look out for an hour.
    rush: RUSH / 20,
  });
  await camp(0, besiege(2, [250, 0, 0]), still(2, 60));
  const propose = {
    op: "pactar",
    parte: 0,
    que: "proponer",
    town: 2,
    user: "Persona2",
  };
  let state;
  // Half of them get through, and then it is as if nobody had gone.
  for (let n = 0; n < 12 && !(state && told(state, "atrapado")); n++) {
    if (state) {
      await edit(
        "DELETE FROM propuesta",
        "DELETE FROM march WHERE owner='persona-1'",
        still(2, 60)
      );
    }
    state = await ask(1, propose);
  }
  await ask(1, propose, "están atentos");
  assert.equal(told(state, "atrapado").user, "Persona2");
  assert.deepEqual(state.pactos.mandadas, [], "it got lost");
  const read = told(await ask(0), "interceptado");
  assert.deepEqual([read.what, read.user], ["propuesta", "Persona2"]);
  assert.equal(read.parte, undefined);
});

test("A promise not to fight for some days does not make them friends", async (t) => {
  const { ask, edit } = await open(t, { rows: THREE });
  await edit(
    `INSERT INTO tregua (a,b,until) VALUES ('persona-0','persona-1',${Date.now() + 9e6})`
  );
  const [x, y] = PLACES[1];
  const look = (modo) => ({ modo, op: "chasqui", town: 1, x, y });
  await ask(1, { aliados: true, op: "visitas", resto: false });
  await ask(0, look("visitar"), "no recibe visitas");
  const { marches } = await ask(0, look("espiar"));
  assert.equal(marches.length, 1);
});
