import assert from "node:assert/strict";
import test from "node:test";
import { changelog, latest } from "../portada/cambios.js";
import { BEFORE } from "../portada/historia.js";
import { UPDATES } from "../src/novedades.js";

const updates = [...UPDATES, ...BEFORE];
test("the changelog holds every update, newest first and with its own anchor", () => {
  const page = changelog(updates),
    ids = [...page.matchAll(/<section class="cambio" id="([^"]+)"/g)].map(
      (m) => m[1],
    ),
    days = updates.map((u) => u.id.slice(0, 10));
  assert.equal(ids.length, updates.length);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(days, [...days].sort().reverse());
  for (const { items } of updates)
    for (const { title, text } of items) assert.ok(title && text);
});
test("what an update says is text, and its clip hangs from the root", () => {
  const update = {
    id: "2027-01-05-2",
    title: 'Leña & "carbón"',
    items: [
      { title: "Uno", text: "a < b" },
      { title: "Dos", text: "b", video: "caudillos/x.mp4", poster: "/y.jpg" },
    ],
  };
  const page = changelog([update]);
  assert.match(page, /5 de enero de 2027/);
  assert.match(page, /Leña &amp; &quot;carbón&quot;/);
  assert.match(page, /a &lt; b/);
  assert.match(page, /<img src="\/y\.jpg"/);
  assert.match(page, /<video src="\/caudillos\/x\.mp4"/);
  assert.equal(page.match(/<video/g).length, 1);
  assert.match(latest([update]), /<video/);
  update.items[1].more = [
    ["Los pactos", "pactos"],
    ["Todo", ""],
  ];
  const read = changelog([update]);
  assert.match(read, /<a href="\/cartilla\/pactos">Los pactos<\/a>/);
  assert.match(read, /<a href="\/cartilla">Todo<\/a>/);
});
