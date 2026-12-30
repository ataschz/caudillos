// The medals of those who give a hand: who has one, what it says and where.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { award, decorated, insignia, merit, meritOf } from "../src/insignia.js";
import { inviteSheet } from "../src/invitaciones.js";
import { scoreSheet } from "../src/marcador.js";

const TEXT = "hizo la interfaz y el arte de las obras";
const picture = "<i class=tile></i>";

test("Only who has one wears it, however their name is written", () => {
  award([{ user: "Rosa", text: TEXT }]);
  assert.equal(meritOf("rosa"), `Colaborador: ${TEXT}`);
  assert.match(insignia("ROSA"), /data-tip="Colaborador: hizo la interfaz/);
  for (const nobody of ["Rosaura", "", null, undefined, "constructor"]) {
    assert.equal(insignia(nobody), "");
    assert.equal(merit(nobody), "");
    assert.equal(decorated(nobody, picture), picture);
  }
  assert.match(decorated("Rosa", picture), /condecorado.*tile.*insignia/);
  assert.match(merit("Rosa", true), /medalla/);
});
test("Each kind has its name, its drawing and its colour", () => {
  award([
    { user: "Rosa", kind: "cazador", text: TEXT },
    { user: "Juan", kind: "colaborador", text: "" },
    { user: "Old", text: "" },
    { user: "Later", kind: "constructor", text: "" },
  ]);
  assert.equal(meritOf("Rosa"), `Cazador de bugs: ${TEXT}`);
  assert.match(insignia("Rosa"), /data-tip="Cazador de bugs: hizo la/);
  assert.match(insignia("Rosa"), /class="insignia cazador"/);
  assert.match(merit("Rosa", true), /class="medalla cazador"/);
  assert.match(decorated("Rosa", picture), /class="condecorado cazador"/);
  // From an older server, or a newer one: they wear the first there was.
  for (const user of ["Juan", "Old", "Later"]) {
    assert.equal(meritOf(user), "Colaborador");
    assert.match(insignia(user), /class="insignia"/);
    assert.match(merit(user, true), /class="medalla"/);
    assert.match(decorated(user, picture), /class="condecorado"/);
  }
  const drawing = (user) => insignia(user).match(/<svg.*svg>/)[0];
  assert.equal(drawing("Juan"), drawing("Old"));
  assert.notEqual(drawing("Juan"), drawing("Rosa"));
});
test("The words are optional and are never part of the page", () => {
  award([
    { user: "Rosa", text: "" },
    { user: "Juan", text: '"><img src=x onerror=alert(1)>' },
  ]);
  assert.equal(meritOf("Rosa"), "Colaborador");
  for (const html of [insignia("Juan"), merit("Juan"), decorated("Juan", "")]) {
    assert(!html.includes("<img"));
    assert(!html.includes('""'));
  }
});
test("Whoever leaves the account, or an older server, shows none", () => {
  award([{ user: "Rosa", text: "" }]);
  award(undefined);
  assert.equal(insignia("Rosa"), "");
});
test("It goes next to their name in the score and among who invites", () => {
  award([{ user: "Rosa", kind: "cazador", text: TEXT }]);
  const score = scoreSheet(
    {
      caudillos: [
        { faction: 1, points: 9, user: "Rosa" },
        { faction: 1, points: 8, user: "Juan" },
      ],
      facciones: [{ cities: 1, daily: 1, faction: 1, points: 17 }],
    },
    { day: 1, rule: (n) => (n === 28 ? 0 : 1) },
    { banner: () => "", mine: 1, user: "Juan" },
  );
  const row = { emblem: 0, faction: 1, mine: false, n: 1, place: 1 };
  const invited = inviteSheet(
    {
      best: [
        { ...row, user: "Rosa" },
        { ...row, user: "Juan" },
      ],
      code: "a",
      guests: [],
    },
    { icons: {}, shield: () => "" },
  );
  for (const html of [score, invited]) {
    assert.equal(html.split('class="insignia cazador"').length, 2);
    assert.match(html, /<span>Rosa<i class="insignia cazador"/);
  }
});
test("The large ones are there for the page", () => {
  const css = readFileSync("src/style.css", "utf8");
  for (const file of ["insignia.webp", "insignia-cazador.webp"]) {
    const art = readFileSync(`art/${file}`);
    assert.equal(art.toString("latin1", 8, 12), "WEBP");
    assert(art.length < 80_000);
    assert(css.includes(`art/${file}`));
  }
});
