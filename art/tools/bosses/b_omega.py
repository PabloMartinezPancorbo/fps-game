from sdfkit import *
import struct,json
PAL={1:(.150,.185,.250,.44,.62,0),2:(.055,.068,.098,.52,.5,0),3:(.50,.32,.12,.36,.85,0),4:(1,.42,.09,.4,0,1),5:(.205,.245,.32,.38,.70,0),6:(1,.40,.08,.4,0,1),7:(.20,.29,.42,.40,.50,0)}
parts=[]
# face: AURA's head sculpt cast in blue metal
b=open('../fps-game/art/aura/head.bin','rb').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);o=4+n;v,t=h['v'],h['t']
P=np.frombuffer(b,'<f4',v*3,o+h['off'][0]).reshape(-1,3).astype('f8');w=np.frombuffer(b,'<u2',v,o+h['off'][2]).astype(int);mt=np.frombuffer(b,'u1',v*2,o+h['off'][3]).reshape(-1,2);T=np.frombuffer(b,'<u2',t*3,o+h['off'][4]).reshape(-1,3).astype(int)
print('head',P.min(0).round(3),P.max(0).round(3),'mats',np.unique(mt[:,0]))
sk=mt[T[:,0],0]==0;print('skin tris',sk.sum());T0=T
W=w[T];fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);VN=np.zeros((w.max()+1,3))
for k in range(3):np.add.at(VN,W[:,k],fn)
VN/=np.linalg.norm(VN,axis=1,keepdims=True)+1e-12;N=VN[w]
# centre on the face, scale to rig units (old mask: 0.29 tall), turn to face -z
eye=mt[:,0]!=0;top=P[:,1].max();fz=P[:,2].max();chin=P[(np.abs(P[:,0])<.012)&(P[:,2]>fz-.045),1].min();print('chin',chin,'top',top)
k=1.5;Q=(P+[0,.03,0])*k+[0,-.17,0];Q[:,2]-=fz*k-.165;Q=Q*[-1,1,-1];N=N*[-1,1,-1]
keep=(Q[T].mean(1)[:,1]>-.215)
C=np.tile(np.array(PAL[7],'f4'),(v,1));C[mt[:,0]==1]=PAL[6];ey=(mt[:,0]!=0);
for m in np.unique(mt[:,0]):
  q=mt[:,0]==m;print(m,q.sum(),Q[q].min(0).round(3),Q[q].max(0).round(3))
# lips and brows slightly darker metal, eyes lit
y=Q[:,1];C[:,:3]*=np.clip(.86+.5*(y+.1),.8,1.1)[:,None]
parts.append(dict(n='face',P=Q.astype('f4'),N=N.astype('f4'),C=C,ao=(mt[:,1]/255.).astype('f4'),cv=np.zeros(v,'f4'),T=T[keep].astype('i4'),mt=mt))
np.savez('omega_face.npz',Q=Q,mt=mt)


import re
# ---- headdress: smooth brow cap, thin horn spires, long hair falling outward to the shoulders
s=Sc((-.62,-.74,-.30),(.62,.62,.42),.0072)
fc=s.ell((0,-.035,-.03),(.142,.215,.30))
s.add(smax(s.ell((0,.055,.035),(.182,.185,.205)),-np.maximum(fc,-.30-s.Y),.010),2)# cap
s.add(smax(s.ell((0,.090,.020),(.188,.160,.200)),.085+.25*np.abs(s.X)-s.Y,.012),1,.01)
b=s.d.copy();s.plate(np.maximum(np.abs(s.Y-.105-.10*np.abs(s.X)-.02*np.cos(s.X*20))-.007,s.Z-.06),.008,3,.003,b);s.plate(np.maximum(np.abs(s.X)-.007,np.maximum(.10-s.Y,s.Z-.10)),.012,3,.004,b);s.inlay(np.maximum(np.abs(s.X-.075)-.006,np.maximum(.145-s.Y,s.Z-.02)),4,.012)
# hair: strands as ridges on a sheet that follows a curve from the temple to the shoulder
for i in range(9):
  u=i/8.;x0=.158+.035*u;z0=-.075+.24*u;x1=.255+.255*u;z1=-.16+.36*u;pts=[(x0,.10-.02*u,z0),(x0+.030,-.10,z0-.004),(x0*.55+x1*.45,-.32,z0*.5+z1*.5),(x1,-.56-.03*np.sin(i*2.1),z1),(x1+.045,-.66,z1+.01)];rr=[.022,.026,.028,.024,.010]
  for k in range(4):s.add(s.cap(pts[k],pts[k+1],rr[k],rr[k+1]),2 if i%2 else 5,.012)
s.add(s.cap((.11,-.05,.13),(.18,-.46,.12),.10,.10),2,.05);s.add(s.cap((0,-.05,.15),(0,-.46,.13),.12,.12),2,.07)
for i in (0,3,6):
  u=i/8.;x0=.158+.035*u;z0=-.075+.24*u;x1=.255+.255*u;z1=-.16+.36*u;s.add(s.cap((x0+.018,-.06,z0-.026),(x0*.55+x1*.45+.004,-.32,z0*.5+z1*.5-.028),.0045),4 if i==0 else 3);s.add(s.cap((x0*.55+x1*.45+.004,-.32,z0*.5+z1*.5-.028),(x1,-.55,z1-.024),.0045),4 if i==0 else 3)
for x,y,z,x2,y2,r in((.075,.19,.0,.095,.36,.010),(.135,.165,.02,.185,.33,.011),(.175,.12,.05,.260,.26,.012),(.190,.07,.08,.300,.16,.011)):s.add(s.cap((x,y,z),((x+x2)*.5+.006,(y+y2)*.5-.01,z),r,r*.8),5,.01);s.add(s.cap(((x+x2)*.5+.006,(y+y2)*.5-.01,z),(x2,y2,z+.01),r*.8,.0015),3,.004)
s.add(s.cap((0,.20,-.03),(0,.40,.0),.012,.002),3);s.add(s.cyl((.200,.045,.02),.046,.05,(0,0,90),.008),3);s.add(s.ell((.226,.045,.02),(.010,.026,.026)),4)
# throat with a lit centre line, rising out of a collar
s.add(s.cap((0,-.17,.02),(0,-.62,.03),.088,.115),7,.02);q=s.d.copy();s.inlay(np.maximum(np.maximum(np.abs(s.X)-.007,np.abs(s.Y+.42)-.20),s.Z),4,.014)
for k in range(3):s.groove(np.abs(s.X)-.030-.022*k-.05*(-.3-s.Y).clip(0,1),.0035,.008,2,np.maximum(np.abs(s.Y+.42)-.17,s.Z+.0))
parts.append(s.mesh(24000,PAL,'crown',48))
# ---- the great mantle: a colossal bust built from bevelled plates that radiate from the collar
import surf;from surf import panel,tube,onsurf,join
AX,AZ=1.46,.66
def dome(a,v):# a: 0 front, turning to the back; v: 0 collar .. 1 widest .. 2 hem
  a=np.asarray(a,'f8');v=np.asarray(v,'f8');t=np.clip(v,0,1)*np.pi/2*.955+.055;r=np.sin(t)**1.0;y=.46*np.cos(t)**.62;dn=(v-1).clip(0);y=np.where(v>1,.46*np.cos(np.pi/2*.955+.055)**.62-.46*dn,y);r=r*(1+.13*dn);r=.20+r*.80
  sx=np.sign(np.sin(a))*np.abs(np.sin(a))**.80;cz=np.sign(np.cos(a))*np.abs(np.cos(a))**.92
  y=y-.05*np.abs(sx)*np.clip(v,0,1)+.035*np.exp(-(a/.5)**2)*np.exp(-((v-.35)/.3)**2);return np.stack([sx*r*AX,y,-cz*r*AZ+.02],-1)
W=[];G=np.arange(-9,10);ed=np.array([0,.30,.62,.92,1.20,1.50,1.82,2.16,2.52,2.86,np.pi])
tst=nrm=surf.nrm(dome,np.array(.0),np.array(.5));sg=1 if tst[2]<0 else -1
A,V=np.meshgrid(np.linspace(-np.pi,np.pi,121),np.linspace(0,1.98,44),indexing='ij');n=surf.nrm(dome,A,V)*sg;P_=dome(A,V)-n*.014;idx=np.arange(A.size).reshape(A.shape);F_=np.concatenate([np.stack([idx[:-1,:-1].ravel(),idx[1:,:-1].ravel(),idx[1:,1:].ravel()],1),np.stack([idx[:-1,:-1].ravel(),idx[1:,1:].ravel(),idx[:-1,1:].ravel()],1)])
q=np.cross(P_.reshape(-1,3)[F_[900,1]]-P_.reshape(-1,3)[F_[900,0]],P_.reshape(-1,3)[F_[900,2]]-P_.reshape(-1,3)[F_[900,0]])@n.reshape(-1,3)[F_[900,0]]
W.append(surf.pack(P_.reshape(-1,3),n.reshape(-1,3),F_ if q>0 else F_[:,::-1],PAL[2],.45,0));W.append(surf.pack(P_.reshape(-1,3)-n.reshape(-1,3)*.004,-n.reshape(-1,3),F_[:,::-1] if q>0 else F_,PAL[2],.35,0))
aa=np.linspace(-np.pi,np.pi,121);o_=dome(aa,np.full(121,1.97));i_=o_*[.60,0,.60]+[0,-.30,0];PP=np.concatenate([o_,i_]);FF=np.concatenate([np.stack([np.arange(120),np.arange(1,121),np.arange(121,241)],1),np.stack([np.arange(1,121),np.arange(122,242),np.arange(121,241)],1)]);NN=np.tile([0,-1.,0],(242,1));qq=np.cross(PP[FF[0,1]]-PP[FF[0,0]],PP[FF[0,2]]-PP[FF[0,0]])[1];W.append(surf.pack(PP,NN,FF if qq<0 else FF[:,::-1],PAL[1],.40,0))
for k in range(36):
  a=(k+.5)*np.pi/18;b0=dome(np.array(a),np.array(1.95));W.append(tube(np.stack([b0+[0,-.010,0],b0*[.60,0,.60]+[0,-.312,0]]),.010,PAL[2 if k%3 else 3],6))
rng_=np.random.default_rng(4)
for side in(-1,1):
  for i in range(10):
    a0,a1=ed[i],ed[i+1];rows=[.03,.34,.62,.86,1.12,1.48,1.90] if i%2 else [.03,.24,.50,.76,1.0,1.30,1.66,1.95]
    if i==0:rows=[.02,.66,1.02,1.45,1.93]
    for k in range(len(rows)-1):
      x0,x1=(a0,a1) if side>0 else(-a1,-a0)
      c=PAL[5] if (i*3+k*5)%7==0 else PAL[1];c=tuple(np.array(c)*[*(np.ones(3)*rng_.uniform(.86,1.12)),1,1,1]);W+=panel(dome,x0,x1,rows[k],rows[k+1],c,lift=.012+.008*(i%2),gap=.0042,bev=.0075,na=6,nv=6,sg=sg)
    # gold spines between the plates, with a thin line of light on every other one
    if i:
      vv=np.linspace(.03,1.93,46);av=np.stack([np.full(46,a0*side),vv],1);W.append(tube(onsurf(dome,av,.016,sg),.0062,PAL[3]))
      if i%2==0:
        for off in(-.022,.022):W.append(tube(onsurf(dome,np.stack([np.full(40,a0*side+off),np.linspace(.12,1.6,40)],1),.023,sg),.0026,PAL[4],5))
for vv,r_,m in((.03,.014,3),(1.0,.006,3),(1.93,.011,3)):
  aa=np.linspace(-np.pi,np.pi,140);W.append(tube(onsurf(dome,np.stack([aa,np.full(140,vv)],1),.018,sg),r_,PAL[m]))
# circuit filigree over the breast: rings and branching traces of light around the core
CY=.10
def disc(ang,R):# point on the front of the dome, R from the core in world units
  x=R*np.sin(ang);y=CY+R*np.cos(ang);return x,y
from scipy.spatial import cKDTree
ga,gv=np.meshgrid(np.linspace(-1.2,1.2,400),np.linspace(.02,1.95,500),indexing='ij');gp=dome(ga,gv);gn=surf.nrm(dome,ga,gv)*sg;kt=cKDTree(gp[...,:2].reshape(-1,2))
def lay(xy,h=.026):
  _,i=kt.query(np.array(xy));return gp.reshape(-1,3)[i]*[0,0,1]+np.concatenate([np.array(xy),np.zeros((len(xy),1))],1)+gn.reshape(-1,3)[i]*h
def light(ang0,ang1,R,r_=.0026,n=40,m=4):W.append(tube(lay([disc(a,R) for a in np.linspace(ang0,ang1,n)]),r_,PAL[m],5))
light(.62,5.66,.27,.0030,60);light(.5,2.2,.33);light(-2.2,-.5,.33);light(.9,1.9,.41);light(-1.9,-.9,.41);light(1.2,2.0,.50,.0022);light(-2.0,-1.2,.50,.0022)
for k in range(22):
  a=rng_.uniform(.75,2.75)*(1 if k%2 else -1);R=rng_.choice([.27,.33,.41]);x,y=disc(a,R);pts=[(x,y)];dx,dy=np.sin(a),np.cos(a)-.6
  for _ in range(rng_.integers(3,6)):
    L_=rng_.uniform(.03,.10);d_=np.round(np.arctan2(dy,dx)/(np.pi/4))*(np.pi/4)+rng_.choice([0,0,np.pi/4,-np.pi/4]);pts+= [(pts[-1][0]+np.cos(d_)*L_*f,pts[-1][1]+np.sin(d_)*L_*f) for f in(.33,.66,1)]
  pts=[q for q in pts if q[1]>-.75 and abs(q[0])<.85];len(pts)>3 and W.append(tube(lay(pts),.0021,PAL[4],4))
W_=W
parts.append(join(W,'mantle'))
# collar: scrolled plates at the throat and the reactor
s=Sc((-.62,-.10,-.80),(.62,.62,.36),.0072)
s.add(s.tor((0,.50,.02),.255,.022,(-9,0,0)),3)
for k in range(5):# overlapping gorget leaves that curl at the ends
  a=.42+k*.44;x,z=np.sin(a)*.30,-np.cos(a)*.26+.02;s.add(smax(s.ell((x*1.10,.505,z*1.10),(.105,.030,.115),(0,np.degrees(-a),-16)),-s.ell((x*1.10,.485,z*1.10),(.105,.030,.115),(0,np.degrees(-a),-16)),.004),5 if k%2 else 1);s.add(s.cap((x*1.32,.500,z*1.32),(x*1.46,.545,z*1.46),.013,.002),3,.008)
s.add(s.tor((.215,.500,-.300),.040,.014,(90,-35,0)),5,.006);s.add(s.cap((.235,.515,-.29),(.42,.485,-.20),.020,.010),5,.012);s.add(s.cap((.225,.545,-.29),(.40,.515,-.19),.005,.003),3)
Zc=float(gp.reshape(-1,3)[kt.query([0,CY])[1]][2])-.045;print('core z',Zc);s.add(s.cyl((0,CY,Zc+.06),.150,.12,(90,0,0),.012),2);s.cut(s.cyl((0,CY,Zc-.02),.098,.10,(90,0,0),.006),2)
for R,r_,dz,m in((.148,.013,.0,3),(.122,.006,-.012,5),(.100,.009,-.006,3),(.172,.005,.03,3)):s.add(s.tor((0,CY,Zc+dz),R,r_,(90,0,0)),m)
for k in range(24):
  a=k*np.pi/12;s.add(s.cap((.112*np.sin(a),CY+.112*np.cos(a),Zc-.004),(.138*np.sin(a),CY+.138*np.cos(a),Zc-.004),.0042),3)
parts.append(s.mesh(15000,PAL,'collar',46))
# ---- gothic towers that stand behind the figure
def tower(name,h,w,seed,n):
  s=Sc((-w*2.6,-.02,-w*2.6),(w*2.6,h*1.42,w*2.6),max(.011,h/190));r=np.random.default_rng(seed)
  for q,hh in((1,1.0),(.70,1.12),(.44,1.24)):s.add(s.box((0,h*hh/2,0),(w*2*q,h*hh,w*2*q),None,.006),1)
  s.add(s.cap((0,h*1.2,0),(0,h*1.40,0),w*.20,.004),3)
  for x,z,hh,ww in((1.0,1.0,.86,.24),(1.0,-1.0,.92,.24),(1.45,0,.62,.26),(0,1.45,.66,.26),(0,-1.45,.58,.26),(.98,.0,.98,.18)):
    s.add(s.box((x*w,h*hh/2,z*w),(ww*w*2,h*hh,ww*w*2),None,.004),2);s.add(s.cap((x*w,h*hh,z*w),(x*w,h*(hh+.14),z*w),ww*w*.6,.003),5)
  for k in range(int(h*1.2/.19)):s.plate(np.abs(s.Y-.12-k*.19)-.008,.010,5,.003)
  s.groove(np.abs(np.abs(s.X)-w*.5),.005,.012,2,None);s.groove(np.abs(np.abs(s.Z)-w*.5),.005,.012,2,None)
  for k in range(12):
    y=h*(.15+.75*r.random());x=(r.random()*.8+.1)*w;s.inlay(np.maximum(np.maximum(np.abs(s.X-x)-.006,np.abs(s.Y-y)-.035*(.5+r.random())),s.Z),4,.012)
  parts.append(s.mesh(n,PAL,name))
tower('towerA',1.75,.062,3,5000);tower('towerB',1.15,.050,5,3600)
# hanging inner folds, seen under the hem and through the cloud
fold=lambda a,v:np.stack([np.sin(a)*(1.02-.20*v+.040*np.sin(a*11)*v)*1.0,-.36-.62*v-.10*np.abs(np.sin(a*5.5))*v,-np.cos(a)*(.50-.05*v+.035*np.sin(a*11+1)*v)+.02],-1)
A,V=np.meshgrid(np.linspace(-np.pi,np.pi,181),np.linspace(-.3,1,14),indexing='ij');n=surf.nrm(fold,A,V);n*=np.sign((n*np.stack([np.sin(A),0*A,-np.cos(A)],-1)).sum(-1,keepdims=True));PP=fold(A,V).reshape(-1,3);idx=np.arange(A.size).reshape(A.shape);FF=np.concatenate([np.stack([idx[:-1,:-1].ravel(),idx[1:,:-1].ravel(),idx[1:,1:].ravel()],1),np.stack([idx[:-1,:-1].ravel(),idx[1:,1:].ravel(),idx[:-1,1:].ravel()],1)]);n=n.reshape(-1,3)
q=np.cross(PP[FF[900,1]]-PP[FF[900,0]],PP[FF[900,2]]-PP[FF[900,0]])@n[FF[900,0]];FF=FF if q>0 else FF[:,::-1]
R=[surf.pack(PP,n,FF,PAL[2],(.9-.5*V.clip(0)).ravel(),0),surf.pack(PP,-n,FF[:,::-1],PAL[2],.25,0)]
for k in range(-6,7):a=k*.26;R.append(tube(np.array([fold(np.array(a),np.array(v)) for v in np.linspace(-.2,1,20)])+[0,0,-.008],.0045,PAL[3 if k%2 else 4],5))
parts.append(join(R,'robe'))
def limb(name,n,fn,lo,hi,v=.0058):
  s=Sc(lo,hi,v,sym=False);fn(s);p=s.mesh(n,PAL,name+'R');parts.append(p);parts.append(mirror(p,name+'L'))
def fo(s):
  s.add(s.ell((0,0,0),(.066,.066,.066)),2);s.add(s.cap((0,-.02,0),(0,-.25,0),.054,.042),2,.02);b=s.d.copy();s.plate(np.maximum(np.abs(s.Y+.135)-.095,-1),.016,1,.008,b);s.plate(np.abs(s.Y+.05)-.012,.024,3,.005,b);s.plate(np.abs(s.Y+.225)-.010,.022,3,.005,b)
  s.add(s.poly([(.04,.05),(.075,.03),(.12,.13),(.08,-.10),(.04,-.14)],'x',.0,.014,.004),5);s.inlay(np.maximum(np.maximum(np.abs(s.X)-.006,np.abs(s.Y+.135)-.06),s.Z),4,.012)
limb('fore',3400,fo,(-.14,-.32,-.15),(.14,.18,.18))
# gun held in the hand, muzzle along -z; and the fist round it
s=Sc((-.17,-.17,-.80),(.17,.19,.16),.0062);s.add(s.box((0,-.03,.02),(.10,.13,.12),None,.03),2)
s.add(s.poly([(-.50,-.06),(-.52,.04),(-.40,.105),(-.06,.115),(.06,.05),(.05,-.05),(-.08,-.10),(-.42,-.09)],'x',0,.105,.02),1);b=s.d.copy();s.plate(s.poly([(-.42,-.05),(-.40,.07),(-.10,.08),(-.08,-.05)],'x',.1,.05,.005),.016,5,.006,b);s.inlay(s.poly([(-.38,.0),(-.38,.018),(-.13,.018),(-.13,.0)],'x',.1,.08,.001),4,.012)
s.add(s.cyl((0,.01,-.58),.070,.22,(90,0,0),.01),2)
for z in (-.52,-.60,-.68):s.add(s.tor((0,.01,z),.074,.012,(90,0,0)),3)
s.cut(s.cyl((0,.01,-.70),.048,.2,(90,0,0),.004),6);s.add(s.poly([(-.30,.11),(-.12,.11),(.02,.19),(-.10,.10)],'x',0,.012,.004),3)
parts.append(s.mesh(5000,PAL,'gun'))
save('bosses/omega.bin',[{k:v for k,v in p.items() if k!='mt'} for p in parts])
