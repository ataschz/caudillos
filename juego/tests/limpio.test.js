import { test } from "node:test";
import assert from "node:assert/strict";
import { suspension, tally, unread, warnings } from "../src/limpio.js";

const DAY = 86_400_000;
const alert = {
  id: 7,
  at: 0,
  state: "abierta",
  said: null,
  note: null,
  fresh: true,
  open: 7 * DAY,
  valid: 90 * DAY,
};
const fair = {
  alerts: [alert],
  ban: null,
  count: 2,
  days: 3,
  limit: 5,
  pending: 1,
};

test("El aviso dice cuántas alertas hay, qué pasa a las 5 y no acusa", () => {
  const html = warnings(fair);
  assert.equal(tally(fair), "2 de 5 alertas, y 1 en revisión");
  assert.match(html, /quizá dio un programa/);
  assert.match(html, /Podemos equivocarnos/);
  assert.match(html, /el equipo puede suspender tu cuenta por 3 días/);
  assert.match(html, /data-fair="desestimar"/);
  assert.match(html, /data-fair="responder"/);
  assert.equal(unread(fair), true);
  assert.equal(unread(undefined), false);
});

test("Lo que ya se resolvió no se puede responder, y el texto no es HTML", () => {
  const html = warnings({
    ...fair,
    alerts: [
      {
        ...alert,
        fresh: false,
        open: 0,
        state: "mantenida",
        said: "<img src=x>",
        note: "<b>No</b>",
      },
    ],
  });
  assert.ok(!/<img|<b>No/.test(html));
  assert.ok(!/data-fair/.test(html));
});

test("La suspensión dice hasta cuándo y por qué, y se apela una sola vez", () => {
  const ban = { until: DAY, reason: "Un <i>programa", appeal: null };
  const html = suspension({ ban });
  assert.match(html, /suspendida hasta/);
  assert.match(html, /Un &lt;i&gt;programa/);
  assert.match(html, /data-fair="apelar"/);
  const sent = suspension({ ban: { ...ban, appeal: "Era yo" } });
  assert.match(sent, /Era yo/);
  assert.ok(!/data-fair/.test(sent));
});
