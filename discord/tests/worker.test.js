import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { Miniflare } from "miniflare";
import { unstable_readConfig } from "wrangler";
import { stamp } from "../bot/ronda.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const config = unstable_readConfig({ config: `${root}bot/wrangler.jsonc` });

test("El Worker queda sin cron y conserva Memoria", () => {
  assert.deepEqual(config.triggers.crons, []);
  assert.deepEqual(config.durable_objects.bindings, [
    { name: "CAUDI_MEMORIA", class_name: "Memoria" },
  ]);
  assert.deepEqual(config.migrations, [
    { tag: "memoria", new_sqlite_classes: ["Memoria"] },
  ]);
});

for (const prendido of ["", "si"]) {
  test(`No lee menciones ni consulta IA ni publica con CAUDI_PRENDIDO="${prendido}"`, async (t) => {
    const calls = [];
    const channels = ["taller", "general"].map((name, i) => ({
      id: String(10 + i),
      name,
      type: 0,
    }));
    const messages = new Map();
    const mf = new Miniflare({
      workers: [
        {
          name: config.name,
          modules: true,
          modulesRoot: root,
          scriptPath: config.main,
          modulesRules: [
            { type: "ESModule", include: ["**/*.js"] },
            { type: "Text", include: ["**/*.md"] },
          ],
          compatibilityDate: config.compatibility_date,
          compatibilityFlags: config.compatibility_flags,
          bindings: { DISCORD_BOT_TOKEN: "un-token", CAUDI_PRENDIDO: prendido },
          durableObjects: {
            CAUDI_MEMORIA: { className: "Memoria", useSQLite: true },
          },
          serviceBindings: { AI: "ia" },
          async outboundService(request) {
            const { pathname } = new URL(request.url);
            calls.push(`${request.method} ${pathname}`);
            if (pathname.endsWith("/@me")) return Response.json({ id: "900" });
            if (pathname.endsWith("/active"))
              return Response.json({ threads: [] });
            if (pathname.endsWith("/channels")) return Response.json(channels);
            return Response.json(
              messages.get(pathname.split("/").at(-2)) ?? [],
            );
          },
        },
        {
          name: "ia",
          modules: true,
          compatibilityDate: config.compatibility_date,
          script: `import { WorkerEntrypoint } from "cloudflare:workers";
            export default class extends WorkerEntrypoint {
              run() { return fetch("https://ai.test/"); }
            }`,
          outboundService() {
            calls.push("AI.run");
            return new Response();
          },
        },
      ],
    });
    t.after(() => mf.dispose());
    const worker = await mf.getWorker(config.name);
    assert.equal((await worker.scheduled()).outcome, "ok");
    for (const channel of channels) {
      channel.last_message_id = stamp(Date.now() + Number(channel.id));
      messages.set(channel.id, [
        {
          id: channel.last_message_id,
          type: 0,
          author: { id: "5" },
          content: "<@900> ¿hola?",
          mentions: [{ id: "900" }],
        },
      ]);
    }
    for (let i = 0; i < 3; i++) {
      assert.equal((await worker.scheduled()).outcome, "ok");
    }
    assert.deepEqual(calls, []);
  });
}
