/* ArenaNeon: neon signage in Japanese, Chinese, Korean, English and Spanish, from one baked atlas (art/neon.webp).
   Optional plug-in for ArenaWorld. signs(list) draws any number of signs in one call; walkup() dresses the street
   buildings; spire() gives the skyline its needle towers. Without this file the city keeps its plain towers. */
(function(root){
'use strict';
const N={ready:false},src=(root.document&&document.currentScript&&document.currentScript.src)||'';N.base=src.replace(/[^/]*$/,'')||'art/';
let tex=null;const U={m:{value:null},t:{value:0},n:{value:1},h:{value:null},d:{value:400}};
N.load=()=>N.promise=N.promise||new Promise((ok,no)=>new THREE.TextureLoader().load(N.base+'neon.webp?v=1',t=>{t.encoding=THREE.sRGBEncoding;t.anisotropy=8;tex=U.m.value=t;N.ready=true;ok(t);},undefined,()=>no(new Error('neon atlas')))).catch(e=>{N.failed=true;console.warn(e.message);throw e;});
// cells: v0-31 vertical 1:4, h0-15 horizontal 4:1, p0-11 square, face
const S=2048,cell=c=>{if(c==='face')return [0,1536,512,512];const k=+c.slice(1);return c[0]==='v'?[k%16*128,(k>>4)*512,128,512]:c[0]==='h'?[k%4*512,1024+(k>>2)*128,512,128]:[512+k%6*256,1536+(k/6|0)*256,256,256];};
N.rect=c=>{const [x,y,w,h]=cell(c),e=1.5;return [(x+e)/S,1-(y+h-e)/S,(w-2*e)/S,(h-2*e)/S];};
let mat=null;
function material(){U.h.value=U.h.value||new THREE.Color(0);return mat=mat||new THREE.ShaderMaterial({uniforms:U,vertexShader:'attribute vec4 r;attribute vec2 k;varying vec2 u;varying vec3 l;varying float f,sd,ds;varying vec2 q;void main(){f=abs(normal.z);l=normal;q=uv;u=r.xy+uv*r.zw;sd=k.x;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vec4 v=viewMatrix*w;ds=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader:`uniform sampler2D m;uniform float t,n,d;uniform vec3 h;varying vec2 u;varying float f,sd,ds;varying vec2 q;varying vec3 l;float r1(float x){return fract(sin(x*78.233)*43758.5);}
        void main(){vec3 c=vec3(.012,.012,.02);if(f>.5){c=texture2D(m,u).rgb;float bad=step(.88,r1(sd*3.1)),b=floor(t*14.+sd*9.);float fl=1.-bad*step(.80,r1(b))*.75;float roll=.93+.07*sin(q.y*160.-t*5.);c*=c*.25+.85;c*=mix(.62,1.75,n)*fl*roll;}else c+=texture2D(m,vec2(u.x,u.y)).rgb*.25*n;
        gl_FragColor=vec4(mix(c,h,(1.-exp(-pow(ds/(d*1.7),1.3)))*.85),1.);
#include <encodings_fragment>
}`});}
const O=new THREE.Object3D();
N.signs=list=>{// {x,y,z,ry,w,h,d,c}
    const g=new THREE.BoxGeometry(1,1,1),r=new Float32Array(list.length*4),k=new Float32Array(list.length*2),m=new THREE.InstancedMesh(g,material(),list.length);
    list.forEach((s,i)=>{r.set(N.rect(s.c),i*4);k.set([i*1.37+.2,0],i*2);});g.setAttribute('r',new THREE.InstancedBufferAttribute(r,4));g.setAttribute('k',new THREE.InstancedBufferAttribute(k,2));m.frustumCulled=false;m.raycast=()=>{};m.userData.own=1;m.userData.signs=list;N.place(m,()=>1);return m;};
N.place=(m,vis,hs=1)=>{m.userData.signs.forEach((s,i)=>{O.position.set(s.x,(s.y+3)*hs-3,s.z);O.rotation.set(0,s.ry||0,0);O.scale.set(s.w,s.h,s.d||.2);if(!vis(s))O.scale.setScalar(0);O.updateMatrix();m.setMatrixAt(i,O.matrix);});m.instanceMatrix.needsUpdate=true;};
/* mean colour of a sign, read once from the atlas */
let cols=null;const tone=c=>{if(!tex)return null;if(!cols){const k=document.createElement('canvas');k.width=k.height=128;const x=k.getContext('2d');x.drawImage(tex.image,0,0,128,128);cols=x.getImageData(0,0,128,128).data;}
    const [X,Y,w,h]=cell(c),o=[0,0,0];for(let j=Y/16|0;j<(Y+h)/16;j++)for(let i=X/16|0;i<(X+w)/16;i++){const p=(j*128+i)*4;for(let q=0;q<3;q++)o[q]+=Math.pow(cols[p+q]/255,1.6);}const m=Math.max(...o,.001);return o.map(v=>v/m);};
/* soft coloured patches on the pavement in front of low signs */
let glowTex=null;const splashMat=()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.42)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);glowTex=new THREE.CanvasTexture(c);return new THREE.MeshBasicMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-4});};
let sMat=null;N.splashes=list=>{sMat=sMat||splashMat();const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),sMat,list.length),c=new THREE.Color();list.forEach((s,i)=>{const f=[Math.sin(s.ry||0),Math.cos(s.ry||0)],k=s.w>s.h?2.4:1.3;O.position.set(s.x+f[0]*k,.085,s.z+f[1]*k);O.rotation.set(-Math.PI/2,0,s.ry||0);O.scale.set(Math.max(4.5,s.w*1.25),6.5,1);O.updateMatrix();m.setMatrixAt(i,O.matrix);});const paint=()=>{list.forEach((s,i)=>m.setColorAt(i,c.setRGB(...(tone(s.c)||[.6,.2,1]))));m.instanceColor.needsUpdate=true;};paint();if(!tex&&N.promise)N.promise.then(paint).catch(()=>{});m.frustumCulled=false;m.raycast=()=>{};m.userData.own=1;m.renderOrder=2;return m;};
const TUBE=[0xff34b0,0xa448ff,0x2ce2ff,0xff3a5c];let tubeMat=null;
N.tubes=list=>{// {x,y,z,w,h,l,c}
    tubeMat=tubeMat||new THREE.MeshBasicMaterial({toneMapped:false});const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),tubeMat,list.length),c=new THREE.Color();list.forEach((s,i)=>{O.position.set(s.x,s.y,s.z);O.rotation.set(0,0,0);O.scale.set(s.w,s.h,s.l);O.updateMatrix();m.setMatrixAt(i,O.matrix);m.setColorAt(i,c.setHex(TUBE[s.c%4]).convertSRGBToLinear());});m.frustumCulled=false;m.raycast=()=>{};m.userData.own=1;return m;};
/* Street buildings: blade signs at the corners, shop fronts over the doors, tubes round the edges. `put` adds brackets. */
N.walkup=(boxes,put,r)=>{
    if(N.failed||!boxes.length)return null;const L=[],T=[],g=new THREE.Group();let v=r()*32|0,h=r()*16|0,p=r()*12|0;
    boxes.forEach((o,i)=>{const q=o.geometry.parameters,w=q.width,H=q.height,l=q.depth,{x,z}=o.position;if(H<8.5||(i%5===4&&boxes.length>5))return;const c=i%3,lob=4.3;
        for(const a of [-1,1])for(const b of [-1,1]){if(r()<.22)continue;const bh=Math.min(H-lob-1.2,5.2+r()*3.2),bw=bh/4,y=lob+.9+bh/2+r()*Math.max(0,H-lob-bh-1.8)*.5,X=x+a*(w/2+bw/2+.42),Z=z+b*(l/2-.55);L.push({x:X,y,z:Z,ry:0,w:bw,h:bh,d:.26,c:'v'+(v=(v+11)%32)});for(const e of [-.34,.34])put('trim',x+a*(w/2+.2),y+e*bh,Z,.5,.10,.12);
            if(r()<.7){const sh=bh*.62,sw=sh/4,yy=lob+.7+sh/2,ZZ=z+b*(l/2+sw/2+.40),XX=x+a*(w/2-1.5);L.push({x:XX,y:yy+r()*2,z:ZZ,ry:Math.PI/2,w:sw,h:sh,d:.22,c:'v'+(v=(v+7)%32)});put('trim',XX,yy+1,z+b*(l/2+.2),.12,.10,.5);}}
        for(const b of [-1,1]){const sw=Math.min(w*.72,8.4);L.push({x,y:lob+1.15,z:z+b*(l/2+.36),ry:b>0?0:Math.PI,w:sw,h:sw/4,d:.24,c:'h'+(h=(h+5)%16)});const s2=Math.min(l*.6,6.4);L.push({x:x+b*(w/2+.36),y:lob+1.0,z,ry:b*Math.PI/2,w:s2,h:s2/4,d:.24,c:'h'+(h=(h+3)%16)});
            if(H>12){const k=Math.min(3.6,H*.2);L.push({x:x-w*.18*b,y:H*.70,z:z+b*(l/2+(H>17?-1.0:.30)),ry:b>0?0:Math.PI,w:k,h:k,d:.2,c:i%4===1?'face':'p'+(p=(p+5)%12)});}}
        const y=lob+.36;for(const b of [-1,1]){T.push({x,y,z:z+b*(l/2+.30),w:w+.5,h:.07,l:.07,c},{x:x+b*(w/2+.30),y,z,w:.07,h:.07,l:l+.5,c});const top=H>17?H*.6:H-.1;T.push({x,y:top,z:z+b*(l/2+.10),w:w+.2,h:.09,l:.09,c:c+1},{x:x+b*(w/2+.10),y:top,z,w:.09,h:.09,l:l+.2,c:c+1});}
    });
    N.near=L;if(L.length){g.add(N.signs(L));const low=L.filter(s=>s.y-s.h/2<7.5&&s.c[0]!=='p'&&s.c!=='face');if(low.length)g.add(N.splashes(low));}if(T.length)g.add(N.tubes(T));return g;};
/* A stepped needle tower: shaft, buttresses, collars and masts. add() takes boxes, spire() cones; signs collects its boards. */
N.spire=(x,z,h,w,ring,s,r,add,spire,tip,signs)=>{
    const ry=ring?Math.atan2(-x,-z):Math.abs(x)>Math.abs(z)?(x>0?-Math.PI/2:Math.PI/2):(z>0?Math.PI:0),co=Math.cos(ry),si=Math.sin(ry),at=(a,b)=>[x+a*co+b*si,z-a*si+b*co],b0=-3,box=(a,y,b,ww,hh,dd,sd)=>{const q=at(a,b);add(q[0],b0+y,q[1],ww,hh,dd,1+sd,ry);};
    h*=1.12;box(0,h*.5,0,w*.62,h,w*.62,s);box(0,h*1.06,0,w*.40,h*.16,w*.40,s);for(const a of [-1,1])for(const b of [-1,1]){const k=.66+.24*r();box(a*w*.40,h*k/2,b*w*.40,w*.26,h*k,w*.26,s*.7);const q=at(a*w*.40,b*w*.40);spire(q[0],b0+h*k,q[1],w*.035,h*.16);}
    for(const k of [.30,.55,.80])box(0,h*k,0,w*(1.18-k*.35),h*.012+.7,w*(1.18-k*.35),.72);box(w*.62,h*.22,0,w*.42,h*.44,w*.5,s*.4);box(-w*.62,h*.16,0,w*.42,h*.32,w*.5,s*.9);
    spire(x,b0+h*1.14,z,w*.05,h*.34);for(const a of [-1,1]){const q=at(a*w*.13,0);spire(q[0],b0+h*1.14,q[1],w*.022,h*.20);}tip(x,b0+h*1.47,z);
    const sg=(a,y,b,ww,hh,c,t)=>{const q=at(a,b);signs.push({x:q[0],y:b0+y,z:q[1],ry:ry+(t||0),w:ww,h:hh,d:.5,c});};
    const H=h*(.26+.10*r()),W=H/4;sg((r()<.5?-1:1)*w*.02,h*.43,w*.34,Math.min(W,w*.5),Math.min(H,w*2),'v'+(r()*32|0));if(r()<.75)sg(w*.40,h*.40,w*.56,H*.16,H*.64,'v'+(r()*32|0));if(r()<.6)sg(-w*.40,h*.24,w*.56,H*.14,H*.56,'v'+(r()*32|0));
    if(r()<.55){const k=w*.44;sg(0,h*.69,w*.34,k,k,'p'+(r()*12|0));}if(r()<.5)sg(0,h*.17,w*.46,w*.8,w*.2,'h'+(r()*16|0));};
/* Two real lights sit at the signs nearest the player, so walls, soldiers and weapons pick up the colour. */
let lamps=null;
function follow(g,night,dt){
    if(!g||!g.scene||!g.camera)return;const n=root.ArenaQuality?root.ArenaQuality.now.lights:0;
    if(!lamps&&n){lamps=[0,1].map(()=>{const l=new THREE.PointLight(0xffffff,0,17,1.6);l.layers.enable(3);l.userData.to=null;g.scene.add(l);return l;});}
    if(!lamps)return;const p=g.camera.position,near=n?(N.near||[]).filter(s=>Math.hypot(s.x-p.x,s.z-p.z)<30).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)):[],pick=[near[0],near.find(s=>near[0]&&Math.hypot(s.x-near[0].x,s.z-near[0].z)>6)];
    lamps.forEach((l,i)=>{const s=l.userData.to,w=pick[i],taken=lamps[1-i].userData.to;if(w!==s&&w!==taken||!w){l.intensity=Math.max(0,l.intensity-dt*5);if(l.intensity<=.01){l.userData.to=w||null;if(w){const f=[Math.sin(w.ry||0),Math.cos(w.ry||0)];l.position.set(w.x+f[0]*1.4,Math.min(w.y,5.2),w.z+f[1]*1.4);const t=tone(w.c)||[.6,.3,1];l.color.setRGB(...t);}}}else if(s)l.intensity+=((.35+2.1*night)-l.intensity)*Math.min(1,dt*3);});
}
N.update=(t,night,haze,far,game,dt)=>{follow(game,night,dt||0);if(sMat)sMat.color.setScalar(.03+.34*night);U.t.value=t;U.n.value=night;U.h.value=haze;U.d.value=far;if(N.failed&&mat)mat.visible=false;if(tubeMat)tubeMat.color.setScalar(.75+1.5*night);};
root.ArenaNeon=N;
})(typeof window==='undefined'?globalThis:window);
