from hbody import *
PALS={0:(.075,.082,.110,.66,.20,0),1:(.205,.222,.285,.52,.42,0),2:(.022,.024,.031,.60,.3,0),3:(.115,.122,.160,.46,.6,0),4:(1,.006,.030,.4,0,1),5:(.040,.030,.034,.7,.1,0),7:(.060,.012,.016,.9,0,0)}
PL={k+16*b:v for k,v in PALS.items() for b in range(len(BN))}
B0=gaussian_filter(body,2.4)
sh=JP['L_UpperArm'];el=JP['L_Forearm'];wr=JP['L_Hand'];hp=JP['L_Thigh'];kn=JP['L_Calf'];an=JP['L_Foot']
G=lambda v,c,w:np.exp(-((v-c)/w)**2)
# lean, athletic shape under the plates
slim=.016-.004*G(Y,1.38,.10)+.016*G(Y,1.08,.11)*(X<.22)+.006*(Y<.9)
slim*=1-((X-.50)/.05).clip(0,1);b=B0+slim;yy,oo,zz,L=frame(sh,el,(.7,.66,0));b-=.010*G(yy,.14,.06)*G(np.sqrt(oo**2+zz**2),.03,.06);yt,ot,zt,Lt=frame(hp,kn,(.2,0,1));b-=.012*G(yt,.16,.11)*(X>.03)*(Y<.88);yc,oc,zc,Lc=frame(kn,an,(0,0,-1));b-=.012*G(yc,.11,.06)*(oc>0)*(Y<.5)
b=np.maximum(b,Y-1.515).astype('f4');BODY[0]=b
# base suit, tagged to the nearest bones
s.d=np.full(b.shape,.5,'f4')
tag=np.full(b.shape,BN.index('Spine1'),int);tag=np.where(Y>1.20,BN.index('Spine2'),tag);tag=np.where(Y<1.0,BN.index('Pelvis'),tag);tag=np.where((Y>1.49)&(X<.1),BN.index('Neck'),tag)
arm_=(yy>-.01)&(X>.17)&(Y>.95-.0)|((X>.40));tag=np.where(arm_,BN.index('UpperArm'),tag);ye,oe,ze,Le=frame(el,wr,(.65,.62,-.35));tag=np.where((ye>0)&(X>.33),BN.index('Forearm'),tag);yh,oh,zh,Lh=frame(wr,JP['L_Finger2'],(.62,.35,-.7));tag=np.where((yh>0)&(X>.5),BN.index('near'),tag)
leg=(Y<.87-.35*X.clip(0,.25))&(X<.36)&~arm_;tag=np.where(leg&(yt>0),BN.index('Thigh'),tag);tag=np.where(leg&(yc>0),BN.index('Calf'),tag);tag=np.where(leg&(Y<.115),BN.index('Foot'),tag)
s.add(b,0);s.m=np.where(b<.02,0+16*tag,s.m).astype('u1')
SK=s.m.copy()
# muscle and seam lines
for ln,on in((X,np.maximum(np.abs(Y-1.16)-.11,-Z)),(Y-1.155-.35*X,np.maximum(X-.10,-Z)),(Y-1.10-.30*X,np.maximum(X-.095,-Z)),(Y-1.055-.2*X,np.maximum(X-.085,-Z))):s.groove(ln,.0030,.008,None,on)
s.groove(X-.115-.25*(1.2-Y),.0030,.007,None,np.maximum(np.abs(Y-1.11)-.10,-Z+.02));s.groove(np.arctan2(zt,ot)*.08-.05-.12*(yt-.2),.0028,.007,None,np.maximum(np.abs(yt-.18)-.13,-ot))
# cuirass: two sculpted pectoral plates meeting in a keel, gorget, back plates
plate(np.maximum(P2([(-.01,1.195),(.055,1.205),(.125,1.27),(.178,1.33),(.182,1.40),(.13,1.462),(.05,1.475),(-.01,1.45)],X,Y),-Z),.020,1,'Spine2',.012);c=np.minimum(s.d,b)
plate(np.maximum(P2([(.018,1.285),(.075,1.262),(.150,1.315),(.158,1.385),(.115,1.432),(.022,1.42)],X,Y),-Z),.033,1,'Spine2',.012);plate(np.maximum(P2([(-.01,1.21),(.03,1.225),(.012,1.33),(.024,1.44),(-.01,1.47)],X,Y),-Z),.030,3,'Spine2',.008)
s.inlay(np.maximum(P2([(.060,1.352),(.080,1.334),(.122,1.350),(.138,1.374),(.112,1.374),(.078,1.366)],X,Y),-Z),4+T('Spine2'),.012)
plate(np.maximum(P2([(-.01,1.16),(.11,1.18),(.175,1.30),(.17,1.42),(.10,1.475),(-.01,1.48)],X,Y),Z+.02),.018,1,'Spine2',.010)
for k in range(6):s.add(s.box((0,1.42-k*.055,-.118-.006*np.sin(k)),(.040,.038,.040),(-14,0,0),.008),3+T('Spine2' if k<4 else 'Spine1'))
for k in range(3):plate(np.maximum(np.maximum(np.abs(Y-1.165+k*.052+.55*(X-.10))-.016,np.abs(X-.105)-.035),-9),.010,1,'Spine1',.004)
s.add(smax(np.abs(np.sqrt((X/.078)**2+((Z+.006)/.074)**2)-1)*.075-.010,np.abs(Y-1.505-.12*Z)-.030,.006),1+T('Spine2'))
# shoulders: smooth swept caps with a raised rear edge
def cap3(c,rad,cut,t,m,bone,r=(0,0,0)):
  q=s.P(c,r);k=np.sqrt((q[0]/rad[0])**2+(q[1]/rad[1])**2+(q[2]/rad[2])**2);d=(k-1)*min(rad);s.add(smax(np.abs(d+t*.5)-t*.5,cut,.006),m+T(bone))
def shell(c,rad,cut,t,m,bone,r=(0,0,0),pw=2.8):
  q=s.P(c,r);k=(np.abs(q[0]/rad[0])**pw+np.abs(q[1]/rad[1])**pw+np.abs(q[2]/rad[2])**pw)**(1/pw);d=(k-1)*min(rad);s.add(smax(np.abs(d+t*.5)-t*.5,cut(q),.005),m+T(bone))
c0=sh+np.array([.020,.012,0])
shell(c0,(.098,.074,.094),lambda q:np.maximum(-.030-q[1],-.075-q[0]),.014,1,'Clavicle',(0,0,-16))# main pad, flat on top
shell(c0+[.010,.012,0],(.104,.074,.100),lambda q:np.maximum(np.maximum(.020-q[1],-.060-q[0]),np.abs(q[2])-.060),.012,3,'Clavicle',(0,0,-16))# raised upper leaf
shell(c0+[.006,-.030,0],(.088,.082,.084),lambda q:np.maximum(-.045-q[1],np.maximum(q[1]-.02,-.02-q[0])),.012,1,'UpperArm',(0,0,-12))
s.add(s.poly([(.285,1.455),(.250,1.512),(.318,1.500),(.372,1.528),(.336,1.462)],'z',-.012,.052,.008),1+T('Clavicle'),.010)# swept outer point
s.add(s.poly([(.128,1.468),(.150,1.505),(.205,1.522),(.198,1.492),(.165,1.462)],'z',.02,.040,.008),3+T('Clavicle'),.006)# collar block
s.inlay(np.maximum(np.maximum(np.abs(yy-.050)-.011,np.abs(zz-.040)-.020),-oo+.02),4+T('Clavicle'),.010)
plate(np.maximum(np.abs(yy-.200)-.030,-oo-.015),.010,1,'UpperArm',.006)
# gauntlets
th=np.arctan2(ze,oe);plate(P2([(.020,-1.7),(.045,1.7),(.200,1.5),(.232,.6),(.236,-.6),(.200,-1.5)],ye,th,.02)*.05,.012,1,'Forearm',.008);plate(P2([(.030,-.7),(.012,.2),(.055,.85),(.165,.50),(.200,.0),(.165,-.50)],ye,th)*.05,.022,1,'Forearm',.007);s.add(s.cap(tuple(el+(wr-el)*.14+np.array([.034,.036,-.026])),tuple(el-(wr-el)*.14+np.array([.050,.055,-.045])),.018,.004),3+T('Forearm'),.010)
s.inlay(np.maximum(np.abs(ye-.115)-.040,np.abs(th-.75)*.045-.0060),4+T('Forearm'),.009);plate(np.abs(ye-.215)-.008,.017,3,'Forearm',.004)
plate(np.maximum(P2([(.004,-.028),(.004,.028),(Lh*.95,.034),(Lh*.95,-.034)],yh,zh),-oh),.008,1,'Hand',.004)
# belt, hip plates, faulds
plate(np.maximum(np.abs(Y-.985-.06*np.abs(X))-.017,X-.30),.016,3,'Pelvis',.006);s.add(s.poly([(0,1.02),(.045,1.0),(.035,.955),(0,.925),(-.045,.955),(-.045,1.0)],'z',.120,.018,.006),1+T('Pelvis'));s.add(s.ell((0,.975,.140),(.014,.018,.010)),4+T('Pelvis'))
s.add(smax(P2([(-.01,.965),(.055,.955),(.070,.86),(.048,.74),(0,.665),(-.01,.665)],X,Y),np.abs(Z-.128-.10*(.95-Y).clip(0,.4))-.007,.004),1+T('Pelvis'));s.add(smax(P2([(-.01,.945),(.030,.94),(.040,.86),(.026,.76),(0,.71),(-.01,.71)],X,Y),np.abs(Z-.137-.10*(.95-Y).clip(0,.4))-.007,.004),3+T('Pelvis'))
plate(np.maximum(P2([(-.075,.965),(.070,.965),(.085,.86),(.040,.76),(-.02,.74),(-.075,.84)],Z,Y),np.maximum(.10-X,X-.30)),.024,1,'Pelvis',.008)
# thighs, knees, greaves, pointed boots
th=np.arctan2(zt,ot);plate(P2([(.105,-.55),(.085,.25),(.120,.95),(.235,.85),(.300,.25),(.285,-.25),(.20,-.75)],yt,th)*.08,.015,1,'Thigh',.009);s.inlay(np.maximum(np.abs(yt-.20)-.055,np.abs(th-.60)*.08-.0055),4+T('Thigh'),.009)
thc=np.arctan2(zc,-oc);s.add(s.poly([(.045,.565),(.095,.60),(.128,.665),(.105,.56),(.108,.49),(.075,.43),(.040,.45)],'x',kn[0],.040,.012),1+T('Calf'),.012);plate(P2([(.055,-.95),(.030,0),(.055,.95),(.20,1.15),(.330,.75),(.365,0),(.330,-.75),(.20,-1.15)],yc,thc)*.06,.014,1,'Calf',.009)
s.add(s.poly([(.035,.44),(.078,.45),(.070,.16),(.045,.14)],'x',kn[0]+.005,.008,.004),3+T('Calf'),.006);s.inlay(np.maximum(np.abs(yc-.20)-.070,np.abs(thc-.50)*.055-.0055),4+T('Calf'),.009)
plate(np.maximum(P2([(-.06,.0),(-.05,.075),(.03,.105),(.11,.062),(.175,.015),(.175,0)],Z-an[2],Y),-9),.010,1,'Foot',.008);s.add(s.cap((an[0]+.01,.030,an[2]+.13),(an[0]+.012,.020,an[2]+.235),.030,.006),1+T('Foot'),.02)
arm=s.mesh(46000,PL,'body',50);import comp;comp.drop(arm);rig_skin(arm)
# ---- head: polished dome, tapering faceless mask, slanted eyes, two long ears
h=Sc((-.34,1.44,-.22),(.34,1.90,.24),.0036);h.lit=(4,)
h.add(h.ell((0,1.700,-.004),(.082,.112,.104)),1);h.add(h.ell((0,1.632,.034),(.055,.088,.066)),1,.045);h.add(h.cap((0,1.60,.050),(0,1.552,.058),.034,.013),1,.035);h.add(h.cap((0,1.60,-.012),(0,1.485,-.020),.054,.058),2,.03)
q=h.d.copy();h.plate(np.maximum(h.poly([(.0,1.672),(.030,1.676),(.080,1.712),(.082,1.80),(0,1.835),(-.02,1.835),(-.02,1.672)],'z',.06,.12,.004),-1),.006,1,.006,q);h.plate(np.maximum(np.abs(h.X)-.007,np.maximum(1.69-h.Y,-h.Z-.02)),.012,3,.004,q);h.groove(h.Y-1.612-.55*h.X,.0016,.004,2,np.maximum(h.X-.055,-h.Z));h.groove(h.X-.030-.2*(h.Y-1.6),.0016,.004,2,np.maximum(np.abs(h.Y-1.60)-.035,-h.Z))
e=h.poly([(.012,1.640),(.026,1.638),(.062,1.672),(.070,1.697),(.046,1.690),(.022,1.664)],'z',.09,.06,.002);h.cut(np.maximum(e,-(q+.010)),2);h.add(np.maximum(e+.0022,q+.0045),4)
h.add(h.cap((.074,1.690,-.012),(.150,1.722,-.052),.024,.017),1,.018);h.add(h.cap((.150,1.722,-.052),(.262,1.792,-.104),.017,.0025),1,.010);h.cut(h.cap((.088,1.698,.012),(.200,1.752,-.052),.011,.003),2,.004);h.add(h.cap((.080,1.684,-.02),(.118,1.688,-.06),.020,.006),3,.01)
for k in range(4):h.add(h.tor((0,1.545-.018*k,-.018),.056,.0042),3)
hd=h.mesh(15000,PALS,'head',50);n=len(hd['P']);hd['J']=np.zeros((n,4),int);hd['W']=np.zeros((n,4),int);low=hd['P'][:,1]<1.56;hd['J'][:,0]=np.where(low,J.index('Bip01_Neck'),J.index('Bip01_Head'));hd['W'][:,0]=255
import b_hilt
save('bosses/reaper.bin',[arm,hd,b_hilt.sith()])
