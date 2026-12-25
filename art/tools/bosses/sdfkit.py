# Small signed-distance sculpting kit: build solids on a grid, mesh them, and bake shading data into vertices.
import numpy as np,json,struct
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates,gaussian_filter
import fast_simplification as fs
F='f4'
def rot(rx=0,ry=0,rz=0):
  a,b,c=np.radians([rx,ry,rz]);X=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]);Y=np.array([[np.cos(b),0,np.sin(b)],[0,1,0],[-np.sin(b),0,np.cos(b)]]);Z=np.array([[np.cos(c),-np.sin(c),0],[np.sin(c),np.cos(c),0],[0,0,1]]);return Y@X@Z
def smin(a,b,k):
  if k<=0:return np.minimum(a,b)
  h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k):return -smin(-a,-b,k)
L2=lambda *v:np.sqrt(sum(a*a for a in v))
class Sc:
  def __init__(s,lo,hi,vox,sym=True):
    s.vox=vox;s.sym=sym;lo=np.array(lo,'f8');hi=np.array(hi,'f8')
    if sym:lo[0]=-vox*2.5;hi[0]=hi[0]
    s.lo=lo;n=np.ceil((hi-lo)/vox).astype(int)+1;ax=[(lo[i]+vox*np.arange(n[i])).astype(F) for i in range(3)]
    s.X,s.Y,s.Z=np.meshgrid(*ax,indexing='ij')
    if sym:s.X=np.abs(s.X)
    s.d=np.full(s.X.shape,9,F);s.m=np.zeros(s.X.shape,'u1');s.g=s.gm=None;s.lit=(4,6)
  def P(s,pos=(0,0,0),r=None):
    x,y,z=s.X-pos[0],s.Y-pos[1],s.Z-pos[2]
    if r is None:return x,y,z
    R=rot(*r).T.astype(F);return tuple(R[i,0]*x+R[i,1]*y+R[i,2]*z for i in range(3))
  # primitives
  def box(s,pos,size,r=None,rd=.02,ch=0):
    x,y,z=s.P(pos,r);h=[v/2-rd for v in size];q=[np.abs(a)-b for a,b in zip((x,y,z),h)]
    d=L2(*[np.maximum(v,0) for v in q])+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-rd
    if ch:# chamfered long edges
      for a,b in ((0,1),(1,2),(0,2)):d=np.maximum(d,(q[a]+q[b]+2*rd+ch-2*rd)*.7071)
    return d
  def ell(s,pos,rad,r=None):
    x,y,z=s.P(pos,r);k0=L2(x/rad[0],y/rad[1],z/rad[2]);k1=L2(x/rad[0]**2,y/rad[1]**2,z/rad[2]**2)+1e-6;return k0*(k0-1)/k1
  def cap(s,a,b,r1,r2=None):
    r2=r1 if r2 is None else r2;a=np.array(a,'f8');b=np.array(b,'f8');v=b-a;x,y,z=s.P(a);t=np.clip((x*v[0]+y*v[1]+z*v[2])/max(v@v,1e-9),0,1);return L2(x-v[0]*t,y-v[1]*t,z-v[2]*t)-(r1+(r2-r1)*t)
  def cyl(s,pos,r,h,rr=None,rd=.01,r2=None):# axis y before rotation
    x,y,z=s.P(pos,rr);q=L2(x,z);R=r if r2 is None else r+(r2-r)*np.clip(y/h+.5,0,1);a=q-R+rd;b=np.abs(y)-h/2+rd;return L2(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-rd
  def tor(s,pos,R,r,rr=None,sq=1):
    x,y,z=s.P(pos,rr);return L2(L2(x,z)-R,y*sq)-r
  def poly(s,pts,axis,c,half,rd=.01,r=None,pos=(0,0,0)):# extrude a polygon; pts in the two other axes (cyclic order)
    p=s.P(pos,r);u,v,w={'x':(p[2],p[1],p[0]),'y':(p[0],p[2],p[1]),'z':(p[0],p[1],p[2])}[axis];pts=np.array(pts,'f8');n=len(pts);d=np.full(u.shape,1e9,F);sg=np.ones(u.shape,F)
    for i in range(n):
      a=pts[i];b=pts[i-1];e=b-a;wx=u-a[0];wy=v-a[1];t=np.clip((wx*e[0]+wy*e[1])/(e@e),0,1);bx=wx-e[0]*t;by=wy-e[1]*t;d=np.minimum(d,bx*bx+by*by)
      c1=v>=a[1];c2=v<b[1];c3=e[0]*wy>e[1]*wx;f=(c1&c2&c3)|(~c1&~c2&~c3);sg=np.where(f,-sg,sg)
    d=sg*np.sqrt(d)+rd;q=np.abs(w-c)-half+rd;return np.minimum(np.maximum(d,q),0)+L2(np.maximum(d,0),np.maximum(q,0))-rd
  # editing
  def add(s,d,m,k=0):
    s.m=np.where(d<s.d,m,s.m).astype('u1');s.d=smin(s.d,d,k).astype(F);return s
  def cut(s,d,m=None,k=0):
    n=smax(s.d,-d,k).astype(F)
    if m is not None:s.m=np.where(n>s.d+1e-4,m,s.m).astype('u1')
    s.d=n;return s
  def groove(s,line,w,dep,m=None,only=None):
    c=np.maximum(np.abs(line)-w,-(s.d+dep));
    if only is not None:c=np.maximum(c,only)
    return s.cut(c,m)
  def plate(s,region,t,m,bev=.012,base=None):# raised armour over the present surface
    b=s.d if base is None else base;return s.add(smax(b-t,region,bev),m)
  def paint(s,region,m):s.m=np.where(region<0,m,s.m).astype('u1');return s
  def inlay(s,region,m,dep=.02):
    """Recessed strip. Lit ones become separate solids, so their outlines stay clean after simplification."""
    d0=s.d;reg=np.broadcast_to(region,d0.shape)
    if m in s.lit:
      g=np.maximum(np.maximum(reg+s.vox*.25,d0+dep*.12),-(d0+dep*1.15+s.vox*1.2));s.g=g if s.g is None else np.minimum(s.g,g);s.gm=np.where(g<=s.g,m,s.gm).astype('u1') if s.gm is not None else np.full(d0.shape,m,'u1')
      s.d=np.maximum(d0,-np.maximum(reg,-(d0+dep*.55))).astype(F);return s
    s.d=np.maximum(d0,-np.maximum(reg,-(d0+dep))).astype(F);s.m=np.where(reg<s.vox*1.2,m,s.m).astype('u1');return s
  def mesh(s,target,pal,name,crease=38):
    if s.g is None or s.g.min()>=-1e-4:return s._mesh(target,pal,name,crease)
    a=s._mesh(target,pal,name,crease);d,m=s.d,s.m;s.d,s.m=s.g.astype(F),s.gm;b=s._mesh(max(300,int(target*.14)),pal,name+' lights',crease);s.d,s.m=d,m
    b['ao'][:]=1;b['cv'][:]=0;n=len(a['P']);o={k:np.concatenate([a[k],b[k]]) for k in('P','N','C','ao','cv','mi')};o['T']=np.concatenate([a['T'],b['T']+n]);o['n']=name;return o
  def _mesh(s,target,pal,name,crease=38):
    d=s.d;m=s.m;lo=s.lo.copy()
    if s.sym:
      i0=int(round(-s.lo[0]/s.vox-.5));a=d[i0+1:];mm=m[i0+1:]# first sample at +vox/2
      d=np.concatenate([a[::-1],a],0);m=np.concatenate([mm[::-1],mm],0);lo[0]=-(len(a)-.5)*s.vox
    d=np.pad(d,1,constant_values=1);m=np.pad(m,1,mode='edge');lo=lo-s.vox
    v,f,_,_=marching_cubes(d,0);v=v.astype('f4')
    if target and len(f)>target:
      f=f.astype('i4')
      for ag in (3,5,7,8,9,10):
        if len(f)<=target*1.08:break
        v,f=fs.simplify(v,f,1-target/len(f),agg=ag)
    f=f[:,::1]
    S=lambda A,p,o=1:map_coordinates(A,p.T,order=o,mode='nearest')
    g=np.stack([S(d,v+e)-S(d,v-e) for e in np.eye(3)*.9],1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9
    # face winding follows the gradient
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);
    if (fn*g[f[:,0]]).sum()<0:f=f[:,[0,2,1]]
    # crisp corners: each face keeps its own material, and corners that bend sharply get the face normal
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);ar=np.linalg.norm(fn,axis=1);ok=ar>1e-7;f=f[ok];fn=fn[ok]/ar[ok][:,None];ar=ar[ok]
    ce=v[f].mean(1);fm=S(m,ce-fn*.9,0).astype(int);q=v[f]*.72+ce[:,None]*.28;qf=q.reshape(-1,3)
    # normal seen from slightly inside the face; average over smooth neighbours only
    from scipy.sparse import coo_matrix
    F3=np.repeat(np.arange(len(f)),3);vi=f.ravel();Nn=np.zeros((len(vi),3),'f4');inc=coo_matrix((np.ones(len(vi)),(vi,F3)),shape=(len(v),len(f))).tocsr()
    ptr,ind=inc.indptr,inc.indices;cs=np.cos(np.radians(crease))
    for off in range(int(np.diff(ptr).max())):
      k=ptr[vi]+off;good=k<ptr[vi+1];o=ind[np.where(good,k,0)];dt=(fn[o]*fn[F3]).sum(1);w=np.where(good&(dt>cs),ar[o],0)[:,None];Nn+=(fn[o]*w).astype('f4')
    Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9
    key=np.concatenate([vi[:,None],np.round(Nn*24).astype(int),np.repeat(fm,3)[:,None]],1);_,u,iv=np.unique(key,axis=0,return_index=True,return_inverse=True);iv=iv.ravel()
    f=iv.reshape(-1,3);v2=v[vi[u]];g=Nn[u];mi=np.repeat(fm,3)[u];v=v2
    dv=d/s.vox;ao=1
    for h,w in ((2.,.5),(5.,.5),(11.,.45),(22.,.4)):ao=ao*(1-w*np.clip(1-S(dv,v+g*h)/h,0,1))
    sm=gaussian_filter(dv.astype('f4'),1.6);cv=S(sm,v)
    tab=np.array([pal.get(i,(.2,.2,.2,.5,.5,0)) for i in range(max(pal)+1)],'f4');C=tab[np.clip(mi,0,max(pal))]
    P=v*s.vox+lo;print(name,'tris',len(f),'verts',len(v),P.min(0).round(2),P.max(0).round(2));return dict(n=name,mi=mi,P=P.astype('f4'),N=g.astype('f4'),C=C,ao=ao.astype('f4'),cv=cv.astype('f4'),T=f.astype('i4'))
def mirror(p,name):
  q={k:(v.copy() if hasattr(v,'copy') else v) for k,v in p.items()};q['P'][:,0]*=-1;q['N'][:,0]*=-1;q['T']=q['T'][:,[0,2,1]];q['n']=name;return q
def save(path,parts,meta=None):
  buf=bytearray();H=[]
  def put(a,al=4):
    while len(buf)%al:buf.append(0)
    o=len(buf);buf.extend(a.tobytes());return o
  for p in parts:
    lo=p['P'].min(0);sz=np.maximum(p['P'].max(0)-lo,1e-6);n=len(p['P']);h={'n':p['n'],'v':n,'t':len(p['T']),'lo':[round(float(x),5) for x in lo],'sz':[round(float(x),5) for x in sz]}
    h['p']=put(np.round((p['P']-lo)/sz*65535).astype('<u2'));h['q']=put(np.round(p['N']*127).astype('i1'))
    C=p['C'];rgb=np.sqrt(np.clip(C[:,:3],0,1));h['c']=put(np.round(np.concatenate([rgb,np.clip(C[:,5:6],0,1)],1)*255).astype('u1'))
    h['a']=put(np.round(np.clip(np.stack([p['ao'],.5+p['cv']*.9,C[:,3],C[:,4]],1),0,1)*255).astype('u1'))
    big=n>65535;h['i']=put(p['T'].astype('<u4' if big else '<u2'));h['b']=int(big)
    if 'J' in p:h['j']=put(p['J'].astype('u1'));h['w']=put(p['W'].astype('u1'))
    if 'U' in p:h['u']=put(np.round(np.clip(p['U'],0,1)*65535).astype('<u2'))
    H.append(h)
  js=json.dumps({'parts':H,**(meta or {})},separators=(',',':')).encode();js+=b' '*(-(len(js)+4)%4)
  open(path,'wb').write(struct.pack('<I',len(js))+js+bytes(buf));print(path,(len(js)+len(buf))//1024,'KB')
