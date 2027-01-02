import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { chunks, parse } from "../src/glb.js";
import { Skeleton, invert, sample, times } from "../src/esqueleto.js";
import {
  Actor,
  HIT,
  SHOT,
  chips,
  clipFor,
  direct,
  foresee,
  gait,
  glide,
} from "../src/actuar.js";
import { CANNON, facing, fallen, gala, march, rushed } from "../src/elenco.js";
import { Figures } from "../src/figuras.js";
import { Game } from "../src/game.js";
import { NAMES, figure } from "../tools/figuras-prueba.mjs";

const bytes = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const file = (name) => parse(bytes(figure(name)));
const near = (a, b, e = 1e-4) => assert(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const cast = (name, seed = 0.3) =>
  new Actor(new Skeleton(file(name)).clips, seed);

test("Lee una figura del contrato: niveles, máscara, huesos y ciclos", () => {
  const f = file("lancero");
  assert.equal(f.lods.length, 2);
  assert(f.lods[0].index.length > f.lods[1].index.length);
  for (const l of f.lods) {
    assert.equal(l.pos.length, l.count * 3);
    assert(l.index.every((i) => i < l.count));
    assert(l.pos.every(Number.isFinite));
    assert(l.mask.every((v) => v >= 0 && v <= 1));
  }
  near(f.clips.walk.stride, 1.12);
  near(f.clips.attack.duration, 0.9);
  assert.equal(f.image.type, "image/png");
});
test("Un archivo que no es una figura se rechaza sin leer de más", () => {
  assert.throws(() =>
    chunks(new TextEncoder().encode("<!doctype html><html>hola</html>").buffer),
  );
  assert.throws(() => chunks(new ArrayBuffer(4)));
});
test("Las figuras publicadas cumplen el contrato", () => {
  const folder = new URL("../public/caudillos/figuras/", import.meta.url);
  const names = existsSync(folder) ? readdirSync(folder) : [];
  for (const name of names.filter((n) => n.endsWith(".glb"))) {
    const f = parse(bytes(readFileSync(new URL(name, folder)))),
      s = new Skeleton(f);
    assert(s.count <= 48, name);
    assert(f.lods[0].index.length / 3 <= 4500, name);
    if (name.startsWith("gala-")) {
      // What is worn on top hangs from the very same bones.
      const under = parse(
        bytes(readFileSync(new URL(name.replace("gala-", ""), folder))),
      );
      const bones = (g) => g.joints.map((j) => g.nodes[j].name).join();
      assert.equal(bones(f), bones(under), name);
      assert.deepEqual([...f.inverse], [...under.inverse], name);
      for (const l of f.lods) {
        const all = l.galas.reduce((sum, g) => sum + g.count, 0);
        assert.equal(all, l.index.length, name);
      }
      continue;
    }
    assert(s.clips.walk?.stride > 0, name + " sin paso");
    for (const c of Object.values(s.clips)) s.outline(c, f.lods.at(-1));
  }
});

test("Una pista se interpola por el camino corto y no se pasa de los extremos", () => {
  const h = Math.SQRT1_2;
  const track = {
    path: "r",
    mode: "LINEAR",
    times: [0, 1],
    values: [0, 0, 0, 1, 0, -h, 0, -h], // the same turn, written the long way
  };
  const half = sample(track, 0.5, []);
  near(Math.abs(half[1]), Math.sin(Math.PI / 8), 1e-3);
  near(Math.hypot(...half), 1);
  near(Math.abs(sample(track, 9, [])[1]), h);
  near(sample(track, -1, [])[3], 1);
  const step = {
    ...track,
    path: "t",
    mode: "STEP",
    values: [1, 2, 3, 4, 5, 6],
  };
  assert.deepEqual(sample(step, 0.99, []), [1, 2, 3]);
});
test("La inversa deshace una matriz", () => {
  const m = [0, -2, 0, 3, 2, 0, 0, 4, 0, 0, 2, 5];
  times(m, 0, invert(m), 0, new Array(12), 0).forEach((v, n) =>
    near(v, n % 5 ? 0 : 1),
  );
});
test("Los ciclos cierran y la mezcla no encoge los huesos", () => {
  const s = new Skeleton(file("peon"));
  const pose = (layers) => {
    const out = new Float32Array(s.count * 12);
    s.pose(layers, out, 0);
    return out;
  };
  for (const name of [
    "idle",
    "walk",
    "run",
    "work",
    "pick",
    "chop",
    "saw",
    "above",
    "below",
  ]) {
    const clip = s.clips[name],
      a = pose([{ clip, t: 0, loop: true, w: 1 }]),
      b = pose([{ clip, t: clip.duration * 0.99999, loop: true, w: 1 }]);
    a.forEach((v, n) => near(v, b[n], 2e-3));
  }
  // Half way between two very different moments.
  const mix = pose([
    { clip: s.clips.idle, t: 0, loop: true, w: 1 },
    { clip: s.clips.die, t: 9, loop: false, w: 0.5 },
  ]);
  for (let j = 0; j < s.count; j++)
    for (let r = 0; r < 12; r += 4)
      near(
        Math.hypot(mix[j * 12 + r], mix[j * 12 + r + 1], mix[j * 12 + r + 2]),
        1,
        1e-3,
      );
});
test("El contorno conocido encierra la figura desde cualquier lado", () => {
  const f = file("caballo"),
    s = new Skeleton(f),
    l = f.lods[0];
  s.outline(s.clips.run, l);
  const out = new Float32Array(s.count * 12);
  for (const [t, angle] of [
    [0.1, 0.4],
    [0.33, 2.9],
    [0.5, -1.7],
  ]) {
    const layer = { clip: s.clips.run, t, loop: true, w: 1 },
      box = s.reach(layer, angle, [1e9, -1e9, 1e9, -1e9]);
    s.pose([layer], out, 0);
    for (let v = 0; v < l.count; v++) {
      const m = l.joints[v * 4] * 12,
        p = l.pos.subarray(v * 3, v * 3 + 3),
        at = (r) =>
          out[m + r] * p[0] +
          out[m + r + 1] * p[1] +
          out[m + r + 2] * p[2] +
          out[m + r + 3],
        x = Math.cos(angle) * at(0) + Math.sin(angle) * at(8);
      assert(x > box[0] - 0.05 && x < box[1] + 0.05);
    }
  }
});

const calm = { pace: 0, dt: 1 / 60 };
const live = (actor, now, seconds, each = () => {}) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    direct(actor, { ...calm, ...now(t) });
    actor.tick(1 / 60, 0);
    each(t);
  }
};
test("Elige quieto, paso o carrera, y no duda en el límite", () => {
  const a = cast("lancero");
  direct(a, calm);
  assert.equal(a.playing, "idle");
  direct(a, { ...calm, pace: 1 });
  assert.equal(a.playing, "walk");
  direct(a, { ...calm, pace: 2.9 });
  assert.equal(a.playing, "run");
  // Between both limits each one keeps what it was doing.
  direct(a, { ...calm, pace: 1.8 });
  assert.equal(a.playing, "run");
  direct(a, { ...calm, pace: 1.5 });
  direct(a, { ...calm, pace: 1.8 });
  assert.equal(a.playing, "walk");
  direct(a, { ...calm, pace: 0.25 });
  assert.equal(a.playing, "walk");
  direct(a, { ...calm, pace: 0.1 });
  assert.equal(a.playing, "idle");
  assert.equal(gait(cast("vaca"), 9), "walk");
});
test("El lanzazo llega justo cuando el motor descuenta la vida", () => {
  const a = cast("lancero");
  let due = 1.05,
    hits = [];
  live(
    a,
    () => {
      due -= 1 / 60;
      const struck = due <= 0;
      if (struck) due = 1.05;
      return { engaged: true, due, struck };
    },
    5,
    () => {
      if (due === 1.05) hits.push(a.top.t);
    },
  );
  assert.equal(hits.length, 4);
  for (const t of hits) near(t, HIT, 0.04);
});
test("El fusilero apunta, dispara a tiempo y vuelve a cargar", () => {
  const a = cast("fusilero"),
    seen = new Set();
  let due = 1.45,
    shots = [];
  live(
    a,
    () => {
      due -= 1 / 60;
      const struck = due <= 0;
      if (struck) due = 1.45;
      return { ranged: true, engaged: true, due, struck };
    },
    6,
    () => {
      seen.add(a.playing);
      if (due === 1.45) shots.push(a.top.t);
    },
  );
  assert(seen.has("reload") && seen.has("shoot"));
  for (const t of shots) near(t, SHOT, 0.04);
});
test("Un golpe que nadie vio venir se muestra igual", () => {
  const a = cast("lancero");
  live(a, () => ({}), 0.3);
  direct(a, { ...calm, struck: true, engaged: true, due: 1.05 });
  assert.equal(a.playing, "attack");
  assert(a.top.t > HIT - 0.1 && a.top.t <= HIT);
});
const published = (name) =>
  new Skeleton(
    parse(
      bytes(
        readFileSync(
          new URL(`../public/caudillos/figuras/${name}.glb`, import.meta.url),
        ),
      ),
    ),
  );
test("Entre golpe y golpe queda en guardia, y se afloja cuando termina la pelea", () => {
  for (const name of ["lancero", "jinete", "lanza", "caudillo", "fusilero"]) {
    const a = new Actor(published(name).clips, 0.3);
    direct(a, { ...calm, engaged: true, due: 0.9 });
    assert.equal(a.playing, "guard", name);
    direct(a, { ...calm, wary: true });
    assert.equal(a.playing, "guard", name);
    direct(a, calm);
    assert.equal(a.playing, "idle", name);
  }
  // Who has no guard waits as always.
  const peon = new Actor(published("peon").clips, 0.3);
  direct(peon, { ...calm, wary: true });
  assert.equal(peon.top.clip.name, "idle");
});
test("Hay dos golpes distintos, y los dos llegan a tiempo", () => {
  for (const name of ["lancero", "jinete", "lanza", "caudillo"]) {
    const a = new Actor(published(name).clips, 0.3),
      seen = new Set(),
      hits = [];
    let due = 1.05;
    live(
      a,
      () => {
        due -= 1 / 60;
        const struck = due <= 0;
        if (struck) due = 1.05;
        return { engaged: true, due, struck };
      },
      21,
      () => {
        if (due !== 1.05) return;
        seen.add(a.playing);
        hits.push(a.top.t);
      },
    );
    assert.deepEqual([...seen].sort(), ["attack", "attack2"], name);
    for (const t of hits) near(t, HIT, 0.04);
  }
});
test("Cada uno cae para un lado, y un cañón no gira", () => {
  const figures = { add: () => true },
    turned = (k, seed) => {
      const o = { k, seed, angle: 1 };
      for (let n = 0; n < 120; n++) fallen(figures, o, 1 / 60, [1, 1, 1], 1);
      return o.angle - 1;
    };
  const all = [0.11, 0.37, 0.52, 0.93].map((seed) => turned(2, seed));
  assert.equal(new Set(all.map((n) => n.toFixed(2))).size, 4);
  for (const n of all) assert(Math.abs(n) <= 0.95);
  assert.equal(turned(CANNON, 0.37), 0);
});
test("Quien muere no se levanta, y las capas no se acumulan", () => {
  const a = cast("jinete");
  live(a, (t) => ({ pace: t < 1 ? 5 : 0, hurt: t > 0.5 }), 2);
  live(a, () => ({ dead: true, struck: true, pace: 3 }), 4);
  assert.equal(a.playing, "die");
  assert(a.top.t > a.top.clip.duration);
  assert.equal(a.layers.length, 1);
});
test("Sin un ciclo se usa el más parecido, y nunca falla", () => {
  assert.equal(clipFor({ idle: 1, walk: 1 }, "run"), "walk");
  assert.equal(clipFor({ idle: 1, graze: 1 }, "lie"), "graze");
  assert.equal(clipFor({ idle: 1 }, "hurt"), undefined);
  for (const name of NAMES) {
    const a = cast(name);
    for (const now of [
      {},
      { pace: 5 },
      { work: true },
      { hurt: true },
      { rest: "lie" },
      { struck: true },
      { cheer: true },
      { dead: true },
    ]) {
      direct(a, { ...calm, ...now });
      a.tick(0.02, 0.5);
      assert(a.top.clip.frames > 1);
    }
  }
});
test("El pico y el hacha sacan esquirlas una vez por golpe, y la azada ninguna", () => {
  for (const [tool, blows] of [
    ["pick", 5],
    ["chop", 5],
    [undefined, 0],
  ]) {
    const a = cast("peon", 0.3),
      dt = 1 / 50;
    let n = 0;
    direct(a, { ...calm, work: true, tool });
    const seconds = 5 * a.clips.pick.duration;
    for (let t = 0; t < seconds - dt / 2; t += dt) {
      direct(a, { ...calm, work: true, tool });
      a.tick(dt, 0);
      n += chips(a);
    }
    assert(Math.abs(n - blows) <= (tool ? 1 : 0), `${n} golpes`);
  }
});
test("Los dos de una sierra llevan el mismo tiempo", () => {
  const [a, b] = [cast("peon", 0.2), cast("peon", 0.8)];
  for (let n = 0; n < 200; n++) {
    const beat = (n / 97) % 1;
    direct(a, { ...calm, work: true, saw: "above", beat });
    direct(b, { ...calm, work: true, saw: "below", beat });
    for (const man of [a, b]) {
      man.tick(1 / 60, 0);
      near(man.top.t / man.top.clip.duration, beat);
    }
  }
  assert.equal(a.playing, "above");
  assert.equal(b.playing, "below");
});
test("El mismo tipo de figura no se mueve al unísono", () => {
  const all = [0.11, 0.37, 0.52, 0.93].map((n) => cast("lancero", n));
  for (const a of all) direct(a, calm);
  assert.equal(new Set(all.map((a) => a.top.t.toFixed(3))).size, 4);
  for (const a of all) assert(a.rate >= 0.94 && a.rate <= 1.06);
});

test("Prevé el golpe solo contra un rival al alcance", () => {
  const w = new Float64Array(200);
  const unit = (i, k, team, x) => {
    w[i] = k;
    w[i + 1] = team;
    w[i + 2] = x;
    w[i + 6] = 0.29;
  };
  unit(32, 2, 0, 0);
  unit(56, 2, 1, 0.9);
  w[32 + 7] = 56;
  w[32 + 10] = 0.2;
  assert.deepEqual(foresee(w, 32), { engaged: true, due: 0.2 });
  w[56 + 2] = 4;
  assert.deepEqual(foresee(w, 32), {});
  w[32] = 3; // a rifle reaches that far
  assert.equal(foresee(w, 32).due, 0.2);
  w[56 + 1] = 0; // a friend
  assert.deepEqual(foresee(w, 32), {});
});
test("Se sigue al motor sin tirones: marcha pareja, sin atraso y quieto al parar", () => {
  const o = {};
  let x = 0,
    last,
    worst = 0;
  for (let n = 0; n < 240; n++) {
    // The rules move in jumps of a twentieth; the picture mixes two of them.
    x = 2.9 * (n / 60);
    glide(o, x, 0, 1 / 60, Math.PI / 2, true);
    if (n > 60) {
      if (last !== undefined) worst = Math.max(worst, Math.abs(o.moved - last));
      last = o.moved;
    }
  }
  assert(worst < 1e-3);
  assert(Math.abs(o.px - x) < 0.04);
  for (let n = 0; n < 60; n++) glide(o, x, 0, 1 / 60, Math.PI / 2, false);
  const still = o.px;
  // Neighbours that push a little do not make anybody tremble.
  for (let n = 0; n < 60; n++)
    glide(o, x + (n % 2) * 0.03, 0, 1 / 60, Math.PI / 2, false);
  near(o.px, still, 0.02);
});
test("En una batalla real nadie tiembla ni se aleja de su lugar", () => {
  const engine = new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  );
  const g = Game.battle(
      engine,
      [1, 3, 0, 1, 16, 8, 6, 0, 0, 1, 16, 8, 6, ...new Array(11).fill(0)],
      0,
    ),
    { w } = g,
    seen = new Map(),
    jolts = [],
    lags = [];
  let left = 0;
  for (let n = 0; n < 60 * 16; n++) {
    for (left += 1 / 60; left >= 0.05 - 1e-9; left -= 0.05) g.step();
    const a = Math.min(1, left / 0.05),
      p = g.previous;
    for (const i of g.all().filter((i) => w[i] <= 4)) {
      const same = p[i + 19] === w[i + 19],
        at = (k) => (same ? p[i + k] + (w[i + k] - p[i + k]) * a : w[i + k]);
      let o = seen.get(w[i + 19]);
      if (!o) seen.set(w[i + 19], (o = { k: w[i] }));
      const { px, pz, was } = o;
      march(o, at(2), at(3), w, i, 1 / 60);
      if (px === undefined) continue;
      o.was = [(o.px - px) * 60, (o.pz - pz) * 60];
      if (was) jolts.push(Math.hypot(o.was[0] - was[0], o.was[1] - was[1]));
      // Who fights hand to hand is seen a step back, on purpose: see `room`.
      assert(Math.hypot(o.bx, o.bz) <= 0.601);
      lags.push(Math.hypot(o.px - o.bx - at(2), o.pz - o.bz - at(3)));
    }
  }
  const high = (l, q) => l.sort((a, b) => a - b)[Math.floor(l.length * q)];
  assert(high(jolts, 0.99) < 0.9, "cambio de velocidad en un cuadro");
  assert(high(lags, 0.99) < 0.5, "distancia al lugar verdadero");
});

test("two who fight hand to hand are seen at arm's length", () => {
  const w = new Float64Array(80),
    [i, j] = [8, 40];
  w.set([2, 0, 10, 10], i);
  w.set([2, 1, 11.05, 10], j);
  w[i + 7] = j;
  w[j + 7] = i;
  const a = {},
    b = {};
  for (let n = 0; n < 120; n++) {
    march(a, 10, 10, w, i, 1 / 60);
    march(b, 11.05, 10, w, j, 1 / 60);
  }
  assert.ok(Math.abs(b.px - a.px - 2) < 0.1, `${b.px - a.px}`);
  // Nobody in front: back where the rules say.
  w[i + 7] = 0;
  for (let n = 0; n < 240; n++) march(a, 10, 10, w, i, 1 / 60);
  assert.ok(Math.abs(a.px - 10) < 0.1);
});

test("the charge, the kneeling lancer and the bayonet", () => {
  const go = (name, now) => {
    const a = cast(name),
      { clips } = a;
    // The toys of the tests lack them.
    for (const [clip, like, who] of [
      ["charge", "run", ["jinete", "caudillo"]],
      ["brace", "guard", ["lancero"]],
      ["attack", "idle", ["fusilero"]],
    ])
      if (who.includes(name))
        clips[clip] ??= { ...(clips[like] ?? clips.idle), name: clip };
    for (let n = 0; n < 8; n++) {
      direct(a, { ...calm, ...now });
      a.tick(0.05, n / 8);
    }
    return a.playing;
  };
  const ride = { mounted: true, pace: 6 };
  assert.equal(go("jinete", { ...ride, charge: true }), "charge");
  assert.equal(go("caudillo", { ...ride, charge: true }), "charge");
  assert.equal(go("jinete", ride), "run");
  // Who has no charge of his own gallops as always.
  assert.equal(go("lanza", { ...ride, charge: true }), "run");
  assert.equal(go("lancero", { brace: true }), "brace");
  assert.equal(go("fusilero", { brace: true }), "idle");
  const gun = { ranged: true, engaged: true, due: 4 };
  assert.equal(go("fusilero", { ...gun, near: true }), "attack");
  assert.equal(go("fusilero", gun), "reload");
  // What each one has in front, read from the rules.
  const w = new Float64Array(80),
    [i, j] = [8, 40];
  w.set([4, 0, 10, 10], i);
  w.set([2, 1, 14, 10], j);
  w[i + 7] = j;
  w[j + 7] = i;
  w[i + 18] = 1;
  assert.equal(facing(w, i).charge, true);
  w[i + 16] = 1;
  assert.equal(rushed(w, j, [i, j]), true);
  w[i + 16] = -1; // it goes away
  assert.equal(rushed(w, j, [i, j]), false);
  w[i + 16] = 1;
  w[i + 18] = 0; // it stands still
  assert.equal(rushed(w, j, [i, j]), false);
  w[j + 1] = 0;
  assert.deepEqual(facing(w, i), {});
});

test("Cada facción tiene una tropa distinguida, y la herrería solo se ve en batalla", () => {
  const w = new Float64Array(80),
    rider = (civ, team = 0, more = {}) => ({ k: 4, civ, team, ...more });
  w[31] = -1;
  assert.deepEqual(gala(w, rider(0)), { own: true, armas: 0, ropa: 0 });
  // Every faction has one, and only one.
  const best = [4, 3, 4, 2, 2];
  for (let civ = 0; civ < 10; civ++)
    for (const k of [2, 3, 4])
      assert.equal(!!gala(w, { k, civ, team: 0 }), best[civ % 5] === k);
  assert.equal(gala(w, { k: 1, civ: 0, team: 0 }), null);
  // Plain, for a faction that is no better on horseback.
  assert.equal(gala(w, rider(3)), null);
  // Arms and clothing of each side, where the rules keep them.
  [w[4], w[5], w[16], w[17]] = [2, 1, 0, 3];
  assert.deepEqual(gala(w, rider(0)), { own: true, armas: 2, ropa: 1 });
  assert.deepEqual(gala(w, rider(3, 1)), { own: false, armas: 0, ropa: 3 });
  // The same faction in its second colour is still the same.
  assert.equal(gala(w, rider(5)).own, true);
  // A caudillo wears the best of it. Other nations have no smithy of a town.
  assert.deepEqual(gala(w, rider(3, 0, { leader: true })), {
    own: true,
    armas: 2,
    ropa: 1,
  });
  assert.equal(gala(w, rider(0, 1, { warrior: true })), null);
  // Neighbours who took up arms wear none of it: the rules give them nothing.
  w[40 + 11] = -1;
  assert.equal(gala(w, { i: 40, k: 2, civ: 3, team: 0 }), null);
  w[40 + 11] = 0;
  assert.equal(gala(w, { i: 40, k: 2, civ: 3, team: 0 }).own, true);
  // In a town game those numbers are its food and its wood.
  w[31] = 0;
  assert.deepEqual(gala(w, rider(0)), { own: true, armas: 0, ropa: 0 });
});

test("Lo que se lleva puesto entra en el recuadro de cada figura", () => {
  const read = (name) =>
      parse(
        bytes(
          readFileSync(
            new URL(`../public/caudillos/figuras/${name}.glb`, import.meta.url),
          ),
        ),
      ),
    s = new Skeleton(read("jinete")),
    body = read("gala-jinete").lods.at(-1),
    clip = s.clips.idle,
    layer = { clip, t: 0.2, loop: true },
    empty = () => [1e9, -1e9, 1e9, -1e9],
    kept = new Map();
  s.outline(clip, read("jinete").lods.at(-1));
  const plain = s.reach(layer, 1, empty()),
    full = s.reach(layer, 1, empty(), s.outline(clip, body, kept));
  // The feather and the flag go above, and nothing gets smaller.
  assert(full[3] > plain[3] + 0.2);
  assert(full[0] <= plain[0] && full[1] >= plain[1] && full[2] <= plain[2]);
  assert.equal(kept.size, 1);
  assert.deepEqual(s.reach(layer, 1, empty()), plain);
});

/** Figures over a stand-in for WebGL that only counts how many of each are drawn,
 * with a lancer already here. */
function counting(most = 4096) {
  const drawn = {};
  let using;
  const gl = new Proxy(
    {
      getParameter: () => most,
      useProgram: (p) => (using = p),
      drawElementsInstanced: (_, count, type, from, many) =>
        (drawn[using] = (drawn[using] ?? 0) + many),
    },
    { get: (o, k) => o[k] ?? (/^[A-Z]/.test(k) ? k : () => ({})) },
  );
  let made = 0;
  const figures = new Figures(gl, () => ({
    p: ["sun", "body"][made++],
    u: {},
  }));
  const f = file("lancero"),
    bones = new Skeleton(f);
  for (const clip of Object.values(bones.clips)) {
    bones.bake(clip);
    bones.outline(clip, f.lods.at(-1));
  }
  figures.stretch(8 + bones.count * 3);
  figures.models.set("lancero", {
    name: "lancero",
    bones,
    levels: f.lods.map((l) => ({ from: 0, count: l.index.length })),
    silla: -1,
  });
  figures.begin(
    { x: 0, z: 0, ex: 7, ey: 5, canvas: { width: 700, height: 500 } },
    false,
  );
  return { drawn, figures };
}
const LANCER = { rider: "lancero", team: [1, 1, 1], coat: [1, 1, 1] };
const STILL = { dt: 0.03, moved: 0, pace: 0 };
test("Quien queda fuera del cuadro da sombra, pero no se pinta en la celda de otro", () => {
  const { drawn, figures } = counting();
  // Two in sight and three just past the right edge.
  for (const px of [-2, 2, 9, 9.5, 10])
    figures.add({ px, pz: 0, seed: 0.3, angle: 0 }, LANCER, STILL);
  figures.layout();
  figures.render();
  assert.equal(figures.items.length, 5);
  assert.equal(figures.shown, 2);
  assert.equal(drawn.sun, 5);
  assert.equal(drawn.body, 2);
});
test("Con cientos por lado nadie queda sin cuerpo", () => {
  const crowd = (figures, n) =>
    Array.from({ length: n }, (_, i) =>
      figures.add(
        { px: (i % 40) / 4 - 5, pz: (i % 23) / 4 - 3, seed: 0.3, angle: 0 },
        LANCER,
        STILL,
      ),
    );
  let { drawn, figures } = counting();
  crowd(figures, 1201);
  figures.layout();
  figures.render();
  assert.equal(drawn.sun, 1201);
  assert.equal(drawn.body, 1201);
  // On a card with no room for so many, the rest are told to be the flat ones.
  ({ drawn, figures } = counting(1024));
  assert.equal(crowd(figures, 1201).filter(Boolean).length, 1024);
  figures.layout();
  figures.render();
  assert.equal(drawn.body, 1024);
});
