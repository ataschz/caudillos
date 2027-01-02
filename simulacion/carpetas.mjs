// Where the copies and the worlds of the simulations live. Never in the
// repository: they have the data of real people.
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Whatever is written here is only for whoever runs it.
process.umask(0o077);

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
const HOME = process.env.PRUEBA ?? join(homedir(), ".caudillos-prueba");
export const COPIES = resolve(process.env.COPIAS ?? join(HOME, "copias"));
export const WORLDS = resolve(process.env.MUNDOS ?? join(HOME, "mundos"));
export const isInside = (folder) => `${resolve(folder)}/`.startsWith(ROOT);
/** What each simulation measured: only totals, without names. */
export const RESULTS = resolve(
  process.env.RESULTADOS ?? join(HOME, "resultados"),
);
