/* ArenaHero: the player's character after the menu artwork.
   Optional plug-in on top of ArenaCast (skeleton, captured motion) and ArenaBosses (worn metal, cloth, loader).
   load()            fetch the armour, head and gear
   hands()           {geo,mat} for the first-person arms
   gear(kind)        'pistol' | 'hilt' meshes for the first-person weapons
   figure(h)         full body with cape, sword and pistol: {g, update(dt, speed, pose)}
   shot(game, o)     short third-person shot of the hero; the player keeps their place
   Without this file, or its models, the game keeps its earlier hands and body. */
(function(root){
'use strict';
const H={ready:false,failed:false},V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>x*x*(3-2*x);
let D=null,G=null,tex=null;
const B=()=>root.ArenaBosses,C=()=>root.ArenaCast;
H.load=()=>H.promise=H.promise||(async()=>{
    if(!B()||!C())throw new Error('hero needs ArenaCast and ArenaBosses');
    const T=new THREE.TextureLoader(),im=(n,srgb)=>new Promise((ok,no)=>T.load(B().base+n+'?v=1',t=>{t.flipY=false;t.anisotropy=8;if(srgb)t.encoding=THREE.sRGBEncoding;ok(t);},undefined,()=>no(new Error(n))));
    const r=await Promise.all([B().load('hero'),B().load('herogear'),im('hero_head.webp',1),im('hero_head_n.webp'),im('hero_hair.webp',1)]);D=r[0];G=r[1];tex=r.slice(2);H.ready=true;
})().catch(e=>{H.failed=true;console.warn('Hero model unavailable; keeping the earlier one',e.message);throw e;});
const armour=skin=>B().material({scale:7,dirt:0x2c2018,rim:0x1a2c46,chip:.75,env:1.1,skinning:skin,glow:1.5,wear:.28});
let gearMat=null;const metal=()=>gearMat=gearMat||B().material({scale:4.5,dirt:0x20160e,env:1.35,chip:.35,glow:2.1,wear:.9});
H.hands=()=>{if(!H.ready)return null;const mat=armour(true);mat.color.setScalar(.62);return {geo:D.armour,mat};};
H.gear=kind=>{if(!H.ready||!G[kind])return null;const o=new THREE.Mesh(G[kind],metal());o.castShadow=true;o.raycast=()=>{};o.userData.keep=true;return o;};
/* Lightning that crawls round a blade lying along +y. */
H.arcs=(len,color,y0=0)=>{
    const n=7,seg=16,P=[],A=[],I=[];for(let k=0;k<n;k++)for(let i=0;i<=seg;i++)for(const s of [-1,1]){P.push(0,0,0);A.push(i/seg,s,k);}
    for(let k=0;k<n;k++)for(let i=0;i<seg;i++){const a=(k*(seg+1)+i)*2;I.push(a,a+1,a+2,a+2,a+1,a+3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('a',new THREE.Float32BufferAttribute(A,3));g.setIndex(I);
    const m=new THREE.ShaderMaterial({uniforms:{t:B().time,c:{value:new THREE.Color(color)},len:{value:len},y0:{value:y0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
        vertexShader:`attribute vec3 a;uniform float t,len,y0;varying float vs,vo;float h(float n){return fract(sin(n*91.7)*4375.5);}
            vec3 at(float u,float k,float q){float r0=h(k*7.1+q),l=.16+.34*h(k*3.3+q*1.7),b=(1.-l)*h(k*5.9+q*2.3);float ang=6.283*r0+u*(3.+4.*h(k+q))*(h(k*2.+q)<.5?-1.:1.),bow=sin(u*3.1416);
            float i=u*16.;float j=(h(i+k*31.+q*7.)-.5);float r=.030+bow*(.035+.075*h(k*9.+q))+j*.030*bow;return vec3(cos(ang)*r,y0+len*(b+l*u)+j*.02,sin(ang)*r);}
            void main(){float q=floor(t*(9.+a.z)+a.z*3.7);vec3 p=at(a.x,a.z,q),d=at(a.x+.0625,a.z,q);vec4 v=modelViewMatrix*vec4(p,1.),w=modelViewMatrix*vec4(d,1.);vec2 n=normalize(w.xy-v.xy+1e-5);v.xy+=vec2(-n.y,n.x)*a.y*.0042*length(modelViewMatrix[1].xyz);vs=a.y;vo=step(.38,h(a.z*13.+q))*sin(a.x*3.1416);gl_Position=projectionMatrix*v;}`,
        fragmentShader:'uniform vec3 c;varying float vs,vo;void main(){float e=1.-abs(vs);gl_FragColor=vec4(mix(c,vec3(1.),e*.7)*1.6,vo*e);}'});
    const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.raycast=()=>{};o.userData.saberEnergy=true;return o;
};
function halo(color,w,h){const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d'),im=x.createImageData(64,128);for(let j=0;j<128;j++)for(let i=0;i<64;i++){const u=Math.abs(i-31.5)/32,v=Math.max(0,Math.abs(j-63.5)-40)/24,a=Math.max(0,1-Math.hypot(u,v));im.data.set([255,255,255,255*a*a*a],(j*64+i)*4);}x.putImageData(im,0,0);
    const s=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.ShaderMaterial({uniforms:{m:{value:new THREE.CanvasTexture(c)},c:{value:new THREE.Color(color)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
        // turn about the blade towards the viewer
        vertexShader:'varying vec2 u;void main(){u=uv;vec3 o=modelViewMatrix[3].xyz,y=modelViewMatrix[1].xyz;vec3 a=normalize(cross(y,o));vec3 p=o+y*position.y+a*position.x*length(y);gl_Position=projectionMatrix*vec4(p,1.);}',fragmentShader:'uniform sampler2D m;uniform vec3 c;varying vec2 u;void main(){gl_FragColor=vec4(c,texture2D(m,u).a*.85);}'}));s.frustumCulled=false;s.raycast=()=>{};return s;}
H.figure=h=>{
    if(!H.ready||!C().ready)return null;
    const head=new THREE.MeshStandardMaterial({map:tex[0],normalMap:tex[1],roughness:.62,metalness:0,skinning:true,envMapIntensity:.75}),hair=new THREE.MeshStandardMaterial({map:tex[2],color:0x8a7360,roughness:.55,metalness:0,skinning:true,alphaTest:.38,side:THREE.DoubleSide,envMapIntensity:.8});
    head.userData={noHDArmour:true};hair.userData={noHDArmour:true};head.normalScale.set(1.15,1.15);
    const suit=C().suit.material.clone();suit.userData={noHDArmour:true};suit.color.setRGB(.42,.42,.45);suit.envMapIntensity=.55;
    const c=C().actor([{geo:C().suit.geometry,mat:suit},{geo:D.armour,mat:armour(true)},{geo:D.head,mat:head},{geo:D.hair,mat:hair},...(D.locks?[{geo:D.locks,mat:B().material({scale:9,dirt:0x120a06,rim:0x1c2c44,skinning:true,wear:0,env:.7})}]:[])],h);if(!c)return null;
    // the torn red cape: gathered at the left shoulder, thrown out behind
    const cape=(seed,x0,x1,len,sx,lift)=>c.fix('Bip01_Spine2',B().cloth({color:0x4a1614,edge:0x1a0403,amp:.075,torn:.20,seed,nx:18,ny:28,at:(u,v)=>{const a=(u-.5),x=x0+(x1-x0)*u;return [x*(1+.9*v)+sx*v*v,1.485-.03*Math.abs(a)-len*v*(1-lift*v),-.105-.05*Math.cos(a*3)-.55*v*v-.18*v+.028*Math.sin(u*21+seed)*(.3+v)];}}));
    const cloth=[cape(2,-.21,.21,1.05,-.22,.12),cape(5,-.24,-.02,1.18,-.42,.22)];
    const g=c.g,sword=new THREE.Group(),gun=new THREE.Group(),k=1/h;
    const hilt=new THREE.Mesh(G.hilt,metal()),blade=new THREE.Mesh(G.blade,new THREE.MeshBasicMaterial({color:0x9fe8ff,toneMapped:false}));hilt.castShadow=true;const bladeG=new THREE.Group();bladeG.add(blade,Object.assign(halo(0x1e8dff,.34,1.62)));bladeG.children[1].position.y=.74;bladeG.add(H.arcs(1.18,0x4fc3ff,.15));
    const s1=new THREE.Group();s1.add(hilt,bladeG);s1.rotation.x=-Math.PI/2;sword.add(s1);const gm=new THREE.Mesh(G.pistol,metal());gm.castShadow=true;gun.add(gm);g.add(sword,gun);sword.scale.setScalar(k*1.02);gun.scale.setScalar(k*.94);
    const gripG=new THREE.Object3D();gripG.position.set(0,-.10,.020);gripG.rotation.x=Math.PI/2+.16;gm.add(gripG);// -z runs up the pistol grip
    const lamp=new THREE.PointLight(0x4db8ff,1.1,4.5,2);lamp.position.set(.4,.6,-.4);g.add(lamp);// stays in the scene so the light count never changes
    const last=V(),inv=V(),q=V();let first=true,held=null;const two=new THREE.Group();g.add(two);
    // any of the game's weapons, held the way the game holds it: hold('rifle'), or hold(null) for sword and pistol
    const hold=key=>{if(key===held)return;held=key;two.children.slice().forEach(o=>two.remove(o));sword.visible=!key||key==='saber';lamp.intensity=sword.visible?1.1:0;gun.visible=!key;if(key&&key!=='saber'){const o=key==='pistol'?H.gear('pistol'):C().guns[key]?C().gun(key,0x2a4a60,0x4fd8ff):null;if(o){o.scale.setScalar(k);two.add(o);g.traverse(m=>m.layers.mask=g.layers.mask);}}};
    return {g,c,sword,gun,blade:bladeG,cloth,hold,wind:V(0,.0,0),update(dt,v,o={}){
        if(first){last.copy(g.position);first=false;}
        const co=Math.cos(g.rotation.y),si=Math.sin(g.rotation.y),vx=(g.position.x-last.x)/Math.max(dt,.001),vz=(g.position.z-last.z)/Math.max(dt,.001);last.copy(g.position);
        q.set(clamp((co*vx-si*vz)*.03,-.4,.4),0,clamp((si*vx+co*vz)*-.045,-.6,.3)).add(this.wind);inv.lerp(q,Math.min(1,dt*4));for(const m of cloth)m.material.userData.u.sway.value.copy(inv);
        C().drive(c,dt,v,o);
        if(held&&held!=='saber'){const p=o.pitch||0;two.position.set(.13,1.36+.45*Math.sin(p),-.44*Math.cos(p));two.rotation.set(p,0,0);}else if(held==='saber'){const c=o.slash||0,w=Math.sin(c*Math.PI),q=1-c;sword.position.set(.34-.42*w*q-.1*w,1.02+.22*w,-.34-.26*w);sword.rotation.set(.75-1.1*w,-.25+(c?1.9*q-.6:0)*w,.5*w,'YXZ');}
        g.updateMatrixWorld(true);if(held&&two.children[0]&&held!=='grenade'){C().holdGun(c,two.children[0],held);return;}
        // hands: sword low on the right, pistol levelled on the left, unless the caller moved them
        if(sword.visible)C().gripBlade(c,'R',sword,.02,.034);if(gun.visible){gripG.updateWorldMatrix(true,false);C().gripBlade(c,'L',gripG,0,.036);}
    },dispose(){g.parent&&g.parent.remove(g);cloth.forEach(m=>{m.geometry.dispose();m.material.dispose();});c.meshes.forEach(m=>m.material.dispose());c.skeleton.dispose&&c.skeleton.dispose();}};
};
/* A hero shot: the camera sweeps up from the blade to the face while play waits. Any press skips it. */
H.shot=(game,o={})=>{
    if(!H.ready||!game.renderer)return null;let f=null;try{f=H.figure(game.playerHeight/1.62);}catch(e){console.warn('Hero shot skipped',e);}if(!f)return null;
    const p=game.camera.position,yaw=game.mouse.x,y0=p.y-game.playerHeight,cam=new THREE.PerspectiveCamera(38,game.camera.aspect,.05,1200),T=o.time||3.6;let t=0,over=false;
    f.g.position.set(p.x,y0,p.z);f.g.rotation.y=yaw;game.scene.add(f.g);f.wind.set(-.34,.12,.18);
    f.sword.position.set(.42,.86,-.16);f.sword.rotation.set(-.50,-.80,0,'YXZ');f.gun.position.set(-.30,1.47,-.50);f.gun.rotation.set(.12,.45,0,'YXZ');
    const key=new THREE.SpotLight(0xffc79a,1.5,12,.7,.6,1.4);key.position.set(-1.8,1.0,-2.6);const rim=new THREE.SpotLight(0x6f9cff,2.4,12,.8,.6,1.4);rim.position.set(1.8,2.2,1.6);const aim=new THREE.Object3D();aim.position.set(0,.62,0);const rig=new THREE.Group();rig.position.copy(f.g.position);rig.rotation.y=yaw;key.target=rim.target=aim;rig.add(key,rim,aim);aim.position.y=1.15;game.scene.add(rig);
    const place=()=>{const k=ease(clamp(t/T)),a=-.50+.62*k,R=3.3-1.15*k,hgt=.55+.85*k,look=.95+.42*k;const dir=yaw+Math.PI+a;q0.set(p.x+Math.sin(dir)*R*1,y0+hgt,p.z+Math.cos(dir)*R);const from=V(p.x,y0+look,p.z),ray=q0.clone().sub(from),L=ray.length(),hit=game.firstSolidHit&&game.firstSolidHit(from,ray.clone().normalize(),L,.1);if(hit&&Number.isFinite(hit.distance))q0.copy(from).addScaledVector(ray.normalize(),Math.max(1.1,hit.distance-.2));
        cam.position.copy(q0);cam.aspect=game.camera.aspect;cam.fov=cam.aspect<1?52:38;cam.updateProjectionMatrix();cam.lookAt(from);},q0=V();
    const skip=()=>{t=Math.max(t,T);};const late=setTimeout(()=>{addEventListener('pointerdown',skip);addEventListener('keydown',skip);},350);
    const s={camera:cam,figure:f,get time(){return t;},update(dt){if(over)return;t+=dt;f.update(dt,0,{stance:.20,crouch:.38,lean:.04,turn:-.32,look:.05});place();if(t>=T)s.end();},cancel(){o.done=null;s.end();},end(){if(over)return;over=true;clearTimeout(late);removeEventListener('pointerdown',skip);removeEventListener('keydown',skip);f.dispose();game.scene.remove(rig);o.done&&o.done();}};
    for(let i=0;i<12;i++)f.update(.05,0,{stance:.20,crouch:.38,lean:.04,turn:-.32,look:.05});place();return s;
};
root.ArenaHero=H;
})(typeof window==='undefined'?globalThis:window);
