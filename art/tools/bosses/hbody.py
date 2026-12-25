import sys,os
from sdfkit import *
from rig import load,acc,world
from scipy.spatial import cKDTree
PAL0={0:(.03,.032,.036,.75,.1,0),1:(.60,.595,.57,.48,.22,0),2:(.030,.032,.037,.62,.25,0),3:(.15,.155,.165,.42,.75,0),4:(.06,.50,1,.4,0,1),5:(.060,.040,.028,.70,.0,0),7:(.20,.022,.026,.95,0,0),8:(.050,.053,.060,.50,.45,0),9:(.25,.245,.235,.55,.25,0)}
BN=['Spine2','Spine1','Pelvis','Neck','Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot','near']
PAL={k+16*b:v for k,v in PAL0.items() for b in range(len(BN))}
j,b=load('../fps-game/art/cast.glb')if False else load('cast.glb')
J=[j['nodes'][i]['name'] for i in j['skins'][0]['joints']];mi=[i for i,m in enumerate(j['meshes']) if m['name']=='suit'][0];pr=j['meshes'][mi]['primitives'][0]
SP=acc(j,b,pr['attributes']['POSITION']).astype('f8');ST=acc(j,b,pr['indices']).ravel().astype(int).reshape(-1,3);SJ=acc(j,b,pr['attributes']['JOINTS_0']).astype(int);SW=acc(j,b,pr['attributes']['WEIGHTS_0']).astype('f8')/255
ib=acc(j,b,j['skins'][0]['inverseBindMatrices']);JP={n[6:]:np.linalg.inv(ib[i].reshape(4,4).T)[:3,3] for i,n in enumerate(J) if n.startswith('Bip01_')}
print({k:v.round(3).tolist() for k,v in JP.items() if k in('L_UpperArm','L_Forearm','L_Hand','L_Thigh','L_Calf','L_Foot','Head','Neck','Spine2','Pelvis','L_Finger1','L_Finger2')})
# signed distance to the clothed body
r=np.random.default_rng(1);A,B_,C_=SP[ST[:,0]],SP[ST[:,1]],SP[ST[:,2]];fn=np.cross(B_-A,C_-A);ar=np.linalg.norm(fn,axis=1);N=420000;t=r.choice(len(ST),N,p=ar/ar.sum());u=np.sqrt(r.random(N));v=r.random(N);smp=A[t]*(1-u)[:,None]+B_[t]*(u*(1-v))[:,None]+C_[t]*(u*v)[:,None];sn=fn[t]/ar[t][:,None];tree=cKDTree(smp)
s=Sc((0,.0,-.42),(.80,1.72,.34),.0052);s.lit=[4+16*k for k in range(12)]
if os.path.exists('body.npz'):body=np.load('body.npz')['b']
else:
  P=np.stack([s.X,s.Y,s.Z],-1).reshape(-1,3).astype('f8');D,I=tree.query(P,k=4,workers=2);w=P[:,None]-smp[I];sg=np.sign((w*sn[I]).sum(2).mean(1));body=(D[:,0]*np.where(sg==0,1,sg)).reshape(s.X.shape).astype('f4');del P,D,I,w;np.savez('body.npz',b=body)
def T(b):return 16*BN.index(b)
X,Y,Z=s.X,s.Y,s.Z
def _seg(a,b,ext=.03):
  a=np.array(a,'f8');b=np.array(b,'f8');L=np.linalg.norm(b-a);u=(b-a)/L;q=[X-a[0],Y-a[1],Z-a[2]];t=np.clip(q[0]*u[0]+q[1]*u[1]+q[2]*u[2],-ext,L+ext);return np.sqrt(sum((q[i]-t*u[i])**2 for i in range(3))).astype('f4')
_J=lambda n:JP['L_'+n]
SEG={'UpperArm':(_seg(_J('UpperArm'),_J('Forearm')),.125),'Forearm':(_seg(_J('Forearm'),_J('Hand')),.105),'Hand':(_seg(_J('Hand'),_J('Finger2'),.08),.10),'Thigh':(_seg(_J('Thigh'),_J('Calf')),.150),'Calf':(_seg(_J('Calf'),_J('Foot')),.130)}
OFF=np.minimum(SEG['Forearm'][0]-.085,SEG['Hand'][0]-.12)# the arm hangs beside the hips: torso and hip plates stay clear of it
def plate(reg,t,m,bone,bev=.006,base=None):# each plate stays with its own limb
  if bone in SEG:reg=np.maximum(np.maximum(reg,SEG[bone][0]-SEG[bone][1]),.014-X)
  elif bone in('Pelvis','Spine1','Spine2'):reg=np.maximum(reg,-OFF)
  s.add(smax((BODY[0] if base is None else base)-t,np.maximum(reg,-(BODY[0]+.012)),bev),m+T(bone))
def frame(a,b,out):
  a=np.array(a);b=np.array(b);L=np.linalg.norm(b-a);y=(b-a)/L;o=np.array(out,'f8');o-=y*(o@y);o/=np.linalg.norm(o);z=np.cross(y,o);q=[X-a[0],Y-a[1],Z-a[2]];d=lambda e:sum(q[i]*e[i] for i in range(3));return d(y).astype('f4'),d(o).astype('f4'),d(z).astype('f4'),L
def P2(pts,u,v,rd=.004):# polygon distance in any two fields
  pts=np.array(pts,'f8');n=len(pts);d=np.full(u.shape,1e9,'f4');sg=np.ones(u.shape,'f4')
  for i in range(n):
    a=pts[i];b=pts[i-1];e=b-a;wx=u-a[0];wy=v-a[1];t=np.clip((wx*e[0]+wy*e[1])/(e@e),0,1);d=np.minimum(d,(wx-e[0]*t)**2+(wy-e[1]*t)**2);c1=v>=a[1];c2=v<b[1];c3=e[0]*wy>e[1]*wx;f=(c1&c2&c3)|(~c1&~c2&~c3);sg=np.where(f,-sg,sg)
  return sg*np.sqrt(d)
def rig_skin(arm):
  # skin: rigid to the tagged bone, or to the nearest finger bone
  P=arm['P'];tag=arm['mi']//16;Jx=np.zeros((len(P),4),int);Wx=np.zeros((len(P),4),int);Wx[:,0]=255;ks=cKDTree(SP);_,nn=ks.query(P*1.0)
  soft=np.isin(arm['mi']%16,SOFT)
  for k,bn in enumerate(BN):
    q=tag==k
    if bn=='near':Jx[q,0]=SJ[nn[q],SW[nn[q]].argmax(1)]
    elif bn in('Spine2','Spine1','Pelvis','Neck'):Jx[q,0]=J.index('Bip01_'+bn)
    else:
      for sd,c in(('L',P[:,0]>=0),('R',P[:,0]<0)):Jx[q&c,0]=J.index(f'Bip01_{sd}_{bn}')
  # cloth and under-suit bend with the source body's own weights, plates stay rigid
  Jx[soft]=SJ[nn[soft]];w=SW[nn[soft]];w=np.round(w/w.sum(1,keepdims=True)*255).astype(int);w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1);Wx[soft]=w
  arm['J']=Jx;arm['W']=Wx
SOFT=(0,2,5)
BODY=[gaussian_filter(body,1.0)]
