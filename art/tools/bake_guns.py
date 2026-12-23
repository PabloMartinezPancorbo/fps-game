import numpy as np,cv2,bpy,bmesh,json,struct,io,math
from mathutils import Matrix,Euler,Vector
from PIL import Image
from sculpt import Chart,fbm,nz
S=1024;Q=256
SW={k:(i%4,i//4) for i,k in enumerate(['steel','poly','paint','edge','dark','light','glass','grip','rail','vent','barrel','bright'])}
P=[];N=[];U=[];T=[]
def reset():
  for a in(P,N,U,T):a.clear()
def push(bm,sw,scale,bev,edge='edge'):
  bm.normal_update();n0=sum(len(p) for p in P);p=[];n=[];u=[]
  for f in bm.faces:
    s=edge if f.tag else sw;sx,sy=SW[s];fn=f.normal
    for l in f.loops:
      v=l.vert;nn=v.normal if f.tag or f.smooth else fn;c=v.co;a=[abs(fn.x)*1.01,abs(fn.y),abs(fn.z)];i=a.index(max(a));q=((-c.z,c.y),(c.x,-c.z),(c.x,c.y))[i]
      p.append(c[:]);n.append(nn[:]);u.append((sx,sy,q[0]*scale,q[1]*scale))
    # keep each face inside its swatch: shift by whole tiles then clamp
    k=len(f.loops);uv=np.array(u[-k:]);o=np.floor(uv[:,2:].min(0));uv[:,2:]=np.clip(uv[:,2:]-o,0,1) if np.ptp(uv[:,2:],0).max()<=1 else (uv[:,2:]-uv[:,2:].min(0))/np.ptp(uv[:,2:],0).max()
    uv[:,3]=1-uv[:,3];u[-k:]=[((a*Q+5+c_*(Q-10))/S,(b*Q+5+d*(Q-10))/(S*.75)) for a,b,c_,d in uv]
    b0=n0+len(p)-k
    for t in range(1,k-1):T.append((b0,b0+t,b0+t+1))
  P.append(np.array(p));N.append(np.array(n));U.append(np.array(u))
def bevel(bm,es,off,seg=2):
  if off:
    r=bmesh.ops.bevel(bm,geom=es,offset=off,segments=seg,profile=.6,affect='EDGES',clamp_overlap=True)
    for f in r['faces']:f.tag=True
def ext(poly,w,sw='steel',x=0,bev=.004,sc=4,seg=2):
  bm=bmesh.new();a=[bm.verts.new((x-w/2,y,-f)) for f,y in poly];b=[bm.verts.new((x+w/2,y,-f)) for f,y in poly];k=len(a);bm.faces.new(a);bm.faces.new(b[::-1])
  for i in range(k):bm.faces.new((a[i],b[i],b[(i+1)%k],a[(i+1)%k]))
  bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bevel(bm,[e for e in bm.edges if e.calc_face_angle(0)>.35],bev,seg);push(bm,sw,sc,bev);bm.free()
def box(f,y,L,h,w,sw='steel',x=0,bev=.003,sc=4,seg=1):ext([(f-L/2,y-h/2),(f+L/2,y-h/2),(f+L/2,y+h/2),(f-L/2,y+h/2)],w,sw,x,bev,sc,seg)
def cyl(f0,f1,r,y=0,x=0,sw='barrel',r2=None,n=20,bev=.002,axis='z',sc=4):
  bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r2 or r,depth=f1-f0)
  for f in bm.faces:f.smooth=len(f.verts)==4
  bevel(bm,[e for e in bm.edges if e.calc_face_angle(0)>.9],bev,1);M=Matrix.Translation((x,y,-(f0+f1)/2))@(Euler((math.pi,0,0)).to_matrix().to_4x4() if axis=='z' else Euler((0,math.pi/2,0)).to_matrix().to_4x4());bmesh.ops.transform(bm,matrix=M,verts=bm.verts);bm.normal_update();push(bm,sw,sc,bev);bm.free()
def ring(f,r,t,w,sw='edge',y=0,x=0,n=24):
  bm=bmesh.new();vs=[]
  for i in range(n):
    a=i/n*2*math.pi;vs.append([bm.verts.new((x+rr*math.cos(a),y+rr*math.sin(a),-ff)) for rr,ff in((r-t,f-w/2),(r,f-w/2),(r,f+w/2),(r-t,f+w/2))])
  for i in range(n):
    a,b=vs[i],vs[(i+1)%n]
    for k in range(4):q=bm.faces.new((a[k],b[k],b[(k+1)%4],a[(k+1)%4]));q.smooth=False
  bmesh.ops.recalc_face_normals(bm,faces=bm.faces);push(bm,sw,4,0);bm.free()
def grip(f=-.015,y=-.045,h=.125,w=.040):
  ext([(f-.030,y),(f+.028,y),(f+.012,y-h*.55),(f+.002,y-h),(f-.052,y-h),(f-.046,y-h*.5)],w,'grip',0,.008,6);ext([(f+.022,y-.002),(f+.085,y-.002),(f+.082,y-.040),(f+.030,y-.046),(f+.026,y-.038),(f+.072,y-.033),(f+.074,y-.009),(f+.022,y-.009)],.014,'dark',0,.002);ext([(f+.034,y-.004),(f+.044,y-.004),(f+.050,y-.030),(f+.043,y-.030)],.010,'bright',0,.001)
def rail(f0,f1,y,w=.034):
  box((f0+f1)/2,y,f1-f0,.010,w,'rail',bev=.0015)
  k=f0+.008
  while k<f1-.006:box(k,y+.009,.008,.009,w,'rail',bev=.0012);k+=.0165
def pistol():
  ext([(-.055,.010),(.31,.010),(.335,.022),(.335,.052),(.315,.062),(-.045,.062),(-.060,.048)],.050,'steel',0,.006,5);ext([(-.045,-.038),(.075,-.040),(.095,-.022),(.30,-.022),(.315,-.006),(.315,.010),(-.05,.010)],.044,'poly',0,.005,5)
  for k in range(6):
    for s in(-1,1):box(-.030+k*.011,.037,.005,.034,.004,'dark',s*.0255,.001)
  for s in(-1,1):box(.115,.037,.075,.014,.004,'dark',s*.0255,.001);box(.215,.0,.09,.007,.004,'light',s*.0228,.001);box(.225,.037,.06,.020,.005,'paint',s*.0255,.002)
  cyl(.33,.38,.014,.037);ring(.378,.0145,.006,.006,'dark',.037);box(.30,.069,.014,.012,.008,'dark');box(-.035,.069,.016,.012,.028,'dark');box(-.035,.072,.004,.004,.022,'light',bev=0);cyl(.20,.30,.010,-.030,0,'dark');grip()
def rifle():
  ext([(-.10,-.040),(.17,-.045),(.19,-.030),(.19,.040),(.17,.058),(-.08,.058),(-.11,.035)],.058,'steel',0,.007,5)
  ext([(.17,-.040),(.42,-.028),(.46,-.012),(.46,.034),(.44,.046),(.17,.050)],.056,'poly',0,.008,5)
  for k in range(5):
    for s in(-1,1):ext([(.215+k*.042,-.012),(.235+k*.042,-.012),(.247+k*.042,.026),(.227+k*.042,.026)],.004,'vent',s*.0285,.001,6)
  ext([(-.10,.040),(-.16,.034),(-.27,.046),(-.30,.040),(-.30,-.085),(-.275,-.090),(-.20,-.030),(-.10,-.036)],.044,'poly',0,.008,5);box(-.297,-.022,.014,.125,.046,'grip',bev=.004)
  ext([(.045,-.045),(.115,-.045),(.135,-.135),(.150,-.195),(.082,-.205),(.062,-.130)],.032,'dark',0,.005,5);ext([(.071,-.105),(.110,-.105),(.120,-.150),(.080,-.153)],.036,'paint',0,.002)
  cyl(.44,.60,.0135,.012);cyl(.44,.53,.022,.012,sw='dark');cyl(.585,.68,.021,.012,sw='steel')
  for k in range(3):ring(.61+k*.022,.0225,.004,.008,'dark',.012)
  rail(-.07,.43,.064);ext([(.0,.078),(.11,.078),(.105,.125),(.075,.135),(.02,.135),(.005,.120)],.044,'dark',0,.006);box(.055,.108,.085,.036,.030,'glass');box(-.001,.108,.004,.026,.028,'glass',bev=0);box(.055,.141,.05,.006,.018,'steel');box(.40,.083,.012,.028,.008,'dark')
  for s in(-1,1):box(.06,.022,.13,.030,.005,'paint',s*.030,.002);box(.07,-.010,.09,.006,.005,'light',s*.030,.001);cyl(.0,.0+.012,.007,-.028,s*.030,'bright',axis='x');box(-.215,.0,.06,.018,.004,'dark',s*.0225,.001)
  ext([(.30,-.030),(.35,-.030),(.348,-.105),(.312,-.105)],.030,'grip',0,.007,6);grip()
def blaster():
  ext([(-.12,-.055),(.10,-.060),(.16,-.085),(.40,-.085),(.44,-.05),(.44,.055),(.38,.085),(-.04,.085),(-.12,.05)],.105,'steel',0,.012,4);ext([(-.02,.08),(.33,.08),(.30,.118),(.02,.118)],.060,'paint',0,.008,4)
  for s in(-1,1):ext([(.10,-.065),(.38,-.065),(.40,-.035),(.40,.030),(.36,.055),(.13,.055),(.10,.03)],.022,'poly',s*.060,.007,4);box(.25,-.005,.21,.034,.008,'light',s*.071,.003);cyl(-.01,.01,.026,.0,s*.055,'dark',axis='x');cyl(-.012,.012,.012,.0,s*.058,'bright',axis='x')
  for s in(-1,1):
    for k in range(4):box(.155+k*.055,-.005,.010,.052,.012,'steel',s*.072,.002)
  cyl(.42,.60,.052,.0,sw='dark',n=28);cyl(.58,.72,.066,.0,sw='steel',r2=.058,n=28);ring(.722,.056,.020,.012,'edge');cyl(.70,.716,.036,0,sw='light',n=24)
  for k in range(3):ring(.455+k*.045,.062,.016,.018,'light' if k==1 else 'steel')
  ext([(-.11,.045),(-.24,.050),(-.27,.035),(-.27,-.095),(-.24,-.10),(-.18,-.04),(-.11,-.05)],.060,'poly',0,.010,4);ext([(.19,-.08),(.29,-.08),(.28,-.150),(.20,-.150)],.075,'dark',0,.008);box(.24,-.118,.05,.022,.079,'light',bev=.003);cyl(.32,.55,.016,-.075,0,'barrel');ext([(.06,.115),(.18,.115),(.17,.160),(.07,.160)],.034,'dark',0,.005);box(.062,.138,.004,.030,.024,'glass',bev=0);ext([(.36,-.08),(.41,-.08),(.405,-.155),(.37,-.155)],.034,'grip',0,.008,6);grip(y=-.055)
def cannon():
  ext([(-.16,-.070),(.12,-.075),(.18,-.10),(.52,-.10),(.56,-.06),(.56,.02),(.50,.05),(-.06,.075),(-.16,.05)],.120,'steel',0,.012,3)
  for s in(-1,1):
    ext([(.10,.0),(.58,.0),(.90,.022),(.90,.052),(.60,.085),(.12,.085)],.034,'poly',s*.052,.008,3);ext([(.22,.030),(.58,.030),(.86,.036),(.86,.044),(.58,.058),(.22,.058)],.006,'light',s*.071,.002,3)
    for k in range(5):box(.26+k*.075,.044,.014,.050,.012,'steel',s*.071,.002)
    ext([(-.05,-.045),(.16,-.055),(.16,.030),(-.05,.040)],.012,'paint',s*.063,.004,3)
  cyl(.16,.84,.021,.044,0,'light',n=16)
  for f in(.60,.70,.80,.88):ring(f,.080-.012*(f-.6)/.28,.014,.022,'steel' if f!=.80 else 'light',.040)
  cyl(.50,.60,.030,-.055,0,'dark');ext([(-.05,.07),(.10,.07),(.09,.125),(-.03,.125)],.050,'dark',0,.006);box(-.048,.10,.004,.036,.036,'glass',bev=0);ext([(-.15,.05),(-.27,.055),(-.29,.03),(-.29,-.10),(-.25,-.105),(-.20,-.045),(-.15,-.06)],.064,'poly',0,.010,3);cyl(.20,.34,.050,-.120,0,'dark',n=24);ring(.27,.0525,.01,.05,'light',-.12);ext([(.38,-.095),(.44,-.095),(.435,-.170),(.39,-.170)],.036,'grip',0,.008,6);grip(y=-.062)
def grenade():
  bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=3,radius=.105);[setattr(f,'smooth',True) for f in bm.faces];push(bm,'steel',5,0);bm.free()
  for a in(0,1):
    ring(0,.114,.018,.030,'dark' if a else 'light',0,0,32)
  for k in range(8):
    a=k*math.pi/4;box(0,.112*math.sin(a),.05,.018,.018,'paint',.112*math.cos(a),.004)
  cyl(-.02,.02,.030,.118,0,'dark');ext([(-.02,.10),(.02,.10),(.03,.150),(-.05,.150),(-.10,.05),(-.09,.04)],.022,'bright',0,.004)
def hilt():
  # upright: blade leaves along +y from .25
  o=[]
  def vc(y0,y1,r,sw,r2=None,n=24,bev=.003):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r2 or r,depth=y1-y0)
    for f in bm.faces:f.smooth=len(f.verts)==4
    bevel(bm,[e for e in bm.edges if e.calc_face_angle(0)>.9],bev,1);bmesh.ops.transform(bm,matrix=Matrix.Translation((0,(y0+y1)/2,0))@Euler((-math.pi/2,0,0)).to_matrix().to_4x4(),verts=bm.verts);push(bm,sw,5,bev);bm.free()
  vc(-.17,-.145,.030,'steel');vc(-.145,.09,.026,'grip')
  for k in range(7):vc(-.135+k*.031,-.122+k*.031,.031,'dark')
  vc(.09,.17,.031,'steel');vc(.115,.13,.034,'light');vc(.17,.20,.036,'edge',.030);vc(.20,.245,.030,'dark',.040);vc(.24,.252,.042,'bright')
  box(-.034,.13,.018,.05,.018,'paint',0,.004);box(-.036,.075,.010,.018,.012,'light',0,.002)
def atlas():
  C=np.zeros((768,S,3),'f4');NN=np.zeros_like(C);O=np.zeros_like(C);M=np.zeros_like(C)
  for k,(sx,sy) in SW.items():
    c=Chart(k,Q,Q,(0,.2,0),(0,0,0),(0,0,1),None,200+sx+4*sy);c.r=np.full((Q,Q),.0318,'f4');c.H[:]=0
    y,x=np.mgrid[0:Q,0:Q]/Q;base=None
    if k=='paint':c.P[:]=1
    if k=='poly':c.K[:]=.55;c.D+=.0004*(nz(Q,Q,3,5)-.5)
    if k in('dark','rail','vent','barrel'):c.K[:]=dict(dark=.75,rail=.7,vent=.95,barrel=.35)[k]
    if k=='grip':c.K[:]=.9;c.D+=.0009*np.maximum(np.sin((x+y)*2*np.pi*14),np.sin((x-y)*2*np.pi*14))
    if k=='light':c.E[:]=1
    if k=='glass':c.G[:]=1
    if k=='steel':c.D+=.00012*(cv2.blur(np.random.default_rng(3).random((Q,Q)).astype('f4'),(41,1))-.5)*4;c.line([(-.5,.36),(-.1,.36),(-.06,.44),(.5,.44)],mir=False);c.bolts([(-.34,.2),(.3,.7)],.0032,False);c.line([(.2,.44),(.2,1)],mir=False)
    if k=='poly':c.line([(-.5,.7),(.5,.7)],mir=False)
    m=c.maps();sl=np.s_[sy*Q:sy*Q+Q,sx*Q:sx*Q+Q];col=m['col'];r=m['rough'];mt=m['metal']
    if k=='edge':col=col*0+.13+.06*(fbm(Q,Q,20,4)[...,None]-.5);r=r*0+.38;mt=mt*0+.85
    if k=='bright':col=col*0+.32;r=r*0+.28;mt=mt*0+1
    if k=='steel':r=r*.85
    C[sl]=col;NN[sl]=m['n'];O[sl]=np.stack([m['ao'],r,mt],2);M[sl]=np.stack([m['e'],m['paint'],m['e']*0],2)
  return C,NN,O,M
def img(a,g=False,q=88):
  if g:a=np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-6)**(1/2.4)-.055)
  o=io.BytesIO();Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).save(o,'WEBP',quality=q,method=5);return o.getvalue()
buf=bytearray();views=[];accs=[]
def view(d):
  while len(buf)%4:buf.append(0)
  views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(d)});buf.extend(d);return len(views)-1
def ac(a,ct,ty,n=False,mm=False,st=None):
  x={'bufferView':view(a.tobytes()),'componentType':ct,'count':len(a),'type':ty}
  if st:views[-1]['byteStride']=st;x['type']='VEC3'
  if n:x['normalized']=True
  if mm:x['min']=a.min(0).tolist();x['max']=a.max(0).tolist()
  accs.append(x);return len(accs)-1
meshes=[];nodes=[]
for f in(pistol,rifle,blaster,cannon,grenade,hilt):
  reset();f();p,n,u=[np.concatenate(a) for a in(P,N,U)];t=np.array(T);k=np.round(np.concatenate([p*1e5,n*100,u*4096],1)).astype('i8');_,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);t=inv.ravel()[t];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])];p,n,u=p[i],n[i],u[i];print(f.__name__,len(t),len(p),p.min(0).round(2),p.max(0).round(2))
  n8=np.concatenate([np.round(n*127),np.zeros((len(n),1))],1).astype('i1')
  meshes.append({'name':f.__name__,'primitives':[{'attributes':{'POSITION':ac(p.astype('f4'),5126,'VEC3',mm=True),'NORMAL':ac(n8,5120,'VEC4',True,st=4),'TEXCOORD_0':ac(np.round(u*65535).astype('u2'),5123,'VEC2',True)},'indices':ac(t.astype('u2').ravel(),5123,'SCALAR'),'material':0}]});nodes.append({'name':f.__name__,'mesh':len(meshes)-1})
C,NN,O,M=atlas();ims=[img(C,True),img(NN),img(O),img(M)];Image.fromarray((np.clip(C**.45,0,1)*255).astype('u1')).save('/tmp/guns.jpg')
g={'asset':{'version':'2.0','generator':'fps-arena gunsmith'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':[{'name':'guns','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicRoughnessTexture':{'index':2}},'normalTexture':{'index':1},'occlusionTexture':{'index':2},'emissiveTexture':{'index':3},'emissiveFactor':[1,1,1]}],'images':[{'bufferView':view(d),'mimeType':'image/webp'} for d in ims],'textures':[{'source':i,'sampler':0} for i in range(4)],'samplers':[{'magFilter':9729,'minFilter':9987}],'accessors':accs,'bufferViews':views}
while len(buf)%4:buf.append(0)
g['buffers']=[{'byteLength':len(buf)}];s=json.dumps(g,separators=(',',':')).encode();s+=b' '*(-len(s)%4)
open('guns.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(s)+len(buf))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf));print('guns.glb',(28+len(s)+len(buf))//1024,'KB')
