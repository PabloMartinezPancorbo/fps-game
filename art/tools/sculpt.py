# Chart-based armour sculptor: plates are 2D shapes on an unwrapped limb, lifted off the scanned body.
import numpy as np, cv2
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates
rng=np.random.default_rng(7)
def nz(h,w,cell,seed):
  r=np.random.default_rng(seed);g=r.random((max(2,h//cell+2),max(2,w//cell+2))).astype('f4');return cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC)
def fbm(h,w,c,seed,o=4):
  s=np.zeros((h,w),'f4');a=.5
  for k in range(o):
    s+=a*nz(h,w,max(1,c>>k),seed+k);a*=.5
  return (s-s.min())/(np.ptp(s)+1e-6)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
class Chart:
  """u: angle 0..1 (0.5 = front), v: 0 top .. 1 bottom along the axis."""
  def __init__(s,name,W,H,top,bot,front,bone,seed):
    s.name,s.W,s.Hh=name,W,H;s.top,s.bot=np.array(top,float),np.array(bot,float);s.bone=bone;s.seed=seed
    U=s.top-s.bot;s.L=np.linalg.norm(U);U/=s.L;F=np.array(front,float);F-=U*(F@U);F/=np.linalg.norm(F);s.U,s.F,s.R=U,F,np.cross(U,F)
    s.H=np.full((H,W),-.02,'f4');s.D=np.zeros((H,W),'f4');s.P=np.zeros((H,W),'f4');s.E=np.zeros((H,W),'f4');s.G=np.zeros((H,W),'f4');s.K=np.zeros((H,W),'f4')
  def radius_from(s,pts,blur=9,floor=.02):
    q=pts-s.bot;t=1-q@s.U/s.L;a=np.arctan2(q@s.R,q@s.F)/(2*np.pi)+.5;r=np.hypot(q@s.R,q@s.F);k=(t>-.05)&(t<1.05)
    w,h=96,64;g=np.zeros((h,w));i=np.clip((t[k]*h).astype(int),0,h-1);j=(a[k]*w).astype(int)%w;np.maximum.at(g,(i,j),r[k])
    m=g>0;g3=np.tile(g,(1,3));m3=np.tile(m,(1,3));idx=distance_transform_edt(~m3,return_distances=False,return_indices=True);g=g3[tuple(idx)]
    g=gaussian_filter(g,(blur/4,blur/4),mode=('nearest','wrap'))[:,w:2*w];g=np.tile(g,(1,3));s.r=cv2.resize(g.astype('f4'),(s.W*3,s.Hh),interpolation=cv2.INTER_CUBIC)[:,s.W:2*s.W];s.r=np.maximum(s.r,floor)
  def set_radius(s,fn):
    v,u=np.mgrid[0:s.Hh,0:s.W];s.r=fn((u/(s.W-1)-.5)*2*np.pi,v/(s.Hh-1)).astype('f4')
  # -- drawing
  def px(s):return .5*(2*np.pi*float(s.r.mean())/s.W+s.L/s.Hh)
  def poly(s,pts,mir=True,smooth=0):
    m=np.zeros((s.Hh,s.W*3),'u1')
    for sg in ((1,-1) if mir else (1,)):
      p=np.array([[(.5+sg*x)*s.W+s.W,y*s.Hh] for x,y in pts])
      for o in (-s.W,0,s.W):cv2.fillPoly(m,[np.round((p+[o,0])*16).astype('i4')],255,cv2.LINE_AA,4)
    m=m.astype('f4')/255
    if smooth:m=np.clip((cv2.GaussianBlur(m,(0,0),smooth)-.5)*smooth+.5,0,1)
    return m
  def dist(s,m):
    up=cv2.resize(m,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC);d=cv2.distanceTransform((up>.5).astype('u1'),cv2.DIST_L2,5);d=cv2.GaussianBlur(d,(0,0),2.2);d=cv2.resize(d,(m.shape[1],m.shape[0]),interpolation=cv2.INTER_AREA)*.5;return np.maximum(0,d-.45)[:,s.W:2*s.W]*s.px()
  def plate(s,pts,lift,bevel=.006,crown=0,paint=0,mir=True,smooth=4,groove=True):
    m=s.poly(pts,mir,smooth);d=s.dist(m);h=lift*sm(0,1,np.clip(d/bevel,0,1)**.8)+crown*sm(0,1,d/max(1e-6,d.max()))
    on=d>0;up=on&(h>s.H);s.H=np.where(up,h,s.H);inner=sm(bevel*.7,bevel*1.3,d);s.P=np.where(on,paint*inner,s.P);s.E=np.where(on,0,s.E);s.G=np.where(on,0,s.G);s.K=np.where(on,0,s.K)
    if groove:s.D-=.0007*np.exp(-((d-bevel*2.1)/.0011)**2)*on
    return m
  def panel(s,pts,h=.0012,paint=None,mir=True,smooth=2):
    d=s.dist(s.poly(pts,mir,smooth));k=sm(0,.0022,d);s.D+=h*k;s.D-=.0009*np.exp(-((d-.0004)/.0010)**2)*(d>0)
    if paint is not None:s.P=s.P*(1-k)+paint*k
  def dark(s,pts,h=-.003,mir=True,smooth=2):
    d=s.dist(s.poly(pts,mir,smooth));k=sm(0,.002,d);s.H+=h*k;s.K=np.maximum(s.K,k);s.P*=1-k
  def light(s,pts,mir=True,smooth=1,h=-.0015):
    d=s.dist(s.poly(pts,mir,smooth));k=sm(0,.0016,d);s.E=np.maximum(s.E,k);s.D+=h*k;s.P*=1-k
  def glass(s,pts,h=-.004,mir=True,smooth=5):
    d=s.dist(s.poly(pts,mir,smooth));k=sm(0,.004,d);s.H+=h*k;s.G=np.maximum(s.G,k);s.P*=1-k;s.D*=1-k
  def line(s,pts,w=.0016,depth=.0011,mir=True):
    m=np.zeros((s.Hh,s.W*3),'u1')
    for sg in ((1,-1) if mir else (1,)):
      p=np.array([[(.5+sg*x)*s.W+s.W,y*s.Hh] for x,y in pts])
      for o in (-s.W,0,s.W):cv2.polylines(m,[np.round((p+[o,0])*16).astype('i4')],False,255,1,cv2.LINE_AA,4)
    d=cv2.distanceTransform((m<100).astype('u1'),cv2.DIST_L2,5)[:,s.W:2*s.W]*s.px();s.D-=depth*np.exp(-(d/w)**2)
  def bolts(s,pts,r=.0042,mir=True):
    for sg in ((1,-1) if mir else (1,)):
      for x,y in pts:
        vv,uu=np.mgrid[0:s.Hh,0:s.W];du=((uu/s.W-(.5+sg*x)+.5)%1-.5)*2*np.pi*float(s.r.mean());dv=(vv/s.Hh-y)*s.L;d=np.hypot(du,dv);s.D+=.0012*sm(r,r*.7,d)-.0012*np.exp(-((d-r*1.15)/.0008)**2)-.0009*(np.abs(du*.7+dv*.7)<.0007)*(d<r*.6);s.P*=1-sm(r*1.1,r*.9,d)
  def slots(s,x0,x1,y0,y1,n,mir=True):
    for k in range(n):
      a=y0+(y1-y0)*(k+.15)/n;b=y0+(y1-y0)*(k+.7)/n;s.dark([(x0,a),(x1,a),(x1,b),(x0,b)],-.0025,mir,0)
  # -- outputs
  def maps(s):
    W,H=s.W,s.Hh;px=s.px();s.D=s.D.astype('f4');F=(s.H+s.D).astype('f4');wrap=lambda a:np.concatenate([a[:,-32:],a,a[:,:32]],1);cut=lambda a:a[:,32:-32]
    B=lambda a,k:cut(cv2.GaussianBlur(wrap(a),(0,0),k));f=np.maximum(F,-.004)
    cur=(f-B(f,2.2))/px;cav=(B(f,7)-f);edge=np.clip(cur*1.7-.14,0,1);ao=np.clip(1-np.clip(cav*190,0,.75)-np.clip(-cur*1.2,0,.35),0.12,1)
    n1=fbm(H,W,64,s.seed);n2=fbm(H,W,14,s.seed+9);n3=nz(H,W,2,s.seed+3)
    wear=np.clip(edge*1.7*(.25+n2*1.3)-.12,0,1);chips=sm(.70,.76,n2*.6+n1*.4+edge*.22)*(s.P>.05)*.9;wear=np.maximum(wear,chips)
    scr=np.zeros((H,W),'u1');r=np.random.default_rng(s.seed)
    for _ in range(int(W*H/5200)):
      x,y=r.integers(0,W),r.integers(0,H);a=r.normal(.6,.6);l=r.integers(5,34);cv2.line(scr,(x,y),(int(x+l*np.cos(a)),int(y+l*np.sin(a))),int(r.integers(40,170)),1,cv2.LINE_AA)
    scr=scr/255.;paint=s.P*(1-wear);dirt=np.clip((1-ao)*1.0+n1*.35-.12,0,1)
    base=.17+.05*(n1-.5)+.035*(n3-.5);base=base*(1-s.K*.72);lum=base+(.60-base)*paint;lum+=(wear*.20+scr*.05)*(1-s.K);lum*=(.42+.58*ao)*(1-.42*dirt)
    g=s.G;lum=lum*(1-g)+.035*g;col=np.stack([lum*1.0,lum*.995,lum*.985],2)
    metal=np.clip(.86-paint*.62-dirt*.35-s.K*.5,0,1)*(1-g)+.1*g;rough=np.clip(.40+paint*.10+dirt*.33+.18*(n2-.5)-wear*.10-scr*.1+s.K*.2,.16,.95)*(1-g)+.07*g
    e=np.clip(s.E,0,1);col=col*(1-e[...,None])+.05*e[...,None];metal*=1-e
    fd=wrap((s.D+.00013*(n3-.5)*(1-g)).astype('f4'));gx=cut(cv2.Sobel(fd,cv2.CV_32F,1,0,ksize=3))/8/px;gy=cv2.Sobel(fd,cv2.CV_32F,0,1,ksize=3)[:,32:-32]/8/px
    N=np.stack([-gx,gy,np.ones_like(gx)],2);N/=np.linalg.norm(N,axis=2,keepdims=True)
    return dict(col=np.clip(col,0,1),paint=np.clip(paint,0,1),n=N*.5+.5,ao=ao,rough=rough,metal=metal,e=e)
  def grid(s,step=2):
    h=s.H[::step,::step];r=s.r[::step,::step];h=np.concatenate([h,h[:,:1]],1);r=np.concatenate([r,r[:,:1]],1);n,m=h.shape
    v,u=np.mgrid[0:n,0:m];a=(u/(m-1)-.5)*2*np.pi;t=v/(n-1);R=(r+h)[...,None]
    P=s.top-(t*s.L)[...,None]*s.U+R*(np.cos(a)[...,None]*s.F+np.sin(a)[...,None]*s.R)
    du=np.zeros_like(P);du[:,1:-1]=P[:,2:]-P[:,:-2];du[:,0]=du[:,-1]=P[:,1]-P[:,-2];dv=np.gradient(P,axis=0);N=np.cross(du,-dv);N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-12
    ix=np.arange(n*m).reshape(n,m);q=np.stack([ix[:-1,:-1],ix[1:,:-1],ix[1:,1:],ix[:-1,1:]],2).reshape(-1,4);keep=(h.ravel()[q]>getattr(s,'cull',-.006)).any(1);q=q[keep]
    return P.reshape(-1,3),N.reshape(-1,3),np.stack([u/(m-1),t],2).reshape(-1,2),np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
