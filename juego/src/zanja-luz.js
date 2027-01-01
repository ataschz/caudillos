import { FLAT } from "./luz.js";
import { GRAIN } from "./suelo.js";
import { MIDDLE, ROUND, STEP } from "./zanja.js";
// How the ditch of a town looks, for the shader of the sprites. It is no object:
// each piece knows how high the ground is from the line of the stakes on, and
// looks for the point of it that the camera sees. So a deeper ditch shows more
// of its far wall and hides its bottom, and a higher bank covers what is behind.
/** Screen height of one unit of altitude, and the way to the sun from there. */
const TALL = Math.sqrt(1 - FLAT * FLAT),
  SUN = "vec3(-.7576,1.,.515)";
export const digFS = `
/** Of a point of the picture, from where the piece begins: how much of e and how
 * much of v take one there. */
vec2 split(vec2 q,vec2 e,vec2 v){float k=e.x*v.y-e.y*v.x;return vec2(q.x*v.y-q.y*v.x,e.x*q.y-e.y*q.x)/(abs(k)<1e-4?1e-4:k);}
/** The height of the ground, d paces out from the stakes and shut from where the
 * ditch stops, of one k.x wide and k.y deep with a bank of k.z. It stops in a
 * round end, as a spade leaves it, and the bank dies away with it. */
float dug(float d,float shut,vec3 k){
 float half_=k.x*.5,in_=half_-length(vec2(max(0.,half_+.12-shut),d-${MIDDLE.toFixed(3)}));
 return k.z*smoothstep(-.25-.75*k.z,-.02,d)*(1.-smoothstep(.2,${MIDDLE.toFixed(3)}-k.x*.44,d))*smoothstep(0.,${ROUND.toFixed(2)},shut)-k.y*smoothstep(-.02,.42*k.x,in_);}
vec4 ditch(vec2 q,vec2 e,vec4 ends,vec3 way,vec4 at){
 vec3 k=vec3(way.z,at.zw);
 vec2 v=vec2(way.x,-way.y*${FLAT.toFixed(5)}),scale=vec2(ends.b,1.),along=vec2(-way.y,way.x);
 vec2 flat_=split(q,e,v)*scale,lift=split(vec2(0.,-${TALL.toFixed(5)}),e,v)*scale;
 // Each end: the turn towards the next piece and, over 100, how many twentieths
 // of a pace there are from there to where the ditch stops.
 vec2 code=floor((ends.rg+50.)/100.),stop=mix(vec2(9.),(code-1.)*.05,step(.5,code));ends.rg-=code*100.;
 bvec2 cap=lessThan(stop,vec2(.01));
 float far=log2(max(px,1e-4)*float(textureSize(tile,0).x));
 vec2 g=at.xy+along*flat_.x+way.xy*flat_.y;
 vec4 n=textureLod(tile,vec3(g*.31,${GRAIN}.),max(0.,far-1.7)),m=textureLod(tile,vec3(g*1.1,${GRAIN}.),max(0.,far+.1));
 // The first ones are dug in a hurry.
 float rough=(n.a-.45)*mix(.42,.16,smoothstep(1.,1.7,k.x))+(m.a-.5)*.1;
 // From the top of the bank down, until there is ground.
 float hi=k.z,lo=hi,step_=(k.y+k.z)/9.;vec2 sd;float shut;
 #define HERE(at_) sd=flat_+lift*(at_);shut=min(sd.x+stop.x,ends.b-sd.x+stop.y)+rough;
 #define GROUND dug(sd.y+rough,shut,k)
 for(int i=0;i<9;i++){lo=hi-step_;HERE(lo) if(GROUND>=lo)break;hi=lo;}
 for(int i=0;i<4;i++){float y=(hi+lo)*.5;HERE(y) if(GROUND>=y)lo=y;else hi=y;}
 HERE(lo)
 float s=sd.x,r=ends.b-s,d=sd.y,u=d+rough;
 if(!cap.x&&s<-ends.r*d-.012||!cap.y&&r<-ends.g*d-.012)return vec4(0);
 float y=dug(u,shut,k);
 // Two sides meet in a corner that the rain has worn: the ground turns little
 // by little from one to the other, and both agree where they touch.
 vec2 face=way.xy;
 if(!cap.x)face-=along*ends.r*(1.-smoothstep(0.,.75,s+ends.r*d));
 if(!cap.y)face+=along*ends.g*(1.-smoothstep(0.,.75,r+ends.g*d));
 face=normalize(face);
 // How much of the sun each slope gets, and what stops it on the way.
 float slope=(dug(u+.05,shut,k)-dug(u-.05,shut,k))*10.;
 float fall=(s+stop.x<r+stop.y?1.:-1.)*(dug(u,shut+.05,k)-dug(u,shut-.05,k))*10.;
 vec2 tilt=slope*face+fall*along;
 // The spade went down the wall and left its cuts; the clods catch the light.
 float wall=smoothstep(.5,1.6,abs(slope)+abs(fall))*step(y,.02);
 float cuts=textureLod(tile,vec3((s+at.x*.7+at.y*.7)*.9,y*.16+.37,${GRAIN}.),max(0.,far+.2)).a-.5;
 tilt+=along*cuts*wall*1.5+(m.ra-.5)*vec2(.35,.7);
 vec3 up=normalize(vec3(-tilt.x,1.,-tilt.y));
 float sun=max(0.,dot(up,${SUN})),toward=dot(face,${SUN}.xz),dark=0.;
 for(int i=1;i<6;i++){float t=(k.z-y+.02)*float(i)/5.5;dark=max(dark,smoothstep(0.,.16,dug(u+toward*t,shut,k)-y-t));}
 float down=clamp(-y/k.y,0.,1.),low=smoothstep(.02,.9,down)*(.5+.5*min(1.,k.y));
 // Where there is no sun there is still the sky: cold, and less of it below.
 vec3 light=vec3(1.,.95,.86)*.6*sun*(1.-dark*.92)+vec3(.47,.49,.52)*(1.-.3*low)*(.82+.18*up.y);
 light*=1.+(m.a-.5)*.3+cuts*wall*.45;
 // The dark earth of the grass on top, and the clay under it.
 float bed=down*k.y+(n.a-.5)*.16;
 vec3 clay=mix(vec3(.74,.69,.63),vec3(1.,.93,.84),smoothstep(.04,.34,bed));
 clay=mix(clay,vec3(.86,.75,.64),smoothstep(.45,.85,bed));
 float damp=smoothstep(.7,.98,down);
 vec3 earth=textureLod(tile,vec3(g*vec2(1.,${FLAT.toFixed(5)})/5.2,2.),max(0.,far-2.4)).rgb;
 vec3 c=earth*mix(mix(vec3(1.06,1.,.92),clay,smoothstep(0.,.12,-y)),vec3(.56,.53,.5),damp)*max(light,vec3(.1));
 // The bottom of the deep ones keeps the water of the last rain, in puddles.
 float wet=smoothstep(.93,.985,down)*smoothstep(.75,1.,k.y)*smoothstep(.38,.5,n.b+(n.a-.5)*.15);
 vec2 wave=textureLod(tile,vec3(g*.35+clock*vec2(.021,.013),${GRAIN}.),max(0.,far)).rg-.5;
 vec3 water=mix(vec3(.24,.24,.21),vec3(.56,.6,.6),clamp(.5+wave.x+wave.y*.6,0.,1.));
 c=mix(c,water,wet*.8);
 float half_=k.x*.5,off=length(vec2(max(0.,half_+.12-shut),u-${MIDDLE.toFixed(3)}))-half_;
 float cut=smoothstep(.06,-.04,off);
 float ending=smoothstep(-.1,.75,shut);
 float heap=smoothstep(-.16-.8*k.z,-.02-.6*k.z,u)*smoothstep(.5+k.z*1.3,.2+k.z*1.3,u)*ending;
 float thrown=smoothstep(.42,.05,off)*step(${MIDDLE.toFixed(3)}-half_,u)*.6;
 // Grass comes back over whatever is not dug, blade by blade.
 float blade=textureLod(tile,vec3(g.x*1.9,g.y*.34,${GRAIN}.),max(0.,far+.6)).a-.5;
 float a=smoothstep(.12,.62,max(max(cut,heap),thrown)+(m.a-.5)*.3+blade*.55*(1.-cut));
 // The shade of the bank goes on over the grass.
 float over=dark*.5*(1.-a)*smoothstep(.1,.3,k.z)*ending;
 return vec4(tone(c)*a,a+over);}
/** A row of stakes stops the sun: v is the shade of one, b how long the row. */
vec4 row(vec2 q,vec2 e,vec3 v,float dark){
 vec2 td=split(q,e,v.xy);float s=td.x*v.b,k=clamp(abs(e.x*v.y-e.y*v.x)*2.5,.0,1.);
 float tips=.9+.1*abs(fract(s/${STEP})-.5)*2.;
 float a=smoothstep(-.06,.06,s)*smoothstep(-.06,.06,v.b-s)*smoothstep(-.03,.03,td.y)*smoothstep(tips,tips-.07,td.y)*k;
 return vec4(0.,0.,0.,a*dark);}`;
