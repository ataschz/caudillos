import { atEdge, homebound, isAllied } from "./auxiliares.js";
import { cardName, meter } from "./medidor.js";
import { reach } from "./camara.js";
import { clamp, random } from "./game.js";
import {
  W,
  H,
  SPAN,
  WILDS,
  mix,
  ground,
  pathDistance,
  splat,
  scenery,
  chartCanvas,
} from "./terrain.js";
import {
  CANNON,
  fallen,
  march,
  neighbour,
  saddled,
  soldier,
  spear,
  TROOPER,
} from "./elenco.js";
import { Figures, SHADE, UNITS } from "./figuras.js";
import { flagFS, sway, swayVS, swayFS } from "./viento.js";
import { GRAIN, net, grain, groundVS, groundFS } from "./suelo.js";
import { Relief, SIZE } from "./lomas.js";
import { chartWoods, Glade, plantWoods } from "./monte.js";
import { lightVS, lightFS, LIGHT, toneGLSL } from "./luz.js";
import {
  beams,
  depth,
  digging,
  gates,
  inBattle,
  lookAt,
  MIDDLE,
  mound,
  rails,
  rubble,
  STAKES,
  stakes,
  trench,
} from "./zanja.js";
import { digFS } from "./zanja-luz.js";
import { Sharpness } from "./nitidez.js";
import { Air, carry, DUST } from "./aire.js";
import atlas from "../art/atlas.json" with { type: "json" };
import extra from "../art/pueblo.json" with { type: "json" };
import air from "../art/aire.json" with { type: "json" };
import tropa1Src from "../art/tropa1.webp";
import tropa2Src from "../art/tropa2.webp";
import campoSrc from "../art/campo.webp";
import maskSrc from "../art/divisas.webp";
import sueloSrc from "../art/suelo.webp";
import aireSrc from "../art/aire.webp";
import backsSrc from "../art/banderas.webp";
import { bulk } from "./muestra.js";
import { Turf } from "./cesped.js";
import { COLS, ROWS, Veil, veilFS } from "./bruma.js";
import { MOAT } from "./plano.js";
import { isClear, livery } from "./pano.js";
import { Rain } from "./lluvia.js";

// The camera never rotates, so the battlefield is drawn from ray-traced sprites.
// One quad paints the ground, one instanced call paints everything on it and
// another quad puts the light of the afternoon over both.
const LEN = Math.hypot(38, 41),
  FLAT = 38 / LEN, // screen height of one unit of ground depth
  TALL = 41 / LEN, // screen height of one unit of altitude
  PPU = [...atlas.ppu, ...extra.ppu, air.ppu];
const STRIDE = 20,
  MAX = 4096; // at first: with more on screen the list grows
const HEIGHT = [
  0, 1.55, 1.6, 1.75, 2.25, 3.4, 1.9, 2.3, 4.6, 0.7, 2, 2.6, 1.3, 1.3, 0, 2.1,
  2,
];
HEIGHT[CANNON] = 1.5;
HEIGHT[STAKES] = 1.7;
const SPRITE = [
  "",
  "",
  "",
  "",
  "",
  "comandancia",
  "casa",
  "cuartel",
  "mangrullo",
  "granja",
  "frutales",
  "monte",
  "veta",
  "cantera",
  "",
  "galpon",
  "pulperia",
];
const KIND = ["", "peon", "lancero", "fusilero", "jinete"];
const FRAME = { idle: 0, walk: 1, act: 9, die: 15 };
const splats = [];
// Criollo coats: alazán, zaino, oscuro, bayo, tobiano claro, colorado.
const coats = [
  [0.78, 0.42, 0.22],
  [0.46, 0.27, 0.17],
  [0.25, 0.21, 0.2],
  [1.02, 0.8, 0.5],
  [0.66, 0.6, 0.55],
  [0.6, 0.31, 0.19],
];
const BEAM = [0.36, 0.29, 0.22],
  RAIL = [0.5, 0.39, 0.28],
  HIDE = [0.27, 0.17, 0.11];
/** One of the rails that hold the stakes, to be drawn in its turn. */
const rail = ([a, b]) => [
  Math.max(a[2], b[2]) + 0.12,
  8,
  [0, a, b, 0.065, RAIL],
];
/** The two together that lash a rail to the stakes behind it. */
const lashes = ([a, b]) =>
  [0.2, 0.7].map((t) => {
    const [x, y, z] = a.map((v, k) => v + (b[k] - v) * t),
      foot = [x - 0.03, y - 0.1, z];
    return [
      Math.max(a[2], b[2]) + 0.13,
      8,
      [0, foot, [x + 0.03, y + 0.1, z], 0.05, HIDE],
    ];
  });
/** How a piece of the ditch closes and, if it is near, how far from there it
 * stops, in one number for the shader: see zanja-luz.js. */
const ending = (turn, far) =>
  (turn ?? 0) + (far < 2.5 ? 100 * (1 + Math.round(far * 20)) : 0);
const GREY = [1.22, 1.2, 1.16],
  LEAF = [1, 0.99, 0.95];
const FLOOR = [0.13, 0.13, 0.07]; // of a wood
const SHADOW = 0.59; // how dark, as in the sprites
const MIST = 8, // the units of their textures
  HILLS = 9,
  BACKS = 10; // what is behind the flags
const quiet = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Which way the shade of something one pace tall falls: right, and away. */
const CAST = [0.7576, 0.515];

const shared = `#version 300 es
precision highp float;
uniform vec2 cam,ext;uniform float clock,px;`;
const spriteVS = `${shared}
in vec2 corner;in vec4 A,B,C,D,E;out vec2 uv,st;out vec4 team,coat;flat out vec4 opt,wind;flat out vec3 cell;
${swayVS}
void main(){int mode=int(D.w);
 // A flag that touches the top of its drawing needs some room above.
 st=corner;if(mode==8)st.y*=1.04;
 uv=B.xy+vec2(st.x,1.-st.y)*B.zw;team=C;coat=D;opt=E;cell=vec3(B.z,-B.w,log2(max(abs(B.z*px/A.z),1e-6)));
 vec2 p=A.xy+st*A.zw;gl_Position=vec4(p/ext,0,1);
 wind=mode==9||mode>10||mode<6&&(mode>0||E.z<2.)?vec4(0):breath(mode,D.xyz,A,vec2(A.x+cam.x,E.w));
 if(mode>12){wind=B;st=corner*A.zw;}}`;
// Kinds of instance, in coat.w: 0 a sprite, 1 ring, 2 worn ground, 3 dot,
// 4 glow, 5 pole, 9 smoke, 11 a figure from its cell, 12 the shade of all
// figures, 13 a piece of a ditch and 14 the shade of a row of stakes. The others, from 6 on, are sprites that the wind moves.
const spriteFS = (light) => `${shared}
precision highp sampler2DArray;${SHADE}
in vec2 uv,st;in vec4 team,coat;flat in vec4 opt,wind;flat in vec3 cell;out vec4 color;
uniform sampler2DArray art,art2,tile;uniform sampler2D divisa,divisa2,aire,backs;
${toneGLSL}${swayFS}${digFS}
// The camera is flat, so each sprite knows the size of its copy; a little larger
// keeps the art crisp, and what the wind bends shows no seams.
vec4 look(vec2 p){
 if(opt.y>5.5)return textureLod(aire,p,cell.z+log2(float(textureSize(aire,0).x))-.6);
 if(opt.y>2.5)return textureLod(art2,vec3(p,opt.y-3.),cell.z+log2(float(textureSize(art2,0).x))-.7);
 return textureLod(art,vec3(p,opt.y),cell.z+log2(float(textureSize(art,0).x))-.7);}
vec2 cloth(vec2 p){vec2 m=opt.y>2.5?texture(divisa2,vec2(p.x,(p.y+opt.y-3.)/3.)).rg:texture(divisa,vec2(p.x,(p.y+opt.y)/3.)).rg;return min(m*1.12,1.);}
bool straw(vec4 s){return s.a>.8&&s.r>s.b*1.3&&s.r<s.b*3.&&s.g>s.b*1.12&&s.r>.2;}
vec3 dye(vec3 c,vec2 m,vec3 fur){c=mix(c,c*team.rgb,m.r);return mix(c,c*fur,m.g);}
${flagFS}
void main(){
 int mode=int(coat.w);
 if(mode==11){color=texture(cells,uv)*team.a;return;}
 if(mode==12){color=vec4(team.rgb,1.)*shadow(st,opt.xy)*team.a;return;}
 if(mode==13){color=ditch(st-wind.xy,wind.zw,team,coat.xyz,opt);return;}
 if(mode==14){color=row(st-wind.xy,wind.zw,team.xyz,team.a);return;}
 if(mode==0||mode>5&&mode!=9){
  if(st.y>opt.x&&opt.x<1.)discard;
  int kind=int(opt.z);bool dyed=opt.y<1.5||opt.y>2.5&&opt.y<5.5||kind%2==1;
  // Where the wind brings this point from. Whatever moves looks twice; a flag, see viento.js.
  vec2 by=vec2(0);float curl=0.;bool flying=false;
  if(${light})by=vec2(0);
  else if(mode==6)by=-bend(st,wind);
  else if(mode==7)by=-crop(st,coat.x*.25,wind);
  else if(mode==8){flying=flies(st);if(flying&&st.x>coat.x){
   // The pole holds one end; the wave grows towards the other.
   float u=(st.x-coat.x)*9.,f=clock*(4.+wind.x*3.)+wind.y,k=u*5.-f;
   by.y=sin(k)*.017*min(1.,u*1.6)*(.45+wind.x)+(1.-wind.x)*u*.012;curl=.24*cos(k)*min(1.,u*2.);}}
  else if(mode==10)by.x=sin(clock*2.3+floor(st.x*11.)*1.7+wind.y)*.014*clamp((coat.z-st.y)*4.,0.,1.)*(.3+wind.x);
  else if(kind>1&&st.y<.62){
   // The loose ends of the eaves, each one on its own.
   float n=floor(st.x*130.),r=.3+.7*fract(sin(n*12.99)*4375.5);
   by.y=r*.016*(.25+wind.x)*(1.+sin(clock*(2.5+r*2.)+r*40.));}
  vec2 to=uv+by*cell.xy;
  vec4 c=mode==8&&st.y>1.?vec4(0):look(mode==7?to:uv);vec2 m=dyed?cloth(uv):vec2(0);
  if(${!light}&&mode!=7&&!flying&&by!=vec2(0)){
   vec4 s=look(to);
   if(mode==6)c=plant(c,s);
   else if(mode==0){if(!straw(c)&&straw(s))c=s;}
   else if(mode==10){vec2 q=cloth(to);if(max(q.r,q.g)*s.a>.45){c=s;m=q;c.rgb*=1.+curl;}}}
  if(flying){c=flag(st,by.y,curl);m=vec2(0);}
  if(mode==6)c.rgb*=team.rgb;
  if(dyed)c.rgb=dye(c.rgb,m,mode==8?vec3(1):mode==10?team.rgb.brg:coat.rgb);
  if(c.a<.004)discard;
  color=vec4(tone(c.rgb/c.a)*c.a,c.a)*team.a;
 }else{
  vec2 p=st*2.-1.;float r=length(p);
  if(mode==1){float w=opt.x,f=fwidth(r);float a=smoothstep(1.,1.-f,r)*smoothstep(1.-w-f,1.-w,r);
   float o=smoothstep(1.,1.-f,r)*smoothstep(1.-w*2.6,1.-w*1.2,r)*.45;
   if(opt.z>.5){float g=smoothstep(.36,.42,abs(fract(atan(p.y,p.x)*.15915*opt.z)-.5)*2.);a*=g;o*=g;}color=vec4(team.rgb*a,max(a,o))*team.a;}
  else if(mode==2){float n=texture(tile,vec3(st*.45+opt.zw,${GRAIN}.)).a;float a=smoothstep(1.,.1,r+(n-.4)*.7);color=vec4(team.rgb*(.82+n*.2),1.)*a*team.a;}
  else if(mode==3){color=vec4(team.rgb,1.)*team.a*smoothstep(1.,.55,r);}
  else if(mode==5){vec2 q=opt.zw,k=st*(q+.2)-.1;if(opt.y>.5)k.y=q.y-k.y;
   float d=abs(k.x*q.y-k.y*q.x)/max(length(q),.01);vec2 e=clamp(k,vec2(0),q)-k;d=max(d,length(e));
   float a=smoothstep(opt.x,opt.x*.55,d);color=vec4(team.rgb*(1.15-.5*d/opt.x)*a,a)*team.a;}
  else if(mode==9){
   // Smoke thins from its edges inwards as it grows old, and lets light in.
   float n=cos(opt.y),s=sin(opt.y);vec2 q=mat2(n,s,-s,n)*(st-.5)*1.08;if(max(abs(q.x),abs(q.y))>.49)discard;
   vec4 c=textureLod(aire,uv+(q-st+.5)*cell.xy,cell.z+log2(float(textureSize(aire,0).x))-.6);if(c.a<.004)discard;
   float a=smoothstep(opt.x*.75,opt.x*.55+.6,c.a),l=c.r/max(c.a,.01);
   color=vec4(team.rgb*mix(vec3(.5,.5,.56),vec3(1.1,1.05,.96),smoothstep(.05,.85,l+opt.x*.25)),1.)*a*team.a;}
  else{float a=pow(max(0.,1.-r),1.6);color=vec4(team.rgb*a*team.a,0.);}
 }}`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(p));
  const u = new Proxy(
    {},
    { get: (o, k) => (o[k] ??= gl.getUniformLocation(p, k)) },
  );
  return { p, u, at: (n) => gl.getAttribLocation(p, n) };
}
async function bitmap(src, size) {
  const blob = await (await fetch(src)).blob();
  return createImageBitmap(blob, {
    colorSpaceConversion: "none",
    premultiplyAlpha: "premultiply",
    ...size,
  });
}
// Sprites are 52 px per unit. Small screens and the saving mode show them at
// half that size or less, so they load a quarter of the texture memory. Whoever
// asked for the full graphics gets them on any screen: getting closer, the half
// ones are blurred, and turning a phone changed them.
export const needsDetail = (saving, asked = false) =>
  !saving &&
  (asked ||
    (innerHeight * Math.min(devicePixelRatio || 1, 1.5)) /
      Math.max(20, (28 * innerHeight) / innerWidth) >
      30);
// The people, animals and houses of a settlement travel in files of their own.
// They load the first time somebody looks at one and leave the graphics card
// when a battle starts.
const FOLK = ["gente1", "gente2", "caserio", "ropas"].map(
  (f) => `caudillos/${f}.webp`,
);
let artwork, artworkDetail;
export function loadArt(detail = needsDetail()) {
  if (artwork && artworkDetail === detail) return artwork;
  const [W, H] = atlas.size,
    half = { resizeWidth: W / 2, resizeHeight: H / 2, resizeQuality: "high" };
  artworkDetail = detail;
  return (artwork = Promise.all([
    ...[tropa1Src, tropa2Src, campoSrc].map((s) =>
      bitmap(s, detail ? {} : half),
    ),
    bitmap(maskSrc),
    bitmap(sueloSrc),
    bitmap(aireSrc),
    bitmap(backsSrc),
  ]).catch((e) => {
    artwork = undefined;
    throw e;
  }));
}

const record = (name) =>
  air.aire[name] ?? extra.pueblo[name] ?? atlas.campo[name];
const hash = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

export class World {
  static async create(canvas, detail, light) {
    const world = new World(canvas);
    await world.prepare(detail, light);
    return world;
  }
  constructor(canvas) {
    const gl = (this.gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    }));
    if (!gl) throw new Error("WebGL 2 no disponible");
    this.canvas = canvas;
    const named = gl.getExtension("WEBGL_debug_renderer_info");
    meter.gpu = cardName(
      gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ??
        "",
    );
    /** There is no graphics card: the processor paints. */
    this.software = /swiftshader|basic render|llvmpipe|softpipe|software/i.test(
      meter.gpu,
    );
    this.fine = true;
    this.budget = 16.7;
    this.maxRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.ratio = this.maxRatio;
    this.sharpness = new Sharpness();
    this.objects = new Map();
    this.planned = [];
    this.data = new Float32Array(MAX * STRIDE);
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.ready = false;
      this.figures = null;
      this.question = null;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      const { detail, light } = this;
      this.detail = undefined;
      this.prepare(detail, light);
    });
  }
  // The decoded images live only until the graphics card has its copy.
  async prepare(detail, light = false) {
    if (this.detail === detail && this.light === light) return;
    this.detail = this.fine = detail;
    this.light = light;
    const art = await loadArt(detail);
    if (this.detail !== detail || this.light !== light) return;
    if (this.gl.isContextLost()) return;
    if (this.ready) for (const t of this.textures) this.gl.deleteTexture(t);
    this.turf?.close();
    this.textures = [];
    const furnished = this.folk;
    this.folk = null;
    this.setup(art);
    for (const image of art) image.close();
    artwork = undefined;
    this.ready = true;
    if (this.game) this.upload();
    if (furnished || this.game?.life) await this.furnish();
  }
  /** Brings the art of the settlements, or throws if it cannot be had. */
  async furnish() {
    if (this.folk || !this.ready) return this.folk;
    const { gl, detail } = this,
      [W, H] = atlas.size;
    this.folk = (async () => {
      const [people, others, houses, cloth] = await Promise.all(
        FOLK.map((src, n) =>
          bitmap(
            src,
            detail || n > 2
              ? {}
              : {
                  resizeWidth: W / 2,
                  resizeHeight: H / 2,
                  resizeQuality: "high",
                },
          ),
        ),
      );
      if (gl.isContextLost() || this.detail !== detail) return;
      const array = gl.TEXTURE_2D_ARRAY,
        art = gl.createTexture(),
        mask = gl.createTexture();
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(array, art);
      gl.texParameteri(array, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(array, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(array, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texStorage3D(array, 4, gl.RGBA8, people.width, people.height, 3);
      [people, others, houses].forEach((image, i) =>
        gl.texSubImage3D(
          array,
          0,
          0,
          0,
          i,
          image.width,
          image.height,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          image,
        ),
      );
      gl.generateMipmap(array);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, cloth);
      for (const image of [people, others, houses, cloth]) image.close();
      this.furniture = [art, mask];
      this.vram +=
        people.width * people.height * 4 * 3 * 1.33 +
        cloth.width * cloth.height * 2;
    })();
    try {
      await this.folk;
    } catch (err) {
      this.folk = null;
      throw err;
    }
  }
  strip() {
    for (const t of this.furniture ?? []) this.gl.deleteTexture(t);
    this.furniture = null;
    this.folk = null;
  }
  setup([tropa, tropa2, campo, mask, suelo, aire, backs]) {
    const gl = this.gl;
    this.land = program(gl, groundVS, groundFS(SPAN));
    this.sprites = program(gl, spriteVS, spriteFS(this.light));
    this.sun = program(gl, lightVS, lightFS);
    this.mist = program(gl, groundVS, veilFS);
    this.turf = this.light ? new Turf(gl, program) : null;
    this.shower = new Rain(gl, program);
    const texture = (unit, target, filter, wrap) => {
      const t = gl.createTexture();
      this.textures.push(t);
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target, t);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap);
      return t;
    };
    const array = gl.TEXTURE_2D_ARRAY;
    texture(0, array, gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE);
    gl.texStorage3D(array, 4, gl.RGBA8, tropa.width, tropa.height, 3);
    [tropa, tropa2, campo].forEach((img, i) =>
      gl.texSubImage3D(
        array,
        0,
        0,
        0,
        i,
        img.width,
        img.height,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        img,
      ),
    );
    gl.generateMipmap(array);
    texture(1, gl.TEXTURE_2D, gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, mask);
    texture(2, array, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT);
    const n = suelo.height;
    gl.texStorage3D(array, Math.log2(n) + 1, gl.RGBA8, n, n, 5);
    const c = new OffscreenCanvas(n, n),
      ctx = c.getContext("2d");
    for (let i = 0; i < 4; i++) {
      ctx.drawImage(suelo, -i * n, 0);
      gl.texSubImage3D(
        array,
        0,
        0,
        0,
        i,
        n,
        n,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        c,
      );
    }
    gl.texSubImage3D(
      array,
      0,
      0,
      0,
      GRAIN,
      n,
      n,
      1,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      grain(n),
    );
    gl.generateMipmap(array);
    this.aire = texture(
      6,
      gl.TEXTURE_2D,
      gl.LINEAR_MIPMAP_LINEAR,
      gl.CLAMP_TO_EDGE,
    );
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, aire);
    gl.generateMipmap(gl.TEXTURE_2D);
    texture(BACKS, gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, backs);
    gl.generateMipmap(gl.TEXTURE_2D);
    texture(3, gl.TEXTURE_2D, gl.LINEAR, gl.CLAMP_TO_EDGE);
    texture(MIST, gl.TEXTURE_2D, gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG8, COLS, ROWS);
    texture(HILLS, gl.TEXTURE_2D, gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, ...SIZE);
    // Bytes on the card, with their reduced copies.
    this.vram =
      tropa.width * tropa.height * 4 * 3 * 1.33 +
      mask.width * mask.height * 2 +
      n * n * 4 * 5 * 1.33 +
      aire.width * aire.height * 4 * 1.33;
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const corner = (prog) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      const a = prog.at("corner");
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      return vao;
    };
    // Ground, mist and light know their points by number.
    this.bareVAO = gl.createVertexArray();
    this.spriteVAO = corner(this.sprites);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    this.kept = this.data.byteLength;
    gl.bufferData(gl.ARRAY_BUFFER, this.kept, gl.DYNAMIC_DRAW);
    ["A", "B", "C", "D", "E"].forEach((name, i) => {
      const a = this.sprites.at(name);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
      gl.vertexAttribDivisor(a, 1);
    });
    gl.useProgram(this.land.p);
    gl.uniform1i(this.land.u.splat, 3);
    gl.uniform1i(this.land.u.tile, 2);
    gl.uniform1i(this.land.u.relief, HILLS);
    gl.useProgram(this.sprites.p);
    gl.uniform1i(this.sprites.u.art, 0);
    gl.uniform1i(this.sprites.u.divisa, 1);
    gl.uniform1i(this.sprites.u.tile, 2);
    gl.uniform1i(this.sprites.u.art2, 4);
    gl.uniform1i(this.sprites.u.divisa2, 5);
    gl.uniform1i(this.sprites.u.aire, 6);
    gl.uniform1i(this.sprites.u.backs, BACKS);
    gl.uniform1i(this.sprites.u.cells, UNITS.cells);
    gl.uniform1i(this.sprites.u.sun, UNITS.sun);
    gl.useProgram(this.sun.p);
    gl.uniform1i(this.sun.u.tile, 2);
    gl.uniform1f(this.sun.u.grain, GRAIN);
    gl.useProgram(this.mist.p);
    gl.uniform1i(this.mist.u.mist, MIST);
    gl.uniform1i(this.mist.u.relief, HILLS);
    gl.uniform1i(this.mist.u.tile, 2);
    gl.uniform1f(this.mist.u.grain, GRAIN);
    try {
      this.figures ??= new Figures(gl, program);
    } catch {
      this.figures = null; // the sprites do the work
    }
    gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  upload() {
    if (!this.ready) return;
    this.turf?.forget();
    this.blind = true;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE3);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      W,
      H,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.splat,
    );
    if (!this.relief) return;
    gl.activeTexture(gl.TEXTURE0 + HILLS);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      ...SIZE,
      gl.RGBA,
      gl.FLOAT,
      this.relief.texels(),
    );
  }
  /** Height of the ground: that of the hill, or of the bridge. */
  level(x, z) {
    return this.relief ? this.relief.at(x, z) + ground(this.game.map, x, z) : 0;
  }
  load(game) {
    this.game = game;
    if (game.life) this.furnish().catch(() => {});
    else this.strip();
    this.objects = new Map();
    this.veil = game.foggy ? new Veil(game) : null;
    this.relief = game.hilly ? new Relief((x, z) => game.height(x, z)) : null;
    this.fx = [];
    // It was already raining when somebody looked.
    [this.rain, this.wet] = [game.rain ?? 0, game.wet ?? 0];
    this.remains = [];
    this.soil = { splat: null, size: [W, H], span: SPAN };
    this.ghost = null;
    this.sharpness.reset();
    this.rand = random(91);
    this.x = -11.65;
    this.z = 14.65;
    this.zoom = 1;
    this.life = 0;
    const plan = game.plan,
      dug = this.dig(game);
    if (dug) this.splat = splat(game.map, dug);
    else if (!plan) this.splat = splats[game.map] ??= splat(game.map);
    else {
      // The last two are kept, to look at how a work would be and come back.
      const old = this.planned.find((p) => p.key === plan.key) ?? {
        key: plan.key,
        splat: splat(game.map, plan.path),
      };
      this.planned = [old, ...this.planned.filter((p) => p !== old)].slice(
        0,
        2,
      );
      this.splat = old.splat;
    }
    this.soil.splat = this.splat;
    (this.air ??= new Air(this)).load();
    this.woods = game.woods;
    this.chart = chartWoods(
      chartCanvas(game.map, this.splat, this.relief),
      this.woods,
    );
    // Who digs a ditch leaves no tree next to it, nor by a gate.
    this.props = plantWoods(scenery(game), game).filter(
      (p) =>
        !this.dug ||
        (p.low || p.flat
          ? this.dug(p.x, p.z) > 1.2
          : this.dug(p.x, p.z) > 2.7 &&
            this.gates.every((g) =>
              g.every(([x, z]) => Math.hypot(p.x - x, p.z - z) > 3.2),
            )),
    );
    this.glade = new Glade(this.props);
    for (const p of this.props) {
      const f = record(p.name);
      p.move = sway(p.name, f);
      p.y = this.relief?.at(p.x, p.z) ?? 0;
      // No two plants have quite the same green.
      const k = hash(p.x * 3.1 + p.z * 7.7),
        l = 0.9 + 0.2 * hash(p.x * 5.3 + p.z);
      const dull = /^junco/.test(p.name) ? 0.82 : 1;
      const shade = p.wood ? 0.74 : dull;
      p.tint = [l * (0.95 + k * 0.1), l * (1.01 - k * 0.02), l * 0.96].map(
        (v) => v * shade,
      );
    }
    this.upload();
    this.resize();
  }
  /** Finds out about the works of the town: `trench` is its ditch, in pieces,
   * and `sink` how deep somebody stands in it. In a battle, gives back how far
   * the bare ground is. */
  dig(game) {
    const { life } = game,
      level = game.works;
    this.gates = life?.fort?.gates ?? [];
    this.fence = life?.fort?.posts ?? [];
    this.rails = life?.fort?.rails ?? [];
    this.trench = life?.fort?.ditch ?? [];
    this.dug = this.sink = null;
    this.works = lookAt(life?.levels[MOAT] ?? level);
    this.mound = () => 0;
    if (level) {
      const rule = (op, a, b) => game.rule(op, a, b);
      const sides = inBattle(rule);
      this.trench = trench(sides);
      if (level >= rule(370)) this.gates = gates(sides);
      this.sink = depth(this.trench, this.works);
      this.mound = mound(this.trench, this.works);
    }
    if (!this.trench.length) return null;
    const far = (this.dug = digging(this.trench));
    if (!level) return null;
    return (x, z) => Math.min(pathDistance(x, z), far(x, z) - 0.9);
  }
  resize() {
    const c = this.canvas;
    c.width = Math.round(innerWidth * this.ratio);
    c.height = Math.round(innerHeight * this.ratio);
    this.gl.viewport(0, 0, c.width, c.height);
    // A new size wipes the picture. The next one cannot wait for its turn.
    this.blank = true;
    this.focus();
  }
  focus() {
    const h = Math.max(20, (28 * innerHeight) / innerWidth) / this.zoom;
    this.ey = h / 2;
    this.ex = (this.ey * innerWidth) / innerHeight;
    this.unit = innerHeight / h;
    const [x, z] = reach(this.ex, this.ey / FLAT, this.game?.plan && WILDS);
    this.x = clamp(this.x, -x, x);
    this.z = clamp(this.z, -z, z);
  }
  screen(x, y, z) {
    return [
      innerWidth / 2 + (x - this.x) * this.unit,
      innerHeight / 2 + ((z - this.z) * FLAT - y * TALL) * this.unit,
    ];
  }
  /** The ground under a point of the screen. */
  spot(x, y) {
    const flat = this.point(x, y);
    return this.relief ? this.relief.under(...flat) : flat;
  }
  /** The same as if there were no hills. The camera moves over that plain. */
  point(x, y) {
    return [
      this.x + (x - innerWidth / 2) / this.unit,
      this.z + (y - innerHeight / 2) / this.unit / FLAT,
    ];
  }
  hit(x, y) {
    const w = this.game.w,
      u = this.unit;
    let best = 0,
      score = 1;
    for (const [i, o] of this.objects) {
      if (o.apart) continue;
      if (o.k === STAKES) {
        // As long as it is, and behind whoever stands before it.
        const [p, q] = [o.a, o.b].map(([a, b]) => this.screen(a, o.y + 0.7, b)),
          [dx, dy] = [q[0] - p[0], q[1] - p[1]],
          t = ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1),
          k = clamp(t, 0, 1),
          d =
            0.35 +
            Math.hypot(p[0] + dx * k - x, p[1] + dy * k - y) /
              Math.max(17, u * 1.1);
        if (d < score) {
          score = d;
          best = i;
        }
        continue;
      }
      const unit = w[i] <= 4,
        r = w[i + 6];
      const wide = w[i] === CANNON ? 0.9 : 0.42;
      const [sx, sy] = this.screen(
        o.x,
        o.y + (unit ? o.h * 0.45 : o.h * 0.3),
        o.z,
      );
      const dx = (sx - x) / Math.max(13, u * (unit ? wide : r * 1.05)),
        dy =
          (sy - y) /
          Math.max(17, u * (unit ? o.h * 0.42 : r * 0.62 + o.h * 0.3));
      const d = (dx * dx + dy * dy) * (unit ? 0.8 : 1);
      if (d < score) {
        score = d;
        best = i;
      }
    }
    return best;
  }
  pulse(x, z, color) {
    this.fx.push({ type: "pulse", x, z, t: 0, life: 0.6, color });
  }
  /** Where an advance goes: two rings that open and stay longer. */
  target(x, z, sizes = [0.45, 1]) {
    for (const size of sizes)
      this.fx.push({ type: "target", x, z, t: 0, life: 1.3, size });
  }
  puff(x, y, z, o) {
    if (this.fx.length > 420) return;
    this.fx.push({
      type: "puff",
      x,
      y: y + this.level(x, z),
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      t: 0,
      grow: 1,
      seed: this.rand(),
      ...o,
    });
  }
  effect(e) {
    if (e.raid || e.death) return;
    if (e.i && this.objects.get(e.i)?.apart) return;
    const { x, z, k, tx, tz } = e;
    if (![3, 5, 8, CANNON].includes(k)) return;
    const d = Math.hypot(tx - x, tz - z) || 1,
      ux = (tx - x) / d,
      uz = (tz - z) / d;
    const gun = k === CANNON,
      y = gun ? 0.92 * TROOPER : k === 3 ? 1.32 * TROOPER : k === 8 ? 3.4 : 1.5,
      m = gun || k === 3 ? 1.25 : k === 8 ? 0.7 : 2.1;
    const ax = x + ux * m,
      az = z + uz * m;
    this.fx.push({
      type: "ball",
      x: ax,
      z: az,
      tx,
      tz,
      y: y + this.level(ax, az),
      ty: (gun ? 0.3 : 0.75) + this.level(tx, tz),
      gun,
      t: 0,
      life: Math.max(0.05, e.flight),
    });
    this.air.shot(ax, y, az, ux, uz, k);
  }
  /** Where the ball of a gun falls: earth, and dust that stays a while. */
  strike(x, z) {
    for (let n = 0; n < 9; n++)
      this.puff(x + (this.rand() - 0.5) * 0.7, 0.15, z, {
        vx: (this.rand() - 0.5) * 2.4,
        vy: 0.7 + this.rand() * 1.5,
        vz: (this.rand() - 0.5) * 1.2,
        drag: 2.2,
        size: 0.2,
        grow: 0.8 + this.rand() * 0.5,
        life: 1 + this.rand() * 1.1,
        color: DUST,
        alpha: 0.6,
      });
    for (let n = 0; n < 4; n++)
      this.air.ember(x, 0.4, z, (this.rand() - 0.5) * 3, 1.4, 0, 0.35);
  }
  preview(k, x, z, ok) {
    this.ghost = k ? { k, x, z, ok } : null;
  }
  /** The last picture took `gap` ms, and should have taken `budget`. */
  adapt(gap, t, budget) {
    this.budget = budget;
    const next = this.sharpness.frame(
      gap,
      t,
      budget,
      this.ratio,
      this.maxRatio,
    );
    if (this.sharpness.beaten) {
      this.sharpness.reset(t);
      this.beaten?.();
    }
    if (Math.abs(next - this.ratio) < 0.01) return;
    this.ratio = next;
    this.resize();
  }
  push(ax, ay, w, h, u, v, du, dv, c, alpha, d, mode, e0, e1, e2, e3) {
    if ((this.count + 1) * STRIDE > this.data.length) {
      const more = new Float32Array(this.data.length * 2);
      more.set(this.data);
      this.data = more;
    }
    this.data.set(
      [
        ax,
        ay,
        w,
        h,
        u,
        v,
        du,
        dv,
        c[0],
        c[1],
        c[2],
        alpha,
        d[0],
        d[1],
        d[2],
        mode,
        e0,
        e1,
        e2,
        e3,
      ],
      this.count++ * STRIDE,
    );
  }
  sprite(
    f,
    x,
    y,
    z,
    scale,
    team,
    alpha = 1,
    coat = GREY,
    grow = 1,
    divisa = 0,
    move = null,
  ) {
    // Some are finer than their sheet: see tools/aire.mjs.
    const [layer, u, v, w, h, ox, oy, dense = 1] = f,
      k = scale / PPU[layer] / dense;
    if (layer > 2 && layer < 6 && !this.furniture) return;
    const sx = x - this.x - ox * k,
      sy = -(z - this.z) * FLAT + y * TALL - (h - oy) * k;
    if (
      sx > this.ex ||
      sx + w * k < -this.ex ||
      sy > this.ey ||
      sy + h * k < -this.ey
    )
      return;
    const [AW, AH] = layer > 5 ? air.size : atlas.size,
      how = move?.how;
    this.push(
      sx,
      sy,
      w * k,
      h * k,
      u / AW,
      v / AH,
      w / AW,
      h / AH,
      team,
      alpha,
      how ?? coat,
      how ? how[3] : 0,
      grow,
      layer,
      divisa + (move?.straw ? 2 : 0),
      z,
    );
  }
  disc(x, y, z, rx, ry, color, alpha, mode, e = [0, 0, 0]) {
    const sx = x - this.x,
      sy = -(z - this.z) * FLAT + y * TALL;
    if (
      sx - rx > this.ex ||
      sx + rx < -this.ex ||
      sy - ry > this.ey ||
      sy + ry < -this.ey
    )
      return;
    this.push(
      sx - rx,
      sy - ry,
      rx * 2,
      ry * 2,
      0,
      0,
      0,
      0,
      color,
      alpha,
      [0, 0, 0],
      mode,
      e[0],
      e[1],
      e[2],
      e[2] * 3.7,
    );
  }
  /** One puff: how old it is (0 to 1), its turn and which of the six clouds. */
  smoke(f, r, u, alpha) {
    const sx = f.x - this.x,
      sy = -(f.z - this.z) * FLAT + f.y * TALL;
    if (Math.abs(sx) - r > this.ex || Math.abs(sy) - r > this.ey) return;
    const [, x, y, w, h] = air.aire["humo" + Math.floor(f.seed * 6)],
      [AW, AH] = air.size;
    this.push(
      sx - r,
      sy - r,
      r * 2,
      r * 2,
      x / AW,
      y / AH,
      w / AW,
      h / AH,
      f.color,
      alpha,
      [0, 0, 0],
      9,
      u,
      ((f.seed * 37) % 1) - 0.5 + u * 0.5,
      0,
      0,
    );
  }
  /** A straight pole between two points, each [x, y, z]. */
  pole(a, b, width, color) {
    const at = ([x, y, z]) => [x - this.x, -(z - this.z) * FLAT + y * TALL];
    const [p, q] = [at(a), at(b)].sort((m, n) => m[0] - n[0]),
      w = q[0] - p[0],
      h = Math.abs(q[1] - p[1]),
      y = Math.min(p[1], q[1]);
    this.push(
      p[0] - 0.1,
      y - 0.1,
      w + 0.2,
      h + 0.2,
      0,
      0,
      0,
      0,
      color,
      1,
      [0, 0, 0],
      5,
      width,
      q[1] < p[1] ? 1 : 0,
      w,
      h,
    );
  }
  /** One piece of the ditch, painted on the ground. See zanja-luz.js. */
  ditch({ a, b, out, from, to, left, right }) {
    const { wide, deep, bank } = this.works,
      at = ([x, z]) => [
        x - this.x,
        -(z - this.z) * FLAT + this.floor(x, z) * TALL,
      ];
    const [p, q] = [at(a), at(b)],
      long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      way = [(q[0] - p[0]) / long, (q[1] - p[1]) / long],
      side = [out[0], -out[1] * FLAT];
    const xs = [],
      ys = [];
    // What is high or deep is seen further up or down.
    for (const [d, high] of [
      [-0.7, 0],
      [2.75, 0],
      [-0.7, bank],
      [0.9, bank],
      [MIDDLE - wide / 2, -deep],
      [MIDDLE + wide / 2, -deep],
    ])
      for (const s of [
        -Math.max(0, (from ?? 0) * d) - 0.02,
        long + Math.max(0, (to ?? 0) * d) + 0.02,
      ]) {
        xs.push(p[0] + way[0] * s + side[0] * d);
        ys.push(p[1] + way[1] * s + side[1] * d + high * TALL);
      }
    const [l, r, u, v] = [
      Math.min(...xs),
      Math.max(...xs),
      Math.min(...ys),
      Math.max(...ys),
    ];
    if (l > this.ex || r < -this.ex || u > this.ey || v < -this.ey) return;
    this.push(
      ...[l, u, r - l, v - u],
      ...[p[0] - l, p[1] - u, q[0] - p[0], q[1] - p[1]],
      [ending(from, left), ending(to, right), long],
      1,
      [out[0], out[1], wide],
      13,
      ...[a[0], a[1], deep, bank],
    );
  }
  /** The shade of a row of stakes that stands so high over the ground. */
  shade(a, b, up) {
    const at = ([x, z]) => [
      x - this.x,
      -(z - this.z) * FLAT + (this.floor(x, z) + up) * TALL,
    ];
    const [p, q] = [at(a), at(b)],
      tall = HEIGHT[STAKES] * this.works.tall + up,
      cast = [CAST[0] * tall, CAST[1] * tall * FLAT - up * TALL],
      l = Math.min(p[0], q[0]) - 0.15,
      u = Math.min(p[1], q[1]) - 0.15,
      r = Math.max(p[0], q[0]) + cast[0] + 0.15,
      v = Math.max(p[1], q[1]) + cast[1] + 0.15;
    if (l > this.ex || r < -this.ex || u > this.ey || v < -this.ey) return;
    this.push(
      ...[l, u, r - l, v - u],
      ...[p[0] - l, p[1] - u, q[0] - p[0], q[1] - p[1]],
      [...cast, Math.hypot(b[0] - a[0], b[1] - a[1])],
      SHADOW,
      GREY,
      14,
      ...[0, 0, 0, 0],
    );
  }
  /** One stake, or what is left of it. */
  stake(p, y, light = 1) {
    const t = p.tone * light;
    this.sprite(record(p.name), p.x, y, p.z, p.scale, [t, t, t * 0.98]);
  }
  floor(x, z) {
    return this.relief ? this.level(x, z) : ground(this.game.map, x, z);
  }
  /** The ring of a rival is broken in pieces, whatever its colour. */
  ring(x, z, r, color, alpha = 1, broken = false) {
    this.disc(x, this.floor(x, z), z, r, r * FLAT, color, alpha, 1, [
      broken
        ? Math.min(0.2, 3 / (r * this.unit))
        : Math.min(0.12, 1.9 / (r * this.unit)),
      0,
      broken ? 5 : 0,
    ]);
  }
  /** Where those who are selected will stand, and the places after that one. */
  orders() {
    const { posts = [], ahead = [] } = this.marks ?? {},
      bone = [0.95, 0.91, 0.8],
      amber = [0.95, 0.55, 0.16];
    /** Thicker than the ring of who is selected: the grass hides a thin one. */
    const spot = (x, z, r, fighting) => {
      const y = this.floor(x, z);
      this.disc(x, y, z, r * 1.5, r * 1.5 * FLAT, [0.1, 0.08, 0.05], 0.5, 2);
      this.disc(x, y, z, r, r * FLAT, fighting ? amber : bone, 1, 1, [
        Math.min(0.4, 3.2 / (r * this.unit)),
        0,
        0,
      ]);
    };
    for (const [x, z, fighting] of posts) spot(x, z, 0.24, fighting);
    for (const [x, z, fighting] of ahead)
      for (const r of [0.4, 0.95]) spot(x, z, r, fighting);
  }
  sync(selection, hover, dt, alpha) {
    const { game } = this,
      chosen = new Set(selection),
      { w, map, skins, previous: old } = game;
    for (const [i, o] of this.objects)
      // Who goes into the fog is gone, and leaves nothing behind.
      if (w[i] && o.id === w[i + 19] && !game.known(i)) this.objects.delete(i);
      else if (!w[i] || o.id !== w[i + 19]) {
        this.objects.delete(i);
        if (o.leaving && atEdge(o)) continue;
        // Nobody saw him, so nobody sees him fall.
        if (o.apart) continue;
        if (o.k <= 4) this.remains.push({ ...o, t: 0, life: 9 });
        else if (o.k === STAKES) this.breach(o);
        else if (o.k <= 8 || o.k > 14) {
          this.remains.push({ ...o, t: 0, life: 60 });
          for (let n = 0; n < 16; n++)
            this.puff(
              o.x + (this.rand() - 0.5) * o.r * 1.6,
              0.3,
              o.z + (this.rand() - 0.5) * o.r,
              {
                vx: (this.rand() - 0.5) * 1.2,
                vy: 0.4 + this.rand() * 0.7,
                vz: (this.rand() - 0.5) * 0.8,
                size: 0.5,
                grow: 1.1,
                life: 2.6 + this.rand() * 2.4,
                color: [0.7, 0.62, 0.51],
                alpha: 0.6,
              },
            );
        }
      }
    for (const i of game.shown()) {
      const k = w[i],
        // Of a building out of sight one only remembers how it was.
        seen = game.known(i) > 1,
        unit = k <= 4,
        t = unit && old[i + 19] === w[i + 19] ? alpha : 1;
      let x = mix(old[i + 2], w[i + 2], t),
        z = mix(old[i + 3], w[i + 3], t);
      let o = this.objects.get(i);
      if (!o) {
        const id = w[i + 19];
        o = {
          id,
          k,
          r: w[i + 6],
          team: w[i + 1],
          h: HEIGHT[k] * (k <= 4 ? TROOPER : 1),
          x,
          z,
          step: hash(id),
          angle: Math.atan2(w[i + 16], w[i + 17]) || 0,
          seed: hash(id + 7),
          smoke: 0,
        };
        o.warrior = unit && (o.team === this.game.warriors || isAllied(w, i));
        o.saddled = unit && saddled(w, i);
        if (o.saddled) o.h = HEIGHT[4] * TROOPER;
        o.civ = o.team < 2 ? skins[o.team] : 0;
        o.coat = coats[Math.floor(o.seed * coats.length)];
        this.objects.set(i, o);
        if (k === STAKES) {
          const [half, dx, dz] = w.subarray(i + 15, i + 18);
          o.a = [x - dx * half, z - dz * half];
          o.b = [x + dx * half, z + dz * half];
          o.posts = stakes(o.a, o.b, this.works).map((p) => ({
            ...p,
            y: this.floor(p.x, p.z) + this.mound(p.x, p.z),
          }));
          o.rails = rails(
            ...[o.a, o.b, this.works],
            (x, z) => this.floor(x, z) + this.mound(x, z),
          );
        }
        if (!unit)
          for (const p of this.props)
            if (
              !p.flat &&
              Math.hypot(p.x - w[i + 2], p.z - w[i + 3]) < o.r + 0.25
            )
              p.hidden = true;
      }
      if (unit) {
        march(o, x, z, w, i, dt);
        x = o.px;
        z = o.pz;
        o.step =
          (o.step + Math.abs(o.moved) / (k === 4 || o.saddled ? 1.9 : 1.12)) %
          1;
        o.leader = k === 4 && w[14 + 12 * o.team] === o.id;
        o.leaving = homebound(w, i);
        o.smoke -= dt;
        if (w[i + 18] === 1 && o.smoke < 0 && dt && !o.apart) {
          const ride = k === 4 || o.saddled || k === CANNON;
          o.smoke = ride ? 0.13 : 0.4 + this.rand() * 0.3;
          this.air.dust(
            x - Math.sin(o.angle) * (ride ? 0.6 : 0.1),
            z - Math.cos(o.angle) * (ride ? 0.6 : 0.1),
            ride ? 0.17 : 0.08,
            ride ? 0.4 : 0.22,
          );
        }
      } else if (k <= 8 && w[i + 11] <= 0 && dt && seen) {
        o.smoke -= dt;
        const hurt = w[i + 4] / w[i + 5];
        if (o.smoke < 0 && (hurt < 0.55 || k === 5)) {
          const burning = hurt < 0.55;
          o.smoke = burning ? 0.16 : 0.36;
          const [px, py, pz] = burning
            ? [(this.rand() - 0.5) * o.r, o.h * 0.55, 0]
            : atlas.chimney;
          this.puff(w[i + 2] + px, py, w[i + 3] + pz, {
            vx: 0.2,
            vy: burning ? 0.75 : 0.6,
            size: burning ? 0.32 : 0.13,
            grow: burning ? 0.9 : 0.5,
            life: burning ? 3.4 : 4.2,
            color: burning ? [0.2, 0.185, 0.175] : [0.84, 0.83, 0.81],
            alpha: burning ? 0.62 : 0.3,
          });
          if (burning)
            this.air.ember(w[i + 2] + px, py * 0.8, w[i + 3] + pz, 0.4, 1.1);
        }
      }
      o.x = x;
      o.z = z;
      o.y = unit
        ? this.floor(x, z) + this.mound(x, z) - (this.sink?.(x, z) ?? 0)
        : (o.y ?? this.floor(x, z));
      if (o.posts) o.whole = w[i + 4] / w[i + 5];
      if (seen || o.grow === undefined)
        o.grow =
          w[i + 11] > 0 ? clamp(1 - w[i + 11] / game.cmd(4, k), 0, 1) : 1;
      o.ring = chosen.has(i) ? 2 : hover === i ? 1 : 0;
      o.i = i;
    }
    this.muster();
  }
  /** On a small screen, who stands for the rest: see muestra.js. */
  muster() {
    const ratio = this.sample?.ratio ?? 1;
    if (ratio < 2) {
      if (this.sampled)
        for (const o of this.objects.values()) o.apart = o.bulk = undefined;
      this.sampled = false;
      return;
    }
    this.sampled = true;
    const men = [];
    for (const [i, o] of this.objects)
      if (o.k <= 4 && o.k !== CANNON && !o.leader)
        men.push({
          id: i + ":" + o.id,
          key: o.team + ":" + o.k,
          x: o.x,
          z: o.z,
          o,
        });
    const shown = this.sample.choose(men),
      size = bulk(ratio);
    for (const { id, o } of men) {
      o.apart = !shown.has(id);
      o.bulk = size;
    }
  }
  /** A stretch of stakes comes down, and its pieces stay there. */
  breach(o) {
    this.remains.push({
      ...o,
      t: 0,
      life: Infinity,
      pieces: rubble(o.a, o.b),
    });
    for (const p of o.posts)
      if (this.rand() < 0.7)
        this.puff(p.x, 0.3 + this.rand() * 0.6, p.z, {
          vx: (this.rand() - 0.5) * 1.1,
          vy: 0.3 + this.rand() * 0.5,
          vz: (this.rand() - 0.5) * 0.8,
          size: 0.4,
          grow: 1,
          life: 2 + this.rand() * 2,
          color: [0.66, 0.58, 0.47],
          alpha: 0.55,
        });
  }
  pose(o) {
    const w = this.game.w,
      { i, k } = o,
      state = w[i + 18];
    if (state === 1) return FRAME.walk + (Math.floor(o.step * 8) % 8);
    if (state === 2)
      return FRAME.act + (Math.floor((this.life * 1.25 + o.seed) * 6) % 6);
    const cooldown = w[i + 10];
    if (cooldown > 0) {
      const since = (k === 3 ? 1.45 : 1.05) - cooldown;
      if (k === 3) return FRAME.act + (since < 0.12 ? 3 : 0);
      return FRAME.act + clamp(Math.floor(since * 10), 0, 5);
    }
    return FRAME.idle;
  }
  /** A figure with a skeleton, already drawn in its cell. */
  cell({ cell, rect, z, alpha }) {
    if (!cell) return;
    const [kx, ky] = this.figures.px,
      [W, H] = this.figures.sheetSize,
      [x, y, w, h] = cell;
    this.push(
      rect[0] / kx - this.ex,
      rect[1] / ky - this.ey,
      rect[2] / kx,
      rect[3] / ky,
      x / W,
      (y + h) / H,
      w / W,
      -h / H,
      GREY,
      alpha,
      GREY,
      11,
      0,
      0,
      0,
      z,
    );
  }
  figure(o, frame, alpha = 1) {
    if (o.k === CANNON) {
      const { tint } = livery[o.civ];
      return this.sprite(record("canon"), o.x, o.y, o.z, TROOPER, tint, alpha);
    }
    const dir = ((Math.round((o.angle / Math.PI) * 8) % 16) + 16) % 16;
    this.sprite(
      atlas.tropa[KIND[o.saddled ? 4 : o.k]][frame][dir],
      o.x,
      o.y,
      o.z,
      TROOPER * (o.leader ? 1.1 : 1),
      livery[o.civ].tint,
      alpha,
      o.leader ? GREY : o.coat,
    );
  }
  plant(p) {
    this.sprite(
      record(p.name),
      p.x,
      p.y,
      p.z,
      p.scale,
      p.tint,
      p.wood ?? 1,
      GREY,
      1,
      0,
      p.move,
    );
  }
  structure(o) {
    const { k } = o,
      tint = o.team < 2 ? livery[o.civ].tint : GREY;
    const name =
      this.game.life?.face(k) ??
      (k === 7 && o.civ % 5 > 2 ? "cuartel_b" : SPRITE[k]);
    if (o.grow < 1) {
      this.sprite(
        atlas.campo.obra,
        o.x,
        o.y,
        o.z,
        o.r / 1.45,
        tint,
        1 - o.grow * 0.4,
      );
      if (o.grow < 0.06) return;
    }
    this.sprite(
      record(name),
      o.x,
      o.y,
      o.z,
      1,
      o.team < 2 ? tint : LEAF,
      1,
      GREY,
      o.grow,
      o.team < 2 ? 1 : 0,
      sway(name, record(name)),
    );
  }
  /** Asks the graphics card for its own time, only while somebody looks. */
  watch(on) {
    const { gl } = this;
    this.watching = on && gl.getExtension("EXT_disjoint_timer_query_webgl2");
    this.gpuTime = 0;
  }
  /** One question at a time. The answer comes some pictures later. */
  clocked() {
    const { gl, watching: ext } = this;
    if (!ext) return false;
    if (this.question) {
      if (!gl.getQueryParameter(this.question, gl.QUERY_RESULT_AVAILABLE))
        return false;
      const taken = gl.getQueryParameter(this.question, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(this.question);
      this.question = null;
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT) && taken < 1000)
        this.gpuTime = this.gpuTime ? mix(this.gpuTime, taken, 0.15) : taken;
    }
    this.question = gl.createQuery();
    gl.beginQuery(ext.TIME_ELAPSED_EXT, this.question);
    return true;
  }
  draw(selection, hover, dt, alpha = 1) {
    const began = performance.now();
    this.blank = false;
    this.paint(selection, hover, dt, alpha);
    meter.art = mix(meter.art, performance.now() - began, 0.1);
  }
  paint(selection, hover, dt, alpha) {
    const { gl, game } = this;
    this.life += dt;
    this.count = 0;
    this.cloud(dt);
    this.sync(selection, hover, dt, alpha);
    const bone = [0.95, 0.91, 0.8],
      // Red over the grass is lost to who does not see it: dark is not.
      rival = isClear() ? [0.09, 0.05, 0.05] : [0.93, 0.28, 0.18],
      neutral = [0.93, 0.76, 0.42];
    // Ground marks first, then everything standing, back to front.
    for (const p of this.props)
      if (p.flat)
        this.sprite(atlas.campo[p.name], p.x, p.y, p.z, p.scale, GREY);
    // The floor of a wood, in shadow.
    for (const [x, z, r] of this.woods) {
      const y = this.floor(x, z);
      for (const wide of [1.3, 1.12])
        this.disc(x, y, z, r * wide, r * wide * FLAT, FLOOR, 0.72, 2, [
          0,
          x,
          z,
        ]);
    }
    for (const p of this.trench) this.ditch(p);
    for (const p of this.fence) if (p.shade) this.shade(...p.shade);
    for (const { posts, a, b } of this.objects.values())
      if (posts)
        this.shade(a, b, this.mound((a[0] + b[0]) / 2, (a[1] + b[1]) / 2));
    this.orders();
    this.glade.step(this.objects.values(), dt);
    if (!this.still) this.air.step(dt);
    // Low grass and flowers never hide anybody, so they need no sorting.
    for (const p of this.props) if (p.low && !p.hidden) this.plant(p);
    for (const o of this.objects.values())
      if (o.k > 4 && !o.posts)
        this.disc(
          o.x,
          o.y,
          o.z,
          o.r * 1.55,
          o.r * 1.12,
          [0.4, 0.32, 0.22],
          0.5,
          2,
          [0, 0, o.seed],
        );
    const queue = [],
      { life } = game,
      figures = this.ready && !this.light ? this.figures : null;
    figures?.begin(this, !this.detail);
    if (life) {
      life.step(Math.min(dt, 0.1));
      life.show(
        (f, x, z, scale, depth, team, coat, name, up) =>
          queue.push([depth, 7, f, x, z, scale, team, coat, name, up]),
        (f, p) => this.sprite(f, p.x, 0, p.z, p.scale, GREY),
        (...pole) => queue.push([pole[0], 8, pole]),
        (a) => {
          const item = figures && neighbour(figures, a, dt);
          if (item) queue.push([a.depth ?? a.eye.pz, 9, item]);
          if (a.chips && !this.still) this.air.chips(a);
          return item;
        },
      );
      if (!this.still) life.smoke?.(this, dt);
    }
    for (const r of [...this.remains]) {
      r.t += dt;
      if (r.t > r.life) this.remains.splice(this.remains.indexOf(r), 1);
      else if (r.pieces)
        for (const p of r.pieces) queue.push([p.z - 0.4, 10, p, r.y]);
      else if (r.k > 4) queue.push([r.z - r.r, 1, r]);
      else {
        const alpha = clamp((r.life - r.t) / 2, 0, 1),
          item = figures && fallen(figures, r, dt, livery[r.civ].tint, alpha);
        queue.push([r.z - (r.t > 0.4 ? 0.6 : 0), item ? 9 : 2, item || r]);
      }
    }
    // Only those that the camera sees: there are hundreds.
    const seen = (p) =>
      Math.abs(p.x - this.x) < this.ex + 1 &&
      Math.abs(p.z - this.z) * FLAT < this.ey + 3;
    // As long as a rail is, at most.
    const within = ([[x, , z]]) =>
      Math.abs(x - this.x) < this.ex + 4 &&
      Math.abs(z - this.z) * FLAT < this.ey + 4;
    for (const p of this.fence) if (seen(p)) queue.push([p.z, 10, p, p.y]);
    for (const line of this.rails)
      if (within(line)) queue.push(rail(line), ...lashes(line));
    for (const [a, b] of this.gates) {
      const [p, q] = [a, b].map(([x, z]) => [x, this.floor(x, z), z]);
      for (const [x, y, z] of [p, q])
        queue.push([
          ...[z, 10],
          { name: "poste", x, z, scale: this.works.post, tone: 1 },
          y,
        ]);
      const near = Math.max(p[2], q[2]) + 0.02;
      for (const [from, to] of beams(p, q, this.works))
        queue.push([near, 8, [0, from, to, 0.085 * this.works.post, BEAM]]);
    }
    for (const o of this.objects.values()) {
      if (o.apart) continue;
      if (o.posts) {
        const light = o.ring ? 1.3 : 1;
        for (const [n, p] of o.posts.entries())
          // Those that gave way, before the whole stretch does.
          if (
            seen(p) &&
            (o.whole >= 1 || hash(n * 3.7 + o.seed) < 0.62 + o.whole * 0.6)
          )
            queue.push([p.z, 10, p, p.y, light]);
        if (o.whole > 0.6)
          for (const line of o.rails)
            if (within(line)) queue.push(rail(line), ...lashes(line));
        if (o.ring) {
          const line = [o.a, o.b].map(([x, z]) => [
            x,
            this.floor(x, z) + 0.05,
            z + 0.2,
          ]);
          this.pole(...line, 0.07, o.team === game.me ? bone : rival);
        }
        continue;
      }
      if (o.ring)
        this.ring(
          o.x,
          o.z,
          o.k === CANNON
            ? 0.95
            : o.k <= 4
              ? o.k === 4 || o.saddled
                ? 0.68
                : 0.46
              : o.r * 1.14,
          o.team === 2 ? neutral : o.team === game.me ? bone : rival,
          o.ring === 2 ? 0.95 : 0.55,
          o.team === 1 - game.me,
        );
      // A rival stands on a broken ring also when nobody points at them.
      else if (o.k <= 4 && o.team === 1 - game.me)
        this.ring(
          o.x,
          o.z,
          o.k === CANNON ? 0.95 : o.k === 4 || o.saddled ? 0.62 : 0.42,
          rival,
          isClear() ? 0.95 : 0.5,
          true,
        );
      // How far a gun reaches, while it is the one that takes orders.
      if (o.ring === 2 && o.k === CANNON && o.team === game.me)
        this.ring(o.x, o.z, this.reach, bone, 0.4);
      const item =
        o.k <= 4 &&
        figures &&
        soldier(figures, o, game, dt, (1 - alpha) * 0.05, livery[o.civ].tint);
      if (item) queue.push([o.z, 9, item]);
      else queue.push([o.k === 9 ? o.z - 1.7 : o.z, o.k <= 4 ? 3 : 4, o]);
      if (o.saddled) {
        const [butt, neck, tip] = spear(o, game.w, dt),
          by = o.z + (Math.cos(o.angle) < 0 ? -0.05 : 0.05);
        queue.push([by, 8, [0, butt, tip, 0.07, BEAM]]);
        queue.push([by, 8, [0, neck, tip, 0.14, livery[o.civ].tint]]);
      }
    }
    const reach = this.ey / FLAT + (this.relief ? 11 : 7);
    for (const p of this.props)
      if (
        !p.hidden &&
        !p.flat &&
        !p.low &&
        Math.abs(p.z - this.z) < reach &&
        Math.abs(p.x - this.x) < this.ex + 6
      )
        queue.push([p.z, 5, p]);
    if (this.ghost) queue.push([this.ghost.z, 6, this.ghost]);
    queue.sort((a, b) => a[0] - b[0]);
    if (figures) {
      figures.layout();
      // One shade for all of them, over the ground and under everything else.
      if (figures.items.length)
        this.push(
          ...[-this.ex, -this.ey, this.ex * 2, this.ey * 2, 0, 0, 0, 0],
          ...[[0, 0, 0], SHADOW, GREY, 12, ...figures.window, 0, 0],
        );
    }
    for (const item of queue) {
      const [, type, o] = item;
      if (type === 7) {
        const move = item[8] && sway(item[8], o),
          // In the sheet of the field, only this one has cloth: its flag.
          flag = item[8] === "estancia";
        this.sprite(
          o,
          item[3],
          0,
          item[4],
          item[5],
          (o[0] === 2 && !flag ? LEAF : item[6]) ?? GREY,
          1,
          item[7] ?? GREY,
          item[9] ?? 1,
          flag ? 1 : 0,
          move,
        );
      } else if (type === 8) this.pole(o[1], o[2], o[3], o[4]);
      else if (type === 9) this.cell(o);
      else if (type === 10) this.stake(o, item[3], item[4]);
      else if (type === 5) this.plant(o);
      else if (type === 3) this.figure(o, this.pose(o));
      else if (type === 4) this.structure(o);
      else if (type === 2)
        this.figure(
          o,
          FRAME.die + clamp(Math.floor(o.t * 7), 0, 2),
          clamp((o.life - o.t) / 2, 0, 1),
        );
      else if (type === 1)
        this.sprite(
          atlas.campo.ruina,
          o.x,
          o.y,
          o.z,
          o.r / 1.5,
          GREY,
          clamp((o.life - o.t) / 6, 0, 1),
        );
      else {
        const wide = game.cmd(5, o.k) * 1.1;
        this.ring(o.x, o.z, wide, o.ok ? bone : rival, 0.9, !o.ok);
        const name =
          o.k === 7 && game.civs[game.me] > 2 ? "cuartel_b" : SPRITE[o.k];
        this.sprite(
          atlas.campo[name],
          o.x,
          this.floor(o.x, o.z),
          o.z,
          1,
          o.ok ? livery[game.skins[game.me]].tint : rival,
          0.62,
          GREY,
          1,
          1,
        );
      }
    }
    for (const f of [...this.fx]) {
      f.t += dt;
      const u = f.t / f.life;
      if (u >= 1) {
        this.fx.splice(this.fx.indexOf(f), 1);
        if (f.gun) this.strike(f.tx, f.tz);
        continue;
      }
      if (f.type === "pulse")
        this.ring(f.x, f.z, 0.95 - u * 0.65, f.color, 1 - u * u);
      else if (f.type === "target") {
        const wide = f.size * (0.7 + 0.3 * Math.min(1, u * 5));
        this.ring(f.x, f.z, wide, [0.95, 0.55, 0.16], 1 - u ** 3);
      } else if (f.type === "flash") {
        const r = f.size ?? 0.62;
        this.disc(f.x, f.y, f.z, r, r * 0.8, [1, 0.72, 0.3], 1.3 * (1 - u), 4);
      } else if (f.type === "ember") {
        f.x += (f.vx + Math.sin(f.t * 7 + f.seed) * 0.3) * dt;
        f.y += f.vy * dt;
        f.z += f.vz * dt;
        const glow = [1, 0.62 - u * 0.35, 0.22 - u * 0.16];
        this.disc(f.x, f.y, f.z, 0.05, 0.05, glow, 1.6 * (1 - u * u), 4);
      } else if (f.type === "ball") {
        this.disc(
          mix(f.x, f.tx, u),
          mix(f.y, f.ty, u),
          mix(f.z, f.tz, u),
          f.gun ? 0.1 : 0.045,
          f.gun ? 0.09 : 0.035,
          [0.1, 0.09, 0.08],
          0.9,
          3,
        );
      } else {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.z += f.vz * dt;
        carry(f, dt, this.life);
        const fade = Math.min(1, u * 14) * (1 - u) ** 0.8;
        this.smoke(f, f.size + f.grow * Math.sqrt(u), u, f.alpha * fade);
      }
    }
    if (!this.still) this.air.show();
    if (!this.ready) return;
    const timed = this.clocked();
    figures?.render();
    gl.disable(gl.BLEND);
    if (this.turf) this.turf.show(this, () => this.ground());
    else this.ground();
    gl.enable(gl.BLEND);
    gl.useProgram(this.sprites.p);
    gl.bindVertexArray(this.spriteVAO);
    this.view(this.sprites);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    if (this.kept < this.data.byteLength) {
      this.kept = this.data.byteLength;
      gl.bufferData(gl.ARRAY_BUFFER, this.kept, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.count * STRIDE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
    if (!this.light) this.shine();
    if (this.veil) this.shroud();
    if (this.rain > 0.02) this.shower.show(this);
    if (timed) gl.endQuery(this.watching.TIME_ELAPSED_EXT);
  }
  ground() {
    const { gl, game } = this;
    gl.useProgram(this.land.p);
    gl.bindVertexArray(this.bareVAO);
    this.view(this.land);
    gl.uniform4f(
      this.land.u.river,
      ...(game.map === 0 ? [0.47, 0.4, 0.28, 1] : [0.3, 0.31, 0.22, 0]),
    );
    gl.uniform1f(this.land.u.fine, this.fine ? 1 : 0);
    gl.uniform1f(this.land.u.dry, game.dry ? 0.72 : 0);
    gl.uniform1f(this.land.u.wet, this.wet);
    // A ground that is painted once has no rings on its puddles.
    gl.uniform1f(this.land.u.rain, this.light || quiet() ? 0 : this.rain);
    this.lay(this.land);
  }
  /** The sky that the game tells, a little at a time. */
  cloud(dt) {
    const { rain = 0, wet = 0 } = this.game,
      near = Math.min(1, dt / 4);
    this.rain += (rain - this.rain) * near;
    this.wet += (wet - this.wet) * near;
    if (this.turf && Math.abs(this.wet - (this.soaked ?? 0)) > 0.12) {
      this.soaked = this.wet;
      this.turf.forget();
    }
  }
  /** The afternoon: twice the light by whatever is already on screen. */
  shine() {
    const { gl } = this;
    gl.useProgram(this.sun.p);
    gl.bindVertexArray(this.bareVAO);
    this.view(this.sun);
    gl.uniform2f(this.sun.u.day, this.game.dry ? 0.35 : 1, 1);
    gl.uniform1f(this.sun.u.gloom, Math.min(1, this.rain * 1.3));
    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    gl.drawArrays(gl.TRIANGLES, 0, LIGHT);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  /** The fog, over everything. Its texture only changes when somebody looks. */
  shroud() {
    const { gl, veil, mist } = this;
    gl.useProgram(mist.p);
    if (veil.look(performance.now()) || this.blind) {
      this.blind = false;
      gl.activeTexture(gl.TEXTURE0 + MIST);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        COLS,
        ROWS,
        gl.RG,
        gl.UNSIGNED_BYTE,
        veil.pair,
      );
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    }
    gl.bindVertexArray(this.bareVAO);
    this.view(mist);
    gl.uniform1f(mist.u.share, veil.share);
    this.lay(mist);
  }
  /** Covers the picture with ground: over the hills, or in one piece. */
  lay({ u }) {
    const { gl } = this,
      [cols, rows] = this.relief ? net(this.ex, this.ey) : [1, 1];
    gl.uniform1f(u.hills, this.relief ? 1 : 0);
    gl.uniform2i(u.net, cols, rows);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, cols * 2 + 2, rows);
  }
  view({ u }) {
    const gl = this.gl;
    gl.uniform2f(u.cam, this.x, this.z);
    gl.uniform2f(u.ext, this.ex, this.ey);
    gl.uniform1f(u.clock, this.life);
    gl.uniform1f(u.px ?? null, (2 * this.ex) / this.canvas.width);
  }
}
