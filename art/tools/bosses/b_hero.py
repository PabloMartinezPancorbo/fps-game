from hbody import *
import hbody
body=gaussian_filter(hbody.body,1.0)
s.d=np.full(body.shape,.5,'f4')
F=-Z
from scipy.ndimage import map_coordinates as mc
def surf_at(p,n,far=.35):# where the ray p+n*t leaves the body
  t=np.linspace(far,0,200);q=np.array(p)[:,None]+np.array(n)[:,None]*t;v=mc(body,(q-np.array(s.lo)[:,None])/s.vox-.5,order=1,mode='nearest');i=np.argmax(v<0);return t[i]
def slab(p,n,up,pts,m,bone,lift=.012,t=.013,back=.022,bev=.005,rim=None):# hard flat plate standing on the body along n
  n=np.array(n,'f8');n/=np.linalg.norm(n);u=np.array(up,'f8');u-=n*(u@n);u/=np.linalg.norm(u);w=np.cross(u,n)
  if w[0]<0:w=-w
  h=surf_at(p,n)+lift;c=np.array(p)+n*h;q=[X-c[0],Y-c[1],Z-c[2]];lz=sum(q[i]*n[i] for i in range(3)).astype('f4');lx=sum(q[i]*w[i] for i in range(3)).astype('f4');ly=sum(q[i]*u[i] for i in range(3)).astype('f4')
  e_=P2(pts,lx,ly);z_=np.maximum(lz-t,-lz-back);d_=np.maximum(np.maximum(e_,z_),(e_+np.maximum(lz-t,-9)+bev)*.7071);d_=np.maximum(d_,.016-X) if bone in('Thigh','Calf','Foot') else d_;s.add(d_,m+T(bone));return lx,ly,lz-t,e_
def lamp(l,pts,m=4,dep=.007,bone='Spine2'):s.inlay(np.maximum(P2(pts,l[0],l[1]),-l[2]-.012),m+T(bone),dep)
def seam(l,a,b,bone,w=.0036,dep=.008):# engraved line from a to b on a slab
  a=np.array(a);b=np.array(b);v=b-a;L_=np.linalg.norm(v);v/=L_;dx=l[0]-a[0];dy=l[1]-a[1];al=dx*v[0]+dy*v[1];s.groove(dx*v[1]-dy*v[0],w,dep,2+T(bone),np.maximum(np.maximum(-al,al-L_),-l[2]-.02))
def bolt(l,x,y,bone):s.cut(np.maximum(np.sqrt((l[0]-x)**2+(l[1]-y)**2)-.0042,-l[2]-.004),2+T(bone))
up=(0,1,0)
# ---- chest: dark carrier, angular breast plates, lit chevrons
plate(np.maximum(P2([(-.02,1.17),(.10,1.18),(.165,1.26),(.178,1.38),(.13,1.455),(.05,1.46),(-.02,1.44)],X,Y),-Z),.012,8,'Spine2',.006)
l=slab((.082,1.355,0),(.34,.12,1),up,[(-.083,-.050),(-.030,-.086),(.044,-.078),(.090,-.028),(.090,.044),(.050,.082),(-.032,.076),(-.056,.040),(-.083,.022)],1,'Spine2',.016)
seam(l,(-.004,.080),(.016,.014),'Spine2');seam(l,(.016,.014),(.092,.004),'Spine2');bolt(l,.062,-.026,'Spine2');bolt(l,-.050,-.040,'Spine2');bolt(l,.052,.046,'Spine2')
l=slab((.070,1.268,0),(.30,-.42,1),up,[(-.060,-.004),(-.050,-.034),(.030,-.026),(.078,.018),(.060,.030),(-.02,.022)],1,'Spine2',.012);seam(l,(.026,-.026),(.030,.026),'Spine2')
l=slab((.030,1.300,0),(.0,0,1),up,[(-.034,-.036),(-.012,-.022),(.052,-.030),(.052,-.012),(-.012,-.002),(-.034,-.016)],3,'Spine2',.030,.008,.03,.003);lamp(l,[(-.034,-.032),(-.010,-.017),(.046,-.026),(.046,-.016),(-.010,-.007),(-.034,-.022)],4,.004)
l=slab((.018,1.412,0),(.0,.25,1),up,[(-.022,-.020),(.0,-.016),(.040,.018),(.036,.028),(-.004,-.004),(-.022,-.006)],3,'Spine2',.018,.006,.03,.002);lamp(l,[(-.022,-.017),(-.002,-.013),(.036,.019),(.034,.024),(-.004,-.007),(-.022,-.010)],4,.003)
# webbing with a lamp module across the front of each shoulder
l=slab((.150,1.405,0),(.42,.30,1),(-.25,1,0),[(-.024,-.050),(.024,-.050),(.024,.050),(-.024,.050)],3,'Spine2',.030,.010,.03,.004);lamp(l,[(-.013,.004),(.013,.004),(.013,.030),(-.013,.030)],4,.004)
# back: carrier, spine pack
plate(np.maximum(P2([(-.02,1.10),(.12,1.10),(.175,1.24),(.18,1.40),(.10,1.47),(-.02,1.47)],X,Y),Z+.01),.014,8,'Spine2',.008)
l=slab((.085,1.34,-.02),(.28,.05,-1),up,[(-.062,-.12),(.030,-.125),(.070,-.05),(.075,.05),(.040,.10),(-.062,.10)],1,'Spine2',.010);
s.add(s.box((0,1.30,-.165),(.11,.22,.06),None,.012,.014),3+T('Spine2'));s.inlay(np.maximum(np.maximum(np.abs(X)-.010,np.abs(Y-1.30)-.05),Z),4+T('Spine2'),.012)
# abdomen: narrow interlocking dark plates, light side ribs
for k in range(4):
  y=1.205-k*.050;l=slab((.030,y,0),(.12,-.05,1),up,[(-.034,-.020),(.004,-.030),(.026,-.012),(.030,.018),(.0,.024),(-.034,.012)],8,'Spine1',.007,.006,.02,.003);l=slab((.078,y+.010,0),(.62,-.02,1),up,[(-.018,-.030),(.014,-.022),(.022,.016),(.004,.026),(-.022,.012)],8 if k%2 else 9,'Spine1',.007,.006,.02,.003)
for k in range(2):l=slab((.10,1.165-k*.075,0),(1,0,.38),up,[(-.040,-.026),(.030,-.034),(.044,.018),(-.030,.034)],1,'Spine1',.008,.008,.025,.004)
# ---- belt, pouches, straps
plate(np.abs(Y-.975)-.022,.018,5,'Pelvis',.004);s.add(s.box((0,.975,.135),(.075,.058,.03),None,.008),3+T('Pelvis'));s.inlay(np.maximum(np.maximum(np.abs(X)-.014,np.abs(Y-.975)-.008),-Z),4+T('Pelvis'),.008)
for ang,wd,h in((38,.062,.085),(68,.070,.10),(104,.060,.09),(140,.07,.095)):
  a=np.radians(ang);p=(.178*np.sin(a),.940,.150*np.cos(a)-.004);s.add(s.box(p,(wd,h,.044),(0,ang,0),.010),5+T('Pelvis'));s.add(s.box((p[0]*1.06,p[1]+h*.28,p[2]*1.06),(wd*1.06,h*.42,.046),(0,ang,0),.010),5+T('Pelvis'));s.add(s.box((p[0]*1.15,p[1]+h*.12,p[2]*1.16),(.014,.018,.012),(0,ang,0),.003),3+T('Pelvis'))
l=slab((0,.875,0),(0,-.06,1),up,[(-.05,.055),(.05,.055),(.042,-.03),(.0,-.062),(-.042,-.03)],8,'Pelvis',.010,.007,.02,.004);l=slab((.125,.905,0),(1,-.1,.55),up,[(-.055,.040),(.050,.040),(.060,-.04),(.010,-.075),(-.050,-.045)],1,'Pelvis',.012,.010,.02,.005);seam(l,(-.05,-.01),(.056,-.01),'Pelvis')
# ---- shoulders: three hinged facets over a dark under-pad
sh=JP['L_UpperArm'];el=JP['L_Forearm'];wr=JP['L_Hand'];y,o,z,L=frame(sh,el,(.7,.66,0));dr=(el-sh)/np.linalg.norm(el-sh)
q=[X-sh[0]-.012,Y-sh[1]-.008,Z-sh[2]];k=np.sqrt((q[0]/.092)**2+(q[1]/.082)**2+(q[2]/.090)**2);dd=(k-1)*.082;s.add(smax(np.abs(dd+.006)-.006,np.maximum(-y-.040,y-.085),.004),8+T('Clavicle'))
A=sh+dr*.012
def hexa(w,h0,h1,ch):return [(-w+ch,-h0),(w-ch,-h0),(w,-h0+ch*1.3),(w,h1-ch),(w-ch,h1),(-w+ch,h1),(-w,h1-ch),(-w,-h0+ch*1.3)]
up_=-dr
def sl2(p,n,w,h0,h1,ch,m,bone,lift,**k):return slab(p,n,up_,hexa(w,h0,h1,ch),m,bone,lift,**k)
l=sl2(A,(.66,.75,0),.058,.050,.052,.016,1,'Clavicle',.030,t=.012,back=.02,bev=.005);bolt(l,.040,-.034,'Clavicle');bolt(l,-.040,-.034,'Clavicle');seam(l,(-.056,.006),(.056,.006),'Clavicle')
for zz in(1,-1):
  l=slab(A,(.52,.50,.78*zz),up_,[(-.044,-.046),(.036,-.054),(.046,-.020),(.044,.044),(.010,.056),(-.044,.050)],1,'Clavicle',.022,.012,.022,.005);bolt(l,.0,-.030,'Clavicle')
l=sl2(A,(.40,.95,0),.030,.012,.060,.008,3,'Clavicle',.034,t=.012,back=.02,bev=.003)
l=sl2(sh+dr*.105,(.72,.70,0),.046,.030,.030,.012,1,'UpperArm',.022,t=.009,back=.03,bev=.004)
for zz in(1,-1):sl2(sh+dr*.108,(.50,.45,.82*zz),.034,.030,.026,.010,9,'UpperArm',.014,t=.008,back=.02,bev=.003)
plate(np.abs(y-.185)-.012,.007,5,'UpperArm',.003);l=sl2(sh+dr*.185,(.72,.70,0),.024,.018,.018,.005,3,'UpperArm',.010,t=.006,back=.02,bev=.002)
# ---- forearm: faceted gauntlet, strapped underneath
y,o,z,L=frame(el,wr,(.65,.62,-.35));df=(wr-el)/np.linalg.norm(wr-el);O=np.array([.65,.62,-.35]);O-=df*(O@df);O/=np.linalg.norm(O);S_=np.cross(df,O);E_=el+df*.115
plate(np.abs(y-.045)-.010,.008,5,'Forearm',.003);plate(np.abs(y-.175)-.010,.008,5,'Forearm',.003);plate(np.maximum(np.abs(y-.222)-.016,-9),.013,9,'Forearm',.004)
def sf(p,n,pts,m,lift,**k):return slab(p,n,-df,pts,m,'Forearm',lift,**k)
l=sf(E_,O,[(-.026,-.088),(.026,-.088),(.032,-.03),(.036,.070),(.020,.098),(-.020,.098),(-.036,.070),(-.032,-.03)],1,.016,t=.010,back=.022,bev=.005);lamp(l,[(-.0045,-.058),(.0045,-.058),(.0045,.012),(-.0045,.012)],4,.005,'Forearm');bolt(l,.018,.082,'Forearm');bolt(l,-.018,.082,'Forearm')
for q in(1,-1):l=sf(E_,O*.45+S_*q*.95,[(-.028,-.078),(.022,-.080),(.030,-.01),(.030,.060),(.004,.078),(-.028,.066)],1 if q>0 else 9,.010,t=.008,back=.02,bev=.004)
l=sf(el+df*.004,O*.9-df*.45,[(-.026,-.030),(.026,-.030),(.030,.012),(.012,.034),(-.012,.034),(-.030,.012)],9,.016,t=.012,back=.03,bev=.005)
# ---- glove: knuckle plate and finger armour on the back of the hand
hd=JP['L_Hand'];f2=JP['L_Finger2'];y,o,z,L=frame(hd,f2,(.62,.35,-.7))
top=body-0;near=np.maximum(-y-.012,y-(L+.075))
plate(np.maximum(P2([(.004,-.030),(.004,.030),(L*.72,.040),(L*.98,.030),(L*.98,-.034),(L*.72,-.040)],y,z),-o-.0),.009,1,'Hand',.004);plate(np.maximum(np.maximum(np.abs(y-L*.99)-.010,np.abs(z)-.045),-o),.012,3,'Hand',.003);plate(np.maximum(np.abs(y+.004)-.012,-9),.008,2,'Hand',.003)
for fi in(1,2,3,4):
  p=[JP[f'L_Finger{fi}'],JP.get(f'L_Finger{fi}1'),JP.get(f'L_Finger{fi}2')]
  for k in range(2):
    a_,b_=p[k],p[k+1];yy,oo,zz,LL=frame(a_,b_,(.62,.35,-.7));plate(np.maximum(np.maximum(np.maximum(-yy+.007,yy-LL+.004),np.abs(zz)-.0085),-oo+.001),.0065,8 if k else 1,'near',.0025)
# ---- legs: strapped thigh plate, big angular knee, ridged greave
hp=JP['L_Thigh'];kn=JP['L_Calf'];an=JP['L_Foot'];dt=(kn-hp)/np.linalg.norm(kn-hp);dc=(an-kn)/np.linalg.norm(an-kn);y,o,z,L=frame(hp,kn,(.35,0,.94))
plate(np.abs(y-.105)-.012,.008,5,'Thigh',.003);plate(np.abs(y-.235)-.012,.008,5,'Thigh',.003)
def st(p,n,pts,m,lift,**k):return slab(p,n,-dt,pts,m,'Thigh',lift,**k)
M=hp+dt*.165
l=st(M,(.80,0,.62),[(-.050,-.078),(.030,-.092),(.052,-.050),(.056,.050),(.030,.082),(-.040,.070),(-.056,.030)],1,.012,t=.011,back=.025,bev=.005);bolt(l,-.036,-.060,'Thigh');bolt(l,.036,.060,'Thigh');bolt(l,.030,-.074,'Thigh')
l=st(hp+dt*.150,(1,0,-.35),[(-.036,-.066),(.030,-.070),(.040,.05),(-.036,.064)],9,.010,t=.009,back=.02,bev=.004)
l=st(hp+dt*.285,(.12,.10,1),[(-.058,-.046),(-.030,-.066),(.030,-.066),(.058,-.046),(.066,.012),(.040,.062),(-.040,.062),(-.066,.012)],1,.022,t=.014,back=.03,bev=.007);seam(l,(-.012,.062),(-.008,-.066),'Thigh');seam(l,(.012,.062),(.008,-.066),'Thigh');bolt(l,.046,-.030,'Thigh');bolt(l,-.046,-.030,'Thigh');bolt(l,.050,.022,'Thigh');bolt(l,-.050,.022,'Thigh')
for q in(1,-1):st(hp+dt*.290,(q*.95,0,.55),[(-.032,-.050),(.026,-.040),(.034,.020),(.006,.054),(-.034,.050)],1 if q>0 else 9,.014,t=.010,back=.025,bev=.005)
s.add(s.box((.198,.74,-.01),(.040,.15,.075),(0,0,-3),.008,.008),5+T('Thigh'));s.add(s.box((.214,.80,-.01),(.034,.04,.080),(0,0,-3),.006,.006),3+T('Thigh'))
y,o,z,L=frame(kn,an,(.08,0,1))
def sc(p,n,pts,m,lift,**k):return slab(p,n,-dc,pts,m,'Calf',lift,**k)
sc(kn+dc*.045,(.05,-.25,1),[(-.036,-.030),(.036,-.030),(.044,.012),(.024,.034),(-.024,.034),(-.044,.012)],9,.014,t=.010,back=.03,bev=.004)
G_=kn+dc*.200
for q in(1,-1):
  l=sc(G_,(q*.52+.05,.0,.90),[(-.040*1,-.105),(.006,-.135),(.034,-.095),(.046,.030),(.036,.095),(-.004,.122),(-.040,.108)] if q>0 else [(.040,-.105),(-.006,-.135),(-.034,-.095),(-.046,.030),(-.036,.095),(.004,.122),(.040,.108)],1,.014,t=.011,back=.025,bev=.005);bolt(l,.026*q,.072,'Calf');bolt(l,.018*q,-.092,'Calf')
  if q>0:lamp(l,[(.002,-.050),(.010,-.050),(.010,.012),(.002,.012)],4,.005,'Calf')
sc(G_,(1,0,-.45),[(-.034,-.09),(.030,-.085),(.036,.07),(-.034,.09)],9,.010,t=.008,back=.02,bev=.004);plate(np.abs(y-.115)-.010,.008,5,'Calf',.003);plate(np.abs(y-.300)-.010,.008,5,'Calf',.003)
plate(np.maximum(P2([(-.05,.012),(-.03,.075),(.055,.082),(.13,.055),(.165,.012)],Z-an[2],Y),-9),.010,9,'Foot',.006);plate(np.maximum(Y-.022,-9),.010,2,'Foot',.004);plate(np.maximum(np.abs(Z-an[2]-.035)-.011,Y-.12),.015,5,'Foot',.003)
slab((an[0]+.005,.045,an[2]+.075),(.05,1,.35),(0,.1,1),[(-.034,-.040),(.034,-.040),(.030,.030),(.014,.050),(-.014,.050),(-.030,.030)],1,'Foot',.010,.008,.02,.004)
# ---- scarf: thick twisted folds round the neck, gathered low in front
def fold(R1,R2,yc,tilt,zc,r_,seed,flat=.62):
  global X,Y,Z
  th=np.arctan2(X,Z-zc);wob=.010*np.sin(3*th+seed)+.005*np.sin(7*th+seed*2.3);k=np.sqrt((X/R1)**2+((Z-zc)/R2)**2);rr=(k-1)*min(R1,R2);yy=Y-(yc-tilt*np.cos(th)*1.0+wob);a=.5*np.sin(2*th+seed);u=rr*np.cos(a)+yy*np.sin(a);v=-rr*np.sin(a)+yy*np.cos(a)
  cr=.0016*np.sin(v*150+th*5+seed);return (np.sqrt((u/flat)**2+v**2)-r_+cr)*.72
for i,(R1,R2,yc,tl,zc,r_) in enumerate(((.140,.118,1.470,.030,-.018,.034),(.118,.104,1.500,.022,-.014,.034),(.100,.092,1.528,.014,-.010,.026),(.150,.124,1.448,.048,-.010,.026))):s.add(fold(R1,R2,yc,tl,zc,r_,i*1.9),7+T('Neck' if i==2 else 'Spine2'),.004)
arm=s.mesh(70000,PAL,'armour',36)
import comp;comp.drop(arm,.03);rig_skin(arm)
# ---- head and hair from the body scan library
from PIL import Image
j2,b2=load('raw_hero.glb');nm=[x['name'] for x in j2['nodes']];par={c:i for i,x in enumerate(j2['nodes']) for c in x.get('children',[])};sj=j2['skins'][0]['joints']
def bone(i):
  while nm[i].replace(' ','_') not in J:i=par[i]
  return J.index(nm[i].replace(' ','_'))
mp=np.array([bone(i) for i in sj]);parts=[arm]
for m in j2['meshes']:
  for p in m['primitives']:
    name=j2['materials'][p['material']]['name'];kind='head' if name.endswith('head') else 'hair' if name.endswith('opacity') else None
    if not kind:continue
    a={k:acc(j2,b2,v) for k,v in p['attributes'].items()};T2=acc(j2,b2,p['indices']).ravel().astype(int).reshape(-1,3);V=a['POSITION'].astype('f8');V=V[:,[0,2,1]]*[1,1,-1];W2=a['WEIGHTS_0'].astype('f8');W2/=W2.sum(1,keepdims=True);w8=np.floor(W2*255).astype(int);w8[np.arange(len(w8)),w8.argmax(1)]+=255-w8.sum(1)
    parts.append(dict(n=kind,P=V.astype('f4'),N=(a['NORMAL'][:,[0,2,1]]*[1,1,-1]).astype('f4'),C=np.tile(np.array([1,1,1,.5,0,0],'f4'),(len(V),1)),ao=np.ones(len(V),'f4'),cv=np.zeros(len(V),'f4'),T=T2.astype('i4'),U=a['TEXCOORD_0'].astype('f4'),J=mp[a['JOINTS_0'].astype(int)],W=w8));print(kind,len(T2),V.min(0).round(3),V.max(0).round(3))
# loose, wind-blown hair: tapered locks over the cropped base
import surf
r=np.random.default_rng(11);LK=[];ce=np.array([0,1.712,.004]);ra=np.array([.081,.098,.099])
def lock(az,el,ln,wd,fl,lift,wv):
  hug=r.uniform(.04,.26)
  n=np.array([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)]);p=ce+n*ra;fl=np.array(fl,'f8');t=np.linspace(0,1,8);ph=r.uniform(0,6.3);pts=[]
  for u in t:
    q=p+n*(.004+.017*np.sin(np.pi*min(1,u*.9)))+fl*ln*u+n*[1,.4,1]*lift*u**2+np.array([np.cos(ph+u*wv),.25*np.sin(ph+u*wv*1.3),np.sin(ph+u*wv)])*.007*u;d=(q-ce)/ra;L_=np.linalg.norm(d)
    L2_=np.clip(L_,1.04+.03*(1-u),1.09+hug*u*u);q=ce+d/L_*L2_*ra if q[1]>1.655 else q
    pts.append(q)
  c=np.array([.050,.030,.018])*r.uniform(.5,1.7);k=surf.tube(np.array(pts),wd*np.array([.55,1,1.05,1,.85,.62,.36,.05]),(*c,.46,.0,0),5,cv=0,ao=.9)
  k['ao']=np.repeat(np.array([.45,.6,.75,.85,.95,1,1,1]),5).astype('f4');LK.append(k)
for _ in range(330):
  az=r.uniform(-np.pi,np.pi);el=np.arcsin(r.uniform(-.25,1));fa=abs(az)
  if fa<.95 and el<.80 or fa<1.45 and el<.20 or (fa<1.9 and el<-.02):continue
  sx=np.sign(az) or 1;top=el>.75
  if top:fl=(.75*np.sin(az)+.35*sx,-.35,-.60);ln=r.uniform(.07,.12);lift=r.uniform(.0,.03)
  elif fa>2.0:fl=(.25*np.sin(az),-1,-.12);ln=r.uniform(.07,.13);lift=r.uniform(.01,.045)
  else:fl=(.15*sx,-.75,-.65);ln=r.uniform(.06,.10);lift=r.uniform(.012,.045)
  lock(az,el,ln,r.uniform(.0045,.0080),fl,lift,r.uniform(2,5))
for _ in range(46):# fringe, parted off-centre and swept aside
  az=r.uniform(-.95,.95);sx=1 if az>-.18 else -1;lock(az,r.uniform(.82,1.12),r.uniform(.075,.125),r.uniform(.0040,.0066),(sx*r.uniform(.62,1.05),-r.uniform(.42,.85),.10-.35*abs(az)),r.uniform(.012,.035),r.uniform(2,4))
hl=surf.join(LK,'locks');n_=len(hl['P']);hl['J']=np.zeros((n_,4),int);hl['J'][:,0]=J.index('Bip01_Head');hl['W']=np.zeros((n_,4),int);hl['W'][:,0]=255;parts.append(hl)
save('bosses/hero.bin',parts)
T_='rb/Assets/Avatars/Professions/Medical_Male_01/Textures/m152_'
import cv2
c=np.asarray(Image.open(T_+'head_color.tga').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype('f4')/255;h=cv2.cvtColor(c,cv2.COLOR_RGB2HSV);yy,xx=np.mgrid[0:1024,0:1024]/1024
skin=np.clip((h[...,2]-.42)*6,0,1)*(yy<.72)
# weathered: tanner skin, fuller stubble, grime, a healing cut on the cheek
def blob(x,y,rx,ry,p=2):return np.exp(-(np.abs((xx-x)/rx)**p+np.abs((yy-y)/ry)**p))
jaw=np.clip(blob(.5,.475,.19,.085)*1.3-blob(.5,.40,.055,.022)*1.6,0,1);stu=np.clip(jaw+blob(.5,.375,.055,.014)*.8+blob(.5,.445,.05,.03)*.5,0,1)*skin
r=np.random.default_rng(4);nz=cv2.GaussianBlur(r.random((1024,1024)).astype('f4'),(0,0),.8);nz=(nz-nz.mean())/nz.std();c=c*np.array([.90,.82,.76]);c*=(1-stu*(.36+.13*nz))[...,None]
gr=cv2.GaussianBlur(r.random((1024,1024)).astype('f4'),(0,0),22);gr=(gr-gr.min())/np.ptp(gr);c*=(1-skin*np.clip(gr-.55,0,1)*.8)[...,None]
for pts,w_ in(([(.615,.315),(.635,.345),(.648,.372)],2.6),([(.60,.335),(.625,.352)],1.8),([(.385,.215),(.372,.232)],1.6)):
  m=np.zeros((1024,1024),'f4');cv2.polylines(m,[np.int32(np.array(pts)*1024*16)],False,1.,int(w_*2),cv2.LINE_AA,4);a=cv2.GaussianBlur(m,(0,0),1.1);b_=cv2.GaussianBlur(m,(0,0),4);c=c*(1-b_[...,None]*np.array([.2,.6,.6]))*(1-np.clip(a,0,1)[...,None]*np.array([.55,.85,.85]))+np.clip(a,0,1)[...,None]*np.array([.10,.012,.01])
Image.fromarray((np.clip(c,0,1)*255).astype('u1')).save('bosses/hero_head.webp',quality=88,method=6)
n=Image.open(T_+'head_normal.tga').convert('RGB').resize((1024,1024),Image.LANCZOS);n.save('bosses/hero_head_n.webp',quality=86,method=6)
o=Image.open(T_+'opacity_color.tga').convert('RGBA').resize((512,512),Image.LANCZOS);o.save('bosses/hero_hair.webp',quality=86,method=6)
