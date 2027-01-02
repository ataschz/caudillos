// Everything the map draws about the indigenous nations. It only asks the chart
// for its canvas, its rules and where each cell falls on the screen.
import { clamp } from "./game.js";
import { ago } from "./niebla.js";
import { aside, HOMES, NATIONS, territories, WITHIN } from "./naciones.js";
import { NOBODY } from "./pano.js";

const known = new WeakMap();
/** The nations with the corners of their land and where their name goes. */
export function lands(chart) {
  if (!known.has(chart)) known.set(chart, territories(chart.rule));
  return known.get(chart);
}
/** Their lands, their names and the camps that somebody has seen. Goes over
 * the ground and the ways, and under towns, posts and whoever is moving. */
export function nations(chart, s) {
  homes(chart, s);
  for (const p of chart.camps) toldos(chart, p, s);
}
/** The lands of the nations: no line on the ground, only a wash that fades
 * and a name, because nobody had a fence there. */
function homes(chart, s) {
  const { c } = chart;
  c.lineJoin = "round";
  for (const { id, corners } of lands(chart)) {
    c.beginPath();
    corners.forEach((from, i) => {
      const to = corners[(i + 1) % corners.length],
        half = chart.screen((from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
      if (i) c.quadraticCurveTo(...chart.screen(...from), ...half);
      else c.moveTo(...half);
    });
    c.quadraticCurveTo(
      ...chart.screen(...corners[0]),
      ...chart.screen(
        (corners[0][0] + corners[1][0]) / 2,
        (corners[0][1] + corners[1][1]) / 2,
      ),
    );
    c.fillStyle = id === chart.folk ? "#f0d9a838" : "#c98f4a1e";
    c.fill();
    c.strokeStyle = id === chart.folk ? "#f3d68c" : "#7a4a22";
    c.globalAlpha = id === chart.folk ? 0.9 : 0.42;
    c.lineWidth = clamp(s * 0.22, 1.2, 2.4);
    c.setLineDash([1, 6]);
    c.lineCap = "round";
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 1;
  }
  if (s < 3.4) return;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const write = (text, x, y, size, alpha) => {
    c.font = `italic 700 ${size}px Unna, serif`;
    c.globalAlpha = alpha;
    c.lineWidth = 3;
    c.strokeStyle = "#e3cfa6";
    const [a, b] = aside(chart.signed, chart.screen(x, y), [
      c.measureText(text).width / 2,
      size,
    ]);
    c.strokeText(text, a, b);
    c.fillStyle = "#54290f";
    c.fillText(text, a, b);
  };
  for (const { id, x, y } of lands(chart))
    write(NATIONS[id].name, x, y, clamp(s * 2.3, 12, 26), 0.72);
  if (s > 6)
    for (const [name, x, y] of WITHIN)
      write(name, x, y, clamp(s * 1.5, 11, 19), 0.6);
  c.globalAlpha = 1;
}
/** Where some of them camp now, or did when somebody saw them. */
function toldos(chart, p, s) {
  const [x, y] = chart.screen(p.x + 0.5, p.y + 0.5);
  if (x < -80 || y < -80 || x > innerWidth + 80 || y > innerHeight + 80) return;
  const size = clamp(s * 2.3, 20, 58),
    since = p.at ? chart.clock() - p.at : 0;
  chart.c.globalAlpha = p.at ? 0.62 : 1;
  chart.icon(HOMES[chart.rule(94, p.nation, 3)], NOBODY, x, y, size);
  chart.c.globalAlpha = 1;
  if (s < 8) return;
  const { camp } = NATIONS[p.nation];
  chart.labels.push({
    text: p.at ? `${camp}, ${ago(since)}` : camp,
    x,
    below: y + size * 0.33,
    above: y - size * 0.6 - 14,
    rank: 40,
    look: { bar: "#c98f4a", alpha: p.at ? 0.75 : 1 },
  });
}
