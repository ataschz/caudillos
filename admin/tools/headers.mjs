import { readFile, writeFile } from "node:fs/promises";
import { inline } from "../../servidor/tools/cabeceras.js";

const page = await readFile("dist/index.html", "utf8");
const hashes = inline([page]);
if (!hashes.length) throw Error("Falta el script del panel.");
await writeFile(
  "dist/_headers",
  `/*
  Content-Security-Policy: default-src 'none'; script-src ${hashes.join(" ")}; style-src 'unsafe-inline'; font-src data:; img-src data: https://caudillos.xyz; connect-src https://caudillos.xyz; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'
  Referrer-Policy: no-referrer
  Cache-Control: no-store
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  X-Robots-Tag: noindex, nofollow
  Permissions-Policy: camera=(), geolocation=(), microphone=(), payment=(), usb=()
  Strict-Transport-Security: max-age=31536000
`,
);
