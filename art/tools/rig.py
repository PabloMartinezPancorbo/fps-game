import json,struct,numpy as np
CT={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
  b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),b[28+n:]
def acc(j,b,i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];c=NC[a['type']];t=np.dtype(CT[a['componentType']]);o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',0)
  if s and s!=c*t.itemsize:return np.stack([np.frombuffer(b,t,c,o+s*k) for k in range(a['count'])])
  return np.frombuffer(b,t,c*a['count'],o).reshape(-1,c)
def q2m(q):
  x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def world(j):
  W={};par={c:i for i,n in enumerate(j['nodes']) for c in n.get('children',[])}
  def g(i):
    if i in W:return W[i]
    n=j['nodes'][i];M=np.eye(4);M[:3,:3]=q2m(n.get('rotation',[0,0,0,1]))@np.diag(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);W[i]=g(par[i])@M if i in par else M;return W[i]
  for i in range(len(j['nodes'])):g(i)
  return W,par
if __name__=='__main__':
  j,b=load('raw_Military_Male_04.glb');W,par=world(j)
  for i,n in enumerate(j['nodes']):
    if any(k in n['name'] for k in('Spine','Pelvis','Neck','Head','Clav','Arm','Fore','Hand','Thigh','Calf','Foot','Toe')) or n['name'] in('RootNode','Bip01'):print(i,n['name'],W[i][:3,3].round(3),n.get('scale'))
  for p in j['meshes'][0]['primitives']:
    P=acc(j,b,p['attributes']['POSITION']);print(j['materials'][p['material']]['name'],P.min(0).round(3),P.max(0).round(3),list(p['attributes']))
  s=j['skins'][0];ib=acc(j,b,s['inverseBindMatrices']);k=[j['nodes'][x]['name'] for x in s['joints']];i=k.index('Bip01 Head');print(np.linalg.inv(ib[i].reshape(4,4).T)[:3,3],[n for n in j['nodes'] if 'mesh' in n])
