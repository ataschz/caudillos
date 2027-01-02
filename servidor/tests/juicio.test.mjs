import assert from "node:assert/strict";
import test from "node:test";
import { judge, look, outlier, readRules, warning } from "../src/juicio.ts";
import { RULES } from "./reglas-vigia.mjs";

const SECOND = 1000;
const HOUR = 3600 * SECOND;
const DAY = 24 * HOUR;
const NOON = Date.UTC(2027, 0, 10, 15);
const rules = readRules(JSON.stringify(RULES));
const { caps, signals } = rules;

/** Somebody with a mouse, who takes their time. */
const person = {
  driven: false,
  fake: false,
  gap: 2400,
  hand: 90,
  odd: false,
  op: "construir",
  other: true,
  script: false,
  still: false,
  ui: true,
};
/** Waits of somebody who thinks, always the same in every run. */
const waits = (n) => 2000 + ((n * 7919) % 23) * 1700;
function play(count, change = {}, wait = waits) {
  let at = NOON;
  return Array.from({ length: count }, (_, n) => {
    at += wait(n);
    return {
      ...person,
      at,
      ...(typeof change === "function" ? change(n) : change),
    };
  });
}
const read = (deeds, hours = [], now = deeds.at(-1).at) => {
  const marks = look({}, deeds, hours, now, rules);
  return { marks, ...judge(marks, now, rules) };
};
const steady = () => 5000;

test("People do not add up to anything", () => {
  const cases = {
    "in a hurry on one button": play(
      200,
      { gap: 60, other: false, still: true },
      waits
    ),
    "with a finger": play(200, { hand: 40 }),
    "with a keyboard": play(200, { hand: 15 }),
    "with a mouse": play(200),
    "with a slow connection": play(200, { gap: 9000, hand: 14_000 }),
    "with a tool that clicks for them now and then": play(200, (n) => ({
      fake: n % 3 === 0,
    })),
    "with a strange browser": play(200, { odd: true }),
  };
  for (const [who, deeds] of Object.entries(cases)) {
    const { score, state } = read(deeds);
    assert.equal(state, null, `${who}: ${score}`);
  }
});

test("Each signal is found and names itself", () => {
  const cases = {
    cliente: play(30, { script: true }),
    navegador: play(30, { odd: true }),
    reaccion: play(30, { gap: 20 }),
    regular: play(30, {}, steady),
    sinentrada: play(30, { hand: -1 }),
    sininterfaz: play(30, { hand: null, ui: false }),
    sinmover: play(30, { still: true }),
    sintetica: play(30, { fake: true }),
    webdriver: play(30, { driven: true }),
  };
  for (const [signal, deeds] of Object.entries(cases)) {
    const { marks } = read(deeds);
    assert.deepEqual(Object.keys(marks), [signal]);
    assert.ok(marks[signal].sample.length <= 10);
    assert.ok(marks[signal].first <= marks[signal].last);
  }
});

test("The queue asks for two families, however strong the first is", () => {
  // Two signals of the same family are one reason.
  const rhythm = read(play(60, { gap: 20 }, steady));
  assert.deepEqual(Object.keys(rhythm.marks).sort(), ["reaccion", "regular"]);
  assert.equal(rhythm.score, caps.ritmo);
  assert.equal(rhythm.state, "observacion");
  // Even if one alone reached the score.
  const strong = { ...rules, caps: { ...caps, ritmo: 90 } };
  const loud = {
    ...strong,
    signals: { ...signals, reaccion: { ...signals.reaccion, points: 90 } },
  };
  const deeds = play(60, { gap: 20 });
  const now = deeds.at(-1).at;
  const alone = judge(look({}, deeds, [], now, loud), now, loud);
  assert.equal(alone.score, 90);
  assert.equal(alone.state, "observacion");
  // With another reason it is for a person to look at.
  const both = read(play(60, { gap: 20, hand: -1 }));
  assert.equal(both.score, caps.ritmo + caps.interfaz);
  assert.equal(both.state, "cola");
});

test("A second family has to weigh something", () => {
  const loud = {
    ...rules,
    caps: { ...caps, interfaz: 90 },
    signals: { ...signals, sinentrada: { ...signals.sinentrada, points: 90 } },
  };
  const deeds = play(60, { hand: -1, odd: true });
  const now = deeds.at(-1).at;
  const { score, state } = judge(look({}, deeds, [], now, loud), now, loud);
  assert.equal(score, 95);
  assert.equal(state, "observacion");
});

test("Orders without a hand are one fact, not two", () => {
  const { marks } = read(play(60, { fake: true, hand: -1, still: true }));
  assert.deepEqual(Object.keys(marks), ["sinentrada"]);
});

test("An old click does not explain one that a program made", () => {
  const late = { fake: true, hand: 30 * SECOND };
  assert.ok(read(play(60, late)).marks.sinentrada);
  // A long wait after a real one is only somebody slow.
  assert.deepEqual(read(play(60, { hand: 30 * SECOND })).marks, {});
  assert.equal(read(play(60, late, steady)).state, "cola");
});

test("A program that admits it goes to the queue alone, if it insists", () => {
  assert.equal(read(play(5, { driven: true })).state, "observacion");
  const { score, state } = read(play(12, { driven: true }));
  assert.equal(score, caps.declarada);
  assert.equal(state, "cola");
});

test("It is told by the age of the page whether it had to tell", () => {
  const old = play(40, { hand: null });
  assert.deepEqual(Object.keys(read(old).marks), ["sininterfaz"]);
  const later = { ...rules, since: NOON + DAY };
  assert.deepEqual(look({}, old, [], old.at(-1).at, later), {});
});

test("Playing for days without sleeping counts, and sleeping does not", () => {
  const end = Math.floor(NOON / HOUR);
  const all = Array.from({ length: 24 * 6 + 1 }, (_, n) => end - 24 * 6 + n);
  const deeds = play(5);
  const { marks, score, state } = read(deeds, all, NOON);
  assert.deepEqual(Object.keys(marks), ["sinpausa"]);
  assert.equal(score, caps.horario);
  assert.equal(state, null);
  // Six hours of rest in only one of the nights.
  const slept = all.filter((h) => h < end - 40 || h > end - 34);
  assert.deepEqual(read(deeds, slept, NOON).marks, {});
  // Nor somebody who came two days ago.
  assert.deepEqual(read(deeds, all.slice(-48), NOON).marks, {});
});

test("The same orders do not add twice, and what is old fades", () => {
  const deeds = play(60, { gap: 20, hand: -1 });
  const now = deeds.at(-1).at;
  const once = look({}, deeds, [], now, rules);
  const twice = look(once, deeds, [], now, rules);
  assert.deepEqual(twice, once);
  const first = judge(once, now, rules).score;
  // Judging again later never makes the evidence newer.
  const later = look(once, deeds, [], now + 14 * DAY, rules);
  const half = judge(later, now + 14 * DAY, rules);
  assert.ok(Math.abs(half.score - first / 2) <= 1, `${half.score}`);
  assert.equal(half.state, "observacion");
  assert.equal(judge(later, now + 60 * DAY, rules).state, null);
});

test("Doing more than the others only orders the queue", () => {
  const marks = outlier({}, 900, NOON, rules);
  assert.equal(marks.distinto.n, 900);
  const { score, state } = judge(marks, NOON, rules);
  assert.equal(score, caps.resto);
  assert.equal(state, null);
});

test("The score never passes a hundred", () => {
  const all = { fake: true, gap: 5, odd: true, script: true, ui: false };
  const { score } = read(play(200, { ...all, driven: true }, steady));
  assert.equal(score, 100);
});

test("Rules that are missing or wrong are no rules", () => {
  assert.equal(readRules(undefined), null);
  assert.equal(readRules(""), null);
  assert.equal(readRules("{}"), null);
  assert.equal(readRules("null"), null);
  const { webdriver: _, ...fewer } = RULES.signals;
  assert.equal(readRules(JSON.stringify({ ...RULES, signals: fewer })), null);
  const bad = { ...RULES, caps: { ...RULES.caps, ritmo: "35" } };
  assert.equal(readRules(JSON.stringify(bad)), null);
});

test("To warn somebody asks for more than the queue, and only for new orders", () => {
  const { alert } = rules;
  const end = (deeds) => deeds.at(-1).at;
  const told = (deeds, after = 0, with_ = rules) =>
    warning(deeds, after, end(deeds), with_);
  const script = play(40, { hand: null, script: true, ui: false });
  assert.ok(told(script).score >= alert.score);
  assert.equal(told(script.slice(0, alert.orders - 1)), null);
  assert.equal(told(script, script[30].at), null);
  assert.equal(
    told(script, 0, { ...rules, alert: { ...alert, since: script[30].at } }),
    null
  );
  assert.equal(told(script, 0, { ...rules, alert: undefined }), null);
  // Something to keep an eye on, not to warn of.
  const clicks = play(40, { fake: true, hand: -1 });
  assert.equal(read(clicks).state, "observacion");
  assert.equal(told(clicks), null);
  assert.equal(told(play(40, { fake: true, gap: 20 })), null);
  // One that admits it needs nothing else, if it insists.
  assert.ok(told(play(alert.declared, { driven: true })));
  assert.equal(told(play(alert.declared - 1, { driven: true })), null);
});

test("People are never warned, however they play", () => {
  const ways = [
    { gap: 60, other: false, still: true },
    { hand: 15 },
    { gap: 9000, hand: 14_000 },
    { odd: true, still: true },
    { fake: true },
    { hand: -1 },
  ];
  for (const way of ways) {
    const deeds = play(200, way);
    assert.equal(
      warning(deeds, 0, deeds.at(-1).at, rules),
      null,
      JSON.stringify(way)
    );
  }
});

test("Without good numbers to warn, it only watches", () => {
  const broken = { ...RULES, alert: { score: 70 } };
  const loaded = readRules(JSON.stringify(broken));
  assert.equal(loaded.alert, undefined);
  assert.equal(loaded.queue, RULES.queue);
});
