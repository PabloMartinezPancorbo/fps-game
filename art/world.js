/* ArenaWorld: baked skies, surfaces, skyline and set dressing for Three.js r128.
   Purely visual: nothing here is added to collision, navigation or hit tests. */
(function(root){
'use strict';
const W={base:'art/',ready:false,time:{value:0},night:{value:0},haze:{value:null},hazeD:{value:300},accent:{value:null},lit:{value:.2},towerA:{value:null},towerB:{value:null}};
const lin=h=>new THREE.Color(h).convertSRGBToLinear(),rng=s=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
/* sun = direction baked into each sky; mult = multipliers over the surface textures */
const T={
 day:{sun:[-.342,.588,-.733],key:0xf9efdd,power:1.75,amb:0xcad3db,fill:.16,rim:0xa8d4ff,rimP:.18,haze:0xb1c4bb,near:95,far:620,exp:1.0,night:.0,lit:.10,wall:[1.48,1.47,1.45],floor:[1.32,1.31,1.27],road:[1.25,1.25,1.25],cover:[1.0,1.18,1.14],accent:0x49f0c0,tA:0xaeb4ae,tB:0x24505c,towers:1,hs:.9,trees:1,fx:'pollen'},
 dusk:{gap:150,sun:[-.421,.21,-.902],key:0xe7a675,power:1.85,amb:0x928fa4,fill:.20,rim:0x9a7cff,rimP:.30,haze:0xb5856f,near:80,far:560,exp:1.02,night:.75,lit:.52,wall:[1.32,1.29,1.27],floor:[1.18,1.15,1.14],road:[1.11,1.11,1.13],cover:[1.05,1.0,1.0],accent:0xff6fc0,tA:0x8a7f86,tB:0x1c2b44,towers:1,hs:1,trees:1,fx:'pollen'},
 foundry:{sun:[-.811,.30,-.568],key:0xe5a266,power:1.9,amb:0x7e746b,fill:.20,rim:0x5c86c8,rimP:.35,haze:0xa8713a,near:55,far:390,exp:1.0,night:.6,lit:.30,wall:[0.94,0.88,0.84],floor:[0.96,0.92,0.88],road:[0.94,0.92,0.91],cover:[1.15,.80,.52],accent:0xff8a2a,tA:0x4a3f38,tB:0x2a1c12,towers:.85,hs:.75,trees:0,fx:'ember',smoke:1},
 waste:{gap:-22,sun:[.828,.34,.478],key:0xf5e0bf,power:1.75,amb:0xaea8a0,fill:.18,rim:0x8fb4d8,rimP:.22,haze:0xc8b79a,near:55,far:430,exp:.98,night:.1,lit:.0,wall:[1.25,1.17,1.07],floor:[1.34,1.22,1.08],road:[1.55,1.44,1.31],cover:[1.2,1.0,.75],accent:0xff5a3a,tA:0x9a8468,tB:0x3a3026,towers:.42,hs:.55,trees:0,fx:'dust'},
 citadel:{gap:20,sun:[-.933,.30,-.339],key:0xd9e5f8,power:1.45,amb:0x92a4b1,fill:.24,rim:0x48f0d0,rimP:.45,haze:0x5f8ba0,near:70,far:480,exp:1.08,night:.8,lit:.46,wall:[1.23,1.29,1.36],floor:[1.08,1.14,1.22],road:[1.00,1.05,1.09],cover:[.85,1.1,1.4],accent:0x55e4ff,tA:0x9fb4c4,tB:0x14384c,towers:.9,hs:1.15,trees:0,fx:'snow'},
 reaper:{gap:14,sun:[.207,.515,.832],key:0xe69281,power:1.35,amb:0x706168,fill:.32,rim:0xff2a48,rimP:.55,haze:0x5a1c22,near:45,far:360,exp:1.18,night:1,lit:.24,wall:[0.83,0.79,0.81],floor:[0.87,0.83,0.84],road:[0.93,0.90,0.92],cover:[.95,.62,.66],accent:0xff2d48,tA:0x2c2329,tB:0x1a0a10,towers:.9,hs:1.2,trees:0,fx:'ash'},
 omega:{gap:8,sun:[.137,.30,.945],key:0xefcd9b,power:2.0,amb:0xa49a91,fill:.18,rim:0x8fa8ff,rimP:.28,haze:0xceb381,near:70,far:480,exp:.98,night:.25,lit:.18,wall:[1.30,1.23,1.13],floor:[1.26,1.19,1.10],road:[1.15,1.10,1.05],cover:[1.3,1.05,.7],accent:0xffc04a,tA:0xb59b72,tB:0x3a3040,towers:.9,hs:1.35,trees:0,fx:'dust'},
 crimson:{gap:180,sun:[0,.423,-.906],key:0xdd664f,power:1.7,amb:0x725554,fill:.30,rim:0xffb060,rimP:.35,haze:0x96241a,near:40,far:330,exp:1.1,night:1,lit:.28,wall:[0.84,0.71,0.69],floor:[0.84,0.72,0.70],road:[0.87,0.77,0.77],cover:[1.1,.52,.46],accent:0xff2a2a,tA:0x2e1a1a,tB:0x240608,towers:.9,hs:1.05,trees:0,fx:'ember',smoke:1},
 arachnid:{gap:-150,sun:[-.608,.34,-.724],key:0xc8bcf2,power:1.35,amb:0x7f7994,fill:.30,rim:0xc04cff,rimP:.6,haze:0x4a2c70,near:50,far:380,exp:1.15,night:1,lit:.42,wall:[0.99,0.96,1.10],floor:[0.95,0.93,1.04],road:[0.93,0.92,1.01],cover:[.8,.7,1.25],accent:0xb45cff,tA:0x352c48,tB:0x120c26,towers:.95,hs:1.15,trees:0,fx:'spore'}};
const pick=(index,wave)=>index===0?(wave<5?'day':'dusk'):['','foundry','waste','citadel','reaper','omega','crimson','arachnid'][index];
const SURF={floor:[4,6],road:[4,8],wall:[3,6],cover:[2,3],facade:[5,8],ruin:[3,4]};
const image=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(u));i.src=u;});

/* ---- surfaces: swap the images inside the game's existing shared textures ---- */
W.surfaces=function(g){
    const lib=g.surfaceLibrary;loadSky('day').catch(()=>{});
    return Promise.all(Object.keys(SURF).map(async k=>{const L=lib[k];if(!L)return;const u=W.base+'surf/'+k+'_',[c,n,r,e]=await Promise.all([image(u+'c.webp'),image(u+'n.webp'),image(u+'r.webp'),k==='facade'?image(u+'e.webp'):null]),s=SURF[k][0]/SURF[k][1];
        const put=(t,i)=>{if(!t||!i)return;t.image=i;t.repeat.set(s,s);t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;};
        put(L.map,c);put(L.normalMap,n);put(L.roughnessMap,r);put(L.aoMap,r);put(L.emissiveMap,e);L.hd=true;}));
};

/* ---- sky ---- */
function dome(){
    const g=new THREE.SphereGeometry(880,96,64,0,Math.PI*2,0,Math.PI*.56),p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0,rowV=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),el=Math.asin(Math.max(-1,Math.min(1,y/880)))*180/Math.PI,v=Math.pow(Math.max(0,(el+2.5)/92.5),1/1.6);
        const col=i%97;let u=Math.atan2(x,z)/(Math.PI*2);if(Math.abs(y)>879.9)u=0;/* continuous u along each ring */if(col===0)rowV=u;else{while(u-rowV>.5)u-=1;while(u-rowV<-.5)u+=1;rowV=u;}uv.setXY(i,u,v);}
    return g;
}
const skies={};
function loadSky(n){return skies[n]=skies[n]||new Promise((ok,no)=>new THREE.TextureLoader().load(W.base+'sky/'+n+'.webp?v=5',t=>{t.encoding=THREE.sRGBEncoding;t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;ok(t);},undefined,()=>no(new Error('sky '+n))));}
function bakeEnv(g,t,c){
    const s=new THREE.Scene(),d=new THREE.Mesh(W.sky.geometry,new THREE.ShaderMaterial({uniforms:{m:{value:t},k:{value:.52}},side:THREE.BackSide,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D m;uniform float k;varying vec2 u;void main(){vec3 c=texture2D(m,u).rgb;c=pow(c,vec3(2.2));float l=dot(c,vec3(.3,.5,.2));gl_FragColor=vec4(mix(vec3(l),c,k)*1.15,1.);\n#include <encodings_fragment>\n}'})),pm=new THREE.PMREMGenerator(g.renderer),f=lin(c.haze).multiplyScalar(.42);
    const floor=new THREE.Mesh(new THREE.CircleGeometry(900,32),new THREE.MeshBasicMaterial({color:f,toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-30;
    const sun=new THREE.Mesh(new THREE.SphereGeometry(46,16,12),new THREE.MeshBasicMaterial({color:lin(c.key).multiplyScalar(7*c.power),toneMapped:false}));sun.position.fromArray(c.sun).multiplyScalar(800);
    s.add(d,floor,sun);const bg=g.renderer.toneMapping;g.renderer.toneMapping=THREE.NoToneMapping;const r=pm.fromScene(s,0,1,2000);g.renderer.toneMapping=bg;pm.dispose();
    if(W.env)W.env.dispose();W.env=r;g.scene.environment=r.texture;d.material.dispose();[floor,sun].forEach(o=>{o.geometry.dispose();o.material.dispose();});
}

/* ---- instancing helpers ---- */
const O=new THREE.Object3D(),solid=(c,r,m,x)=>new THREE.MeshStandardMaterial(Object.assign({color:lin(c),roughness:r,metalness:m},x));
let mats=null;
function chamfer(){// unit box with softened edges so trims catch light
    const g=new THREE.BoxGeometry(1,1,1,1,1,1);return g;
}
function materials(){
    W.accent.value=new THREE.Color();W.haze.value=new THREE.Color();W.towerA.value=new THREE.Color();W.towerB.value=new THREE.Color();
    const glow=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),lamp=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
    const pool=new THREE.MeshBasicMaterial({map:radial([[0,'rgba(255,255,255,.75)'],[.25,'rgba(255,255,255,.42)'],[.6,'rgba(255,255,255,.12)'],[1,'rgba(255,255,255,0)']]),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,fog:false});
    const cone=new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color()},k:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
        vertexShader:'varying float h;varying float f;void main(){h=uv.y;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);f=abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
        fragmentShader:'uniform vec3 c;uniform float k;varying float h;varying float f;void main(){gl_FragColor=vec4(c,k*pow(h,1.6)*pow(f,1.8));}'});
    return {trim:solid(0x33373d,.46,.72),pale:solid(0x7d8288,.55,.45),pipe:solid(0x4a4038,.42,.8),glow,lamp,pool,cone,unit:solid(0x8b9094,.6,.35),rock:solid(0x6b6660,.95,0,{flatShading:true}),bark:solid(0x4a3a2c,.95,0),soil:solid(0x33271c,1,0)};
}
function radial(stops,n=128){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);stops.forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,n,n);const t=new THREE.CanvasTexture(c);return t;}
class Kit{// collects transforms per part type, then emits one draw call each
    constructor(){this.l={};}
    put(k,x,y,z,w,h,d,ry=0,rx=0,rz=0){(this.l[k]=this.l[k]||[]).push([x,y,z,w,h,d,ry,rx,rz]);}
    build(){const grp=new THREE.Group(),geo={pipe:W.geo.cyl,pool:W.geo.plane,cone:W.geo.cone,rock:W.geo.rock,bark:W.geo.cyl};
        for(const k in this.l){const a=this.l[k],m=new THREE.InstancedMesh(geo[k]||W.geo.box,mats[k],a.length);a.forEach((v,i)=>{O.position.set(v[0],v[1],v[2]);O.rotation.set(v[7],v[6],v[8],'YXZ');O.scale.set(v[3],v[4],v[5]);O.updateMatrix();m.setMatrixAt(i,O.matrix);});
            m.frustumCulled=false;m.raycast=()=>{};m.receiveShadow=!['glow','lamp','pool','cone'].includes(k);m.castShadow=['pipe','unit','rock','bark'].includes(k);if(k==='pool'||k==='cone')m.renderOrder=2;grp.add(m);}
        grp.raycast=()=>{};return grp;}
}
const BUILT={};// ground strips and roof lines the game asks us to outline instead of filling
W.outline=(x,y,z,w,h,l)=>{const t=.13;return [[x,y,z-l/2+t/2,w,h,t],[x,y,z+l/2-t/2,w,h,t],[x-w/2+t/2,y,z,t,h,l-2*t],[x+w/2-t/2,y,z,t,h,l-2*t]];};

/* Dress one collision block with frames, plinths, ribs, lights and plant. */
function dressBox(K,o,r,blocked){
    const p=o.geometry.parameters,w=p.width,h=p.height,l=p.depth,{x,y,z}=o.position,b=y-h/2,t=y+h/2,ground=b<.35;
    if(h<.45&&!ground){// roof slabs and beams
        for(const s of [-1,1]){K.put('trim',x,b+h/2,z+s*(l/2+.03),w+.16,h+.10,.10);K.put('trim',x+s*(w/2+.03),b+h/2,z,.10,h+.10,l+.16);}
        return;}
    const tall=h>1.6;
    if(w>1.2&&l>1.2)for(const s of [-1,1]){
        K.put('trim',x,t-.07,z+s*(l/2+.035),w+.18,.20,.13);K.put('trim',x+s*(w/2+.035),t-.07,z,.13,.20,l+.05);
        if(ground){K.put('trim',x,.14,z+s*(l/2+.03),w+.14,.28,.10);K.put('trim',x+s*(w/2+.03),.14,z,.10,.28,l+.04);}
        if(tall)for(const q of [-1,1])K.put('trim',x+s*(w/2),y,z+q*(l/2),.24,h,.24);}
    if(!tall||!ground||Math.min(w,l)>30)return;
    // four faces: [axis length, normal]
    for(const [len,nx,nz] of [[w,0,1],[w,0,-1],[l,1,0],[l,-1,0]]){
        const off=nx?w/2:l/2,at=(u,yy,o2)=>[x+nx*(off+o2)+(nx?0:u),yy,z+nz*(off+o2)+(nx?u:0)],ry=nx?Math.PI/2:0;
        const n=Math.floor(len/3.1);if(h>2.9&&n>1)for(let i=1;i<n;i++){const u=(i/n-.5)*len;const a=at(u,y,.03);K.put('trim',a[0],a[1],a[2],.16,h-.3,.14,ry);}
        if(h>=3&&len>2.4){const m=Math.max(1,Math.round(len/7));for(let i=0;i<m;i++){const u=((i+.5)/m-.5)*len+.02,ly=Math.min(h-.55,3.1),a=at(u,ly,.13),g=at(u,.075,1.25);if(blocked(g[0],g[2],.2))continue;
            K.put('trim',a[0],a[1]+.07,a[2],1.05,.10,.30,ry);K.put('glow',a[0]+nx*.02,a[1],a[2]+nz*.02,.86,.055,.16,ry);K.put('pool',g[0],g[1],g[2],5.2,5.2,1,0,-Math.PI/2);}}
        if(len>4.4&&h>=3&&r()<.62){const u=(r()-.5)*(len-2.4),a=at(u,1.05+r()*.5,.20);K.put('unit',a[0],a[1],a[2],.95,.72,.40,ry);const c=at(u,a[1],.41);K.put('trim',c[0],c[1],c[2],.62,.50,.03,ry);}
        if(len>3.5&&h>=3&&r()<.55){const u=(r()<.5?-1:1)*(len/2-.55),a=at(u,y,.14);K.put('pipe',a[0],a[1],a[2],.10,h,.10);const c=at(u+.17,y,.11);K.put('pipe',c[0],c[1],c[2],.055,h,.055);for(const yy of [b+h*.3,b+h*.75]){const d=at(u+.06,yy,.12);K.put('trim',d[0],d[1],d[2],.46,.07,.16,ry);}}
    }
    if(t>4&&w>4&&l>4){const cx=x+(r()<.5?-1:1)*(w/2-.5),cz=z+(r()<.5?-1:1)*(l/2-.5),ah=2.4+r()*3.2;K.put('pipe',cx,t+ah/2,cz,.05,ah,.05);K.put('pipe',cx,t+ah*.7,cz,.03,.9,.03,0,0,Math.PI/2);K.put('glow',cx,t+ah+.05,cz,.10,.10,.10);}
}

/* ---- skyline ---- */
function towerMaterial(){
    const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5,metalness:.1,fog:false,envMapIntensity:1.1});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uA:W.towerA,uB:W.towerB,uLit:W.lit,uHaze:W.haze,uHD:W.hazeD,uAcc:W.accent,uNight:W.night,uTime:W.time});
        s.vertexShader='attribute vec4 iS;varying vec3 vL;varying vec3 vNL;varying vec4 vS;varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vS=iS;vL=position*iS.xyz;vNL=normal;vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
        s.fragmentShader=`uniform vec3 uA,uB,uHaze,uAcc;uniform float uLit,uHD,uNight,uTime;varying vec3 vL;varying vec3 vNL;varying vec4 vS;varying vec3 vW;
            float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
            float gGlass;vec3 gEm;\n`+s.fragmentShader
            .replace('#include <map_fragment>',`#include <map_fragment>
            {float sd=vS.w;vec2 q=abs(vNL.x)>.5?vec2(vL.z,vL.y):vec2(vL.x,vL.y);float face=abs(vNL.x)>.5?3.+vNL.x:7.+vNL.z;float wdt=abs(vNL.x)>.5?vS.z:vS.x;
            float fl=mix(3.2,4.4,fract(sd*3.7)),by=mix(1.7,3.6,fract(sd*7.3));vec2 c=vec2((q.x+wdt*.5)/by,(q.y+vS.y*.5)/fl);vec2 id=floor(c),f=fract(c),fw=fwidth(c);
            float far=clamp(max(fw.x,fw.y)*1.6-.25,0.,1.);float mode=fract(sd*11.1);
            float wx=mode<.35?.03:mode<.7?.16:.30,wy=mode<.35?.16:mode<.7?.26:.12;
            float a=smoothstep(wx-fw.x,wx+fw.x,f.x)*smoothstep(wx-fw.x,wx+fw.x,1.-f.x)*smoothstep(wy-fw.y,wy+fw.y,f.y)*smoothstep(.04-fw.y,.04+fw.y,1.-f.y);
            a=mix(a,(1.-2.*wx)*(.96-wy),far);
            float edge=step(abs(q.x),wdt*.5-.7);float roof=step(.5,abs(vNL.y));a*=edge*(1.-roof);
            float rq=h1(id+face*17.+sd*91.),flr=h1(vec2(id.y,sd*57.+face));float on=step(1.-uLit*(.45+1.1*step(.45,flr)),rq);
            vec3 warm=mix(vec3(1.,.62,.30),vec3(.55,.80,1.),step(.68,h1(id+sd*31.)));float ceilg=.45+.8*smoothstep(.55,.95,f.y);
            gGlass=a;vec3 wall=uA*(.72+.5*fract(sd*5.9))*(.86+.14*h1(vec2(floor(q.y/ (fl*3.)),sd)));
            float grime=.78+.22*smoothstep(-.5,.35,q.y/vS.y);diffuseColor.rgb=mix(wall*grime,uB*(.7+.6*h1(id+3.)),a);
            gEm=warm*a*mix(on*(.35+.9*rq)*ceilg,uLit*.42,far)*1.35;
            float strip=step(.72,fract(sd*17.7))*step(abs(abs(q.x)-wdt*.5+.55),.22)*(1.-roof);float crown=step(.55,fract(sd*23.1))*step(vS.y*.5-1.1,q.y)*step(q.y,vS.y*.5-.5)*(1.-roof);
            gEm+=uAcc*(strip+crown)*(.15+1.9*uNight);}`)
            .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.82,.12,gGlass);').replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(.05,.55,gGlass);')
            .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm;')
            .replace('#include <tonemapping_fragment>',`{float d=length(vW.xz-cameraPosition.xz);float k=1.-exp(-pow(max(0.,d-70.)/uHD,1.25));k*=mix(1.,.62,smoothstep(20.,210.,vW.y));gl_FragColor.rgb=mix(gl_FragColor.rgb,uHaze,clamp(k,0.,.95));}
            #include <tonemapping_fragment>`);};
    return m;
}
function skyline(){
    const r=rng(9147),B=[],spire=[],tips=[],ads=[],sector=a=>.55+.45*Math.sin(a*2+1.1)*Math.sin(a*3.1+.4);
    const add=(x,y,z,w,h,d,s,ry)=>B.push([x,y,z,w,h,d,s,ry,id,ax]);let id=0,ax=0;
    const tower=(x,z,h,w,ring)=>{
        id=r();ax=Math.atan2(x,z)*180/Math.PI;const s=r(),ry=ring?(r()-.5)*.9:0,d=w*(.7+r()*.5),k=r(),base=-3;
        if(k<.34){let y=base,ww=w,dd=d;for(let i=0;i<4;i++){const hh=h*[.46,.27,.17,.10][i];add(x,y+hh/2,z,ww,hh,dd,s,ry);y+=hh;ww*=.80;dd*=.80;}spire.push([x,y,z,w*.05,h*.16,id,ax]);tips.push([x,y+h*.16,z]);}
        else if(k<.60){add(x,base+h/2,z,w,h,d*.62,s,ry);add(x+Math.cos(ry)*w*.32,base+h*.40,z-Math.sin(ry)*w*.32,w*.62,h*.80,d,r(),ry);add(x,base+h+1.2,z,w*.5,3,d*.3,.3,ry);}
        else if(k<.80){const g=w*.62;for(const q of [-1,1])add(x+Math.cos(ry)*g*q,base+h*(q>0?.5:.46),z-Math.sin(ry)*g*q,w*.72,h*(q>0?1:.92),d*.8,s,ry);for(const yy of [.45,.74])add(x,base+h*yy,z,g*1.6,4.4,d*.42,.61,ry);tips.push([x+Math.cos(ry)*g,base+h+1,z-Math.sin(ry)*g]);}
        else{add(x,base+h*.5,z,w*.8,h,d*.8,s,ry);add(x,base+h*.5,z,w*.8,h*.94,d*.8,s,ry+Math.PI/4);add(x,base+h*.86,z,w*1.25,h*.035,d*1.25,.72,ry+.4);spire.push([x,base+h,z,w*.09,h*.2,id,ax]);tips.push([x,base+h*1.2,z]);}
        add(x,base+5,z,w*1.35,10+r()*6,d*1.35,r(),ry);
    };
    for(let side=0;side<4;side++)for(let i=0;i<11;i++){const u=-168+i*33+r()*14,o=140+r()*34,x=side<2?u:side===2?-o:o,z=side<2?(side?o:-o):u,k=sector(Math.atan2(x,z));if(r()>.42+.6*k)continue;const h=26+k*58+r()*26,w=12+r()*11;tower(x,z,h,w,0);
        if(ads.length<16&&h>46&&r()<.8)ads.push(side<2?[x,h*.42,z+(side?-1:1)*(w*.72),side?Math.PI:0,8+r()*5]:[x+(side===2?1:-1)*(w*.72),h*.42,z,side===2?Math.PI/2:-Math.PI/2,8+r()*5]);}
    for(let i=0;i<74;i++){const a=i/74*Math.PI*2+r()*.07,R=225+r()*90,k=sector(a);if(r()>.35+.7*k)continue;tower(Math.sin(a)*R,Math.cos(a)*R,60+k*110+r()*46,17+r()*16,1);}
    for(let i=0;i<96;i++){const a=i/96*Math.PI*2+r()*.05,R=370+r()*150,k=sector(a);if(r()>.30+.75*k)continue;tower(Math.sin(a)*R,Math.cos(a)*R,80+k*190+r()*70,24+r()*22,1);}
    B.sort((a,b)=>a[0]*a[0]+a[2]*a[2]-b[0]*b[0]-b[2]*b[2]);
    const g=W.geo.box.clone(),m=new THREE.InstancedMesh(g,towerMaterial(),B.length),S=new Float32Array(B.length*4);
    W.towers={mesh:m,B,S};g.setAttribute('iS',new THREE.InstancedBufferAttribute(S,4));m.frustumCulled=false;m.raycast=()=>{};
    const sp=new THREE.InstancedMesh(new THREE.ConeGeometry(.5,1,6),m.material.clone(),spire.length);sp.material=new THREE.MeshStandardMaterial({color:0x222222,roughness:.5,metalness:.5,fog:false});W.towers.spire=sp;W.towers.sl=spire;sp.raycast=()=>{};sp.frustumCulled=false;
    // aircraft warning lights
    const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(tips.flat(),3));W.towers.tips=tips;
    const tp=new THREE.Points(tg,new THREE.ShaderMaterial({uniforms:{t:W.time,n:W.night},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'uniform float t;varying float b;void main(){b=.5+.5*sin(t*2.6+position.x);b*=b;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(1500./-p.z,3.,14.);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float n;varying float b;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.12,.08,exp(-d*d*4.)*b*(.25+n));}'}));tp.raycast=()=>{};tp.frustumCulled=false;W.towers.tp=tp;
    // billboards
    const at=adAtlas(),ag=new THREE.PlaneGeometry(1,1),am=new THREE.InstancedMesh(ag,new THREE.ShaderMaterial({uniforms:{m:{value:at},t:W.time,n:W.night,h:W.haze},side:THREE.DoubleSide,vertexShader:'attribute float iA;varying vec2 u;varying float s;void main(){u=uv;s=iA;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
        fragmentShader:'uniform sampler2D m;uniform float t,n;uniform vec3 h;varying vec2 u;varying float s;void main(){float k=mod(s+floor(t/7.+s*.37),8.);vec2 c=vec2(mod(k,4.),floor(k/4.));float f=fract(t/7.+s*.37);float gl=step(.985,f)*.03*sin(u.y*90.+t*60.);vec3 q=texture2D(m,(c+vec2(clamp(u.x+gl,.01,.99),u.y))/vec2(4.,2.)).rgb;q*=.86+.14*sin(u.y*240.-t*9.);q*=.55+.75*n;gl_FragColor=vec4(mix(q,h,.10),1.);\n#include <encodings_fragment>\n}'}),ads.length);
    ag.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(ads.map((_,i)=>i*3%8)),1));ads.forEach((a,i)=>{O.position.set(a[0],a[1],a[2]);O.rotation.set(0,a[3],0);O.scale.set(a[4],a[4]*1.9,1);O.updateMatrix();am.setMatrixAt(i,O.matrix);});am.frustumCulled=false;am.raycast=()=>{};W.towers.ads=am;
    // flying traffic, moved entirely on the GPU
    const N=190,cg=W.geo.box.clone(),la=new Float32Array(N*4),lb=new Float32Array(N*2);for(let i=0;i<N;i++){const lane=i%10,q=[-205,-184,-160,-128,128,160,184,205,-262,262][lane];la.set([lane%2,q+(r()-.5)*5,38+(lane*7.7)%44+(r()-.5)*4,(i%3?1:-1)*(16+r()*15)],i*4);lb.set([r()*760,r()],i*2);}
    cg.setAttribute('la',new THREE.InstancedBufferAttribute(la,4));cg.setAttribute('lb',new THREE.InstancedBufferAttribute(lb,2));
    const tr=new THREE.InstancedMesh(cg,new THREE.ShaderMaterial({uniforms:{t:W.time,n:W.night,h:W.haze},vertexShader:'attribute vec4 la;attribute vec2 lb;uniform float t;varying vec3 c;varying float d;void main(){float s=mod(lb.x+t*la.w,760.)-380.;vec3 p=position*vec3(1.7,.75,4.6);p.y*=1.-.45*step(.1,position.z*sign(la.w));float e=position.z*sign(la.w);if(la.x<.5)p=p.zyx;p+=la.x<.5?vec3(s,la.z,la.y):vec3(la.y,la.z,s);c=e>.0?vec3(1.,.93,.78):vec3(1.,.10,.06);c*=step(.49,abs(position.z))*2.2;c+=mix(vec3(.10),vec3(.32,.34,.38),lb.y)*step(abs(position.z),.501);vec4 v=viewMatrix*vec4(p,1.);d=-v.z;gl_Position=projectionMatrix*v;}',
        fragmentShader:'uniform vec3 h;varying vec3 c;varying float d;void main(){gl_FragColor=vec4(mix(c,h,clamp(d/620.,0.,.8)),1.);\n#include <encodings_fragment>\n}'}),N);tr.frustumCulled=false;tr.raycast=()=>{};for(let i=0;i<N;i++)tr.setMatrixAt(i,new THREE.Matrix4());W.towers.traffic=tr;
    const grp=new THREE.Group();grp.add(m,sp,tp,am,tr);return grp;
}
function shapeTowers(c){
    const {mesh,B,S,spire,sl}=W.towers,far=Math.floor(B.length);let n=0;const seen=(id,ax,near)=>{let q=Math.abs(ax-(c.gap===undefined?999:c.gap))%360;q=Math.min(q,360-q);return id<c.towers*.82&&(c.gap===undefined||q>(near?17:22));};
    B.forEach(b=>{const [x,y,z,w,h,d,s,ry,id,ax]=b,show=seen(id,ax,x*x+z*z<42000);const broke=c.towers<.6?.45+.55*s:1,hs=c.hs*broke;O.position.set(x,(y+3)*hs-3,z);O.rotation.set(c.towers<.6?(s-.5)*.05:0,ry,c.towers<.6?(s-.5)*.09:0);const H=h*hs;O.scale.set(show?w:0,show?H:0,show?d:0);O.updateMatrix();mesh.setMatrixAt(n,O.matrix);S.set([w,H,d,s],n*4);n++;});
    mesh.instanceMatrix.needsUpdate=true;mesh.geometry.attributes.iS.needsUpdate=true;
    sl.forEach((q,i)=>{O.position.set(q[0],(q[1]+3)*c.hs-3+q[4]*c.hs/2,q[2]);O.rotation.set(0,0,0);O.scale.set(q[3],q[4]*c.hs,q[3]);if(c.towers<.8||!seen(q[5],q[6],q[0]*q[0]+q[2]*q[2]<42000))O.scale.setScalar(0);O.updateMatrix();spire.setMatrixAt(i,O.matrix);});spire.instanceMatrix.needsUpdate=true;spire.material.color.copy(W.towerA.value).multiplyScalar(.6);
    W.towers.tp.visible=c.towers>.8;const p=W.towers.tp.geometry.attributes.position;W.towers.tips.forEach((t,i)=>p.setY(i,(t[1]+3)*c.hs-3));p.needsUpdate=true;
    W.towers.ads.visible=W.towers.traffic.visible=c.towers>.8;
}
function adAtlas(){
    const c=document.createElement('canvas');c.width=1024;c.height=1024;const x=c.getContext('2d'),A=[['AURA','always with you','#07302f','#5ff0d8'],['HELIO 9','fuel the light','#3a1204','#ffb04a'],['ようこそ','SOLARIS CITY','#1a0b3d','#ff6fd0'],['NOVACELL','grow again','#062a12','#8dff8a'],['ORBITAL','one way up','#071a3a','#6cc4ff'],['ラーメン 24h','level 40 · west','#3a0710','#ff5a5a'],['VANTA','see nothing','#0a0a0f','#e8e8f4'],['MERIDIAN','trust the line','#2c2204','#ffe070']];
    A.forEach(([a,b,bg,fg],i)=>{const X=i%4*256,Y=(i>>2)*512,r=rng(i*97+5);const g=x.createLinearGradient(X,Y,X+120,Y+512);g.addColorStop(0,bg);g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(X,Y,256,512);x.save();x.beginPath();x.rect(X,Y,256,512);x.clip();
        x.strokeStyle=fg;x.fillStyle=fg;x.globalAlpha=.9;const cx=X+128,cy=Y+190;
        if(i%4===0)for(let k=0;k<7;k++){x.lineWidth=7-k*.7;x.globalAlpha=.95-k*.11;x.beginPath();x.arc(cx,cy,20+k*15,k*.5,k*.5+4.4);x.stroke();}
        else if(i%4===1){for(let k=0;k<24;k++){x.save();x.translate(cx,cy);x.rotate(k*Math.PI/12);x.fillRect(48,-3,24+r()*48,6);x.restore();}x.beginPath();x.arc(cx,cy,36,0,7);x.fill();}
        else if(i%4===2){for(let k=0;k<16;k++){const h=30+r()*150;x.globalAlpha=.35+r()*.6;x.fillRect(X+18+k*14,Y+300-h,10,h);}}
        else{x.lineWidth=5;for(let k=0;k<9;k++){x.globalAlpha=1-k*.09;x.beginPath();x.moveTo(cx-80+k*5,cy+80-k*17);x.quadraticCurveTo(cx,cy-60-k*6,cx+80-k*5,cy+80-k*17);x.stroke();}}
        x.globalAlpha=1;x.textAlign='center';let s=54;do{x.font='800 '+s+'px system-ui,sans-serif';s-=3;}while(x.measureText(a).width>222);x.fillText(a,cx,Y+388);x.font='500 23px system-ui,sans-serif';x.globalAlpha=.8;x.fillText(b,cx,Y+428);x.fillRect(X+28,Y+462,200,3);x.restore();});
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.flipY=true;t.anisotropy=4;return t;
}

/* ---- trees ---- */
function treeParts(){
    const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),r=rng(31);
    for(let i=0;i<230;i++){const a=r()*6.3,d=Math.sqrt(r())*104,px=128+Math.cos(a)*d,py=128+Math.sin(a)*d,l=11+r()*11;x.save();x.translate(px,py);x.rotate(r()*6.3);const g=70+r()*95;x.fillStyle=`rgb(${g*.52+r()*18|0},${g|0},${g*.30|0})`;x.beginPath();x.moveTo(-l,0);x.quadraticCurveTo(0,-l*.62,l,0);x.quadraticCurveTo(0,l*.62,-l,0);x.fill();x.strokeStyle='rgba(230,255,190,.28)';x.beginPath();x.moveTo(-l,0);x.lineTo(l,0);x.stroke();x.restore();}
    const map=new THREE.CanvasTexture(c);map.encoding=THREE.sRGBEncoding;const P=[],N=[],U=[],C=[],I=[],e=new THREE.Euler(),q=new THREE.Quaternion(),v=new THREE.Vector3();
    const lobes=[[0,3.9,0,1.55],[.95,3.4,.35,1.1],[-.85,3.5,-.45,1.15],[.1,3.3,-.95,1.0],[-.2,4.7,.35,1.05],[.25,3.2,.95,.95]];
    for(let i=0;i<96;i++){const L=lobes[i%6],a=r()*6.3,u=r()*2-1,s=Math.sqrt(1-u*u),R=L[3]*(.55+.45*Math.sqrt(r())),n=new THREE.Vector3(Math.cos(a)*s,u*.8+.12,Math.sin(a)*s),p=n.clone().multiplyScalar(R).add(new THREE.Vector3(L[0],L[1],L[2])),sz=.62+r()*.42;q.setFromEuler(e.set(r()*6,r()*6,r()*6));const b=P.length/3,sh=.50+.5*Math.min(1,Math.max(0,(p.y-2.5)/2.6))*(.7+.3*R/L[3]);
        for(const [X,Y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(X*sz,Y*sz,0).applyQuaternion(q).add(p);P.push(v.x,v.y,v.z);const nn=v.clone().sub(new THREE.Vector3(0,3.4,0)).normalize();N.push(nn.x,nn.y*.8+.35,nn.z);U.push(X*.5+.5,Y*.5+.5);C.push(sh,sh,sh);}I.push(b,b+1,b+2,b,b+2,b+3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
    const m=new THREE.MeshStandardMaterial({map,alphaTest:.42,side:THREE.DoubleSide,vertexColors:true,roughness:.8,envMapIntensity:.6,color:0xe8ffd0});m.onBeforeCompile=s=>{s.uniforms.wt=W.time;s.vertexShader='uniform float wt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.xz+=vec2(sin(wt*1.3+position.y*2.+instanceMatrix[3].x),cos(wt*1.1+position.x*2.+instanceMatrix[3].z))*.045*(position.y-1.8);');};
    return {g,m,d:new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map,alphaTest:.42})};
}
function trees(spots){
    const t=treeParts(),m=new THREE.InstancedMesh(t.g,t.m,spots.length),r=rng(5);m.customDepthMaterial=t.d;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.raycast=()=>{};
    const K=new Kit();spots.forEach(([x,z],i)=>{const s=.92+r()*.42;O.position.set(x,0,z);O.rotation.set(0,r()*6,0);O.scale.set(s,s*(1+r()*.18),s);O.updateMatrix();m.setMatrixAt(i,O.matrix);K.put('bark',x,1.5*s,z,.17,3.1*s,.17,0,.03,.03);K.put('soil',x,.13,z,1.5,.10,1.5);for(const q of [-1,1]){K.put('pale',x+q*.80,.16,z,.14,.32,1.74);K.put('pale',x,.16,z+q*.80,1.74,.32,.14);}});
    const g=K.build();g.add(m);return g;
}

/* ---- weather particles in a box that follows the camera ---- */
const FX={pollen:[260,0xfff2c0,[.25,.10,.12],.05,.55,0],ember:[420,0xff7a2a,[.5,1.1,.3],.075,1,1],dust:[420,0xe8cfa4,[2.6,.05,.8],.06,.34,0],snow:[900,0xffffff,[.7,-1.3,.4],.07,.8,0],ash:[520,0xb08a90,[.5,-.55,.3],.07,.6,0],spore:[380,0xc88aff,[.2,.28,.15],.08,.9,1]};
function weather(k){
    const [n,c,v,s,a,add]=FX[k],r=rng(3),p=new Float32Array(n*3),q=new Float32Array(n);for(let i=0;i<n;i++){p.set([r()*44,r()*22,r()*44],i*3);q[i]=r();}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('q',new THREE.BufferAttribute(q,1));
    const m=new THREE.ShaderMaterial({uniforms:{t:W.time,c:{value:new THREE.Color(c)},v:{value:new THREE.Vector3().fromArray(v)},s:{value:s},a:{value:a},ph:{value:600}},transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,
        vertexShader:'attribute float q;uniform float t,s,ph;uniform vec3 v;varying float b;void main(){vec3 B=vec3(44.,22.,44.);vec3 o=position+v*t*(.6+.8*q)+vec3(sin(t*.9+q*40.),sin(t*.7+q*70.)*.4,cos(t*.8+q*50.))*.5;vec3 c=cameraPosition;o=c+mod(o-c,B)-B*.5;o.y+=3.;vec4 p=viewMatrix*vec4(o,1.);float d=-p.z;b=smoothstep(22.,14.,d)*smoothstep(.6,2.,d)*(.4+.6*q)*step(0.,o.y)*(.65+.35*sin(t*5.*q+q*90.));gl_PointSize=min(26.,s*(.5+q)*ph/max(d,.1));gl_Position=projectionMatrix*p;}',
        fragmentShader:'uniform vec3 c;uniform float a;varying float b;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,a*b*smoothstep(1.,.1,d));}'});
    const o=new THREE.Points(g,m);o.frustumCulled=false;o.raycast=()=>{};o.renderOrder=5;return o;
}
function smoke(){
    const t=radial([[0,'rgba(255,255,255,.55)'],[.5,'rgba(255,255,255,.22)'],[1,'rgba(255,255,255,0)']]),n=7*16,a=new Float32Array(n*4),r=rng(8);
    for(let i=0;i<n;i++){const k=i/16|0,A=k*.9+.4;a.set([Math.sin(A)*(235+k%3*40),Math.cos(A)*(235+k%3*40),(i%16)/16,r()],i*4);}
    const g=new THREE.PlaneGeometry(1,1);g.setAttribute('a',new THREE.InstancedBufferAttribute(a,4));
    const m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({uniforms:{m:{value:t},t:W.time,h:W.haze},transparent:true,depthWrite:false,vertexShader:'attribute vec4 a;uniform float t;varying vec2 u;varying float l;void main(){u=uv;l=fract(a.z+t*.011);vec3 c=vec3(a.x+l*l*120.+sin(a.w*9.+l*5.)*7.,18.+l*190.,a.y+l*l*40.);float s=22.+l*95.;vec4 p=viewMatrix*vec4(c,1.);p.xy+=position.xy*s;gl_Position=projectionMatrix*p;}',
        fragmentShader:'uniform sampler2D m;uniform vec3 h;varying vec2 u;varying float l;void main(){float k=texture2D(m,u).a*smoothstep(0.,.08,l)*(1.-l)*.75;vec3 c=mix(vec3(.05,.035,.03),h,.25+l*.55);c+=vec3(1.,.28,.05)*exp(-l*26.)*.7;gl_FragColor=vec4(c,k);\n#include <encodings_fragment>\n}'}),n);
    for(let i=0;i<n;i++)m.setMatrixAt(i,new THREE.Matrix4());m.frustumCulled=false;m.raycast=()=>{};m.renderOrder=1;return m;
}

/* ---- assembly ---- */
function setup(g){
    if(W.ready)return;W.ready=true;
    W.geo={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,10),plane:new THREE.PlaneGeometry(1,1),cone:new THREE.CylinderGeometry(.08,1,1,20,1,true),rock:new THREE.IcosahedronGeometry(1,1)};
    const rp=W.geo.rock.attributes.position,rr=rng(4),seen={};for(let i=0;i<rp.count;i++){const k=[rp.getX(i),rp.getY(i),rp.getZ(i)].map(v=>v.toFixed(2)).join();const f=seen[k]=seen[k]||.68+rr()*.5;rp.setXYZ(i,rp.getX(i)*f,rp.getY(i)*f*.7,rp.getZ(i)*f);}W.geo.rock.computeVertexNormals();
    mats=materials();
    W.sky=new THREE.Mesh(dome(),new THREE.MeshBasicMaterial({side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false}));W.sky.renderOrder=-1000;W.sky.raycast=()=>{};W.sky.frustumCulled=false;W.sky.visible=false;g.scene.add(W.sky);
    if(g.cityArchitecture)for(const b of Object.values(g.cityArchitecture.batches)){g.scene.remove(b);}
    W.line=skyline();g.scene.add(W.line);
    // static dressing for the permanent city
    const K=new Kit(),r=rng(1207),boxes=g.collisionBoxes,blocked=(x,z,q)=>Math.abs(x)>117||Math.abs(z)>117||boxes.some(b=>x+q>b.min.x&&x-q<b.max.x&&z+q>b.min.z&&z-q<b.max.z);W.blocked=blocked;
    const theme=new Set(g.themeObjects||[]);for(const o of g.solidObjects)if(o.geometry.parameters&&!theme.has(o))dressBox(K,o,r,blocked);
    // perimeter: buttresses, parapet and lights on the four boundary walls
    for(let s=0;s<4;s++)for(let u=-114;u<=114;u+=12){const q=s%2?1:-1,at=(o,v=u)=>s<2?[v,q*(119-o)]:[q*(119-o),v],a=at(.35),ry=s<2?0:Math.PI/2;K.put('pale',a[0],5.2,a[1],1.2,10.8,1.0,ry);K.put('trim',a[0],10.75,a[1],1.5,.5,1.3,ry);const c=at(.12,u+6);K.put('trim',c[0],9.9,c[1],10.8,.35,.4,ry);K.put('trim',c[0],.45,c[1],10.8,.9,.35,ry);K.put('glow',...(p=>[p[0],7.6,p[1]])(at(.93)),.14,2.4,.08,ry);if(u<114&&r()<.5){const e=at(.35,u+6);K.put('unit',e[0],1.9,e[1],2.6,1.9,.6,ry);}}
    // street lamps and planters beside the roads
    const spots=[];let n=0;for(const [c,o] of [[0,7.3],[-56,5.7],[56,5.7]])for(let u=-108;u<=108;u+=13.5)for(const q of [-1,1])for(const ax of [0,1]){const x=ax?c+q*o:u,z=ax?u:c+q*o;if(blocked(x,z,.9)||[-56,0,56].some(k=>Math.abs((ax?z:x)-k)<8))continue;n++;
        if(n%2){const dx=ax?-q:0,dz=ax?0:-q;K.put('trim',x,.3,z,.42,.6,.42);K.put('pipe',x,3.1,z,.075,6.2,.075);K.put('trim',x+dx*.85,6.12,z+dz*.85,ax?1.9:.14,.12,ax?.14:1.9);K.put('lamp',x+dx*1.35,6.03,z+dz*1.35,ax?.85:.26,.06,ax?.26:.85);K.put('pool',x+dx*1.35,.085,z+dz*1.35,10,10,1,0,-Math.PI/2);K.put('cone',x+dx*1.35,3.02,z+dz*1.35,3.3,6,3.3);}
        else spots.push([x+(ax?q*1.6:0),z+(ax?0:q*1.6)]);}
    for(let i=0;i<300;i++){const x=(r()-.5)*230,z=(r()-.5)*230,s=.05+Math.pow(r(),3)*.30;if(blocked(x,z,.4)||[-56,0,56].some(k=>Math.abs(x-k)<6.5||Math.abs(z-k)<6.5))continue;K.put('rock',x,s*.3,z,s,s,s,r()*6,r()*6);}
    W.dress=K.build();g.scene.add(W.dress);W.trees=trees(spots.filter(s=>!blocked(s[0],s[1],1)));g.scene.add(W.trees);W.smoke=smoke();g.scene.add(W.smoke);
}
W.apply=function(g,wave,index,changed){
    if(!g.renderer)return;setup(g);const name=pick(index,wave),c=T[name],sc=g.scene,accent=lin(c.accent);
    W.theme=c;W.night.value=c.night;W.lit.value=c.lit;W.hazeD.value=c.far*.95;W.haze.value.copy(lin(c.haze)).multiplyScalar(.9);W.accent.value.copy(accent);W.towerA.value.copy(lin(c.tA));W.towerB.value.copy(lin(c.tB));
    for(const o of [g.cityMoon,g.cityMoonRing,g.cityStars])if(o)o.visible=false;
    // lights follow the baked sun
    const key=lin(c.key).lerp(new THREE.Color(1,1,1),.12);g.worldSun.color.copy(key);g.worldSun.intensity=c.power;g.cinematicSunOffset=c.sun.map(v=>v*62);const f=g.shadowFocus,o=g.cinematicSunOffset;if(f)g.worldSun.position.set(f.x+o[0],o[1],f.z+o[2]);
    g.worldAmbient.color.copy(lin(c.amb));g.worldAmbient.intensity=c.fill;if(g.worldRim){g.worldRim.color.copy(lin(c.rim));g.worldRim.intensity=c.rimP*.55;g.worldRim.position.set(-o[0],16,-o[2]);}
    sc.fog.color.copy(lin(c.haze)).multiplyScalar(.85);sc.fog.near=c.near;sc.fog.far=c.far;g.renderer.toneMappingExposure=c.exp;
    // neutral, theme-graded surfaces in place of the old blue tint
    const paint=(m,v)=>{const k=m.userData.kind,t=c[k==='facade'||k==='ruin'?'wall':k]||c.wall;m.color.setRGB(...t).multiplyScalar(v);m.metalness=k==='cover'?.35:k==='facade'?.3:.04;m.envMapIntensity=k==='road'||k==='floor'?.62:.8;if(m.emissiveMap){m.emissive.setRGB(1,1,1);m.emissiveIntensity=.15+2.1*c.night;}};
    let i=0;for(const t of g.cityBaseMaterials||[])if(t.m.userData.kind){paint(t.m,.9+.2*((i*.37)%1));i++;}
    paint(g.ground.material,1);for(const q of g.themeObjects||[])if(q.material.userData.kind)paint(q.material,.94);
    // neon strips take the chapter colour
    const strong=accent.clone().multiplyScalar(.30+.75*c.night);for(const b of g.neonMats||[])b.color.copy(strong);
    for(const q of g.themeObjects||[])if(q.material.isMeshBasicMaterial)q.material.color.copy(strong).multiplyScalar(1.1);
    const warm=new THREE.Color(1,.80,.52);mats.glow.color.copy(accent).lerp(warm,.45).multiplyScalar(.35+1.35*c.night);mats.lamp.color.copy(warm).multiplyScalar(.25+1.9*c.night);
    mats.pool.color.copy(warm).lerp(accent,.22).multiplyScalar(.50*c.night);mats.cone.uniforms.c.value.copy(warm).lerp(accent,.2);mats.cone.uniforms.k.value=.10*c.night;
    mats.rock.color.setRGB(...c.floor).multiplyScalar(.24);mats.trim.color.setRGB(...c.wall).multiplyScalar(.062);mats.pale.color.setRGB(...c.wall).multiplyScalar(.21);mats.unit.color.setRGB(...c.wall).multiplyScalar(.26);
    W.trees.visible=!!c.trees;W.smoke.visible=!!c.smoke;W.dress.children.forEach(m=>{if(m.material===mats.pool||m.material===mats.cone)m.visible=c.night>.15;});
    if(changed||!W.themed){if(W.themeDress){sc.remove(W.themeDress);W.themeDress.children.forEach(m=>m.dispose());}
        const K=new Kit(),r=rng(40+index);for(const q of g.themeObjects||[]){const p=q.geometry.parameters;if(q.userData.isCover)dressBox(K,q,r,W.blocked);}W.themeDress=K.build();sc.add(W.themeDress);W.themed=1;}
    if(W.current!==name){W.current=name;shapeTowers(c);if(W.fx){sc.remove(W.fx);W.fx.geometry.dispose();W.fx.material.dispose();}W.fx=weather(c.fx);sc.add(W.fx);
        loadSky(name).then(t=>{if(W.current!==name)return;W.sky.material.map=t;W.sky.material.needsUpdate=true;W.sky.visible=true;if(g.skyDome)g.skyDome.visible=false;bakeEnv(g,t,c);
            const next=pick(g.themeIndex(wave+4),wave+4);if(next!==name)loadSky(next).catch(()=>{});for(const n in skies)if(n!==name&&n!==next){skies[n].then(x=>x.dispose()).catch(()=>{});}})
            .catch(e=>{console.warn('Baked sky unavailable; painting one instead',e);W.skyFailed=true;g.lastSkyWave=undefined;g.paintAtmosphericSky(null,wave);if(g.skyDome)g.skyDome.visible=true;});}
};
W.update=function(g,dt){if(!W.ready)return;W.time.value+=dt;W.sky.position.copy(g.camera.position);W.sky.position.y=0;const lean=!!g.bloomPaused;if(lean!==W.lean){W.lean=lean;W.towers.traffic.visible=!lean&&W.theme.towers>.8;W.smoke.visible=!lean&&!!W.theme.smoke;W.dress.children.forEach(m=>{if(m.material===mats.trim||m.material===mats.pipe||m.material===mats.unit)m.castShadow=false;if(m.material===mats.cone)m.visible=!lean&&W.theme.night>.15;});}if(W.fx)W.fx.material.uniforms.ph.value=g.renderer.domElement.height*.75;};
root.ArenaWorld=W;
})(typeof window==='undefined'?globalThis:window);
