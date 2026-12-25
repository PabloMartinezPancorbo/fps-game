import numpy as np,json,struct,sys
# list connected pieces of a mesh so stray crumbs can be found
def comps(P,F):
  _,w=np.unique(np.round(P,4),axis=0,return_inverse=True);w=w.ravel();from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
  n=w.max()+1;f=w[F];g=coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(n,n));k,l=cc(g,False);return l[f[:,0]],k
def report(p,BN,lim=60):
  l,k=comps(p['P'],p['T']);mi=p['mi'][p['T'][:,0]]
  for c in range(k):
    q=l==c;v=p['P'][p['T'][q]].reshape(-1,3);dg=np.linalg.norm(v.max(0)-v.min(0));ms=np.unique(mi[q])
    if all(m%16 in(4,6) for m in ms):continue
    print(c,q.sum(),v.mean(0).round(2).tolist(),'diag',dg.round(3),[f'{m%16}{BN[m//16]}' for m in ms][:6])
def drop(p,mn=.10,lit=(4,6)):
  l,k=comps(p['P'],p['T']);mi=p['mi'][p['T'][:,0]];keep=np.ones(len(p['T']),bool);n=0
  for c in range(k):
    q=l==c;v=p['P'][p['T'][q]].reshape(-1,3)
    if np.linalg.norm(v.max(0)-v.min(0))<mn and not np.isin(mi[q]%16,lit).all():keep&=~q;n+=1
  p['T']=p['T'][keep];print('dropped',n,'crumbs');return p
