// Takes the pictures and clips of the landing from the real game, in a copy of
// the site that lives in this machine, with people who do not exist.
//
//   bun run build
//   PUPPETEER=<folder with puppeteer-core> CHROME=<chromium> \
//     node juego/tools/capturas.mjs [arte pueblo campo mapa …]
//
// Without names it takes them all. The originals stay in CRUDO (a temporary
// folder) and the light copies go to juego/portada/img. Needs ffmpeg for the
// clips. Nothing here talks to the real site: Chromium is told that
// caudillos.xyz is this machine.
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { HOMELANDS } from "../../reglas/tierras.js";

const ROOT = fileURLToPath(new URL("../..", import.meta.url)),
  IMG = join(ROOT, "juego/portada/img"),
  RAW = process.env.CRUDO ?? join(tmpdir(), "caudillos-capturas"),
  WORLD = join(RAW, "mundo"),
  PORT = Number(process.env.PUERTO ?? 5901);
const all = "arte campo mapa celular vivo etapas batalla".split(" "),
  asked = process.argv.slice(2),
  wants = (name) => !asked.length || asked.includes(name);
if (asked.some((a) => !all.includes(a)))
  throw new Error(`Solo conozco: ${all.join(", ")}`);
const puppeteer = createRequire(
  join(process.env.PUPPETEER ?? process.cwd(), "x.js"),
)("puppeteer-core");
const { site, origin, listen } = await import(
  new URL("../../servidor/tests/site.mjs", import.meta.url)
);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// ---- The site -------------------------------------------------------------
// Everyone here is made up. None of these names belongs to a player.
const PEOPLE = [
  ["FacundoReyes", "Facundo", "Reyes", 3, 0, "San Lorenzo"],
  ["RemediosLuna", "Remedios", "Luna", 3, 1, "La Aguada"],
  ["TitoBarrios", "Tito", "Barrios", 3, 5, "Paso del Rey Viejo"],
  ["CeferinaPaz", "Ceferina", "Paz", 4, 4, "Los Talas"],
  ["ElZurdoFunes", "Anselmo", "Funes", 2, 3, "Monte Chico"],
  ["DonAparicio", "Aparicio", "Soler", 0, 2, "La Merced"],
].map(([name, first, last, faction, portrait, town], i) => ({
  name,
  town,
  ip: `10.0.0.${i + 1}`,
  caudillo: {
    first,
    last,
    faction,
    portrait,
    emblem: i % 4,
    skill: 1,
    story: "",
  },
}));
const [ME] = PEOPLE;

process.chdir(join(ROOT, "servidor"));
rmSync(WORLD, { recursive: true, force: true });
mkdirSync(WORLD, { recursive: true });
mkdirSync(IMG, { recursive: true });
let mf, stop;
/** The first time it also makes the tables; later it finds them there. */
async function open() {
  ({ mf } = await site(
    { after: (end) => (stop = end) },
    { DOMINIOS_SUERTE: "calma", DOMINIOS_AUTH_SECRET: "x".repeat(44) },
    5000,
    undefined,
    {
      host: "127.0.0.1",
      port: PORT,
      https: true,
      durableObjectsPersist: join(WORLD, "do"),
      d1Persist: join(WORLD, "d1"),
      assets: {
        directory: join(ROOT, "servidor/public"),
        binding: "ASSETS",
        routerConfig: {
          has_user_worker: true,
          invoke_user_worker_ahead_of_assets: true,
        },
      },
    },
    !mf,
  ));
  await mf.ready;
}
async function post(who, action, body) {
  const answer = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
      "cf-connecting-ip": who.ip,
      cookie: who.cookie ?? "",
    },
    body: JSON.stringify({ name: who.name, ...body }),
  });
  const data = await answer.json();
  if (!answer.ok) throw new Error(`${who.name} ${action}: ${data.error}`);
  who.cookie ??= answer.headers.get("set-cookie")?.split(";")[0];
  return data;
}
/** Writes in the world while it is closed. */
async function touch(change) {
  await stop();
  for (const file of readdirSync(join(WORLD, "do"), { recursive: true })) {
    if (!String(file).endsWith(".sqlite")) continue;
    const db = new DatabaseSync(join(WORLD, "do", String(file)));
    const has = db
      .prepare("SELECT 1 FROM sqlite_master WHERE name='town'")
      .get();
    if (has) change(db);
    db.close();
  }
  await open();
}
const grown = (levels, troops) => (db) =>
  db
    .prepare(
      "UPDATE town SET levels=?, troops=?, res=?, land=?, at=? WHERE name=?",
    )
    .run(
      JSON.stringify(levels),
      JSON.stringify(troops),
      "[4210,3875,2960,3340,1480]",
      JSON.stringify(LAND),
      Date.now(),
      ME.town,
    );
// The town goes from place 0 to 9, with the first four works among them. From
// 10 to 15 there are six more out in the country, and the land says of what.
const LAND = [0, 1, 2, 3, 4, 4],
  VILLA = [7, 6, 5, 6, 5, 6, 7, 6, 5, 5, 5, 4, 3, 4, 5, 3],
  TROOPS = [26, 14, 9, 1],
  LEVEL = Number(process.env.NIVEL ?? 5); // of the camp they attack

await open();
for (const who of PEOPLE) {
  await post(who, "register", { password: "clave-inventada-123" });
  await post(who, "caudillo", { caudillo: who.caudillo, caudilloRevision: 0 });
  await post(who, "mundo", {
    order: {
      op: "fundacion",
      province: HOMELANDS[who.caudillo.faction][0],
      name: who.town,
    },
  });
}
const { towns } = await post(ME, "mundo", { order: { op: "estado" } });
const HOME = towns[0];
await touch(grown(VILLA, TROOPS));

// ---- The browser ----------------------------------------------------------
/** A clock that waits for each picture, so a slow machine films as a fast one
 * would play. It also lights the town as if there were a graphics card. */
function clock() {
  const real = {
    raf: requestAnimationFrame.bind(window),
    now: performance.now.bind(performance),
    date: Date.now.bind(Date),
    set: setTimeout.bind(window),
    clear: clearTimeout.bind(window),
  };
  let still = null,
    timers = [],
    frames = [],
    ids = 2e9,
    paced = 500;
  performance.now = () => (still ? still.p : real.now());
  Date.now = () => (still ? Math.round(still.d) : real.date());
  window.setTimeout = (f, ms = 0, ...rest) => {
    if (!still) return real.set(f, ms, ...rest);
    timers.push({ id: ++ids, at: still.p + ms, run: () => f(...rest) });
    return ids;
  };
  window.clearTimeout = (id) => {
    timers = timers.filter((t) => t.id !== id);
    real.clear(id);
  };
  const run = () => {
    if (still) return;
    const now = frames;
    frames = [];
    paced += 16.7;
    for (const f of now) f(paced);
  };
  window.requestAnimationFrame = (f) => {
    frames.push(f);
    if (!still && frames.length === 1) real.raf(run);
    return frames.length;
  };
  window.__freeze = () => (still = { p: real.now(), d: real.date() });
  window.__step = (ms, parts = 2) =>
    new Promise((done) =>
      real.raf(() => {
        for (let i = 0; i < parts; i++) {
          still.p += ms / parts;
          still.d += ms / parts;
          const due = timers.filter((t) => t.at <= still.p);
          timers = timers.filter((t) => t.at > still.p);
          for (const t of due) t.run();
          const now = frames;
          frames = [];
          for (const f of now) f(still.p);
        }
        done();
      }),
    );
  // The server does not wait for the camera. What it says is kept and heard at
  // the pace of the film: a turn every 100 ms. By then it may have hung up.
  let told = 0;
  const later = (name, put) => {
    const { set } = Object.getOwnPropertyDescriptor(WebSocket.prototype, name);
    Object.defineProperty(WebSocket.prototype, name, {
      set(f) {
        set.call(this, (e) => (still ? put(() => f(e), this) : f(e)));
      },
    });
  };
  later("onclose", () => {});
  later("onmessage", (run, socket) => {
    told = Math.max(still.p, told + 100);
    timers.push({ id: ++ids, at: told, run });
    // Somebody is still here, only slower.
    if (socket.url.includes("/batalla") && ids % 20 === 0)
      socket.send('{"t":"a"}');
  });
  // Without a card the game would choose the light graphics by itself.
  const ask = WebGL2RenderingContext.prototype.getParameter;
  WebGL2RenderingContext.prototype.getParameter = function (what) {
    const said = ask.call(this, what);
    return typeof said === "string"
      ? said.replace(/swiftshader|llvmpipe|software/gi, "GPU")
      : said;
  };
}
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME,
  args: [
    "--no-sandbox",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--mute-audio",
    "--ignore-certificate-errors",
    `--host-resolver-rules=MAP caudillos.xyz:443 127.0.0.1:${PORT}, MAP * ~NOTFOUND`,
  ],
});
/** The game open on the town, on a screen of that size. */
async function play(
  width,
  height,
  { mobile = false, sharp: ratio = 1.5 } = {},
) {
  const page = await browser.newPage();
  await page.setViewport({
    width,
    height,
    deviceScaleFactor: ratio,
    isMobile: mobile,
    hasTouch: mobile,
  });
  page.on("pageerror", (e) => console.log("  página:", e.message));
  await page.evaluateOnNewDocument(clock);
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem("caudillos-ahorro", "0");
    // What is new was already told.
    localStorage.setItem("caudillos-novedades", "2099-01-01");
    // The cards that invite to something would cover the town.
    localStorage.setItem(
      "caudillos-avisos",
      JSON.stringify({
        invitar: "cerrado",
        celular: "cerrado",
        discord: "cerrado",
      }),
    );
    // And the book of the chronicle would open by itself.
    localStorage.setItem(
      "caudillos-cronica",
      JSON.stringify({ shown: 99, read: [] }),
    );
  });
  const [key, value] = ME.cookie.split(/=(.*)/s);
  await page.setCookie({
    name: key,
    value,
    domain: "caudillos.xyz",
    path: "/api/dominios",
    secure: true,
    httpOnly: true,
  });
  await page.goto(`${origin}/login`);
  await page.waitForFunction(
    () =>
      document.querySelector("#loading")?.hidden &&
      document.querySelector("#places button")?.offsetParent,
    { timeout: 60_000 },
  );
  await wait(3500);
  return page;
}
const shoot = (page, name) =>
  page.screenshot({ path: join(RAW, `${name}.png`) }).then(() => name);

/** Films a few seconds and joins the end with the beginning. */
async function film(page, name, seconds, fps = 20, crf = 29) {
  const { width: w, height: h } = page.viewport(),
    joint = 0.8,
    dir = join(RAW, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const session = await page.createCDPSession();
  await page.evaluate(() => window.__freeze());
  const many = Math.round((seconds + joint) * fps);
  for (let i = 0; i < many; i++) {
    await page.evaluate((ms) => window.__step(ms), 1000 / fps);
    const { data } = await session.send("Page.captureScreenshot", {
      format: "jpeg",
      quality: 95,
      clip: { x: 0, y: 0, width: w, height: h, scale: 1 },
    });
    await writeFile(
      join(dir, `${String(i).padStart(4, "0")}.jpg`),
      Buffer.from(data, "base64"),
    );
  }
  const joined =
    `[0]split[a][b];[a]trim=0:${joint},setpts=PTS-STARTPTS[start];` +
    `[b]trim=${joint},setpts=PTS-STARTPTS[rest];` +
    `[rest][start]xfade=transition=fade:duration=${joint}:offset=${seconds - joint},format=yuv420p`;
  await ffmpeg([
    ...["-framerate", fps, "-i", join(dir, "%04d.jpg")],
    ...["-filter_complex", joined, "-an", "-c:v", "libx264"],
    ...[
      "-preset",
      "veryslow",
      "-crf",
      crf,
      "-profile:v",
      "high",
      "-movflags",
      "+faststart",
    ],
    join(IMG, `${name}.mp4`),
  ]);
  // The still that waits for the clip is its first picture.
  await sharp(
    join(dir, `${String(Math.round(joint * fps)).padStart(4, "0")}.jpg`),
  )
    .png()
    .toFile(join(RAW, `${name}.png`));
}
function ffmpeg(args) {
  return new Promise((done, fail) => {
    const run = spawn("ffmpeg", ["-v", "error", "-y", ...args.map(String)], {
      stdio: "inherit",
    });
    run.on("exit", (code) => (code ? fail(new Error("ffmpeg")) : done()));
  });
}
/** Light copies of a picture, in the widths it is shown at. */
async function light(name, widths, crop) {
  let source = sharp(join(RAW, `${name}.png`));
  if (crop) source = sharp(await source.extract(crop).png().toBuffer());
  for (const width of widths) {
    const copy = source.clone().resize({ width, withoutEnlargement: true });
    await copy
      .clone()
      .avif({ quality: 52, effort: 6 })
      .toFile(join(IMG, `${name}-${width}.avif`));
    await copy.webp({ quality: 74 }).toFile(join(IMG, `${name}-${width}.webp`));
  }
}
const bare = (page) =>
  page.addStyleTag({
    content: "body>*:not(#field):not(#hud),#hud>*{visibility:hidden!important}",
  });
/** Takes the ground by hand, as anybody would. */
async function drag(page, x, y) {
  await page.mouse.move(480, 300);
  await page.mouse.down();
  await page.mouse.move(480 + x, 300 + y, { steps: 8 });
  await wait(400);
  await page.mouse.up();
  await wait(2500);
}
const steps = [];
const step = (name, run) => wants(name) && steps.push([name, run]);

step("arte", async () => {
  // The leader of the logo and the eight portraits, all in a row.
  const art = join(ROOT, "juego/art");
  await sharp(join(art, "logo/caudillos.png")).toFile(
    join(RAW, "caudillo.png"),
  );
  await light("caudillo", [640, 1024]);
  const sheet = join(art, "retratos.webp"),
    { width, height } = await sharp(sheet).metadata(),
    rows = await Promise.all(
      [0, 1].map((n) =>
        sharp(sheet)
          .extract({
            left: 0,
            top: (n * height) / 2,
            width,
            height: height / 2,
          })
          .toBuffer(),
      ),
    );
  await sharp({
    create: {
      width: width * 2,
      height: height / 2,
      channels: 3,
      background: "#000",
    },
  })
    .composite(rows.map((input, n) => ({ input, left: n * width, top: 0 })))
    .png()
    .toFile(join(RAW, "retratos.png"));
  await light("retratos", [960, 1920]);
});
step("campo", async () => {
  const page = await play(1280, 720);
  await page.evaluate(() => window.__freeze());
  await page.click('[data-area="1"]');
  // The camera takes its time to get there, more so without a card.
  for (let i = 0; i < 25; i++) await page.evaluate(() => window.__step(200, 1));
  await shoot(page, "campo");
  await light("campo", [720, 1280, 1920]);
  await page.close();
});
step("mapa", async () => {
  const page = await play(1280, 720);
  await page.click("[data-tab=mapa]");
  await wait(2500);
  // Farther, until several provinces fit.
  await page.mouse.move(480, 440);
  for (let i = 0; i < 4; i++) {
    await page.mouse.wheel({ deltaY: 120 });
    await wait(300);
  }
  await wait(1500);
  await shoot(page, "mapa");
  await light("mapa", [720, 1280, 1920]);
  await page.close();
});

step("celular", async () => {
  await talk();
  const page = await play(390, 780, { mobile: true, sharp: 2 });
  await shoot(page, "celular-pueblo");
  await page.tap("[data-tab=mapa]");
  await wait(2500);
  await shoot(page, "celular-mapa");
  await page.tap("[data-tab=charla]");
  await wait(2500);
  await shoot(page, "celular-charla");
  for (const what of ["pueblo", "mapa", "charla"])
    await light(`celular-${what}`, [390, 780]);
  await page.close();
});
step("vivo", async () => {
  const page = await play(1280, 720, { sharp: 1 });
  // The board of the game is hidden: the town takes its place too.
  await drag(page, 130, 10);
  await bare(page);
  await film(page, "vivo", 6);
  await light("vivo", [720, 1280]);
  await page.close();
});
step("etapas", async () => {
  // The same corner of the same town, as it grows.
  for (const [name, levels, troops = TROOPS] of [
    ["etapa-1", [2, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0], [6, 2, 0, 0]],
    ["etapa-2", [4, 3, 3, 3, 3, 3, 4, 3, 2, 2, 2, 1, 0, 1, 2, 0]],
    ["etapa-3", [9, 8, 8, 8, 7, 8, 9, 8, 8, 8, 7, 6, 6, 6, 7, 6]],
  ]) {
    await touch(grown(levels, troops));
    const page = await play(1280, 720);
    await bare(page);
    await shoot(page, name);
    await light(name, [480, 960], {
      left: 0,
      top: 60,
      width: 1452,
      height: 968,
    });
    await page.close();
  }
  await touch(grown(VILLA, TROOPS));
});
step("batalla", async () => {
  await march();
  const page = await play(1280, 720, { sharp: 1 });
  await page.waitForSelector("[data-fight]", { visible: true });
  await page.click("[data-fight]");
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll("button")].some(
        (b) => /Cargar/.test(b.textContent) && b.offsetParent,
      ),
    { timeout: 60_000 },
  );
  await page.keyboard.press("g");
  await wait(600);
  await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((b) => /Cargar/.test(b.textContent) && b.offsetParent)
      .click(),
  );
  await wait(Number(process.env.ESPERA ?? 9) * 1000);
  await film(page, "batalla", 6, 16, 33);
  await light("batalla", [720, 1280]);
  await page.close();
});

/** A few lines among people who do not exist. */
let talked = false;
async function talk() {
  if (talked) return;
  talked = true;
  const seats = new Map();
  for (const who of PEOPLE.slice(1)) {
    const seat = listen(
      await mf.dispatchFetch(`${origin}/api/dominios/charla`, {
        headers: {
          origin,
          cookie: who.cookie,
          upgrade: "websocket",
          "cf-connecting-ip": who.ip,
        },
      }),
    );
    await seat.next((m) => m.t === "hola");
    seats.set(who.name, seat);
  }
  for (const [name, text] of [
    ["DonAparicio", "Buenas. ¿Alguien más arrancó en Buenos Aires?"],
    ["RemediosLuna", "Yo, al lado del Salado. Hay bandoleros a diez minutos"],
    ["TitoBarrios", "Con doce lanceros los sacás tranquilo"],
    ["ElZurdoFunes", "Me cayó un malón anoche. Parlamenté y se volvieron"],
    ["RemediosLuna", "¿Cuánto te pidieron?"],
    ["ElZurdoFunes", "Raciones y un poco de plata. Más barato que pelear"],
    ["CeferinaPaz", "Los del Interior vamos por Córdoba. ¿Quién se suma?"],
    ["TitoBarrios", "Mando los fusileros cuando termine el cuartel"],
  ]) {
    seats.get(name).send({ t: "decir", room: "mundo", text });
    await wait(700);
  }
  for (const seat of seats.values()) seat.close();
}
/** An army that has just arrived at the nearest camp of some size. */
async function march() {
  const { rule } = new WebAssembly.Instance(
    new WebAssembly.Module(await readFile("../reglas/engine.wasm")),
  ).exports;
  let best;
  for (let y = 0; y < rule(23, 1, 0, 0, 0, 0); y++)
    for (let x = 0; x < rule(23, 0, 0, 0, 0, 0); x++) {
      const far = Math.hypot(x - HOME.x, y - HOME.y);
      if (rule(15, x, y, 0, 0, 0) === LEVEL && (!best || far < best.far))
        best = { x, y, far };
    }
  await post(ME, "mundo", {
    order: {
      op: "marchar",
      kind: "ataque",
      town: HOME.id,
      x: best.x,
      y: best.y,
      troops: TROOPS.slice(0, 3),
      hero: true,
      play: true,
    },
  });
  await touch((db) =>
    db.prepare("UPDATE march SET arrive=?").run(Date.now() + 500),
  );
  await wait(1500);
}

for (const [name, run] of steps) {
  const began = Date.now();
  await run().catch((e) => {
    console.log("FALLA", name, e.message);
    process.exitCode = 1;
  });
  console.log(name, `${Math.round((Date.now() - began) / 1000)} s`);
}
await browser.close();
await stop();
process.exit();
