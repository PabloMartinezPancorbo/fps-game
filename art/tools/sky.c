// Equirect sky baker: volumetric clouds, lit terrain, planets, aurora. usage: sky theme W H out.raw
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
typedef struct{float x,y,z;}v3;
#define V(a,b,c) ((v3){a,b,c})
static inline v3 add(v3 a,v3 b){return V(a.x+b.x,a.y+b.y,a.z+b.z);}static inline v3 mul(v3 a,float k){return V(a.x*k,a.y*k,a.z*k);}static inline v3 had(v3 a,v3 b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline v3 nrm(v3 a){return mul(a,1/sqrtf(dot(a,a)));}static inline v3 mix(v3 a,v3 b,float t){return add(mul(a,1-t),mul(b,t));}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline unsigned hh(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*1442695041u;n=(n^(n>>13))*1274126177u;return n^(n>>16);}
static inline float hf(int x,int y,int z){return hh(x,y,z)*(1.f/4294967296.f);}
#define N 128
static float *vol,*wor;
static float vn(float x,float y,float z,int p){int i=floorf(x),j=floorf(y),k=floorf(z);float a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
#define H(u,v,w) hf(((i+u)%p+p)%p,((j+v)%p+p)%p,((k+w)%p+p)%p)
 float r=0;for(int n=0;n<8;n++){int u=n&1,v=(n>>1)&1,w=n>>2;r+=H(u,v,w)*(u?a:1-a)*(v?b:1-b)*(w?c:1-c);}return r;}
static float wn(float x,float y,float z,int p){int i=floorf(x),j=floorf(y),k=floorf(z);float m=9;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){int u=((i+a)%p+p)%p,v=((j+b)%p+p)%p,w=((k+c)%p+p)%p;float dx=i+a+hf(u,v,w)-x,dy=j+b+hf(u+91,v,w)-y,dz=k+c+hf(u,v+57,w)-z,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}return 1-cl(sqrtf(m),0,1);}
static inline float tri(const float*v,float x,float y,float z){x=(x-floorf(x))*N;y=(y-floorf(y))*N;z=(z-floorf(z))*N;int i=x,j=y,k=z;float a=x-i,b=y-j,c=z-k;i&=N-1;j&=N-1;k&=N-1;int I=(i+1)&(N-1),J=(j+1)&(N-1),K=(k+1)&(N-1);
#define A(i,j,k) v[((k)*N+(j))*N+(i)]
 return (1-c)*((1-b)*((1-a)*A(i,j,k)+a*A(I,j,k))+b*((1-a)*A(i,J,k)+a*A(I,J,k)))+c*((1-b)*((1-a)*A(i,j,K)+a*A(I,j,K))+b*((1-a)*A(i,J,K)+a*A(I,J,K)));}
typedef struct{const char*n;float sel,saz;v3 sun,zen,hor,haze,camb;float cov,dens,base,top,cirrus;v3 circ;float star;v3 neb;float nebk;float pel,paz,prad;v3 pcol;float ring;float aur;float tamp;int ttype;v3 tlow,thigh;float snow,sunsz,glow,expo,fog;float seed;}Th;
static Th TH[]={
{"day",36,205,{3.6,3.3,2.8},{.075,.215,.56},{.50,.68,.86},{.66,.77,.86},{.42,.55,.72},.47,1.0,1500,3900,.35,{.9,.95,1},0,{0,0,0},0,0,0,0,{0,0,0},0,0,1500,0,{.10,.16,.07},{.30,.29,.27},.72,.6,.35,1.0,1.0,3},
{"dusk",5.5,205,{4.2,1.75,.75},{.055,.085,.27},{.98,.46,.27},{.80,.40,.33},{.20,.17,.30},.50,1.0,1500,4300,.6,{1,.55,.45},.25,{0,0,0},0,24,150,3.2,{.75,.68,.72},0,0,1600,0,{.07,.08,.07},{.20,.15,.15},.8,.8,.9,1.0,1.1,17},
{"foundry",8,235,{4.6,1.9,.55},{.075,.055,.055},{.80,.34,.10},{.52,.24,.10},{.13,.085,.07},.60,1.4,1100,4200,.2,{.8,.4,.2},0,{0,0,0},0,0,0,0,{0,0,0},0,0,2300,1,{.045,.036,.032},{.10,.07,.055},9,.9,1.1,1.05,1.7,29},
{"waste",17,60,{3.0,2.35,1.6},{.10,.15,.22},{.72,.57,.38},{.62,.49,.34},{.28,.28,.27},.33,.8,2300,4300,.8,{1,.85,.65},.15,{0,0,0},0,26,-22,13,{1.02,.74,.50},1,0,1250,2,{.33,.19,.10},{.52,.32,.18},9,.6,.6,1.0,1.5,41},
{"citadel",7,250,{2.6,2.5,2.7},{.016,.055,.14},{.26,.52,.66},{.24,.44,.56},{.10,.18,.27},.36,.9,1700,3700,.6,{.6,.8,1},.8,{0,0,0},0,30,20,4.2,{.72,.85,.95},0,1.0,2700,0,{.10,.15,.20},{.62,.72,.82},.10,.5,.5,1.05,1.0,53},
{"reaper",31,14,{1.7,.50,.42},{.020,.009,.017},{.30,.060,.055},{.17,.042,.045},{.055,.026,.040},.53,1.4,1000,4600,.1,{.5,.1,.1},.5,{0,0,0},0,31,14,8.5,{1.35,.30,.16},0,0,2100,1,{.030,.019,.026},{.075,.04,.05},9,0,.35,1.15,1.3,67},
{"omega",24,8,{.50,.66,1.30},{.007,.014,.045},{.17,.12,.24},{.06,.08,.17},{.022,.034,.085},.52,1.2,1300,5000,.5,{.35,.42,.8},1.2,{.34,.16,.80},.8,40,100,10,{.62,.66,.80},0,0,1900,0,{.035,.04,.06},{.10,.11,.16},.75,0,.4,1.15,1.1,83},
{"crimson",25,180,{4.2,.75,.30},{.040,.004,.008},{.80,.085,.035},{.46,.045,.03},{.12,.014,.018},.50,1.4,1000,4800,.2,{.9,.15,.1},0,{0,0,0},0,25,180,9.5,{0,0,0},0,0,2500,1,{.045,.012,.012},{.12,.025,.02},9,0,1.6,1.05,1.6,97},
{"arachnid",19,-140,{1.5,1.15,2.3},{.016,.010,.045},{.21,.10,.36},{.14,.08,.26},{.065,.050,.13},.42,1.1,1500,4300,.5,{.5,.35,.8},1.2,{.55,.16,.85},1.0,28,-150,10,{.55,.42,.78},1,0,2400,1,{.035,.028,.055},{.10,.07,.15},9,0,.35,1.15,1.1,113}};
static Th T;static v3 S,PD;static int W,Hh;static float*out;static float*hm;
#define HM 2048
#define EXT 44000.f
static float n2(float x,float y,int o,int ridge,int seed){float s=0,a=.5,t=0;for(int i=0;i<o;i++){int p=1<<20;float v=vn(x+50,y+50,seed+i*7+.5f,p);if(ridge){v=1-fabsf(2*v-1);v*=v;}s+=a*v;t+=a;a*=.5;x=x*2.03f+17;y=y*2.03f+9;}return s/t;}
static float hgt(float x,float z){float u=(x/EXT+.5f)*HM,v=(z/EXT+.5f)*HM;if(u<1||v<1||u>HM-2||v>HM-2)return 0;int i=u,j=v;float a=u-i,b=v-j;return (1-b)*((1-a)*hm[j*HM+i]+a*hm[j*HM+i+1])+b*((1-a)*hm[(j+1)*HM+i]+a*hm[(j+1)*HM+i+1]);}
static void mkh(){for(int j=0;j<HM;j++)for(int i=0;i<HM;i++){float x=(i/(float)HM-.5f)*EXT,z=(j/(float)HM-.5f)*EXT,r=sqrtf(x*x+z*z),m=ss(3500,9500,r),h;
 if(T.ttype==2){float b=n2(x/5200,z/5200,3,0,T.seed),q=ss(.50,.53,b)*.55+ss(.60,.625,b)*.45;h=q*(1+.10*n2(x/500,z/500,4,0,5))+.05*n2(x/900,z/900,4,0,9);}
 else{float a=n2(x/7000,z/7000,8,1,T.seed),b=n2(x/14000,z/14000,2,0,T.seed+3);h=powf(a,T.ttype==1?1.6f:1.25f)*(.45+1.1*b);if(T.ttype==1)h*=1.05;}
 hm[j*HM+i]=h*m*T.tamp;}}
static v3 skyc(v3 d){float e=cl(d.y,0,1),k=powf(1-e,5.5f);v3 c=mix(T.zen,T.hor,cl(k*1.0f+.10f*powf(1-e,1.6f),0,1));float c1=cl(dot(d,S),0,1);c=add(c,mul(T.sun,T.glow*(.05f*powf(c1,6)+.10f*powf(c1,40)*1.5f+.35f*powf(c1,700))));return c;}
static float cden(v3 p,float h,int hi){float hn=(h-T.base)/(T.top-T.base);if(hn<0||hn>1)return 0;float s=1/14000.f;float b=tri(vol,p.x*s+T.seed*.13f,p.y*s*.7f,p.z*s+T.seed*.07f);float sh=ss(0,.10,hn)*(1-ss(.28f+.55f*b,1,hn));float d=b*sh-(1-T.cov)*.80f;if(d<=0)return 0;d=d/(T.cov+.12f);float w=tri(wor,p.x/3300.f,p.y/3300.f,p.z/3300.f);d-=(1-w)*.32f*(1-d);if(hi&&d>0){float w2=tri(wor,p.x/780.f,p.y/780.f,p.z/780.f);d-=(1-w2)*.20f*(1-cl(d*1.6f,0,1));}return cl(d*2.2f,0,1)*T.dens;}
#define RE 6371000.f
static float shell(v3 d,float h){float b=d.y*RE;return -b+sqrtf(b*b+2*RE*h+h*h);}
static v3 render(v3 d,int px,int py){
 v3 col=skyc(d);float c1=dot(d,S);
 if(T.star>0&&d.y>0){float f=0;for(int o=0;o<2;o++){float q=o?240:120;v3 a=mul(d,q);int i=floorf(a.x),j=floorf(a.y),k=floorf(a.z);float r=hf(i,j,k+o*99);if(r>.985f){float bx=i+.25f+.5f*hf(i+7,j,k),by=j+.25f+.5f*hf(i,j+7,k),bz=k+.25f+.5f*hf(i,j,k+7);float dx=a.x-bx,dy=a.y-by,dz=a.z-bz;f+=expf(-(dx*dx+dy*dy+dz*dz)*(o?18:26))*(.3f+1.7f*hf(k,i,j))*(o?.5f:1);}}col=add(col,mul(V(.9,.95,1.1),f*T.star*ss(.02,.35,d.y)));}
 if(T.nebk>0){float n=0,a=.5,q=1.3f;v3 w=d;for(int o=0;o<6;o++){n+=a*tri(vol,w.x*q*.5f+.3f,w.y*q*.5f,w.z*q*.5f+.7f);a*=.55f;q*=2.1f;}float m=ss(.50,.95,n),b=expf(-powf((d.x*.45f+d.y*.75f-d.z*.35f-.35f)*2.4f,2));col=add(col,mul(mix(T.neb,V(.15,.35,1.0),ss(.4,.8,tri(vol,d.x*.4f,d.y*.4f+.5f,d.z*.4f))),(m*.9f+.12f)*b*.55f*T.nebk));}
 float pc=T.prad>0?dot(d,PD):-1,occ=0;
 if(T.prad>0){float R=T.prad*M_PI/180,sR=sinf(R);v3 up=V(0,1,0),r=nrm(V(PD.z,0,-PD.x)),u=V(r.y*PD.z-r.z*PD.y,r.z*PD.x-r.x*PD.z,r.x*PD.y-r.y*PD.x);if(u.y<0)u=mul(u,-1);float X=dot(d,r)/sR,Y=dot(d,u)/sR;float rr=X*X+Y*Y;
  if(pc>0){float hal=expf(-(sqrtf(rr)-1)*(T.pcol.x>1?2.2f:3.5f));if(rr>1&&T.pcol.x+T.pcol.y>0)col=add(col,mul(T.pcol,.16f*cl(hal,0,1)));
   if(rr<1.02f){float Z=sqrtf(cl(1-rr,0,1));v3 n=add(add(mul(r,X),mul(u,Y)),mul(PD,-Z));float l=T.pcol.x>1?1:cl(dot(n,nrm(add(S,V(.35,.35,.1))))*1.4f+.12f,.03,1);float e=ss(1.02,.985,rr);
     float band=T.ring>0?.72f+.38f*tri(vol,Y*.45f+.04f*tri(wor,X*.3f,Y*.5f,.1f)*3,.3f,.4f)+.12f*sinf(Y*26+3*tri(vol,X*.2f,Y*.5f,.2f)):.55f+.75f*tri(vol,n.x*.55f+.2f,n.y*.55f,n.z*.55f)-.32f*ss(.62,.85,tri(wor,n.x*.7f,n.y*.7f,n.z*.7f));
     v3 c=mul(T.pcol,l*band*.95f);if(T.pcol.x+T.pcol.y==0){c=V(0,0,0);}c=add(c,mul(col,T.pcol.x+T.pcol.y==0?0:.35f));col=mix(col,c,e);occ=e;}
   if(T.pcol.x+T.pcol.y==0){float q=sqrtf(rr);col=add(col,mul(T.sun,expf(-fabsf(q-1.03f)*16)*(q>1?1.4f:.25f)*(.6f+.6f*tri(vol,atan2f(Y,X)*.3f,q*.2f,.3f))+(q>1?.35f*expf(-(q-1)*1.6f):0)));}
   if(T.ring>0){float a=.42f,Xr=X*cosf(a)+Y*sinf(a),Yr=(-X*sinf(a)+Y*cosf(a))/.23f,q=sqrtf(Xr*Xr+Yr*Yr);if(q>1.35f&&q<2.35f&&!(rr<1&&Yr>0)){float k=ss(1.35,1.42,q)*(1-ss(2.2,2.35,q))*(.35f+.65f*tri(vol,q*2.3f,.2f,.7f))*(fabsf(q-1.92f)<.035f?.15f:1);col=mix(col,mul(T.pcol,1.0f),k*.62f);}}}}
 if(T.sunsz>0)col=add(col,mul(T.sun,6*ss(cosf(T.sunsz*1.15f*M_PI/180),cosf(T.sunsz*.85f*M_PI/180),c1)));
 if(T.aur>0&&d.y>.03f){v3 A=V(0,0,0);for(int i=0;i<44;i++){float h=90000+i*3200,t=h/(d.y+.12f);float x=d.x*t/420000,z=d.z*t/420000;float w=tri(vol,x*.35f+.1f,.2f,z*.35f),q=tri(vol,x*1.1f+w*1.3f,.6f,z*.5f+w);float b=expf(-powf((q-.52f)*17,2))*(.35f+.65f*tri(vol,x*7,.9f,z*7));A=add(A,mul(mix(V(.10,1.0,.55),V(.45,.25,1.0),i/44.f),b*expf(-i*.05f)*.085f));}col=add(col,mul(A,T.aur*ss(.03,.2,d.y)*1.5f));}
 // cirrus
 if(d.y>.01f&&T.cirrus>0){float t=shell(d,8500);float x=d.x*t,z=d.z*t;float a=tri(vol,x/60000,.2f,z/24000),b=tri(vol,x/11000+a*.7f,.5f,z/4200+a),c=ss(.46,.9,a*.55f+b*.55f)*T.cirrus*ss(.01,.16,d.y);col=mix(col,add(had(T.cirrus>0?T.circ:T.hor,mix(T.camb,mul(T.sun,.30f),.55f+.45f*c1)),mul(T.hor,.10f)),c*.55f*(1-occ*.6f));}
 // cumulus
 if(d.y>.004f){float t0=shell(d,T.base),t1=shell(d,T.top);if(t0<90000){if(t1>t0+22000)t1=t0+22000;int n=d.y<.12?110:84;float dt=(t1-t0)/n,j=hf(px,py,3);float Tr=1;v3 L=V(0,0,0);float mu=c1,g=.62f,ph=.55f*(1-g*g)/powf(1+g*g-2*g*mu,1.5f)*.5f+.45f;float tt=0,wt=0;
  for(int i=0;i<n&&Tr>.015f;i++){float t=t0+(i+j)*dt;v3 p=mul(d,t);float h=p.y+t*t*(1-d.y*d.y)/(2*RE);float D=cden(p,h,1);if(D<=.002f)continue;float od=0;float sst=90;for(int k=0;k<6;k++){v3 q=add(p,mul(S,sst*(k+.5f)));float qh=h+S.y*sst*(k+.5f);od+=cden(q,qh,k<2)*sst;sst*=1.55f;}
   float ex=D*.0065f,sh=.72f*expf(-od*.0050f)+.28f*expf(-od*.0011f),pw=1-.55f*expf(-D*7);float hn=(h-T.base)/(T.top-T.base);v3 li=add(mul(T.sun,sh*ph*pw*.46f),mul(T.camb,.55f+.75f*hn));float a=1-expf(-ex*dt);L=add(L,mul(li,a*Tr));tt+=t*a*Tr;wt+=a*Tr;Tr*=1-a;}
  if(wt>0){float z=tt/wt,f=1-expf(-z/42000*T.fog);v3 bg=skyc(d);L=mix(L,mul(bg,1-Tr),cl(f,0,1));col=add(mul(col,Tr),L);}}}
 // terrain
 if(d.y<.30f){float t=3000;float pt=t;for(int i=0;i<260&&t<21500;i++){float y=2+d.y*t;float h=hgt(d.x*t,d.z*t);if(y<h){float a=pt,b=t;for(int k=0;k<7;k++){float m=(a+b)/2;if(2+d.y*m<hgt(d.x*m,d.z*m))b=m;else a=m;}t=b;float x=d.x*t,z=d.z*t,e=30;h=hgt(x,z);v3 n=nrm(V(hgt(x-e,z)-hgt(x+e,z),2*e,hgt(x,z-e)-hgt(x,z+e)));float sh=1;for(int k=1;k<14;k++){float s=70*k*k*.35f+60;if(hgt(x+S.x*s,z+S.z*s)>h+S.y*s+6){sh=.0f;break;}}
     float l=cl(dot(n,S),0,1)*sh;float hn=h/T.tamp;float rk=tri(vol,x/900,h/500,z/900);v3 al=mix(T.tlow,T.thigh,ss(.12,.7,hn+.5f*(rk-.5f)));if(T.ttype==2)al=mul(al,.72f+.5f*ss(.35,.65,tri(vol,.2f,h/260.f,.5f+x/30000)));al=mul(al,.75f+.5f*rk);
     float sn=ss(T.snow-.10f,T.snow+.10f,hn+.25f*(rk-.5f))*ss(.62,.8,n.y);al=mix(al,V(.80,.86,.93),sn);
     v3 c=had(al,add(mul(T.sun,l*.85f),mul(T.camb,.8f+.5f*n.y)));if(T.ttype==1&&(T.expo>1.04f)&&T.sun.x>2.5f){float cr=ss(.70,.80,tri(wor,x/2600,.3f,z/2600))*ss(.35,.12,hn);c=add(c,mul(V(1.8,.38,.05),cr*.5f));}
     float f=.92f*(1-expf(-.8f*powf((t-2000)/ (15000/T.fog),1.15f)*1.15f-.12f*T.fog));v3 fc=mix(T.haze,skyc(nrm(V(d.x,.02f,d.z))),.5f);col=mix(c,fc,cl(f*(1-.45f*ss(0,2200,h)),0,1));goto done;}pt=t;t+=cl((y-h)*.9f,16,260);}
  if(d.y<0)col=mix(T.haze,T.hor,.3f);}
 done:;float hz=expf(-fabsf(d.y)*26)*.55f;col=mix(col,mix(T.haze,T.hor,.4f),hz*cl(T.fog*.6f,0,1));return mul(col,T.expo);}
static int next=0;static pthread_mutex_t mx=PTHREAD_MUTEX_INITIALIZER;
static void*work(void*a){for(;;){pthread_mutex_lock(&mx);int y=next++;pthread_mutex_unlock(&mx);if(y>=Hh)return 0;for(int x=0;x<W;x++){v3 c=V(0,0,0);float v=1-(y+.5f)/Hh;float e=-2.5f+92.5f*powf(v,1.6f);e=e>90?90:e;e*=M_PI/180;float az=(x+.5f)/W*2*M_PI;c=render(V(cosf(e)*sinf(az),sinf(e),cosf(e)*cosf(az)),x,y);out[(y*W+x)*3]=c.x;out[(y*W+x)*3+1]=c.y;out[(y*W+x)*3+2]=c.z;}}}
int main(int c,char**v){int id=-1;for(int i=0;i<9;i++)if(!strcmp(TH[i].n,v[1]))id=i;T=TH[id];W=atoi(v[2]);Hh=atoi(v[3]);out=malloc(W*Hh*12);hm=malloc(HM*HM*4);
 FILE*f=fopen("noise.bin","rb");vol=malloc(N*N*N*4);wor=malloc(N*N*N*4);if(f){fread(vol,4,N*N*N,f);fread(wor,4,N*N*N,f);fclose(f);}else{for(int k=0;k<N;k++)for(int j=0;j<N;j++)for(int i=0;i<N;i++){float s=0,a=.5;for(int o=0;o<5;o++){int p=4<<o;s+=a*vn(i*p/(float)N,j*p/(float)N,k*p/(float)N,p);a*=.5;}float w=0;a=.625;for(int o=0;o<3;o++){int p=6<<o;w+=a*wn(i*p/(float)N,j*p/(float)N,k*p/(float)N,p);a*=.4;}A(i,j,k);vol[(k*N+j)*N+i]=cl((s-.485f)*1.9f+.5f,0,1);wor[(k*N+j)*N+i]=w;}f=fopen("noise.bin","wb");fwrite(vol,4,N*N*N,f);fwrite(wor,4,N*N*N,f);fclose(f);}
 float e=T.sel*M_PI/180,a=T.saz*M_PI/180;S=V(cosf(e)*sinf(a),sinf(e),cosf(e)*cosf(a));e=T.pel*M_PI/180;a=T.paz*M_PI/180;PD=V(cosf(e)*sinf(a),sinf(e),cosf(e)*cosf(a));mkh();
 pthread_t t[2];for(int i=0;i<2;i++)pthread_create(t+i,0,work,0);for(int i=0;i<2;i++)pthread_join(t[i],0);f=fopen(v[4],"wb");fwrite(out,12,W*Hh,f);fclose(f);printf("%s sun %.3f %.3f %.3f\n",T.n,S.x,S.y,S.z);}
