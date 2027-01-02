import assert from "node:assert/strict";
import test from "node:test";
import "./workers.mjs";

const { begunAt, isOpen, opensAt, stageOf } = await import(
  "../src/revision.ts"
);
const HOUR = 3_600_000;
const DATE = "2027-01-20T21:00:00-03:00";
const START = Date.parse(DATE);

test("Nothing changes until somebody writes a date", () => {
  for (const env of [
    {},
    { DOMINIOS_REVISION: "" },
    { DOMINIOS_REVISION: "pronto" },
  ]) {
    assert.equal(begunAt(env, START), undefined);
    assert.equal(opensAt(env, START), undefined);
    assert.equal(isOpen(env, START * 2), false);
  }
});

test("It begins that day, and the factions open 72 hours later", () => {
  const env = { DOMINIOS_REVISION: DATE };
  assert.equal(begunAt(env, START - 1), undefined);
  assert.equal(begunAt(env, START), START);
  assert.equal(opensAt(env, START - 1), undefined);
  assert.equal(opensAt(env, START), START + 72 * HOUR);
  assert.equal(isOpen(env, START + 72 * HOUR - 1), false);
  assert.equal(isOpen(env, START + 72 * HOUR), true);
  // Only the tests are in a hurry.
  const quick = { ...env, DOMINIOS_PRISA: "3600" };
  assert.equal(opensAt(quick, START), START + 72_000);
});

test("Whoever explains the game knows at which of its three stages it is", () => {
  const env = { DOMINIOS_REVISION: DATE };
  for (const none of [{}, { DOMINIOS_REVISION: "" }]) {
    assert.equal(stageOf(none, START * 2), "no");
  }
  assert.equal(stageOf(env, START - 1), "no");
  assert.equal(stageOf(env, START), "rige");
  assert.equal(stageOf(env, START + 72 * HOUR - 1), "rige");
  assert.equal(stageOf(env, START + 72 * HOUR), "abierta");
});
