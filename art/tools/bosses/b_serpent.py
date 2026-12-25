from sdfkit import *
PAL={1:(.115,.135,.195,.36,.62,0),2:(.20,.085,.36,.26,.70,0),3:(.19,.21,.27,.40,.55,0),4:(1,.03,.02,.4,0,1),5:(.62,.60,.58,.30,.30,0),6:(.16,.012,.02,.38,.05,0),7:(.030,.034,.050,.45,.6,0),8:(.42,.02,.035,.30,.0,0)}
parts=[]
s=Sc((-1.25,-.95,-2.15),(1.25,1.45,2.0),.0148)
# viper skull: long smooth wedge, swelling over the jaw hinge
def tube(s,rings,p=2.35):# rings: z,half width,up,down,centre y
  z=np.array([r[0] for r in rings]);f=lambda i:np.interp(s.Z,z,[r[i] for r in rings]).astype('f4');a,u,d,c=f(1),f(2),f(3),f(4);y=s.Y-c;b=np.where(y>0,u,d);k=(np.abs(s.X/a)**p+np.abs(y/b)**p)**(1/p);return np.maximum((k-1)*np.minimum(a,b)*.8,np.maximum(z[0]-s.Z,s.Z-z[-1]))
R=[(-2.02,.10,.10,.06,.02),(-1.96,.24,.20,.11,.03),(-1.75,.34,.27,.14,.05),(-1.35,.42,.33,.15,.09),(-.95,.52,.42,.16,.13),(-.55,.68,.52,.19,.17),(-.15,.78,.56,.24,.19),(.3,.76,.54,.34,.17),(.8,.62,.50,.42,.12),(1.2,.50,.42,.38,.08)]
zz=np.linspace(-2.02,1.2,60);R=[(z,)+tuple(gaussian_filter(np.interp(np.linspace(-2.02,1.2,400),[r[0] for r in R],[r[i] for r in R]),9)[int((z+2.02)/3.22*399)] for i in range(1,5)) for z in zz]
s.add(tube(s,R),1);s.add(s.ell((0,.095,-1.93),(.255,.185,.20)),1,.08)
# brow: a hooded ridge over the eye that runs into a swept fin
s.add(s.cap((.22,.36,-1.45),(.50,.60,-.62),.075,.11),1,.10);s.add(s.cap((.50,.60,-.62),(.66,.70,.05),.11,.09),1,.08)
s.add(s.poly([(-.55,.52),(-.2,.86),(.35,1.10),(1.15,1.38),(.72,.98),(.42,.74),(.25,.52)],'x',.60,.035,.014,(0,0,-10),(0,0,0)),7,.03)
for z,h,l in((-.95,.13,.22),(-.62,.18,.28),(-.25,.23,.34),(.15,.26,.40),(.55,.24,.42)):# low crest along the skull
  y=np.interp(z,[-.95,.55],[.50,.70]);s.add(s.poly([(z-.14,y-.05),(z+.05,y+h*.7),(z+.10+l,y+h),(z+.20,y-.05)],'x',0,.022,.008),7,.02)
s.add(s.cap((0,.22,-1.88),(0,.60,-.55),.05,.09),1,.10)
# eye under the ridge
s.cut(s.ell((.60,.42,-.72),(.20,.10,.22),(0,-14,-24)),7,.02);s.add(s.ell((.505,.405,-.74),(.085,.070,.115),(0,-10,-18)),4)
s.cut(s.ell((.125,.20,-2.05),(.040,.028,.10),(0,25,0)),7)
# facial plates: shallow, following the skull
b=s.d.copy()
for reg,m,t in((s.poly([(-1.88,.10),(-1.55,.42),(-1.05,.50),(-1.00,.26),(-1.35,.12)],'x',.5,.45,.01),3,.014),(s.poly([(-.88,.20),(-.92,.34),(-.45,.40),(.05,.34),(.10,.02),(-.5,.05)],'x',.7,.4,.01),3,.020),(s.poly([(.16,.0),(.10,.36),(.55,.52),(.85,.40),(.80,-.02),(.45,-.14)],'x',.7,.45,.01),1,.030)):s.plate(reg,t,m,.010,b)
s.groove(np.abs(s.X)-.15-.10*(s.Z+1.9).clip(0,2),.008,.018,7,np.maximum(.30-s.Y,s.Z-.2))
# upper lip, palate, two long fangs and small lit teeth
s.cut(smax(s.poly([(-1.90,-.4),(-1.86,-.02),(-1.2,.02),(-.3,.06),(.25,-.1),(.35,-.4)],'x',0,1,.02),s.poly([(-2,-1.88),(.13,-1.84),(.26,-1.6),(.34,-1.2),(.44,-.8),(.56,-.3),(.50,.2),(-2,.2)],'y',0,1,.02),.04),6)
for x,z,L,r in((.20,-1.74,.50,.055),(.10,-1.86,.20,.034),(.285,-1.52,.24,.036)):s.add(s.cap((x,.0,z),(x*1.02,-.05-L*.55,z+.02),r,r*.7),5);s.add(s.cap((x*1.02,-.05-L*.55,z+.02),(x*.98,-.05-L,z+.13),r*.7,.004),5,.01)
for i in range(7):
  z=-1.32+i*.15;x=np.interp(z,[-1.6,-1.2,-.8,-.3],[.28,.36,.46,.58]);s.add(s.cap((x,-.02+.03*(z+1.3),z),(x*.99,-.17+.03*(z+1.3),z+.03),.036,.005),5)
  s.add(s.ell((x+.015,.0+.03*(z+1.3),z+.075),(.022,.030,.030)),4)
# hinge frill: three swept spines behind the jaw
for a,c,r in(((.66,.10,.45),(1.02,.05,1.38),.085),((.62,-.10,.40),(.96,-.28,1.18),.078),((.54,-.26,.30),(.80,-.54,.92),.066)):s.add(s.cap(a,c,r,.005),7,.05)
for i in range(5):s.add(s.ell((.735-.02*i,.33+.012*i,.22+.13*i),(.030,.020,.034)),4)
parts.append(s.mesh(30000,PAL,'skull',52))
# lower jaw, tongue
s=Sc((-.85,-.62,-2.5),(.85,.55,.45),.0140)
R=[(-2.30,.10,.05,.07,-.03),(-2.2,.21,.08,.12,-.04),(-1.8,.31,.08,.15,-.07),(-1.2,.41,.09,.17,-.11),(-.6,.53,.11,.20,-.13),(-.1,.60,.16,.22,-.10),(.3,.48,.20,.22,-.04)]
s.add(tube(s,R),1);s.add(s.ell((0,-.045,-2.22),(.21,.11,.15)),1,.06);b=s.d.copy();s.plate(s.poly([(-2.2,-.5),(-2.2,-.06),(-1.3,-.08),(-1.2,-.5)],'x',.5,.45,.01),.014,3,.01,b);s.plate(s.poly([(-1.05,-.5),(-1.15,-.08),(-.35,-.06),(-.25,-.5)],'x',.5,.45,.01),.020,3,.01,b)
s.cut(s.poly([(-2,-2.17),(.10,-2.14),(.20,-1.85),(.30,-1.2),(.42,-.6),(.44,-.05),(-2,-.05)],'y',.12,.18,.03),6,.02)
s.add(s.cap((0,-.06,-.2),(0,-.03,-1.35),.13,.085),8,.02);s.add(s.cap((.0,-.03,-1.35),(.055,.03,-1.95),.06,.012),8,.02)
for x,z,L,r in((.155,-2.12,.30,.044),(.235,-1.88,.17,.032)):s.add(s.cap((x,-.0,z),(x*.98,L*.6,z+.0),r,r*.65),5);s.add(s.cap((x*.98,L*.6,z),(x*.94,L,z+.07),r*.65,.004),5,.01)
for i in range(7):
  z=-1.62+i*.17;x=np.interp(z,[-1.9,-1.2,-.6],[.25,.36,.48]);s.add(s.cap((x,-.01,z),(x*.98,.10,z+.03),.032,.005),5)
for z,l in((-1.35,.22),(-.85,.30),(-.35,.36)):s.add(s.cap((.40+.12*(z+1.35),-.22,z),(.52+.16*(z+1.35),-.34,z+l*1.3),.050,.005),7,.03)
parts.append(s.mesh(12000,PAL,'jaw',52))
# smooth body band; -z towards the head. A dorsal shield, flank plates, pale belly scutes
s=Sc((-1.05,-.95,-1.2),(1.05,1.55,1.75),.0150)
def sect(s,z0,z1,g0,g1,a=.80,u=.72,d=.66,p=2.2):
  t=np.clip((s.Z-z0)/(z1-z0),0,1);g=g0+(g1-g0)*t**.8;b=np.where(s.Y>0,u,d);k=(np.abs(s.X/a)**p+np.abs(s.Y/b)**p)**(1/p);return smax((k-g)*.62,np.abs(s.Z-(z0+z1)/2)-abs(z1-z0)/2,.03)
import surf
from surf import panel,tube as tub,onsurf
def ring(z0,g0,g1,ln):
  def f(a,v):
    a=np.asarray(a,'f8');v=np.asarray(v,'f8');g=g0+(g1-g0)*np.maximum(v,0)**.7;c,q=np.cos(a),np.sin(a);r=lambda x:np.sign(x)*np.abs(x)**.9
    return np.stack([.80*g*r(q),np.where(c>0,.72,.66)*g*r(c),z0+ln*v+0*a],-1)
  return f
S_=[]
core=ring(-1.14,.88,.88,2.28);A,V=np.meshgrid(np.linspace(-np.pi,np.pi,33),np.linspace(0,1,3),indexing='ij');n=surf.nrm(core,A,V);sg=1 if n[16,1,1]>0 else -1;n=n*sg;idx=np.arange(A.size).reshape(A.shape);FF=np.concatenate([np.stack([idx[:-1,:-1].ravel(),idx[1:,:-1].ravel(),idx[1:,1:].ravel()],1),np.stack([idx[:-1,:-1].ravel(),idx[1:,1:].ravel(),idx[:-1,1:].ravel()],1)]);PP=core(A,V).reshape(-1,3);nn=n.reshape(-1,3);t_=FF[20]
FF=FF if np.cross(PP[t_[1]]-PP[t_[0]],PP[t_[2]]-PP[t_[0]])@nn[t_[0]]>0 else FF[:,::-1];S_.append(surf.pack(PP,nn,FF,PAL[7],.35,0))
steel,purp,pale,dk=(.105,.118,.155,.36,.62,0),(.115,.055,.210,.34,.66,0),(.20,.215,.255,.40,.55,0),PAL[7]
for z0 in(-1.06,-.02):
  f=ring(z0,.95,1.07,1.06);cuts=[0,.42,.98,1.52,2.14]
  for q in(-1,1):
    for i,c in enumerate((purp,steel,steel,dk)):
      a0,a1=cuts[i],cuts[i+1];S_+=panel(f,min(q*a0,q*a1),max(q*a0,q*a1),.02,1,c,lift=(.050,.034,.022,.0)[i],gap=.014,bev=.026,na=5,nv=4,sg=sg)
    # lit dashes low on each flank
    for i in range(4):
      v0=.20+i*.175;S_+=[tub(onsurf(f,[(q*1.62,v0),(q*1.62,v0+.05),(q*1.62,v0+.10)],.030,sg),[.030,.034,.030],PAL[4],5)]
  for k in range(3):S_+=panel(f,np.pi-1.0,np.pi+1.0,.02+k*.325,.335+k*.325,pale,lift=.030,gap=.012,bev=.024,na=8,nv=2,sg=sg)
fin=Sc((-.9,-1.0,-1.1),(.9,1.6,1.75),.022)
for z0 in(-1.0,.06):fin.add(fin.poly([(z0+.10,.58),(z0+.42,.98),(z0+.98,1.28),(z0+1.62,1.42),(z0+1.15,1.02),(z0+.88,.58)],'x',0,.045,.014),7)
fin.add(fin.cap((.62,.44,.35),(.84,.66,1.2),.065,.010),7);fin.add(fin.cap((.34,-.60,.40),(.42,-.82,1.05),.055,.010),7)
S_.append(fin.mesh(1500,PAL,'fins',40));sj=surf.join(S_,'seg');parts.append(sj)
s=Sc((-.8,-.6,-.9),(.8,1.0,2.6),.016)
s.add(s.cap((0,0,-.8),(0,0,1.0),.52,.14),1);s.add(s.cap((0,.06,-.8),(0,.05,1.1),.50,.12),2);s.add(s.poly([(.5,.0),(.9,.62),(2.45,.80),(1.75,.10),(2.3,-.45),(1.0,-.2)],'x',0,.035,.012),7,.03)
s.inlay(s.poly([(1.0,.32),(1.0,.38),(2.0,.62),(1.95,.54)],'x',0,.2,.005),4,.015);parts.append(s.mesh(2600,PAL,'tail',50))
save('bosses/serpent.bin',parts)
