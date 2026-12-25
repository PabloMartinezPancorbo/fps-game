# neon sign atlas: vertical blades, shop fronts, icon panels and a scan-line hologram face
import numpy as np,struct,json
from PIL import Image,ImageDraw,ImageFont,ImageFilter
F='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc';ft=lambda n,i=0:ImageFont.truetype(F,n,index=i)
M,P,C,R,A,G,W=(255,52,176),(164,72,255),(44,226,255),(255,58,92),(255,168,60),(70,255,170),(225,235,255)
at=np.zeros((2048,2048,3),'f4');rng=np.random.default_rng(3)
def neon(w,h,draw,bg=(7,5,16),glow=9,k=1.0,frame=None):# draw(d,layer) paints pure colour strokes on black
  L=Image.new('RGB',(w*2,h*2));d=ImageDraw.Draw(L);draw(d);L=L.resize((w,h),Image.LANCZOS);a=np.asarray(L).astype('f4')/255
  g=np.asarray(L.filter(ImageFilter.GaussianBlur(glow))).astype('f4')/255;g2=np.asarray(L.filter(ImageFilter.GaussianBlur(glow*.35))).astype('f4')/255
  m=a.max(2,keepdims=True);core=np.asarray(L.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))).astype('f4').max(2,keepdims=True)/255
  o=np.array(bg)/255+g*.95*k+g2*.55*k;o=o*(1-m)+m*(a*1.0+core*.42);return np.clip(o,0,1)
def fit(t,mw,mh,i):
  n=200
  while n>16:
    b=ft(n,i).getbbox(t)
    if b[2]-b[0]<=mw and b[3]-b[1]<=mh:break
    n-=3
  return ft(n,i),ft(n,i).getbbox(t)
def vert(t,c,i=0,c2=None,style=0):
  w,h=128,512
  def dr(d):
    c_=c2 or c;x0,x1,y0,y1=14,242,14,1010
    if style==0:d.rounded_rectangle((x0,y0,x1,y1),20,outline=c_,width=9)
    elif style==1:d.rectangle((x0,y0,x1,y1),outline=c_,width=6);d.rectangle((x0+14,y0+14,x1-14,y1-14),outline=c_,width=4)
    elif style==2:d.line((x0+4,y0,x0+4,y1),fill=c_,width=12);d.line((x1-4,y0,x1-4,y1),fill=c_,width=12)
    else:d.polygon([(x0,60),(128,y0),(x1,60),(x1,y1-46),(128,y1),(x0,y1-46)],outline=c_,width=9)
    n=len(t);top,bot=(74,950) if style==3 else (44,980);cell=(bot-top)/n;f,_=fit(max(t,key=lambda q:ft(100,i).getbbox(q)[2]),176,cell*.86,i)
    for k,ch in enumerate(t):
      b=f.getbbox(ch);hh=f.getbbox('国' if ord(ch)>999 else 'H');d.text((128-(b[0]+b[2])/2,top+cell*(k+.5)-(hh[1]+hh[3])/2),ch,font=f,fill=c)
  return neon(w,h,dr)
def horiz(t,c,i=0,c2=None,sub=None,style=0):
  def dr(d):
    c_=c2 or c
    if style==0:d.rounded_rectangle((12,12,1011,243),44,outline=c_,width=9)
    elif style==1:d.line((20,18,1004,18),fill=c_,width=9);d.line((20,238,1004,238),fill=c_,width=9)
    f,b=fit(t,900,118 if sub else 160,i);y=104 if sub else 128;d.text((512-(b[0]+b[2])/2,y-(b[1]+b[3])/2),t,font=f,fill=c)
    if sub:g,b=fit(sub,820,40,i);d.text((512-(b[0]+b[2])/2,200-(b[1]+b[3])/2),sub,font=g,fill=c_)
  return neon(512,128,dr)
def panel(k,c,c2):
  def dr(d):
    d.rectangle((18,18,493,493),outline=c,width=8);d.rectangle((40,40,471,471),outline=c2,width=4);x=y=256
    if k==0:
      for r_ in(165,120,75):d.polygon([(x,y-r_),(x+r_,y),(x,y+r_),(x-r_,y)],outline=c,width=9)
      d.ellipse((x-22,y-22,x+22,y+22),fill=c2)
    elif k==1:
      d.polygon([(256,96),(410,360),(102,360)],outline=c,width=10);d.polygon([(256,180),(340,325),(172,325)],outline=c2,width=9);d.line((110,410,402,410),fill=c2,width=9)
    elif k==2:
      for a in range(12):
        t=a*np.pi/6;d.line((x+70*np.cos(t),y+70*np.sin(t),x+(170 if a%2 else 130)*np.cos(t),y+(170 if a%2 else 130)*np.sin(t)),fill=c,width=11)
      d.ellipse((x-48,y-48,x+48,y+48),outline=c2,width=10)
    elif k==3:# bowl of noodles
      d.chord((106,170,406,470),0,180,outline=c,width=10);d.line((90,320,422,320),fill=c,width=10)
      for q in range(3):d.arc((150+q*70,190,200+q*70,250),90,270,fill=c2,width=8);d.arc((150+q*70,130,200+q*70,190),270,90,fill=c2,width=8)
      d.line((300,310,430,140),fill=c2,width=8);d.line((325,310,455,155),fill=c2,width=8)
    elif k==4:# eye
      d.arc((86,150,426,490),205,335,fill=c,width=11);d.arc((86,22,426,362),25,155,fill=c,width=11);d.ellipse((200,200,312,312),outline=c2,width=11);d.ellipse((238,238,274,274),fill=c2)
    elif k==5:# circuit skull-free robot head
      d.rounded_rectangle((136,150,376,350),40,outline=c,width=10);d.ellipse((186,215,236,265),fill=c2);d.ellipse((276,215,326,265),fill=c2);d.line((256,150,256,100),fill=c,width=9);d.ellipse((240,74,272,106),fill=c2);d.line((200,310,312,310),fill=c2,width=8);d.line((170,390,342,390),fill=c,width=9)
    elif k==6:
      f,b=fit('愛',300,300,0);d.text((256-(b[0]+b[2])/2,256-(b[1]+b[3])/2),'愛',font=f,fill=c)
    elif k==7:
      f,b=fit('龍',300,300,3);d.text((256-(b[0]+b[2])/2,256-(b[1]+b[3])/2),'龍',font=f,fill=c)
    elif k==8:
      for q in range(9):h=40+200*rng.random();d.rectangle((96+q*36,400-h,120+q*36,400),fill=c if q%3 else c2)
      d.line((90,410,430,410),fill=c2,width=8)
    elif k==9:
      f,b=fit('24',300,220,0);d.text((256-(b[0]+b[2])/2,230-(b[1]+b[3])/2),'24',font=f,fill=c);f,b=fit('HORAS',260,60,0);d.text((256-(b[0]+b[2])/2,390-(b[1]+b[3])/2),'HORAS',font=f,fill=c2)
    elif k==10:
      for r_ in range(5):d.arc((256-60-r_*28,256-60-r_*28,256+60+r_*28,256+60+r_*28),r_*50,r_*50+250,fill=c if r_%2 else c2,width=9)
    else:
      d.line((130,380,256,110,382,380),fill=c,width=11,joint='curve');d.line((180,300,332,300),fill=c2,width=10);d.line((256,110,256,60),fill=c2,width=9)
  return neon(256,256,dr,glow=7)
def put(a,x,y):at[y:y+a.shape[0],x:x+a.shape[1]]=a
V=[('電脳街',C,0,M,0),('ネオン横丁',M,0,P,1),('夜市ラーメン',R,0,A,2),('寿司バー',C,0,None,3),('未来銀行',P,0,C,0),('カラオケ',M,0,C,2),('東京電子',A,0,R,1),('サイバー医療',G,0,C,0),
('龍門酒家',R,3,A,3),('霓虹城',P,3,M,0),('機械修理',C,3,None,2),('幸運賭場',A,3,M,1),('數據交易',M,3,P,0),('天下第一',R,3,None,1),('네온거리',P,1,C,0),('심야식당',M,1,A,2),
('로봇수리',C,1,P,1),('HOTEL',M,0,C,0),('NOODLES',C,0,M,2),('ARCADE',P,0,M,1),('CHROME',W,0,P,0),('CYBERLAB',C,0,None,3),('FARMACIA',G,0,None,0),('TAPAS',A,0,R,1),
('CERVEZA',A,0,M,2),('MERCADO',M,0,None,0),('CORAZÓN',R,0,P,3),('PELUQUERÍA',C,0,M,1),('刺青',P,0,None,3),('酒吧',M,3,C,1),('質',A,0,None,0),('BAR 夜',P,0,C,2)]
for k,(t,c,i,c2,st) in enumerate(V):put(vert(t,c,i,c2,st),k%16*128,k//16*512)
H=[('ラーメン 一番',R,0,A,'OPEN 24H',0),('LA NOCHE ETERNA',M,0,P,'CANTINA · COCTELES',1),('NEON DISTRICT',C,0,M,'霓虹區',0),('電脳部品',C,0,None,'CYBER PARTS',1),('CHURRERÍA',A,0,R,'desde 2061',0),('SYNTH HEARTS',P,0,M,'music · 音楽 · música',1),('大吉大利',R,3,A,None,0),('노래방',M,1,C,'KARAOKE',0),
('ROBOT CLINIC',G,0,C,'로봇 병원',1),('EL GATO NEGRO',P,0,C,'黒猫',0),('夢のホテル',M,0,None,'DREAM HOTEL',1),('NO SLEEP CLUB',C,0,P,None,0),('茶館',G,3,A,'TEA HOUSE',0),('TAQUERÍA 88',A,0,M,'abierto siempre',1),('MEMORY BANK',W,0,C,'記憶銀行',1),('ORBITAL PASS',C,0,A,'軌道',0)]
for k,(t,c,i,c2,sub,st) in enumerate(H):put(horiz(t,c,i,c2,sub,st),k%4*512,1024+k//4*128)
cs=[(P,M),(M,P),(A,R),(R,A),(C,P),(C,M),(R,M),(A,R),(P,C),(M,C),(C,P),(M,W)]
for k in range(12):put(panel(k,*cs[k]),512+k%6*256,1536+k//6*256)
# hologram face from the AURA head sculpt: rasterise depth and light, then draw it with scan lines
b=open('../fps-game/art/aura/head.bin','rb').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);o=4+n;v,t=h['v'],h['t']
Q=np.frombuffer(b,'<f4',v*3,o+h['off'][0]).reshape(-1,3).astype('f8');T=np.frombuffer(b,'<u2',t*3,o+h['off'][4]).reshape(-1,3).astype(int);mt=np.frombuffer(b,'u1',v*2,o+h['off'][3]).reshape(-1,2)[:,0]
ang=np.radians(24);Rr=np.array([[np.cos(ang),0,np.sin(ang)],[0,1,0],[-np.sin(ang),0,np.cos(ang)]]);Q=(Q-[0,.02,0])@Rr.T;S=512;N=3500000;r=np.random.default_rng(1);a_,b_,c_=Q[T[:,0]],Q[T[:,1]],Q[T[:,2]];fn=np.cross(b_-a_,c_-a_);ar=np.linalg.norm(fn,axis=1)+1e-12;f=r.choice(len(T),N,p=ar/ar.sum());u=np.sqrt(r.random(N));w=r.random(N);p=a_[f]*(1-u)[:,None]+b_[f]*(u*(1-w))[:,None]+c_[f]*(u*w)[:,None]
_,wi=np.unique(np.round(Q,5),axis=0,return_inverse=True);wi=wi.ravel();vn=np.zeros((wi.max()+1,3))
for k in range(3):np.add.at(vn,wi[T[:,k]],fn)
vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-12;vn=vn[wi];nn=vn[T[f,0]]*(1-u)[:,None]+vn[T[f,1]]*(u*(1-w))[:,None]+vn[T[f,2]]*(u*w)[:,None]
sc=S*2.55;px=(S/2+p[:,0]*sc).astype(int);py=(S*.50-p[:,1]*sc).astype(int);ok=(px>=0)&(px<S)&(py>=0)&(py<S);od=np.argsort(p[ok,2]);I=np.zeros((S,S));D=np.full((S,S),-9.);E=np.zeros((S,S));li=np.array([-.5,.35,.8]);li/=np.linalg.norm(li)
sh=(nn[ok]@li).clip(0)*.85+.10+.5*(1-nn[ok][:,2].clip(0,1))**2;I[py[ok][od],px[ok][od]]=sh[od];D[py[ok][od],px[ok][od]]=p[ok,2][od];E[py[ok][od],px[ok][od]]=(mt[T[f[ok],0]]==1)[od]
yy,xx=np.mgrid[0:S,0:S];de=np.where(D>-9,D,-.1);lines=.5+.5*np.sin((yy+de*150)*2*np.pi/7);on=D>-9
fa=I*(.22+.95*lines**1.6)*on;im=np.stack([fa*.80,fa*.36,fa*1.15],-1)+(E*on)[...,None]*np.array([.9,.8,1.1]);fl=np.exp(-((yy-S*.98)/90.)**2)*.0
back=(.05+.05*np.sin(yy*2*np.pi/7))[...,None]*np.array([[[.6,.25,1.]]]);im=im+back;g=np.stack([np.asarray(Image.fromarray((np.clip(im[...,k],0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(7))) for k in range(3)],-1)/255.;im=im+g*.55
bd=np.minimum(np.minimum(xx,S-1-xx),np.minimum(yy,S-1-yy));im+=np.exp(-((bd-12)/3.)**2)[...,None]*np.array([.75,.35,1.])+np.exp(-((bd-12)/14.)**2)[...,None]*np.array([.22,.08,.4])
put(np.clip(im,0,1),0,1536)
Image.fromarray((np.clip(at,0,1)*255+.5).astype('u1')).save('neon.webp',quality=88,method=6);Image.open('neon.webp').resize((1400,1400),3).convert('RGB').save('/tmp/neon.jpg',quality=88)
