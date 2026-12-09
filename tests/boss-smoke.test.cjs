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
Object.assign(g,{gameMode:'bossMob',gameState:{wave:10},difficulty:{enemies:5,growth:2,damage:10},collisionBoxes:[],camera:{position:new V(0,1.8,0)},hero:{shield:0},energyBurst(){},enemies:[],spawnEnemy(a,b){this.spawns.push([a,b]);const e={position:new V(),userData:{spec:{boss:a==='boss'},health:100}};this.enemies.push(e);return e},takeDamage(d){this.damage=(this.damage||0)+d}});
for(let i=1;i<=5;i++){
 g.gameState.wave=i*10;g.spawns=[];g.enemies=[];g.spawnModeWave();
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
assert(script.includes('(!d.spec.boss&&range>w.range)'));
assert(script.includes('d.megaClock')&&script.includes('d.machineClock'));
g.gameState.wave=20;g.spawns=[];g.enemies=[];g.spawnModeWave();
let escort=g.enemies[1];escort.userData.health=0;g.queueEscort(escort);g.enemies.splice(1,1);
g.updateEscortRespawns(2.4);assert.equal(g.enemies.length,4);
g.updateEscortRespawns(.2);assert.equal(g.enemies.length,5);assert(g.enemies.at(-1).userData.reinforcement);
g.queueEscort(g.enemies.at(-1));g.enemies[0].userData.health=0;g.updateEscortRespawns(3);assert.equal(g.escortRespawns.length,0);
g.camera.position.set(0,1.25,2.2);g.damage=0;g.hero.shield=0;
e={position:new V(),userData:{spec:g.bossSpec(20),serpent:true,biteState:'idle',biteTimer:0,biteOpen:0,snakePhase:0,snakeJaw:{rotation:{x:0}}}};
g.updateSerpentBite(e,.14);assert(e.userData.biteOpen>.4&&e.userData.snakeJaw.rotation.x<0);
g.updateSerpentBite(e,.15);assert.equal(e.userData.biteState,'snapping');g.updateSerpentBite(e,.17);assert.equal(g.damage,32);
g.updateSerpentBite(e,.1);assert.equal(g.damage,32);
e.userData.biteState='idle';g.hero.shield=1;g.updateSerpentBite(e,.29);g.updateSerpentBite(e,.17);assert.equal(g.damage,32);
g.hero.shield=0;e.userData.biteState='idle';g.camera.position.z=10;g.updateSerpentBite(e,.4);assert.equal(e.userData.biteState,'idle');
console.log('All boss smoke assertions passed.');
