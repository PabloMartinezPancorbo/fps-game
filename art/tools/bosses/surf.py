# clean parametric armour: panels with bevelled edges over a surface, and tubes that follow it
import numpy as np
def join(parts,name):
  n=0;o={k:[] for k in('P','N','C','ao','cv','mi','T')}
  for p in parts:
    for k in o:o[k].append(p[k]+n if k=='T' else p[k])
    n+=len(p['P'])
  o={k:np.concatenate(v) for k,v in o.items()};o['n']=name;print(name,'tris',len(o['T']),'verts',n);return o
def pack(P,N,F,c,ao,cv):
  n=len(P);return dict(P=P.astype('f4'),N=N.astype('f4'),T=np.array(F,'i4').reshape(-1,3),C=np.tile(np.array(c,'f4'),(n,1)),ao=np.broadcast_to(ao,(n,)).astype('f4').copy(),cv=np.broadcast_to(cv,(n,)).astype('f4').copy(),mi=np.zeros(n,int))
def nrm(f,a,v,e=1e-3):
  d=np.cross(f(a+e,v)-f(a-e,v),f(a,v+e)-f(a,v-e));return d/(np.linalg.norm(d,axis=-1,keepdims=True)+1e-12)
def panel(f,a0,a1,v0,v1,c,lift=.012,gap=.004,bev=.010,na=8,nv=8,sg=1,taper=0):
  # f(a,v)->xyz ; gap and bevel are in world units
  am,vm=(a0+a1)/2,(v0+v1)/2;la=np.linalg.norm(f(np.array(a1),np.array(vm))-f(np.array(a0),np.array(vm)));lv=np.linalg.norm(f(np.array(am),np.array(v1))-f(np.array(am),np.array(v0)))
  def ring(ins,l,na=na,nv=nv):
    u=np.linspace(min(ins/la,.45),1-min(ins/la,.45),na+1);w=np.linspace(min(ins/lv,.45),1-min(ins/lv,.45),nv+1);A,V=np.meshgrid(a0+(a1-a0)*u,v0+(v1-v0)*w,indexing='ij');A=A+taper*(V-vm)*(A-am);n=nrm(f,A,V)*sg;return f(A,V)+n*l,n
  top,n=ring(gap+bev,lift);mid,nm=ring(gap,lift-bev*.7);bot,_=ring(gap,-.02)
  idx=np.arange((na+1)*(nv+1)).reshape(na+1,nv+1);q=[(idx[:-1,:-1],idx[1:,:-1],idx[1:,1:]),(idx[:-1,:-1],idx[1:,1:],idx[:-1,1:])];F=np.concatenate([np.stack([x.ravel() for x in t],1) for t in q])
  if sg<0:F=F[:,::-1]
  out=[pack(top.reshape(-1,3),n.reshape(-1,3),F,c,1,0)]
  loop=np.concatenate([idx[:,0],idx[-1,1:],idx[-2::-1,-1],idx[0,-2:0:-1]]);L=len(loop)
  for a,b,cv,ao in((top,mid,.35,(1,.85)),(mid,bot,-.05,(.8,.15))):
    a=a.reshape(-1,3)[loop];b=b.reshape(-1,3)[loop];ed=np.roll(a,-1,0)-a;fn=np.cross(b-a,ed);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;ctr=top.reshape(-1,3).mean(0)
    if ((a+np.roll(a,-1,0))/2-ctr)[0]@fn[0]<0:fn=-fn;fl=1
    else:fl=0
    P=np.stack([a,b,np.roll(a,-1,0),np.roll(b,-1,0)],1).reshape(-1,3);N=np.repeat(fn,4,0);k=np.arange(L)*4;f1=np.stack([k,k+1,k+2],1);f2=np.stack([k+2,k+1,k+3],1);FF=np.concatenate([f1,f2]);tn=np.cross(P[FF[0,1]]-P[FF[0,0]],P[FF[0,2]]-P[FF[0,0]])
    if tn@N[FF[0,0]]<0:FF=FF[:,::-1]
    out.append(pack(P,N,FF,c,np.tile([ao[0],ao[1]]*2,L),cv))
  return out
def tube(pts,r,c,k=6,ends=None,ao=1,cv=.1):
  p=np.array(pts,'f8');n=len(p);r=np.broadcast_to(r,(n,)).astype('f8');t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-12;ref=np.array([0,1,0.]) if abs(t[:,1]).mean()<.8 else np.array([1,0,0.]);b=np.cross(t,ref);b/=np.linalg.norm(b,axis=1,keepdims=True)+1e-12;m=np.cross(b,t);a=np.arange(k)/k*2*np.pi
  N=(b[:,None]*np.cos(a)[None,:,None]+m[:,None]*np.sin(a)[None,:,None]);P=p[:,None]+N*r[:,None,None];i=np.arange(n-1)[:,None]*k+np.arange(k);j=np.arange(n-1)[:,None]*k+(np.arange(k)+1)%k;F=np.concatenate([np.stack([i.ravel(),(i+k).ravel(),j.ravel()],1),np.stack([j.ravel(),(i+k).ravel(),(j+k).ravel()],1)])
  P=P.reshape(-1,3);N=N.reshape(-1,3);g=np.cross(P[F[0,1]]-P[F[0,0]],P[F[0,2]]-P[F[0,0]])
  if g@N[F[0,0]]<0:F=F[:,::-1]
  return pack(P,N,F,c,ao,cv)
def onsurf(f,av,h,sg=1):
  av=np.array(av,'f8');n=nrm(f,av[:,0],av[:,1])*sg;return f(av[:,0],av[:,1])+n*h
