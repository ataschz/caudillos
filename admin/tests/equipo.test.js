import assert from "node:assert/strict";
import { test } from "node:test";
import { reportsPage } from "../src/denuncias.js";
import {
  activityPage,
  entriesPage,
  roster,
  simpleList,
  simpleSheet,
  teamPage,
} from "../src/equipo.js";
import { notesPage } from "../src/recados.js";

test("Solo el propietario puede ofrecer o retirar administración", () => {
  const members = [
    { name: "Ata", role: "owner" },
    { name: "Ana", role: "admin" },
    { name: "Juan", role: "moderator" },
  ];
  for (const admin of [true, false]) {
    const html = roster(members, { admin });
    assert.equal(html.includes('data-remove="Ana"'), admin);
    assert.ok(html.includes('data-remove="Juan"'));
    assert.ok(!html.includes('data-remove="Ata"'));
    assert.equal(teamPage({ admin }).includes('value="admin"'), admin);
  }
  assert.ok(!activityPage("moderator").includes('name="actor"'));
  assert.ok(!activityPage("admin").includes('value="admin"'));
  assert.ok(activityPage("owner").includes('value="admin"'));
});

test("Moderación solo muestra datos básicos, denuncias y recados de lectura", () => {
  const p = {
    name: "Ana",
    chief: { name: "<b>Ana</b>", faction: 0 },
    towns: [{ name: "Secreto" }],
  };
  const html = simpleSheet({ player: p }) + simpleList([p]);
  assert.ok(!html.includes("Secreto") && !html.includes("<b>Ana</b>"));
  const report = {
    message: 1,
    room: "m",
    before: [],
    why: "spam",
    at: 0,
    n: 1,
    text: "Prueba",
  };
  const mod = reportsPage([report], false);
  assert.match(mod, /data-days="1"/);
  assert.match(mod, /data-days="7"/);
  assert.doesNotMatch(mod, /36500/);
  assert.match(reportsPage([report], true), /36500/);
  assert.doesNotMatch(
    reportsPage([{ ...report, protected: true }], false),
    /data-act="(borrar|callar)"/,
  );
  assert.doesNotMatch(
    notesPage([{ text: "Hola", caudillo: "Ana", at: 0 }], false),
    /data-read/,
  );
});

test("La actividad escapa nombres, acciones y motivos", () => {
  const text = "<img src=x>";
  const html = entriesPage([
    {
      actor: text,
      action: text,
      reason: text,
      target: text,
      at: 0,
      role: "admin",
      result: "ok",
    },
  ]);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
});
