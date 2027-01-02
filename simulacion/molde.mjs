// An empty world with the tables of the code in REPO. Only copia.mjs runs it.
import { clock, world } from "./mundo.mjs";

const [, , file, at] = process.argv;
clock.now = Number(at);
// Calm, so that it does not begin anything on its own.
world({ file, env: { DOMINIOS_SUERTE: "calma" } }).close();
