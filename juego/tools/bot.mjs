// Programs that play alone, to see whether the server finds them. Always in a
// copy of the game that lives in this machine: it never talks to the real one.
//
//   bun run build
//   PLAYWRIGHT=<folder with playwright-core> CHROME=<chromium> \
//     DOMINIOS_VIGIA_REGLAS=<rules> node juego/tools/bot.mjs [api comun extension agente]
//
// Without rules it uses the made up ones of the tests. For each one it says how
// many orders it took to reach the queue, and fails if one that has to be found
// was not. `agente` moves a real browser with real clicks and takes its time,
// like an assistant would: how far it gets is only told.
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { RULES } from "../../servidor/tests/reglas-vigia.mjs";

/** How many orders each one may give before it is found. */
const BOTS = { api: 50, comun: 50, extension: 100, agente: 40 },
  asked = process.argv.slice(2),
  names = asked.length ? asked : Object.keys(BOTS),
  rules = process.env.DOMINIOS_VIGIA_REGLAS ?? JSON.stringify(RULES),
  wait = (ms) => new Promise((done) => setTimeout(done, ms));
if (names.some((n) => !BOTS[n]))
  throw new Error(`Solo conozco: ${Object.keys(BOTS).join(", ")}`);

/** A game of its own, and what its server wrote about whoever plays. */
async function game(port) {
  const folder = mkdtempSync(join(tmpdir(), "caudillos-bot-")),
    server = spawn(
      process.execPath,
      [fileURLToPath(new URL("local.mjs", import.meta.url)), "8"],
      {
        env: {
          ...process.env,
          DOMINIOS_VIGIA_REGLAS: rules,
          MUNDO: folder,
          PUERTO: String(port),
        },
        stdio: ["ignore", "pipe", "ignore"],
      },
    );
  await new Promise((ready, fail) => {
    server.stdout.on("data", (text) => /localhost/.test(text) && ready());
    server.on("exit", () => fail(new Error("La copia local no arrancó")));
  });
  const files = readdirSync(join(folder, "d1"), { recursive: true })
      .map(String)
      .filter((f) => f.endsWith(".sqlite"))
      .map((f) => join(folder, "d1", f)),
    ask = (query) => {
      for (const file of files) {
        const db = new DatabaseSync(file, { readOnly: true });
        try {
          return db.prepare(query).all();
        } catch {
          // Not the one with the accounts.
        } finally {
          db.close();
        }
      }
      return [];
    };
  return {
    url: `http://localhost:${port}`,
    case: () => ask("SELECT score, state FROM vigia_caso")[0],
    proofs: () => ask("SELECT signal, n FROM vigia_prueba ORDER BY signal"),
    async close() {
      server.removeAllListeners("exit");
      const gone = new Promise((done) => server.on("exit", done));
      server.kill();
      await gone;
      rmSync(folder, { recursive: true, force: true });
    },
  };
}

/** Gives orders straight to the server, without opening the game. */
async function api(url) {
  const post = async (order) => {
    const answer = await fetch(`${url}/api/dominios/mundo`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: url },
      body: JSON.stringify({ name: "Prueba", order }),
    });
    const data = await answer.json();
    if (!answer.ok) throw new Error(data.error);
    return data;
  };
  const town = (await post({ op: "estado" })).towns[0].id;
  return {
    act: (n) => post({ op: "tranquera", town, abierta: n % 2 === 0 }),
    rest: () => wait(400),
    close() {},
  };
}

const GATE = "[data-gatepost]",
  PACE = 2000;
async function browser(url, name) {
  const { chromium } = createRequire(
      join(process.env.PLAYWRIGHT ?? process.cwd(), "x.js"),
    )("playwright-core"),
    hides = name !== "comun",
    app = await chromium.launch({
      executablePath: process.env.CHROME,
      args: [
        "--enable-unsafe-swiftshader",
        ...(hides ? ["--disable-blink-features=AutomationControlled"] : []),
      ],
    }),
    agent = `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${app.version()} Safari/537.36`,
    page = await app.newPage({
      viewport: { width: 1280, height: 800 },
      ...(hides && {
        userAgent: agent,
        extraHTTPHeaders: {
          "sec-ch-ua": `"Chromium";v="${app.version().split(".")[0]}"`,
        },
      }),
    });
  await page.goto(`${url}/login`);
  await page.locator("#board").waitFor();
  await page.locator("#close").click();
  await page.locator('#board [data-site="0"], [data-site="0"]').first().click();
  await page.locator('[data-fold="tranquera"] summary').click();
  const answered = () =>
    page.waitForResponse(
      (r) =>
        r.url().endsWith("/mundo") &&
        r.request().postData()?.includes('"tranquera"'),
      { timeout: name === "extension" ? 15_000 : 3000 },
    );
  const give = {
    comun: () => page.locator(GATE).click(),
    async agente() {
      // It waits until the box is still, as whoever looks at the screen does.
      await page.locator(GATE).hover();
      await page.mouse.down();
      await wait(40 + Math.random() * 60);
      await page.mouse.up();
    },
  }[name];
  if (name === "extension") {
    // Without a graphics card, drawing a big screen would spoil its pace.
    await page.setViewportSize({ width: 800, height: 400 });
    // Inside the page, by the clock, and never with a hand.
    await page.evaluate(
      ([gate, pace]) =>
        setInterval(() => document.querySelector(gate)?.click(), pace),
      [GATE, PACE],
    );
    return {
      act: () => answered(),
      rest() {},
      close: () => app.close(),
    };
  }
  return {
    async act() {
      // The panel may be drawn again under the click: then it tries again.
      for (let left = 3; ; left--)
        try {
          // The game takes no order until it is done with the one before.
          await page.locator("#board:not(.busy)").waitFor();
          await page.locator(GATE).waitFor();
          return await Promise.all([answered(), give()]);
        } catch (err) {
          if (!left) throw err;
        }
    },
    rest: () => wait(name === "agente" ? 400 + Math.random() * 1200 : 400),
    close: () => app.close(),
  };
}

let failed = false;
await Promise.all(
  names.map(async (name, i) => {
    const place = await game(5940 + i),
      bot = await (name === "api" ? api(place.url) : browser(place.url, name));
    let n = 0;
    try {
      while (n < BOTS[name] && place.case()?.state !== "cola") {
        await bot.act(n++);
        await bot.rest();
      }
      const { score = 0, state = "sin caso" } = place.case() ?? {},
        signs = place.proofs().map((p) => `${p.signal} ×${p.n}`);
      console.log(
        `${name}: ${state}, puntaje ${score}, ${n} órdenes (${signs.join(", ") || "sin señales"})`,
      );
      if (name !== "agente" && state !== "cola") failed = true;
    } catch (err) {
      console.log(`${name}: se cortó en la orden ${n}. ${err.message}`);
      failed = true;
    } finally {
      await bot.close();
      await place.close();
    }
  }),
);
process.exitCode = failed ? 1 : 0;
