# arena soldiers: three armour kits over the shared suit, each with a near and a far mesh. usage: b_trooper.py kit
import sys;K=sys.argv[1]
from plates import *
import comp
HV,LT=K=='heavy',K=='light';q=1.22 if HV else .86 if LT else 1.0;tk=1.5 if HV else .8 if LT else 1.0
# id 1 is painted with the squad colour in the game (glow .25 marks it), 4 is the squad light
PT={0:(.03,.032,.036,.75,.1,0),1:(.62,.62,.62,.46,.35,.25),2:(.022,.024,.028,.62,.25,0),3:(.16,.165,.18,.38,.80,0),4:(1,1,1,.4,0,1),5:(.045,.036,.030,.72,0,0),8:(.060,.065,.075,.48,.5,0),9:(.115,.120,.132,.46,.55,0)}
PL={k+16*b:v for k,v in PT.items() for b in range(len(BN))};up=(0,1,0);Sx=lambda pts,k=None:[(a*(k or q),b*(k or q)) for a,b in pts]
s.d=np.full(body.shape,.5,'f4')
# ---- chest: two canted plates, a lit keel, gorget, back plate with a power pack
plate(np.maximum(P2([(-.02,1.15),(.11,1.16),(.168,1.26),(.178,1.38),(.13,1.455),(.05,1.47),(-.02,1.45)],X,Y),-Z),.012*tk,8,'Spine2',.006)
if not LT:
  l=slab((.080,1.365,0),(.36,.20,1),up,Sx([(-.080,-.030),(-.040,-.070),(.050,-.060),(.090,-.012),(.082,.048),(.040,.074),(-.040,.066),(-.080,.030)]),1,'Spine2',.016*tk);seam(l,(-.02,.07),(.02,-.066),'Spine2');bolt(l,.062,-.018,'Spine2');bolt(l,.050,.046,'Spine2')
  l=slab((.072,1.262,0),(.30,-.36,1),up,Sx([(-.070,.020),(-.070,-.016),(-.030,-.044),(.044,-.030),(.082,.018),(.050,.032)]),9,'Spine2',.012*tk)
else:
  l=slab((.076,1.350,0),(.36,.05,1),up,[(-.076,-.060),(-.020,-.084),(.040,-.030),(.082,.030),(.040,.080),(-.030,.074),(-.050,.020),(-.076,-.010)],1,'Spine2',.012);bolt(l,.044,.050,'Spine2')
l=slab((0,1.345,0),(0,.05,1),up,[(-.030,-.055),(.030,-.055),(.022,.050),(-.022,.050)] if not HV else [(-.050,-.050),(.050,-.050),(.058,.0),(.042,.050),(-.042,.050),(-.058,.0)],3,'Spine2',.028*tk,.010,.03,.004)
lamp(l,[(-.006,-.040),(.006,-.040),(.009,.036),(-.009,.036)] if not HV else [(0,-.034),(.034,-.006),(.022,.032),(-.022,.032),(-.034,-.006)],4,.004)
l=slab((.150,1.395,0),(.50,.25,1),(-.28,1,0),[(-.016,-.030),(.016,-.030),(.016,.034),(-.016,.034)],3,'Spine2',.024*tk,.008,.03,.003);lamp(l,[(-.0055,-.022),(.0055,-.022),(.0055,.026),(-.0055,.026)],4,.003)
s.add(smax(np.abs(np.sqrt((X/.092)**2+((Z+.010)/.086)**2)-1)*.086-(.011 if not HV else .018),np.abs(Y-1.500-.20*Z)-(.022 if not HV else .036),.005),(9 if not HV else 1)+T('Spine2'))
plate(np.maximum(P2([(-.02,1.10),(.12,1.10),(.175,1.24),(.18,1.40),(.10,1.47),(-.02,1.47)],X,Y),Z+.01),.012*tk,8,'Spine2',.008)
l=slab((.088,1.35,-.02),(.30,.05,-1),up,Sx([(-.058,-.11),(.030,-.115),(.070,-.05),(.072,.05),(.036,.09),(-.058,.09)]),1,'Spine2',.010*tk);bolt(l,.05,.05,'Spine2')
if LT:
  s.add(s.box((0,1.33,-.155),(.085,.20,.045),None,.01,.01),3+T('Spine2'));s.add(s.cap((.055,1.40,-.165),(.078,1.86,-.215),.0055,.0035),3+T('Spine2'));s.inlay(np.maximum(np.maximum(np.abs(X)-.008,np.abs(Y-1.33)-.06),Z),4+T('Spine2'),.008)
else:
  w,h,d=(.15,.26,.085) if HV else (.115,.21,.06);s.add(s.box((0,1.31,-.175),(w,h,d),None,.012,.016),9+T('Spine2'));s.add(s.cyl((w*.36,1.32,-.175-d*.5),.024,h*.92,None,.008),3+T('Spine2'))
  for y_ in(-.07,.0,.07):s.add(s.cyl((w*.36,1.32+y_,-.175-d*.5),.028,.016,None,.004),2+T('Spine2'))
  s.inlay(np.maximum(np.maximum(np.abs(X)-.008,np.abs(Y-1.32)-.06),Z),4+T('Spine2'),.010)
  if HV:s.add(s.cap((.085,1.40,-.17),(.105,1.60,-.19),.026,.022),3+T('Spine2'));s.add(s.cyl((.106,1.61,-.191),.029,.030,None,.006),2+T('Spine2'))
# ---- abdomen, belt, pouches, hip plates
for k in range(3):
  y_=1.185-k*.056;l=slab((0,y_,0),(0,-.04,1),up,[(-.052+.004*k,-.014),(-.02,-.026),(.02,-.026),(.052-.004*k,-.014),(.050,.020),(-.050,.020)],9 if k%2 else 8,'Spine1',.007*tk,.007,.02,.003);slab((.086,y_+.006,0),(.72,-.02,1),up,[(-.024,-.024),(.022,-.018),(.026,.018),(-.026,.018)],8 if k%2 else 9,'Spine1',.007*tk,.006,.02,.003)
for k in range(2 if not LT else 1):slab((.10,1.165-k*.078,0),(1,0,.30),up,[(-.042,-.028),(.034,-.034),(.046,.018),(-.034,.034)],1 if HV else 9,'Spine1',.008*tk,.008,.025,.004)
plate(np.maximum(np.abs(Y-.985)-.022,X-.30),.015,5,'Pelvis',.004);s.add(s.box((0,.985,.128),(.066,.050,.028),None,.006,.006),3+T('Pelvis'));s.inlay(np.maximum(np.maximum(np.abs(X)-.016,np.abs(Y-.985)-.006),-Z),4+T('Pelvis'),.006)
for ang in((45,80,140) if not LT else (70,)):
  a=np.radians(ang);p=(.176*np.sin(a),.945,.148*np.cos(a)-.004);s.add(s.box(p,(.060,.088,.042),(0,ang,0),.008,.006),5+T('Pelvis'));s.add(s.box((p[0]*1.05,.968,p[2]*1.05),(.064,.036,.046),(0,ang,0),.007),2+T('Pelvis'))
slab((0,.885,0),(0,-.06,1),up,Sx([(-.046,.050),(.046,.050),(.040,-.03),(.0,-.066),(-.040,-.03)]),1 if HV else 9,'Pelvis',.012*tk,.008,.02,.004)
l=slab((.125,.900,0),(1,-.1,.50),up,Sx([(-.055,.044),(.050,.044),(.060,-.04),(.010,-.078),(-.050,-.045)]),1,'Pelvis',.013*tk,.010,.02,.005);bolt(l,-.03,.02,'Pelvis')
# ---- shoulders
sh=JP['L_UpperArm'];el=JP['L_Forearm'];wr=JP['L_Hand'];y,o,z,L=frame(sh,el,(.7,.66,0));dr=(el-sh)/np.linalg.norm(el-sh);ud=-dr
r_=[X-sh[0]-.012,Y-sh[1]-.008,Z-sh[2]];k_=np.sqrt((r_[0]/(.090*q))**2+(r_[1]/(.080*q))**2+(r_[2]/(.088*q))**2);dd=(k_-1)*.08;s.add(smax(np.abs(dd+.006)-.006,np.maximum(-y-.040,y-.080),.004),8+T('Clavicle'))
A=sh+dr*.012
l=slab(A,(.64,.77,0),ud,hexa(.060*q,.052*q,.056*q,.016),1,'Clavicle',.030*tk,.013*tk,.024,.006);bolt(l,.040,-.034,'Clavicle');bolt(l,-.040,-.034,'Clavicle');lamp(l,[(-.030,.010),(.030,.010),(.030,.018),(-.030,.018)],4,.004,'Clavicle')
for zz in(1,-1):slab(A,(.50,.52,.80*zz),ud,Sx([(-.044,-.050),(.036,-.056),(.046,-.020),(.044,.044),(.010,.056),(-.044,.050)]),1,'Clavicle',.022*tk,.012,.022,.005)
if HV:# tall flared collar shield and a second tier
  slab(A,(.25,.95,0),ud,hexa(.052,.020,.085,.012),9,'Clavicle',.044,.014,.03,.005);slab(sh+dr*.070,(.72,.68,0),ud,hexa(.066,.034,.030,.012),9,'UpperArm',.040,.012,.035,.005)
l=slab(sh+dr*.118,(.72,.70,0),ud,hexa(.044*q,.032,.030,.011),1 if not LT else 9,'UpperArm',.018*tk,.009,.03,.004)
plate(np.abs(y-.188)-.012,.007,5,'UpperArm',.003)
# ---- forearm
df=(wr-el)/np.linalg.norm(wr-el);O=np.array([.65,.62,-.35]);O-=df*(O@df);O/=np.linalg.norm(O);S_=np.cross(df,O);E_=el+df*.115;y,o,z,L=frame(el,wr,O)
plate(np.abs(y-.045)-.010,.008,5,'Forearm',.003);plate(np.abs(y-.215)-.018,.012,9,'Forearm',.004)
l=slab(E_,O,-df,Sx([(-.026,-.088),(.026,-.088),(.034,-.03),(.036,.066),(.020,.092),(-.020,.092),(-.036,.066),(-.034,-.03)]),1,'Forearm',.015*tk,.010,.022,.005);lamp(l,[(-.004,-.055),(.004,-.055),(.004,.005),(-.004,.005)],4,.004,'Forearm');bolt(l,.018,.074,'Forearm')
for w_ in(1,-1):slab(E_,O*.45+S_*w_*.95,-df,Sx([(-.026,-.076),(.022,-.078),(.030,-.01),(.028,.058),(.004,.074),(-.026,.062)]),9,'Forearm',.009*tk,.008,.02,.004)
slab(el+df*.004,O*.9-df*.45,-df,hexa(.030,.030,.034,.012),1 if HV else 9,'Forearm',.014*tk,.012,.03,.005)
y,o,z,L=frame(wr,JP['L_Finger2'],(.62,.35,-.7));plate(np.maximum(P2([(.004,-.028),(.004,.028),(L*.75,.038),(L*.98,.030),(L*.98,-.032),(L*.75,-.038)],y,z),-o),.009,9,'Hand',.004)
# ---- legs
hp=JP['L_Thigh'];kn=JP['L_Calf'];an=JP['L_Foot'];dt=(kn-hp)/np.linalg.norm(kn-hp);dc=(an-kn)/np.linalg.norm(an-kn);y,o,z,L=frame(hp,kn,(.35,0,.94))
plate(np.abs(y-.105)-.012,.008,5,'Thigh',.003);plate(np.abs(y-.240)-.012,.008,5,'Thigh',.003)
l=slab(hp+dt*.170,(.75,0,.66),-dt,Sx([(-.052,-.080),(.030,-.092),(.054,-.050),(.056,.050),(.030,.080),(-.042,.070),(-.058,.030)]),1,'Thigh',.012*tk,.011,.025,.005);bolt(l,-.036,-.058,'Thigh');bolt(l,.036,.058,'Thigh');lamp(l,[(.018,-.030),(.026,-.030),(.026,.026),(.018,.026)],4,.004,'Thigh')
if not LT:slab(hp+dt*.150,(1,0,-.40),-dt,[(-.036,-.066),(.030,-.070),(.040,.05),(-.036,.064)],9,'Thigh',.010*tk,.009,.02,.004)
else:s.add(s.box((.196,.76,-.01),(.036,.15,.07),(0,0,-3),.008,.008),5+T('Thigh'))
y,o,z,L=frame(kn,an,(.08,0,1));kk=kn+dc*.006
l=slab(kk,(.05,-.05,1),-dc,Sx([(-.034,-.056),(.034,-.056),(.050,-.012),(.042,.040),(.018,.062),(-.018,.062),(-.042,.040),(-.050,-.012)]),1,'Calf',.026*tk,.013,.034,.007);bolt(l,.030,-.020,'Calf');bolt(l,-.030,-.020,'Calf')
G_=kn+dc*.205
for w_ in(1,-1):
  l=slab(G_,(w_*.55+.05,0,.90),-dc,Sx([(-.040*w_,-.110),(.006*w_,-.138),(.034*w_,-.095),(.046*w_,.030),(.036*w_,.090),(-.004*w_,.112),(-.040*w_,.098)][::w_]),1 if w_>0 or HV else 9,'Calf',.014*tk,.011,.025,.005);bolt(l,.022*w_,.070,'Calf')
  if w_>0:lamp(l,[(.000,-.050),(.008,-.050),(.008,.010),(.000,.010)],4,.004,'Calf')
slab(G_,(1,0,-.45),-dc,Sx([(-.034,-.09),(.030,-.085),(.036,.07),(-.034,.09)]),9,'Calf',.010*tk,.008,.02,.004);plate(np.abs(y-.115)-.010,.008,5,'Calf',.003);plate(np.abs(y-.300)-.010,.008,5,'Calf',.003)
plate(P2([(-.05,.012),(-.03,.075),(.055,.082),(.13,.055),(.165,.012)],Z-an[2],Y),.010,9,'Foot',.006);plate(Y-.022,.010*tk,2,'Foot',.004);slab((an[0]+.005,.045,an[2]+.075),(.05,1,.35),(0,.1,1),Sx([(-.034,-.040),(.034,-.040),(.030,.030),(.014,.050),(-.014,.050),(-.030,.030)]),1,'Foot',.010*tk,.008,.02,.004)
def bodymesh(n,name,cr):
  a=s.mesh(n,PL,name,cr);comp.drop(a,.03);rig_skin(a);return a
# ---- helmet
h=Sc((-.20,1.45,-.24),(.20,1.93,.24),.0033);h.lit=(4,)
sz=1.12 if HV else 1.0;h.add(smax(h.ell((0,1.715,-.006),(.112*sz,.140*sz,.138*sz)),1.625-h.Y,.02),1);h.add(h.cap((0,1.50,-.018),(0,1.62,-.008),.066,.070),2,.01)
for k in range(4):h.add(h.tor((0,1.505+.024*k,-.016),.066,.0065),8)
# face mask: wedge with a hard centre edge, cheek guards, respirator
m_=h.poly([(-.02,1.735),(.110,1.740),(.146,1.690),(.158,1.640),(.118,1.560),(.050,1.540),(-.02,1.580)],'x',0,.105*sz,.006);wed=(np.abs(h.X)*.80+h.Z*.60-.098*sz-.010);h.add(smax(m_,wed,.004),9 if not LT else 1,.004)
q0=h.d.copy()
if LT:# scout: single wide lens band and side pods
  vis=np.maximum(np.maximum(np.abs(h.Y-1.706-.02*np.abs(h.X)/.1)-.017,np.abs(h.X)-.104),-h.Z+.02)
elif HV:# heavy: narrow slit under a brow with a cross bar
  vis=np.minimum(np.maximum(np.maximum(np.abs(h.Y-1.712)-.0085,np.abs(h.X)-.100),-h.Z),np.maximum(np.maximum(np.abs(h.X)-.0065,np.abs(h.Y-1.672)-.045),-h.Z))
else:# trooper: angry V lenses
  vis=np.maximum(P2([(.008,1.690),(.030,1.683),(.098,1.712),(.104,1.732),(.070,1.728),(.030,1.708)],h.X,h.Y),-h.Z)
h.plate(np.maximum(vis-.010,-h.Z),.006,3,.003,q0);h.cut(np.maximum(vis,-(h.d+.012)),2);h.add(np.maximum(vis+.002,q0+.002),4)
# brow plate, crest, ear discs, jaw vents
b_=h.d.copy();h.plate(np.maximum(np.abs(h.Y-1.768)-.022,.020-h.Z),.012*tk,1,.006,b_);h.plate(np.maximum(np.abs(h.X)-(.018 if not HV else .030),np.maximum(1.775-h.Y,-9)),.014*tk,9 if not HV else 3,.006,b_)
h.add(h.cyl((.112*sz,1.695,-.010),.036,.032,(0,0,90),.005),3);h.add(h.cyl((.128*sz,1.695,-.010),.022,.014,(0,0,90),.004),2);h.inlay(np.maximum(np.abs(np.sqrt((h.Y-1.695)**2+(h.Z+.010)**2)-.028)-.0032,.10*sz-h.X),4,.005)
if LT:h.add(h.cap((.128,1.70,-.02),(.140,1.86,-.06),.006,.003),3)
if HV:h.add(h.cap((.090,1.80,.0),(.150,1.90,-.05),.022,.006),9,.01)
h.add(h.cyl((0,1.592,.140*sz),.026,.050,(75,0,0),.006),3)
for k in range(3):h.groove(h.Y-1.622+k*.018-.12*h.X,.0032,.006,2,np.maximum(np.maximum(.034-h.X,h.X-.078),-h.Z+.05))
for (px,py) in((.072,1.655),(.060,1.782)):h.cut(np.maximum(np.sqrt((h.X-px)**2+(h.Y-py)**2)-.0042,-(h.d+.004)),2)
# neck ring that hides the join with the collar
def headmesh(n,name):
  a=h.mesh(n,PT,name,40);comp.drop(a,.02);v=len(a['P']);a['J']=np.zeros((v,4),int);a['W']=np.zeros((v,4),int);a['W'][:,0]=255;low=a['P'][:,1]<1.56;a['J'][:,0]=np.where(low,J.index('Bip01_Neck'),J.index('Bip01_Head'));return a
def join(a,b,name):
  n=len(a['P']);return {**{k:np.concatenate([a[k],b[k]]) for k in('P','N','C','ao','cv','J','W')},'T':np.concatenate([a['T'],b['T']+n]),'n':name}
save(f'bosses/trooper_{K}.bin',[join(bodymesh(15000,'body',40),headmesh(5200,'head'),'near'),join(bodymesh(6200,'body_far',44),headmesh(1700,'head_far'),'far')])
