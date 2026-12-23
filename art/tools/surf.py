import numpy as np,cv2,io,sys
from PIL import Image
N=1024;rs=np.random.default_rng
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def G(a,s):
  p=int(min(N//2,s*3+2));w=np.pad(a.astype('f4'),p,mode='wrap');return cv2.GaussianBlur(w,(0,0),s)[p:-p,p:-p]
def fb(c,seed,o=5,ax=(1,1)):
  s=np.zeros((N,N),'f4');a=.5
  for k in range(o):
    ny,nx=max(1,int(c*2**k*ax[0])),max(1,int(c*2**k*ax[1]))
    if max(nx,ny)>N//2:break
    g=rs(seed+k*13).random((ny,nx)).astype('f4');g=np.pad(g,2,mode='wrap');sx,sy=N/nx,N/ny
    X,Y=np.meshgrid((np.arange(N)+.5)/sx+1.5,(np.arange(N)+.5)/sy+1.5);s+=a*cv2.remap(g,X.astype('f4'),Y.astype('f4'),cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP);a*=.55
  s-=s.min();return s/s.max()
yy,xx=np.mgrid[0:N,0:N]/N
def rdist(x0,y0,x1,y1):return np.minimum(np.minimum(xx-x0,x1-xx),np.minimum(yy-y0,y1-yy))
def cracks(seed,n,l=260,w=1):
  m=np.zeros((N*3,N*3),'u1');r=rs(seed)
  for _ in range(n):
    x,y=r.uniform(N,2*N,2);a=r.uniform(0,6.3)
    for k in range(l//12):
      nx,ny=x+12*np.cos(a),y+12*np.sin(a);[cv2.line(m,(int(x+dx),int(y+dy)),(int(nx+dx),int(ny+dy)),255,w,cv2.LINE_AA) for dx in(-N,0,N) for dy in(-N,0,N)];x,y=nx,ny;a+=r.normal(0,.45)
      if r.random()<.06:a+=r.choice([-1,1])*.9
  return m[N:2*N,N:2*N]/255.
def out(name,H,col,rough,m,emit=None,nk=1,metalstr=0):
  # H in metres, m = metres per tile
  px=m/N;gx=(np.roll(H,-1,1)-np.roll(H,1,1))/2/px*nk;gy=(np.roll(H,-1,0)-np.roll(H,1,0))/2/px*nk;n=np.stack([-gx,gy,np.ones_like(gx)],2);n/=np.linalg.norm(n,axis=2,keepdims=True)
  ao=np.ones_like(H)
  for s,k in((3,60),(12,26),(40,9)):ao*=np.clip(1-np.maximum(0,G(H,s)-H)*k,.25,1)
  col=np.clip(col*(.45+.55*ao)[...,None],0,1);sv=lambda a,s,q:Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).resize((s,s),Image.LANCZOS).save(f'../fps-game/art/surf/{name}',quality=q,method=5)
  global nm;d=nm;sv(np.where(col<=.0031308,col*12.92,1.055*np.maximum(col,1e-6)**(1/2.4)-.055),1024,80)if 0 else None
  for t,a,s,q in(('c',np.where(col<=.0031308,col*12.92,1.055*np.maximum(col,1e-6)**(1/2.4)-.055),1024,80),('n',n*.5+.5,1024,82),('r',np.stack([ao,np.clip(rough,.05,1),ao*0],2),512,82)):Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).resize((s,s),Image.LANCZOS).save(f'../fps-game/art/surf/{name}_{t}.webp',quality=q,method=5)
  if emit is not None:Image.fromarray((np.clip(emit,0,1)*255+.5).astype('u1')).resize((512,512),Image.LANCZOS).save(f'../fps-game/art/surf/{name}_e.webp',quality=84,method=5)
nm=0
rgb=lambda v,t=(1,1,1):np.stack([v*t[0],v*t[1],v*t[2]],2)
import os;os.makedirs('../fps-game/art/surf',exist_ok=True)
A,B,C=fb(4,1),fb(24,2),fb(120,3,3)
def floor():
  H=np.zeros((N,N),'f4');v=np.zeros((N,N),'f4');r=rs(5);metal=np.zeros((N,N),'f4')
  cells=[(0,0,2,2),(2,0,1,1),(3,0,1,1),(2,1,2,1),(0,2,1,2),(1,2,2,2),(3,2,1,1),(3,3,1,1)]
  for i,(x,y,w,h) in enumerate(cells):
    d=rdist(x/4,y/4,(x+w)/4,(y+h)/4);k=sm(.002,.006,d);H+=k*.012*(d>0);v+=(d>0)*(r.uniform(.85,1.12))
    if i in(1,7):
      g=(d>.03);bars=(np.sin(xx*N*2*np.pi/18)>-.2);metal=np.maximum(metal,g*1.);H-=g*(.004+.014*(~bars))
    elif w*h>1:
      dd=np.abs(d-.022);H-=.0025*np.exp(-(dd/.0014)**2)*(d>0)
      for bx in(x/4+.035,(x+w)/4-.035):
        for by in(y/4+.035,(y+h)/4-.035):q=np.hypot(xx-bx,yy-by);H-=.004*sm(.0065,.005,q);metal=np.maximum(metal,sm(.0065,.005,q)*.7)
  cr=cracks(8,5);H+=.0012*(B-.5)+.0006*(C-.5)-.004*G(cr,.8);st=sm(.52,.8,A*.7+B*.3);wet=sm(.55,.68,fb(3,77,4))
  v=.23*v*(.80+.34*A)*(.9+.2*C)*(1-.45*G(cr,1.2))*(1-.35*st);v=v*(1-metal*.45);v*=1-.32*wet;ro=.86-.1*C-.25*metal;ro=ro*(1-wet)+.36*wet
  out('floor',H,rgb(v,(1.0,.985,.955)),ro,6)
def road():
  ag=fb(200,31,2);H=.0022*(ag-.5)+.004*(A-.5);cr=cracks(12,7,320,2);cr2=cracks(15,26,70,1);H-=.006*G(cr,1)+.003*G(cr2,.7);patch=sm(0,.004,rdist(.58,.12,.86,.40));H+=.004*patch
  v=.082*(.65+.75*ag)*(.75+.5*A);v=v*(1-.55*G(cr,1.5))*(1-.35*G(cr2,1))*(1-.28*patch);tar=G(cr,2.5);wet=sm(.60,.72,fb(3,41,4))*(1-.5*patch);v*=1-.35*wet
  ro=.93-.15*ag;ro=ro*(1-wet)+.30*wet;out('road',H,rgb(v,(1,1.0,1.02)),ro,8)
def wall():
  H=np.zeros((N,N),'f4');v=np.zeros((N,N),'f4');r=rs(9);dark=np.zeros((N,N),'f4');met=np.zeros((N,N),'f4')
  rows=[(0,.30),(.30,.36),(.36,.80),(.80,1)];
  for j,(a,b) in enumerate(rows):
    n=[2,1,3,4][j];off=[0,0,.0,.0][j]
    for i in range(n):
      d=rdist(i/n,a,(i+1)/n,b);k=sm(.0015,.0075,d);H+=k*(.030 if j!=1 else .012)*(d>0);v+=(d>0)*r.uniform(.88,1.1)
      if j==2 and i!=1:
        q=rdist(i/n+.05,a+.05,(i+1)/n-.05,b-.05);H-=.016*sm(0,.006,q);
        for s in range(3):z=rdist(i/n+.09,a+.10+s*.085,(i+1)/n-.09,a+.145+s*.085);H+=.010*sm(0,.005,z)
      if j==2 and i==1:
        q=rdist(i/n+.05,a+.05,(i+1)/n-.05,b-.05);sl=np.abs(((yy-a)*34)%1-.5);H+=(q>0)*(-.026+.024*sm(.12,.34,sl));dark=np.maximum(dark,sm(0,.004,q));
      if j==0:
        for bx in(i/n+.06,(i+1)/n-.06):
          for by in(a+.06,b-.06):q=np.hypot(xx-bx,yy-by);H-=.018*sm(.012,.009,q)
      if j==3:
        for bx in(i/n+.025,(i+1)/n-.025):q=np.hypot(xx-bx,yy-(a+b)/2);H+=.006*sm(.008,.005,q)
    if j==1:met=np.maximum(met,sm(0,.004,np.minimum(yy-a,b-yy)))
  cr=cracks(21,4,160);H+=.0014*(B-.5)+.0008*(C-.5)-.004*G(cr,.8)
  streak=fb(3,60,5,(1,22));edge=G(np.maximum(0,G(H,5)-H),9);streak=sm(.45,.85,streak)*(.35+.65*sm(0,.004,np.roll(edge,14,0)))
  rim=np.clip((H-G(H,2.2))*170,0,1);v=.27*v*(.82+.30*A)*(.92+.16*C)*(1-.42*streak)*(1-.3*G(cr,1.2));v=v*(1-dark*.72)*(1-met*.35)+rim*.10;ro=.84-.12*C-.34*met-.16*dark+.08*streak
  out('wall',H,rgb(v,(1.0,.985,.96))*(1-streak[...,None]*np.array([.0,.06,.12])),ro,6)
def cover():
  H=np.zeros((N,N),'f4');fr=rdist(0,0,1,1);f=sm(.075,.068,fr);inner=1-f;cor=np.sin(xx*2*np.pi*11);H+=f*.05+inner*(.022*sm(-.45,.45,cor));band=sm(0,.004,rdist(-.1,.44,1.1,.56))*inner;H=H*(1-band)+band*.040
  for bx in(.035,.965):
    for by in np.linspace(.035,.965,7):q=np.hypot(xx-bx,yy-by);H+=.007*sm(.010,.006,q);q=np.hypot(yy-bx,xx-by);H+=.007*sm(.010,.006,q)
  for cx in(.0,.93):
    for cy in(.0,.93):z=rdist(cx,cy,cx+.07,cy+.07);H-=.02*sm(.015,.02,z)
  haz=(((xx+yy)*14)%1>.5)*band*(np.abs(xx-.5)>.22);ed=np.clip((H-G(H,2.6))*110,0,1);n2=fb(18,51);chip=sm(.62,.70,n2*.7+ed*.45+.12*A);rust=sm(.70,.84,n2*.6+fb(6,58)*.5)
  p=.36*(.85+.25*A)*(.94+.12*C);col=rgb(p);col=col*(1-haz[...,None]*.0);yel=np.array([.62,.36,.04]);col=np.where(haz[...,None]>.5,yel*(.8+.3*A[...,None]),col);blk=band*(1-(((xx+yy)*14)%1>.5))*(np.abs(xx-.5)>.22);col*=1-.86*blk[...,None]
  im=np.zeros((N,N),'u1');cv2.putText(im,'SLR-07',(362,536),cv2.FONT_HERSHEY_DUPLEX,2.1,255,7,cv2.LINE_AA);col=col*(1-.8*(im/255.*(1-.6*(n2>.6)))[...,None])
  col=col*(1-chip[...,None])+chip[...,None]*np.array([.17,.165,.16]);col=col*(1-.75*rust[...,None])+.75*rust[...,None]*np.array([.17,.075,.035]);strk=sm(.5,.9,fb(3,66,5,(1,26)));col*=(1-.28*strk)[...,None]
  H+=.0008*(C-.5)-.0015*chip;out('cover',H,col,.58+.25*rust+.1*strk-.16*chip,3)
def facade():
  H=np.zeros((N,N),'f4');e=np.zeros((N,N,3),'f4');col=np.zeros((N,N,3),'f4')+.12;ro=np.full((N,N),.6,'f4');r=rs(33);nx,ny=6,4
  for j in range(ny):
    for i in range(nx):
      x0,x1,y0,y1=i/nx,(i+1)/nx,j/ny,(j+1)/ny;d=rdist(x0+.010,y0+.040,x1-.010,y1-.012);g=sm(0,.003,d);H-=.09*g;u=np.clip((xx-x0)*nx,0,1);w=np.clip((yy-y0)*ny,0,1)
      col=col*(1-g[...,None])+g[...,None]*np.array([.020,.030,.040]);ro=ro*(1-g)+.10*g;lit=r.random()<.55
      if lit:
        warm=np.array([1.0,.72,.42]) if r.random()<.6 else np.array([.55,.82,1.0]);b=r.uniform(.35,1);ceil=np.exp(-((w-.28)/.10)**2)*(np.abs(((u*3)%1)-.5)<.32);room=.20+.45*np.exp(-((w-.2)/.45)**2)+1.1*ceil;desk=1-.8*sm(.66,.70,w)*(np.sin(u*17+r.uniform(0,6))>-.1);blind=1-.75*(w<r.uniform(0,.5))*(np.sin(w*190)>-.5) if r.random()<.4 else 1
        e+=(g*b*room*desk*blind)[...,None]*warm
  sp=sm(0,.003,.034-np.abs((yy*ny+.02*ny)%1/ny-.02));H+=.0008*(C-.5);v=.8+.3*A;col*=v[...,None];strip=(np.abs(((yy*ny)%1)-.055)<.018);col=np.where(strip[...,None],col*1.5,col)
  out('facade',H,col*1.15,ro,8,np.clip(e*.75,0,1))
def ruin():
  H=np.zeros((N,N),'f4');v=np.zeros((N,N),'f4');r=rs(41);ny=6
  for j in range(ny):
    x=r.uniform(0,.3);xs=[x]
    while xs[-1]<x+1-.2:xs.append(xs[-1]+r.uniform(.2,.42))
    xs[-1]=x+1
    for a,b in zip(xs[:-1],xs[1:]):
      wob=.010*(B-.5);ds=[np.minimum(np.minimum(xx+o-a,b-xx-o),np.minimum(yy-j/ny,(j+1)/ny-yy))+wob for o in(0,1)];d=np.maximum(*ds);H+=np.where(d>0,sm(0,.016,d)*(.05+r.uniform(-.012,.012)),0);v+=(d>0)*r.uniform(.78,1.15)
  er=fb(10,71);pit=sm(.60,.80,fb(40,73,4));H+=.022*(er-.5)+.004*(C-.5)-.010*pit;cr=cracks(44,8,200,2);H-=.012*G(cr,1.2);v=np.where(v==0,.6,v)
  c=.30*v*(.68+.55*er)*(.9+.2*C)*(1-.35*pit)*(1-.5*G(cr,1.6));out('ruin',H,rgb(c,(1.05,.97,.84)),.93-.08*C,4)
for f in(floor,road,wall,cover,facade,ruin):f()
