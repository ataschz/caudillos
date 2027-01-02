// People and animals as models with a skeleton, drawn at the pace of the
// screen. The camera never turns and the sprites carry no depth, so each figure
// is drawn first into a cell of a shared picture that does have depth and four
// samples per pixel. The cell lands on whole pixels and joins the queue as one
// more sprite. All of them share one map of the sun: every point of the ground
// is in shadow once or not at all, however many stand in the way.
import { Skeleton, times } from "./esqueleto.js";
import { parse } from "./glb.js";
import { Actor, chance, direct, serve } from "./actuar.js";
import { toneGLSL } from "./luz.js";

const LEN = Math.hypot(38, 41),
  FLAT = 38 / LEN,
  TALL = 41 / LEN;
// Shadow of one unit of height, from the lamp of the ray-traced scenes.
const SUN = [-25, 33, 17],
  SLANT = [SUN[0] / SUN[1], SUN[2] / SUN[1]],
  CEIL = 5; // nothing that casts a shadow is taller
const HEAD = 8, // texels before the joints in the row of each body
  ROWS = 640,
  BUDGET = 560_000; // triangles, shadows included
const UNIT = { cells: 12, sun: 13, skin: 14, data: 15 };
const PAD = 1.8; // ground beyond the edges that can throw shade inside

const skinning = `#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec3 pos;layout(location=1)in vec3 nrm;layout(location=2)in vec2 uv;
layout(location=3)in vec4 mask;layout(location=4)in uvec4 jnt;layout(location=5)in vec4 wgt;
uniform highp sampler2D data;uniform int first;
// On a hill the shade falls higher up in the picture, with the ground.
const float RISE=${(TALL / FLAT).toFixed(5)};
vec4 row(int x,int y){return texelFetch(data,ivec2(x,y),0);}
void body(int y,out vec3 p,out vec3 n){
 vec4 a=vec4(0),b=vec4(0),c=vec4(0);
 for(int k=0;k<4;k++){float w=wgt[k];if(w<=0.)continue;int x=${HEAD}+int(jnt[k])*3;a+=row(x,y)*w;b+=row(x+1,y)*w;c+=row(x+2,y)*w;}
 vec4 q=vec4(pos,1);vec3 s=vec3(dot(a,q),dot(b,q),dot(c,q)),m=vec3(dot(a.xyz,nrm),dot(b.xyz,nrm),dot(c.xyz,nrm));
 vec4 r0=row(0,y),r1=row(1,y),r2=row(2,y);q=vec4(s,1);
 p=vec3(dot(r0,q),dot(r1,q),dot(r2,q));n=vec3(dot(r0.xyz,m),dot(r1.xyz,m),dot(r2.xyz,m));}`;
const sunVS = `${skinning}
uniform vec2 ext;
void main(){int y=first+gl_InstanceID;vec3 p,n;body(y,p,n);float h=p.y-row(5,y).w;
 vec2 g=p.xz-vec2(${SLANT.map((n) => n.toFixed(5))})*h;g.y-=row(5,y).w*RISE;
 gl_Position=vec4(g.x/ext.x,-g.y*${FLAT.toFixed(5)}/ext.y,1.-2.*(h+.004)/${CEIL.toFixed(1)},1);}`;
const sunFS = `#version 300 es
precision mediump float;void main(){}`;
const bodyVS = `${skinning}
out vec3 at,normal;out vec4 shade;out vec2 tex;flat out vec3 team,coat;flat out vec4 box;
void main(){int y=first+gl_InstanceID;vec3 p,n;body(y,p,n);vec4 cell=row(3,y),t=row(4,y),c=row(5,y);
 at=vec3(p.x,p.y-c.w,p.z-c.w*RISE);normal=n;shade=mask;tex=uv;team=t.rgb;coat=c.rgb;box=row(6,y);
 gl_Position=vec4(vec2(p.x,p.y*${TALL.toFixed(5)}-p.z*${FLAT.toFixed(5)})*cell.xy+cell.zw,-(p.y*${FLAT.toFixed(5)}+(p.z-t.w)*${TALL.toFixed(5)})*.18,1);}`;
const bodyFS = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 at,normal;in vec4 shade;in vec2 tex;flat in vec3 team,coat;flat in vec4 box;out vec4 color;
uniform sampler2D skin;uniform sampler2DShadow sun;uniform vec2 ext;uniform float fine;
const vec3 L=vec3(${SUN.map((n) => (n / Math.hypot(...SUN)).toFixed(5))}),V=vec3(0,${FLAT.toFixed(5)},${TALL.toFixed(5)});
float lit(vec3 p){vec2 g=p.xz-vec2(${SLANT.map((n) => n.toFixed(5))})*p.y;
 vec3 q=vec3(vec2(g.x,-g.y*${FLAT.toFixed(5)})/ext*.5+.5,1.-(p.y+.035)/${CEIL.toFixed(1)});
 if(fine<.5)return texture(sun,q);
 vec2 e=.018/ext;return .25*(texture(sun,q+vec3(e.x,e.y*.4,0))+texture(sun,q+vec3(-e.x*.4,e.y,0))+texture(sun,q-vec3(e.x,e.y*.4,0))+texture(sun,q-vec3(-e.x*.4,e.y,0)));}
${toneGLSL}
// The film of the ray-traced scenes: AgX with medium high contrast.
vec3 film(vec3 c){
 c=mat3(.8425,.0423,.0424,.0784,.8785,.0784,.0792,.0792,.8791)*c;
 c=clamp((log2(max(c,1e-6))+12.47393)/16.5,0.,1.);
 c=clamp((c-.606)*1.2+.606,0.,1.);
 vec3 d=c*c,e=d*d;c=15.5*e*d-40.14*e*c+31.96*e-6.868*d*c+.4298*d+.1191*c-.00232;
 return clamp(mat3(1.1969,-.0529,-.053,-.098,1.1519,-.098,-.099,-.0989,1.151)*c,0.,1.);}
void main(){
 if(any(lessThan(gl_FragCoord.xy,box.xy))||any(greaterThan(gl_FragCoord.xy,box.zw)))discard;
 vec3 n=normalize(normal);if(!gl_FrontFacing)n=-n;
 float ao=shade.b,day=max(dot(n,L),0.);
 if(day>0.)day*=lit(at+n*.03);
 vec3 base=texture(skin,tex,-.6).rgb;
 vec3 sky=mix(vec3(.26,.24,.2),vec3(.53,.63,.81),smoothstep(-.9,.5,n.y))*ao;
 float edge=pow(1.-max(dot(n,V),0.),3.);
 vec3 c=base*(vec3(1.62,1.36,.98)*day*mix(.45,1.,ao)+sky*.82);
 c+=(base*.7+.05)*edge*(.3+.75*max(n.y,0.))*vec3(1.,.93,.78)*ao;
 vec3 h=normalize(L+V);
 c+=vec3(1.,.9,.7)*pow(max(dot(n,h),0.),24.)*day*.16*(.4+base);
 // Metal gives back the sky, the ground and the sun.
 if(shade.a>.02){vec3 r=reflect(-V,n);
  vec3 m=base*(mix(vec3(.2,.17,.13),vec3(1.05,1.15,1.3),smoothstep(-.35,.75,r.y))*ao+vec3(1.7,1.5,1.15)*day*.45+vec3(9.,8.2,6.6)*pow(max(dot(n,h),0.),40.)*day);
  c=mix(c,m,shade.a);}
 c=film(c*1.087);
 vec2 m=min(shade.rg*1.04,1.);
 const vec3 Y=vec3(.3,.59,.11);
 // The colour of the side stands out, and everything has a little more of its own.
 vec3 dye=max(mix(vec3(dot(team,Y)),team,1.25),0.)*1.06;
 c*=mix(vec3(1),dye,m.r)*mix(vec3(1),coat,m.g);
 c=tone(clamp(mix(vec3(dot(c,Y)),c,1.14),0.,1.));
 // White coats keep their volume instead of burning.
 color=vec4(mix(c,1.-.25*exp(3.-4.*c),step(.75,c)),1);}`;

/** The pieces of a dress that somebody wears, as runs of its triangles for each
 * level of detail. The same for all who wear the same. */
function wearing(model, { own, armas, ropa }) {
  const key = (own ? 16 : 0) + armas * 4 + ropa;
  let worn = model.worn.get(key);
  if (!worn) {
    const level = { armas, ropa },
      runs = model.galas.map((list) => {
        const out = [];
        for (const g of list) {
          const has = level[g.kind];
          if (has < g.min || has > g.max) continue;
          if (g.own >= 0 && g.own !== (own ? 1 : 0)) continue;
          const last = out.at(-1);
          if (last && last.from + last.count * 4 === g.from)
            last.count += g.count;
          else out.push({ from: g.from, count: g.count });
        }
        return out;
      });
    // Only the triangles that are worn, to know how much room they take.
    const { index, ...body } = model.body,
      used = new Set();
    for (const g of model.galas.at(-1))
      if (
        level[g.kind] >= g.min &&
        level[g.kind] <= g.max &&
        (g.own < 0 || g.own === (own ? 1 : 0))
      )
        for (let k = 0; k < g.count; k++) used.add(index[g.start + k]);
    worn = {
      model,
      runs,
      body: { ...body, only: [...used] },
      bounds: new Map(),
      triangles: runs.map((l) => l.reduce((s, r) => s + r.count, 0) / 3),
    };
    model.worn.set(key, worn);
  }
  return worn;
}

const pause = () => new Promise((done) => setTimeout(done));

export class Figures {
  /** make builds a program; art is where the models are. */
  constructor(gl, make, art = "caudillos/figuras/") {
    this.gl = gl;
    this.art = art;
    this.models = new Map();
    this.waiting = [];
    this.loading = 0;
    this.sun = make(gl, sunVS, sunFS);
    this.body = make(gl, bodyVS, bodyFS);
    this.frame = gl.createFramebuffer();
    this.flat = gl.createFramebuffer();
    this.dark = gl.createFramebuffer();
    this.color = gl.createRenderbuffer();
    this.depth = gl.createRenderbuffer();
    this.size = [0, 0];
    this.shade = [0, 0];
    this.items = [];
    this.vram = 0;
    this.cost = this.triangles = this.shown = 0;
    this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    const texture = (unit, filter) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    this.cells = texture(UNIT.cells, gl.LINEAR);
    this.night = texture(UNIT.sun, gl.LINEAR);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_COMPARE_MODE,
      gl.COMPARE_REF_TO_TEXTURE,
    );
    this.table = texture(UNIT.data, gl.NEAREST);
    this.width = 0;
    /** How many bodies there is room for. A horse is one more. */
    this.room = ROWS;
    this.most = Math.max(
      ROWS,
      Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)),
    );
    this.parts = 0;
    this.stretch(HEAD + 48 * 3);
    this.cover(4, 4);
    this.sheet(256, 256);
    for (const p of [this.sun, this.body]) {
      gl.useProgram(p.p);
      gl.uniform1i(p.u.data, UNIT.data);
    }
    gl.uniform1i(this.body.u.skin, UNIT.skin);
    gl.uniform1i(this.body.u.sun, UNIT.sun);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // Models --------------------------------------------------------------------
  /** The model if it is here. Asking for it is what brings it. */
  get(name) {
    const m = this.models.get(name);
    if (m !== undefined) return m;
    this.models.set(name, null);
    this.waiting.push(name);
    this.fetch();
    return null;
  }
  async fetch() {
    if (this.loading > 1 || !this.waiting.length) return;
    const name = this.waiting.shift();
    this.loading++;
    try {
      this.models.set(name, await this.load(name));
    } catch {
      // Without a model the sprite stays. Nothing to tell anybody.
      this.models.set(name, null);
    }
    this.loading--;
    this.fetch();
  }
  async load(name) {
    const answer = await fetch(this.art + name + ".glb");
    if (!answer.ok) return null;
    const file = parse(await answer.arrayBuffer());
    const bones = new Skeleton(file);
    const worn = file.lods[0].galas;
    if (!worn && !bones.clips.idle && !bones.clips.walk) return null;
    // A little at a time, so that no picture arrives late.
    let began = performance.now();
    for (const clip of Object.values(bones.clips)) {
      if (performance.now() - began > 4) {
        await pause();
        began = performance.now();
      }
      bones.bake(clip);
      if (performance.now() - began > 4) {
        await pause();
        began = performance.now();
      }
      bones.outline(clip, file.lods.at(-1));
    }
    let image = null;
    if (file.image)
      image = await createImageBitmap(
        new Blob([file.image.bytes], { type: file.image.type }),
        { colorSpaceConversion: "none", premultiplyAlpha: "none" },
      );
    if (this.gl.isContextLost()) return null;
    return this.upload(name, bones, file.lods, image);
  }
  upload(name, bones, lods, image) {
    const { gl } = this,
      count = lods.reduce((s, l) => s + l.count, 0),
      bytes = new ArrayBuffer(count * 40),
      real = new Float32Array(bytes),
      small = new Uint8Array(bytes);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const index = new Uint32Array(lods.reduce((s, l) => s + l.index.length, 0));
    let v = 0,
      at = 0;
    const levels = lods.map((l) => {
      const from = at,
        base = v;
      for (const i of l.index) index[at++] = i + base;
      for (let n = 0; n < l.count; n++, v++) {
        real.set(l.pos.subarray(n * 3, n * 3 + 3), v * 10);
        real.set(l.normal.subarray(n * 3, n * 3 + 3), v * 10 + 3);
        real.set(l.uv.subarray(n * 2, n * 2 + 2), v * 10 + 6);
        const b = v * 40 + 32;
        for (let k = 0; k < 4; k++) small[b + k] = l.joints[n * 4 + k];
        const w = l.weights.subarray(n * 4, n * 4 + 4),
          sum = w[0] + w[1] + w[2] + w[3] || 1;
        let rest = 255,
          most = 0;
        for (let k = 0; k < 4; k++) {
          rest -= small[b + 4 + k] = Math.round((w[k] / sum) * 255);
          if (w[k] > w[most]) most = k;
        }
        small[b + 4 + most] += rest; // they always add up to one
      }
      return { from: from * 4, count: at - from };
    });
    const masks = new Uint8Array(count * 4);
    v = 0;
    for (const l of lods)
      for (let n = 0; n < l.count; n++, v++)
        for (let k = 0; k < 4; k++)
          masks[v * 4 + k] = Math.round(
            Math.max(
              0,
              Math.min(1, k < 3 ? l.mask[n * 3 + k] : (l.shine?.[n] ?? 0)),
            ) * 255,
          );
    const buffer = (data, target) => {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, gl.STATIC_DRAW);
    };
    buffer(bytes, gl.ARRAY_BUFFER);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 40, 24);
    gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 40, 32);
    gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, 40, 36);
    buffer(masks, gl.ARRAY_BUFFER);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 4, 0);
    for (let k = 0; k < 6; k++) gl.enableVertexAttribArray(k);
    buffer(index, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    const skin = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + UNIT.skin);
    gl.bindTexture(gl.TEXTURE_2D, skin);
    const from = image ?? new ImageData(new Uint8ClampedArray(4).fill(200), 1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.SRGB8_ALPHA8,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      from,
    );
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    this.vram +=
      from.width * from.height * 5.3 + bytes.byteLength + index.byteLength;
    image?.close();
    if (HEAD + bones.count * 3 > this.width)
      this.stretch(HEAD + bones.count * 3);
    return {
      name,
      bones,
      vao,
      skin,
      levels,
      silla: bones.joint("silla"),
      galas: lods.map((l, n) =>
        (l.galas ?? []).map((g) => ({
          ...g,
          start: g.from,
          from: levels[n].from + g.from * 4,
        })),
      ),
      worn: new Map(),
      body: lods[0].galas && lods.at(-1),
    };
  }

  // Targets -------------------------------------------------------------------
  stretch(width) {
    const { gl } = this;
    this.width = width;
    this.rows = new Float32Array(width * 4 * this.room);
    gl.activeTexture(gl.TEXTURE0 + UNIT.data);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA32F,
      width,
      this.room,
      0,
      gl.RGBA,
      gl.FLOAT,
      null,
    );
  }
  /** The picture with the cells. */
  sheet(w, h) {
    const { gl } = this;
    this.size = [w, h];
    gl.activeTexture(gl.TEXTURE0 + UNIT.cells);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      w,
      h,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.flat);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      this.cells,
      0,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    for (const [buffer, format, slot] of [
      [this.color, gl.RGBA8, gl.COLOR_ATTACHMENT0],
      [this.depth, gl.DEPTH_COMPONENT16, gl.DEPTH_ATTACHMENT],
    ]) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(
        gl.RENDERBUFFER,
        this.samples,
        format,
        w,
        h,
      );
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, buffer);
    }
  }
  /** The map of the sun: the ground on screen and a little more. */
  cover(w, h) {
    const { gl } = this;
    this.shade = [w, h];
    gl.activeTexture(gl.TEXTURE0 + UNIT.sun);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.DEPTH_COMPONENT16,
      w,
      h,
      0,
      gl.DEPTH_COMPONENT,
      gl.UNSIGNED_SHORT,
      null,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dark);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.DEPTH_ATTACHMENT,
      gl.TEXTURE_2D,
      this.night,
      0,
    );
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
  }

  // A picture -----------------------------------------------------------------
  /** Starts a picture seen by this camera. light asks for the cheap version. */
  begin({ x, z, ex, ey, canvas }, light) {
    this.items.length = this.parts = 0;
    this.eye = { x, z, ex, ey };
    this.light = light;
    this.px = [canvas.width / 2 / ex, canvas.height / 2 / ey];
    this.view = [canvas.width, canvas.height];
    this.cost = 0;
  }
  /** Adds a figure, or says that its model is not here or there is no more
   * room, and it has to be the flat one. `o` remembers its body
   * between pictures. who: { rider, mount, team, coat, cloth, scale }, or
   * { cart, crew: [{ model, at: [x, z], angle }], shift } for what others pull.
   * gala is what they wear on top: { own, armas, ropa }, the troop that is the
   * pride of its faction and two levels of the smithy.
   * about turns the whole of it, and gun says that it stops and shoots. */
  add(o, who, now, alpha = 1) {
    const began = performance.now(),
      base = who.mount ?? who.cart,
      rider = who.rider && this.get(who.rider),
      mount = base && this.get(base),
      crew = who.crew?.map((c) => this.get(c.model));
    if ((who.rider && !rider) || (base && !mount) || crew?.includes(null))
      return null;
    // Counted before they are drawn, so that nobody is left without a body.
    const bodies = (rider ? 1 : 0) + (mount ? 1 : 0) + (crew?.length ?? 0);
    if (this.parts + bodies > this.most) return null;
    let b = o.body;
    if (
      !b ||
      b.rider?.model !== (rider || undefined) ||
      b.mount?.model !== (mount || undefined)
    ) {
      const seed = o.seed ?? 0;
      const make = (model, n) => {
        const actor = new Actor(model.bones.clips, seed * 97 + n);
        actor.model = model;
        return actor;
      };
      b = o.body = {
        rider: rider ? make(rider, 0) : undefined,
        mount: mount ? make(mount, 31) : undefined,
        crew: crew?.map((model, n) => ({
          actor: make(model, 50 + n),
          phase: chance(seed + n),
          pace: 0,
        })),
        phase: chance(seed + 2),
        tall: 0.96 + chance(seed + 4) * 0.08,
      };
    }
    const scale = (who.scale ?? 1) * b.tall,
      legs = b.mount ?? b.rider;
    now.scale = scale;
    // A horse at full tilt goes down fast, and its rider with it.
    if (b.mount) now.rush = 1.3;
    if (who.gun) serve(legs, now);
    else if (who.cart) legs.play("walk", { t: 0 });
    else if (!b.mount) direct(legs, now);
    else {
      // The horse only carries. What the rider does with the arms is apart.
      const under = { ...now, due: undefined, struck: false, cheer: false };
      direct(legs, b.rider ? under : now);
      if (b.rider) direct(b.rider, { ...now, mounted: true });
    }
    // Feet go with the ground: a cycle covers what its clip says.
    const stride = legs.top.clip.stride || (b.mount ? 1.9 : 1.12);
    b.phase += (now.moved ?? 0) / (stride * scale);
    b.phase -= Math.floor(b.phase);
    legs.tick(now.dt, b.phase);
    if (b.mount && b.rider) b.rider.tick(now.dt, b.phase);
    b.crew?.forEach((c, n) => this.pull(c, who.crew[n], o, who, scale, now.dt));
    const item = this.stage(o, b, who, scale, alpha);
    this.parts += item?.parts.length ?? 0;
    this.cost += performance.now() - began;
    return item ?? true;
  }
  /** One of those who pull: goes where the shaft takes it, on its own feet. */
  pull(c, spec, o, who, scale, dt) {
    c.gone = !spec;
    if (!spec) return;
    const { at, coat, team, dead, work } = spec,
      turn = o.angle + (who.about ?? 0),
      s = Math.sin(turn) * scale,
      k = Math.cos(turn) * scale,
      z = at[1] + (who.shift ?? 0),
      x = o.px + k * at[0] + s * z,
      y = o.pz - s * at[0] + k * z;
    let far = c.x === undefined ? 0 : Math.hypot(x - c.x, y - c.z);
    if (far > 1) far = 0;
    c.angle = spec.angle ?? turn;
    const back =
      far &&
      (x - c.x) * Math.sin(c.angle) + (y - c.z) * Math.cos(c.angle) <
        -0.4 * far;
    Object.assign(c, {
      x,
      z: y,
      coat: coat ?? who.coat,
      team: team ?? who.team,
    });
    if (dt > 0) c.pace += (far / dt - c.pace) * (1 - Math.exp(-dt * 10));
    direct(c.actor, { dt, pace: c.pace, scale, dead, work });
    const stride = c.actor.top.clip.stride || 1.2;
    c.phase += (back ? -far : far) / (stride * scale) + 1;
    c.phase -= Math.floor(c.phase);
    c.actor.tick(dt, c.phase);
  }
  /** Outline on screen. Nothing outside of it is worth posing. */
  stage(o, b, who, scale, alpha) {
    const { eye } = this,
      angle = (o.angle ?? 0) + (who.about ?? 0),
      shift = (who.shift ?? 0) * scale,
      x = o.px - eye.x + Math.sin(angle) * shift,
      z = o.pz - eye.z + Math.cos(angle) * shift,
      y = o.y ?? 0,
      sx = x,
      sy = y * TALL - z * FLAT;
    if (Math.abs(sx) > eye.ex + 4 || sy > eye.ey + 3 || sy < -eye.ey - 4)
      return null;
    const roll = o.lean ?? 0,
      pitch = o.pitch ?? 0,
      c = Math.cos(angle) * scale,
      s = Math.sin(angle) * scale;
    const root = [
      c,
      c * roll + s * pitch,
      s,
      x,
      0,
      scale,
      0,
      y,
      -s,
      c * pitch - s * roll,
      c,
      z,
    ];
    const box = [1e9, -1e9, 1e9, -1e9],
      item = { parts: [], alpha, z: o.pz, cell: null };
    const around = (actor, dx, dy) => {
      const own = [1e9, -1e9, 1e9, -1e9],
        { bones } = actor.model,
        { gala } = item.parts.find((p) => p.actor === actor) ?? {};
      for (const l of actor.layers)
        bones.reach(
          l,
          angle,
          own,
          gala ? bones.outline(l.clip, gala.body, gala.bounds) : undefined,
        );
      box[0] = Math.min(box[0], own[0] + dx);
      box[1] = Math.max(box[1], own[1] + dx);
      box[2] = Math.min(box[2], own[2] + dy);
      box[3] = Math.max(box[3], own[3] + dy);
    };
    const part = (actor, matrix, team, coat) => {
      let gala = null;
      if (who.gala && (actor === b.rider || actor === b.mount)) {
        const model = this.get("gala-" + actor.model.name);
        if (model) gala = wearing(model, who.gala);
      }
      item.parts.push({ actor, root: matrix, team, coat, gala });
    };
    if (b.mount) {
      part(b.mount, root, who.team, who.coat);
      around(b.mount, 0, 0);
    }
    if (b.rider) {
      const { rider, mount } = b;
      part(rider, mount ? null : root, who.team, who.cloth ?? who.coat);
      if (mount) {
        const { bones, silla } = mount.model,
          rest = bones.rest[Math.max(0, silla)];
        item.seat = silla;
        // The place of the rider is known once the horse has a pose.
        around(
          rider,
          rest[3],
          rest[7] * TALL - rest[11] * FLAT * Math.cos(angle),
        );
        const swing = Math.abs(rest[11]) + 0.12;
        box[0] -= swing;
        box[1] += swing;
        box[2] -= swing;
        box[3] += swing;
      } else around(rider, 0, 0);
    }
    for (const c of b.crew ?? []) {
      if (c.gone) continue;
      const steer = Math.max(-0.3, Math.min(0.3, (o.spin ?? 0) * 0.5)),
        ck = Math.cos(c.angle + steer) * scale,
        cs = Math.sin(c.angle + steer) * scale,
        cx = c.x - eye.x,
        cz = c.z - eye.z;
      part(
        c.actor,
        [ck, 0, cs, cx, 0, scale, 0, y, -cs, 0, ck, cz],
        c.team,
        c.coat,
      );
      around(c.actor, (cx - x) / scale, (-(cz - z) * FLAT) / scale);
    }
    const [kx, ky] = this.px,
      lean = Math.abs(roll) + Math.abs(pitch) + 0.02;
    const near = 0.03 + lean * box[3];
    const left = Math.floor((sx + (box[0] - near) * scale + eye.ex) * kx) - 1,
      right = Math.ceil((sx + (box[1] + near) * scale + eye.ex) * kx) + 1,
      low = Math.floor((sy + (box[2] - near) * scale + eye.ey) * ky) - 1,
      high = Math.ceil((sy + (box[3] + near) * scale + eye.ey) * ky) + 1;
    item.rect = [left, low, right - left, high - low];
    item.seen =
      right > 0 && left < this.view[0] && high > 0 && low < this.view[1];
    item.fall = o.fall;
    this.items.push(item);
    return item;
  }
  /** Finds a place for every cell, the tallest first. */
  layout() {
    const began = performance.now(),
      list = this.items.filter((i) => i.seen),
      wide = this.light ? 1024 : 2048,
      cap = 2048;
    list.sort((a, b) => b.rect[3] - a.rect[3]);
    let zoom = 1,
      used = 0;
    for (let turn = 0; turn < 6; turn++) {
      let x = 0,
        y = 0,
        row = 0;
      for (const i of list) {
        const w = Math.ceil(i.rect[2] * zoom),
          h = Math.ceil(i.rect[3] * zoom);
        if (x + w > wide) {
          x = 0;
          y += row;
          row = 0;
        }
        i.cell = [x, y, w, h];
        x += w;
        row = Math.max(row, h);
      }
      used = y + row;
      if (used <= cap) break;
      // Too many for the picture: all a little coarser.
      zoom *= Math.min(0.92, Math.sqrt(cap / used));
    }
    this.used = Math.min(cap, used);
    let tall = 256;
    while (tall < this.used) tall *= 2;
    if (list.length && (this.size[0] !== wide || this.size[1] < tall))
      this.grow = [wide, tall];
    this.sheetSize = this.grow ?? this.size;
    this.levels(list);
    this.cost += performance.now() - began;
  }
  /** Full detail for as many as fit in the budget, always the same ones. */
  levels(list) {
    const heavy = (p) =>
        p.actor.model.levels[0].count / 3 + (p.gala?.triangles[0] ?? 0),
      thin = (p) =>
        p.actor.model.levels.at(-1).count / 3 + (p.gala?.triangles.at(-1) ?? 0);
    let total = 0;
    for (const i of this.items) for (const p of i.parts) total += thin(p);
    const small = this.light;
    for (const i of list)
      for (const p of i.parts) {
        const tiny = i.rect[3] < 34;
        p.level = small || tiny ? 1 : 0;
        total += p.level ? thin(p) : heavy(p);
      }
    if (total > BUDGET) {
      const order = list
        .flatMap((i) => i.parts)
        .filter((p) => !p.level)
        .sort((a, b) => a.actor.seed - b.actor.seed);
      for (const p of order) {
        if (total <= BUDGET) break;
        total -= heavy(p) - thin(p);
        p.level = 1;
      }
    }
    this.triangles = total;
    this.shown = list.length;
  }
  /** Poses everybody and draws the map of the sun and the cells. */
  render() {
    const { gl, eye, width } = this;
    if (!this.items.length) return this.empty();
    if (this.parts > this.room) {
      while (this.room < this.parts) this.room *= 2;
      this.room = Math.min(this.room, this.most);
      this.stretch(this.width);
    }
    const { rows } = this,
      began = performance.now(),
      groups = new Map();
    let n = 0;
    const take = (p, item) => {
      if (p.row !== undefined || n >= this.room) return;
      const { model } = p.actor,
        key = p.gala ?? model;
      let g = groups.get(key);
      if (!g) {
        groups.set(key, (g = [[], [], []]));
        g.model = model;
        g.gala = p.gala;
      }
      // The last list is for who is out of the picture: they only cast shade.
      g[item.seen ? Math.min(p.level, model.levels.length - 1) : 2].push([
        p,
        item,
      ]);
      n++;
    };
    for (const item of this.items) for (const p of item.parts) take(p, item);
    const [W, H] = this.sheetSize,
      [kx, ky] = this.px,
      stride = width * 4;
    // A rider needs the saddle, so horses are posed first. Rows are handed out
    // by model, whatever the order.
    let at = 0;
    for (const g of groups.values()) {
      g.from = at;
      for (const list of g) for (const [p] of list) p.row = at++;
    }
    const write = (p, item) => {
      const k = p.row * stride,
        { bones } = p.actor.model;
      bones.pose(p.actor.layers, rows, k + HEAD * 4);
      if (!p.root) p.root = this.saddle(item, p, k);
      rows.set(p.root, k);
      if (item.cell && item.seen) {
        const [x, y, w, h] = item.cell,
          [left, low, rw, rh] = item.rect,
          zx = w / rw,
          zy = h / rh;
        rows[k + 12] = (2 * kx * zx) / W;
        rows[k + 13] = (2 * ky * zy) / H;
        rows[k + 14] = (2 * (x + (eye.ex * kx - left) * zx)) / W - 1;
        rows[k + 15] = (2 * (y + (eye.ey * ky - low) * zy)) / H - 1;
        rows[k + 24] = x;
        rows[k + 25] = y;
        rows[k + 26] = x + w;
        rows[k + 27] = y + h;
      }
      rows.set(p.team, k + 16);
      rows[k + 19] = item.z - eye.z;
      rows.set(p.coat, k + 20);
      rows[k + 23] = item.parts[0].root[7];
    };
    for (const item of this.items)
      for (const p of item.parts) if (p.row !== undefined) write(p, item);
    const posed = performance.now();
    gl.activeTexture(gl.TEXTURE0 + UNIT.data);
    gl.bindTexture(gl.TEXTURE_2D, this.table);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      width,
      at,
      gl.RGBA,
      gl.FLOAT,
      rows,
    );
    // The map of the sun, as fine as the screen.
    const share = this.light ? 0.6 : 1,
      ext = [eye.ex + PAD, eye.ey + PAD],
      grid = [
        Math.min(4096, Math.ceil((ext[0] * 2 * kx * share) / 8) * 8),
        Math.min(4096, Math.ceil((ext[1] * 2 * ky * share) / 8) * 8),
      ];
    if (grid[0] !== this.shade[0] || grid[1] !== this.shade[1])
      this.cover(...grid);
    if (this.grow) {
      this.sheet(...this.grow);
      this.grow = null;
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dark);
    gl.viewport(0, 0, ...grid);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.sun.p);
    gl.uniform2f(this.sun.u.ext, ...ext);
    for (const g of groups.values()) {
      const { model } = g,
        many = g[0].length + g[1].length + g[2].length,
        { from, count } = model.levels.at(-1);
      gl.bindVertexArray(model.vao);
      gl.uniform1i(this.sun.u.first, g.from);
      gl.drawElementsInstanced(
        gl.TRIANGLES,
        count,
        gl.UNSIGNED_INT,
        from,
        many,
      );
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.viewport(0, 0, W, H);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, W, Math.max(1, this.used));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.body.p);
    gl.uniform2f(this.body.u.ext, ...ext);
    gl.uniform1f(this.body.u.fine, this.light ? 0 : 1);
    gl.activeTexture(gl.TEXTURE0 + UNIT.sun);
    gl.bindTexture(gl.TEXTURE_2D, this.night);
    gl.activeTexture(gl.TEXTURE0 + UNIT.skin);
    /** Everybody of a group with one mesh. runs says which part of it. */
    const paint = (g, model, runs) => {
      gl.bindVertexArray(model.vao);
      gl.bindTexture(gl.TEXTURE_2D, model.skin);
      let first = g.from;
      // Without a cell of their own, those outside would land on somebody else's.
      g.slice(0, 2).forEach((list, level) => {
        gl.uniform1i(this.body.u.first, first);
        if (list.length)
          for (const { from, count } of runs(level))
            gl.drawElementsInstanced(
              gl.TRIANGLES,
              count,
              gl.UNSIGNED_INT,
              from,
              list.length,
            );
        first += list.length;
      });
    };
    for (const g of groups.values()) {
      const { gala, model } = g;
      paint(g, model, (level) => [model.levels[level] ?? model.levels[0]]);
      // The same bones move what they wear on top.
      if (gala)
        paint(g, gala.model, (level) => gala.runs[level] ?? gala.runs[0]);
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.flat);
    const h = Math.max(1, this.used);
    gl.blitFramebuffer(0, 0, W, h, 0, 0, W, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.frame);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [
      gl.COLOR_ATTACHMENT0,
      gl.DEPTH_ATTACHMENT,
    ]);
    gl.activeTexture(gl.TEXTURE0 + UNIT.cells);
    gl.bindTexture(gl.TEXTURE_2D, this.cells);
    this.finish();
    this.posing = posed - began;
    this.cost += performance.now() - began;
  }
  /** Where a rider goes: on the saddle of the horse as it is now. */
  saddle(item, p, k) {
    const horse = item.parts[0],
      { bones } = horse.actor.model,
      joint = Math.max(0, item.seat),
      rest = bones.rest[joint],
      pose = horse.row * this.width * 4 + HEAD * 4,
      out = new Array(12),
      seat = [1, 0, 0, rest[3], 0, 1, 0, rest[7], 0, 0, 1, rest[11]];
    if (item.fall === undefined) {
      // How much the saddle moved since the horse stood still, whatever way the
      // axes of its bone point.
      times(this.rows, pose + joint * 12, seat, 0, out, 0);
      return times(horse.root, 0, out, 0, new Array(12), 0);
    }
    // Whoever falls leaves the horse on one side and ends on the ground.
    const { clip, t } = p.actor.top,
      u = Math.min(1, t / clip.duration) ** 1.5;
    seat[3] += (item.fall < 0.5 ? -1 : 1) * 0.55 * u;
    seat[7] -= (rest[7] + clip.ends) * u;
    return times(horse.root, 0, seat, 0, new Array(12), 0);
  }
  /** Nobody on screen: the sun reaches the whole ground. */
  empty() {
    const { gl } = this;
    this.triangles = this.shown = 0;
    if (this.clean) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dark);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    this.finish();
    this.clean = true;
  }
  finish() {
    const { gl } = this;
    this.clean = false;
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, ...this.view);
  }
  /** Share of the map of the sun that is on screen, for whoever draws it. */
  get window() {
    const { ex, ey } = this.eye;
    return [ex / (ex + PAD), ey / (ey + PAD)];
  }
}
/** What the sprite shader needs to paint cells and shade. */
export const SHADE = `
uniform sampler2D cells;uniform highp sampler2DShadow sun;
float shadow(vec2 st,vec2 share){vec2 q=(st-.5)*share+.5,e=1.35/vec2(textureSize(sun,0));float s=0.;
 for(int k=0;k<8;k++){float a=float(k)*2.4,r=sqrt((float(k)+.5)/8.);s+=texture(sun,vec3(q+vec2(cos(a),sin(a))*r*e*1.6,.9992));}
 return 1.-s/8.;}`;
export const UNITS = UNIT;
