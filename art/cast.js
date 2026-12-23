/* ArenaCast: rigged armoured troopers, shared guns and first-person arms for Three.js r128.
   Self-contained: load(), dress(enemy), animate(), fall(), dressWeapon(), poseArms(). Collision
   stays with whatever meshes the game already uses; these models are never hit-tested. */
(function(root){
'use strict';
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
const C={ready:false,failed:false,kits:{},guns:{},base:''};
const KIT={grunt:['medium',0x7a2c1c,0xff4a30],scout:['light',0x4a5534,0xffb52e],heavy:['heavy',0x33455e,0x4fd2ff],jumper:['light',0x1c6f7c,0x74f4ff],dasher:['light',0x33264a,0xe77dff],juggernaut:['heavy',0x6a5230,0xffa03a],colossus:['heavy',0x4b2c5a,0xff5a74],
    boss1:['heavy',0x6d3310,0xff8a2a],boss3:['heavy',0x8f9fb4,0x3fd8ff],siege:['medium',0x5c0f12,0xff2424]};
const GUN={pistol:{file:'pistol',tip:.38,left:[-.012,-.10,.0]},rifle:{file:'rifle',tip:.68,left:[0,-.075,-.33]},blaster:{file:'blaster',tip:.72,left:[0,-.125,-.385]},cannon:{file:'cannon',tip:.92,left:[0,-.135,-.41]}};
const GRIP=[0,-.092,.018];
const t1=V(),t2=V(),t3=V(),t4=V(),t5=V(),q1=Q(),q2=Q(),q3=Q(),m1=new THREE.Matrix4();

function tintable(src,tint,glow,power){
    const m=src.clone(),u=m.userData={shared:false,tint:{value:new THREE.Color(tint).convertSRGBToLinear()},glowc:{value:new THREE.Color(glow).convertSRGBToLinear().multiplyScalar(power||2.6)},hitk:{value:0},noHDArmour:true};
    m.emissive.setRGB(1,1,1);m.envMapIntensity=1.1;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tint:u.tint,glowc:u.glowc,hitk:u.hitk});
        s.fragmentShader='uniform vec3 tint;uniform vec3 glowc;uniform float hitk;\n'+s.fragmentShader
            .replace('#include <map_fragment>','#include <map_fragment>\n vec4 msk=texture2D(emissiveMap,vUv);diffuseColor.rgb*=mix(vec3(1.),tint*1.35,msk.g);')
            .replace('#include <emissivemap_fragment>','totalEmissiveRadiance=glowc*msk.r+vec3(.9,.12,.05)*hitk*(.25+msk.g*.4);');};
    m.customProgramCacheKey=()=>'arena-tint';
    // Copies made by the game keep the tint shader and colours.
    m.clone=()=>{const c=tintable(src,0,0);c.skinning=m.skinning;c.fog=m.fog;c.userData.tint.value.copy(u.tint.value);c.userData.glowc.value.copy(u.glowc.value);return c;};return m;
}
const shared=o=>{o.userData.shared=true;return o;};
C.load=function(base){
    if(C.promise)return C.promise;C.base=base||'art/';
    if(!root.THREE||!THREE.GLTFLoader)return C.promise=Promise.reject(new Error('GLTFLoader missing'));
    const get=f=>new Promise((ok,no)=>new THREE.GLTFLoader().load(C.base+f,ok,undefined,no));
    return C.promise=Promise.all([get('cast.glb?v=5'),get('guns.glb?v=5')]).then(([cast,guns])=>{
        C.scene=cast.scene;cast.scene.updateMatrixWorld(true);
        cast.scene.traverse(o=>{if(o.isSkinnedMesh){if(o.name==='suit')C.suit=o;else C.kits[o.name.slice(7)]=o;shared(o.geometry);o.material.normalScale&&o.material.normalScale.set(1,1);}});
        C.suit.material.userData.shared=true;C.suit.material.envMapIntensity=.7;
        // Finger poses are ours, so the clips drive the body only.
        C.clips={};for(const a of cast.animations){a.tracks=a.tracks.filter(t=>!/Finger/.test(t.name));C.clips[a.name]=a;}
        C.rest=restData(C.suit.skeleton);
        guns.scene.children.forEach(m=>{C.guns[m.name]=shared(m.geometry);C.gunMat=C.gunMat||m.material;});
        for(const k in C.kits)C.kits[k].helmet=helmetOf(C.kits[k]);
        C.ready=true;return C;
    }).catch(e=>{C.failed=true;throw e;});
};
function restData(sk){
    const r={},pos={},rot={};sk.bones.forEach((b,i)=>{const m=sk.boneInverses[i].clone().invert(),p=V(),q=Q(),s=V();m.decompose(p,q,s);pos[b.name]=p;rot[b.name]=q;});
    for(const s of ['L','R']){
        const h='Bip01_'+s+'_Hand',f=pos['Bip01_'+s+'_Finger2'].clone().sub(pos[h]).normalize(),a=pos['Bip01_'+s+'_Finger4'].clone().sub(pos['Bip01_'+s+'_Finger1']);
        a.addScaledVector(f,-a.dot(f)).normalize();const palm=V().crossVectors(f,a);
        r[s]={basis:Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f,a,palm)).invert().multiply(rot[h]),curl:{}};
        for(const b of sk.bones){const m=b.name.match(new RegExp('^Bip01_'+s+'_Finger(\\d)(\\d?)$'));if(!m)continue;const thumb=m[1]==='0';
            const axis=a.clone();if(thumb)axis.copy(f);axis.applyQuaternion(rot[b.name].clone().invert());r[s].curl[b.name]={axis,k:thumb?(m[2]?.5:.25):m[2]===''?1:m[2]==='1'?1.15:.8,q:b.quaternion.clone()};}
    }
    return r;
}
function helmetOf(mesh){
    const g=mesh.geometry,ix=g.index,sk=g.attributes.skinIndex,head=mesh.skeleton.bones.findIndex(b=>b.name==='Bip01_Head'),keep=[];
    for(let i=0;i<ix.count;i+=3)if(sk.getX(ix.getX(i))===head)keep.push(ix.getX(i),ix.getX(i+1),ix.getX(i+2));
    const o=new THREE.BufferGeometry();for(const k of ['position','normal','uv'])o.setAttribute(k,g.attributes[k]);o.setIndex(keep);o.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.7,0),.4);return shared(o);
}
function body(kit,mat,filter){
    const src=[],dst=[],r=C.scene.clone(true);C.scene.traverse(o=>src.push(o));r.traverse(o=>dst.push(o));
    const map=new Map(src.map((o,i)=>[o,dst[i]])),sk=C.suit.skeleton,bones=sk.bones.map(b=>map.get(b)),skeleton=new THREE.Skeleton(bones,sk.boneInverses),B={};bones.forEach(b=>B[b.name]=b);
    const meshes=[];for(const o of dst)if(o.isSkinnedMesh){if(o.name!=='suit'&&o.name!=='armour_'+kit){o.parent.remove(o);continue;}
        if(o.name!=='suit')o.material=mat;o.bind(skeleton,o.bindMatrix);o.frustumCulled=false;o.raycast=()=>{};o.castShadow=o.receiveShadow=true;if(filter)o.geometry=filter(o.geometry,sk,o.name);meshes.push(o);}
    const g=new THREE.Group();g.add(r);r.rotation.y=Math.PI;
    for(const s of ['L','R'])curl(B,s,.35);
    return {g,r,B,meshes,skeleton};
}
function curl(B,s,k,thumb){for(const n in C.rest[s].curl){const c=C.rest[s].curl[n];B[n].quaternion.copy(c.q).multiply(q1.setFromAxisAngle(c.axis,(s==='L'?1:-1)*c.k*(/Finger0/.test(n)?(thumb===undefined?k*.6:thumb):k)));}}
const world=(o,v)=>v.setFromMatrixPosition(o.matrixWorld);
function refresh(b){b.updateMatrix();b.matrixWorld.multiplyMatrices(b.parent.matrixWorld,b.matrix);}
function refreshTree(b){refresh(b);for(const c of b.children)refreshTree(c);}
function turnWorld(b,q){// premultiply a world-space rotation onto a bone
    b.parent.matrixWorld.decompose(t5,q2,t4);q3.copy(q2).invert().multiply(q).multiply(q2);b.quaternion.premultiply(q3);}
function point(b,child,target){world(b,t1);world(child,t2).sub(t1).normalize();t3.copy(target).sub(t1).normalize();turnWorld(b,q1.setFromUnitVectors(t2,t3));refresh(b);refresh(child);}
const ikT=V(),ikS=V(),ikE=V(),ikD=V(),ikP=V();
function arm(B,s,target,pole,quat){
    const u=B['Bip01_'+s+'_UpperArm'],f=B['Bip01_'+s+'_Forearm'],h=B['Bip01_'+s+'_Hand'];
    refresh(u);refresh(f);refresh(h);world(u,ikS);const a=ikS.distanceTo(world(f,t1)),b=t1.distanceTo(world(h,t2));
    ikD.copy(target).sub(ikS);const d=clamp(ikD.length(),.05,(a+b)*.995);ikD.normalize();
    const x=(a*a-b*b+d*d)/(2*d),y=Math.sqrt(Math.max(0,a*a-x*x));ikP.copy(pole).addScaledVector(ikD,-pole.dot(ikD)).normalize();
    ikE.copy(ikS).addScaledVector(ikD,x).addScaledVector(ikP,y);point(u,f,ikE);refresh(h);
    ikT.copy(ikS).addScaledVector(ikD,d);point(f,h,ikT);
    if(quat){f.matrixWorld.decompose(t5,q2,t4);h.quaternion.copy(q2.invert()).multiply(quat);}
    refreshTree(h);
}
// Hand frame: fingers forward, knuckle line down, in the space of `obj`.
const hf=V(),ha=V(),hp=V();
function handQuat(s,obj,f,a,out){obj.matrixWorld.decompose(t5,q2,t4);hf.fromArray(f).normalize();ha.fromArray(a);ha.addScaledVector(hf,-ha.dot(hf)).normalize();hp.crossVectors(hf,ha);
    return out.copy(q2).multiply(q3.setFromRotationMatrix(m1.makeBasis(hf,ha,hp))).multiply(C.rest[s].basis);}
C.gun=function(kind,tint,glow,mat){const o=new THREE.Mesh(C.guns[kind],mat||tintable(C.gunMat,tint,glow,2.4));o.castShadow=true;o.raycast=()=>{};return o;};

C.dress=function(e,wave){
    const d=e.userData,s=d.spec;if(!C.ready||d.cast||s.spider||(s.boss&&s.tier!==1&&s.tier!==3))return false;
    const [kit,tint,glow]=KIT[s.boss?'boss'+s.tier:wave===61&&!s.armored?'siege':d.archetype]||KIT.grunt;
    const mat=tintable(C.kits[kit].material,tint,glow),b=body(kit,mat),w=s.width,h=s.height,ww=(w+h)/2;
    // Existing meshes remain as invisible hit volumes, still animated by the game.
    e.traverse(o=>{if(!o.isMesh||o===d.contactShadow||o.userData.saberEnergy)return;for(let p=o;p&&p!==e;p=p.parent)if(p===d.bossShield||p===d.rollBall)return;o.visible=false;});
    d.flash.scale.setScalar(.001);
    b.g.scale.set(ww/w,1,ww/w);d.rig.add(b.g);
    const c=d.cast=Object.assign(b,{mat,kit,h,ww,w,wt:{idle:1,walk:0,run:0,sprint:0},last:e.position.clone(),speed:0,air:0,seed:Math.random()*6});
    c.mx=new THREE.AnimationMixer(b.r);c.act={};for(const k of ['idle','walk','run','sprint']){const a=c.act[k]=c.mx.clipAction(C.clips[k]);a.play();a.setEffectiveWeight(k==='idle'?1:0);a.time=Math.random()*C.clips[k].duration;}
    const gs=h*(s.boss?.82:s.armored?.92:1);
    if(d.loadout==='saber'){
        c.saber=true;const o=c.gunMesh=C.gun('hilt',tint,0xff3a2a);o.rotation.x=-Math.PI/2;o.position.z=-.035;o.scale.set(1.15*h/w,1,1.15);d.gunGroup.add(o);c.gx=.27;c.gy=.40;
    }else{
        const g=c.gunDef=GUN[d.loadout]||GUN.pistol,o=c.gunMesh=C.gun(g.file,tint,glow);o.scale.set(gs/w,gs/h,gs/w);d.gunGroup.add(o);d.muzzle.position.set(0,.012*gs/h,-g.tip*gs/w);c.gx=d.loadout==='pistol'?.05:.125;c.gy=d.loadout==='pistol'?.545:s.armored?.42:.495;
    }
    if(s.boss)bossKit(e,c,tint,glow);
    e.traverse(o=>{if(o.isMesh&&o.visible&&o!==d.contactShadow)o.receiveShadow=true;});
    return true;
};
function bossKit(e,c,tint,glow){
    const sp=c.B.Bip01_Spine2,put=(o,x,y,z,s,ry)=>{const g=new THREE.Group();g.add(o);m1.copy(C.suit.skeleton.boneInverses[C.suit.skeleton.bones.findIndex(b=>b.name==='Bip01_Spine2')]);g.position.set(x,y,z);g.rotation.y=ry||0;g.scale.setScalar(s);g.updateMatrix();g.applyMatrix4(m1);o.raycast=()=>{};sp.add(g);return o;};
    if(e.userData.spec.tier===1)for(const x of [-1,1]){const o=put(C.gun('cannon',tint,glow),x*.25,1.66,-.10,.74,Math.PI);o.castShadow=true;}
    else for(const x of [-1,1])for(let k=0;k<2;k++){const o=put(new THREE.Mesh(new THREE.TorusGeometry(.20-.075*k,.014,8,40),k?new THREE.MeshBasicMaterial({color:0x9ff2ff,toneMapped:false}):new THREE.MeshStandardMaterial({color:0xaab8ca,metalness:.9,roughness:.25})),x*.34,1.62,-.20,1,x*.5);(c.rings=c.rings||[]).push(o);}
}
const RIGHT=V(),UP=V(0,1,0),FWD=V(),axis=V(),pole=V(),tgt=V(),hq=Q(),rq=Q();
const lean=(b,a)=>{turnWorld(b,rq.setFromAxisAngle(RIGHT,a));refresh(b);};
C.animate=function(e,dt,moving){
    const d=e.userData,c=d.cast;if(!c||c.fallen)return;
    const v=Math.hypot(e.position.x-c.last.x,e.position.z-c.last.z)/Math.max(dt,.001);c.last.copy(e.position);c.speed+=(Math.min(v,16)-c.speed)*Math.min(1,dt*8);
    const sp=c.speed/c.h,airborne=e.position.y>.08&&!d.forceHeld,mv=clamp(sp/.45),toRun=smooth(1.5,2.5,sp),toSprint=smooth(3.6,5,sp),T={idle:1-mv,walk:mv*(1-toRun),run:mv*toRun*(1-toSprint),sprint:mv*toRun*toSprint},k=Math.min(1,dt*10);
    for(const n in T){c.wt[n]+=(T[n]-c.wt[n])*k;c.act[n].setEffectiveWeight(c.wt[n]);}
    c.act.walk.timeScale=clamp(sp/1.02,.6,2);c.act.run.timeScale=clamp(sp/2.87,.7,1.6);c.act.sprint.timeScale=clamp(sp/5.86,.75,2);c.mx.update(dt);
    c.air+=((airborne?1:0)-c.air)*Math.min(1,dt*9);
    d.gunGroup.position.x=c.gx*c.ww/c.w;d.gunGroup.position.y=c.gy;
    if(!c.saber){d.gunGroup.position.z=(-.27+d.recoil*.07)*c.ww/c.w;d.gunGroup.rotation.x=d.recoil*.09;}
    c.mat.userData.hitk.value=d.hit||0;
    e.updateMatrixWorld(true);
    e.matrixWorld.extractBasis(RIGHT,t1,FWD);RIGHT.normalize();FWD.normalize().negate();
    const B=c.B,run=c.wt.run+c.wt.sprint,crouch=(1-run)*(c.saber?.9:.65)*(1-c.air);
    // Combat stance: weight low, chest over the front foot, eyes on the player.
    const fwd=-(.10+.07*run+(d.dashTime>0?.3:0))-(d.hit||0)*-.22;lean(B.Bip01_Spine,fwd*.5);lean(B.Bip01_Spine1,fwd*.5);refresh(B.Bip01_Spine2);
    if(!c.saber){turnWorld(B.Bip01_Spine2,rq.setFromAxisAngle(UP,-.28));refresh(B.Bip01_Spine2);}
    refresh(B.Bip01_Neck);refresh(B.Bip01_Head);turnWorld(B.Bip01_Head,rq.setFromAxisAngle(RIGHT,-fwd*.8));if(!c.saber)turnWorld(B.Bip01_Head,rq.setFromAxisAngle(UP,.24));
    if(crouch>.02||c.air>.02)for(const s of ['L','R']){const th=B['Bip01_'+s+'_Thigh'],ca=B['Bip01_'+s+'_Calf'],ft=B['Bip01_'+s+'_Foot'],f=s==='L'?1:-.55,a=crouch*(.30*f+.10)+c.air*(s==='L'?.95:.35),n=crouch*.42+c.air*(s==='L'?1.35:.8);
        refresh(th);lean(th,a);refresh(ca);lean(ca,-n);refresh(ft);lean(ft,(n-a)*(1-c.air)-c.air*.5);refreshTree(ft);}
    c.r.position.y=-crouch*.045;
    for(const s of ['L','R']){refresh(B['Bip01_'+s+'_Clavicle']);}
    if(d.panicked||d.gunGroup.visible===false&&!c.saber){for(const s of ['L','R']){const x=s==='L'?-1:1;tgt.copy(world(B['Bip01_'+s+'_UpperArm'],t1)).addScaledVector(UP,.5*c.h).addScaledVector(RIGHT,x*.14*c.h).addScaledVector(FWD,.05+.05*Math.sin(d.phase*9+x));pole.copy(RIGHT).multiplyScalar(x);arm(B,s,tgt,pole);}}
    else if(c.saber){
        d.gunGroup.updateMatrixWorld(true);tgt.set(0,0,.03);d.gunGroup.localToWorld(tgt);handQuat('R',d.gunGroup,[-1,.25,-.15],[0,.05,1],hq);pole.copy(RIGHT).multiplyScalar(.8).addScaledVector(UP,-1);offset(hq,'R',tgt,.085*c.h);arm(B,'R',tgt,pole,hq);
        tgt.copy(world(B.Bip01_L_UpperArm,t1)).addScaledVector(UP,-.18*c.h).addScaledVector(RIGHT,-.20*c.h).addScaledVector(FWD,.34*c.h);pole.copy(RIGHT).negate().addScaledVector(UP,-1);arm(B,'L',tgt,pole);
        if(!c.gripped){curl(B,'R',1.05,.7);curl(B,'L',.75);c.gripped=1;}
    }else{
        c.gunMesh.updateMatrixWorld(true);hold(B,c.gunMesh,c.gunDef,c.h);
        if(!c.gripped){curl(B,'R',1.05,.6);curl(B,'L',1.0,.6);c.gripped=1;}
    }
    if(c.rings)c.rings.forEach((o,i)=>o.rotation.z+=dt*(i%2?2:-.8));
};
function offset(q,s,p,len){// wrist sits behind the fist
    t4.set(1,0,0).applyQuaternion(q1.copy(q).multiply(q2.copy(C.rest[s].basis).invert()));p.addScaledVector(t4,-len);t4.set(0,0,1).applyQuaternion(q1);p.addScaledVector(t4,(s==='L'?1:-1)*len*.38);return p;}
function hold(B,mesh,def,h,poleOut){
    mesh.matrixWorld.extractBasis(RIGHT,t2,FWD);RIGHT.normalize();FWD.normalize().negate();
    handQuat('R',mesh,[-.12,.12,-1],[0,-1,.22],hq);tgt.fromArray(GRIP);mesh.localToWorld(tgt);offset(hq,'R',tgt,.080*h);pole.copy(RIGHT).multiplyScalar(poleOut||.75).addScaledVector(UP,-1);arm(B,'R',tgt,pole,hq);
    handQuat('L',mesh,def.file==='pistol'?[.35,.1,-1]:[.45,.30,-1],[0,-1,.15],hq);tgt.fromArray(def.left);mesh.localToWorld(tgt);offset(hq,'L',tgt,.080*h);pole.copy(RIGHT).multiplyScalar(-(poleOut||.55)).addScaledVector(UP,-1);arm(B,'L',tgt,pole,hq);
}
// Power-down collapse: knees give way, then the body drops backwards or forwards.
C.fall=function(e,dt){
    const d=e.userData,c=d.cast;if(!c)return false;
    if(!c.fallen){c.fallen=1;c.ft=0;c.back=Math.random()<.65;c.spin=(Math.random()-.5)*1.1;c.pose={};for(const n in c.B)c.pose[n]=c.B[n].quaternion.clone();c.y0=c.r.position.y;c.sl=Math.random()<.5?1:-1;c.mat.userData.hitk.value=0;c.glow0=c.mat.userData.glowc.value.clone();}
    if(c.ft>=1)return true;c.ft=Math.min(1,c.ft+dt/(.85*Math.sqrt(c.h)));
    const t=c.ft,k=smooth(0,.45,t)*(1-.55*smooth(.5,1,t)),drop=t<.92?Math.pow(t/.92,2.1):1+.03*Math.sin((t-.92)/.08*Math.PI),dir=c.back?1:-1;
    d.rig.rotation.set(0,0,0);d.rig.position.y=0;c.g.rotation.set(0,c.spin*t,0);c.r.rotation.set(0,Math.PI,0);
    c.r.rotation.x=-dir*drop*1.5;c.r.position.set(0,c.y0-.05*k+drop*(c.kit==='heavy'?(c.back?.34:.20):c.back?.20:.15),dir*-.42*drop);
    for(const n in c.pose)c.B[n].quaternion.copy(c.pose[n]);
    e.updateMatrixWorld(true);c.r.matrixWorld.extractBasis(RIGHT,t2,FWD);RIGHT.normalize();FWD.normalize();const L=(b,a)=>{refresh(b);turnWorld(b,rq.setFromAxisAngle(RIGHT,a));refresh(b);},B=c.B;
    for(const s of ['L','R']){const m=(s==='L'?1:.55)*(c.sl>0?1:s==='L'?.6:1.5);L(B['Bip01_'+s+'_Thigh'],-.75*k*m);L(B['Bip01_'+s+'_Calf'],1.35*k*m);refreshTree(B['Bip01_'+s+'_Foot']);}
    L(B.Bip01_Spine1,.35*k*(c.back?1:-1));L(B.Bip01_Neck,(c.back?-.5:.5)*Math.sin(Math.PI*clamp(t*1.1)));
    for(const s of ['L','R']){const x=s==='L'?1:-1;refreshTree(B['Bip01_'+s+'_Clavicle']);world(B['Bip01_'+s+'_UpperArm'],t1);tgt.copy(t1).addScaledVector(RIGHT,x*(.12+.36*t)*c.h).addScaledVector(FWD,(.30*(1-t)+.02)*c.h);t2.set(0,1,0).transformDirection(c.r.matrixWorld);tgt.addScaledVector(t2,(-.35+.25*t*c.sl*x)*c.h);pole.copy(RIGHT).multiplyScalar(x).addScaledVector(FWD,-.3);
        if(c.ft>.12)arm(B,s,tgt,pole);}
    if(!c.dropped&&t>.15){c.dropped=1;d.gunGroup.visible=false;}
    c.mat.userData.glowc.value.copy(c.glow0).multiplyScalar(t<.6?(Math.sin(t*70)>0?1:.2)*(1-t):0);
    return true;
};
C.popHelmet=function(e,scene){
    const c=e.userData.cast;if(!c||c.headless)return null;c.headless=1;const h=c.B.Bip01_Head;h.updateWorldMatrix(true,false);
    const o=new THREE.Mesh(C.kits[c.kit].helmet,tintable(C.kits[c.kit].material,0,0));o.material.skinning=false;o.material.userData.tint.value.copy(c.mat.userData.tint.value);o.material.userData.glowc.value.copy(c.mat.userData.glowc.value);
    const g=new THREE.Group();o.position.y=-1.70;g.add(o);h.matrixWorld.decompose(g.position,q1,t1);g.scale.setScalar(c.h);g.position.y+=.1*c.h;h.scale.setScalar(.001);return g;
};
C.disposable=o=>!(o&&o.userData&&o.userData.shared);

/* ---- first person ---- */
let hands=null;
function armsOnly(g,sk,name){
    const ok=sk.bones.map(b=>(name==='suit'?/_(UpperArm|Forearm|Hand|Finger)/:/_(Forearm|Hand)/).test(b.name)),ix=g.index,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,keep=[],main=i=>{let b=0,w=-1;for(const [f,h] of [['getX','getX'],['getY','getY'],['getZ','getZ'],['getW','getW']]){const x=sw[h](i);if(x>w){w=x;b=si[f](i);}}return b;};
    for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);if(ok[main(a)]&&ok[main(b)]&&ok[main(c)])keep.push(a,b,c);}
    const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(keep);return shared(o);
}
C.dressWeapon=function(game){
    if(!C.ready||!game.weaponModel)return;const key=game.weaponKey,model=game.weaponModel;
    const hide=o=>o.traverse(m=>{if(m.isMesh&&!m.userData.saberEnergy)m.visible=false;});
    const col={pistol:[0x8a6a1e,0xffcf62],rifle:[0x8d2f16,0xffd24a],blaster:[0x1d5a80,0x4fd8ff],cannon:[0x4f2a78,0xd58cff],grenade:[0x8a4a14,0xff9a3a],saber:[0x26425c,0x42d9ff]}[key];
    const add=(p,o)=>{o.castShadow=false;o.material.fog=false;o.traverse(m=>m.layers.set(1));p.add(o);return o;};
    if(key==='saber'){for(const s of ['right','left']){const v=game.saberHands&&game.saberHands[s];if(!v)continue;hide(v);const staff=game.saberMode==='staff',h=add(v,C.gun('hilt',col[0],s==='left'?0x9c79ff:col[1]));h.scale.set(1.25,1,1.25);if(staff){const k=add(v,C.gun('hilt',col[0],col[1]));k.scale.set(1.25,1,1.25);k.rotation.z=Math.PI;}}}
    else{hide(model);const o=add(model,C.gun(key,col[0],col[1]));o.scale.setScalar(key==='pistol'?.98:1);model.gun=o;}
    if(!hands){hands=body('medium',tintable(C.kits.medium.material,0x2b4a63,0x46d6ff,2),armsOnly);hands.meshes.forEach(m=>{m.layers.set(1);m.castShadow=false;if(m.name==='suit'){m.material=m.material.clone();m.material.userData={shared:true};}m.material.fog=false;});game.camera.add(hands.g);}
};
C.poseArms=function(game){
    if(!hands)return;const key=game.weaponKey,m=game.weaponModel,B=hands.B,show=!!m&&m.visible&&game.gameState.isPlaying&&(key==='saber'?!!(game.saberHands&&game.saberHands.right):!!m.gun);hands.g.visible=show;if(!show)return;
    const s=m.scale.x;hands.g.scale.setScalar(s*1.06);{const H0=s*1.06;hands.g.position.set(key==='saber'?0:m.position.x-.115*s,m.position.y+.03*s-1.43*H0,m.position.z+.49*s-game.recoil*.5);}
    game.camera.updateMatrixWorld(true);game.camera.matrixWorld.extractBasis(axis,t1,t2);axis.normalize();const R=axis.clone(),U=t1.clone().normalize();
    const H=s*1.06,park=side=>{tgt.set(side==='L'?-.34:.34,-.95,-.35).applyMatrix4(game.camera.matrixWorld);arm(B,side,tgt,pole.copy(U).negate());};
    const g=(side,k,th)=>{if(hands['g'+side]!==k){hands['g'+side]=k;curl(B,side,k,th);}};
    if(key==='saber'){
        const hs=game.saberHands,one=(side,o,y)=>{const x=side==='R'?-1:1;handQuat(side,o,[x*.9,0,-.45],[0,-1,0],hq);tgt.set(0,y,0);o.localToWorld(tgt);offset(hq,side,tgt,.085*H);arm(B,side,tgt,pole.copy(R).multiplyScalar(-x*.9).addScaledVector(U,-1),hq);g(side,1.05,.7);};
        one('R',hs.right,game.saberMode==='staff'?.06:-.03);if(hs.left)one('L',hs.left,-.03);else if(game.saberMode==='staff')one('L',hs.right,-.08);else park('L');
    }else if(key==='grenade'){
        const o=m.gun;o.updateWorldMatrix(true,false);handQuat('R',o,[-.35,.55,-1],[-.75,-.5,.1],hq);tgt.set(.035,-.075,.075);o.localToWorld(tgt);offset(hq,'R',tgt,.06*H);arm(B,'R',tgt,pole.copy(R).addScaledVector(U,-1),hq);g('R',.55,.3);park('L');
    }else{m.gun.updateWorldMatrix(true,false);hold(B,m.gun,GUN[key],H,1.1);g('R',1.05,.6);g('L',1,.6);}
};
root.ArenaCast=C;
})(typeof window==='undefined'?globalThis:window);
