/* ArenaAgent: watch a small neural network play, look inside its head, and take over whenever you like.
   The network (60 senses -> 32 -> 22 actions) picks a combat action four times a second and keeps learning while it plays.
   Finding a way through the streets, walking to a gate and going for an aid bay are planned with a map search, not learned.
   Starting weights come from art/agent-brains.json (tools/train_agent.py); without that file a pilot starts from noise.
   start(game, algorithm) · step(dt) before the player moves · frame(dt) once per picture · stop() · view: camera to draw with */
(function(root){
'use strict';
const PILOTS={
    'Double DQN':{call:'NOVA',tag:'The tactician',hue:'#5fe6ff'},
    'DQN':{call:'ECHO',tag:'The aggressor',hue:'#ff7a5c'},
    'PPO':{call:'VEGA',tag:'The improviser',hue:'#c58bff'}
};
const GUNS=['pistol','rifle','blaster','saber','cannon','grenade'];
const ACTS=['Hold and fire','Advance firing','Retreat firing','Strafe left','Strafe right','Strafe left firing','Strafe right firing','Reload','Jet boost','Draw pistol','Draw machine gun','Draw blaster','Draw saber','Draw cannon','Draw grenades','Saber guard','Rush in','Dash left','Dash right','Energy shield','Force pulse','Slow time'];
const SHORT=['HOLD','ADVANCE','RETREAT','LEFT','RIGHT','LEFT+F','RIGHT+F','RELOAD','BOOST','PISTOL','RIFLE','BLASTER','SABER','CANNON','GRENADE','GUARD','RUSH','DASH L','DASH R','SHIELD','PULSE','SLOW'];
const KEYS=[[],['KeyW'],['KeyS'],['KeyA'],['KeyD'],['KeyA'],['KeyD'],[],[],[],[],[],[],[],[],[],['KeyW'],['KeyA'],['KeyD'],[],[],[]],FIRE=[0,1,2,5,6,16,19,20,21],MOVE=[1,2,3,4,5,6,16];
const GROUPS=[['BODY',[0,1,2,9,10,11,17]],['TARGET',[3,4,5,6,7,8,12]],['WALLS',[13,14,15,16]],['WEAPONS',Array.from({length:24},(_,i)=>18+i)],['DANGER',[42,43,44,45,46,47,48,49,50,51,52,53]],['POWERS',[54,55,56,57,58,59]]];
const NX=60,NH=32,NA=22,KEY='fps-arena-agent-v6-';
const A={PILOTS,ACTS,NX,NH,NA,on:false,manual:false,view:null,brains:null,teacher:null,record:null,speed:1,mode:'chase'};
let G=null,B=null,ui=null,fig=null,cam=null;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),damp=(k,dt)=>1-Math.exp(-k*dt);

/* ---- the network ---- */
const rnd=k=>()=>Math.random()*k*2-k;
const blank=()=>({a:Array.from({length:NH},()=>Array.from({length:NX},rnd(.2))),b:Array(NH).fill(0),c:Array.from({length:NA},()=>Array.from({length:NH},rnd(.1))),d:Array(NA).fill(0),v:Array(NX).fill(0),updates:0});
const sane=n=>n&&n.a&&n.a.length===NH&&n.a[0].length===NX&&n.c.length===NA&&n.a.every(r=>r.every(Number.isFinite))&&n.c.every(r=>r.every(Number.isFinite))&&n.d.every(Number.isFinite);
const copy=n=>JSON.parse(JSON.stringify(n));
function forward(n,x){const h=new Array(NH),q=new Array(NA);for(let i=0;i<NH;i++){let s=n.b[i];const w=n.a[i];for(let j=0;j<NX;j++)s+=w[j]*x[j];h[i]=Math.tanh(s);}for(let i=0;i<NA;i++){let s=n.d[i];const w=n.c[i];for(let j=0;j<NH;j++)s+=w[j]*h[j];q[i]=s;}return {h,q};}
const softmax=(q,ok)=>{const m=Math.max(...ok.map(i=>q[i])),p=q.map((v,i)=>ok.includes(i)?Math.exp(v-m):0),s=p.reduce((a,b)=>a+b,0);return p.map(v=>v/s);};
const best=(q,ok)=>ok.reduce((b,k)=>q[k]>q[b]?k:b,ok[0]);
/* which actions make sense for a set of senses */
const valid=x=>{const o=[];for(let i=0;i<NA;i++)if(i<7||i===16||i===7&&x[2]<1&&!x[10]||i===8||i===15&&x[10]===1||i>=9&&i<15&&x[18+(i-9)*4+1]===1&&x[18+(i-9)*4]===0||(i===17||i===18)&&x[54]===1||i===19&&x[55]===1||i===20&&x[56]===1||i===21&&x[57]===1)o.push(i);return o;};
function save(){if(!B)return;try{localStorage.setItem(KEY+B.algo,JSON.stringify(B.net));}catch(_){}}
function backprop(n,x,h,g,lr){// g: gradient at the outputs, sparse
    const hg=new Array(NH).fill(0);for(let k=0;k<NA;k++){const e=g[k];if(!e)continue;const w=n.c[k];for(let j=0;j<NH;j++){hg[j]+=e*w[j];w[j]-=lr*e*h[j];}n.d[k]-=lr*e;}
    for(let j=0;j<NH;j++){const e=hg[j]*(1-h[j]*h[j]);if(!e)continue;const w=n.a[j];for(let i=0;i<NX;i++)w[i]-=lr*e*x[i];n.b[j]-=lr*e;}
}
function learn(y,r,done){
    const l=B.last;if(!l)return;const n=B.net;B.ret=(B.ret||0)*.98+r;
    if(B.algo==='PPO'){
        const val=z=>{let s=0;for(let i=0;i<NX;i++)s+=n.v[i]*z[i];return s;};B.path.push({...l,r,done,next:done?0:val(y),val:val(l.x)});if(B.path.length<64&&!done)return;
        let gae=0;const P=B.path;for(let i=P.length-1;i>=0;i--){const e=P[i];gae=e.r+.97*e.next-e.val+(e.done?0:.97*.95*gae);e.adv=gae;e.ret=gae+e.val;}
        const mean=P.reduce((a,e)=>a+e.adv,0)/P.length,sd=Math.sqrt(P.reduce((a,e)=>a+(e.adv-mean)**2,0)/P.length+1e-6);
        for(let ep=0;ep<3;ep++)for(const e of P){const {h,q}=forward(n,e.x),p=softmax(q,valid(e.x)),ratio=p[e.a]/Math.max(1e-8,e.prob),adv=clamp((e.adv-mean)/sd,-3,3);if(!(adv>0&&ratio>1.2||adv<0&&ratio<.8))backprop(n,e.x,h,p.map((v,j)=>-adv*ratio*((j===e.a?1:0)-v)),.0006);const err=clamp(val(e.x)-e.ret,-5,5);for(let i=0;i<NX;i++)n.v[i]-=.002*err*e.x[i];n.updates++;}
        B.path=[];if(!sane(n))B.net=copy(B.start);save();return;
    }
    B.mem.push({x:l.x,a:l.a,r,y,done});if(B.mem.length>3000)B.mem.shift();if(B.mem.length<64)return;
    for(let i=0;i<8;i++){const e=B.mem[Math.random()*B.mem.length|0],p=forward(n,e.x);let t=e.r;if(!e.done){const ok=valid(e.y),far=forward(B.target,e.y).q;t+=.95*(B.algo==='DQN'?Math.max(...ok.map(k=>far[k])):far[best(forward(n,e.y).q,ok)]);}
        const g=new Array(NA).fill(0);g[e.a]=clamp(p.q[e.a]-t,-1,1);backprop(n,e.x,p.h,g,.0008);if(++n.updates%250===0)B.target=copy(n);}
    if(n.updates%400===0){if(!sane(n)){B.net=copy(B.start);B.target=copy(B.start);}save();}
}

/* ---- finding a way ---- */
const N=60,CELL=4,HALF=120,cellOf=(x,z)=>clamp(Math.floor((z+HALF)/CELL),0,N-1)*N+clamp(Math.floor((x+HALF)/CELL),0,N-1),centre=i=>[(i%N+.5)*CELL-HALF,((i/N|0)+.5)*CELL-HALF];
const route={goal:-1,nav:null,dist:new Int32Array(N*N),pts:[]};
function flood(goal){
    const nav=G.navigation&&G.navigation[0];if(!nav)return;if(route.goal===goal&&route.nav===nav)return;route.goal=goal;route.nav=nav;const d=route.dist.fill(-1),b=nav.blocked,q=new Int32Array(N*N);let h=0,t=0,g=goal;
    if(b[g]){let m=1e9;const [gx,gz]=centre(goal);for(let i=0;i<b.length;i++)if(!b[i]){const [x,z]=centre(i),k=(x-gx)**2+(z-gz)**2;if(k<m){m=k;g=i;}}}
    q[t++]=g;d[g]=0;while(h<t){const i=q[h++],x=i%N,z=i/N|0;for(const j of [x>0?i-1:-1,x<N-1?i+1:-1,z>0?i-N:-1,z<N-1?i+N:-1])if(j>=0&&!b[j]&&d[j]<0&&G.navOpen(nav,i,j)){d[j]=d[i]+1;q[t++]=j;}}
}
const from=V(),to=V();
const open=(x0,z0,x1,z1,y)=>{from.set(x0,y,z0);to.set(x1-x0,0,z1-z0);const L=to.length();return L<.01||!G.firstSolidHit(from,to.divideScalar(L),L,.55);};
/* yaw to walk so that the goal gets closer; also keeps the points for the drawn trail */
function heading(gx,gz){
    const p=G.camera.position,y=Math.max(.7,p.y-1.0);route.pts=[[gx,gz]];if(open(p.x,p.z,gx,gz,y))return Math.atan2(-(gx-p.x),-(gz-p.z));
    flood(cellOf(gx,gz));let i=cellOf(p.x,p.z);const d=route.dist,pts=[];if(d[i]<0){let m=1e9,k=-1;for(let j=0;j<d.length;j++)if(d[j]>=0){const [x,z]=centre(j),e=(x-p.x)**2+(z-p.z)**2;if(e<m){m=e;k=j;}}if(k<0)return Math.atan2(-(gx-p.x),-(gz-p.z));i=k;pts.push(centre(i));}
    for(let s=0;s<40&&d[i]>0;s++){const x=i%N,z=i/N|0;let b=i;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=N||Z>=N)continue;const j=Z*N+X;const nav=route.nav,U=z*N+X,W=Z*N+x;if(d[j]<0||dx&&dz&&(d[U]<0||d[W]<0||!G.navOpen(nav,i,U)||!G.navOpen(nav,i,W)||!G.navOpen(nav,U,j)||!G.navOpen(nav,W,j))||!(dx&&dz)&&!G.navOpen(nav,i,j))continue;if(d[j]<d[b])b=j;}if(b===i)break;i=b;pts.push(centre(i));}
    pts.push([gx,gz]);let k=0;for(let j=Math.min(pts.length-1,7);j>0;j--)if(open(p.x,p.z,pts[j][0],pts[j][1],y)){k=j;break;}
    route.pts=pts.slice(k);const [x,z]=pts[k];return Math.atan2(-(x-p.x),-(z-p.z));
}

/* the nearest reachable spot that has a clear shot at a hidden target */
const van={at:-9,e:null,x:0,z:0};
function vantage(t){
    const o=G.camera.position;if(van.e===t.e&&A.clock-van.at<1.2&&Math.hypot(van.x-o.x,van.z-o.z)>1.3)return van;van.e=t.e;van.at=A.clock;flood(cellOf(o.x,o.z));const d=route.dist.slice(),c=cellOf(t.p.x,t.p.z),cx=c%N,cz=c/N|0,L=[];
    for(let z=-6;z<=6;z++)for(let x=-6;x<=6;x++){const X=cx+x,Z=cz+z;if(X<0||Z<0||X>=N||Z>=N)continue;const i=Z*N+X;if(d[i]<0)continue;const [px,pz]=centre(i),m=Math.hypot(px-t.p.x,pz-t.p.z);if(m<3||m>25)continue;L.push([d[i]*CELL+Math.abs(m-11)*.6,px,pz]);}
    L.sort((a,b)=>a[0]-b[0]);van.x=t.e.position.x;van.z=t.e.position.z;for(const [,x,z] of L.slice(0,70)){from.set(x,G.playerHeight,z);to.copy(t.p).sub(from);const m=to.length();if(!G.firstSolidHit(from,to.divideScalar(m),m,.06)){van.x=x;van.z=z;break;}}
    return van;
}

/* ---- senses ---- */
function threats(o){let near=null,count=0;for(const b of G.bullets){const d=b.userData,v=d.velocity;if(d.isPlayerBullet||!v||v.lengthSq()<.001)continue;const rel=o.clone().sub(b.position),t=rel.dot(v)/v.lengthSq();if(t<0||t>2.5)continue;const miss=rel.clone().addScaledVector(v,-t).length();if(miss>3.5)continue;const L=v.length()*t;if(G.firstSolidHit(b.position,v.clone().normalize(),L,d.radius||0))continue;count++;const risk=(1-t/2.5)*(1-miss/3.5);if(!near||risk>near.risk)near={time:t,miss,risk,rel,v,at:b.position.clone(),damage:d.damage||0};}return {near,count};}
function look(){// what is around, refreshed every step
    for(const e of G.enemies)if(e.userData.health<=0&&!B.seen.has(e)){B.seen.add(e);B.kills++;}
    const o=G.camera.position,list=G.enemies.filter(e=>e.userData.health>0&&!e.userData.panicked).map(e=>{const p=G.enemyAimPoint(e),d=p.clone().sub(o),range=d.length();return {e,p,d,range,seen:range>.001&&!G.firstSolidHit(o,d.clone().normalize(),range,.025)};}).sort((a,b)=>(b.seen-a.seen)||(a.range-(a.e===B.lock?4:0))-(b.range-(b.e===B.lock?4:0)));
    B.list=list;B.t=list[0]||null;B.lock=B.t&&B.t.e;
}
function plan(){// where the feet want to go when it is not simply towards the target
    const g=G.gameState,o=G.camera.position,j=G.journey;B.goal=null;
    if(j&&(j.kind==='gate'||j.kind==='advance')){const k=j.gate;B.goal={kind:'travel',x:k&&j.open>.7?k.x:j.x,z:k&&j.open>.7?k.z:j.z,name:k?'gate '+k.name:'the next area'};return;}
    const need=B.healing?82:48;if(g.health<need){let m=1e9,b=null;for(const a of G.aidBays||[]){if(a.locked||a.charge<.25)continue;const d=Math.hypot(a.x-o.x,a.z-o.z);if(d<m){m=d;b=a;}}if(b&&(m<70||g.health<25)){B.healing=true;B.goal={kind:'heal',x:b.x,z:b.z,near:m<1.3,name:'aid bay'};return;}}
    B.healing=false;
}
function senses(aim){
    const g=G.gameState,o=G.camera.position,t=B.t,range=t?t.range:100,q=(B.threat=threats(o)).near,sn=Math.sin(G.mouse.x),cs=Math.cos(G.mouse.x),near=B.list.reduce((m,e)=>Math.min(m,e.range),100),w=G.weaponKey,safe=w==='saber'?2.5:w==='grenade'?16:w==='blaster'?13:11,have=G.availableWeapons(),W=k=>G.weaponStats(k),h=G.hero,cd=h.cooldowns||[];
    const clear=a=>{a+=G.mouse.x;return Math.min(1,(G.firstSolidHit(o,from.set(-Math.sin(a),0,-Math.cos(a)),12,.45)?.distance??12)/12);};
    B.safe=safe;B.near=near;const u=q&&q.v.clone().normalize();
    return [1,g.health/100,g.ammo/Math.max(1,g.maxAmmo),Math.min(1,range/50),Math.sin(aim.yaw),Math.cos(aim.yaw),Math.min(1,B.list.length/20),Math.min(1,g.wave/61),Math.min(1,Math.abs(aim.pitch)),+!!g.isReloading,+(w==='saber'),Math.min(1,o.y/20),+!!(t&&t.seen),clear(0),clear(Math.PI/2),clear(-Math.PI/2),clear(Math.PI),+!!G.jetpack.grounded,
        ...GUNS.flatMap(k=>[+(k===w),+(have.includes(k)&&(k!=='grenade'||k===w||(G.weaponAmmo[k]??1)>0)),(k===w?g.ammo:(G.weaponAmmo[k]??0))/Math.max(1,W(k).magazine),k==='saber'?Math.min(1,range/4):Math.min(1,range/Math.max(1,W(k).speed)/3)]),
        Math.min(1,near/30),safe/30,Math.min(1,B.threat.count/8),q?1-q.time/2.5:0,q?1-q.miss/3.5:0,u?u.x*-sn+u.z*-cs:0,u?u.x*cs-u.z*sn:0,q?Math.min(1,q.damage/40):0,Math.min(1,B.list.filter(e=>e.range<12).length/5),Math.min(1,B.list.filter(e=>e.seen).length/8),q?clamp((q.rel.x*cs-q.rel.z*sn)/3.5,-1,1):0,+(near<safe),
        +(h.dashCd<=0),+((cd[1]||0)<=0&&!(h.shield>0)),+((cd[2]||0)<=0),+((cd[0]||0)<=0&&!(h.slow>0)),+!!(t&&t.e.userData.spec.boss),B.goal?1:0];
}
function reward(x){
    const l=B.last;if(!l)return 0;const g=G.gameState,o=G.camera.position,moved=Math.hypot(o.x-l.px,o.z-l.pz),q=B.threat.near,seen=x[12];
    return clamp((g.score-l.score)/200,0,3)+(g.health-l.hp)/8-.015-(l.blind?.2:0)-(MOVE.includes(l.a)&&moved<.08?.18:0)+(seen&&!l.seen?.3:0)-(l.a>=9&&l.a<15?.04:0)-(l.w!=='saber'&&B.near<B.safe?.2*(1-B.near/B.safe):0)-(l.risk>.2&&moved<.12?.2:0)+clamp((l.risk-(q?q.risk:0))*.3,-.15,.15)-(l.a>=17?.03:0);
}

/* ---- playing ---- */
A.start=(game,algo)=>{
    G=game;A.load();const P=PILOTS[algo]||PILOTS['Double DQN'];algo=PILOTS[algo]?algo:'Double DQN';A.on=true;A.manual=false;
    if(!B||B.algo!==algo){let n=null;try{n=JSON.parse(localStorage.getItem(KEY+algo));}catch(_){}const base=A.brains&&A.brains[algo];if(!sane(n)||base&&n.base!==base.base)n=base&&sane(base)?copy(base):blank();n.v=n.v||Array(NX).fill(0);B={algo,pilot:P,net:n,start:copy(n),target:copy(n),mem:[],path:[],run:0,top:0,log:[]};}
    B.pre=!!B.net.base;B.run++;B.last=null;B.clock=0;B.act=0;B.want=false;B.stuck=0;B.free=0;B.lock=null;B.healing=false;B.goal=null;B.list=[];B.kills=0;B.shots=G.shotCount||0;B.dodges=0;B.seen=new Set();B.pulse=[];B.out=null;B.think='Linking to suit';
    A.clock=(A.clock||0);build();ui.root.hidden=false;ui.root.classList.remove('over');paint();setMode(A.mode);
};
A.stop=()=>{if(!A.on)return;save();A.on=false;A.manual=false;A.view=null;clearTimeout(B&&B.again);if(fig)fig.g.visible=false;if(ui){ui.root.hidden=true;ui.c.clearRect(0,0,ui.cv.width,ui.cv.height);ui.end.hidden=true;ui.root.classList.remove('over');}document.body.classList.remove('agent-on','agent-manual','agent-third');};
A.over=(victory)=>{// the run ended; learn from it, then go again unless the player leaves
    if(!A.on)return;if(!A.manual&&B.last)learn(B.last.x,victory?6:-6,true);B.last=null;save();const w=G.gameState.wave;B.top=Math.max(B.top,w);A.view=null;if(fig)fig.g.visible=false;document.body.classList.remove('agent-third');
    if(!ui)return;const name=B.pilot.call;let s=8;ui.end.hidden=false;ui.root.classList.add('over');const tick=()=>{if(!A.on||G.gameState.isPlaying){ui.end.hidden=true;return;}ui.end.innerHTML='<b>'+name+'</b> reached wave '+w+' · best '+B.top+' · run '+B.run+'<small>Learning from it. Next run in '+s+' s</small>';if(s--<=0){ui.end.hidden=true;const el=document.getElementById('gameOverScreen');if(el&&el.style.display!=='none')G.restartGame?G.restartGame():document.getElementById('restartButton').click();return;}B.again=setTimeout(tick,1000);};clearTimeout(B.again);ui.c.setTransform(1,0,0,1,0,0);ui.c.clearRect(0,0,ui.cv.width,ui.cv.height);ui.end.innerHTML='';B.again=setTimeout(tick,60);
};
function press(a){
    const k=G.keys;k.clear();for(const c of KEYS[a])k.add(c);if(a>=9&&a<15)G.switchWeapon(GUNS[a-9]);G.guardHeld=a===15&&G.weaponKey==='saber';G.boostHeld=a===8;
    if(a===17||a===18){G.startDash();B.dodges++;}if(a>=19){const i=[1,2,0][a-19],h=G.hero,old=h.ability;h.ability=i;G.useAbility();h.ability=old;}
    if(a===7||G.gameState.ammo<=0&&G.weaponKey!=='saber'&&G.weaponKey!=='grenade')G.reload();B.want=FIRE.includes(a);
    if(G.hero.berserk>0&&B.list.filter(e=>e.seen).length>=2&&G.activateUltimate)G.activateUltimate();
}
/* walk along a world yaw whatever the aim is */
function walk(yaw){const r=wrap(yaw-G.mouse.x),k=G.keys;for(const c of ['KeyW','KeyA','KeyS','KeyD'])k.delete(c);const f=Math.cos(r),s=Math.sin(r);if(f>.38)k.add('KeyW');if(f<-.38)k.add('KeyS');if(s>.38)k.add('KeyA');if(s<-.38)k.add('KeyD');}
A.step=dt=>{
    A.clock=(A.clock||0)+dt;if(!A.on||A.manual||!B)return;const o=G.camera.position,g=G.gameState;look();plan();const t=B.t,seen=!!(t&&t.seen);
    // eyes: on a visible target, otherwise along the way to walk
    let way=null;if(B.goal&&!B.goal.near)way=heading(B.goal.x,B.goal.z);else if(t&&!seen&&!B.goal){const v=vantage(t);way=heading(v.x,v.z);}else route.pts=[];
    let yaw=G.mouse.x,pitch=0;if(seen){let p=t.p;const v=G.weaponStats(G.weaponKey).speed;if(v>0&&t.e.userData.lastSeen){const L=Math.min(.45,t.range/v);p=t.p.clone().addScaledVector(t.e.userData.lastSeen,L);}
        const d=p.clone().sub(o);if(G.weaponKey==='grenade')d.y+=t.range*.012*t.range*.5;yaw=Math.atan2(-d.x,-d.z);pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));}else if(way!==null)yaw=way;
    for(const e of B.list){const u=e.e.userData,p=e.e.position;if(u.agentAt){const k=damp(6,dt);u.lastSeen=(u.lastSeen||V()).lerp(from.copy(p).sub(u.agentAt).divideScalar(Math.max(dt,.001)).clampLength(0,14),k);}(u.agentAt=u.agentAt||V()).copy(p);}
    const da=wrap(yaw-G.mouse.x),dp=pitch-G.mouse.y,rate=seen?4.2:3;G.mouse.x+=clamp(da*damp(14,dt),-dt*rate,dt*rate);G.mouse.y+=clamp(dp*damp(14,dt),-dt*2.4,dt*2.4);G.camera.rotation.set(G.mouse.y,G.mouse.x,0,'YXZ');
    const on=seen&&Math.abs(wrap(yaw-G.mouse.x))<.10+.5/Math.max(4,t.range)&&Math.abs(pitch-G.mouse.y)<.14&&(G.weaponKey!=='saber'||t.range<4.2)&&(G.weaponKey!=='grenade'||t.range>6);
    B.clock+=dt;if(B.clock>=.25){B.clock=0;decide(wrap(yaw-G.mouse.x),pitch-G.mouse.y,seen);}
    // planned movement takes the feet; the network keeps the hands
    if(B.free>0){B.free-=dt;walk(B.freeYaw);G.boostHeld=B.free>.25;}
    else if(B.goal){if(B.goal.near)for(const c of ['KeyW','KeyA','KeyS','KeyD'])G.keys.delete(c);else if(way!==null)walk(way);}
    else if(!seen&&way!==null)walk(way);
    G.fireHeld=on&&B.want;
};
function decide(ay,ap,seen){
    const g=G.gameState,o=G.camera.position,x=senses({yaw:ay,pitch:ap}),r=reward(x),ok=valid(x);
    if(A.record&&B.last)A.record({x:B.last.x,a:B.last.a,r,y:x,d:0});if(!A.teacher)learn(x,r,false);
    const out=forward(B.net,x),p=softmax(out.q.map(v=>v*(B.algo==='PPO'?1:7)),ok);let a;
    if(A.teacher)a=A.teacher(x,ok,B,G);else if(B.algo==='PPO')a=pick(p);else a=Math.random()<(B.pre?.03:Math.max(.08,.5*Math.exp(-B.net.updates/12000)))?ok[Math.random()*ok.length|0]:best(out.q,ok);
    const l=B.last,moved=l?Math.hypot(o.x-l.px,o.z-l.pz):1;B.stuck=moved<.12&&(MOVE.includes(B.act)||B.goal&&!B.goal.near||!seen&&B.t)?B.stuck+1:0;
    if(B.stuck>=4){B.stuck=0;B.free=.8;const s=Math.random()<.5?1:-1;B.freeYaw=G.mouse.x+s*(1.3+Math.random());}
    press(a);B.act=a;B.out=out;B.x=x;B.p=p;B.r=r;B.at=A.clock;const q=B.threat.near;
    B.last={x,a,prob:p[a],score:g.score,hp:g.health,px:o.x,pz:o.z,seen:x[12],w:G.weaponKey,risk:q?q.risk:0,blind:!!B.t&&!seen&&FIRE.includes(a)&&!B.goal};
    B.log.push(r);if(B.log.length>90)B.log.shift();B.think=say(a,seen,q);fireNet(out,x,a);
}
const pick=p=>{let r=Math.random();for(let i=0;i<p.length;i++){r-=p[i];if(r<=0)return i;}return p.indexOf(Math.max(...p));};
function say(a,seen,q){
    if(B.free>0)return 'Blocked. Finding another way round';if(B.goal&&B.goal.kind==='heal')return B.goal.near?'Healing up, '+Math.round(G.gameState.health)+'%':'Hurt. Heading for the '+B.goal.name;if(B.goal)return 'Area clear. Moving to '+B.goal.name;
    if(!B.t)return 'No targets. Listening';const m=Math.round(B.t.range)+' m';
    if(a===17||a===18)return 'Dodging '+(a===17?'left':'right')+(q?', shot lands in '+q.time.toFixed(1)+' s':'');if(a===19)return 'Shield up';if(a===20)return 'Too close. Force pulse';if(a===21)return 'Slowing time';if(a>=9&&a<15)return 'Switching to '+['pistol','machine gun','blaster','saber','cannon','grenades'][a-9];if(a===7||G.gameState.isReloading)return 'Reloading';if(a===8)return 'Jumping clear';if(a===15)return 'Guarding with the saber';
    if(!seen)return 'Target behind cover, '+m+'. Flanking';if(a===2)return 'Too close at '+m+'. Backing off';if(a===1||a===16)return 'Closing in, '+m;if(a>=3&&a<=6)return 'Circling '+(a%2?'left':'right')+' at '+m;return 'Holding the shot, '+m;
}

/* ---- cameras ---- */
const MODES={chase:'CHASE CAM',cinema:'CINEMA CAM',eyes:'AGENT EYES'};
const setMode=m=>{A.mode=m;if(cam)cam.cut=0;if(ui)ui.cam.textContent=MODES[m];};
function body(){if(fig||!root.ArenaHero||!root.ArenaHero.ready||!G.renderer)return fig;fig=root.ArenaHero.figure(G.playerHeight/1.62);if(fig){fig.wind.set(-.05,.02,.06);G.scene.add(fig.g);fig.g.traverse(o=>o.layers.enable(3));}return fig;}
const SHOTS=[{a:.5,r:2.7,h:-.55,l:.05,s:.10,f:46},{a:Math.PI-.55,r:3.4,h:.5,l:.1,s:-.05,f:50},{a:1.7,r:4.2,h:1.6,l:-.2,s:.14,f:44},{a:-.7,r:3.0,h:-.2,l:.0,s:-.12,f:48},{a:Math.PI+.3,r:7.5,h:5.2,l:-.6,s:.05,f:52}];
function camera(dt){
    if(!cam)cam={c:new THREE.PerspectiveCamera(60,1,.05,1200),p:V(),t:V(),cut:0,n:-1,k:0};const c=cam.c,o=G.camera.position,yaw=G.mouse.x;c.aspect=G.camera.aspect;const tall=c.aspect<1?1.28:1;let snap=cam.cut<=0&&A.mode!=='cinema';
    if(A.mode==='chase'){
        const s=Math.sin(yaw),k=Math.cos(yaw),dash=G.hero.dash>0;to.set(o.x+k*.62,o.y+.12,o.z-s*.62);from.set(o.x+s*3.7+k*.9,o.y+.75-G.mouse.y*1.6,o.z+k*3.7-s*.9);cam.f=(dash?72:60)*tall;cam.cut=1;to.x+=-s*3;to.z+=-k*3;to.y+=G.mouse.y*2.4;
    }else{
        cam.cut-=dt;if(cam.cut<=0){cam.cut=4.5+Math.random()*2.5;cam.n=(cam.n+1+(Math.random()*3|0))%SHOTS.length;cam.k=0;snap=true;}cam.k+=dt;const S=SHOTS[cam.n],a=yaw+Math.PI+S.a+S.s*cam.k;const R=S.r*(c.aspect<1?1.3:1);from.set(o.x+Math.sin(a)*R,o.y+S.h,o.z+Math.cos(a)*R);to.set(o.x,o.y-.35+S.l,o.z);cam.f=S.f*tall;
    }
    const e=from.clone(),l=to.clone(),pivot=V(o.x,o.y+.1,o.z),ray=e.clone().sub(pivot),L=ray.length(),hit=G.firstSolidHit(pivot,ray.clone().normalize(),L,.18);if(hit&&Number.isFinite(hit.distance)){if(A.mode==='cinema'&&hit.distance<L*.55)cam.cut=0;e.copy(pivot).addScaledVector(ray.normalize(),Math.max(.6,hit.distance-.1));}e.y=Math.max(.25,e.y);
    if(snap){cam.p.copy(e);cam.t.copy(l);c.fov=cam.f;}else{const k=damp(A.mode==='chase'?11:5,dt);cam.p.lerp(e,k);cam.t.lerp(l,damp(9,dt));c.fov+=(cam.f-c.fov)*damp(6,dt);}
    // keep the hero in the open part of the picture, clear of the panel
    const W=root.innerWidth,H=root.innerHeight,b=W<H&&ui.panel.offsetHeight?Math.min(.27,ui.panel.offsetHeight/H*.5):0,sx=W<H?0:W>H*1.4&&H<=480?.17:0;if(b||sx)c.setViewOffset(W,H,W*sx,H*b,W,H);else c.clearViewOffset();
    c.position.copy(cam.p);c.updateProjectionMatrix();c.lookAt(cam.t);c.updateMatrixWorld();return c;
}
let old=null;
A.frame=dt=>{
    if(!A.on||!G||!G.gameState.isPlaying||!ui){return;}
    const third=!A.manual&&A.mode!=='eyes'&&!!body();document.body.classList.toggle('agent-third',third);const o=G.camera.position;
    if(fig){fig.g.visible=third&&!G.cinematic;if(third){const s=old?Math.hypot(o.x-old.x,o.z-old.z)/Math.max(dt,.001):0;fig.g.position.set(o.x,o.y-G.playerHeight,o.z);fig.g.rotation.y=G.mouse.x;fig.hold(G.weaponKey);fig.update(Math.max(dt,.001),Math.min(11,s/Math.max(1,A.speed)),{air:!G.jetpack.grounded,pitch:G.mouse.y,look:G.mouse.y*.6,crouch:.18,stance:.08,slash:G.hero.slash>0?1-G.hero.slash:0});}}
    (old=old||V()).copy(o);A.view=third&&!G.cinematic&&!G.heroShot?camera(dt):null;draw(dt);
};

/* ---- display ---- */
function build(){
    if(ui)return;const css=document.createElement('style');css.textContent=`
#agentHUD{--h:#5fe6ff;position:fixed;inset:0;z-index:150;pointer-events:none;color:#e9f6ff;font-family:system-ui,sans-serif}#agentHUD[hidden]{display:none}
#agentHUD>canvas{position:absolute;inset:0;width:100%;height:100%}
#agentHUD .ag-panel{position:absolute;left:8px;right:8px;bottom:max(8px,env(safe-area-inset-bottom));max-width:560px;margin:0 auto;padding:10px 12px;background:linear-gradient(160deg,rgba(6,16,32,.86),rgba(8,8,26,.74));border:1px solid color-mix(in srgb,var(--h) 45%,transparent);clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);pointer-events:auto}
#agentHUD .ag-top{display:flex;align-items:baseline;gap:9px}#agentHUD .ag-top b{font-size:21px;letter-spacing:.14em;color:var(--h);text-shadow:0 0 14px var(--h)}#agentHUD .ag-top span{font-size:12px;color:#a9c4d6}#agentHUD .ag-top i{margin-left:auto;font:700 11px system-ui;color:#7dffb4;font-style:normal;white-space:nowrap}
#agentHUD .ag-think{font-size:15px;font-weight:600;margin:3px 0 7px;min-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#agentHUD .ag-brain{display:block;width:100%;height:min(19vh,165px)}#agentHUD.slim .ag-brain,#agentHUD.slim .ag-stats{display:none}
#agentHUD .ag-stats{display:flex;justify-content:space-between;gap:6px;margin:5px 0 8px;font-size:12px;color:#a9c4d6}#agentHUD .ag-stats b{color:#fff;font-variant-numeric:tabular-nums}
#agentHUD .ag-row{display:flex;gap:6px}#agentHUD button{flex:1;min-width:0;min-height:42px;padding:4px 6px;border:1px solid rgba(140,200,240,.4);background:rgba(18,38,60,.9);color:#dff2ff;font:800 11.5px system-ui;letter-spacing:.06em;cursor:pointer;clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}#agentHUD button:active{filter:brightness(1.4)}
#agentHUD .ag-take{flex:1.5;border-color:#ffb45e;background:linear-gradient(100deg,#ffcf7a,#ff7a3a);color:#1d0d02}
#agentHUD.over{z-index:400}#agentHUD.over .ag-panel{display:none}#agentHUD .ag-back{position:absolute;right:8px;top:190px;pointer-events:auto;flex:none;padding:4px 18px;border-color:var(--h);color:var(--h)}
#agentHUD .ag-end{position:absolute;left:12px;right:12px;top:14vh;text-align:center;font-size:19px;text-shadow:0 2px 12px #000}#agentHUD .ag-end b{color:var(--h)}#agentHUD .ag-end small{display:block;font-size:14px;color:#b9cfdf;margin-top:4px}
body.agent-manual #agentHUD .ag-panel,body:not(.agent-manual) #agentHUD .ag-back{display:none}
body.agent-on:not(.agent-manual) .mobile-controls,body.agent-on:not(.agent-manual) #heroHUD,body.agent-on:not(.agent-manual) #jetpackHUD,body.agent-third #crosshair{display:none!important}
@media(max-height:480px) and (orientation:landscape){#agentHUD .ag-panel{left:auto;right:8px;width:min(46vw,400px);margin:0;padding:7px 10px}#agentHUD .ag-brain{height:30vh}#agentHUD .ag-top b{font-size:16px}#agentHUD .ag-stats{margin:2px 0 5px}#agentHUD button{min-height:36px}#agentHUD .ag-back{top:52px;right:124px}#agentHUD .ag-end{top:3vh;font-size:16px}#agentHUD .ag-end small{display:inline;margin-left:10px}body.agent-on #quitButton{top:8px;right:124px}}`;
    document.head.appendChild(css);const d=document.createElement('div');d.id='agentHUD';d.innerHTML='<canvas></canvas><button type="button" class="ag-back">HAND BACK</button><div class="ag-end" hidden></div><section class="ag-panel" aria-label="Agent pilot"><div class="ag-top"><b></b><span></span><i></i></div><div class="ag-think" aria-live="off"></div><canvas class="ag-brain" aria-label="Neural network activity"></canvas><div class="ag-stats"></div><div class="ag-row"><button type="button" class="ag-cam"></button><button type="button" class="ag-speed">SPEED 1×</button><button type="button" class="ag-slim">HIDE BRAIN</button><button type="button" class="ag-take">TAKE CONTROL</button></div></section>';
    document.body.appendChild(d);const $=q=>d.querySelector(q);ui={root:d,cv:$('canvas'),c:$('canvas').getContext('2d'),name:$('.ag-top b'),algo:$('.ag-top span'),live:$('.ag-top i'),think:$('.ag-think'),panel:$('.ag-panel'),bv:$('.ag-brain'),b:$('.ag-brain').getContext('2d'),stats:$('.ag-stats'),cam:$('.ag-cam'),speed:$('.ag-speed'),end:$('.ag-end'),boxes:new Map(),t:0};
    ui.cam.onclick=()=>{const k=Object.keys(MODES);setMode(k[(k.indexOf(A.mode)+1)%k.length]);};ui.speed.onclick=()=>{A.speed=A.speed===1?2:A.speed===2?4:1;ui.speed.textContent='SPEED '+A.speed+'×';};
    $('.ag-slim').onclick=e=>{const s=d.classList.toggle('slim');e.target.textContent=s?'SHOW BRAIN':'HIDE BRAIN';};$('.ag-take').onclick=()=>A.control(true);$('.ag-back').onclick=()=>A.control(false);
}
A.control=on=>{if(!A.on)return;A.manual=on;A.speed=1;ui.speed.textContent='SPEED 1×';G.resetInput();B.last=null;B.lock=null;document.body.classList.toggle('agent-manual',on);if(on){A.view=null;document.body.classList.remove('agent-third');}G.heroFeedback&&G.heroFeedback(on?'YOU HAVE CONTROL':B.pilot.call+' HAS CONTROL');};
function paint(){document.body.classList.add('agent-on');document.body.classList.remove('agent-manual');ui.root.style.setProperty('--h',B.pilot.hue);ui.name.textContent=B.pilot.call;ui.algo.textContent=B.algo+(B.pre?', trained':', untrained');ui.boxes.clear();}
const size=(cv,m)=>{const r=Math.min(m,root.devicePixelRatio||1),w=Math.round(cv.clientWidth*r),h=Math.round(cv.clientHeight*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}return r;};
const pv=V(),proj=(p,c,W,H)=>{pv.copy(p).applyMatrix4(c.matrixWorldInverse);if(pv.z>-.1)return null;pv.applyMatrix4(c.projectionMatrix);return [(pv.x*.5+.5)*W,(.5-pv.y*.5)*H];};
const NAMES={grunt:'TROOPER',scout:'SCOUT',heavy:'HEAVY',jumper:'JUMPER',dasher:'DUELIST',juggernaut:'JUGGERNAUT',colossus:'COLOSSUS',spider:'SPIDER'};
function draw(dt){
    ui.t+=dt;const c=ui.c,r=size(ui.cv,1.5),W=ui.cv.width/r,H=ui.cv.height/r,hue=B.pilot.hue;c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,W,H);if(A.manual||G.cinematic||G.heroShot)return;
    const cm=A.view||G.camera;cm.updateMatrixWorld();cm.matrixWorldInverse.copy(cm.matrixWorld).invert();const foot=G.camera.position.y-G.playerHeight+.06,P=(x,y,z)=>proj(from.set(x,y,z),cm,W,H),o=G.camera.position;c.lineCap='round';
    // the way it plans to walk
    if(route.pts.length){let a=[o.x,o.z],n=0;for(const b of route.pts.slice(0,9)){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.round(L/1.3));for(let i=0;i<k;i++,n++){const u=(i+(ui.t*1.6)%1)/k,q=P(a[0]+(b[0]-a[0])*u,.12,a[1]+(b[1]-a[1])*u);if(q&&n){c.globalAlpha=Math.max(0,.85-n*.035);c.fillStyle=B.goal?(B.goal.kind==='heal'?'#4dffb0':'#ffd166'):hue;c.beginPath();c.arc(q[0],q[1],2.6,0,7);c.fill();}}a=b;}c.globalAlpha=1;}
    // targets
    const live=new Set();for(const t of B.list.slice(0,10)){const e=t.e,h=e.userData.spec.height,w=Math.max(.45,e.userData.spec.width*.7),b=P(e.position.x,e.position.y,e.position.z),u=P(e.position.x,e.position.y+h*1.08,e.position.z);if(!b||!u)continue;live.add(e);const hh=Math.abs(b[1]-u[1]),ww=hh*w/h*1.25+6,cx=(b[0]+u[0])/2,cy=(b[1]+u[1])/2;let s=ui.boxes.get(e);if(!s)ui.boxes.set(e,s={g:0});s.g=Math.min(1,s.g+dt*3.5);const lock=e===B.lock&&t.seen,z=1+(1-s.g)*1.2,x0=cx-ww/2*z,x1=cx+ww/2*z,y0=cy-hh/2*z,y1=cy+hh/2*z,l=Math.min(12,ww*.3);
        c.globalAlpha=(t.seen?1:.38)*s.g;c.strokeStyle=lock?'#ff5a4a':hue;c.lineWidth=lock?2.4:1.4;c.setLineDash(t.seen?[]:[3,4]);c.beginPath();for(const [x,y,sx,sy] of [[x0,y0,1,1],[x1,y0,-1,1],[x0,y1,1,-1],[x1,y1,-1,-1]]){c.moveTo(x+sx*l,y);c.lineTo(x,y);c.lineTo(x,y+sy*l);}c.stroke();c.setLineDash([]);
        if(lock||t.range<26&&t.seen){c.font='700 11px system-ui';c.textAlign='left';c.fillStyle=lock?'#ffb3a8':'#d8f4ff';c.fillText((e.userData.spec.boss?e.userData.spec.name:NAMES[e.userData.archetype]||'HOSTILE').toUpperCase()+'  '+Math.round(t.range)+' m',x0,y0-6);}
        if(lock){const R=Math.max(16,ww*.42),a=ui.t*1.8;c.lineWidth=1.8;for(let k=0;k<3;k++){c.beginPath();c.arc(cx,cy-hh*.18,R,a+k*2.094,a+k*2.094+1.1);c.stroke();}const m=P(o.x,o.y-.35,o.z);if(m&&A.view){const g=c.createLinearGradient(m[0],m[1],cx,cy);g.addColorStop(0,'rgba(255,90,74,0)');g.addColorStop(1,'rgba(255,90,74,.6)');c.strokeStyle=g;c.lineWidth=1.2;c.beginPath();c.moveTo(m[0],m[1]);c.lineTo(cx,cy-hh*.18);c.stroke();}}}
    c.globalAlpha=1;for(const e of ui.boxes.keys())if(!live.has(e))ui.boxes.delete(e);
    // incoming fire: the path of the most dangerous shot
    const q=B.threat&&B.threat.near;if(q&&A.clock-B.at<.3&&q.risk>.12){const a=proj(q.at,cm,W,H),b=proj(to.copy(q.at).addScaledVector(q.v,q.time),cm,W,H);if(a&&b){c.strokeStyle='#ff3b57';c.lineWidth=2;c.setLineDash([7,6]);c.lineDashOffset=-ui.t*60;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();c.setLineDash([]);c.beginPath();c.arc(b[0],b[1],9+4*Math.sin(ui.t*14),0,7);c.stroke();}}
    // chosen movement, as an arrow under the feet
    if(A.view){const k=G.keys,f=k.has('KeyW')-k.has('KeyS'),s=k.has('KeyD')-k.has('KeyA');if(f||s){const y=G.mouse.x,dx=(s*Math.cos(y)-f*Math.sin(y)),dz=(-s*Math.sin(y)-f*Math.cos(y)),L=Math.hypot(dx,dz),X=dx/L,Z=dz/L,pt=(a,b)=>P(o.x+X*a-Z*b,foot,o.z+Z*a+X*b),v=[pt(1.75,0),pt(1.2,.34),pt(1.32,0),pt(1.2,-.34)];if(v.every(Boolean)){c.fillStyle=hue;c.globalAlpha=.8;c.beginPath();v.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.fill();c.globalAlpha=1;}}}
    if(ui.t-(ui.u||0)>.12){ui.u=ui.t;ui.think.textContent=B.think;const g=G.gameState;ui.live.textContent=B.net.updates?'learning · '+B.net.updates.toLocaleString('en')+' steps':'learning';ui.stats.innerHTML='<span>Kills <b>'+B.kills+'</b></span><span>Health <b>'+Math.round(g.health)+'</b></span><span>Dodges <b>'+B.dodges+'</b></span><span>Wave <b>'+g.wave+'</b></span><span>Best <b>'+Math.max(B.top,g.wave)+'</b></span>';}
    if(!ui.root.classList.contains('slim'))brain(dt);
}
/* the network as a living diagram: senses by group on the left, thoughts in the middle, actions on the right */
const spot={};
function fireNet(out,x,a){const n=B.net,L=[];for(let j=0;j<NH;j++){const w=n.c[a][j]*out.h[j];L.push([Math.abs(w),j,w]);}L.sort((p,q)=>q[0]-p[0]);B.pulse=[];for(const [m,j,w] of L.slice(0,7)){let I=[];for(let i=1;i<NX;i++)I.push([Math.abs(n.a[j][i]*x[i]),i,n.a[j][i]*x[i]]);I.sort((p,q)=>q[0]-p[0]);for(const [mm,i,ww] of I.slice(0,3))B.pulse.push({i,j,a,w:ww,o:w});}}
function brain(dt){
    const c=ui.b,r=size(ui.bv,2),W=ui.bv.width/r,H=ui.bv.height/r,hue=B.pilot.hue;c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,W,H);if(!B.out||W<50)return;const age=A.clock-B.at,x=B.x,h=B.out.h;
    if(spot.W!==W||spot.H!==H){spot.W=W;spot.H=H;spot.i=[];const all=GROUPS.reduce((s,g)=>s+Math.ceil(g[1].length/4)+1.1,0);let y=6;spot.g=[];for(const [name,ids] of GROUPS){spot.g.push([name,y+4]);ids.forEach((k,m)=>spot.i[k]=[60+m%4*7.5,y+4+(m/4|0)*(H-10)/all]);y+=(Math.ceil(ids.length/4)+1.1)*(H-10)/all;}
        spot.h=Array.from({length:NH},(_,k)=>{const t=k/NH*Math.PI*2,q=k%2?1:.62;return [W*.47+Math.cos(t)*Math.min(W*.13,H*.46)*q,H*.5+Math.sin(t)*H*.44*q];});}
    const top=B.p.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,6);if(!top.some(t=>t[1]===B.act))top[5]=[B.p[B.act],B.act];const oy=i=>{const k=top.findIndex(t=>t[1]===i);return H*(k+.5)/6;},ox=W-118;
    c.lineWidth=.6;c.globalAlpha=.16;c.strokeStyle=hue;c.beginPath();for(let j=0;j<NH;j++){if(Math.abs(h[j])<.35)continue;const [a,b]=spot.h[j],n=spot.h[(j+5)%NH];c.moveTo(a,b);c.lineTo(n[0],n[1]);}c.stroke();
    c.globalCompositeOperation='lighter';for(const p of B.pulse){const a=spot.i[p.i],b=spot.h[p.j],e=[ox,oy(p.a)];if(!a||!b)continue;const k=clamp(1-age/.55);for(const [s,t,w] of [[a,b,p.w],[b,e,p.o]]){c.strokeStyle=w>0?hue:'#ff5a7a';c.globalAlpha=.12+.55*k*Math.min(1,Math.abs(w)*1.4+.2);c.lineWidth=1.1;const m=(s[0]+t[0])/2;c.beginPath();c.moveTo(s[0],s[1]);c.bezierCurveTo(m,s[1],m,t[1],t[0],t[1]);c.stroke();}
        const u=clamp(age/.32),f=u<.5?[a,b,u*2]:[b,e,u*2-1],t=f[2],m=(f[0][0]+f[1][0])/2,X=(1-t)**3*f[0][0]+3*(1-t)**2*t*m+3*(1-t)*t*t*m+t**3*f[1][0],Y=(1-t)**3*f[0][1]+3*(1-t)**2*t*f[0][1]+3*(1-t)*t*t*f[1][1]+t**3*f[1][1];if(u<1){c.globalAlpha=1;c.fillStyle='#fff';c.beginPath();c.arc(X,Y,1.7,0,7);c.fill();}}
    for(let i=0;i<NX;i++){const p=spot.i[i];if(!p)continue;const v=clamp(Math.abs(x[i]));c.globalAlpha=.18+.82*v;c.fillStyle=x[i]<0?'#ff7a94':hue;c.beginPath();c.arc(p[0],p[1],1.3+1.7*v,0,7);c.fill();}
    for(let j=0;j<NH;j++){const [a,b]=spot.h[j],v=Math.abs(h[j]);c.fillStyle=h[j]>0?hue:'#ff5a7a';c.globalAlpha=.12+.3*v;c.beginPath();c.arc(a,b,3+6*v,0,7);c.fill();c.globalAlpha=.4+.6*v;c.beginPath();c.arc(a,b,1.6+1.6*v,0,7);c.fill();}
    c.globalCompositeOperation='source-over';c.globalAlpha=1;c.font='700 9.5px system-ui';c.textAlign='left';c.fillStyle='#8fb0c6';for(const [n,y] of spot.g)c.fillText(n,0,y+3);
    top.forEach(([v,i],k)=>{const y=H*(k+.5)/6,on=i===B.act,w=112*Math.min(1,v);c.fillStyle='rgba(130,190,230,.13)';c.fillRect(ox+4,y-8,112,16);c.fillStyle=on?'#ffb45e':hue;c.globalAlpha=on?.95:.38;c.fillRect(ox+4,y-8,Math.max(2,w),16);c.globalAlpha=1;c.fillStyle=on&&w>60?'#1d0d02':'#fff';c.font=(on?'800':'600')+' 10.5px system-ui';c.fillText(SHORT[i],ox+9,y+3.7);c.textAlign='right';c.fillStyle=w>100?'#1d0d02':'#cfe6f4';c.fillText(Math.round(v*100)+'%',ox+113,y+3.7);c.textAlign='left';});
}
A.load=()=>A.loading=A.loading||fetch(A.base+'agent-brains.json?v=1').then(r=>{if(!r.ok)throw new Error('brains '+r.status);return r.json();}).then(b=>{A.brains=b;const k=B&&b[B.algo];if(sane(k)&&!B.net.base){B.net=copy(k);B.start=copy(k);B.target=copy(k);B.pre=true;if(A.on)paint();}}).catch(e=>console.warn('Trained pilots unavailable; they start from scratch',e.message));
const src=(root.document&&document.currentScript&&document.currentScript.src)||'';A.base=src.replace(/[^/]*$/,'')||'art/';A.state=()=>B;A.trail=()=>route.pts.slice(0,4);A.net={forward,valid,softmax,blank,sane,learn};A.bind=g=>{G=g;};
root.ArenaAgent=A;
})(typeof window==='undefined'?globalThis:window);
