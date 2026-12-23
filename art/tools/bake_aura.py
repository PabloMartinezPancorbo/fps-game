# AURA's head: Rocketbox Female_Adult_04 -> bald bust, speech/expression deltas (int16), engraved-light textures.
import re,json,struct,numpy as np,cv2
from PIL import Image
from rig import load,acc,world
from scipy.sparse import coo_matrix,diags
from scipy.sparse.csgraph import connected_components
D='rb/Assets/Avatars/Adults/Female_Adult_04/'
raw=open(D+'Export/Female_Adult_04_facial.fbx','rb').read()
j,b=load('hd_Female_Adult_04.glb');W,_=world(j);hy=[W[i][1,3] for i,n in enumerate(j['nodes']) if n.get('name')=='Bip01 Head'][0]
q=[p for m in j['meshes'] for p in m['primitives'] if j['materials'][p['material']]['name'].endswith('head')][0]
names=j['meshes'][0].get('extras',{}).get('targetNames') or [n for m in j['meshes'] for n in m.get('extras',{}).get('targetNames',[])]
if not names:# exporter drops the names: take them from the blend channels, in file order
  names=[];seen=set()
  for m in re.finditer(rb'((?:AA_VI|AK|AU|HB)_[0-9A-Za-z_]+)\x00\x01SubDeformer',raw):
    n=m.group(1).decode()
    if n not in seen:seen.add(n);names.append(n)
print(len(names),len(q['targets']),names[:4],names[-3:])
w2=lambda p:np.stack([p[:,0],p[:,2]-hy,-p[:,1]],1)
P=w2(acc(j,b,q['attributes']['POSITION'])).astype('f8');UV=acc(j,b,q['attributes']['TEXCOORD_0']).astype('f8');T=acc(j,b,q['indices']).reshape(-1,3).astype(int)
S=lambda i:(lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1))(acc(j,b,q['targets'][i]['POSITION']).astype('f8'))
idx={n:i for i,n in enumerate(names)}
sz=lambda n:float(np.abs(S(idx[n])).max())
for n in('AA_VI_10_aa','AK_25_JawOpen','AU_45_Blink','AA_VI_13_O','AA_VI_01_PP','AU_12_LipCornerPuller','AU_61_EyesTurnLeft'):
  d=S(idx[n]);k=np.abs(d).sum(1)>1e-4;print(n,round(sz(n),4),k.sum(),P[k].mean(0).round(3) if k.any() else None)
# weld, find parts, drop the bun and pendant
pos=np.round(P*1e5).astype(int);_,iv=np.unique(pos,axis=0,return_inverse=True);iv=iv.ravel();nv=iv.max()+1
g=coo_matrix((np.ones(len(T)*2),(np.r_[iv[T[:,0]],iv[T[:,1]]],np.r_[iv[T[:,1]],iv[T[:,2]]])),(nv,nv));nc,lab=connected_components(g,False);tl=lab[iv[T[:,0]]]
for k in range(nc):
  m=tl==k;v=np.unique(T[m]);print('part',k,m.sum(),P[v].min(0).round(3),P[v].max(0).round(3),UV[v].min(0).round(2),UV[v].max(0).round(2))
np.savez('aura_raw.npz',P=P,UV=UV,T=T,iv=iv,tl=tl);json.dump(names,open('aura_names.json','w'))
# ---------------- bake
import os
c=UV[T].mean(1);cp=P[T].mean(1);print('bun',((c[:,0]>.62)&(c[:,1]>.62)&(cp[:,2]<-.10)).sum());keep=~((c[:,0]>.62)&(c[:,1]>.62)&(cp[:,2]<-.10));T=T[keep]
# bald scalp: hairline surface = behind/above the face; relax it and pull it to the skull
A=coo_matrix((np.ones(len(T)*6),(np.r_[iv[T[:,0]],iv[T[:,1]],iv[T[:,1]],iv[T[:,2]],iv[T[:,2]],iv[T[:,0]]],np.r_[iv[T[:,1]],iv[T[:,0]],iv[T[:,2]],iv[T[:,1]],iv[T[:,0]],iv[T[:,2]]])),(nv,nv)).tocsr();A.data[:]=1
deg=np.asarray(A.sum(1)).ravel();L=diags(1/np.maximum(deg,1))@A;V=np.zeros((nv,3));V[iv]=P
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
x,y,z=V.T;ears=np.exp(-(((np.abs(x)-.078)/.016)**2+((y-.075)/.036)**2+((z+.012)/.03)**2)*.8)
line=.150-.9*(np.maximum(0,.055-z)) # hairline drops towards the back
sc=sm(0,.022,y-np.maximum(line,.045))*(1-np.clip(ears*1.3,0,1))
V0=V.copy()
for _ in range(60):
  d=L@V-V;V+=sc[:,None]*.6*d;d=L@V-V;V-=sc[:,None]*.5*d
ctr=np.array([0,.105,-.02]);dr=V-ctr;V-=sc[:,None]*dr/np.linalg.norm(dr,axis=1,keepdims=True)*.0045
# rounder skull: ease the crown down and fill out the temples
b_=(np.abs(V[:,1]-.125)<.012);a_x=np.abs(V[b_,0]).max();zf,zb=V[b_,2].max(),V[b_&(np.abs(V[:,0])<.05),2].min();cz=(zf+zb)/2;c_z=(zf-zb)/2;C0=np.array([0,.112,cz]);print('skull',a_x.round(3),c_z.round(3),cz.round(3),'top',V[:,1].max().round(3),end=' -> ')
R_=np.array([a_x*1.0,.074,c_z*1.0]);d_=V-C0;k_=1/np.sqrt(((d_/R_)**2).sum(1)+1e-12);w_=sm(.118,.168,V[:,1])[:,None];V=V*(1-w_)+(C0+d_*k_[:,None])*w_
V[:,0]*=1+.05*np.exp(-((V[:,1]-.140)/.022)**2)
for _ in range(14):
  d=L@V-V;V+=w_*.5*d;d=L@V-V;V-=w_*.48*d
print(V[:,1].max().round(3))
P=V[iv]
use=['AA_VI_10_aa','AA_VI_11_E','AA_VI_12_I','AA_VI_13_O','AA_VI_14_U','AA_VI_01_PP','AA_VI_02_FF','AA_VI_07_SS','AA_VI_04_DD','AU_45_Blink','AU_12_LipCornerPuller','AU_01_InnerBrowRaiser','AU_02_OuterBrowRaiser','AU_04_BrowLowerer','AU_06_CheekRaiser','AU_61_EyesTurnLeft','AU_63_EyesUp','AK_21_EyeWideLeft','AK_22_EyeWideRight']
used=np.unique(T);mp=-np.ones(len(P),int);mp[used]=np.arange(len(used));T2=mp[T].astype('<u2');Pn=P[used];U=UV[used]
_,w=np.unique(iv[used],return_inverse=True);w=w.ravel()
# material id per vertex: 0 skin, 1 eye, 2 mouth interior
mu=U[(U[:,0]<.2)&(U[:,1]>.8)];print('mouth uv',len(mu));mt=np.where((U[:,1]>.86)&(U[:,0]>.207)&(U[:,0]<.36),1,np.where((U[:,1]>.612)&(U[:,0]<.205),2,0)).astype('u1')
# per-vertex ambient occlusion, ray cast against the head itself
F=Pn[T2.astype(int)];fn=np.cross(F[:,1]-F[:,0],F[:,2]-F[:,0]);VN=np.zeros((w.max()+1,3))
for k in range(3):np.add.at(VN,w[T2[:,k].astype(int)],fn)
VN/=np.linalg.norm(VN,axis=1,keepdims=True)+1e-12;Nn=VN[w];rs=np.random.default_rng(2);dd=rs.normal(size=(160,3));dd/=np.linalg.norm(dd,axis=1,keepdims=True)
e1,e2=(F[:,1]-F[:,0]).astype('f4'),(F[:,2]-F[:,0]).astype('f4');f0=F[:,0].astype('f4');ao=np.zeros(w.max()+1);first=np.unique(w,return_index=True)[1]
O=(Pn[first]+VN*.0012).astype('f4');hit=np.zeros(len(O));tot=np.zeros(len(O))
for d in dd.astype('f4'):
  cs=VN@d;tot+=np.maximum(cs,0);on=np.where(cs>0)[0];h_=np.cross(d,e2);a_=(e1*h_).sum(1);ok=np.abs(a_)>1e-12;f_=np.where(ok,1/np.where(ok,a_,1),0)
  for blk in np.array_split(on,8):
    s_=O[blk][:,None]-f0[None];u_=f_*(s_*h_).sum(2);q_=np.cross(s_,e1[None]);v_=f_*(q_@d);t_=f_*(q_*e2[None]).sum(2);H_=((u_>=0)&(v_>=0)&(u_+v_<=1)&(t_>1e-4)&(t_<.12));near=np.where(H_,1-t_/.12,0).max(1);hit[blk]+=cs[blk]*near
ao=1-hit/tot
for _ in range(1):
  B=np.zeros_like(ao);C_=np.zeros_like(ao)
  for a_,b_ in((0,1),(1,2),(2,0)):
    i_,j_=w[T2[:,a_].astype(int)],w[T2[:,b_].astype(int)];np.add.at(B,i_,ao[j_]);np.add.at(C_,i_,1);np.add.at(B,j_,ao[i_]);np.add.at(C_,j_,1)
  ao=.6*ao+.4*B/np.maximum(C_,1)
print('ao',ao.min().round(2),ao.mean().round(2),ao.max().round(2));mt=np.stack([mt,(np.clip(ao[w],0,1)*255).astype('u1')],1)
bufs=[Pn.astype('<f4').tobytes(),np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes(),w.astype('<u2').tobytes(),mt.tobytes(),T2.tobytes()];meta={'v':len(used),'t':len(T2),'w':int(w.max()+1),'morphs':[]}
for n in use:
  d=S(idx[n])[used]
  if n.startswith(('AU_12','AU_06')):# the scan's left smile has a stray vertex: mirror the clean side
    from scipy.spatial import cKDTree
    V00=w2(acc(j,b,q['attributes']['POSITION'])).astype('f8')[used];key=np.c_[V00,mt[:,0]*.5];neg=np.where(V00[:,0]<=1e-5)[0];_,m_=cKDTree(key[neg]).query(key*[-1,1,1,1]);pl=V00[:,0]>1e-5;d=d.copy();d[pl]=d[neg[m_[pl]]]*[-1,1,1]
  k=np.where(np.abs(d).max(1)>5e-5)[0];s=float(np.abs(d).max())/32767;meta['morphs'].append({'n':re.sub(r'^\w\w_(VI_)?\d+_','',n),'k':len(k),'s':s});bufs+=[k.astype('<u2').tobytes(),np.round(d[k]/s).astype('<i2').tobytes()]
out=b''
off=[]
for x_ in bufs:
  while len(out)%4:out+=b'\0'
  off.append(len(out));out+=x_
meta['off']=off;h=json.dumps(meta,separators=(',',':')).encode();h+=b' '*(-len(h)%4);os.makedirs('../fps-game/art/aura',exist_ok=True)
open('../fps-game/art/aura/head.bin','wb').write(struct.pack('<I',len(h))+h+out);print(meta['v'],meta['t'],len(out)//1024,'KB')
# textures (R: skin luminance, G/B: normal xy)
im=np.asarray(Image.open(D+'Textures/f004_head_color.tga').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype('f4')/255
nm=np.asarray(Image.open(D+'Textures/f004_head_normal.tga').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype('f4')/255
l=im@np.array([.35,.5,.15],'f4');yy,xx=np.mgrid[0:1024,0:1024]/1024
r=np.sqrt(((xx-.5)/.155)**2+((yy-.33)/.165)**2);m=1-sm(.78,1.05,r);island=((yy>.85)&(xx<.36))|((yy>.612)&(xx<.207));skin=np.median(l[(r<.7)]);l=np.where(island,l,l*m+skin*(1-m));l=np.where(island,l,np.clip(.5+(l-skin)*1.15,0,1))
flat=np.stack([(nm[...,0]-.5)*m+.5,(nm[...,1]-.5)*m+.5],2);flat=np.where(island[...,None],.5,flat)
Image.fromarray((np.clip(np.dstack([l,flat]),0,1)*255+.5).astype('u1')).save('../fps-game/art/aura/skin.webp',quality=88,method=5);print(os.path.getsize('../fps-game/art/aura/skin.webp')//1024,'KB skin',skin)
