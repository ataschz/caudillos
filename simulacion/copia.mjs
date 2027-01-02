// A copy of the world, put into a world of this machine.
//
// The code of before makes the tables, the rows of the copy fill them, and only
// then the new code opens the file. So whatever a mechanic has to do with the
// towns that already exist happens here as it will happen on the day of the
// change, and not as it would in an empty world.
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { COPIES, isInside, ROOT, WORLDS } from "./carpetas.mjs";

/** The last copy of the folder, or the one in `path`. */
export function lastCopy(path) {
  if (path) return resolve(path);
  const [last] = existsSync(COPIES)
    ? readdirSync(COPIES)
        .filter((n) => /^mundo-1-\d{4}-\d\d-\d\d\.json\.gz$/.test(n))
        .sort()
        .reverse()
    : [];
  if (!last) throw new Error(`No hay ninguna copia en ${COPIES}`);
  return join(COPIES, last);
}
export function readCopy(path) {
  const file = lastCopy(path),
    raw = readFileSync(file);
  return JSON.parse(file.endsWith(".gz") ? gunzipSync(raw) : raw);
}

const git = (...args) =>
  execFileSync("git", ["-C", ROOT, ...args], {
    encoding: "utf8",
    maxBuffer: 1e9,
  }).trim();

/** The code of some commit, in a folder of its own. */
export function codeOf(ref) {
  const sha = git("rev-parse", `${ref}^{commit}`),
    folder = join(WORLDS, "codigo", sha.slice(0, 12));
  if (!existsSync(folder)) {
    const partial = `${folder}.${process.pid}`;
    mkdirSync(partial, { recursive: true, mode: 0o700 });
    const tar = execFileSync(
      "git",
      [
        "-C",
        ROOT,
        "archive",
        sha,
        "servidor/src",
        "servidor/package.json",
        "reglas",
        "juego/src",
        "juego/package.json",
        "package.json",
      ],
      { maxBuffer: 1e9 },
    );
    execFileSync("tar", ["-x", "-C", partial], { input: tar });
    for (const at of ["", "servidor", "juego"])
      if (existsSync(join(ROOT, at, "node_modules")))
        symlinkSync(
          join(ROOT, at, "node_modules"),
          join(partial, at, "node_modules"),
        );
    try {
      renameSync(partial, folder);
    } catch {
      // Somebody else made it at the same time.
      rmSync(partial, { recursive: true, force: true });
    }
  }
  return folder;
}

const held = (v) => {
  if (v === undefined || v === null) return null;
  if (typeof v === "object") return JSON.stringify(v);
  return typeof v === "boolean" ? Number(v) : v;
};

/** Writes a copy in `file`, in the tables of the code of `from`. It gives back
 * what did not fit, which should be nothing. */
export function settle(copy, file, from = "origin/main") {
  if (isInside(dirname(file)))
    throw new Error("El mundo no puede quedar en el repo");
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  for (const end of ["", "-wal", "-shm", "-journal"])
    rmSync(file + end, { force: true });
  execFileSync(
    process.execPath,
    [
      "--no-warnings",
      fileURLToPath(new URL("molde.mjs", import.meta.url)),
      file,
      String(copy.at),
    ],
    {
      env: { ...process.env, REPO: codeOf(from) },
      stdio: ["ignore", "ignore", "inherit"],
    },
  );
  const db = new DatabaseSync(file),
    strange = [];
  db.exec("PRAGMA synchronous=OFF; PRAGMA journal_mode=MEMORY; BEGIN");
  const tables = new Map(
    db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
      )
      .all()
      .map(({ name }) => [
        name,
        db
          .prepare(`SELECT name FROM pragma_table_info('${name}')`)
          .all()
          .map((c) => c.name),
      ]),
  );
  for (const name of tables.keys()) db.exec(`DELETE FROM "${name}"`);
  for (const [name, rows] of Object.entries(copy.tables)) {
    if (!/^\w+$/.test(name) || name.startsWith("sqlite_") || !rows.length)
      continue;
    const columns = tables.get(name);
    if (!columns) {
      strange.push(`sobra la tabla ${name}`);
      continue;
    }
    const given = Object.keys(rows[0]);
    for (const c of columns)
      if (!given.includes(c)) strange.push(`falta ${name}.${c}`);
    for (const c of given)
      if (!columns.includes(c)) strange.push(`sobra ${name}.${c}`);
    const use = given.filter((c) => columns.includes(c));
    const put = db.prepare(
      `INSERT INTO "${name}" (${use.map((c) => `"${c}"`).join()}) VALUES (${use.map(() => "?").join()})`,
    );
    for (const row of rows) put.run(...use.map((c) => held(row[c])));
  }
  db.exec("COMMIT");
  db.close();
  return strange;
}
