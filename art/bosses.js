/* ArenaBosses: sculpted boss and hero models for Three.js r128.
   Parts are baked solids (art/boss/*.bin) hung on nodes the game already animates. The game's own meshes stay in place,
   hidden, as hit volumes, so combat rules never change. If a file is missing the built-in model is used. */
(function(root){
'use strict';
const Bz={base:'art/boss/',sets:{},time:{value:0},failed:{}},V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const FILE={1:'walker',2:'serpent',3:'warden',4:'reaper',5:'omega',6:'annihilator',7:'arachnid'};
/* ---- data ---- */
function unpack(buf){
    const n=new DataView(buf).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o=4+n,out={meta:H};
    for(const p of H.parts){
        const q=new Uint16Array(buf,o+p.p,p.v*3),P=new Float32Array(p.v*3);for(let i=0;i<P.length;i++)P[i]=q[i]/65535*p.sz[i%3]+p.lo[i%3];
        const g=new THREE.BufferGeometry(),B=(A,off,c)=>new THREE.BufferAttribute(new A(buf,o+off,p.v*c),c,A!==Uint16Array||true);
        g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(buf,o+p.q,p.v*3),3,true));g.setAttribute('vc',B(Uint8Array,p.c,4));g.setAttribute('va',B(Uint8Array,p.a,4));
        if(p.u!==undefined)g.setAttribute('uv',B(Uint16Array,p.u,2));
        if(p.j!==undefined){g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(buf,o+p.j,p.v*4),4));g.setAttribute('skinWeight',B(Uint8Array,p.w,4));}
        g.setIndex(new THREE.BufferAttribute(new (p.b?Uint32Array:Uint16Array)(buf,o+p.i,p.t*3),1));g.computeBoundingSphere();g.userData.shared=true;out[p.n]=g;
    }
    return out;
}
Bz.load=name=>Bz.sets[name]=Bz.sets[name]||fetch(Bz.base+name+'.bin?v=1').then(r=>{if(!r.ok)throw new Error(name+' '+r.status);return r.arrayBuffer();}).then(b=>Bz.sets[name].data=unpack(b)).catch(e=>{Bz.failed[name]=true;throw e;});
Bz.preload=tier=>FILE[tier]&&Bz.load(FILE[tier]).catch(()=>{});
let grain=null;
function detail(){if(!grain){grain=new THREE.TextureLoader().load(Bz.base+'detail.webp?v=1');grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.anisotropy=4;}return grain;}
/* ---- worn-metal material: colour, roughness, metal and glow per vertex; occlusion, edge wear and grain added here ---- */
Bz.material=(o={})=>{
    const U={grain:{value:detail()},gs:{value:o.scale||.55},glowK:{value:o.glow===undefined?1.9:o.glow},wear:{value:o.wear===undefined?1:o.wear},hitk:{value:0},pulse:{value:o.pulse||0},bt:Bz.time,dirt:{value:new THREE.Color(o.dirt||0x2a2018).convertSRGBToLinear()},rimc:{value:new THREE.Color(o.rim||0x000000).convertSRGBToLinear()},chip:{value:o.chip||0},tint:{value:new THREE.Color(o.tint===undefined?0xffffff:o.tint).convertSRGBToLinear()},light:{value:new THREE.Color(o.light===undefined?0xffffff:o.light).convertSRGBToLinear()}};
    const m=new THREE.MeshStandardMaterial({color:o.color||0xffffff,roughness:1,metalness:1,envMapIntensity:o.env||1.15,skinning:!!o.skinning,side:o.side||THREE.FrontSide});m.userData={noHDArmour:true,u:U,tint:U.tint,glowc:U.light,hitk:U.hitk};
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
        s.vertexShader='uniform vec3 tint;uniform vec3 light;attribute vec4 vc;attribute vec4 va;varying vec4 kC;varying vec4 kA;varying vec3 kP;varying vec3 kN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float pm=step(.1,vc.a)*step(vc.a,.4);kC=vec4(vc.rgb*vc.rgb*mix(vec3(1.),tint,pm)*mix(vec3(1.),light,step(.5,vc.a)),vc.a*(1.-pm));kA=va;kP=position;kN=normal;');
        s.fragmentShader='uniform mat3 normalMatrix;uniform sampler2D grain;uniform float gs,glowK,wear,hitk,pulse,bt,chip;uniform vec3 dirt,rimc;varying vec4 kC;varying vec4 kA;varying vec3 kP;varying vec3 kN;vec3 kG;float kE;\n'+s.fragmentShader
            .replace('#include <map_fragment>',`vec3 bw=pow(abs(normalize(kN)),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 gp=kP*gs;
                vec3 gx=texture2D(grain,gp.zy).rgb,gy=texture2D(grain,gp.xz+.37).rgb,gz=texture2D(grain,gp.xy+.71).rgb;kG=gx*bw.x+gy*bw.y+gz*bw.z;float gB=texture2D(grain,gp.xy*.31+gp.z*.23).b;
                float ed=clamp((kA.g-.5)*2.2,-1.,1.);kE=smoothstep(.10,.55,ed*1.5+(kG.b-.5)*.9)*wear*(1.-kC.a);float cav=smoothstep(0.,-.5,ed);
                vec3 bc=kC.rgb*(.72+.56*kG.b);float ch=chip*smoothstep(.60,.66,kG.b+.30*max(ed,0.)+.16*gB)*(1.-kA.a)*(1.-kC.a);bc=mix(bc,vec3(.055,.045,.04),ch*.92);
                bc=mix(bc,max(bc*2.2,vec3(.30,.29,.28)),kE*.55);bc=mix(bc,dirt*.35,clamp(cav*.45+smoothstep(.62,.95,gB)*.35,0.,.7)*(1.-kC.a));
                diffuseColor.rgb*=bc*mix(1.,kA.r,.75);`)
            .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(kA.b*(.72+.6*kG.b)-kE*.18+ch*.2,.06,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=clamp(kA.a+kE*.5*(1.-ch),0.,1.);')
            .replace('#include <normal_fragment_maps>',`{vec3 dn=vec3(0.,(gx.r-.5)*bw.x,(gx.g-.5)*bw.x).xzy+vec3((gy.r-.5)*bw.y,0.,(gy.g-.5)*bw.y)+vec3((gz.r-.5)*bw.z,(gz.g-.5)*bw.z,0.);normal=normalize(normal+normalMatrix*dn*.75*(1.-kC.a));}`)
            .replace('#include <emissivemap_fragment>','totalEmissiveRadiance=kC.rgb*kC.a*glowK*(1.-pulse*.45*(.5+.5*sin(bt*3.1+kP.y*1.7)))+vec3(.9,.14,.06)*hitk*.45+rimc*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.)*kA.r;')
            .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=kA.r;reflectedLight.indirectSpecular*=mix(.25,1.,kA.r*kA.r);reflectedLight.directSpecular*=mix(.5,1.,kA.r);');};
    m.customProgramCacheKey=()=>'arena-sculpt'+(o.skinning?1:0);m.clone=()=>Bz.material(o);return m;
};
const mesh=(g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.raycast=()=>{};o.userData.sculpt=true;return o;};
const hang=(parent,g,m,x=0,y=0,z=0,s=1)=>{const o=mesh(g,m);o.position.set(x,y,z);o.scale.setScalar(s);parent.add(o);return o;};
const proxyMat=new THREE.MeshBasicMaterial({visible:false});// box that only takes hits
const proxy=(parent,w,h,l,x=0,y=0,z=0,part)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),proxyMat);o.position.set(x,y,z);if(part)o.userData.bossPart=part;parent.add(o);return o;};
/* Hide what is drawn now, keep it for hit tests. */
function veil(e,keep){const d=e.userData;e.traverse(o=>{if(!o.isMesh&&!o.isLine&&!o.isPoints)return;if(o===d.contactShadow||o.userData.saberEnergy||o.userData.sculpt||o===d.hookLine||(keep&&keep(o)))return;for(let p=o;p&&p!==e;p=p.parent)if(p===d.bossShield||p===d.rollBall||p===d.flash)return;if(o.children.length)o.material=proxyMat;else o.visible=false;});}
const DRESS={};
Bz.dress=(e,game)=>{const d=e.userData,s=d.spec;if(!s.boss||d.sculpt)return false;const name=FILE[s.tier];if(!name)return false;const set=Bz.sets[name],data=set&&set.data;if(!data){if(!Bz.failed[name])Bz.load(name).then(()=>{if(e.parent&&d.health>0)Bz.dress(e,game);}).catch(err=>console.warn('Boss model unavailable; using the built-in one',err));return false;}
    if(!DRESS[s.tier])return false;d.sculpt={game};try{d.sculpt=Object.assign(DRESS[s.tier](e,data,game)||{},{game});}catch(err){console.warn('Boss model failed',err);d.sculpt=null;return false;}return true;};
Bz.animate=(e,dt)=>{const c=e.userData.sculpt;if(!c)return;const d=e.userData;c.flash=d.health>0?Math.min(1,d.hit||0)*.45:Math.max(0,(c.flash||0)-dt*2);if(c.mat)c.mat.userData.u.hitk.value=c.flash;if(c.mat2)c.mat2.userData.u.hitk.value=c.flash;if(c.update)c.update(dt);};
Bz.tick=dt=>{Bz.time.value+=dt;};
const X=V(1),Y=V(0,1),Z=V(0,0,1),a1=V(),a2=V(),a3=V(),a4=V(),M=new THREE.Matrix4(),Qa=new THREE.Quaternion();

/* ---- 1: Titan Mecha, a four-legged siege walker ---- */
DRESS[1]=(e,D)=>{
    const d=e.userData;veil(e);const m=Bz.material({scale:.62,dirt:0x2a1c12,rim:0x0c1626,chip:.35}),k=.86,body=new THREE.Group();body.scale.setScalar(k);e.add(body);
    hang(body,D.hull,m);const pods=[-1,1].map(q=>{const g=new THREE.Group();g.position.set(q*1.32,.10,.05);body.add(g);hang(g,q>0?D.blockR:D.blockL,m);return g;});
    proxy(body,2.6,2.6,2.6,0,-.2,-.2);pods.forEach((p,i)=>{proxy(p,2.2,1.7,2.5,(i?1:-1)*1.25,0,0);proxy(p,1,.6,1.6,(i?1:-1)*.72,1.3,0);});
    if(d.muzzle){body.add(d.muzzle);d.muzzle.position.set(0,-.15,-1.8);}
    const L1=1.15*k*1.08,L2=1.45*k*1.08,legs=[];for(const z of [-1,1])for(const q of [-1,1]){const t=hang(e,D.thigh,m,0,0,0,k*1.08),s=hang(e,D.shin,m,0,0,0,k*1.08),f=hang(e,D.foot,m,0,0,0,k*1.08);proxy(t,.8,.9,1.4,0,.1,-.5);proxy(s,.8,.9,1.7,0,.05,-.6);
        legs.push({q,z,t,s,f,hip:V(q*1.10,-1.02,z*.62),home:z<0?V(q*1.95,0,-1.45):V(q*1.55,0,1.35),from:V(),to:V(),k:1,world:null});}
    let clock=0,bob=0,last=V().copy(e.position),yaw=e.rotation.y,turn=0;
    const place=(o,a,b,out)=>{o.position.copy(a);Z.copy(a).sub(b).normalize();X.crossVectors(out,Z).normalize();Y.crossVectors(Z,X);M.makeBasis(X,Y,Z);o.quaternion.setFromRotationMatrix(M);};
    const w=V(),hipW=V(),knee=V(),inv=new THREE.Quaternion();
    return {mat:m,body,pods,update(dt){
        clock+=dt;const speed=Math.hypot(e.position.x-last.x,e.position.z-last.z)/Math.max(dt,.001);last.copy(e.position);const dead=d.dying||d.health<=0;bob+=((dead?1:0)-bob)*Math.min(1,dt*1.6);
        // feet stay planted in the world; a pair steps when it is too far from home
        let moving=legs.filter(l=>l.k<1);const c=Math.cos(e.rotation.y),s=Math.sin(e.rotation.y);
        for(let i=0;i<4;i++){const l=legs[i];w.copy(l.home);const hx=e.position.x+c*w.x+s*w.z,hz=e.position.z-s*w.x+c*w.z;l.gx=hx;l.gz=hz;if(!l.world){l.world=V(hx,0,hz);}
            const off=Math.hypot(l.world.x-hx,l.world.z-hz);if(off>5)l.world.set(hx,0,hz);
            const pair=(l.q*l.z>0);if(l.k>=1&&off>.34&&!moving.some(o=>(o.q*o.z>0)!==pair)){l.k=0;l.from.copy(l.world);}
            if(l.k<1){l.k=Math.min(1,l.k+dt*(1.9+speed*.8));const t=l.k*l.k*(3-2*l.k);l.world.set(l.from.x+(hx-l.from.x)*t,Math.sin(Math.PI*l.k)*.42,l.from.z+(hz-l.from.z)*t);if(l.k>=1)l.world.y=0;}}
        body.position.set(Math.sin(clock*1.1)*.03,2.72-1.0*bob+.04*Math.sin(clock*1.9)-(d.recoil||0)*.05,(d.recoil||0)*.12);body.rotation.set(.02*Math.sin(clock*1.3)+.10*bob,0,.025*Math.sin(clock*.9)+.12*bob);
        for(const p of pods)p.rotation.x=.035*Math.sin(clock*.7)+.2*bob;
        body.updateMatrix();
        for(const l of legs){hipW.copy(l.hip).applyMatrix4(body.matrix);w.set(l.world.x-e.position.x,0,l.world.z-e.position.z);const fx=c*w.x-s*w.z,fz=s*w.x+c*w.z;a4.set(fx,.38*k*1.08+l.world.y-e.position.y,fz);
            a1.copy(a4).sub(hipW);const dist=clamp(a1.length(),.6,(L1+L2)*.995);a1.normalize();const x=(L1*L1-L2*L2+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,L1*L1-x*x));
            a2.set(l.q*.75,1,l.z*.55);a2.addScaledVector(a1,-a2.dot(a1)).normalize();knee.copy(hipW).addScaledVector(a1,x).addScaledVector(a2,h);
            a3.set(l.q*.6,.9,l.z*.35).normalize();place(l.t,hipW,knee,a3);a3.set(l.q*.8,.35,l.z*.6).normalize();place(l.s,knee,a4,a3);l.f.position.copy(a4);l.f.rotation.set(0,Math.atan2(-l.q*.5,-l.z)*.35,0);if(l.z>0)l.f.rotation.y+=Math.PI;}
    }};
};

/* ---- 2: Serpent Colossus ---- */
DRESS[2]=(e,D)=>{
    const d=e.userData;veil(e);const m=Bz.material({scale:.8,dirt:0x120e20,rim:0x35145c,env:1.4,pulse:1,wear:.45}),k=1.2;
    hang(d.head,D.skull,m,0,-.02,.05,k);const j=hang(d.snakeJaw,D.jaw,m,0,.02,.02,k);j.rotation.x=-.06;
    proxy(d.head,1.5,1.3,2.6,0,.25,-.4,'head');
    const segs=d.segments.map((q,i)=>{const t=1-i*.040,o=hang(q.mesh,D.seg,m,0,0,0,t*1.10);o.scale.z=.92*(.6+.4*t);return o;});
    const last=d.segments[d.segments.length-1].mesh;hang(last,D.tail,m,0,.02,1.15,.92);
    return {mat:m,segs};
};
/* ---- 7: Arachnid Overlord ---- */
DRESS[7]=(e,D)=>{
    const d=e.userData;veil(e);const m=Bz.material({scale:1.1,dirt:0x120c1e,rim:0x3a1466,pulse:1,glow:1.25}),g=d.spiderBody;hang(g,D.body,m);
    const fangs=[-1,1].map(q=>hang(g,D.fang,m,q*.17,.62,-1.02));
    for(const l of d.spiderLegs){l.parts.forEach((p,i)=>hang(p,[D.femur,D.tibia,D.tarsus][i],m));l.joints.forEach((p,i)=>{const o=hang(p,D.joint,m);o.scale.setScalar((i?.82:1)/p.scale.x);});}
    return {mat:m,update(){fangs.forEach((f,i)=>{f.rotation.set(-.25,0,(i?-1:1)*((Math.abs(d.spiderJaws[i].rotation.z)-.28)*1.4-.05));});}};
};

/* ---- cloth: a sheet pinned along its top edge, waved in the vertex shader; ragged hem and tears are cut per pixel ---- */
Bz.cloth=o=>{// o.at(u,v)->[x,y,z] in bind space, u across, v down
    const nx=o.nx||16,ny=o.ny||22,P=[],U=[],I=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){P.push(...o.at(i/nx,j/ny));U.push(i/nx,j/ny);}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;I.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
    const u={bt:Bz.time,amp:{value:o.amp===undefined?.06:o.amp},sway:{value:new THREE.Vector3()},edge:{value:new THREE.Color(o.edge||0).convertSRGBToLinear()},torn:{value:o.torn===undefined?.12:o.torn},seed:{value:o.seed||0},grain:{value:detail()}};
    const m=new THREE.MeshStandardMaterial({color:new THREE.Color(o.color||0x222222).convertSRGBToLinear(),roughness:.92,metalness:0,side:THREE.DoubleSide,envMapIntensity:.5});m.userData={noHDArmour:true,u};
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='uniform float bt,amp,seed;uniform vec3 sway;varying vec2 cu;varying float cf;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        cu=uv;float k=pow(uv.y,1.35);float w=sin(uv.x*7.+uv.y*5.-bt*2.6+seed)+.55*sin(uv.x*13.-uv.y*4.-bt*3.7+seed*2.);cf=w;transformed+=objectNormal*w*amp*k+sway*k;transformed.x+=amp*.5*k*sin(bt*1.7+uv.y*4.+seed);`);
        s.fragmentShader='uniform float torn,seed,bt;uniform vec3 edge;uniform sampler2D grain;varying vec2 cu;varying float cf;\n'+s.fragmentShader.replace('#include <map_fragment>',`float n=texture2D(grain,cu*vec2(1.3,.35)+seed*.17).b,n2=texture2D(grain,cu*vec2(4.,1.2)+seed*.31).b;float hem=1.-cu.y-torn*(n*1.5+n2*.55);if(hem<0.)discard;float side=min(cu.x,1.-cu.x)-.05*torn*8.*n2*cu.y*.5;if(side<0.)discard;if(n2>.80-.10*cu.y&&n>.62&&cu.y>.45)discard;
            diffuseColor.rgb*=(.62+.5*n2)*(1.+.22*cf);float weave=.9+.1*sin(cu.x*420.)*sin(cu.y*560.);diffuseColor.rgb*=weave;`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=edge*(smoothstep(.16,.0,hem)*.55+smoothstep(.045,.0,side)*.35+pow(cu.y,3.)*.12);');};
    m.customProgramCacheKey=()=>'arena-cloth';const q=new THREE.Mesh(g,m);q.castShadow=true;q.receiveShadow=true;q.frustumCulled=false;q.raycast=()=>{};q.userData.sculpt=true;return q;
};
/* ---- 4: Reaper, the horned duelist: a full body on the captured skeleton, hands on the game's two blades ---- */
DRESS[4]=(e,D,game)=>{
    const d=e.userData,C=root.ArenaCast;if(!d.secondBlade||!C||!C.ready)return null;const rim=0x4a3a78,m=Bz.material({scale:2.4,dirt:0x10121a,rim,env:1.35,skinning:true,wear:.22,glow:.95}),h=2.42,c=C.actor([{geo:D.body,mat:m},{geo:D.head,mat:m}],h);if(!c)return null;
    veil(e);if(d.reaperImported)d.reaperImported.root.visible=false;e.add(c.g);const steel=Bz.material({scale:2.4,env:1.5,glow:2});for(const b of [d.gunGroup,d.secondBlade])hang(b,D.hilt,steel,0,0,0,1.1);
    // coat tails from the belt, and a torn sash from one shoulder
    // open at the front, long and heavy, swept to one side as if by a steady wind
    const cloth=[],tail=(a0,a1,len,r1,seed,sw)=>cloth.push(c.fix('Bip01_Pelvis',Bz.cloth({color:0x2a2834,edge:0x5a1a34,amp:.05,torn:.17,seed,nx:12,ny:24,at:(u,v)=>{const a=a0+(a1-a0)*u+(u-.5)*.18*v,r=.140+r1*Math.pow(v,1.2)+.020*Math.sin(u*17+seed)*v;return [Math.sin(a)*r*1.08-(sw||0)*v*v,.985-len*v+.10*v*v,Math.cos(a)*r*(1-.15*v)-.14*v];}})));
    tail(1.05,1.95,.96,.42,1,.02);tail(1.85,3.05,1.0,.44,2,.16);tail(3.00,4.35,1.0,.52,3,.30);tail(4.15,5.23,.98,.50,4,.26);
    const strip=(x,y,w,l,seed)=>c.fix('Bip01_Spine2',Bz.cloth({color:0x24222e,edge:0x54182e,amp:.06,torn:.15,seed,nx:5,ny:24,at:(u,v)=>[x-(.62*v+.06*v*v)*l,y-w*u*(1-.35*v)-.52*l*v+.12*v*v,-.10-.42*l*v+.05*u]})),sash=strip(-.18,1.50,.13,1.15,8),sash2=strip(-.10,1.44,.09,1.45,9);cloth.push(sash2);
    let ghost=false,yaw=e.rotation.y;const last=e.position.clone(),inv=V(),q=V();
    return {mat:m,actor:c,update(dt){
        if(d.shadowClone&&!ghost){ghost=true;for(const o of c.meshes){o.material.transparent=true;o.material.opacity=.45;o.material.color.setHex(0xb9a4ff);o.material.needsUpdate=true;}}
        if(d.reaperImported&&d.reaperImported.root.visible)d.reaperImported.root.visible=false;const vx=(e.position.x-last.x)/Math.max(dt,.001),vz=(e.position.z-last.z)/Math.max(dt,.001);last.copy(e.position);
        const co=Math.cos(e.rotation.y),si=Math.sin(e.rotation.y),lx=co*vx-si*vz,lz=si*vx+co*vz;q.set(clamp(lx*.03,-.3,.3),0,clamp(lz*.045,-.5,.35)-.04);inv.lerp(q,Math.min(1,dt*4));for(const t of cloth)t.material.userData.u.sway.value.set(inv.x,Math.abs(inv.z)*.35,inv.z);sash.material.userData.u.sway.value.set(inv.x*.8,.05,inv.z*.6);
        if(d.dying||d.health<=0){C.collapse(c,dt*.5,m.userData.u.hitk);return;}
        C.drive(c,dt,Math.hypot(vx,vz),{air:e.position.y>.1,stance:.17,crouch:.25,lean:.05+(d.dashTime>0?.3:0)});if(!((d.saberWindup||0)>0||(d.saberSwing||0)>0||(d.saberGuard||0)>0))for(let i=0;i<2;i++){d.arms[i].rotation.z+=(i?1:-1)*.42;d.reaperElbows[i].rotation.z+=(i?1:-1)*.10;}e.updateMatrixWorld(true);C.gripBlade(c,'R',d.gunGroup,-.13);C.gripBlade(c,'L',d.secondBlade,-.13);
    }};
};
/* ---- 5: Omega Godframe, the crowned colossus ---- */
function beam(c,r0,r1,h,o){const m=new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(c)},o:{value:o},t:Bz.time},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 u;varying float f;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;uniform float o,t;varying vec2 u;varying float f;void main(){float s=.75+.25*sin(u.y*26.-t*5.);gl_FragColor=vec4(c,o*pow(f,1.7)*s*smoothstep(0.,.25,u.y)*smoothstep(1.,.55,u.y));}'});const q=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,28,1,true),m);q.raycast=()=>{};q.userData.sculpt=true;q.frustumCulled=false;return q;}
let puff=null;const mist=(n,at,size,color,o)=>{if(!puff){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<26;i++){const a=i*2.4,r=Math.sqrt(i/26)*34,g=x.createRadialGradient(64+Math.cos(a)*r,64+Math.sin(a)*r,0,64+Math.cos(a)*r,64+Math.sin(a)*r,30);g.addColorStop(0,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);}puff=new THREE.CanvasTexture(c);}
    const g=new THREE.Group();for(let i=0;i<n;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,color,transparent:true,opacity:o,depthWrite:false,fog:true}));const p=at(i);s.position.set(p[0],p[1],p[2]);const k=size*(.75+.5*((i*.37)%1));s.scale.set(k*1.5,k,1);s.material.rotation=i;s.raycast=()=>{};s.userData.sculpt=true;s.userData.h=p;g.add(s);}return g;};
DRESS[5]=(e,D)=>{
    const d=e.userData;if(!d.omegaAnatomy)return null;const under=(o,l)=>{for(let p=o;p;p=p.parent)if(l.includes(p))return true;return false;},stay=[...(d.omegaHalos||[]),d.omegaPower,d.hookArm,d.secondBlade].filter(Boolean);
    veil(e,o=>o===d.omegaCore||o===d.omegaCoreRim||under(o,stay));if(d.reaperImported)d.reaperImported.root.visible=false;
    const m=Bz.material({scale:2.0,dirt:0x0c1018,rim:0x1c2c4a,pulse:.6,glow:1.25,env:1.3}),fm=Bz.material({scale:3.2,dirt:0x0c1420,rim:0x24344e,glow:1.0,env:1.25,wear:.15});
    // the figure is a colossal bust: head raised on a long throat, arms hidden, only forearms and guns below the mantle
    const top=new THREE.Group();top.position.set(0,.46,-.02);top.rotation.x=-.24;top.scale.setScalar(1.52);d.head.add(top);hang(top,D.face,fm,0,.01,-.012,1.13);hang(top,D.crown,m,0,.012,0,.93);proxy(top,.34,.44,.36,0,0,0,'head');
    hang(d.torso,D.mantle,m,0,0,0);hang(d.torso,D.collar,m,0,0,0);const robe=hang(d.torso,D.robe,m,0,0,0,1);proxy(d.torso,2.7,.70,1.1,0,-.02,.02);proxy(d.torso,1.9,.60,.9,0,-.65,.02);
    const cz=D.collar.userData.cz||-.66;d.omegaCore.position.set(0,.10,cz);d.omegaCore.scale.setScalar(.62);if(d.omegaCoreRim){d.omegaCoreRim.position.set(0,.10,cz-.017);d.omegaCoreRim.scale.setScalar(.62);}if(d.omegaCoreMuzzle)d.omegaCoreMuzzle.position.set(0,.10,cz-.10);
    for(let i=0;i<2;i++){const k=i?'R':'L',q=i?1:-1,l=d.omegaLowerArms[i];d.arms[i].position.set(q*1.02,-.12,-.16);l.arm.position.set(q*.84,-.32,-.30);hang(d.reaperElbows[i],D['fore'+k],m,0,0,0,1.25);hang(l.elbow,D['fore'+k],m,0,0,0,1.1);}
    hang(d.gunGroup,D.gun,m,0,0,0,.95);hang(d.machineArm,D.gun,m,0,0,0,.72);
    (d.omegaHalos||[]).forEach((h,i)=>{h.position.y=[1.30,.86,.92][i];h.scale.setScalar([1.35,1.40,1.42][i]);h.rotation.x=Math.PI/2-[.30,.36,.33][i];h.visible=true;});
    for(const [n,x,y,z,k] of [['towerA',.36,.15,.40,1.10],['towerA',.78,.05,.34,.86],['towerB',1.02,-.05,.22,.95],['towerB',.57,.10,.44,.95]])for(const q of [-1,1])hang(d.torso,D[n],m,q*x,y,z,k);
    for(const [x,r,h,o] of [[0,.030,1.5,.75],[.055,.012,1.35,.5],[-.055,.012,1.4,.5],[.105,.008,1.15,.4],[-.105,.008,1.2,.4],[0,.16,1.3,.12]]){const b=beam(0xffa040,r*.5,r,h,o);b.position.set(x,.05-h/2,-.80);d.torso.add(b);}
    for(const [x,z,r,h,o] of [[0,.30,.035,2.6,.5],[.16,.34,.02,2.2,.4],[-.16,.34,.02,2.3,.4],[.34,.4,.012,1.9,.35],[-.34,.4,.012,1.9,.35],[0,.36,.34,2.4,.07]]){const b=beam(0xffb866,r,r*.8,h,o);b.position.set(x,.25+h/2,z);d.head.add(b);}
    const fog=mist(22,i=>{const a=i*2.4;return [Math.sin(a)*(.85+.5*((i*.61)%1)),-.72-.34*((i*.29)%1),Math.cos(a)*.62];},1.0,0x3a4f86,.26);d.torso.add(fog);
    let t=0;return {mat:m,mat2:fm,update(dt){t+=dt;robe.rotation.set(.02*Math.sin(t*.8),0,.015*Math.sin(t*.6));fog.children.forEach((s,i)=>{s.position.x=s.userData.h[0]+.08*Math.sin(t*.35+i);s.position.y=s.userData.h[1]+.03*Math.sin(t*.5+i*2);});if(d.reaperImported&&d.reaperImported.root.visible)d.reaperImported.root.visible=false;}};
};
/* ---- 6: Crimson Annihilator ---- */
DRESS[6]=(e,D)=>{
    const d=e.userData;veil(e,o=>o===d.siegeCore);const m=Bz.material({scale:.28,dirt:0x1c0a08,rim:0x3a0508,pulse:1,glow:1.7});hang(d.rig,D.fortress,m);
    for(const t of d.siegeTurrets)hang(t.turret,D.turret,m,0,0,0,1.02);return {mat:m};
};
/* ---- 3: Aegis Warden: heavy plate over the shared trooper body ---- */
DRESS[3]=(e,D)=>{
    const d=e.userData,c=d.cast,C=root.ArenaCast;if(!c||!C||!C.suit)return null;const m=Bz.material({scale:2.2,dirt:0x182028,rim:0x0a3a52,pulse:.6,glow:1.6}),sk=C.suit.skeleton,turn=new THREE.Matrix4().makeRotationY(Math.PI);
    const fix=(bone,g,mat)=>{const b=c.B[bone],o=mesh(g,m);o.matrixAutoUpdate=false;o.matrix.copy(sk.boneInverses[sk.bones.findIndex(q=>q.name===bone)]).multiply(mat);b.add(o);return o;},at=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z).multiply(turn);
    fix('Bip01_Head',D.helm,at(0,0,.015));fix('Bip01_Spine2',D.cuirass,at(0,0,0));fix('Bip01_Pelvis',D.tasset,at(0,0,0));
    for(const s of ['L','R']){const q=s==='L'?1:-1;fix('Bip01_'+s+'_Clavicle',D['paul'+s],at(q*.215,1.475,-.02));fix('Bip01_'+s+'_Calf',D['greave'+s],at(q*.109,.497,.016));
        const a=V(q*.416,1.23,-.019),b=V(q*.588,1.046,.081),y=a.clone().sub(b).normalize(),o=V(q,.45,-.35);o.addScaledVector(y,-o.dot(y)).normalize();const z=o.clone().negate(),x=V().crossVectors(y,z),p=a.clone().lerp(b,.55).addScaledVector(o,.05),k=s==='L'?1:.62;
        fix('Bip01_'+s+'_Forearm',D['shield'+s],new THREE.Matrix4().makeBasis(x.multiplyScalar(k),y.clone().multiplyScalar(k),z.multiplyScalar(k)).setPosition(p));}
    c.meshes.forEach(o=>{if(o.name.startsWith('armour'))o.material.userData.tint.value.setHex(0x2c4658).convertSRGBToLinear();});if(c.rings)c.rings.forEach(o=>o.visible=false);
    return {mat:m};
};
root.ArenaBosses=Bz;
})(typeof window==='undefined'?globalThis:window);
