// Deterministic game-logic smoke tests. Run with Node.js from repository root.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','shoot-the-shooters.html'),'utf8');
const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
class V {
 constructor(x=0,y=0,z=0){this.set(x,y,z)}
 set(x,y,z){Object.assign(this,{x,y,z});return this}
 clone(){return new V(this.x,this.y,this.z)}
 copy(v){return this.set(v.x,v.y,v.z)}
 sub(v){return this.set(this.x-v.x,this.y-v.y,this.z-v.z)}
 add(v){return this.set(this.x+v.x,this.y+v.y,this.z+v.z)}
 addScaledVector(v,t){return this.set(this.x+v.x*t,this.y+v.y*t,this.z+v.z*t)}
 length(){return Math.hypot(this.x,this.y,this.z)}
 normalize(){const n=this.length()||1;return this.set(this.x/n,this.y/n,this.z/n)}
 distanceTo(v){return this.clone().sub(v).length()}
}
const {FPSGame,BOSS_NAMES}=new Function('window','document','THREE',script+'\nreturn {FPSGame,BOSS_NAMES};')({addEventListener(){}},{},{Vector3:V});
const g=Object.create(FPSGame.prototype);
Object.assign(g,{gameMode:'bossMob',gameState:{wave:10},difficulty:{enemies:5,growth:2,damage:10},collisionBoxes:[],camera:{position:new V(0,1.8,0)},hero:{shield:0},energyBurst(){},spawnEnemy(a,b){this.spawns.push([a,b])},takeDamage(d){this.damage=(this.damage||0)+d}});
for(let i=1;i<=5;i++){
 g.gameState.wave=i*10;g.spawns=[];g.spawnModeWave();
 assert.equal(g.spawns[0][0],'boss');assert.equal(g.spawns.length,3+i);
}
assert.deepEqual(BOSS_NAMES,['Titan Mecha','Serpent Colossus','Aegis Warden','Sith Reaper','Omega Godframe']);
let e={userData:{spec:g.bossSpec(20),health:2400}};
assert.equal(g.damageEnemy(e,160,false,'body'),false);assert.equal(e.userData.health,2400);
assert.equal(g.damageEnemy(e,160,false,'head'),true);assert.equal(e.userData.health,2240);
e={userData:{spec:g.bossSpec(30),health:3000,shieldUp:true}};
assert.equal(g.damageEnemy(e,160),false);assert.equal(g.damageEnemy(e,0,true),false);assert.equal(e.userData.health,3000);
e.userData.shieldUp=false;assert.equal(g.damageEnemy(e,0,true),true);assert.equal(e.userData.health,2700);
e={position:new V(),userData:{spec:g.bossSpec(30),shieldTimer:.01,shieldUp:false,shieldFlash:0,bossShield:{visible:false,rotation:{y:0},children:[{material:{}},{material:{}}]}}};
g.updateBoss(e,.02);assert(e.userData.shieldUp&&e.userData.bossShield.visible);
g.updateBoss(e,3.3);assert(!e.userData.shieldUp&&!e.userData.bossShield.visible);
e={position:new V(0,0,-3),userData:{spec:g.bossSpec(40),bossCharge:.01,bossClock:0}};
g.updateBoss(e,.02);assert.equal(g.hero.bossForce.kind,'push');
assert(script.includes("d.hookKind='player'")&&script.includes("d.hookKind='wall'")&&script.includes("d.machineMuzzle")&&script.includes("d.secondBlade"));
assert(script.includes('if(range>maxRange||this.firstSolidHit(muzzle,direction,range,radius))return;'));
console.log('All boss smoke assertions passed.');
