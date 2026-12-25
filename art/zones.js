/* ArenaZones: campaign route, per-zone street layouts, aid bays, open-gate portals and a waypoint guide for Three.js r128.
   Data and visuals only. The game owns collision, health and enemies; it reads route() and layout(), then calls
   bay(), portal() and guide() for the pictures. Works on its own: nothing here needs the other art modules. */
(function(root){
'use strict';
const Z={},rng=s=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
/* Gates in sign order: north, south, west, east, each at road -56, 0, 56. */
Z.GATES=[];for(const [nx,nz,w] of [[0,-1,'N'],[0,1,'S'],[-1,0,'W'],[1,0,'E']])[-56,0,56].forEach((at,i)=>Z.GATES.push({id:Z.GATES.length,name:w+(i+1),at,half:at?4.5:6,height:at?7.2:8.2,nx,nz,x:nx?nx*119:at,z:nz?nz*119:at}));
const gate=n=>Z.GATES.find(g=>g.name===n);
/* One entry per theme index: where you come in, where the fighting moves to, which gate opens at the end.
   The last stop is always the boss ground. */
const ROUTE={
 0:{first:1,last:5,stops:[[0,8,'CENTRAL PLAZA'],[0,56,'LUNAR RUINS'],[56,56,'PORT CROSSING']],exit:'E2'},
 1:{first:6,last:10,enter:'W2',stops:[[-56,0,'ORE YARDS'],[0,-56,'SMELTER ROW'],[56,0,'TITAN FURNACE']],exit:'S3'},
 2:{first:11,last:20,enter:'N3',stops:[[56,-56,'BROKEN MILE'],[0,-56,'DUST MARKET'],[-56,0,'BONE CANYON'],[0,56,'SERPENT PIT']],exit:'W3'},
 3:{first:21,last:30,enter:'E3',stops:[[56,56,'OUTER WARD'],[56,-56,'SHIELD ROW'],[0,-56,'COLD TERRACES'],[-56,0,'AEGIS COURT']],exit:'N1'},
 7:{first:31,last:40,enter:'S1',stops:[[-56,56,'HATCHERY'],[0,56,'SILK TOWERS'],[56,0,'BLACK LABS'],[-56,-56,'THE NEST']],exit:'E1'},
 4:{first:41,last:50,enter:'W1',stops:[[-56,-56,'ASH STEPS'],[-56,56,'SILENT ROWS'],[56,56,'RED CLOISTER'],[0,-56,'REAPER ALTAR']],exit:'N2'},
 5:{first:51,last:60,enter:'S2',stops:[[0,56,'GOLDEN WAY'],[-56,56,'PILLAR FIELDS'],[-56,-56,'HIGH COURT'],[56,-56,'OMEGA THRONE']],exit:'N3'},
 6:{first:61,last:61,enter:'S3',stops:[[0,56,'GROUND ZERO']]}};
Z.order=[0,1,2,3,7,4,5,6];
Z.themeIndex=wave=>{for(const k of Z.order)if(wave<=ROUTE[k].last)return k;return 6;};
Z.route=index=>{const r=ROUTE[index];return {...r,number:Z.order.indexOf(index)+1,enter:r.enter?gate(r.enter):null,exit:r.exit?gate(r.exit):null};};
Z.stop=wave=>{const r=ROUTE[Z.themeIndex(wave)],n=r.last-r.first+1,i=wave>=r.last?r.stops.length-1:Math.min(r.stops.length-(n>1?2:1),Math.floor(Math.max(0,wave-r.first)*(r.stops.length-1)/Math.max(1,n-1)));const [x,z,name]=r.stops[i];return {index:i,x,z,name};};

/* ---- street layouts ----
   Sixteen blocks sit between the roads. Each zone fills them from its own set of building types, so every zone has a
   different plan. Entries: [x,y,z,w,h,l,material,solid]; 'dark' above 6 m is drawn as a glass building. */
const SPAN=[[-115,-65],[-47,-10.5],[10.5,47],[65,115]];
const T={
 towers(c){const n=c.w>40?2:1;for(let i=0;i<n;i++)for(let j=0;j<n;j++){if(n===2&&(i+j)%2!==c.odd)continue;const w=11+c.r()*4,l=11+c.r()*4,h=c.tall*(.75+c.r()*.6);c.box((i-(n-1)/2)*25,h/2,(j-(n-1)/2)*25,w,h,l,'dark');}
    for(const q of [-1,1]){c.box(q*c.w*.34,.65,-q*c.d*.30,6,1.3,1.6,'steel');c.box(q*c.w*.12,.65,-q*c.d*.40,1.6,1.3,5,'steel');}},
 shops(c){for(const q of c.w>40?[-1,1]:[0]){c.shell(q*13,q*8,14,13,5.2,'steel');}c.box(c.w*.36,1.1,-c.d*.36,4,2.2,3,'cover');c.box(-c.w*.36,1.1,c.d*.36,3,2.2,4,'cover');},
 yard(c){for(let i=0;i<4;i++)for(let j=0;j<3;j++){if(c.r()<.34)continue;const x=(i-1.5)*c.w*.23,z=(j-1)*c.d*.31;c.box(x,1.35,z,6.4,2.7,2.7,'cover');if(c.r()<.4)c.box(x+.4,4.05,z,6.4,2.7,2.7,'cover');}},
 hangar(c){c.shell(0,0,Math.min(24,c.w-8),Math.min(18,c.d-8),7.4,'steel');for(const q of [-1,1])c.box(q*(c.w*.5-3),1.35,q*6,2.7,2.7,6.4,'cover');},
 stacks(c){for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const h=8+c.r()*7;c.box(i*c.w*.27,h/2,j*c.d*.27,5,h,5,'steel');}c.box(0,6.6,-c.d*.27,c.w*.54-5,.9,1.8,'steel');c.box(0,6.6,c.d*.27,c.w*.54-5,.9,1.8,'steel');c.box(0,1.5,0,8,3,5,'cover');},
 ruins(c){for(let i=0;i<7;i++){const x=(c.r()-.5)*c.w*.8,z=(c.r()-.5)*c.d*.8,h=1.4+c.r()*3.4,a=c.r()<.5;c.box(x,h/2,z,a?7+c.r()*4:1.2,h,a?1.2:7+c.r()*4,'sand');if(c.r()<.5)c.box(x+(a?3.6:1.8),h*.32,z+(a?1.8:3.6),a?1.2:2.8,h*.64,a?2.8:1.2,'sand');}},
 terrace(c){const s=Math.min(c.w,c.d)*.62;c.box(0,.75,0,s,1.5,s,'steel');c.box(0,2.25,0,s*.62,1.5,s*.62,'steel');c.box(0,3.75,0,s*.28,1.5,s*.28,'steel');for(const [i,j] of [[-1,-1],[1,1]])c.box(i*c.w*.42,1.1,j*c.d*.42,3,2.2,3,'cover');},
 pylons(c){const h=9+c.r()*4;for(const i of [-1,1])for(const j of [-1,1])c.box(i*c.w*.3,h/2,j*c.d*.3,3,h,3,'steel');for(const i of [-1,1])c.box(i*c.w*.3,h-1,0,1.6,.9,c.d*.6-3,'steel');c.box(0,1.1,0,9,2.2,3,'steel');},
 halls(c){const h=6.8;c.box(-c.w*.24,h/2,0,8,h,c.d*.66,'dark');c.box(c.w*.24,h/2,0,8,h,c.d*.66,'dark');c.box(0,1.2,-c.d*.2,3.4,2.4,3.4,'cover');c.box(0,1.2,c.d*.2,3.4,2.4,3.4,'cover');},
 plaza(c){c.box(0,.5,0,14,1,14,'steel');c.box(0,3.6,0,2.6,5.2,2.6,'steel');for(const q of [-1,1]){c.box(q*c.w*.36,.6,0,1.6,1.2,9,'steel');c.box(0,.6,q*c.d*.36,9,1.2,1.6,'steel');}}};
/* rows run north to south, columns west to east; `tall` is the usual tower height */
const PLAN={
 1:{tall:19,rows:['yard stacks towers yard','stacks hangar yard hangar','yard towers stacks hangar','towers yard hangar stacks']},
 2:{tall:12,rows:['ruins ruins towers ruins','plaza ruins ruins yard','ruins towers ruins ruins','yard ruins plaza ruins']},
 3:{tall:26,rows:['towers terrace terrace towers','pylons plaza plaza pylons','terrace pylons pylons terrace','towers halls halls towers']},
 7:{tall:27,rows:['pylons towers halls towers','towers halls pylons towers','halls towers towers halls','towers pylons halls towers']},
 4:{tall:22,rows:['terrace pylons pylons terrace','ruins halls halls ruins','terrace towers towers terrace','halls ruins ruins halls']},
 5:{tall:30,rows:['towers plaza pylons towers','terrace halls halls terrace','pylons plaza plaza pylons','towers terrace terrace towers']},
 6:{tall:20,rows:['ruins stacks towers ruins','towers yard ruins stacks','stacks ruins yard towers','ruins towers stacks ruins']}};
/* clear = {x,z}: ground kept open for the boss */
Z.layout=(index,clear)=>{
    const plan=PLAN[index];if(!plan)return null;const out=[],r=rng(700+index*91);
    plan.rows.forEach((row,bz)=>row.split(' ').forEach((name,bx)=>{
        const [x0,x1]=SPAN[bx],[z0,z1]=SPAN[bz],cx=(x0+x1)/2,cz=(z0+z1)/2;
        const box=(x,y,z,w,h,l,key,solid=true)=>{x+=cx;z+=cz;
            if(x-w/2<x0||x+w/2>x1||z-l/2<z0||z+l/2>z1)return false;
            if(clear){const dx=Math.max(0,Math.abs(x-clear.x)-w/2),dz=Math.max(0,Math.abs(z-clear.z)-l/2);if(Math.hypot(dx,dz)<25)return false;}
            out.push([x,y,z,w,h,l,key,solid]);return true;};
        const shell=(x,z,w,l,h,key)=>{// walls and roof with doorways; keep it whole or leave it out
            const n=out.length,e=(w-4.8)/2;let ok=box(x-w/2+.3,h/2,z,.6,h,l,key)&&box(x+w/2-.3,h/2,z,.6,h,l,key);
            for(const zz of [z-l/2+.3,z+l/2-.3])for(const s of [-1,1])ok=ok&&box(x+s*(2.4+e/2),h/2,zz,e,h,.6,key);
            ok=ok&&box(x,h+.24,z,w,.48,l,key);if(!ok){out.length=n;return;}
            for(const s of [-1,1])for(const zz of [z-l/2,z+l/2])out.push([cx+x+s*2.45,1.7,cz+zz,.14,3.4,.08,'cyan',false]);};
        T[name]({r,w:x1-x0,d:z1-z0,odd:(bx+bz)%2,tall:plan.tall,box,shell});
    }));
    return out;
};
/* Aid bay sites: just off the junctions, spread over the map. `open(x,z)` says whether a site is free. */
Z.baySites=(open,count=5)=>{const s=[],c=[];for(const x of [-69,-43,-14,14,43,69])for(const z of [-69,-43,-14,14,43,69])if(open(x,z))c.push([x,z]);
    if(!c.length)return s;s.push(c.reduce((a,b)=>Math.hypot(...b)<Math.hypot(...a)?b:a));
    while(s.length<count&&s.length<c.length)s.push(c.reduce((a,b)=>{const d=p=>Math.min(...s.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])));return d(b)>d(a)?b:a;}));return s;};

/* ---- aid bay ---- */
const HEAL=0x4dffb0,std=(c,r,m)=>new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:r,metalness:m}),lit=(c,o,x)=>new THREE.MeshBasicMaterial(Object.assign({color:c,transparent:true,opacity:o,depthWrite:false,toneMapped:false,side:THREE.DoubleSide},x));
Z.bay=(x,z)=>{
    const g=new THREE.Group(),add=(geo,mat,px=0,py=0,pz=0,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(px,py,pz);m.rotation.set(rx,ry,rz);m.raycast=()=>{};g.add(m);return m;};
    const shell=std(0xe4ebec,.38,.15),dark=std(0x27313a,.45,.6),glow=lit(HEAL,.95),soft=lit(HEAL,.16,{blending:THREE.AdditiveBlending,map:fade()});
    const base=add(new THREE.CylinderGeometry(1.95,2.15,.16,40),dark,0,.08);base.receiveShadow=true;add(new THREE.CylinderGeometry(1.55,1.6,.05,40),std(0x59666e,.6,.3),0,.18);
    const ring=add(new THREE.RingGeometry(1.62,1.86,48,1,0,Math.PI*2),glow,0,.175,0,-Math.PI/2);
    // two ribs lean over the pad, with a scanner head between them
    for(const q of [-1,1]){const rib=add(new THREE.TorusGeometry(1.75,.13,10,28,Math.PI*.62),shell,0,.95,q*.62,0,Math.PI/2,0);rib.position.set(q*.55,.75,-.35);rib.rotation.set(0,Math.PI/2,0);rib.scale.set(1,1.35,1);rib.castShadow=true;
        const line=add(new THREE.TorusGeometry(1.62,.025,6,28,Math.PI*.58),glow,q*.55,.75,-.35,0,Math.PI/2,0);line.scale.set(1,1.35,1);}
    const back=add(new THREE.BoxGeometry(1.5,2.1,.26),shell,0,1.15,1.62);back.castShadow=true;add(new THREE.BoxGeometry(1.2,1.35,.04),dark,0,1.35,1.475);
    const bar=add(new THREE.PlaneGeometry(1,.10),glow,0,.86,1.44,0,Math.PI,0);
    for(const [w,h] of [[.62,.2],[.2,.62]])add(new THREE.PlaneGeometry(w,h),glow,0,1.5,1.44,0,Math.PI,0);
    // floating cross, readable from across the street
    const sign=new THREE.Group();sign.position.y=4.15;for(const [w,h] of [[.95,.3],[.3,.95]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.12),glow);m.raycast=()=>{};sign.add(m);}g.add(sign);
    const beam=add(new THREE.CylinderGeometry(1.5,1.62,3.1,32,1,true),soft,0,1.75);const scan=add(new THREE.RingGeometry(1.1,1.5,40),lit(HEAL,.7,{blending:THREE.AdditiveBlending}),0,1,0,-Math.PI/2);
    g.position.set(x,0,z);g.rotation.y=Math.atan2(-x,-z)+Math.PI;let t=0;
    return {group:g,x,z,charge:1,active:false,update(dt){t+=dt;const c=this.charge,ready=!this.locked;ring.geometry.setDrawRange(0,Math.round(48*c)*6);bar.scale.x=Math.max(.02,c*1.1);glow.color.setHex(ready?HEAL:0xff8a4a);glow.opacity=ready?.95:.55;
        sign.rotation.y=t*1.1;sign.position.y=4.15+.08*Math.sin(t*2);sign.visible=ready;beam.visible=ready;soft.opacity=this.active?.17+.05*Math.sin(t*9):.045+.02*Math.sin(t*2);scan.visible=this.active;scan.position.y=.25+(t*1.6%1)*2.7;},
        dispose(){g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});if(g.parent)g.parent.remove(g);}};
};

/* ---- open gate: a flat pane whose shader draws a lit tunnel behind it, plus a green sign ---- */
Z.portal=(q,title,color)=>{
    const g=new THREE.Group(),w=q.half*2+.2,h=q.height,ry=Math.atan2(-q.nx,-q.nz),c=new THREE.Color(color).convertSRGBToLinear(),U={t:{value:0},c:{value:c},a:{value:new THREE.Vector2(w/2,h)},eye:{value:new THREE.Vector3()},open:{value:0}};
    const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.ShaderMaterial({uniforms:U,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`uniform float t,open;uniform vec3 c,eye;uniform vec2 a;varying vec3 p;
        void main(){vec3 o=vec3(p.x,p.y,0.),d=normalize(p-eye);d.z=min(d.z,-.02);float D=34.,tx=((d.x>0.?a.x:-a.x)-o.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=((d.y>0.?a.y*.5:-a.y*.5)-o.y)/(abs(d.y)<1e-4?1e-4:d.y),tz=-D/d.z,s=min(min(tx,ty),tz);vec3 q=o+d*s;float z=-q.z,k=z/D;
        vec3 far=c*1.5+.35;vec3 col;float rib=smoothstep(.10,.16,abs(fract(z/3.4)-.5));float ln=fwidth(z/3.4);
        if(tz<=min(tx,ty)){col=far*(1.15-.25*length(q.xy/a));}
        else{bool fl=ty<tx&&d.y<0.;bool ce=ty<tx&&d.y>0.;vec3 base=fl?vec3(.045,.05,.055):ce?vec3(.05,.055,.06):vec3(.10,.115,.125);
            float u=ty<tx?q.x/a.x:q.y/(a.y*.5);base*=.7+.3*smoothstep(1.,.8,abs(u));base*=mix(.55,1.,rib);col=base*(.5+2.2*k);
            float strip=fl?smoothstep(.03,.0,abs(abs(u)-.86)):ce?smoothstep(.10,.06,abs(u)):smoothstep(.05,.02,abs(u-.28));
            float run=.55+.45*step(.5,fract(z/3.4+.25))*(.6+.4*sin(t*5.-z*.7));col+=(c*1.6+.25)*strip*run*(fl?.8:1.);
            if(fl)col+=far*.30*pow(k,1.5);col=mix(col,far,pow(k,2.2)*.85);}
        col*=smoothstep(0.,.35,open);gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        }`,extensions:{derivatives:true}}));pane.position.y=h/2;pane.raycast=()=>{};g.add(pane);
    const cv=document.createElement('canvas');cv.width=1024;cv.height=240;const x=cv.getContext('2d');x.fillStyle='#04231b';x.fillRect(0,0,1024,240);x.strokeStyle='#5dffc0';x.lineWidth=8;x.strokeRect(12,12,1000,216);x.fillStyle='#5dffc0';x.fillRect(34,34,190,172);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#04231b';x.font='800 104px system-ui,sans-serif';x.fillText(q.name,129,126);x.textAlign='left';x.fillStyle='#fff';x.font='700 74px system-ui,sans-serif';x.fillText(title,256,88,730);x.fillStyle='#7dffd0';x.font='700 54px system-ui,sans-serif';x.fillText('GATE OPEN',256,168,730);
    const map=new THREE.CanvasTexture(cv);map.encoding=THREE.sRGBEncoding;map.anisotropy=8;const sw=q.half>5?9.6:7.8,sign=new THREE.Mesh(new THREE.PlaneGeometry(sw,sw*.234),new THREE.MeshBasicMaterial({map,toneMapped:false}));sign.position.set(0,h+1.18,1.92);sign.raycast=()=>{};g.add(sign);
    const green=new THREE.MeshBasicMaterial({color:0x4dffb0,toneMapped:false}),strip=(sx,sy,sz,px,py,pz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),green);m.position.set(px,py,pz);m.raycast=()=>{};g.add(m);};
    for(const s of [-1,1]){strip(.2,3.2,.08,s*(q.half+1.15),3.3,2.1);strip(1.1,.14,.08,s*(q.half+1.15),7.2,2.1);strip(.14,h,.10,s*(q.half-.02),h/2,.5);}strip(q.half*1.6,.12,.12,0,h,1.75);
    const pool=new THREE.Mesh(new THREE.PlaneGeometry(q.half*1.9,13),lit(color,.22,{blending:THREE.AdditiveBlending,map:fade()}));pool.rotation.x=-Math.PI/2;pool.position.set(0,.08,6.6);pool.raycast=()=>{};g.add(pool);
    g.position.set(q.x-q.nx*.22,0,q.z-q.nz*.22);g.rotation.y=ry;g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert();
    return {group:g,gate:q,update(dt,cam,open){U.t.value+=dt;U.open.value=open;U.eye.value.copy(cam).applyMatrix4(inv);U.eye.value.y-=h/2;U.eye.value.z=Math.max(.05,U.eye.value.z);pool.material.opacity=.22*open*(.85+.15*Math.sin(U.t.value*2));},
        dispose(){map.dispose();g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});if(g.parent)g.parent.remove(g);}};
};
function fade(){const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,128,0,0);g.addColorStop(0,'#000');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(0,0,64,128);return new THREE.CanvasTexture(c);}

/* ---- waypoint: light column in the world, arrow and distance on screen ---- */
const CSS=`.azg{position:absolute;left:50%;top:27%;transform:translateX(-50%);z-index:70;display:flex;align-items:center;gap:10px;width:max-content;max-width:92%;padding:8px 14px 8px 10px;border-radius:12px;background:rgba(5,24,22,.84);border:1px solid #4dffb0;color:#f2fff9;font:700 14px/1.25 system-ui,sans-serif;pointer-events:none}
.azg svg{width:30px;height:30px;flex:none}.azg b{display:block;font-size:15px}.azg span{color:#8ff0d3;font-weight:600;font-size:13px}
.azf{position:absolute;inset:0;z-index:205;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#02080b;color:#fff;font-family:system-ui,sans-serif;text-align:center;opacity:0;pointer-events:none;transition:opacity .45s}
.azf small{font-size:15px;font-weight:700;color:#7dffd0}.azf strong{font-size:clamp(28px,8vw,56px);line-height:1.1;margin:8px 16px}.azf em{font-style:normal;font-size:15px;color:#b8ccd0}
@media (orientation:landscape) and (max-height:560px){.azg{top:4%}}@media (prefers-reduced-motion:reduce){.azf{transition:none}}`;
function style(){if(document.getElementById('azStyle'))return;const s=document.createElement('style');s.id='azStyle';s.textContent=CSS;document.head.appendChild(s);}
Z.guide=(scene,box,o)=>{// o: {x,z,title,note,light}
    style();const el=document.createElement('div');el.className='azg';el.setAttribute('role','status');el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l7 18-7-4.500L5 20z" fill="#4dffb0"/></svg><div><b></b><span></span></div>';el.querySelector('b').textContent=o.title;box.appendChild(el);const arrow=el.querySelector('svg'),note=el.querySelector('span');
    let col=null;if(o.light){col=new THREE.Group();const m=lit(0x2ee89a,.30,{fog:false}),r=lit(0x2ee89a,.9,{fog:false});for(const [geo,mat,y,rx] of [[new THREE.CylinderGeometry(.8,.8,40,24,1,true),m,20,0],[new THREE.TorusGeometry(3,.10,8,56),r,.14,Math.PI/2]]){const q=new THREE.Mesh(geo,mat);q.position.y=y;q.rotation.x=rx;q.raycast=()=>{};q.renderOrder=6;col.add(q);}col.position.set(o.x,0,o.z);scene.add(col);}
    let t=0,last='';return {el,update(dt,p,yaw){t+=dt;const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz),a=Math.atan2(-dx,-dz)-yaw;arrow.style.transform='rotate('+(-a)+'rad)';const s=o.note+' · '+Math.round(d)+' m';if(s!==last)note.textContent=last=s;if(col)col.children[1].scale.setScalar(1+.08*Math.sin(t*3));return d;},
        dispose(){el.remove();if(col){scene.remove(col);col.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});}}};
};
/* Full-screen card between zones: covers the rebuild, then fades. */
Z.curtain=box=>{style();const el=document.createElement('div');el.className='azf';el.innerHTML='<small></small><strong></strong><em></em>';box.appendChild(el);return {show(a,b,c){const n=el.children;n[0].textContent=a;n[1].textContent=b;n[2].textContent=c;el.style.opacity=1;},hide(){el.style.opacity=0;},remove(){el.remove();}};};
root.ArenaZones=Z;
})(typeof window==='undefined'?globalThis:window);
