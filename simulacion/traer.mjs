// Brings the copy that the world leaves every night to this machine, into a
// folder outside the repository. It only reads, and it says nothing but totals:
// the copy has the data of real people.
//
//   node simulacion/traer.mjs                 what it would ask, without asking
//   node simulacion/traer.mjs --leer          the last copy
//   node simulacion/traer.mjs --leer --dia 2027-01-02
//
// CAUDILLOS_D1_LECTURA is a token of Cloudflare that may only read D1, and
// CLOUDFLARE_ACCOUNT_ID the account. COPIAS is the folder.
import { chmodSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { COPIES, isInside } from "./carpetas.mjs";

const DATABASE = "cc11c78a-ec0f-45f5-aee7-9106bacacabb";
/** Everything this file can ask. There is no other query. */
export const ASKS = {
  days: "SELECT day, COUNT(*) AS parts FROM backup WHERE day LIKE '____-__-__' GROUP BY day ORDER BY day DESC",
  part: "SELECT data FROM backup WHERE day=? AND part=?",
  visits:
    "SELECT user_id AS id, MIN(first) AS began, MAX(last) AS last, SUM(minutes) AS minutes, COUNT(*) AS days FROM visit WHERE user_id NOT IN (SELECT user_id FROM outsider) GROUP BY user_id",
};
const args = process.argv.slice(2);
const wanted = args.includes("--dia") ? args[args.indexOf("--dia") + 1] : "";

if (!args.includes("--leer")) {
  console.log("No se conectó a nada. Con --leer haría solo estas consultas:\n");
  for (const sql of Object.values(ASKS)) console.log(`  ${sql}`);
  console.log(`\nY dejaría la copia en ${COPIES}`);
  process.exit();
}
const { CAUDILLOS_D1_LECTURA: token, CLOUDFLARE_ACCOUNT_ID: account } =
  process.env;
if (!token || !account)
  throw new Error("Faltan CAUDILLOS_D1_LECTURA o CLOUDFLARE_ACCOUNT_ID");
if (isInside(COPIES)) throw new Error("La copia no puede quedar en el repo");

async function ask(what, params = []) {
  const answer = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${DATABASE}/query`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ sql: ASKS[what], params }),
    },
  );
  const data = await answer.json().catch(() => ({}));
  if (!data.success) {
    const codes = (data.errors ?? []).map((e) => e.code).join(", ");
    throw new Error(`No se pudo leer (${what}): ${answer.status} ${codes}`);
  }
  // A token that could write is not the one that was asked for.
  if (data.result[0].meta?.changed_db) throw new Error("La base cambió");
  return data.result[0].results;
}

const days = await ask("days");
const chosen = wanted ? days.find((d) => d.day === wanted) : days[0];
if (!chosen) throw new Error("No hay copia de ese día");
let text = "";
for (let part = 0; part < chosen.parts; part++)
  text += (await ask("part", [chosen.day, part]))[0].data;
const copy = { ...JSON.parse(text), visits: await ask("visits") };
mkdirSync(COPIES, { recursive: true, mode: 0o700 });
const file = join(COPIES, `mundo-1-${chosen.day}.json.gz`);
writeFileSync(`${file}.nueva`, gzipSync(JSON.stringify(copy)), { mode: 0o600 });
renameSync(`${file}.nueva`, file);
chmodSync(file, 0o600);
console.log(
  `Copia del ${chosen.day} en ${file}: ${Object.keys(copy.tables).length} tablas, ${Math.round(text.length / 1e6)} MB`,
);
