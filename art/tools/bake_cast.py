import sys,json,struct,io,numpy as np,cv2,bpy
from PIL import Image
from rig import load,acc,world
from sculpt import Chart,sm,fbm,nz
KITS=sys.argv[1].split(',') if len(sys.argv)>1 else ['medium','light','heavy']
D='rb/Assets/Avatars/Professions/Military_Male_04/Textures/sm005_'
j,b=load('raw_Military_Male_04.glb');W,par=world(j);NM=[n.get('name','') for n in j['nodes']]
JP={n[6:]:W[i][:3,3] for i,n in enumerate(NM) if n.startswith('Bip01 ')}
prim=[p for p in j['meshes'][0]['primitives'] if 'body' in j['materials'][p['material']]['name']][0]
A={k:acc(j,b,v) for k,v in prim['attributes'].items()};IX=acc(j,b,prim['indices']).ravel().astype(int).reshape(-1,3)
w2=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1);BP,BN=w2(A['POSITION']),w2(A['NORMAL'])
skj=j['skins'][0]['joints'];dom=np.array([NM[skj[k]][6:] for k in A['JOINTS_0'][np.arange(len(BP)),A['WEIGHTS_0'].argmax(1)]])
r=np.random.default_rng(1)
def cloud(match):
  k=np.array([any(m in dom[i] for m in match) for i in IX[:,0]]);T=IX[k];u=r.random((len(T),30,2));f=u.sum(2)>1;u[f]=1-u[f];a,bb,c=BP[T[:,0]],BP[T[:,1]],BP[T[:,2]]
  return (a[:,None]+(bb-a)[:,None]*u[...,:1]+(c-a)[:,None]*u[...,1:]).reshape(-1,3)
AT=dict(torso=(0,0,1024,512),helmet=(1024,0,1024,512),pelvis=(0,512,1024,256),thigh=(1024,512,512,256),fore=(1536,512,512,256),shin=(0,768,704,256),paul=(704,768,576,256),foot=(1280,768,384,256),trim=(1664,768,384,256))
def helmet_radius(kind):
  y0,L=1.862,.332
  def f(a,t):
    y=y0-t*L;yc=1.700;up=np.clip((y-yc)/.160,0,1);dn=np.clip((yc-y)/.17,0,1);k=np.sqrt(np.clip(1-up**2.3,0,1))*(1-.30*dn**1.8);
    ax=.101*k*(1-.10*dn);az=.129*k*(1-.10*dn);p=2.7;c,s=np.abs(np.cos(a)),np.abs(np.sin(a));R=(((s/np.maximum(ax,1e-5))**p+(c/np.maximum(az,1e-5))**p))**(-1/p)
    front=np.clip(np.cos(a),0,1)**3;jaw=sm(.52,.80,t)*(1-sm(.9,1.02,t));R=R+front*(.016*jaw-.004*sm(.33,.45,t)*(1-sm(.5,.62,t)));
    if kind=='heavy':R=R*1.13
    return np.maximum(R,.002)
  return f
def tame():
  # The scan wears one knee pad: match the right leg to the left so plates sit on both.
  L=BP[BP[:,0]>0];k=(BP[:,0]<0)&(BP[:,1]>.30)&(BP[:,1]<.66)&np.array([('Thigh' in d or 'Calf' in d) for d in dom])
  from scipy.spatial import cKDTree
  M=L*[-1,1,1];t=cKDTree(M)
  for i in np.where(k)[0]:
    ax=np.array([-.109,BP[i,1],.012]);d=BP[i]-ax;r=np.linalg.norm(d);d/=max(r,1e-6);q=M[np.abs(M[:,1]-BP[i,1])<.03]-ax;a=q@d;pr=a[(np.linalg.norm(q-np.outer(a,d),axis=1)<.03)&(a>0)]
    lim=(np.median(pr) if len(pr) else .062)
    if r>min(lim,.078):BP[i]=ax+d*min(lim,.078)
tame()
def build(kind):
  hv,lt=kind=='heavy',kind=='light';q=1.9 if hv else .72 if lt else 1.0;C=[]
  # ---- torso
  c=Chart('torso',1024,512,(0,1.50,-.022),(0,1.0,-.012),(0,0,1),None,11);c.radius_from(cloud(['Spine','Neck']),10);C.append(c)
  if hv:c.r*=1.10
  c.plate([(0,.60),(.085,.585),(.125,.61),(.115,.735),(.055,.755),(0,.755)],.016*q,.006,.004);c.plate([(0,.775),(.05,.775),(.112,.752),(.12,.86),(.05,.90),(0,.90)],.015*q,.006,.003)
  c.plate([(.135,.60),(.2,.50),(.25,.53),(.245,.70),(.15,.80)],.013*q,.006,0,.0 if lt else 1)
  c.plate([(0,.08),(.045,.10),(.09,.02),(.135,.05),(.18,.20),(.197,.36),(.165,.49),(.075,.565),(0,.585)],.026*q,.012,.002*q)
  xx=np.abs((np.arange(1024)/1023-.5))[None];yy=(np.arange(512)/511)[:,None];keel=sm(.13,0,xx)*sm(.02,.25,yy)*(1-sm(.40,.60,yy));c.H=np.where(c.H>.004,c.H+(.020 if hv else .013)*keel-.010*q*sm(.10,.19,xx)*(yy<.55)*(xx<.21),c.H).astype('f4')
  c.panel([(.016,.17),(.085,.09),(.135,.12),(.168,.23),(.176,.345),(.115,.40),(.03,.375)],.0022,1);c.panel([(.03,.43),(.11,.44),(.152,.40),(.15,.465),(.075,.525),(.03,.53)],.0016,1 if hv else 0)
  c.light([(0,.16),(.007,.17),(.007,.33),(0,.36)]) if not hv else c.light([(0,.36),(.03,.38),(.035,.44),(.02,.50),(0,.51)])
  c.slots(.045,.095,.462,.512,3);c.bolts([(.15,.17),(.165,.37),(.026,.40)]);c.line([(.10,.10),(.115,.40)]);c.line([(.03,.285),(.17,.29)])
  c.plate([(.5,.06),(.42,.03),(.36,.08),(.32,.22),(.305,.42),(.35,.56),(.43,.60),(.5,.61)],.026*q,.009,.008*q);c.panel([(.478,.12),(.42,.09),(.37,.14),(.34,.25),(.33,.40),(.40,.46),(.478,.45)],.002,1);c.slots(.40,.46,.49,.56,3);c.bolts([(.36,.44),(.45,.42)])
  for k in range(4):c.plate([(.5,.63+.085*k),(.462,.625+.085*k),(.455,.655+.085*k),(.47,.695+.085*k),(.5,.70+.085*k)],.018*q,.005)
  for k in range(4):c.light([(.5,.655+.085*k),(.493,.655+.085*k),(.493,.675+.085*k),(.5,.675+.085*k)])
  # ---- pelvis
  c=Chart('pelvis',1024,256,(0,1.045,-.005),(0,.80,-.005),(0,0,1),'Pelvis',21);c.radius_from(cloud(['Pelvis','Spine','Thigh']),8);C.append(c)
  c.plate([(-.51,.08),(.51,.08),(.51,.27),(-.51,.27)],.010*q,.004,0,0,False)
  for k in range(1,9):
    if k!=4:c.plate([(.056*k,.05),(.056*k+.040,.05),(.056*k+.040,.33),(.056*k,.33)],.020*q,.006,0,1 if k%3==0 else 0)
  c.plate([(0,.04),(.04,.05),(.045,.30),(0,.33)],.022*q,.006);c.light([(0,.13),(.022,.13),(.022,.17),(0,.17)])
  c.plate([(0,.36),(.05,.33),(.055,.55),(.03,.85),(0,.93)],.016*q,.007,.006);c.panel([(.006,.42),(.034,.41),(.034,.56),(.012,.78),(.006,.8)],.0015,1)
  c.plate([(.13,.36),(.29,.33),(.31,.55),(.28,.85),(.20,.95),(.145,.80)],.024*q,.008,.006*q);c.panel([(.16,.45),(.27,.43),(.285,.56),(.255,.78),(.20,.84),(.168,.74)],.002,1);c.bolts([(.175,.41),(.27,.40)])
  # ---- helmet
  c=Chart('helmet',1024,512,(0,1.862,.010),(0,1.530,.010),(0,0,1),'Head',31);c.set_radius(helmet_radius(kind));c.H[:]=0;c.cull=-1;C.append(c)
  c.P[:int(.62*512)]=1;c.P*=1
  if hv:
    c.plate([(0,.0),(.5,.0),(.503,.36),(.30,.36),(.2,.42),(.10,.385),(0,.385)],.013,.007,0,1);c.glass([(0,.405),(.10,.405),(.175,.445),(.16,.505),(.07,.50),(0,.50)],-.010);c.light([(.012,.43),(.12,.43),(.135,.455),(.12,.478),(.012,.468)],h=0)
    c.plate([(0,.52),(.08,.52),(.19,.53),(.235,.62),(.19,.86),(.10,.97),(0,.98)],.022,.008,.006);c.slots(.03,.10,.62,.84,6)
  elif lt:
    c.plate([(0,.0),(.5,.0),(.503,.55),(.30,.60),(.24,.45),(.2,.34),(.10,.26),(0,.24)],.008,.006,0,1);c.glass([(0,.265),(.10,.285),(.185,.36),(.205,.47),(.16,.62),(.08,.70),(0,.72)],-.005,smooth=7);c.light([(.018,.47),(.10,.415),(.155,.42),(.10,.448),(.022,.495)],h=0)
    c.plate([(0,.75),(.09,.72),(.18,.64),(.235,.62),(.20,.84),(.10,.96),(0,.97)],.010,.006,.004);c.line([(.05,.76),(.06,.95)])
  else:
    c.plate([(0,.0),(.5,.0),(.503,.42),(.31,.45),(.27,.33),(.2,.345),(.10,.315),(0,.335)],.009,.006,0,1);c.glass([(0,.36),(.10,.345),(.183,.385),(.19,.475),(.12,.525),(.05,.545),(.028,.62),(0,.63)],-.009);c.light([(.022,.425),(.10,.408),(.155,.425),(.145,.450),(.09,.440),(.026,.457)],h=0)
    c.plate([(.034,.64),(.06,.565),(.13,.545),(.2,.50),(.232,.60),(.20,.82),(.11,.95),(0,.97),(0,.66)],.014,.007,.003,0);c.panel([(.07,.60),(.14,.575),(.195,.56),(.205,.64),(.175,.78),(.10,.80)],.002,1);c.slots(.0,.03,.70,.90,5)
  c.plate([(0,.02),(.014,.06),(.018,.20),(.012,.30),(0,.31)],.018,.005,0,0);c.plate([(.5,.0),(.488,.05),(.48,.3),(.49,.55),(.5,.56)],.018,.005)
  c.line([(.07,.04),(.10,.20),(.24,.26),(.503,.26)]);c.line([(.24,.26),(.27,.44)]);c.line([(.38,.26),(.38,.5)]);c.bolts([(.13,.24),(.30,.22),(.43,.35)],.0034)
  t=np.linspace(0,2*np.pi,20,endpoint=False);ring=lambda R:[(.25+R*np.cos(a)*1.0,.50+R*np.sin(a)*2.0) for a in t]
  c.plate(ring(.043),.017,.006,0,0,smooth=2);c.light(ring(.024));c.dark(ring(.014),-.001);c.plate([(.503,.60),(.36,.60),(.28,.66),(.26,.84),(.36,.93),(.503,.95)],.008,.006,0,0);c.slots(.40,.46,.68,.86,5)
  # ---- limbs, left side; mirrored later
  S=np.array([1,-1,1]);o=np.array([.70,.66,0])
  sh=JP['L UpperArm'];el=JP['L Forearm'];wr=JP['L Hand'];ax=(el-sh)/np.linalg.norm(el-sh)
  R=.150 if hv else .094 if lt else .108;c=Chart('paul',576,256,sh-ax*(R*.98)+o*.012,sh+ax*(.20 if hv else .155),o,'L UpperArm',41)
  Lp=c.L;c.set_radius(lambda a,t:np.where(t*Lp<R,R*np.sqrt(np.clip(1-(1-np.clip(t*Lp/R,0,1))**2.5,0,1)),R*(1-.18*np.clip((t*Lp-R)/(Lp-R+1e-6),0,1)))*(1-.10*np.abs(np.sin(a)))+.001);C.append(c)
  c.plate([(0,.70),(.13,.66),(.21,.58),(.225,.80),(.16,.93),(0,.985)],.006,.005,0,0)
  if hv:c.plate([(0,.45),(.14,.42),(.24,.36),(.25,.56),(.17,.70),(0,.76)],.016,.007,0,1)
  c.plate([(0,-.02),(.52,-.02),(.52,.03),(.27,.12),(.25,.34),(.215,.52),(.12,.66),(0,.70)] if not hv else [(0,-.02),(.52,-.02),(.52,.03),(.27,.10),(.26,.30),(.2,.40),(0,.47)],.020 if hv else .014,.008,0,1)
  c.panel([(.03,.20),(.15,.18),(.19,.32),(.14,.52),(.03,.56)] if not hv else [(.03,.12),(.17,.12),(.19,.26),(.12,.36),(.03,.38)],.0022,1);c.light([(0,.74),(.09,.725),(.09,.755),(0,.775)]);c.bolts([(.20,.22),(.17,.50)]);c.line([(0,.08),(.12,.07),(.24,.16)])
  c=Chart('fore',512,256,el+ax*.012,wr,o,'L Forearm',51);c.radius_from(cloud(['L Forearm']),9,.034);C.append(c)
  if hv:c.r*=1.25
  c.plate([(.5,.22),(.35,.20),(.30,.40),(.31,.80),(.38,.90),(.5,.90)],.010*q,.005);c.plate([(0,.02),(.10,.05),(.20,.16),(.235,.45),(.21,.85),(.10,.97),(0,.985)],.016*q,.007,.006*q);c.panel([(.02,.18),(.11,.17),(.165,.30),(.17,.62),(.10,.78),(.02,.80)],.0022,1);c.light([(.045,.865),(.12,.845),(.12,.875),(.045,.895)]);c.slots(.03,.09,.34,.60,4);c.bolts([(.15,.24),(.185,.72)],.0036)
  hp=JP['L Thigh'];kn=JP['L Calf'];an=JP['L Foot']
  c=Chart('thigh',512,256,hp-[0,.06,0],kn+[0,.055,0],(.45,0,.9),'L Thigh',61);c.radius_from(cloud(['L Thigh']),9);C.append(c)
  if hv:c.r*=1.10
  c.plate([(-.17,.30),(-.05,.16),(.12,.10),(.23,.16),(.27,.42),(.22,.75),(.08,.93),(-.08,.93),(-.17,.72)],.017*q,.008,.007*q,0,False);c.panel([(-.12,.36),(-.03,.25),(.05,.22),(.05,.80),(-.06,.82),(-.12,.68)],.002,1,False);c.panel([(.09,.21),(.19,.22),(.22,.42),(.18,.68),(.09,.78)],.002,0 if lt else 1,False);c.line([(.07,.12),(.07,.92)],mir=False);c.bolts([(.205,.26),(.17,.72),(-.13,.62)],.0036,False)
  if not lt:c.plate([(.5,.30),(.38,.28),(.35,.5),(.40,.74),(.5,.76)],.012*q,.006)
  c=Chart('shin',704,256,kn+[0,.075,.004],an+[0,.035,.0],(.05,0,1),'L Calf',71);c.radius_from(cloud(['L Calf']),9,.045);C.append(c)
  if hv:c.r*=1.12
  c.plate([(.5,.24),(.40,.22),(.335,.36),(.34,.62),(.40,.82),(.5,.84)],.014*q,.007,.006*q);c.panel([(.48,.32),(.41,.31),(.37,.42),(.38,.6),(.42,.72),(.48,.73)],.0016,0)
  c.plate([(0,.245),(.10,.225),(.19,.30),(.195,.55),(.155,.86),(.09,.98),(0,.985)],.019*q,.008,.010*q);c.panel([(.02,.36),(.10,.34),(.145,.42),(.14,.62),(.10,.80),(.02,.84)],.002,1);c.light([(.028,.885),(.085,.865),(.085,.888),(.028,.912)]);c.bolts([(.165,.36),(.13,.84)],.0036);c.line([(.175,.30),(.17,.7)])
  c.plate([(0,.005),(.09,.02),(.135,.09),(.115,.18),(.05,.245),(0,.25)],.030*q,.010,.010*q);c.panel([(0,.05),(.07,.06),(.09,.11),(.06,.17),(0,.19)],.0018,1)
  c=Chart('foot',384,256,np.array([.152,.040,.200]),np.array([.106,.052,-.085]),(0,1,0),'L Foot',81);c.radius_from(cloud(['L Foot','L Toe']),7,.03);C.append(c);c.r=np.minimum(c.r,.10)
  if hv:c.r*=1.15
  c.plate([(0,.42),(.12,.40),(.20,.50),(.19,.66),(0,.70)],.010*q,.005);c.plate([(.13,.72),(.28,.62),(.30,.95),(.14,.96)],.010*q,.005,0,1)
  toe=Chart('foot',384,256,np.array([.152,.040,.200]),np.array([.106,.052,-.085]),(0,1,0),'L Toe0',81);toe.r=c.r.copy()
  toe.plate([(0,.06),(.27,.06),(.27,.30),(.15,.36),(0,.38)],.009*q,.005,0,1)
  return C,toe
# ---- hard parts from Blender primitives, box-mapped to trim swatches
TR={'metal':(0,0),'dark':(1,0),'paint':(2,0),'light':(0,1),'glass':(1,1),'vent':(2,1)}
def bobj(kind,size,pos,rot=(0,0,0),bev=.006,seg=2,n=18,taper=1):
  import bmesh;from mathutils import Matrix,Euler,Vector
  bm=bmesh.new()
  if kind=='box':bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=size,verts=bm.verts)
  else:bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=size[0],radius2=size[0]*taper,depth=size[1])
  es=[e for e in bm.edges if kind=='box' or e.calc_face_angle(0)>.9]
  if bev:bmesh.ops.bevel(bm,geom=es,offset=bev,segments=seg,profile=.6,affect='EDGES',clamp_overlap=True)
  bmesh.ops.triangulate(bm,faces=bm.faces)
  M=Matrix.Translation(Vector(pos))@Euler(rot).to_matrix().to_4x4();bm.verts.ensure_lookup_table();bm.faces.ensure_lookup_table()
  P=[];N=[];T=[];loc=[]
  import math
  bm.normal_update()
  for f in bm.faces:
    for v in f.verts:
      n0=f.normal if (kind=='box' and f.calc_area()>1e-4*0+bev*bev*3) else v.normal
      T.append(len(P));P.append(M@v.co);N.append((M.to_3x3()@n0).normalized());loc.append((v.co.copy(),f.normal.copy()))
  bm.free();return np.array(P),np.array(N),loc,np.array(T).reshape(-1,3)
def part(kind,size,pos,rot,bone,sw,**k):
  P,N,loc,T=bobj(kind,size,pos,rot,**k);m=max(size)*(1 if kind=='box' else 1.2);UV=[]
  for co,n in loc:
    a=[abs(n.x),abs(n.y),abs(n.z)];i=a.index(max(a));u,v=((co.y,co.z),(co.x,co.z),(co.x,co.y))[i];UV.append((np.clip(u/m+.5,.05,.95),np.clip(v/m+.5,.05,.95)))
  x0,y0,_,_=AT['trim'];sx,sy=TR[sw];UV=np.array(UV)*120+4;UV=np.stack([x0+sx*128+UV[:,0],y0+sy*128+UV[:,1]],1)/[2048,1024];return P,N,UV,T,bone
def extras(kind):
  hv,lt=kind=='heavy',kind=='light';o=[]
  add=lambda *a,**k:o.append(part(*a,**k))
  add('cyl',(.066,.16),(0,1.525,-.004),(np.pi/2,0,0),'Neck','dark',bev=.004,n=20)
  for y in(1.50,1.53,1.56):add('cyl',(.072,.014),(0,y,-.004),(np.pi/2,0,0),'Neck','dark',bev=.004,seg=1,n=20)
  z=-.185
  if hv:
    add('box',(.40,.36,.17),(0,1.32,-.27),(0,0,0),'Spine2','metal',bev=.03,seg=2);add('box',(.24,.22,.05),(0,1.34,-.365),(0,0,0),'Spine2','paint',bev=.012)
    for s in(-1,1):
      add('cyl',(.062,.30),(s*.17,1.36,-.33),(np.pi/2,0,0),'Spine2','dark',bev=.008,taper=1);add('cyl',(.050,.05),(s*.17,1.19,-.33),(np.pi/2,0,0),'Spine2','light',bev=.004);add('cyl',(.070,.05),(s*.17,1.51,-.33),(np.pi/2,0,0),'Spine2','metal',bev=.01)
      add('box',(.05,.30,.05),(s*.235,1.30,-.13),(0,0,s*.15),'Spine2','dark',bev=.012)
    add('box',(.30,.10,.16),(0,1.53,-.12),(.25,0,0),'Spine2','metal',bev=.025)
  elif lt:
    add('box',(.17,.26,.07),(0,1.30,-.205),(.05,0,0),'Spine2','dark',bev=.02);add('box',(.03,.20,.02),(0,1.31,-.246),(.05,0,0),'Spine2','light',bev=.006,seg=1)
    for s in(-1,1):add('box',(.055,.22,.055),(s*.105,1.28,-.21),(.05,0,s*.12),'Spine2','metal',bev=.014)
    add('cyl',(.0045,.17),(.118,1.80,-.055),(np.pi/2+.25,0,0),'Head','dark',bev=0,n=8,taper=.5);add('box',(.012,.012,.012),(.118,1.885,-.077),(0,0,0),'Head','light',bev=.003,seg=1)
  else:
    add('box',(.24,.30,.10),(0,1.31,-.225),(.04,0,0),'Spine2','metal',bev=.022);add('box',(.15,.16,.03),(0,1.35,-.285),(.04,0,0),'Spine2','paint',bev=.01);add('box',(.13,.05,.03),(0,1.225,-.283),(.04,0,0),'Spine2','vent',bev=.006)
    for s in(-1,1):add('cyl',(.028,.24),(s*.135,1.30,-.235),(np.pi/2+.04,0,0),'Spine2','dark',bev=.008);add('cyl',(.030,.02),(s*.135,1.36,-.237),(np.pi/2+.04,0,0),'Spine2','light',bev=.003,seg=1)
  for s,L in((1,'L'),(-1,'R')):
    h=JP[L+' Hand'];f=JP[L+' Finger1'] if L+' Finger1' in JP else h
    d=(JP[L+' Finger2']-h);d/=np.linalg.norm(d);c=h+d*.045+np.array([s*.012,.018,.004]);add('box',(.062,.016,.062) if not hv else (.10,.05,.10),c,(0,-s*.55,-s*.80),L+' Hand','paint' if not lt else 'dark',bev=.006)
  return o
def simplify(P,N,UV,T,target):
  me=bpy.data.meshes.new('m');me.from_pydata(P.tolist(),[],T.tolist());ul=me.uv_layers.new(name='UV');li=np.zeros(len(me.loops),'i4');me.loops.foreach_get('vertex_index',li);ul.data.foreach_set('uv',UV[li].astype('f4').ravel())
  ob=bpy.data.objects.new('o',me);bpy.context.scene.collection.objects.link(ob);md=ob.modifiers.new('d','DECIMATE');md.ratio=min(1,target/len(T));dg=bpy.context.evaluated_depsgraph_get();e=ob.evaluated_get(dg).to_mesh();e.calc_loop_triangles()
  t=np.array([x.loops[:] for x in e.loop_triangles]);vi=np.zeros(len(e.loops),'i4');e.loops.foreach_get('vertex_index',vi);co=np.zeros(len(e.vertices)*3,'f4');e.vertices.foreach_get('co',co);co=co.reshape(-1,3);uv=np.zeros(len(e.loops)*2,'f4');e.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
  key=np.concatenate([vi[:,None],np.round(uv*8192).astype('i4')],1);_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
  bpy.data.objects.remove(ob);return co[vi[first]],uv[first],inv[t]
def bake(kind):
  C,toe=build(kind);tex={k:np.zeros((1024,2048,3),'f4') for k in('col','n','orm','mask')};tex['n'][:]=[.5,.5,1];tex['orm'][:]=[1,.6,.4];tex['col'][:]=.3
  foot=[c for c in C if c.name=='foot'][0];mg=toe.H>foot.H
  geo=[];B={'heavy':1.0,'medium':1.0,'light':.85}[kind];TG=dict(torso=1500,helmet=1250,pelvis=700,paul=330,fore=330,thigh=330,shin=420,foot=150)
  def emit(c,b=None):
    P,N,UV,T=c.grid(2);nn=N;n,m=(c.Hh+1)//2,c.W//2+1
    if len(T)==0:return
    p,u,t=simplify(P,N,UV,T,TG[c.name]*B);g=N.reshape(n,m,3).astype('f4');sx,sy=np.clip(u[:,0]*(m-1),0,m-1),np.clip(u[:,1]*(n-1),0,n-1);nr=cv2.remap(cv2.blur(g,(3,3)),sx.astype('f4')[:,None],sy.astype('f4')[:,None],cv2.INTER_LINEAR)[:,0];nr/=np.linalg.norm(nr,axis=1,keepdims=True)
    fn=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);
    if (fn*nr[t[:,0]]).sum()<0:t=t[:,::-1]
    x,y,w,h=AT[c.name];uv=(np.stack([u[:,0]*(w-3)+x+1.5,u[:,1]*(h-3)+y+1.5],1))/[2048,1024]
    if c.name=='torso':
      f=c.H[np.clip((u[:,1]*c.Hh).astype(int),0,c.Hh-1),np.clip((u[:,0]*c.W).astype(int),0,c.W-1)];bn=np.where(p[:,1]>1.205,'Spine2','Spine1');
      # keep each triangle on one bone: use triangle-centre rule by connected component
      from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
      _,lab=connected_components(coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),(len(p),len(p))),False)
      pos=np.round(p*2e4).astype(int);_,iv=np.unique(pos,axis=0,return_inverse=True);iv=iv.ravel();
      mm=np.bincount(iv,p[:,1])/np.bincount(iv);bn=np.array(['Spine2' if a else 'Spine1' for a in np.bincount(lab,p[:,1])[lab]/np.bincount(lab)[lab]>1.21]) if lab.max()>2 else bn
    else:bn=np.array([b or c.bone]*len(p))
    geo.append((p,nr,uv,t,bn))
    if (b or c.bone).startswith('L ') if (b or c.bone) else False:
      M=np.array([-1,1,1]);geo.append((p*M,nr*M,uv,t[:,::-1],np.array([x.replace('L ','R ') for x in bn])))
  for c in C:emit(c)
  emit(toe)
  for a in('H','D','P','E','G','K'):setattr(foot,a,np.where(mg,getattr(toe,a),getattr(foot,a)))
  for c in C:
    M=c.maps();x,y,w,h=AT[c.name];tex['col'][y:y+h,x:x+w]=M['col'];tex['n'][y:y+h,x:x+w]=M['n'];tex['orm'][y:y+h,x:x+w]=np.stack([M['ao'],M['rough'],M['metal']],2);tex['mask'][y:y+h,x:x+w]=np.stack([M['e'],M['paint'],M['col'][...,0]*0],2)
  x,y,_,_=AT['trim']
  for nme,(sx,sy) in TR.items():
    t=Chart('t',128,128,(0,.1,0),(0,0,0),(0,0,1),None,90+sx+3*sy);t.r=np.full((128,128),.02,'f4');t.H[:]=0
    if nme in('metal','paint'):t.panel([(-.40,.10),(.40,.10),(.40,.90),(-.40,.90)],.0008,0,False);t.bolts([(.33,.17),(.33,.83)],.0035)
    if nme=='paint':t.P[:]=1
    if nme=='dark':t.K[:]=1
    if nme=='light':t.E[:]=1
    if nme=='glass':t.G[:]=1
    if nme=='vent':t.K[:]=.5;t.slots(-.38,.38,.12,.9,6,False)
    M=t.maps();yy,xx=y+sy*128,x+sx*128;s_=np.s_[yy:yy+128,xx:xx+128];tex['col'][s_]=M['col'];tex['n'][s_]=M['n'];tex['orm'][s_]=np.stack([M['ao'],M['rough'],M['metal']],2);tex['mask'][s_]=np.stack([M['e'],M['paint'],M['e']*0],2)
  for P,N,UV,T,bone in extras(kind):geo.append((P,N,UV,T,np.array([bone]*len(P))))
  P=np.concatenate([g[0] for g in geo]);N=np.concatenate([g[1] for g in geo]);U=np.concatenate([g[2] for g in geo]);o=np.cumsum([0]+[len(g[0]) for g in geo]);T=np.concatenate([g[3]+o[i] for i,g in enumerate(geo)]);bn=np.concatenate([g[4] for g in geo])
  print(kind,'tris',len(T),'verts',len(P));return P,N,U,T,bn,tex
# ---- undersuit textures
def suit():
  c=np.asarray(Image.open(D+'body_color_acu.tga').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype('f4')/255;l=c.mean(2)
  n=np.asarray(Image.open(D+'body_normal.tga').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype('f4')/255
  nx,ny=(n[...,0]-.5),(n[...,1]-.5);cv=cv2.GaussianBlur(cv2.Sobel(nx,cv2.CV_32F,1,0)+cv2.Sobel(-ny,cv2.CV_32F,0,1),(0,0),1.2);sh=np.clip(1-cv*1.5,.45,1.4);bl=cv2.medianBlur((l*255).astype('u1'),21).astype('f4')/255
  v=(.085+.10*bl)*sh*(.93+.14*fbm(1024,1024,24,5));t=np.arange(1024);weave=(np.sin(t*2.1)[None]*np.sin(t*2.1)[:,None])*.03+1;v*=weave
  return np.clip(np.stack([v*.96,v*1.0,v*1.08],2),0,1),n
def img(a,q=86,gamma=False):
  if gamma:a=np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-6)**(1/2.4)-.055)
  o=io.BytesIO();Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).save(o,'WEBP',quality=q,method=5);return o.getvalue()
def anims():
  import subprocess;S='rb/Assets/Animations/all_animations_max_motextr_';o={}
  L=dict(idle='static/m_idle_neutral_03',alert='static/m_crouch_idle',walk='xy/m_walk_neutral_01',run='xy/m_run_neutral_01',sprint='xy/m_run_fast_01')
  subprocess.run(['git','-C','rb','checkout','HEAD','--']+[f'Assets/Animations/all_animations_max_motextr_{f}.max.fbx' for f in L.values()],check=True)
  for k,f in L.items():
    subprocess.run(['node_modules/fbx2gltf/bin/Linux/FBX2glTF','-b','-i',S+f+'.max.fbx','-o','an_'+k],capture_output=True);a,bb=load(f'an_{k}.glb');an=a['animations'][0];tr={}
    for c in an['channels']:
      nm=a['nodes'][c['target']['node']].get('name','');p=c['target']['path']
      if p=='scale' or not nm.startswith('Bip01') or 'Foots' in nm or 'Nub' in nm or (p=='translation' and nm!='Bip01') or nm not in KEEP:continue
      s=an['samplers'][c['sampler']];t=acc(a,bb,s['input'])[:,0];v=acc(a,bb,s['output'])
      if k in('idle','alert'):e=min(len(v),240);t,v=t[:e:4],v[:e:4]
      if p=='translation':
        v=v.copy();sp=np.linalg.norm((v[-1]-v[0])[[0,2]])/max(t[-1],1e-3);v[:,0]=0;v[:,2]=0;o[k+'_speed']=float(sp)
      tr[(nm,p)]=(t.astype('f4'),v.astype('f4'))
    o[k]=tr;print(k,'dur',max(t[-1] for t,_ in tr.values()),'speed',o.get(k+'_speed'))
  return o
FACE=('Eye','Jaw','Lip','Tongue','Mouth','Mass','Cani','Cheek','Eyeb','Nose','lip')
KEEP=[n for i,n in enumerate(NM) if n.startswith('Bip01') and 'Foots' not in n and not any(f in n for f in FACE)]
def export(kits,path):
  bn=[];views=[];accs=[]
  buf=bytearray()
  def view(d,tgt=None):
    while len(buf)%4:buf.append(0)
    v={'buffer':0,'byteOffset':len(buf),'byteLength':len(d)};buf.extend(d)
    if tgt:v['target']=tgt
    views.append(v);return len(views)-1
  def ac(a,ct,ty,norm=False,mm=False,tgt=34962):
    x={'bufferView':view(a.tobytes(),tgt),'componentType':ct,'count':len(a),'type':ty}
    if norm:x['normalized']=True
    if mm:x['min']=np.atleast_1d(a.min(0)).tolist();x['max']=np.atleast_1d(a.max(0)).tolist()
    accs.append(x);return len(accs)-1
  J=KEEP;ji={n:i for i,n in enumerate(J)};old={i:n for i,n in enumerate(NM)}
  def anc(n):
    i=NM.index(n)
    while NM[i] not in ji:i=par[i]
    return ji[NM[i]]
  nodes=[]
  for n in J:
    o=j['nodes'][NM.index(n)];nodes.append({'name':n.replace(' ','_'),'translation':o.get('translation',[0,0,0]),'rotation':o.get('rotation',[0,0,0,1])})
  for n in J:
    p=par.get(NM.index(n));
    if p is not None and NM[p] in ji:nodes[ji[NM[p]]].setdefault('children',[]).append(ji[n])
  ib=np.stack([np.linalg.inv(W[NM.index(n)]).T for n in J]).astype('f4')
  meshes=[];images=[];textures=[];mats=[]
  def tex(d):images.append({'bufferView':view(d),'mimeType':'image/webp'});textures.append({'source':len(images)-1,'sampler':0});return {'index':len(textures)-1}
  n8=lambda N:np.concatenate([np.clip(np.round(N*127),-127,127),np.zeros((len(N),1))],1).astype('i1')
  def mesh(name,P,N,U,T,JI,WT,mat):
    at={'POSITION':ac(P.astype('f4'),5126,'VEC3',mm=True),'NORMAL':None,'TEXCOORD_0':ac(np.clip(np.round(U*65535),0,65535).astype('u2'),5123,'VEC2',True),'JOINTS_0':ac(JI.astype('u1'),5121,'VEC4'),'WEIGHTS_0':ac(WT.astype('u1'),5121,'VEC4',True)}
    views_n=view(n8(N).tobytes(),34962);views[views_n]['byteStride']=4;accs.append({'bufferView':views_n,'componentType':5120,'normalized':True,'count':len(N),'type':'VEC3'});at['NORMAL']=len(accs)-1
    meshes.append({'name':name,'primitives':[{'attributes':at,'indices':ac(T.astype('u2').ravel(),5123,'SCALAR',tgt=34963),'material':mat}]})
  c,n=suit();mats.append({'name':'suit','pbrMetallicRoughness':{'baseColorTexture':tex(img(c,84)),'metallicFactor':.05,'roughnessFactor':.78},'normalTexture':tex(img(n,82))})
  WT=A['WEIGHTS_0'].astype('f8');WT/=WT.sum(1,keepdims=True);JI=np.array([[anc(NM[skj[k]]) for k in row] for row in A['JOINTS_0']]);w8=np.floor(WT*255);w8[np.arange(len(w8)),w8.argmax(1)]+=255-w8.sum(1)
  mesh('suit',BP,BN,np.clip(A['TEXCOORD_0'],0,1),IX,JI,w8,0)
  for k,(P,N,U,T,b_,tx) in kits.items():
    m=np.concatenate([tx['mask'][...,:2],np.zeros((1024,2048,1),'f4')],2)
    mats.append({'name':'armour_'+k,'pbrMetallicRoughness':{'baseColorTexture':tex(img(tx['col'],82,True)),'metallicRoughnessTexture':tex(img(cv2.resize(tx['orm'],(1024,512),interpolation=cv2.INTER_AREA),84))},'normalTexture':tex(img(tx['n'],86)),'emissiveTexture':tex(img(cv2.resize(m,(1024,512),interpolation=cv2.INTER_AREA),88)),'emissiveFactor':[1,1,1]})
    mats[-1]['occlusionTexture']=mats[-1]['pbrMetallicRoughness']['metallicRoughnessTexture']
    JI=np.zeros((len(P),4));JI[:,0]=[ji['Bip01 '+x] for x in b_];w=np.zeros((len(P),4));w[:,0]=255;mesh('armour_'+k,P,N,U,T,JI,w,len(mats)-1)
  base=len(J)
  for i,m in enumerate(meshes):nodes.append({'name':m['name'],'mesh':i,'skin':0})
  an=[];AN=anims();sp={k:v for k,v in AN.items() if k.endswith('_speed')}
  for k,tr in AN.items():
    if k.endswith('_speed'):continue
    ch=[];sa=[];tc={}
    for (nm,p),(t,v) in tr.items():
      key=t.tobytes()
      if key not in tc:tc[key]=ac(t,5126,'SCALAR',mm=True,tgt=None)
      if p=='rotation':q=np.round(np.clip(v,-1,1)*32767).astype('i2');out=ac(q,5122,'VEC4',True,tgt=None)
      else:out=ac(v,5126,'VEC3',tgt=None)
      sa.append({'input':tc[key],'output':out});ch.append({'sampler':len(sa)-1,'target':{'node':ji[nm],'path':p}})
    an.append({'name':k,'channels':ch,'samplers':sa})
  g={'asset':{'version':'2.0','generator':'fps-arena sculptor','copyright':'Body and motion: Microsoft Rocketbox (MIT). Armour: original.'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':[ji['Bip01']]+list(range(base,len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':mats,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],'skins':[{'joints':list(range(len(J))),'inverseBindMatrices':ac(ib.reshape(-1,16),5126,'MAT4',tgt=None),'skeleton':ji['Bip01']}],'animations':an,'accessors':accs,'bufferViews':views,'extras':sp}
  while len(buf)%4:buf.append(0)
  g['buffers']=[{'byteLength':len(buf)}];s=json.dumps(g,separators=(',',':')).encode();s+=b' '*(-len(s)%4)
  open(path,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(s)+len(buf))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf));print(path,(28+len(s)+len(buf))//1024,'KB')
kits={k:bake(k) for k in KITS}
export(kits,sys.argv[2] if len(sys.argv)>2 else 'cast.glb')
for k in kits:Image.fromarray((np.clip(np.concatenate([kits[k][5]['col']**.45,kits[k][5]['n']],0),0,1)*255).astype('u1')).save(f'/tmp/atlas_{k}.jpg')
