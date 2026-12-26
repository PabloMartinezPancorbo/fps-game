# Starting brains for the three pilots, from recorded play of a hand-written tactician (tools/teach.js).
# DQN and Double DQN: temporal-difference learning on the recording plus a large-margin term that keeps the demonstrated
# action on top (deep Q-learning from demonstrations). PPO: behaviour cloning for the policy, returns for the critic.
import sys,json,numpy as np
D=[json.loads(l) for f in sys.argv[2:] for l in open(f)];X=np.array([d[0] for d in D],'f4');A=np.array([d[1] for d in D]);R=np.array([d[2] for d in D],'f4');Y=np.array([d[3] for d in D],'f4');E=np.array([d[4] for d in D],'f4');n=len(D);NX,NH,NA=60,32,22;print(n,'decisions',np.bincount(A,minlength=NA))
def ok(x):
  o=np.zeros((len(x),NA),bool);o[:,[0,1,2,3,4,5,6,16,8]]=1;o[:,7]=(x[:,2]<1)&(x[:,10]==0);o[:,15]=x[:,10]==1
  for i in range(6):o[:,9+i]=(x[:,18+i*4+1]==1)&(x[:,18+i*4]==0)
  o[:,17]=o[:,18]=x[:,54]==1;o[:,19]=x[:,55]==1;o[:,20]=x[:,56]==1;o[:,21]=x[:,57]==1;return o
VX,VY=ok(X),ok(Y);keep=VX[np.arange(n),A];X,A,R,Y,E,VX,VY=[q[keep] for q in(X,A,R,Y,E,VX,VY)];n=len(X);r=np.random.default_rng(1);te=np.arange(n)>n*.9;tr=np.where(~te)[0]
fr=np.bincount(A,minlength=NA)/n;cw=np.minimum(4,(fr.max()/np.maximum(fr,1e-4))**.35)
class Net:
  def __init__(s,k):q=np.random.default_rng(k);s.p=[q.normal(0,.12,(NH,NX)),np.zeros(NH),q.normal(0,.08,(NA,NH)),np.zeros(NA)];s.m=[np.zeros_like(a) for a in s.p];s.v=[np.zeros_like(a) for a in s.p];s.t=0
  def f(s,x):h=np.tanh(x@s.p[0].T+s.p[1]);return h,h@s.p[2].T+s.p[3]
  def step(s,x,h,g,lr):
    b=len(x);gh=(g@s.p[2])*(1-h*h);G=[gh.T@x/b+1e-4*s.p[0],gh.mean(0),g.T@h/b+1e-4*s.p[2],g.mean(0)];s.t+=1
    for i,a in enumerate(G):s.m[i]=.9*s.m[i]+.1*a;s.v[i]=.999*s.v[i]+.001*a*a;s.p[i]-=lr*(s.m[i]/(1-.9**s.t))/(np.sqrt(s.v[i]/(1-.999**s.t))+1e-8)
def top(q,v):return np.where(v,q,-1e9).argmax(1)
def report(N,name):q=N.f(X[te])[1];a=top(q,VX[te]);print(name,'agrees with the tactician',round((a==A[te]).mean(),3),'q range',q.min().round(1),q.max().round(1))
out={}
for name,seed in(('Double DQN',3),('DQN',8)):
  N=Net(seed);T=[a.copy() for a in N.p];S=30000
  for i in range(S):
    b=tr[r.integers(0,len(tr),128)];x,y=X[b],Y[b];h,q=N.f(x);hy=np.tanh(y@T[0].T+T[1]);qt=hy@T[2].T+T[3];na=top(qt if name=='DQN' else N.f(y)[1],VY[b]);t=R[b]+.95*(1-E[b])*qt[np.arange(128),na];I=np.arange(128);g=np.zeros_like(q)
    g[I,A[b]]+=np.clip(q[I,A[b]]-t,-1,1);m=np.where(VX[b],q+.8,-1e9);m[I,A[b]]=q[I,A[b]];w=m.argmax(1);bad=w!=A[b];c=cw[A[b]]*1.0;g[I[bad],w[bad]]+=c[bad];g[I[bad],A[b][bad]]-=c[bad];N.step(x,h,g,.0015*(1-i/S)+.00015)
    if i%250==0:T=[a.copy() for a in N.p]
  report(N,name);out[name]=N
N=Net(5);S=30000
for i in range(S):
  b=tr[r.integers(0,len(tr),128)];x=X[b];h,q=N.f(x);q=np.where(VX[b],q,-1e9);p=np.exp(q-q.max(1,keepdims=True));p/=p.sum(1,keepdims=True);g=p.copy();g[np.arange(128),A[b]]-=1;N.step(x,h,g*cw[A[b]][:,None],.002*(1-i/S)+.0002)
report(N,'PPO');ret=np.zeros(n);a=0
for i in range(n-1,-1,-1):
  if E[i] or i+1<n and abs(X[i+1]-Y[i]).max()>1e-3:a=0
  a=R[i]+.97*a;ret[i]=a
crit=np.linalg.solve(X[tr].T@X[tr]+5*np.eye(NX),X[tr].T@ret[tr]);out['PPO']=N
rd=lambda a:np.round(a,4).tolist();js={k:dict(a=rd(v.p[0]),b=rd(v.p[1]),c=rd(v.p[2]),d=rd(v.p[3]),v=rd(crit if k=='PPO' else np.zeros(NX)),updates=0,base=1) for k,v in out.items()}
json.dump(js,open(sys.argv[1],'w'),separators=(',',':'));import os;print(os.path.getsize(sys.argv[1])//1024,'KB')
