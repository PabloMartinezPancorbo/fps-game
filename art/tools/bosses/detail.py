import numpy as np,cv2
from PIL import Image
r=np.random.default_rng(5);N=512
def fb(c,o=5,seed=0):
  q=np.random.default_rng(seed);a=np.zeros((N,N),'f4');w=1
  for i in range(o):
    n=c*2**i;g=q.random((n,n)).astype('f4');g=np.pad(g,2,mode='wrap');k=cv2.resize(g,None,fx=N/n,fy=N/n,interpolation=cv2.INTER_CUBIC);m=int(2*N/n);a+=w*k[m:m+N,m:m+N];w*=.55
  return (a-a.min())/np.ptp(a)
h=np.zeros((N,N),'f4')
for i in range(420):# scratches, wrapped
  x,y=r.random(2)*N;a=r.normal(.6,.5)+(r.random()<.3)*1.6;l=r.random()**2*110+8;t=np.zeros((N*3,N*3),'f4');cv2.line(t,(int(x+N),int(y+N)),(int(x+N+np.cos(a)*l),int(y+N+np.sin(a)*l)),float(.3+r.random()*.7),1,cv2.LINE_AA)
  h-=sum(t[i*N:i*N+N,j*N:j*N+N] for i in range(3) for j in range(3))*.6
for i in range(160):
  x,y=r.integers(0,N,2);t=np.zeros((N*3,N*3),'f4');cv2.circle(t,(int(x+N),int(y+N)),int(1+r.random()**3*6),1.,-1,cv2.LINE_AA);h-=sum(t[i*N:i*N+N,j*N:j*N+N] for i in range(3) for j in range(3))*.5
h=cv2.GaussianBlur(np.tile(h,(3,3)),(0,0),.7)[N:2*N,N:2*N]+.8*fb(48,3,9)+.35*r.random((N,N))
gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5
gr=np.clip(fb(4,6,1)*.75+fb(24,4,2)*.45-.1,0,1)
im=np.stack([.5+gx*.42,.5+gy*.42,gr],2);Image.fromarray((np.clip(im,0,1)*255).astype('u1')).save('bosses/detail.webp',quality=86,method=6)
