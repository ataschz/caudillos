// Marks of the old roads on the map: stage houses, fords and mountain passes,
// inked like those of the charts of the time. Drawn as lines on a sheet of
// 24 x 24, so they stay sharp on any screen and weigh nothing to download.

const INK = "#2a1a0e";
// Each mark: the outline that sets it apart from the ground, then its strokes
// as [path, fill, line width]. Kinds go like those of the stops.
const MARKS = [
  // A thatched house seen from a corner, with its gallery and a pennant.
  {
    outline: "M2.6 20.6v-8L6.4 6V1.4l5 1.8-4 1.6 10.8.8 4 6.6v8.4z",
    strokes: [
      ["M6.4 6.4V.9M6.4 1.2l5.4 1.7-5.4 1.8", "#9c3f28", 0.9],
      ["M2.8 20.6v-8.2L6.4 6.4l3.8 6v8.2z", "#efdfba", 1],
      ["M10.2 12.4h11.2v8.2H10.2z", "#cfb27c", 1],
      ["M6.4 6.4h11.4l4.4 6.2H10.2z", "#b0813f", 1.1],
      ["M9.4 7.8l2.4 3.4M12.2 7.8l2.4 3.4M15 7.8l2.4 3.4", "", 0.6],
      ["M5.4 20.4v-4.6h2.2v4.6z", INK, 0.5],
      ["M14 12.6v8M17.7 12.6v8", "", 0.8],
      ["M1.2 21h21.6", "", 0.8],
    ],
  },
  // A road that goes into a river and comes out on the other bank.
  {
    outline:
      "M1.6 9c3.6-2.6 7-2.2 10.4-.4s7 2 10.4-.4v7.4c-3.4 2.4-7 2.2-10.4.4s-6.8-2.2-10.4.4zM9.6 1.6h4.8M9.6 22.4h4.8",
    strokes: [
      [
        "M.8 8.6c3.6-2.6 7.4-2.2 11.2-.4s7.6 2 11.2-.4v7.6c-3.6 2.4-7.4 2.2-11.2.4s-7.6-2.2-11.2.4z",
        "#7fa0a0",
        0,
      ],
      ["M9.2 1.2h5.6v7.4l-5.6-1.3zM9.2 15.2l5.6 1.9v5.7H9.2z", "#e9d5a6", 0],
      ["M9.2 1.2v6M14.8 1.2v7.4M9.2 15.4v7.4M14.8 17.2v5.6", "", 0.9],
      [
        "M.8 8.6c3.6-2.6 7.4-2.2 11.2-.4s7.6 2 11.2-.4M.8 16.2c3.6-2.6 7.4-2.2 11.2-.4s7.6 2 11.2-.4",
        "",
        1.1,
      ],
      ["M1.8 12.3c2-1.2 4-1.5 6-1.2M16.2 13.2c2 .3 4 0 6-1.2", "", 0.7],
      ["M12 9.8v.01M12 12.1v.01M12 14.4v.01", "", 1.9, "#fbf1d8"],
    ],
  },
  // Two hills hatched on the side without sun, and the road between them.
  {
    outline: "M1.2 20.6 6 9.4l2-1.8 3 5.2L15 5l2-2 6 17.6z",
    strokes: [
      [
        "M9.8 20.6c1.8-5 3.4-11 5.2-15.4.7-1.8 1.5-2 2.2-.4 2 4.8 3.6 10.4 5.8 15.8z",
        "#d9c193",
        1.1,
      ],
      [
        "M17 4.6c.4 3-1 5 .4 8.4.7 2.6-.4 5 .4 7.6h5.2c-2.2-5.4-3.8-11-6-16z",
        "#8a7150",
        0,
      ],
      ["M18.4 9.2l-.8 2.8M19.6 12.4l-1.3 4M21 16l-1.6 4.4", "", 0.7],
      [
        "M1 20.6C2.8 17 4.2 13 5.8 9.6c.7-1.6 1.6-1.7 2.3-.2 1.7 3.6 3.3 7.6 5.3 11.2z",
        "#eddcb4",
        1.1,
      ],
      [
        "M7.2 8.8c.3 2.6-.8 4 .2 6.6.5 2-.2 3.6.3 5.2h5.7C11.4 17 9.8 12.8 8 9.2z",
        "#97805c",
        0,
      ],
      ["M8.8 12.6l-.7 2.4M10.2 15.4l-1 3.2", "", 0.7],
      ["M12.3 23c2.4-1.8-.4-3.2 1-5.4.7-1.2 0-2 .3-3", "", 2.7, INK],
      ["M12.3 23c2.4-1.8-.4-3.2 1-5.4.7-1.2 0-2 .3-3", "", 1.3, "#f8ebca"],
    ],
  },
  // A dugout with its paddle, on the water.
  {
    outline: "M1.6 11.4h20.8l-3.6 6.8H5.2zM15 3.4l-4.6 9M1 20.4h22",
    strokes: [
      [
        "M.8 16.6c3.6-1.8 7.4-1.4 11.2 0s7.6 1.4 11.2 0v5c-3.6 1.6-7.4 1.4-11.2 0s-7.6-1.4-11.2 0z",
        "#7fa0a0",
        0,
      ],
      [
        "M1.4 11.2c2 .9 3.6 1.2 5.4 1.2h10.4c1.8 0 3.4-.3 5.4-1.2-.8 3.8-2.8 6.6-5.4 6.6H6.8c-2.6 0-4.6-2.8-5.4-6.6z",
        "#a9743a",
        1.1,
      ],
      ["M5 14.6h14", "", 0.7],
      ["M15.4 3L10 14", "", 1.3],
      [
        "M15.8 1.6c1.4.6 1.6 1.8 1 3.2l-1 1.8-2-1 1-1.8c.2-.9.4-1.5 1-2.2z",
        "#cfb27c",
        0.8,
      ],
      ["M1.4 20.6c3-1.2 6.4-1 10.6.2s7.4 1.2 10.6-.2", "", 0.8],
    ],
  },
  // A bridge of two arches.
  {
    outline: "M1 9.6h22v9h-22zM1 7h22",
    strokes: [
      ["M1 18h22v3.6H1z", "#7fa0a0", 0],
      [
        "M1 10c7-3.6 15-3.6 22 0v9h-2.4c0-6-7-6-7 0h-3.2c0-6-7-6-7 0H1z",
        "#cfb27c",
        1.1,
      ],
      ["M1 7.6c7-3.6 15-3.6 22 0M4 6.4v2.4M12 4.9v2.4M20 6.4v2.4", "", 0.9],
      ["M1.4 21c3-.9 6.4-.8 10.6.1s7.4.9 10.6-.1", "", 0.8],
    ],
  },
];
let ready;

/** Draws the mark of a stop with its middle at that point. */
export function mark(c, kind, x, y, size) {
  ready ??= MARKS.map(({ outline, strokes }) => ({
    outline: new Path2D(outline),
    strokes: strokes.map(([d, ...look]) => [new Path2D(d), ...look]),
  }));
  const { outline, strokes } = ready[kind],
    k = size / 24;
  c.save();
  c.translate(x - size / 2, y - size / 2);
  c.scale(k, k);
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = "#f0e2bf70";
  c.lineWidth = 3;
  c.stroke(outline);
  for (const [path, fill, width, ink = INK] of strokes) {
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (!width) continue;
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke(path);
  }
  c.restore();
}
