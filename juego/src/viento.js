// The wind. It blows towards the east and travels over the field in gusts.
// Plants bend more the higher they are; flags, clothes and straw flutter.
// The shadow painted in each sprite stays on the ground.
const TAU = Math.PI * 2;
/** Strength of the wind at a place, from 0 to 1. The shaders do the same sum. */
export function gust(x, z, t) {
  const a = x * 0.21 - t * 0.62 + Math.sin(z * 0.17 + t * 0.13) * 1.3,
    b = x * 0.083 + z * 0.11 - t * 0.31;
  const g = 0.5 + 0.32 * Math.sin(a) + 0.26 * Math.sin(b);
  return Math.max(0, Math.min(1, g));
}
export const gustGLSL = `
float gust(vec2 p,float t){float a=p.x*.21-t*.62+sin(p.y*.17+t*.13)*1.3,b=p.x*.083+p.y*.11-t*.31;
 return clamp(.5+.32*sin(a)+.26*sin(b),0.,1.);}`;

// What each sprite does: how far its top travels, in world units.
const PLANTS = {
  arbol1: 0.17,
  arbol2: 0.17,
  arbol3: 0.13,
  arbol4: 0.13,
  arbol5: 0.11,
  arbol6: 0.12,
  monte: 0.14,
  frutales: 0.1,
  mata1: 0.07,
  mata2: 0.07,
  mata3: 0.07,
  cortadera1: 0.16,
  cortadera2: 0.13,
  pasto1: 0.075,
  pasto2: 0.085,
  seco1: 0.075,
  seco2: 0.085,
  junco1: 0.19,
  junco2: 0.16,
  junco3: 0.15,
  paja1: 0.15,
  paja2: 0.13,
  flor1: 0.03,
  flor2: 0.03,
  flor3: 0.03,
  sauce: 0.2,
  parral: 0.03,
};
// Whole fields: waves that cross them, with their fences still.
const CROPS = { granja: 0.055, maiz: 0.06, huerta: 0.02 };
// Where the cloth of each flag starts and ends: pole, bottom, top (0 to 1).
// Whoever draws a building again measures it again: camara.test.js checks it.
export const FLAGS = {
  comandancia: [0.489, 0.452, 0.584],
  mangrullo: [0.294, 0.824, 0.934],
  cuartel: [0.667, 0.394, 0.496],
  cuartel_b: [0.678, 0.388, 0.496],
  pulperia: [0.595, 0.29, 0.385],
  pulperia2: [0.139, 0.626, 0.774],
  cabildo: [0.672, 0.371, 0.487],
  estancia: [0.509, 0.892, 0.998],
  posta: [0.035, 0.827, 0.98],
  posta2: [0.01, 0.836, 0.988],
  parque: [0.075, 0.658, 0.798],
};
/** The sheet with what is behind each flag, in their order: how wide and high
 * each piece is, in pixels of the drawing, and how many go in a row. */
export const BACK = [80, 72, 4];
/** Where the piece of a flag starts in its drawing, from its top left corner. */
export const BACKS = (name, [, , , w, h]) => {
  const [pole, low, top] = FLAGS[name];
  return [
    Math.floor(pole * w) - 8,
    Math.round((1 - (low + top) / 2) * h - BACK[1] / 2),
  ];
};
const LINES = { ropa: [0.06, 0.55, 0.97] };
const STRAW = new Set(
  "casa rancho1 rancho2 rancho3 cuartel_b mangrullo pulperia cobertizo parva granja".split(
    " ",
  ),
);
/** Ways of moving, as the sprite shader knows them. */
const STILL = 0,
  PLANT = 6,
  CROP = 7,
  FLAG = 8,
  LINE = 10;

/**
 * Three numbers and a mode for the instance of a sprite, or nothing when it is
 * still. `f` is its record in the atlas: [layer, u, v, w, h, ox, oy].
 */
const known = new Map();
export function sway(name, f) {
  if (known.has(name)) return known.get(name);
  const base = 1 - f[6] / f[4];
  const how =
    name in PLANTS
      ? [PLANTS[name], base, f[4] / 60, PLANT]
      : name in CROPS
        ? [CROPS[name], base, 0, CROP]
        : name in FLAGS
          ? [
              FLAGS[name][0],
              ...BACKS(name, f),
              // Which piece is its own goes behind the point.
              FLAG + (Object.keys(FLAGS).indexOf(name) + 0.5) / 16,
            ]
          : name in LINES
            ? [...LINES[name], LINE]
            : null;
  const move = how || STRAW.has(name) ? { how, straw: STRAW.has(name) } : null;
  known.set(name, move);
  return move;
}

/** Size of the sheets where the buildings are. */
const SHEET = [4096, 2048];

// Vertex: one breath for the whole sprite. Fragment: how each pixel follows it.
export const swayVS = `${gustGLSL}
vec4 breath(int mode,vec3 how,vec4 box,vec2 at){
 float g=gust(at,clock),phase=fract(at.x*.37+at.y*.73)*${TAU.toFixed(4)};
 if(mode==${PLANT}){
  float pace=clamp(3.4/sqrt(max(how.z,.3)),1.5,4.2);
  float lean=how.x*(.12+.88*g)*(.62+.38*sin(clock*pace+phase)+.12*sin(clock*pace*2.3+phase*1.7));
  return vec4(max(0.,lean)/box.z,.011*(.3+g)/box.z,how.y,phase);}
 return vec4(g,phase,at);}`;
export const swayFS = `
// A shadow is black whatever its density; leaves never are.
float solid(vec4 c){return max(smoothstep(.02,.075,max(c.r,max(c.g,c.b))/max(c.a,.01)),smoothstep(.82,.93,c.a));}
vec4 plant(vec4 still,vec4 moved){
 float a=solid(moved),s=solid(still);
 float shade=mix(still.a,moved.a*(1.-a),s);
 vec4 top=moved*a;
 return top+vec4(still.rgb*(1.-s)*(1.-top.a),shade*(1.-top.a));}
vec2 bend(vec2 st,vec4 w){
 float h=max(0.,(st.y-w.z)/(1.-w.z));
 // The crown follows the trunk; its leaves add a tremble of their own.
 return vec2(w.x*h*sqrt(h)+w.y*min(1.,h*2.)*sin(clock*5.3+st.x*17.+st.y*11.+w.w)*sin(clock*3.1+st.y*23.-st.x*7.),0.);}
vec2 crop(vec2 st,float far,vec4 w){
 vec2 e=smoothstep(vec2(.06,.12),vec2(.22,.34),st)*smoothstep(vec2(.98,.98),vec2(.72,.78),st);
 float k=w.z+st.x*4.-(w.w-st.y*4.)*.5;
 return vec2(far*e.x*e.y*(.2+w.x)*(.6+.4*sin(k*1.5-clock*2.2)+.25*sin(k*3.7-clock*3.9+w.y)),0.);}`;

// A flag from any distance: behind, the piece of the sheet where it was never
// painted; over it, the cloth where the wind has it, with an edge of its own. It
// needs what the sprites have: `look`, `cloth`, `dye`, and `backs` with the sheet.
const [PW, PH, PC] = BACK;
export const flagFS = `
/** Where a point falls in its piece of the sheet, in pixels of the drawing. */
vec2 piece(vec2 p){return vec2(p.x,1.-p.y)*abs(cell.xy)*vec2(${SHEET})-coat.yz;}
bool flies(vec2 p){vec2 q=piece(p);return q.x>3.&&q.y>3.&&q.x<${PW - 3}.&&q.y<${PH - 3}.;}
vec4 flag(vec2 p,float by,float curl){
 int n=int(fract(coat.w)*16.);
 vec2 one=1./(abs(cell.xy)*vec2(${SHEET})),at=vec2(n%${PC},n/${PC})*vec2(${PW}.,${PH}.)+piece(p);
 vec4 c=textureLod(backs,at/vec2(textureSize(backs,0)),cell.z+log2(float(${SHEET[0]}))-.7);
 // The cloth starts at the pole itself. Close to its edges the paint is mixed
 // with what was behind, so it is cut a little further in.
 vec2 q=uv+vec2(max(0.,coat.x+one.x*4.-p.x),by)*cell.xy,m=cloth(q);
 float a=smoothstep(-.5,.5,(p.x-coat.x)/one.x)*smoothstep(.42,.72,m.r);
 if(a>0.){vec4 s=look(q);c=mix(c,vec4(dye(s.rgb/max(s.a,.01),m,vec3(1))*(1.+curl),1),a);}
 return c;}`;
