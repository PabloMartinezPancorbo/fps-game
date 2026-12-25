# the hero's sidearm and sword hilt, after the menu artwork
from sdfkit import *
P={1:(.27,.262,.25,.46,.55,0),2:(.030,.032,.036,.60,.35,0),3:(.13,.135,.15,.36,.82,0),4:(1,.23,.025,.4,0,1),5:(.17,.168,.165,.50,.5,0),6:(.10,.62,1,.4,0,1)}
def oct_(s,w,h,c,x0=0,y0=0):# octagonal profile distance in xy
  x=np.abs(s.X-x0)-w;y=np.abs(s.Y-y0)-h;return np.maximum(np.maximum(x,y),(x+y+c)*.7071)
s=Sc((-.062,-.185,-.42),(.062,.10,.085),.00165);s.lit=(4,6);Z,Y,X=s.Z,s.Y,s.X
zz=lambda a,b:np.abs(Z-(a+b)/2)-abs(b-a)/2
# receiver and stepped top blocks
s.add(smax(oct_(s,.034,.040,.022,0,.012),zz(-.34,.060),.004),1)
for a,b,w,h,c,y,m in((-.385,-.300,.043,.056,.030,.014,1),(-.292,-.215,.038,.048,.024,.014,5),(-.205,-.120,.0365,.045,.022,.013,1),(-.110,-.045,.040,.050,.024,.014,5),(-.036,.066,.037,.046,.022,.012,1)):s.add(smax(oct_(s,w,h,c,0,y),zz(a,b),.0035),m)
for a in(-.296,-.210,-.115,-.040):s.groove(Z-a,.0022,.006,2)
# top rail with cut slots
s.add(s.box((0,.060,-.190),(.030,.022,.25),None,.004,.004),3)
for k in range(9):s.cut(s.box((0,.068,-.300+k*.027),(.040,.014,.010),None,.002),2)
s.add(s.box((0,.072,-.335),(.012,.018,.030),None,.003,.003),1);s.add(s.box((0,.072,.030),(.034,.020,.035),None,.003,.005),5);s.cut(s.box((0,.080,.030),(.010,.02,.06),None,.001),2)
# muzzle: deep octagonal mouth, hot at the bottom of the bore
s.cut(smax(oct_(s,.032,.043,.022,0,.014),zz(-.44,-.335),.002),2);s.add(smax(np.maximum(oct_(s,.036,.047,.024,0,.014),-oct_(s,.0315,.0425,.022,0,.014)),zz(-.392,-.378),.002),3)
s.add(s.tor((0,.014,-.350),.017,.005,(90,0,0)),3);s.cut(s.cyl((0,.014,-.33),.0135,.05,(90,0,0),.001),2);s.inlay(np.maximum(np.sqrt(X**2+(Y-.014)**2)-.0125,np.abs(Z+.310)-.010),4,.006)
# lower frame, side cells, under-barrel block
s.add(s.box((0,-.036,-.150),(.052,.040,.270),None,.004,.007),5);s.add(s.box((0,-.062,-.215),(.050,.058,.115),None,.004,.009),1);s.add(s.box((0,-.052,-.300),(.044,.044,.075),None,.004,.009),3);s.cut(s.box((0,-.052,-.342),(.026,.020,.03),None,.003),2)
for k in range(5):s.groove(Z+.250-k*.016,.0022,.005,2,np.maximum(np.abs(Y+.062)-.017,.018-X))
s.inlay(np.maximum(np.abs(Y+.026)-.0052,zz(-.262,-.165)),4,.006);s.inlay(np.maximum(np.maximum(np.abs(Y-.004)-.006,zz(-.082,-.066)),-9),4,.003)
for z in(-.365,-.315,-.275,-.150,-.080,.010,.045):s.cut(s.cyl((.040,.034,z),.0030,.02,(0,0,90),.001),2);s.cut(s.cyl((.042,-.012,z),.0026,.02,(0,0,90),.001),2)
for a,b in((-.285,-.225),(-.198,-.130)):s.plate(np.maximum(np.abs(Y-.018)-.013,np.maximum(zz(a,b),.02-X)),.0032,1,.0016)
for k in range(3):s.groove(Z+.190-k*.013,.0016,.004,2,np.maximum(np.abs(Y-.020)-.007,.02-X))
# trigger, guard, raked grip with a flared butt
s.add(s.box((0,-.045,-.022),(.040,.030,.11),None,.004,.006),5);g=smax(s.box((0,-.105,.022),(.038,.125,.052),(-9,0,0),.012),-9*np.ones_like(X),.001);s.add(g,2,.006)
for k in range(7):s.groove((Y+.075+k*.012)+.15*(Z-.02),.0013,.0025,2,np.maximum(.012-X,np.maximum(np.abs(Y+.11)-.045,-(g+.004))))
s.add(s.box((0,-.170,.032),(.044,.022,.062),(-9,0,0),.005,.005),1)
s.add(np.maximum(np.maximum(np.abs(np.sqrt((Z+.052)**2+((Y+.072)*1.1)**2)-.031)-.0045,np.abs(X)-.009),Y+.056),3);s.add(s.cap((0,-.058,-.045),(0,-.090,-.052),.0050,.0035),2)
gun=s.mesh(15000,P,'pistol',40)
# sword: ribbed grip, forked guard, emitter with side rails; blade leaves along +y
s=Sc((-.10,-.20,-.055),(.10,.30,.055),.0021);s.lit=(4,6);X,Y,Z=s.X,s.Y,s.Z
s.add(s.cyl((0,-.03,0),.0185,.24,None,.004),2)
for k in range(8):s.add(s.tor((0,-.115+k*.022,0),.0180,.0052),2 if k%2 else 3)
s.add(s.cyl((0,-.155,0),.0255,.034,None,.005),3);s.add(s.cyl((0,-.180,0),.0215,.022,None,.004),1);s.add(s.tor((0,-.138,0),.022,.005),3)
s.add(s.box((0,.092,0),(.060,.030,.050),None,.006,.010),1);s.add(s.poly([(-.01,.080),(.050,.082),(.088,.108),(.092,.142),(.078,.118),(.044,.110),(-.01,.112)],'z',0,.017,.005),3);s.add(s.cyl((0,.115,0),.034,.014,None,.004),3)
s.add(s.box((.024,.165,0),(.011,.100,.022),(0,0,3),.003,.003),1);s.add(s.box((0,.135,0),(.036,.04,.030),None,.004),2);s.inlay(np.maximum(np.abs(Y-.168)-.030,np.abs(Z)-.0042),6,.004);s.cut(s.box((0,.165,0),(.030,.08,.012),None,.002),2);s.add(s.box((0,.150,0),(.024,.030,.009),None,.002),6)
sw=s.mesh(6500,P,'hilt',42)
# flat, pointed blade with a bright fuller
L=1.18;ys=np.array([0,.06,.25,.5,.75,.95,1.0])*L+.15;ws=np.array([.021,.0225,.022,.021,.0195,.0165,.0]);ts=np.array([.007,.0072,.007,.0065,.006,.005,.0]);V=[];F_=[]
for y,w,t in zip(ys,ws,ts):V+=[[w,y,0],[0,y,t],[-w,y,0],[0,y,-t]]
V=np.array(V)
for i in range(len(ys)-1):
  for k in range(4):a=i*4+k;b=i*4+(k+1)%4;F_+=[[a,b,a+4],[b,b+4,a+4]]
import surf
Vn=[];Fn=[];Nn=[]
for f in F_:
  p=V[f];n=np.cross(p[1]-p[0],p[2]-p[0]);l=np.linalg.norm(n)
  if l<1e-10:continue
  n/=l;c=p.mean(0)*[1,0,1]
  if n@c<0:p=p[::-1];n=-n
  Fn.append([len(Vn),len(Vn)+1,len(Vn)+2]);Vn+=list(p);Nn+=[n]*3
blade=surf.pack(np.array(Vn),np.array(Nn),Fn,P[6],1,0);blade['n']='blade'
save('bosses/herogear.bin',[gun,sw,blade])
