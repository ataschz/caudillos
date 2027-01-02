// Reads the figures of docs/figuras.md from binary glTF 2.0. It knows only what
// that contract asks for: one skin, two levels of detail, clips and a texture.
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TYPED = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
};
// Whole numbers that stand for fractions.
const UNIT = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

function accessor(json, bin, index) {
  const a = json.accessors[index],
    width = SIZE[a.type],
    Type = TYPED[a.componentType];
  if (!width || !Type || a.sparse) throw new Error("GLB: dato sin soporte");
  const out = new Float32Array(a.count * width);
  if (a.bufferView === undefined) return out;
  const view = json.bufferViews[a.bufferView],
    item = Type.BYTES_PER_ELEMENT,
    stride = view.byteStride || width * item,
    start = (view.byteOffset ?? 0) + (a.byteOffset ?? 0),
    scale = a.normalized ? 1 / UNIT[a.componentType] : 1;
  // Copied, because nothing promises that the file is aligned.
  const bytes = bin.slice(start, start + stride * (a.count - 1) + width * item);
  const from = new Type(bytes.buffer, 0, Math.floor(bytes.byteLength / item));
  const step = stride / item;
  for (let n = 0; n < a.count; n++)
    for (let k = 0; k < width; k++)
      out[n * width + k] = from[n * step + k] * scale;
  return out;
}

/** Splits a file into its description and its data. */
export function chunks(buffer) {
  const view = new DataView(buffer);
  if (
    buffer.byteLength < 20 ||
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2
  )
    throw new Error("GLB: no es una figura");
  let json,
    bin = new Uint8Array(0);
  for (let at = 12; at + 8 <= buffer.byteLength;) {
    const length = view.getUint32(at, true),
      kind = view.getUint32(at + 4, true);
    const data = new Uint8Array(buffer, at + 8, length);
    if (kind === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(data));
    else if (kind === 0x004e4942) bin = data;
    at += 8 + length;
  }
  if (!json) throw new Error("GLB: vacío");
  return { json, bin };
}

/** Joins the primitives of a mesh into plain arrays. */
function geometry(json, bin, mesh) {
  const parts = mesh.primitives.map((p) => {
    const read = (name) =>
      p.attributes[name] === undefined
        ? null
        : accessor(json, bin, p.attributes[name]);
    const pos = read("POSITION"),
      count = pos.length / 3;
    const color = read("COLOR_0"),
      wide = color ? color.length / count : 0;
    // Without the mask nothing is dyed and everything is in full light.
    const mask = new Float32Array(count * 3);
    for (let n = 0; n < count; n++)
      for (let k = 0; k < 3; k++)
        mask[n * 3 + k] = color ? color[n * wide + k] : k === 2 ? 1 : 0;
    return {
      count,
      pos,
      normal: read("NORMAL") ?? new Float32Array(count * 3),
      uv: read("TEXCOORD_0") ?? new Float32Array(count * 2),
      mask,
      // Opaque is cloth or skin; the less of it, the more it shines like metal.
      shine: Float32Array.from({ length: count }, (_, n) =>
        wide > 3 ? 1 - color[n * wide + 3] : 0,
      ),
      joints: read("JOINTS_0") ?? new Float32Array(count * 4),
      weights:
        read("WEIGHTS_0") ??
        Float32Array.from({ length: count * 4 }, (_, n) => (n % 4 ? 0 : 1)),
      index:
        p.indices === undefined
          ? Float32Array.from({ length: count }, (_, n) => n)
          : accessor(json, bin, p.indices),
    };
  });
  const join = (name) => {
    const out = new Float32Array(parts.reduce((s, p) => s + p[name].length, 0));
    let at = 0;
    for (const p of parts) {
      out.set(p[name], at);
      at += p[name].length;
    }
    return out;
  };
  const count = parts.reduce((s, p) => s + p.count, 0);
  const index = new Uint32Array(parts.reduce((s, p) => s + p.index.length, 0));
  let at = 0,
    base = 0;
  for (const p of parts) {
    for (const v of p.index) index[at++] = v + base;
    base += p.count;
  }
  return {
    count,
    index,
    pos: join("pos"),
    normal: join("normal"),
    uv: join("uv"),
    mask: join("mask"),
    shine: join("shine"),
    joints: join("joints"),
    weights: join("weights"),
  };
}

/** A figure: its levels of detail, skeleton, clips and the packed picture. */
export function parse(buffer) {
  const { json, bin } = chunks(buffer);
  const nodes = json.nodes.map((n) => ({
    name: n.name ?? "",
    parent: -1,
    t: n.translation ?? [0, 0, 0],
    r: n.rotation ?? [0, 0, 0, 1],
    s: n.scale ?? [1, 1, 1],
    matrix: n.matrix,
  }));
  json.nodes.forEach((n, i) => {
    for (const c of n.children ?? []) nodes[c].parent = i;
  });
  const bodies = json.nodes.filter(
    (n) => n.mesh !== undefined && n.skin !== undefined,
  );
  if (!bodies.length) throw new Error("GLB: sin malla con esqueleto");
  const level = (n) =>
    /_(\d)$/.exec(n.name ?? "")?.[1] ??
    /_(\d)$/.exec(json.meshes[n.mesh].name ?? "")?.[1] ??
    "0";
  const lods = ["0", "1"]
    .map((k) => bodies.filter((n) => level(n) === k))
    .filter((list) => list.length)
    .map((list) => ({
      ...geometry(json, bin, {
        primitives: list.flatMap((n) => json.meshes[n.mesh].primitives),
      }),
      // What is worn on top of another figure, and at which levels.
      galas: json.meshes[list[0].mesh].extras?.galas,
    }));
  const skin = json.skins[bodies[0].skin];
  const clips = {};
  for (const a of json.animations ?? []) {
    let duration = 0;
    const tracks = a.channels
      .filter((c) => c.target.node !== undefined && c.target.path !== "weights")
      .map((c) => {
        const s = a.samplers[c.sampler],
          times = accessor(json, bin, s.input);
        duration = Math.max(duration, times[times.length - 1]);
        return {
          node: c.target.node,
          path: { translation: "t", rotation: "r", scale: "s" }[c.target.path],
          times,
          values: accessor(json, bin, s.output),
          mode: s.interpolation ?? "LINEAR",
        };
      });
    clips[a.name] = {
      name: a.name,
      duration,
      stride: Number(a.extras?.stride) || 0,
      tracks,
    };
  }
  let image = null;
  const picture = json.images?.[0];
  if (picture?.bufferView !== undefined) {
    const v = json.bufferViews[picture.bufferView],
      at = v.byteOffset ?? 0;
    image = {
      type: picture.mimeType,
      bytes: bin.slice(at, at + v.byteLength),
    };
  }
  return {
    lods,
    nodes,
    joints: skin.joints,
    inverse:
      skin.inverseBindMatrices === undefined
        ? null
        : accessor(json, bin, skin.inverseBindMatrices),
    clips,
    image,
  };
}
