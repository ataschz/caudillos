// When the general revision begins, out of the settings of the server. The game
// and its pages are built with it: what is told of it waits for that date.
import { readFileSync } from "node:fs";

export const settingsOf = () =>
  readFileSync(
    new URL("../../servidor/wrangler.jsonc", import.meta.url),
    "utf8",
  );
/** In milliseconds, or 0 if there is no date. */
export const revisionIn = (settings = settingsOf()) =>
  Date.parse(/"DOMINIOS_REVISION":\s*"([^"]*)"/.exec(settings)?.[1] ?? "") || 0;
