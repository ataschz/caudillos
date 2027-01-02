import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { pages } from "../../juego/tools/cartilla.mjs";
import { origin, site } from "./site.mjs";

const PUBLIC = new URL("../public/", import.meta.url);
const ASKED = "/api/dominios/cartilla";
const MARKS = /<[^>]+>|\{[^}]*\}/;
const READ = /\.js(on)?$/;

test("The Cartilla says nothing of what has not begun", async (t) => {
  const { mf } = await site(t, {}, 150, undefined, {
    assets: {
      binding: "ASSETS",
      directory: fileURLToPath(PUBLIC),
      routerConfig: {
        has_user_worker: true,
        invoke_user_worker_ahead_of_assets: true,
      },
    },
  });
  const open = async (path) => {
    const res = await mf.dispatchFetch(origin + path);
    return [res.status, await res.text()];
  };
  const late = pages().filter((p) => p.desde);
  // A page with a day answers the same as one that nobody wrote, and the world
  // of the tests has just begun.
  for (const id of [...late.map((p) => p.id), "no-existe"]) {
    const [status, text] = await open(`/cartilla/${id}`);
    assert.equal(status, 404, id);
    assert.ok(!text.includes("lectura"), id);
    assert.deepEqual(
      await open(`${ASKED}?mundo=uno&ver=hoja&pagina=${id}`),
      [204, ""],
      id
    );
  }
  for (const query of [
    "",
    "?mundo=uno",
    "?mundo=uno&ver=hojas",
    "?mundo=uno&ver=buscar",
    "?mundo=doble&ver=hojas",
    "?mundo=otro&ver=hojas",
  ]) {
    assert.deepEqual(await open(ASKED + query), [204, ""], query);
  }
  assert.equal((await open("/cartilla/fundar"))[0], 200);
  assert.equal((await open("/cartilla"))[0], 200);
});
test("Nothing that is published has it either", async () => {
  const written = pages();
  const names = new Set(await readdir(new URL("cartilla/", PUBLIC)));
  for (const { desde, id } of written) {
    assert.equal(names.has(`${id}.html`), !desde, id);
  }
  assert.ok(!(await readdir(PUBLIC)).includes("hoja.html"));
  // Each piece that waits, without its numbers, in every file that is served.
  const secrets = written.flatMap(({ desde, sections }) =>
    sections
      .flatMap(({ parts }) => parts)
      .filter(({ when }) => desde || when)
      .flatMap(({ html }) => html.split(MARKS))
      .filter((text) => text.length > 30)
  );
  const assets = (await readdir(new URL("assets/", PUBLIC)))
    .filter((name) => READ.test(name))
    .map((name) => `assets/${name}`);
  const files = [...assets, ...[...names].map((name) => `cartilla/${name}`)];
  for (const name of files) {
    const text = await readFile(new URL(name, PUBLIC), "utf8");
    for (const secret of secrets) {
      assert.ok(!text.includes(secret), `${name}: ${secret}`);
    }
  }
});
test("Anybody may ask whether the rules of the revision count, and nothing else", async (t) => {
  const ago = (hours) => new Date(Date.now() - hours * 3_600_000).toISOString();
  for (const [date, estado] of [
    [undefined, "no"],
    ["", "no"],
    [ago(-1), "no"],
    [ago(1), "rige"],
    [ago(73), "abierta"],
  ]) {
    const { mf } = await site(
      t,
      date === undefined ? {} : { DOMINIOS_REVISION: date }
    );
    // Whatever else is asked, it says the same: not even when it will begin.
    for (const more of ["", "&mundo=uno", "&mundo=uno&pagina=pactos"]) {
      const res = await mf.dispatchFetch(`${origin}${ASKED}?ver=rige${more}`);
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { estado }, `${date}${more}`);
    }
  }
});
