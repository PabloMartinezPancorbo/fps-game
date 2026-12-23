/* ArenaAura: a talking holographic human head in its own small WebGL canvas.
   load() once; show(parent,{text,envelope,duration,finale}) returns a view; view.update(t,dt,{amp,corruption,label}); view.dispose(). */
(function(root){
'use strict';
const A={base:'art/',data:null,ready:false},clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
A.load=function(base){
    if(A.promise)return A.promise;A.base=base||A.base;
    if(!root.THREE||typeof fetch==='undefined')return A.promise=Promise.reject(new Error('AURA needs Three.js'));
    const skin=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('AURA skin'));i.src=A.base+'aura/skin.webp?v=5.4';});
    return A.promise=Promise.all([fetch(A.base+'aura/head.bin?v=5.4').then(r=>{if(!r.ok)throw new Error('AURA head '+r.status);return r.arrayBuffer();}),skin]).then(([b,img])=>{
        const n=new DataView(b).getUint32(0,true),m=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,at=i=>o+m.off[i];
        const morphs={};m.morphs.forEach((q,i)=>morphs[q.n]={i:new Uint16Array(b,at(5+i*2),q.k),d:new Int16Array(b,at(6+i*2),q.k*3),s:q.s});
        A.data={v:m.v,w:m.w,pos:new Float32Array(b,at(0),m.v*3),uv:new Uint16Array(b,at(1),m.v*2),weld:new Uint16Array(b,at(2),m.v),mat:new Uint8Array(b,at(3),m.v*2),index:new Uint16Array(b,at(4),m.t*3),morphs,img};A.ready=true;return A;
    });
};
/* Approximate speech shapes from spelling; timing comes from the loudness of the real recording. */
const SHAPE={a:'aa',e:'E',i:'I',o:'O',u:'U',w:'U',r:'U',q:'U',y:'I',m:'PP',b:'PP',p:'PP',f:'FF',v:'FF',s:'SS',z:'SS',c:'SS',x:'SS',j:'SS',g:'DD',k:'DD',d:'DD',t:'DD',n:'DD',l:'DD',h:'E'};
function script(text){const s=(text||'').toLowerCase().replace(/ou|oo|ow/g,'u').replace(/ee|ea/g,'i').replace(/th/g,'t').replace(/[^a-z]/g,'').replace(/(.)\1/g,'$1').replace(/([bcdfgklnprstvxz])e(?=$)/g,'$1');const o=[];for(const c of s)if(SHAPE[c])o.push([SHAPE[c],'aeiou'.includes(c)?1.5:.8]);let t=0;return o.map(([k,w])=>{const a=t;t+=w;return {k,a,b:t};}).concat({end:t});}
const VERT=`varying vec3 vN;varying vec3 vP;varying vec3 vV;varying vec2 vU;varying float vM;varying float vA;varying vec3 vO;attribute vec2 mat;void main(){vU=uv;vM=mat.x;vA=mat.y/255.;vO=normal;vP=position;vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vV=-p.xyz;gl_Position=projectionMatrix*p;}`;
const FRAG=`uniform sampler2D skin;uniform float t,c,power,glass;uniform vec3 deep,midc,hot;varying vec3 vN;varying vec3 vP;varying vec3 vV;varying vec2 vU;varying float vM;varying float vA;varying vec3 vO;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec4 q=texture2D(skin,vU);vec3 N=normalize(vN),V=normalize(vV);
    vec3 dx=dFdx(vV),dy=dFdy(vV);vec2 ux=dFdx(vU),uy=dFdy(vU);vec3 T=dx*uy.y-dy*ux.y,B=dy*ux.x-dx*uy.x;float inv=inversesqrt(max(dot(T,T),dot(B,B))+1e-20);
    if(vM<.5)N=normalize(N-(T*(q.g-.5)-B*(q.b-.5))*inv*1.5);
    vec3 L=normalize(vec3(-.55,.55,.75)),K=normalize(vec3(.85,.15,.35));
    float ao=mix(1.,vA*vA,.92),wrap=clamp(dot(N,L)*.72+.28,0.,1.),key=wrap*wrap*(3.-2.*wrap),kick=pow(clamp(dot(N,K),0.,1.),3.)*.42,F=pow(1.-clamp(dot(N,V),0.,1.),3.2);
    float spec=pow(clamp(dot(reflect(-L,N),V),0.,1.),11.)*.20;
    float tex=mix(.12,1.72,q.r);float lum=((key*.86+.055)*tex+spec)*ao+kick*ao;
    // engraved light: fine contour lines that wrap the form and thicken with brightness
    float s=(vP.y+vP.z*.42)*400.;float w=fwidth(s);float tri=abs(fract(s)-.5)*2.;float cover=clamp(.34+lum*.85,0.,1.);float line=smoothstep(cover+w,cover-w,tri);
    float side=abs(dot(normalize(vO),vec3(0.,.922,.387)));line=mix(line,cover,max(smoothstep(.62,1.3,w),smoothstep(.80,.95,side)));
    float eye=step(.5,vM)*step(vM,1.5),mouth=step(1.5,vM);
    float glow=lum*mix(.46,1.20,line)+F*.42*(.4+.6*ao);
    vec3 col=mix(deep,midc,smoothstep(.03,.70,glow));col=mix(col,hot,smoothstep(.50,1.35,glow));
    if(eye>.5){float iris=1.-smoothstep(.30,.62,q.r),pupil=1.-smoothstep(.04,.16,q.r);col=mix(vec3(.93,.88,1.),midc*vec3(.75,.85,1.),iris*.85)*(.72+.45*vA);col=mix(col,deep*.6,pupil*.8);col+=hot*pow(clamp(dot(reflect(-L,N),V),0.,1.),60.);col=mix(col,hot*1.15,c*.75);glow=1.4;}
    if(mouth>.5){float teeth=smoothstep(.45,.85,q.r);col=mix(deep*.35+midc*.22*q.r,mix(midc,hot,.85)*.95,teeth)*(.62+.38*vA);}
    float sweep=exp(-pow((vP.y-(.24-mod(t*.11,.62)))*46.,2.));col+=midc*sweep*.55;
    float fl=.95+.05*sin(t*43.)*sin(t*7.3);float fade=smoothstep(-.135,-.050,vP.y-abs(vP.x)*.22);
    float a=mix(.90,1.,line)*mix(line*.8,1.,smoothstep(-.09,.0,vP.y));a*=fade*mix(1.,mix(.38,.86,smoothstep(.15,1.25,glow)),glass);
    gl_FragColor=vec4(col*fl*power,1.)*a*power;}`;
const PV='varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const PANEL=`uniform float t,c,amp,glass;uniform vec3 deep,midc,hot;varying vec2 u;float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
void main(){vec2 p=(u-.5)*vec2(1.,1.22);vec2 e=vec2(.455,.565);float d=box(p,e);float in_=smoothstep(.004,-.004,d);
    float ln=.5+.5*sin((p.y+.06*cos(p.x*5.))*420.);float halo=exp(-dot(p-vec2(0.,.05),p-vec2(0.,.05))*7.);
    vec3 col=deep*(.42+.75*halo)+midc*halo*.24*(.55+.45*ln);float a=in_*(mix(.84,.46,glass)+.08*ln*halo);
    float edge=exp(-abs(d)*260.)+.22*exp(-abs(d)*60.);float inner=exp(-abs(box(p,e-.028))*420.)*.5;
    float corner=smoothstep(.30,.36,abs(p.x))*smoothstep(.41,.47,abs(p.y));vec3 ec=mix(midc,hot,corner*.8);col+=ec*(edge*(.55+corner*.7)+inner*.7*in_);a=max(a,clamp(edge*(.6+corner*.4)+inner*.4*in_,0.,1.));
    // voice bars along both sides
    for(int k=0;k<2;k++){float x=(k==0?-.400:.400)-p.x;float row=floor(p.y*46.);float len=.012+.034*amp*(.35+.65*fract(sin(row*17.3+floor(t*13.)*3.1)*43.7));float on=step(abs(x),len)*step(.35,fract(p.y*46.))*step(abs(p.y),.24);col+=mix(midc,hot,.35)*on*.8;a=max(a,on*.85);}
    float roll=smoothstep(.03,.0,abs(fract(u.y*.7+t*.09)-.5))*in_;col+=midc*roll*.10;
    gl_FragColor=vec4(col*a,a);}`;
const o_fov=14.6;
A.show=function(parent,opt){
    const D=A.data,canvas=document.createElement('canvas');canvas.setAttribute('aria-label','AURA, a holographic human face');canvas.style.cssText='position:absolute;pointer-events:none;';parent.appendChild(canvas);
    let r;try{r=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});}catch(e){canvas.remove();throw e;}
    r.outputEncoding=THREE.LinearEncoding;r.setClearColor(0,0);
    const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(o_fov,1/1.22,.1,10),C={deep:new THREE.Color(),midc:new THREE.Color(),hot:new THREE.Color()},time={value:0},corrupt={value:0},amp={value:0},power={value:0};
    const tex=new THREE.Texture(D.img);tex.flipY=false;tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.anisotropy=4;tex.needsUpdate=true;
    const g=new THREE.BufferGeometry(),pos=new Float32Array(D.pos),nor=new Float32Array(D.v*3),acc=new Float32Array(D.w*3);
    g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('normal',new THREE.BufferAttribute(nor,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('uv',new THREE.BufferAttribute(D.uv,2,true));g.setAttribute('mat',new THREE.BufferAttribute(D.mat,2));g.setIndex(new THREE.BufferAttribute(D.index,1));
    const uni=Object.assign({skin:{value:tex},t:time,c:corrupt,amp,power,glass:{value:opt.finale?.35:1}},{deep:{value:C.deep},midc:{value:C.midc},hot:{value:C.hot}}),blend={transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,extensions:{derivatives:true}};
    const head=new THREE.Mesh(g,new THREE.ShaderMaterial(Object.assign({uniforms:uni,vertexShader:VERT,fragmentShader:FRAG},blend)));head.frustumCulled=false;const pivot=new THREE.Group();head.position.set(0,-.02,.02);pivot.add(head);pivot.position.y=.02;scene.add(pivot);
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(1,1.22),new THREE.ShaderMaterial(Object.assign({uniforms:uni,vertexShader:PV,fragmentShader:PANEL,depthWrite:false},blend)));panel.position.z=-.25;panel.renderOrder=-1;scene.add(panel);
    // drifting motes
    const N=70,mp=new Float32Array(N*3);for(let i=0;i<N;i++)mp.set([Math.sin(i*12.9)*.21,Math.sin(i*78.2)*.27,Math.sin(i*37.7)*.12],i*3);const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(mp,3));
    const motes=new THREE.Points(mg,new THREE.ShaderMaterial(Object.assign({uniforms:Object.assign({px:{value:3}},uni),depthWrite:false,vertexShader:'uniform float t,px;varying float b;void main(){vec3 p=position;p.y=mod(p.y+t*.018*(1.+fract(p.x*31.))+.27,.54)-.27;p.x+=sin(t*.5+p.y*20.)*.006;b=.35+.65*fract(p.z*91.)*(.6+.4*sin(t*3.+p.x*90.));gl_PointSize=px*(.6+fract(p.x*57.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'uniform vec3 hot;varying float b;void main(){float a=b*smoothstep(1.,.2,length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(hot*a,a);}'},blend)));motes.frustumCulled=false;scene.add(motes);
    const view={canvas,opt,w:{},born:0,eyeBase:.0,gaze:[0,0],goal:[0,0],next:0,blink:0,nextBlink:1.4};let gone=false,cum=null;const seq=script(opt.text),W=view.w;
    if(opt.envelope&&opt.duration){cum=[0];for(let i=0;i<opt.duration*20;i++)cum.push(cum[i]+Math.pow(opt.envelope(i/20),.7));}
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!gone&&view.onlost)view.onlost();});
    view.place=()=>{const w=parent.clientWidth||innerWidth,h=parent.clientHeight||innerHeight,tall=h>w,box=opt.finale?{y:.06,h:.78}:tall?{y:.265,h:.36}:{y:.05,h:.72};let H=h*box.h,X=H/1.22;const max=w*(tall?.80:.42);if(X>max){X=max;H=X*1.22;}
        canvas.style.width=X+'px';canvas.style.height=H+'px';canvas.style.left=(w-X)/2+'px';canvas.style.top=(h*box.y+(h*box.h-H)/2)+'px';const key=X|0;if(view.size!==key){view.size=key;const d=Math.min(root.devicePixelRatio||1,2);r.setPixelRatio(Math.min(d,900/X));r.setSize(X,H,false);motes.material.uniforms.px.value=X*r.getPixelRatio()/130;}view.bottom=(h*box.y+(h*box.h+H)/2);view.top=h*box.y+(h*box.h-H)/2;};
    const set=(k,v,q)=>{W[k]=(W[k]||0)+(v-(W[k]||0))*q;};
    function deform(){
        pos.set(D.pos);for(const k in W){const v=W[k],m=D.morphs[k];if(!m||Math.abs(v)<.004)continue;const s=v*m.s,ii=m.i,d=m.d;for(let i=0,j=0;i<ii.length;i++,j+=3){const o=ii[i]*3;pos[o]+=d[j]*s;pos[o+1]+=d[j+1]*s;pos[o+2]+=d[j+2]*s;}}
        acc.fill(0);const I=D.index,w=D.weld;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(let k=0;k<3;k++){const o=w[I[i+k]]*3;acc[o]+=x;acc[o+1]+=y;acc[o+2]+=z;}}
        for(let i=0;i<D.v;i++){const o=w[i]*3,l=1/(Math.hypot(acc[o],acc[o+1],acc[o+2])||1);nor[i*3]=acc[o]*l;nor[i*3+1]=acc[o+1]*l;nor[i*3+2]=acc[o+2]*l;}
        g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;
    }
    view.update=(t,dt,s)=>{
        if(gone)return;view.born+=dt;const c=s.corruption||0,a=clamp(s.amp),q=Math.min(1,dt*22),slow=Math.min(1,dt*5),now=view.born;time.value=now;corrupt.value=c;amp.value+=(a-amp.value)*q;power.value=smooth(0,.7,now)*(now<.7&&Math.sin(now*70)>.55?.55:1);
        // speech
        let shape='aa',end=seq[seq.length-1].end,beat=0;if(cum&&end){const i=clamp(t*20,0,cum.length-1.001),f=i|0,p=mix(cum[f],cum[f+1],i-f)/cum[cum.length-1]*end;let lo=0;while(lo<seq.length-2&&seq[lo].b<p)lo++;shape=seq[lo].k;}
        else{beat=t*6.5;shape=['aa','E','DD','O','SS','I','PP','U'][Math.abs(Math.floor(beat)*7+Math.floor(beat/3)*5)%8];}
        const talk=smooth(.05,.32,a);for(const k of ['aa','E','I','O','U','PP','FF','SS','DD'])set(k,k===shape?talk*(k==='PP'||k==='FF'?.95:.38+.47*a):0,q*.8);set('aa',shape==='aa'?talk*(.45+.5*a):talk*a*.30,q*.8);
        // life: blinks, glances, small expressions
        if(now>view.nextBlink){view.blink=.001;view.nextBlink=now+2.2+Math.abs(Math.sin(now*91.7))*3.4;}if(view.blink>0){view.blink+=dt;W.Blink=Math.sin(Math.min(1,view.blink/.19)*Math.PI);if(view.blink>=.19){view.blink=0;W.Blink=0;}}
        if(now>view.next){const away=view.goal[0]||view.goal[1];view.next=now+(away?1.6+Math.abs(Math.sin(now*47.1))*2.6:.35);const f=Math.sin(now*131.3),h=Math.sin(now*71.9);view.goal=away||Math.abs(f)<.5?[0,0]:[f*.16,h*.10];}
        view.gaze[0]+=(view.goal[0]-view.gaze[0])*Math.min(1,dt*26);view.gaze[1]+=(view.goal[1]-view.gaze[1])*Math.min(1,dt*26);W.EyesTurnLeft=view.gaze[0]*(1-c)+view.eyeBase*(1-c);W.EyesUp=view.gaze[1]*(1-c);
        set('InnerBrowRaiser',(.06+.30*smooth(.6,.95,a))*(1-c),slow);set('OuterBrowRaiser',.30*smooth(.7,1,a)*(1-c),slow);set('LipCornerPuller',.62*(1-talk*.55)+c*.75,slow);set('CheekRaiser',.12+c*.7,slow);set('BrowLowerer',c*1.1,slow);set('EyeWideLeft',c*.45,slow);set('EyeWideRight',c*.45,slow);
        const j=c*Math.sin(now*37)*Math.max(0,Math.sin(now*5.1))*.05;pivot.rotation.set(Math.sin(now*.83)*.018+a*.028-.012-c*.0+c*.10,Math.sin(now*.47)*.035+view.gaze[0]*.08+j,Math.sin(now*.61)*.014+c*.07);pivot.position.x=c*Math.max(0,Math.sin(now*11.3)-.92)*.25;
        C.deep.setRGB(mix(.085,.16,c),mix(.030,.004,c),mix(.27,.02,c));C.midc.setRGB(mix(.60,1,c),mix(.30,.08,c),mix(1,.10,c));C.hot.setRGB(mix(.97,1,c),mix(.86,.72,c),mix(1,.62,c));
        deform();view.place();cam.position.set(0,.055,1.52);cam.lookAt(0,.055,0);panel.position.y=.055;panel.scale.setScalar((1.52+.25)*2*Math.tan(o_fov*Math.PI/360)/1.22);r.render(scene,cam);
    };
    view.dispose=()=>{if(gone)return;gone=true;g.dispose();mg.dispose();tex.dispose();[head,panel,motes].forEach(o=>o.material.dispose());panel.geometry.dispose();r.dispose();r.forceContextLoss&&r.forceContextLoss();canvas.remove();};
    view.place();return view;
};
root.ArenaAura=A;
})(typeof window==='undefined'?globalThis:window);
