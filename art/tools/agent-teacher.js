// plays whole runs with a hand-written tactician (or with a network) on a simulated clock
await wait(2500);const MODE=typeof TM==='undefined'?'teach':TM,RUNS=typeof TR==='undefined'?6:TR;
window.setInterval=(f,ms)=>{const o={f,ms,t:SIM};TM_.add(o);return o;};window.clearInterval=o=>TM_.delete(o);
var SIM=0,TM_=new Set();const P=performance.now.bind(performance);performance.now=()=>SIM;const D0=Date.now();Date.now=()=>D0+SIM;
G.assistantSay=()=>{};G.showAuraHologram=()=>{};G.initCombatAudio=()=>{};G.initMusic=()=>{};G.combatSound=()=>{};G.renderWithBloom=()=>{};G.updateMinimap=()=>{};G.updateContactShadows=()=>{};G.updateSculpts=()=>{};ArenaWorld.update=()=>{};const AG=ArenaAgent;AG.frame=()=>{};AG.over=()=>{};
if(MODE==='net')await AG.load();
const side={s:1,t:0};
AG.teacher=MODE==='teach'?(x,ok,B,G)=>{
  const has=a=>ok.includes(a),noise=Math.random();if(noise<NOISE)return ok[Math.random()*ok.length|0];
  const w=G.weaponKey,g=G.gameState,t=B.t,seen=x[12],range=t?t.range:99,q=B.threat.near,near=B.near,close=B.list.filter(e=>e.range<7).length,boss=x[58],crowd=t?B.list.filter(e=>e.p.distanceTo(t.p)<6).length:0,am=k=>x[18+['pistol','rifle','blaster','saber','cannon','grenade'].indexOf(k)*4+2],own=k=>x[18+['pistol','rifle','blaster','saber','cannon','grenade'].indexOf(k)*4+1]===1;
  if(q&&q.time<.55&&q.miss<1.1){const s=x[52]>0?18:17,c=s===18?x[14+1]:x[14];if(has(s)&&c>.3)return s;if(has(19)&&q.damage>8&&g.health<75)return 19;}
  if(close>=3&&has(20))return 20;if(has(19)&&B.threat.count>=3&&g.health<70)return 19;if(has(21)&&(B.list.filter(e=>e.seen).length>=5||boss&&g.health<60))return 21;
  if(!seen){if((w==='saber'||w==='pistol')&&has(10))return 10;if(w!=='grenade'&&w!=='saber'&&x[2]<.5&&!g.isReloading&&has(7))return 7;return 1;}
  // arms: grenades on groups, heavy guns on tough targets, rifle otherwise
  if(!g.isReloading){let want='rifle';const tough=boss||t.e.userData.maxHealth>220||t.e.userData.health>220;
    if(own('grenade')&&am('grenade')>.3&&(crowd>=3||boss)&&range>8&&range<20)want='grenade';else if(tough&&own('cannon')&&am('cannon')>.2)want='cannon';else if(tough&&am('blaster')>.1)want='blaster';else if(am('rifle')<.05)want=am('blaster')>.1?'blaster':'rifle';
    const a=9+['pistol','rifle','blaster','saber','cannon','grenade'].indexOf(want);if(want!==w&&has(a))return a;}
  side.t-=.25;if(side.t<=0||(side.s>0?x[15]:x[14])<.2){side.s*=-1;side.t=1+Math.random()*1.6;}
  if((side.s>0?x[14+0]:x[15])<.12&&0)side.s*=-1;
  if(near<B.safe){if(x[16]>.3)return 2;return side.s>0?6:5;}
  if(range>18)return 1;return side.s>0?6:5;}:null;
var NOISE=MODE==='teach'?.08:0;let n=0,buf=[];const flush=async()=>{if(buf.length){await out(buf.join('\n')+'\n');buf=[];}};
if(MODE==='teach')AG.record=e=>{buf.push(JSON.stringify([e.x.map(v=>+v.toFixed(3)),e.a,+e.r.toFixed(3),e.y.map(v=>+v.toFixed(3)),e.d]));n++;};
document.querySelector('input[name=pilot][value="'+(typeof ALGO==='undefined'?'Double DQN':ALGO)+'"]').checked=true;const START=[1,1,4,7,11,16,21,26,31,41];const res=[];const T0=P();
for(let run=0;run<RUNS;run++){G.startGame();G.peacefulOpening=0;const w0=MODE==='net'?1:START[(run+SEED)%START.length];if(w0>1){for(const e of G.enemies)G.disposeEnemy(e);G.enemies=[];G.gameState.wave=w0;G.applyCampaignTheme(w0,true);G.spawnModeWave();}
 let t=0;const LIM=MODE==='net'?420:240;while(G.gameState.isPlaying&&t<LIM){const dt=.05;SIM+=50;t+=dt;G.clock.getDelta=()=>dt;window.__f();for(const o of [...TM_])if(SIM-o.t>=o.ms){o.t=SIM;o.f();}if(((t/dt)|0)%200===0)await wait(0);}
 const dead=!G.gameState.isPlaying,S=AG.state();if(MODE==='teach'&&dead&&buf.length){const l=JSON.parse(buf[buf.length-1]);l[2]=-6;l[4]=1;buf[buf.length-1]=JSON.stringify(l);}await flush();res.push([w0,G.gameState.wave,Math.round(t),S.kills,Math.round(G.gameState.health),dead]);if(!dead){G.gameOver();}}
console.log('T:',MODE,typeof ALGO==='undefined'?'':ALGO,'decisions',n,'sec',((P()-T0)/1000).toFixed(0),'[start,wave,time,kills,hp,dead]',JSON.stringify(res));
