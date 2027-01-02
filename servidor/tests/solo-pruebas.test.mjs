import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("Nothing that only the tests may choose is in what gets published", async () => {
  for (const file of ["../wrangler.jsonc", "../wrangler.prueba.jsonc"]) {
    const config = await readFile(new URL(file, import.meta.url), "utf8");
    assert.ok(config.includes("DOMINIOS_"), file);
    for (const name of ["DOMINIOS_CHASQUI", "DOMINIOS_SUERTE"]) {
      assert.ok(!config.includes(name), `${name} in ${file}`);
    }
  }
});
