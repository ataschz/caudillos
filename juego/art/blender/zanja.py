# The stakes of the palisade, standing and fallen, and the posts of its gates:
# blender -b -P zanja.py    Then tools/aire.mjs, with "suma", puts them in its sheet.
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shapes import *
from builds import bmats
import random
PPU=60; K=41/math.hypot(38,41); OUT=os.environ.get('SALIDA',OUT); SOLO=os.environ.get('SOLO',''); os.makedirs(OUT+'/zanja',exist_ok=True)
def wood():
    # Ñandubay: hard and crooked, reddish inside, grey where the weather gets.
    return dict(bark=tex('corteza','bark_willow',1.3,(1.0,.82,.62),1.1,sat=.95,val=1.75),bare=tex('pelado','weathered_planks',.9,(1.0,.85,.66),.9,sat=1.0,val=1.25,rot=math.pi/2),
        cut=tex('hachado','rough_wood',1.6,(1.0,.76,.5),.5,sat=.95,val=1.45),hide=tex('cuero','brown_leather',3,(.95,.76,.55),.5),earth=tex('tierra','farm_soil',.8,(.96,.84,.66),1.2,sat=.62,val=1.7))
def stake(m,P,r,tall,seed,base=0.0,bare=False):
    """A trunk, crooked, with its bark or without it, a few flat strips where the
    axe squared it, and a long point cut with five blows."""
    g=random.Random(seed); n=11; seg=14; vs=[]; fs=[]; lean=(g.uniform(-.03,.03),g.uniform(-.03,.03)); knots=[(g.uniform(.15,.75),g.uniform(0,6.28)) for _ in range(3)]; ph=g.uniform(0,6); low=.84
    for i in range(n+1):
        u=i/n; w=r*(1.1-.15*u); x=lean[0]*math.sin(u*3+ph)+lean[0]*u; y=lean[1]*math.sin(u*2.4+ph)
        for k in range(seg):
            a=k/seg*2*math.pi; q=w*(1+.055*math.sin(3*a+ph)+.04*math.sin(5*a-ph+u*2)+g.uniform(-.025,.025))
            for ku,ka in knots: q+=r*.2*math.exp(-((u-ku)/.045)**2)*max(0,math.cos(a-ka))**4
            vs.append((x+q*math.cos(a),y+q*math.sin(a),base+u*tall*low))
    for i in range(n):
        for k in range(seg): fs.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
    fs.append(tuple(range(seg))[::-1]); me=bpy.data.meshes.new('t'); me.from_pydata(vs,[],fs); smooth(me); link(me,m['bare' if bare else 'bark'],P)
    # The point: each blow leaves a flat face, and they do not end at one height.
    top=vs[n*seg:]; cx=sum(v[0] for v in top)/seg; cy=sum(v[1] for v in top)/seg; z=base+tall*low; five=5; turn=g.uniform(0,6); tip=(cx+g.uniform(-.2,.2)*r,cy+g.uniform(-.2,.2)*r,base+tall*g.uniform(.99,1.02))
    ring=[(cx+(v[0]-cx)*1.01,cy+(v[1]-cy)*1.01,z-.05*tall*abs(math.sin((k/seg*2*math.pi-turn)*five/2))) for k,v in enumerate(top)]
    me=bpy.data.meshes.new('p'); me.from_pydata(ring+[tip],[],[(k,(k+1)%seg,seg) for k in range(seg)]); link(me,m['cut'],P)
def heap(m,P,r,seed):
    """The earth that was trodden around its foot."""
    g=random.Random(seed); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1)
    for v in bm.verts: v.co=Vector((v.co.x*r*1.45,v.co.y*r*1.35,v.co.z*.075))*(1+g.uniform(-.12,.12))
    me=bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); smooth(me); link(me,m['earth'],P)
def beside(m,P,r,tall):
    """Its neighbours, that the camera does not see: they only stop the light."""
    for x in(-.36,.36):
        o=rod(m['bark'],P,(x,0,0),(x,0,tall*.9),.13,.115); o.visible_camera=False
def lash(hide,P,r,z):
    for d in(-.022,.022): lathe(hide,P,(0,0,z+d),[(r*1.02,-.02),(r*1.13,0),(r*1.02,.02)],seg=12,sub=1)
def shot(name,w,h,z,f,shade,dense=1):
    # `dense` is how many times finer than the rest of its sheet it is.
    PPU=60*dense
    if SOLO and not name.startswith(tuple(SOLO.split(','))): return
    MATS.clear(); reset(72); bpy.context.scene.view_settings.exposure=.72; m=wood(); P=bpy.data.objects.new('g',None); bpy.context.scene.collection.objects.link(P)
    if shade: catcher(30)
    f(m,P); px,py=round(w*PPU),round(h*PPU); camera(0,0,z,px/PPU,px,py); render(f'{OUT}/zanja/{name}.png'); json.dump([px/2,py/2+z*PPU*K,dense],open(f'{OUT}/zanja/{name}.json','w')); print('##',name,flush=True)
KINDS=((.146,1.72,0),(.138,1.8,1),(.152,1.66,0),(.134,1.76,0),(.148,1.74,1),(.14,1.69,0))
for n,(r,tall,bare) in enumerate(KINDS):
    # They carry no shade: the ground draws one for the whole row.
    def one(m,P): stake(m,P,r,tall,n+3,bare=bare); heap(m,P,r,n); beside(m,P,r,tall)
    shot(f'estaca{n+1}',.7,2.2,.85,one,False,2)
def lying(turns):
    def f(m,P):
        for k,(x,y,a,L) in enumerate(turns):
            Q=bpy.data.objects.new('q',None); bpy.context.scene.collection.objects.link(Q); Q.parent=P; stake(m,Q,.14,L,k+20,bare=k%2==1); Q.rotation_euler=(math.pi/2-.05,0,a); Q.location=(x,y,.1+.05*k)
        g=random.Random(len(turns))
        # A stump, broken low, and splinters.
        S=bpy.data.objects.new('s',None); bpy.context.scene.collection.objects.link(S); S.parent=P; S.location=(-.12,.1,0); stake(m,S,.145,.38,40+len(turns)); heap(m,S,.16,3)
        for _ in range(7): x,y=g.uniform(-.5,.5),g.uniform(-.35,.3); a=g.uniform(0,3); rod(m['cut'],P,(x,y,.02),(x+.14*math.cos(a),y+.14*math.sin(a),.04),.016,.004)
    return f
shot('caida1',2.6,1.9,.2,lying([(-.05,-.3,1.75,1.2)]),True,1.5); shot('caida2',2.6,1.9,.2,lying([(-.3,.35,.5,1.45),(.5,.1,-2.2,1.2)]),True,1.5); shot('caida3',2.6,1.9,.2,lying([(.1,-.45,2.7,1.55)]),True,1.5)
def post(m,P): stake(m,P,.2,2.35,60); heap(m,P,.2,9); [lash(m['hide'],P,.19,z) for z in(1.72,1.8,1.88)]
shot('poste',4.4,2.9,1.0,post,True,1.25)
# And its icon: a stretch of palisade behind its ditch. tools/zanja.mjs lays it
# in the sheet of the others.
def icon():
    MATS.clear(); reset(96,sun=3.8,sky=1.0); s=bpy.context.scene; s.view_settings.exposure=.35; m=wood(); earth=tex('tierra','brown_mud_dry',.55,(1.1,.95,.8),1.4,val=1.35)
    P=bpy.data.objects.new('g',None); s.collection.objects.link(P); P.rotation_euler=(0,0,-.38); g=random.Random(4)
    # The ground, cut like a slice: the bank, the walls, the bottom and the brink.
    cut=((.75,.02),(.35,.06),(-.1,.16),(-.32,.12),(-.52,-.12),(-.72,-.6),(-1.0,-.64),(-1.22,-.12),(-1.4,.04),(-1.75,.0)); n=26; L=1.72; vs=[]; fs=[]
    for i in range(n+1):
        for y,z in cut: vs.append((-L+2*L*i/n,y+g.uniform(-.03,.03),z+g.uniform(-.02,.02)))
    for i in range(n):
        for k in range(len(cut)-1): a=i*len(cut)+k; fs.append((a,a+len(cut),a+len(cut)+1,a+1)[::-1])
    for i in(0,n):
        q=[i*len(cut)+k for k in range(len(cut))]; b=len(vs); vs+=[(vs[q[0]][0],.75,-.8),(vs[q[0]][0],-1.75,-.8)]; fs.append(tuple(q)+(b+1,b))
    b=len(vs); vs+=[(-L,-1.75,-.8),(L,-1.75,-.8)]; fs.append((len(cut)-1,n*len(cut)+len(cut)-1,b+1,b))
    me=bpy.data.meshes.new('e'); me.from_pydata(vs,[],fs); me.validate(); me.update(); link(me,earth,P)
    for k in range(12):
        Q=bpy.data.objects.new('q',None); s.collection.objects.link(Q); Q.parent=P; Q.location=(-1.53+.278*k,.1+g.uniform(-.03,.03),-.05); stake(m,Q,g.uniform(.135,.15),g.uniform(1.62,1.86),k+70,bare=k%3==1); k%4==1 and lash(m['hide'],Q,.14,1.2)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=4.5; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); el=.52; d=Vector((0,-math.cos(el),math.sin(el))); o.location=Vector((-.18,-.3,.36))+d*60; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); s.camera=o; s.render.resolution_x=s.render.resolution_y=176
    os.makedirs(OUT+'/i',exist_ok=True); render(f'{OUT}/i/zanja.png'); print('## icono',flush=True)
if not SOLO or 'icono' in SOLO: icon()
