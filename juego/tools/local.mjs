// The whole game in this machine, with a world of its own and an account that is
// already in. It is thrown away on closing, and nothing here talks to the real
// site.
//
//   bun run build
//   bun run local        a town that begins
//   bun run local 8      everything at level 8
//
// PUERTO is the port of the page: 5900 unless told otherwise.
import { randomBytes } from "node:crypto";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { createServer, request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url)),
  PORT = Number(process.env.PUERTO ?? 5900),
  level = process.argv[2] === undefined ? 0 : Number(process.argv[2]),
  // Whoever gives a folder looks at it later, and throws it away.
  WORLD = process.env.MUNDO ?? mkdtempSync(join(tmpdir(), "caudillos-local-")),
  // Only whoever tries the watch of programs has its rules: see bot.mjs.
  WATCH = process.env.DOMINIOS_VIGIA_REGLAS && {
    DOMINIOS_VIGIA_REGLAS: process.env.DOMINIOS_VIGIA_REGLAS,
    DOMINIOS_VIGIA_HMAC: randomBytes(32).toString("hex"),
  },
  SECRET = randomBytes(32).toString("base64");
if (!Number.isInteger(level) || level < 0 || level > 10)
  throw new Error("El nivel va de 1 a 10");
const { site, origin } = await import(
  new URL("../../servidor/tests/site.mjs", import.meta.url)
);
process.chdir(join(ROOT, "servidor"));
let mf, stop;
/** The first time it also makes the tables; later it finds them there. */
async function open() {
  ({ mf } = await site(
    { after: (end) => (stop = end) },
    { DOMINIOS_SUERTE: "calma", DOMINIOS_AUTH_SECRET: SECRET, ...WATCH },
    5000,
    undefined,
    {
      host: "127.0.0.1",
      port: 0,
      upstream: origin,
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
  return mf.ready;
}
let cookie = "";
async function post(action, body) {
  const answer = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
    method: "POST",
    headers: { origin, "content-type": "application/json", cookie },
    body: JSON.stringify({ name: "Prueba", ...body }),
  });
  const data = await answer.json();
  if (!answer.ok) throw new Error(`${action}: ${data.error}`);
  cookie ||= answer.headers.get("set-cookie")?.split(";")[0] ?? "";
}
let inside = await open();
await post("register", { password: "clave-inventada-123" });
await post("caudillo", {
  caudillo: {
    first: "Prueba",
    last: "Local",
    faction: 3,
    portrait: 0,
    emblem: 0,
    skill: 1,
    story: "",
  },
  caudilloRevision: 0,
});
await post("mundo", {
  order: { op: "fundacion", province: 2, name: "La Prueba" },
});
if (level) {
  // Written in the world while it is closed. The country has one of each work,
  // and then some more of them outside.
  const levels = Array(28).fill(level),
    land = [0, 1, 2, 3, 4, 0, 3, 4, 1, 2, 3, 0, 4, 1];
  await stop();
  for (const file of readdirSync(join(WORLD, "do"), { recursive: true })) {
    if (!String(file).endsWith(".sqlite")) continue;
    const db = new DatabaseSync(join(WORLD, "do", String(file)));
    if (db.prepare("SELECT 1 FROM sqlite_master WHERE name='town'").get())
      db.prepare("UPDATE town SET levels=?, land=?, at=?").run(
        JSON.stringify(levels),
        JSON.stringify(land),
        Date.now(),
      );
    db.close();
  }
  inside = await open();
}

// The game only answers to caudillos.xyz and to whoever has a session. This
// stands in the middle and says both things for the browser.
const asks = ({ url: path, method, headers }) =>
  request(new URL(path, inside), {
    method,
    headers: {
      ...headers,
      host: inside.host,
      ...(headers.origin && { origin }),
      cookie: `${cookie}; caudillos-juega=1`,
    },
  });
const server = createServer((req, res) => {
  req
    .pipe(asks(req))
    .on("response", (answer) => {
      const { "set-cookie": _, ...headers } = answer.headers;
      res.writeHead(answer.statusCode, headers);
      answer.pipe(res);
    })
    .on("error", () => res.destroy());
});
server.on("upgrade", (req, socket) => {
  const ask = asks(req);
  ask.on("upgrade", (answer, far, head) => {
    const lines = Object.entries(answer.headers).map((h) => h.join(": "));
    socket.write(
      `HTTP/1.1 101 Switching Protocols\r\n${lines.join("\r\n")}\r\n\r\n`,
    );
    socket.write(head);
    far.on("error", () => socket.destroy()).pipe(socket);
    socket.on("error", () => far.destroy()).pipe(far);
  });
  ask.on("response", () => socket.destroy());
  ask.on("error", () => socket.destroy()).end();
});
server.listen(PORT, "127.0.0.1", () =>
  console.log(`\nEl juego está en http://localhost:${PORT}\nCtrl+C lo cierra.`),
);
process.on("exit", () => {
  if (!process.env.MUNDO) rmSync(WORLD, { recursive: true, force: true });
});
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => stop().finally(() => process.exit()));
