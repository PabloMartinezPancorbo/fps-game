# hard-surface plate tools over the clothed body: flat bevelled slabs, lamps, seams, bolts
from hbody import *
import hbody
from scipy.ndimage import map_coordinates as mc
body=gaussian_filter(hbody.body,1.0)
def surf_at(p,n,far=.35):
  t=np.linspace(far,0,200);q=np.array(p)[:,None]+np.array(n)[:,None]*t;v=mc(body,(q-np.array(s.lo)[:,None])/s.vox-.5,order=1,mode='nearest');return t[np.argmax(v<0)]
def slab(p,n,up,pts,m,bone,lift=.012,t=.013,back=.022,bev=.005):
  n=np.array(n,'f8');n/=np.linalg.norm(n);u=np.array(up,'f8');u-=n*(u@n);u/=np.linalg.norm(u);w=np.cross(u,n)
  if w[0]<0:w=-w
  h=surf_at(p,n)+lift;c=np.array(p)+n*h;q=[X-c[0],Y-c[1],Z-c[2]];f=lambda e:sum(q[i]*e[i] for i in range(3)).astype('f4');lz,lx,ly=f(n),f(w),f(u)
  e_=P2(pts,lx,ly);d_=np.maximum(np.maximum(e_,np.maximum(lz-t,-lz-back)),(e_+(lz-t)+bev)*.7071)
  if bone in('Thigh','Calf','Foot'):d_=np.maximum(d_,.016-X)
  s.add(d_,m+T(bone));return lx,ly,lz-t,e_
def lamp(l,pts,m=4,dep=.006,bone='Spine2'):s.inlay(np.maximum(P2(pts,l[0],l[1]),-l[2]-.012),m+T(bone),dep)
def seam(l,a,b,bone,w=.0036,dep=.008):
  a=np.array(a);b=np.array(b);v=b-a;L_=np.linalg.norm(v);v/=L_;dx=l[0]-a[0];dy=l[1]-a[1];al=dx*v[0]+dy*v[1];s.groove(dx*v[1]-dy*v[0],w,dep,2+T(bone),np.maximum(np.maximum(-al,al-L_),-l[2]-.02))
def bolt(l,x,y,bone):s.cut(np.maximum(np.sqrt((l[0]-x)**2+(l[1]-y)**2)-.0045,-l[2]-.004),2+T(bone))
def hexa(w,h0,h1,ch):return [(-w+ch,-h0),(w-ch,-h0),(w,-h0+ch*1.3),(w,h1-ch),(w-ch,h1),(-w+ch,h1),(-w,h1-ch),(-w,-h0+ch*1.3)]
