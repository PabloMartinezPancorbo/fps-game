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
 multiplyScalar(n){return this.set(this.x*n,this.y*n,this.z*n)}
 dot(v){return this.x*v.x+this.y*v.y+this.z*v.z}
 distanceTo(v){return this.clone().sub(v).length()}
}
const {FPSGame,BOSS_NAMES,CAMPAIGN_THEMES,BOSS_COMBAT,BOSS_WAVES,CAMPAIGN_WAVES,SIEGE,REAPER}=new Function('window','document','THREE',script+'\nreturn {FPSGame,BOSS_NAMES,CAMPAIGN_THEMES,BOSS_COMBAT,BOSS_WAVES,CAMPAIGN_WAVES,SIEGE,REAPER};')({addEventListener(){}},{getElementById(){return {hidden:false}}},{Vector3:V});
const g=Object.create(FPSGame.prototype);
Object.assign(g,{gameMode:'bossMob',gameState:{wave:10},difficulty:{enemies:5,growth:2,damage:10},collisionBoxes:[],camera:{position:new V(0,1.8,0)},hero:{shield:0},energyBurst(){},enemies:[],spawnEnemy(a,b){this.spawns.push([a,b]);const e={position:new V(),userData:{spec:{boss:a==='boss'},health:100}};this.enemies.push(e);return e},takeDamage(d){this.damage=(this.damage||0)+d}});
for(let i=1;i<=6;i++){
 g.gameState.wave=i*10;g.spawns=[];g.enemies=[];g.spawnModeWave();
 assert.equal(g.spawns[0][0],'boss');assert.equal(g.spawns.length,1+Math.min(8,2+i));
}
assert.deepEqual(BOSS_NAMES,['Titan Mecha','Serpent Colossus','Aegis Warden','Sith Reaper','Omega Godframe','Crimson Annihilator','Arachnid Overlord']);
let e={userData:{spec:g.bossSpec(20),health:2400}};
assert.equal(g.damageEnemy(e,160,false,'body'),false);assert.equal(e.userData.health,2400);
assert.equal(g.damageEnemy(e,160,false,'head'),true);assert.equal(e.userData.health,2240);
e={userData:{spec:g.bossSpec(30),health:3000,shieldUp:true}};
assert.equal(g.damageEnemy(e,160),false);assert.equal(g.damageEnemy(e,0,true),false);assert.equal(e.userData.health,3000);
e.userData.shieldUp=false;assert.equal(g.damageEnemy(e,0,true),true);assert.equal(e.userData.health,2436);
e={position:new V(),userData:{spec:g.bossSpec(30),shieldTimer:.01,shieldUp:false,shieldFlash:0,bossShield:{visible:false,rotation:{y:0},children:[{material:{}},{material:{}}]}}};
g.updateBoss(e,.02);assert(e.userData.shieldUp&&e.userData.bossShield.visible);
g.updateBoss(e,3.3);assert(!e.userData.shieldUp&&!e.userData.bossShield.visible);
e={position:new V(0,0,-3),userData:{spec:g.bossSpec(50),bossCharge:.01,bossClock:0}};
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
// Shared saber combat: ordinary duelists, Sith Reaper, Omega.
Object.assign(g,{weaponKey:'saber',guardHeld:false,hero:{energy:1,shield:0,slash:0},createParticles(){},recoil:0,damage:0});
g.camera.position.set(0,1.13,0);
function duelist(tier=0){return {position:new V(0,0,-2),userData:{spec:{tier,boss:tier>0,height:1,armored:tier>0},loadout:tier===5?'blaster':'saber',health:1000,damage:20,parryCd:0,saberGuard:0,saberRecovery:0,saberStagger:0,saberParries:0,saberWindup:0,saberSwing:0,saberCombo:-1,meleeClock:1}}}
function shot(plasma=false){return {position:new V(0,1.13,-2),userData:{velocity:new V(0,0,-40),isPlayerBullet:true,damage:30,originalDamage:30,plasma},material:{color:{setHex(){}}}}}
for(const tier of [0,4,5]){
 let enemy=duelist(tier),b=shot();
 assert.equal(g.enemyParry(enemy,b,b.position.clone()),'reflected');assert(!b.userData.isPlayerBullet&&b.userData.velocity.z>0);
 enemy=duelist(tier);b=shot(true);
 assert.equal(g.enemyParry(enemy,b,b.position.clone()),'destroyed');assert(b.userData.isPlayerBullet);
}
let enemy=duelist(4),b=shot();b.userData.instantKill=true;
assert.equal(g.enemyParry(enemy,b,b.position.clone()),'reflected');assert(!b.userData.instantKill);
enemy=duelist(5);b=shot();b.userData.returns=6;
assert.equal(g.enemyParry(enemy,b,b.position.clone()),'destroyed');
enemy=duelist();g.guardHeld=true;g.updateSaberMelee(enemy,.01,3);g.updateSaberMelee(enemy,.4,3);
assert.equal(g.damage,0);assert.equal(g.hero.feedback,'SABER CLASH!');assert(g.hero.energy<1);
enemy=duelist();g.guardHeld=false;g.updateSaberMelee(enemy,.01,3);g.updateSaberMelee(enemy,.4,3);assert.equal(g.damage,20);
enemy=duelist(5);g.hero.slash=.7;g.updateSaberMelee(enemy,.01,6);g.updateSaberMelee(enemy,.45,6);assert.equal(g.damage,20);
enemy=duelist();g.hero.slash=0;assert.equal(g.resolvePlayerSaber(enemy,g.camera.position,g.enemyAimPoint(enemy)),false);
assert.equal(enemy.userData.health,1000);enemy.userData.saberRecovery=.5;
assert(g.resolvePlayerSaber(enemy,g.camera.position,g.enemyAimPoint(enemy)));assert.equal(enemy.userData.health,0);
assert(script.includes("if(parry==='destroyed'){this.bullets.splice(i,1);this.disposeEffectObject(bullet);continue;}"));
// Saber upgrades, wall climbing, returning throw and Berserk.
Object.assign(g,{gameState:{wave:1,isPlaying:true},hero:{rage:0,berserk:0},saberMode:'single',weaponKey:'saber',guardHeld:true,playerRadius:.4,playerHeight:1.8,aimRay(){return {ray:{direction:new V(0,0,-1)}}},makeWeapon(){},updateUI(){},updateHeroHUD(){}});
assert.deepEqual(g.saberStyles(10),['single']);assert.deepEqual(g.saberStyles(11),['single','dual']);assert.deepEqual(g.saberStyles(21),['single','dual','staff']);
g.gameState.wave=11;g.saberUnlock(10);assert.equal(g.saberMode,'dual');
g.gameState.wave=21;g.saberUnlock(20);assert.equal(g.saberMode,'staff');g.cycleSaberMode();assert.equal(g.saberMode,'single');
g.gameState.wave=1;enemy={userData:{spec:{},health:1000}};g.damageEnemy(enemy,399);assert.equal(g.hero.rage,399);assert.equal(g.hero.berserk,0);
g.damageEnemy(enemy,1);assert.equal(g.hero.berserk,7);assert.equal(g.hero.rage,0);
g.damageEnemy(enemy,100);assert.equal(enemy.userData.health,450);assert.equal(g.hero.rage,150);
g.damageEnemy({userData:{spec:{},health:10}},100);assert.equal(g.hero.rage,160);
g.camera.position.set(0,1.8,0);g.saberMode='dual';g.hero.energy=1;
g.collisionBoxes=[{min:new V(-2,0,-1),max:new V(2,4,-.5)}];assert(g.canSaberClimb());g.hero.thrown={};assert(!g.canSaberClimb());g.switchWeapon('rifle');assert.equal(g.weaponKey,'saber');
assert(script.includes('boostRequested&&!this.hero.thrown&&!climbing'));
g.hero={rage:0,berserk:0};g.collisionBoxes=[];
const target={position:new V(0,0,-2),userData:{spec:{height:1},health:1000}};g.enemies=[target];g.camera.position.set(0,1.13,0);
g.hero.thrown={model:{position:new V(0,1.13,-.7),rotation:{y:0,z:0}},dir:new V(0,0,-1),distance:0,returning:false,age:0,hit:new Set(),mode:'single'};
g.updateSaberThrow(.1);assert.equal(target.userData.health,820);g.updateSaberThrow(.01);assert.equal(target.userData.health,820);
g.hero.thrown.distance=24;g.updateSaberThrow(.01);assert(g.hero.thrown.returning);
g.hero.thrown.model.position.set(0,1.13,-3);g.updateSaberThrow(.05);assert.equal(target.userData.health,640);
g.disposeEffectObject=()=>{};g.weaponModel={visible:false};g.hero.thrown.model.position.copy(g.camera.position);g.updateSaberThrow(.01);assert.equal(g.hero.thrown,null);assert(g.weaponModel.visible);
// Arsenal upgrades, unlocks and mega-blast destruction.
assert.equal(g.availableWeapons(1).length,4);assert(!g.availableWeapons(5).includes('grenade'));assert(g.availableWeapons(6).includes('grenade'));
assert(!g.availableWeapons(20).includes('cannon'));assert(g.availableWeapons(21).includes('cannon'));
for(const k of ['pistol','rifle','blaster','cannon','grenade']){const a=g.weaponStats(k,1),b=g.weaponStats(k,41);assert(b.damage>a.damage&&b.interval<a.interval&&b.effect>a.effect);}
assert(g.weaponStats('saber',41).interval<g.weaponStats('saber',1).interval);
Object.assign(g,{hero:{energy:1,guardAge:0,slash:0,shield:0,rage:0,berserk:0},guardHeld:true,saberMode:'single',redirectBullet(){this.redirected=true}});
g.camera.position.set(0,1.13,0);g.collisionBoxes=[];
let mega={position:new V(0,1.13,-1),userData:{unreturnable:true}};
assert.equal(g.defendBullet(mega,{},2,null),'absorbed');assert(!g.redirected);
mega.userData.unreturnable=false;assert.equal(g.defendBullet(mega,{},2,null),'reflected');assert(g.redirected);
g.enemies=[{position:new V(0,0,-1),userData:{spec:{height:1},health:1000}}];
g.grenadeExplosion(new V(0,1.13,0),5,200);assert(g.enemies[0].userData.health<1000);
g.enemies[0].userData.health=1000;g.collisionBoxes=[{min:new V(-2,0,-.7),max:new V(2,3,-.3)}];
g.grenadeExplosion(new V(0,1.13,0),5,200);assert.equal(g.enemies[0].userData.health,1000);
// Connected city boundaries and navigation.
Object.assign(g,{collisionBoxes:[],playerRadius:.4,playerHeight:1.8,headClearance:.15,camera:{position:new V(85,1.8,0)},enemies:[]});
assert(g.checkPlayerCollision(new V(80,1.8,0)));assert(!g.checkPlayerCollision(new V(120,1.8,0)));
const walker={position:new V(-85,0,0),userData:{radius:.5,spec:{height:1}}};
assert(g.canEnemyMove(walker,-85,0));
g.collisionBoxes=[{min:new V(-5,0,-15),max:new V(5,6,15)}];g.buildNavigation();g.updateNavigation();
assert(g.navigation[0].dist[g.navIndex(-85,0)]>0);
walker.position.set(-10,0,0);assert(Math.abs(g.navigationDirection(walker,new V(1,0,0),95).z)>.1);
assert.deepEqual([[0,0],[0,-85],[85,0],[0,85],[-85,0]].map(p=>g.cityDistrict(...p)),['CENTRAL ARENA','NEON MARKET','CARGO PORT','LUNAR RUINS','REACTOR GARDENS']);
const spawn=g.chooseSpawn(walker,true);assert(g.canEnemyMove(walker,spawn.x,spawn.z,0));assert(Math.hypot(spawn.x-85,spawn.z)>=12);
assert(script.includes('new THREE.InstancedMesh')&&script.includes('this.updateMinimap(dt)'));
// Campaign theme mapping, boss balancing, recovery phase and surrender.
assert.deepEqual([1,9,10,19,20,29,30,39,40,49,50].map(w=>g.themeIndex(w)),[0,0,1,1,2,2,3,3,7,7,4]);
assert.equal(new Set(CAMPAIGN_THEMES.map(t=>t.name)).size,8);
assert.equal(g.bossSpec(50).health,30);assert.equal(g.bossSpec(60).health,35);
assert(g.bossSpec(50).damage<1.58&&g.bossSpec(60).damage<1.7);
assert.equal(BOSS_COMBAT.snakeSpeed,3.2);assert.equal(BOSS_COMBAT.snakeDashInterval,10);
Object.assign(g,{camera:{position:new V(80,1.8,0)},gameState:{wave:20,isPlaying:true},collisionBoxes:[],hero:{shield:0},enemies:[],energyBurst(){},updateSerpentBite(){}});
const snake={position:new V(0,0,0),userData:{spec:g.bossSpec(20),serpent:true,snakePhase:0,contactCd:0,snakeDashCd:0,snakeDashTime:0,head:{rotation:{}},segments:[],radius:.5}};
g.updateSerpent(snake,.05,new V(1,0,0),80);assert.equal(snake.userData.snakeDashTime,1.2);assert.equal(snake.position.x,.75);
for(let i=0;i<24;i++)g.updateSerpent(snake,.05,new V(1,0,0),80);
assert(snake.userData.snakeDashTime<1e-8);assert(Math.abs(snake.userData.snakeDashCd-10)<1e-8);
const prior=snake.position.x;g.updateSerpent(snake,.05,new V(1,0,0),80);assert(Math.abs(snake.position.x-prior-.16)<1e-8);
const surrendered={userData:{health:100,spec:{}}};g.panicEscort(surrendered);
assert(surrendered.userData.panicked);assert.equal(g.damageEnemy(surrendered,100),false);assert.equal(surrendered.userData.health,100);
assert(script.includes('this.renderer.render(this.scene,this.heroShot?this.heroShot.camera:this.cinematic?this.cinematic.camera:this.hero.challenge?this.hero.challenge.camera:this.agent?.view||this.camera)'));
assert(script.includes('this.applyCampaignTheme(this.gameState.wave'));
// Ultimate charges, weapon-specific stasis, weak-point swipe and size-scaled force throw.
Object.assign(g,{gameState:{wave:1,isPlaying:true,ammo:1,maxAmmo:12},hero:{rage:0,berserk:0,berserkCount:0},enemies:[],weaponKey:'pistol',weaponAmmo:{},camera:{position:new V()},energyBurst(){},updateUI(){},updateHeroHUD(){},cancelReload(){},resetInput(){},collisionBoxes:[]});
g.chargeRage(399);assert(!g.activateUltimate());
g.chargeRage(801);assert.equal(g.hero.berserkCount,3);
assert(g.activateUltimate());assert.equal(g.hero.ultimateFreeze,4);assert.equal(g.hero.berserkCount,0);assert.equal(g.weaponStats('pistol').damage,80);assert.equal(g.weaponStats('rifle').damage,30);
for(const key of ['rifle','blaster','cannon','grenade','saber']){g.hero.ultimateWeapon=key;const boosted=g.weaponStats(key);g.hero.ultimateFreeze=0;const base=g.weaponStats(key);assert(boosted.interval<base.interval);g.hero.ultimateFreeze=4;}
const big={position:new V(),userData:{spec:{boss:true,width:3,height:3,height:3},health:3000,maxHealth:3000}},small={position:new V(),userData:{spec:{width:.75,height:.9},health:100}};
assert(g.forceSusceptibility(small)>g.forceSusceptibility(big));
g.hero.challenge={boss:big,remaining:3,points:Array.from({length:5},(_,i)=>({x:i*50,y:20,hit:false})),hits:0,trail:[]};
g.swipeWeakPoints({x:0,y:20},{x:200,y:20});assert.equal(big.userData.health,1500);assert.equal(g.hero.challenge,null);
g.hero.challenge={boss:big,remaining:3,points:Array.from({length:5},(_,i)=>({x:i*50,y:20,hit:false})),hits:0,trail:[]};
g.hitWeakPoint(0);g.hitWeakPoint(0);assert.equal(g.hero.challenge.hits,1);g.finishWeakPointChallenge();assert.equal(big.userData.health,1200);
g.hero.ultimateFreeze=0;g.hero.berserk=0;g.hero.cooldowns=[0,0,0,0,0];g.hero.forceGrab={enemy:small,strength:g.forceSusceptibility(small),time:1};small.userData.forceHeld=true;
g.aimRay=()=>({ray:{direction:new V(1,0,0)}});g.releaseForceGrab();assert(!small.userData.forceHeld);assert.equal(g.hero.forceGrab,null);assert.equal(g.hero.cooldowns[4],6);assert(small.userData.knockback.x>20);
assert(script.includes('if(this.hero.ultimateFreeze>0&&!bullet.userData.isPlayerBullet)continue;'));
assert(script.includes('if(this.hero.ultimateFreeze<=0)this.updateEnemies'));
// Sith Reaper reflects 35% of eligible conventional shots, including rapid volleys.
g.hero.ultimateFreeze=0;g.camera.position.set(0,1.13,0);
const reaper=duelist(4);let reflected=0;
for(let i=0;i<200;i++){const b=shot();if(g.enemyParry(reaper,b,b.position.clone())==='reflected')reflected++;}
assert.equal(reflected,70);
const plasmaReaper=duelist(4),plasma=shot(true);
assert.equal(g.enemyParry(plasmaReaper,plasma,plasma.position.clone()),'destroyed');
g.hero.ultimateFreeze=4;const frozen=duelist(4),frozenShot=shot();
assert.equal(g.enemyParry(frozen,frozenShot,frozenShot.position.clone()),null);
g.hero.ultimateFreeze=0;frozen.userData.forceHeld=true;
assert.equal(g.enemyParry(frozen,frozenShot,frozenShot.position.clone()),null);
console.log('All boss, arsenal, campaign, ultimate, force and Sith reflection checks passed.');

// Wave 51 and Reaper specials.
assert.equal(CAMPAIGN_WAVES,61);assert.deepEqual(BOSS_WAVES,[10,20,30,40,50,60,61]);assert.equal(g.themeIndex(61),6);
g.gameState.wave=61;g.enemies=[];g.spawns=[];g.spawnModeWave();assert.equal(g.spawns.length,25);assert.equal(g.spawns[0][0],'boss');assert.equal(g.enemies.filter(e=>e.userData.escortSlot!==undefined).length,24);
const siegeSpec=g.bossSpec(61);assert(siegeSpec.static&&siegeSpec.speed===0&&siegeSpec.health>g.bossSpec(60).health);
const siege={position:new V(),userData:{spec:siegeSpec,health:9500,maxHealth:9500,shieldUp:false}};
g.hero={rage:0,berserk:0};assert.equal(g.damageEnemy(siege,100),false);assert.equal(g.damageEnemy(siege,100,false,'body'),false);assert.equal(siege.userData.health,9500);
assert.equal(g.damageEnemy(siege,100,false,'core'),true);assert.equal(siege.userData.health,9400);siege.userData.shieldUp=true;assert.equal(g.damageEnemy(siege,100,false,'core'),false);assert.equal(siege.userData.health,9400);
g.gameMode='bossMob';g.bossTest='all';g.bossIndex=6;assert.equal(g.modeWaveLabel(),'7/7 · B61');
g.gameMode='campaign';assert.equal(g.modeWaveLabel(),'61/61');assert(SIEGE.bladeRange>REAPER.throwRange);
Object.assign(g,{camera:{position:new V(0,1.13,-10)},gameState:{wave:40,isPlaying:true},collisionBoxes:[],hero:{shield:0},enemies:[],scene:{updateMatrixWorld(){}},energyBurst(){}});
const boss=duelist(4);boss.position.set(0,0,0);boss.userData.reaperThrow=0;boss.userData.reaperForce=0;boss.userData.reaperBlades=0;boss.userData.secondBlade={visible:true,getWorldPosition(){return new V(-1,1.13,0)}};boss.userData.gunGroup={visible:true,getWorldPosition(){return new V(1,1.13,0)}};
const escortBot={position:new V(2,0,0),userData:{spec:{height:1},health:100,radius:.4}};
g.enemies=[boss,escortBot];let launched=[];g.launchBossBlade=(e,o,d,returning)=>{launched.push(returning);return true;};
g.updateReaperSpecials(boss,.05);assert.deepEqual(launched,[true,true]);assert.equal(boss.userData.reaperBlades,2);assert(!boss.userData.gunGroup.visible);assert(escortBot.userData.reaperHeld);
g.updateReaperSpecials(boss,.7);assert(!escortBot.userData.reaperHeld);assert(escortBot.userData.reaperThrown.velocity.length()>19);
g.disposeEffectObject=()=>{};g.finishBossBlade({userData:{shooter:boss,returningBlade:true}});assert.equal(boss.userData.reaperBlades,1);g.finishBossBlade({userData:{shooter:boss,returningBlade:true}});assert(boss.userData.gunGroup.visible&&boss.userData.secondBlade.visible);
console.log('Crimson Siege regression checks passed.');

// Procedural art assembly smoke checks. This deliberately mocks Three.js object construction;
// it is not a rendering or physical collision test.
class ArtVec extends V {}
class ArtColor {constructor(hex=0){this.hex=hex;}getHex(){return this.hex;}setHex(n){this.hex=n;return this;}}
class ArtMaterial {constructor(o={}){Object.assign(this,o);this.color=new ArtColor(o.color);this.emissive=new ArtColor(o.emissive);}dispose(){this.disposed=true;}}
class ArtGeo {constructor(...args){this.args=args;this.attributes={};}translate(){return this;}setAttribute(k,v){this.attributes[k]=v;}setIndex(v){this.index=v;}computeVertexNormals(){}computeBoundingSphere(){}dispose(){this.disposed=true;}}
class ArtShape {moveTo(){}lineTo(){}closePath(){}}
class ArtNode {constructor(){this.position=new ArtVec();this.rotation=new ArtVec();this.scale=new ArtVec(1,1,1);this.children=[];this.userData={};this.visible=true;}
 add(...nodes){for(const n of nodes){if(n.parent)n.parent.remove(n);this.children.push(n);n.parent=this;}return this;}
 remove(n){this.children=this.children.filter(c=>c!==n);if(n.parent===this)n.parent=null;return this;}
 traverse(fn){fn(this);this.children.forEach(n=>n.traverse(fn));}}
class ArtMesh extends ArtNode {constructor(geometry,material){super();this.geometry=geometry;this.material=material;this.isMesh=true;}raycast(){return 'original hit';}}
const THREE_ART={BufferGeometry:ArtGeo,Float32BufferAttribute:class {constructor(a,n){this.array=a;this.itemSize=n;}},Vector3:ArtVec,Group:ArtNode,Mesh:ArtMesh,MeshStandardMaterial:ArtMaterial,MeshBasicMaterial:ArtMaterial,BoxGeometry:ArtGeo,CylinderGeometry:ArtGeo,ConeGeometry:ArtGeo,SphereGeometry:ArtGeo,TorusGeometry:ArtGeo,ExtrudeGeometry:ArtGeo,ShapeGeometry:ArtGeo,Shape:ArtShape,DoubleSide:2};
const ArtGame=new Function('window','document','THREE',script+'\nreturn FPSGame;')({addEventListener(){}},{},THREE_ART);
const ag=Object.create(ArtGame.prototype);
for(const wave of [10,20,30,50,60,61]){
 const spec=ag.bossSpec(wave),root=new ArtNode(),rig=new ArtNode();root.add(rig);
 const part=()=>{const n=new ArtNode();rig.add(n);return n;};
 const d={spec,rig,torso:part(),head:part(),arms:[part(),part()],legs:[part(),part()],knees:[part(),part()],gunGroup:part(),secondBlade:part(),machineArm:part(),hookArm:part(),snakeJaw:part(),segments:[],siegeTurrets:[],phase:1,stride:1};
 root.userData=d;
 const headMesh=new ArtMesh(new ArtGeo(),new ArtMaterial({color:spec.armor}));headMesh.userData.bossPart=wave===20?'head':undefined;d.head.add(headMesh);
 const core=new ArtMesh(new ArtGeo(),new ArtMaterial({color:0xffe1ab}));core.userData.bossPart='core';rig.add(core);d.siegeCore=core;
 for(let i=0;i<13;i++){const mesh=part();const body=new ArtMesh(new ArtGeo(),new ArtMaterial({color:spec.armor}));body.userData.bossPart='body';mesh.add(body);d.segments.push({mesh,body});}
 for(let i=0;i<5;i++)d.siegeTurrets.push({turret:part(),muzzle:part()});
 ag.refineBossVisuals(root);ag.animateBossArt(d,.05);
 let artCount=0;root.traverse(n=>{if(n.userData.bossArt){artCount++;assert.equal(n.raycast(),undefined);assert(!n.material.disposed);}});
 assert(artCount>=(wave===20?9:20));assert(typeof d.artDesign==='string');assert.equal(core.userData.bossPart,'core');assert.equal(core.raycast(),'original hit');assert.equal(headMesh.raycast(),'original hit');
 if(wave===20){assert.equal(headMesh.userData.bossPart,'head');assert(d.segments.every(s=>s.body.userData.bossPart==='body'));}
 console.log('Boss '+wave+': '+artCount+' cosmetic meshes assembled.');
}
console.log('Boss art construction checks passed (mock renderer).');

// Check the actual loft data used by the new serpent skull, jaw, fins and body shells.
const hull=ag.bossHullData([[-1,.4,.2,0,.8],[0,.7,.4,.1,1],[1,.3,.2,0,.7]],16);
assert.equal(hull.positions.length/3,50);assert.equal(hull.colors.length,hull.positions.length);assert.equal(hull.indices.length/3,96);
assert(hull.indices.every(i=>Number.isInteger(i)&&i>=0&&i<50));assert(hull.positions.every(Number.isFinite));assert(hull.colors.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
const meshRoot=new ArtNode(),hullMaterial=new ArtMaterial({vertexColors:true});const hitHull=ag.makeBossHull(meshRoot,[[-1,.4,.2,0],[1,.3,.2,0]],12,hullMaterial,[.3,.4,.5],'head');assert.equal(hitHull.userData.bossPart,'head');assert.equal(hitHull.raycast(),'original hit');assert(hitHull.geometry.attributes.color.array.length>0);
console.log('Sculpted hull topology and hit tags passed.');

// UV seam and lifted-neck checks. Geometry counts refer to the raw hull before UV seam duplication.
const uvRings=[[-1,.4,.2,0],[0,.7,.4,.1],[1,.3,.2,0]],uvData=ag.bossHullUVData(ag.bossHullData(uvRings,16),uvRings,16);
assert.equal(uvData.positions.length/3,53);assert.equal(uvData.uv.length/2,53);assert(uvData.indices.every(i=>i>=0&&i<53));assert(uvData.uv.every(v=>v>=0&&v<=1));
for(let j=0;j<3;j++){const a=j*16,b=uvData.seam[j];assert.deepEqual(uvData.positions.slice(a*3,a*3+3),uvData.positions.slice(b*3,b*3+3));assert.equal(uvData.uv[a*2],0);assert.equal(uvData.uv[b*2],1);}
assert(ag.serpentHeadHeight({biteOpen:0})>2.5);assert(ag.serpentHeadHeight({biteOpen:1})<1.5);assert(ag.serpentHeadHeight({biteOpen:0},true)<ag.serpentHeadHeight({biteOpen:0}));assert(script.includes("im.src='serpent-skin.png'"));assert(script.includes('this.scene.environment=this.reflectionTarget.texture'));
console.log('UV texture mapping and serpent neck pose checks passed.');

// Signature attack regressions.
const sig=Object.create(FPSGame.prototype);
Object.assign(sig,{gameState:{isPlaying:true,wave:20,health:100},hero:{shield:0},camera:{position:new V(0,1.8,0)},difficulty:{damage:10},energyBurst(){},renderAfflictions(){},takeDamage(n){this.gameState.health-=n;},canEnemyMove(){return true;},chargeRage(){},enemies:[]});
sig.applyVenom();assert.equal(sig.hero.venomTicks,10);
for(let i=0;i<9;i++)sig.updateAfflictions(1);
assert.equal(sig.gameState.health,91);assert.equal(sig.hero.venomTicks,1);
sig.updateAfflictions(1);sig.updateAfflictions(1);assert.equal(sig.gameState.health,90);assert.equal(sig.hero.venomTicks,0);
sig.applyVenom();sig.updateAfflictions(3);sig.applyVenom();assert.equal(sig.hero.venomTicks,10);
sig.applyConcussion(4);assert.equal(sig.hero.concussion,1);sig.applyConcussion(30);assert.equal(sig.hero.concussion,3);
sig.updateAfflictions(1);assert.equal(sig.hero.concussion,2);sig.applyConcussion(4);assert.equal(sig.hero.concussion,2);
sig.clearAfflictions();assert.equal(sig.hero.venomTicks,0);assert.equal(sig.hero.concussion,0);
const roll={position:new V(20,0,0),userData:{spec:sig.bossSpec(30),health:3000,maxHealth:3000,radius:1,rollCd:0,shieldUp:true,bossShield:{visible:true},rig:{visible:true},rollBall:{visible:false,rotation:{x:0,z:0}}}};
assert(sig.updateAegisRoll(roll,.05,new V(-1,0,0)));assert(!roll.userData.shieldUp);
assert(sig.updateAegisRoll(roll,1,new V(-1,0,0)));assert.equal(roll.userData.rollTime,3);assert(roll.userData.rollBall.visible&&!roll.userData.rig.visible);
assert(sig.damageEnemy(roll,100));assert.equal(roll.userData.health,2900);
sig.updateAegisRoll(roll,3,new V(1,0,0));assert(!roll.userData.rollBall.visible&&roll.userData.rig.visible);assert.equal(roll.userData.radius,1);
const reaperBoss={position:new V(12,0,0),userData:{spec:sig.bossSpec(50),health:3000,maxHealth:3000,damage:10,speed:4.6}};
sig.enemies=[reaperBoss];sig.hero.ultimateFreeze=0;sig.updateEnemyCount=()=>{};sig.disposeEnemy=()=>{};sig.spawnEnemy=()=>{const e={position:new V(12,0,0),userData:{spec:sig.bossSpec(50),health:3000},traverse(){}};sig.enemies.push(e);return e;};
sig.updateEncounterClock(119);assert.equal(sig.enemies.length,1);sig.updateEncounterClock(1);assert.equal(sig.enemies.length,2);
const shadow=sig.enemies[1];assert(shadow.userData.shadowClone&&!shadow.userData.spec.boss);assert.equal(shadow.userData.cloneLife,30);assert.equal(shadow.userData.health,840);
sig.updateEncounterClock(29);assert.equal(sig.enemies.length,2);sig.updateEncounterClock(1);assert.equal(sig.enemies.length,1);sig.updateEncounterClock(120);assert.equal(sig.enemies.length,1);
const omega={position:new V(0,0,0),userData:{spec:sig.bossSpec(60),orbitalCd:0}};
sig.markOrbitalZone=()=>{};sig.createParticles=()=>{};sig.firstSolidHit=()=>null;
sig.updateOrbitalStrike(omega,.05);assert.equal(omega.userData.orbitalWarning,1.6);
const hp=sig.gameState.health;sig.camera.position.set(6,1.8,0);sig.updateOrbitalStrike(omega,1.6);assert.equal(sig.gameState.health,hp);
omega.userData.orbitalCd=0;sig.updateOrbitalStrike(omega,.05);sig.updateOrbitalStrike(omega,1.6);assert.equal(sig.gameState.health,hp-17);
const siegeBoss={position:new V(),userData:{spec:sig.bossSpec(61),fanCd:0,siegeTurrets:[0,1,2,3,4]}};
const spreads=[];sig.siegeShot=(e,t,k,spread)=>spreads.push(spread);sig.updateSiegeFan(siegeBoss,.05);assert.equal(spreads.length,0);sig.updateSiegeFan(siegeBoss,1.2);assert.equal(spreads.length,9);assert.equal(spreads[4],0);
assert(html.includes('id="bossRank"')&&html.includes('id="bossTrail"')&&html.includes('id="bossPhase"'));
console.log('Signature attack timing, damage, vulnerability, clone and HUD checks passed.');

// Shared surface library: world-space UV density, deterministic texture noise, and material preservation.
const art=Object.create(ArtGame.prototype);
const coords=Array.from({length:24},(_,i)=>[[0,0],[1,0],[0,1],[1,1]][i%4].slice());
const geo={attributes:{uv:{getX(i){return coords[i][0]},getY(i){return coords[i][1]},setXY(i,x,y){coords[i]=[x,y]}}}};
assert.equal(art.surfaceBoxUV(geo,12,6,3,3),geo);assert.deepEqual(coords[3],[1,2]);assert.deepEqual(coords[11],[4,1]);assert.deepEqual(coords[19],[4,2]);assert(geo.attributes.uv.needsUpdate);
const randomA=art.surfaceRandom(41),randomB=art.surfaceRandom(41);
for(let i=0;i<10;i++){const v=randomA();assert(v>=0&&v<1);assert.equal(v,randomB());}
assert(art.surfaceProfile('weapon').metalness>art.surfaceProfile('grip').metalness);
assert(art.surfaceProfile('road').roughness>art.surfaceProfile('weapon').roughness);
const fakeMap={},fakeBump={},fakeRough={},fakeEmission={};
art.surfaceLibrary={facade:{map:fakeMap,bumpMap:fakeBump,roughnessMap:fakeRough,emissiveMap:fakeEmission}};
const facadeMat=art.surfaceMaterial('facade',0x899bb6);
assert.equal(facadeMat.map,fakeMap);assert.equal(facadeMat.bumpMap,fakeBump);assert.equal(facadeMat.roughnessMap,fakeRough);assert.equal(facadeMat.emissiveMap,fakeEmission);
art.surfaceLibrary.elite={map:fakeMap,bumpMap:fakeBump,roughnessMap:fakeRough};
const bot=new ArtNode();bot.userData={spec:{boss:true}};
const ordinaryMat=new ArtMaterial({color:0x536070});ordinaryMat.isMeshStandardMaterial=true;
const skinMat=new ArtMaterial({color:0xffffff});skinMat.isMeshStandardMaterial=true;skinMat.map={custom:true};
const glowMat=new ArtMaterial({color:0xff0000});
bot.add(new ArtMesh(new ArtGeo(),ordinaryMat),new ArtMesh(new ArtGeo(),skinMat),new ArtMesh(new ArtGeo(),glowMat));
art.polishEnemySurfaces(bot);assert.equal(ordinaryMat.map,fakeMap);assert(skinMat.map.custom);assert.equal(glowMat.map,undefined);
assert(script.includes('batch.raycast=()=>{};batch.renderOrder=1'));assert(script.includes('o.raycast=()=>{};o.renderOrder=1;enemy.add(o)'));
console.log('Shared surface maps, metric UVs, texture determinism and non-interfering visual materials passed.');

// Uploaded HD armour selection and image-derived map logic.
const hd=Object.create(FPSGame.prototype);
assert.equal(hd.armourSkinKey({boss:true,tier:1},10),'titan');
assert.equal(hd.armourSkinKey({boss:true,tier:2},20),null);
assert.equal(hd.armourSkinKey({boss:true,tier:3},30),'aegis');
assert.equal(hd.armourSkinKey({boss:true,tier:4},40),'reaper');
assert.equal(hd.armourSkinKey({boss:true,tier:5},50),'omega');
assert.equal(hd.armourSkinKey({boss:true,tier:6},61),'annihilator');
assert.equal(hd.armourSkinKey({boss:false,tier:4},40),'reaper');
assert.equal(hd.armourSkinKey({boss:false},61),'siegeGuard');
assert.equal(hd.armourSkinKey({boss:false},1),'robot');
assert.deepEqual(hd.armourPixel(180,180,180,'titan').emission,[0,0,0]);
assert.deepEqual(hd.armourPixel(255,70,10,'robot').emission,[0,0,0]);
assert(hd.armourPixel(255,145,10,'titan').emission[0]>100);
assert(hd.armourPixel(10,230,255,'aegis').emission[2]>100);
assert(hd.armourPixel(255,15,10,'annihilator').emission[0]>100);
assert.deepEqual(hd.armourPixel(70,10,10,'reaper').emission,[0,0,0]);
for(const file of ['file_0000000035b881f48aca744d181c1230.png','file_00000000cee881f4a574537ff219299c.png','file_000000009eec8243a850a3ecfc007e1d.png','file_00000000c71081f4bcc52a4cab8a2dc6.png','file_00000000f2a48210a028654056390832.png','file_00000000f1e481f489a05126b84a2149.png','file_00000000700c81f4b51a88671cc62add.png'])assert(script.includes(file));
const hdMaps={map:{},bumpMap:{},roughnessMap:{},emissiveMap:{}};
const hg=Object.create(ArtGame.prototype);
hg.surfaceLibrary={armor:{map:fakeMap},elite:{map:fakeMap}};
const makeColor=(hex)=>({hex,clone(){return makeColor(this.hex)},setHex(v){this.hex=v;return this},copy(v){this.hex=v.hex;return this},lerp(){return this}});
const skinBot=new ArtNode(),skinMeshMat=new ArtMaterial({color:0x333333});
skinBot.userData={spec:{boss:true,tier:4},armor:skinMeshMat};
skinMeshMat.isMeshStandardMaterial=true;skinMeshMat.color=makeColor(0x333333);skinMeshMat.emissive=makeColor(0);skinMeshMat.map=fakeMap;
const customMat=new ArtMaterial({color:0xffffff});customMat.isMeshStandardMaterial=true;customMat.map={custom:true};
const geom=new ArtGeo();geom.attributes.uv={};
skinBot.add(new ArtMesh(geom,skinMeshMat),new ArtMesh(geom,customMat));
hg.applyArmourSkin(skinBot,{...hdMaps,ready:true,key:'reaper'});
assert.equal(skinMeshMat.map,hdMaps.map);assert.equal(skinMeshMat.emissiveMap,hdMaps.emissiveMap);assert.equal(skinMeshMat.bumpMap,hdMaps.bumpMap);assert.equal(skinMeshMat.color.hex,0xffffff);assert.equal(skinMeshMat.userData.hdArmour,'reaper');assert(customMat.map.custom);
console.log('HD armour selection, colour masks and custom skin preservation passed.');

const anatomy=Object.create(ArtGame.prototype);
for(const role of ['chest','helmet','thigh','shin','upperArm','forearm','boot','shoulder','pelvis']){
 const g=anatomy.sculptArmourGeometry(.5,.8,.4,role,4),p=g.attributes.position.array,u=g.attributes.uv.array,idx=g.index;
 const n=p.length/3;assert(n>60);assert.equal(u.length,n*2);assert(idx.every(i=>Number.isInteger(i)&&i>=0&&i<n));
 assert(p.every(Number.isFinite));assert(u.every(v=>v>=0&&v<=1));
 for(let i=0;i<p.length;i+=3)assert(Math.abs(p[i])<=.250001&&Math.abs(p[i+1])<=.400001&&Math.abs(p[i+2])<=.200001);
 const sides=role==='chest'||role==='helmet'?40:24;
 for(let j=0;j<anatomy.anatomyProfile(role,4).length;j++){
 const a=j*(sides+1),b=a+sides;assert(Math.hypot(...p.slice(a*3,a*3+3).map((v,k)=>v-p[b*3+k]))<1e-8);assert.equal(u[a*2],0);assert.equal(u[b*2],1);}
 const A=p.slice(idx[0]*3,idx[0]*3+3),B=p.slice(idx[1]*3,idx[1]*3+3),C=p.slice(idx[2]*3,idx[2]*3+3),ab=B.map((v,i)=>v-A[i]),ac=C.map((v,i)=>v-A[i]);
 assert((ab[1]*ac[2]-ab[2]*ac[1])*A[0]+(ab[0]*ac[1]-ab[1]*ac[0])*A[2]>0);
 assert(anatomy.armourUV(.5,.5,role).every(v=>v>=0&&v<=1));
}
assert(JSON.stringify(anatomy.armourRegion('chest'))!==JSON.stringify(anatomy.armourRegion('helmet')));
assert(JSON.stringify(anatomy.armourRegion('thigh',-1))!==JSON.stringify(anatomy.armourRegion('thigh',1)));
const atlasPoints=[[0,0],[1,1]],atlasGeo={attributes:{uv:{count:2,getX(i){return atlasPoints[i][0]},getY(i){return atlasPoints[i][1]},setXY(i,x,y){atlasPoints[i]=[x,y]}}}};
anatomy.mapAnatomyUV(atlasGeo,'helmet');assert.deepEqual(atlasPoints[0],[.34,.53]);assert.deepEqual(atlasPoints[1],[.66,.94]);anatomy.mapAnatomyUV(atlasGeo,'helmet');assert.deepEqual(atlasPoints[1],[.66,.94]);
console.log('Anatomical shell topology, outward winding, atlas crop and seam checks passed.');

const rp=anatomy.reaperProportions();
assert((rp.headCenter+rp.headHeight/2)/rp.headHeight>7.5);
assert(rp.hip>(rp.headCenter+rp.headHeight/2)*.5);
assert(rp.waist<rp.chest*.6);assert(rp.pelvis>rp.waist);
assert(anatomy.anatomyProfile('helmet',4)[0][1]<anatomy.anatomyProfile('helmet')[0][1]);
const cloak=anatomy.reaperCapeData(1,0,0),movingCloak=anatomy.reaperCapeData(1,1,1);
assert.equal(cloak.positions.length/3,91);assert.equal(cloak.indices.length,432);
assert(cloak.indices.every(i=>i>=0&&i<91));assert(cloak.positions.every(Number.isFinite));
assert(JSON.stringify(cloak.positions)!==JSON.stringify(movingCloak.positions));
console.log('Reaper anatomical proportions and cloak topology passed.');

const reaperRoot=new ArtNode(),reaperRig=new ArtNode();reaperRoot.add(reaperRig);
const pivotR=(parent)=>{const n=new ArtNode();parent.add(n);return n;};
const rd={spec:ag.bossSpec(50),rig:reaperRig,torso:pivotR(reaperRig),legs:[pivotR(reaperRig),pivotR(reaperRig)],armor:new ArtMaterial({color:0x222222}),phase:1,stride:.5};
rd.head=pivotR(rd.torso);rd.arms=[pivotR(rd.torso),pivotR(rd.torso)];rd.knees=rd.legs.map(pivotR);
rd.gunGroup=pivotR(rd.torso);rd.secondBlade=pivotR(rd.torso);rd.muzzle=pivotR(rd.gunGroup);rd.flash=new ArtMesh(new ArtGeo(),new ArtMaterial());rd.muzzle.add(rd.flash);reaperRoot.userData=rd;
const oldShell=new ArtMesh(new ArtGeo(),rd.armor);rd.torso.add(oldShell);
ag.buildReaperAnatomy(reaperRoot);ag.refineBossVisuals(reaperRoot);
assert(rd.reaperAnatomy);assert(oldShell.geometry.disposed);assert(!rd.armor.disposed);
assert.equal(rd.gunGroup.parent.parent,rd.reaperElbows[1]);assert.equal(rd.secondBlade.parent.parent,rd.reaperElbows[0]);assert.equal(rd.muzzle.parent,rd.gunGroup);
assert.equal(rd.artPivots.filter(p=>p.kind==='reaperCloth').length,7);
ag.animateDuelBlade(rd,rd.gunGroup,1);assert.equal(rd.gunGroup.position.y,-.052);assert(rd.arms[1].rotation.z>0);
rd.saberGuard=1;ag.animateDuelBlade(rd,rd.secondBlade,-1);assert.equal(rd.secondBlade.position.y,-.052);
console.log('Reaper rig assembly, weapon reparenting and idle/guard pose checks passed.');

// Imported body palette and loader fallback (no external loader in the logic test).
const imported=Object.create(FPSGame.prototype);
const front=imported.reaperBodyColour(1.3,0,0,1),back=imported.reaperBodyColour(1.3,0,0,-1),jointColour=imported.reaperBodyColour(.53,0,0,1);
assert.equal(front.length,3);assert(front.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
assert(front[0]>back[0]);assert(front[2]>front[0]);assert(jointColour[0]<front[0]);
assert.equal(imported.installReaperModel({userData:{reaperAnatomy:true}}),false);
imported.requestReaperModel({userData:{reaperAnatomy:true}});assert(!imported.reaperModelLoading);
assert(script.includes("new THREE.GLTFLoader().load('reaper-base.glb'"));
assert(script.includes('body.bind(new THREE.Skeleton(bones,'));
assert(script.includes('o.material===d.reaperCapeMaterial||'));
console.log('Imported humanoid palette, loader fallback and integration wiring passed.');

const reaperMat=ag.makeReaperBodyMaterial({});assert.equal(reaperMat.skinning,true);assert.equal(reaperMat.vertexColors,true);assert(reaperMat.envMapIntensity<.5);
assert(front.every(v=>v<.035));
const idle=ag.reaperGait(0,0),stepA=ag.reaperGait(Math.PI/2,1),stepB=ag.reaperGait(3*Math.PI/2,1),jump=ag.reaperGait(0,1,true);
assert(idle.knees.every(v=>v>0));assert(stepA.hips[0]>stepA.hips[1]);assert(stepB.hips[0]<stepB.hips[1]);assert(stepA.knees[1]>stepA.knees[0]);assert(stepB.knees[0]>stepB.knees[1]);assert(jump.knees.every(v=>v>.5));
assert(script.includes('material=this.makeReaperBodyMaterial(d)'));
console.log('Reaper r128 skinning, black palette and alternating gait checks passed.');

const suit=ag.reaperArmourSurface(.12,1.35,.10,0,0,1),unarmoured=ag.reaperArmourSurface(.05,1.08,-.10,0,0,-1);
assert(suit.plate>unarmoured.plate);assert(suit.relief>unarmoured.relief);assert(suit.relief<=.006);assert(suit.colour.every(v=>v>=0&&v<.14));assert(suit.colour[2]>suit.colour[0]);
assert(Math.abs(ag.reaperGroundOffset(.105,false)+.1)<1e-9);
assert.equal(ag.reaperGroundOffset(-.4,false),.2);assert.equal(ag.reaperGroundOffset(.3,true),0);assert.equal(ag.reaperGroundOffset(Infinity,false),0);
assert(script.includes('data.body.boneTransform(i,v)'));assert(script.includes("'foot_'+q,'ball_'+q"));
console.log('Reaper anatomical armour and grounded sole correction passed.');

const slow=ag.reaperMotionProfile(1.2),fast=ag.reaperMotionProfile(9),stop=ag.reaperMotionProfile(0);
assert.equal(stop.state,'idle');assert.equal(slow.state,'walk');assert.equal(fast.state,'run');assert(fast.step>slow.step);assert(fast.cadence>slow.cadence);assert(fast.cadence<=4.5);
const shortGait=ag.reaperGait(Math.PI/2,1,false,false,0),longGait=ag.reaperGait(Math.PI/2,1,false,false,1);
assert(longGait.hips[0]>shortGait.hips[0]);assert(longGait.knees[1]>shortGait.knees[1]);assert(longGait.lean<shortGait.lean);
const mover={position:{x:0,z:0},rotation:{y:0},userData:{spec:{height:2.35},phase:0}};
ag.updateReaperMotion(mover,.016,false);
for(let i=0;i<120;i++){mover.position.z-=.016*1.2;ag.updateReaperMotion(mover,.016,true);}
assert(Math.abs(mover.userData.reaperMotion.speed-1.2)<.01);assert(mover.userData.reaperMotion.phase>0);
const stoppedPhase=mover.userData.reaperMotion.phase;
for(let i=0;i<120;i++)ag.updateReaperMotion(mover,.016,false);
assert.equal(mover.userData.reaperMotion.phase,stoppedPhase);assert(mover.userData.stride<.001);
let clothState;for(let i=0;i<120;i++)clothState=ag.reaperClothStep(clothState,1/60,2,-10,1,0);
assert(clothState.back[11]>.7);assert(clothState.side[11]<-.1);
const flowing=ag.reaperCapeData(1,0,0,clothState);assert.equal(flowing.positions.length/3,91);assert(flowing.positions.every(Number.isFinite));
assert(flowing.positions[90*3+2]>.7);
for(let i=0;i<240;i++)clothState=ag.reaperClothStep(clothState,1/60,0,0,0,0);
assert(Math.abs(clothState.back[11]-.13)<.01);assert(Math.abs(clothState.side[11])<.01);
for(let i=0;i<80;i++){clothState=ag.reaperClothStep(clothState,.2,100,-100,100,-100);assert(clothState.back.every(v=>Number.isFinite(v)&&v>=.045&&v<=1.2));assert(clothState.side.every(v=>Math.abs(v)<=.65));}
console.log('Speed-driven Reaper gait, stopping and spring cape stability passed.');

const guardTime=mover.userData.reaperMotion.clock;ag.updateReaperMotion(mover,.1,false);assert(mover.userData.reaperMotion.clock>guardTime);assert.equal(mover.userData.reaperMotion.phase,stoppedPhase);assert(script.includes('d.knees[i].rotation.x=-gait.knees[i]'));
console.log('Independent guard clock and anatomical knee bend passed.');

const effects=Object.create(FPSGame.prototype);
const bounds={min:{x:1,y:0,z:2},max:{x:4,y:5,z:6}};
assert.deepEqual(effects.impactFace({x:.8,y:2,z:4},bounds,.2),{axis:'x',sign:-1});
assert.deepEqual(effects.impactFace({x:2,y:5.1,z:4},bounds,.1),{axis:'y',sign:1});
assert.deepEqual(effects.impactFace({x:2,y:2,z:6},bounds),{axis:'z',sign:1});
assert(effects.roadSurface(0,18)>effects.roadSurface(20,20));
assert(effects.roadSurface(56,20)>effects.roadSurface(20,20));
const palettes=Array.from({length:7},(_,i)=>effects.cinematicLighting(i));
assert.equal(new Set(palettes.map(p=>p.key)).size,7);
assert(palettes.every(p=>p.fill>0&&p.power>0&&p.near<p.far));
assert(palettes[4].rim!==palettes[4].key);assert(palettes[6].far<palettes[0].far);
assert(script.includes('this.scorchBatches=[]'));assert(script.includes('batch.mesh.setMatrixAt(batch.mesh.count++,o.matrix)'));
assert(script.includes('this.impactAtmosphere(hit,large?1.05:.19'));assert(script.includes('this.cinematicGrenade(point,radius)'));
console.log('Persistent surface effect wiring, expanded face selection and seven lighting palettes passed.');

const terrain=Object.create(FPSGame.prototype);terrain.collisionBoxes=[];
const floorHit=terrain.terrainTrace(new V(20,2,20),new V(0,-1,0),3);
assert(floorHit.ground);assert(Math.abs(floorHit.point.y-.012)<1e-6);
assert.equal(terrain.terrainTrace(new V(20,2,20),new V(0,1,0),3),null);
terrain.collisionBoxes=[{min:new V(19,1,19),max:new V(21,1.5,21)}];
assert(terrain.terrainTrace(new V(20,2,20),new V(0,-1,0),3).solid);
// Exercise actual batching behaviour with lightweight stand-ins for the GPU classes.
class DecalTransform{constructor(){this.position=new V();this.quaternion={setFromUnitVectors(){}};this.scale=new V();this.matrix={};}rotateZ(){}updateMatrix(){}}
class DecalBatch{constructor(g,m,cap){this.geometry=g;this.material=m;this.count=cap;this.instanceMatrix={};this.userData={};}setMatrixAt(i,m){this.last=i;}traverse(fn){fn(this);}}
const FXGame=new Function('window','document','THREE',script+'\nreturn FPSGame;')({addEventListener(){}},{},{Vector3:V,Object3D:DecalTransform,MeshBasicMaterial:ArtMaterial,PlaneGeometry:ArtGeo,InstancedMesh:DecalBatch});
const fx=Object.create(FXGame.prototype);Object.assign(fx,{renderer:{},combatTextures:{soot:{}},scorchBatches:[],scene:{add(){},remove(){}},collisionBoxes:[],solidObjects:[],activeTheme:4});
for(let i=0;i<1025;i++)fx.addScorch({point:new V(20,0,20),ground:true},.25);
assert.equal(fx.scorchBatches.length,3);assert.equal(fx.scorchBatches.reduce((n,b)=>n+b.mesh.count,0),1025);
fx.updateCombatAtmosphere(100);assert.equal(fx.scorchBatches.reduce((n,b)=>n+b.mesh.count,0),1025);
const wall={min:new V(3,0,3),max:new V(5,4,5)},wallObject={};
fx.collisionBoxes=[wall];fx.solidObjects=[wallObject];fx.themeObjects=[wallObject];
fx.addScorch({point:new V(3,2,4),solid:true,box:wall},.2);
assert.equal(fx.scorchBatches.at(-1).theme,4);
fx.resetCombatMarks();assert.equal(fx.scorchBatches.length,0);
console.log('Ground ray, nearest cover, persistent decal batching and explicit run reset passed.');

const city=Object.create(FPSGame.prototype);
assert.equal(city.cityDecay(0),0);assert.equal(city.cityDecay(61),1);
for(let i=1;i<=61;i++){assert(city.cityDecay(i)>city.cityDecay(i-1));assert(city.skyPalette(i).top.every(v=>v>=0&&v<=255));}
assert(city.cityEvolution(0).green>city.cityEvolution(40).green);assert(city.cityEvolution(35).neon>city.cityEvolution(1).neon);assert.equal(city.cityEvolution(61).crimson,1);
assert(city.skyPalette(61).horizon[0]>city.skyPalette(61).horizon[2]*3);assert(city.openingLight(0).fill>city.openingLight(9).fill);
assert.equal(city.skyNoise(3.2,8.7,5),city.skyNoise(3.2,8.7,5));assert(city.skyNoise(3.2,8.7,5)>=0&&city.skyNoise(3.2,8.7,5)<=1);
let spawned=0;city.peacefulOpening=7;city.gameState={wave:1};city.applyCampaignTheme=()=>{};city.spawnModeWave=()=>spawned++;city.showOpeningMessage=()=>{};
assert(city.updatePeacefulOpening(6));assert.equal(spawned,0);assert(city.updatePeacefulOpening(1));assert.equal(spawned,1);assert.equal(city.updatePeacefulOpening(1),false);assert.equal(spawned,1);
console.log('Solaris opening, progressive city decay and cloud palette tests passed.');

assert(script.includes("geo.setAttribute('uv2',uv.clone())"));
assert(script.includes("a.batches.trees.visible=p.green>.08"));
assert(script.includes("this.captureCityMaterials()"));
assert(script.includes("this.ground.material.aoMap=this.surfaceLibrary.floor.aoMap"));
assert(script.includes("cv.width=4096;cv.height=2048"));
assert(script.includes("this.cityArchitecture.batches[kind]=batch"));
console.log('Instanced architecture, vegetation decay and UV occlusion wiring passed.');

assert.equal(g.bossSpec(40).tier,7);assert(g.bossSpec(40).spider);assert.equal(g.bossSpec(50).tier,4);assert.equal(g.bossSpec(60).tier,5);assert.equal(g.bossSpec(61).tier,6);assert.equal(g.chooseEnemyType(0,31),'spider');assert.equal(g.themeIndex(40),7);assert.equal(g.themeIndex(60),5);assert(g.spiderLegPose(-1,0,0,1).y>g.spiderLegPose(1,0,0,1).y);assert(g.spiderLegPose(1,0,Math.PI,1).y>g.spiderLegPose(-1,0,Math.PI,1).y);assert(script.includes("d.spec.boss?30:9"));assert(script.includes("aura-voice-pack-01.zip"));console.log('New campaign mapping, spider alternating gait and Nova wiring passed.');

const aura=Object.create(FPSGame.prototype);
assert.equal(aura.auraLine('boss_40')[0],'spider_intro');assert.equal(aura.auraLine('boss_50')[0],'reaper_intro');assert.equal(aura.auraLine('boss_60')[0],'omega_intro');assert.equal(aura.auraLine('boss_61')[0],'final_boss');
assert.equal(aura.auraLine('invasion')[0],'first_contact');assert.equal(aura.auraLine('boss_down')[0],'boss_defeated');assert.equal(aura.auraLine('reaper_throw')[0],'reaper_throw');
const voiceState={elapsed:100,last:90,criticalLast:-Infinity,seen:{}};
assert(!aura.auraCanSpeak(voiceState,'surrounded'));assert(aura.auraCanSpeak(voiceState,'spider_leap'));assert(aura.auraCanSpeak(voiceState,'boss_40',true));
voiceState.seen.spider_leap=95;assert(!aura.auraCanSpeak(voiceState,'spider_leap'));voiceState.seen.intro=0;assert(!aura.auraCanSpeak(voiceState,'intro',true));
voiceState.elapsed=150;assert(aura.auraCanSpeak(voiceState,'surrounded'));
assert(script.includes("this.peacefulOpening=peaceful?23:0"));assert(script.includes("new DecompressionStream('deflate-raw')"));assert(script.includes("startsWith('unclassified_')"));
console.log('AURA event mapping, warning throttling, intro timing and archive loading wiring passed.');

// Voice readiness and archive paths: the unknown third recording is quarantined.
assert(script.includes('this.waitForAuraStart()'));
assert(script.includes("['aura-voice-pack-01.zip','aura-voice-pack-02.zip','aura-voice-pack-03.zip','aura-voice-pack-04.zip']"));
assert(script.includes("key==='wave'"));
assert(script.includes("audio.onloadedmetadata"));
assert(script.includes("this.updateAssistant(dt);this.updateWeakPointChallenge(dt)"));
assert(script.includes('this.auraStartPending=false'));
console.log('AURA mobile readiness, quiet wave transitions and playback metadata wiring passed.');

// Campaign completion is monotonic, blocks the completed tier too, and never seals practice.
const seal=Object.create(FPSGame.prototype);seal.campaignFloor=0;
assert(seal.campaignDifficultyAllowed('easy'));assert.equal(seal.advanceCampaignDifficulty('easy'),1);assert(!seal.campaignDifficultyAllowed('easy'));assert(seal.campaignDifficultyAllowed('normal'));assert.equal(seal.advanceCampaignDifficulty('hard'),3);assert(!seal.campaignDifficultyAllowed('hard'));assert(seal.campaignDifficultyAllowed('expert'));assert.equal(seal.advanceCampaignDifficulty('easy'),3);assert.equal(seal.advanceCampaignDifficulty('expert'),4);assert(!seal.campaignDifficultyAllowed('expert'));assert(!seal.campaignDifficultyAllowed('easy',true));
assert.equal(aura.auraLine('twist')[0],'unclassified_02_20_12');assert.equal(aura.auraCorruption(22),0);assert.equal(aura.auraCorruption(28),1);assert(aura.auraCorruption(25)>0);assert.equal(aura.auraEnvelope(false,0),0);assert(aura.auraEnvelope(false,.2)>.8);assert.equal(aura.auraEnvelope(true,100),0);
assert(script.includes('this.beginAuraFinale()'));assert(script.includes('this.updateAuraHologram(delta)'));assert(script.includes('this.hideAuraHologram();this.applyCampaignTheme'));console.log('Campaign seals, recorded facial envelope, corruption and ending wiring passed.');

// Every tier is scaled, including fixed boss damage, escort pressure and shields.
const bal=Object.create(FPSGame.prototype);bal.gameState={wave:61};bal.hero={};bal.difficulty={health:65,enemies:3,growth:1};bal.difficultyKey='easy';
assert.equal(bal.encounterPopulation(1),3);assert.equal(bal.encounterPopulation(60),3);assert.equal(bal.encounterPopulation(61),6);assert.equal(bal.encounterPopulation(59),12);assert.equal(bal.enemyMaxHealth(bal.bossSpec(61),61),3705);assert.equal(bal.damageReceived(30),18);assert.equal(bal.damageReceived(1),1);assert.equal(bal.shieldWindow(6,false),10.5);assert(Math.abs(bal.shieldWindow(6,true)-1.925)<1e-6);
let eRef={userData:{}};let n=0;for(let i=0;i<100;i++)if(bal.sithReturnShot(eRef))n++;assert.equal(n,20);
bal.escortRespawns=[];bal.livingBoss=()=>({});bal.queueEscort({userData:{escortSlot:0}});assert.equal(bal.escortRespawns.length,0);
bal.gameState={health:50,isPlaying:true};bal.updateUI=()=>{};bal.updateEasyRecovery(5);assert.equal(bal.gameState.health,50);bal.updateEasyRecovery(1);assert.equal(bal.gameState.health,53);bal.updateEasyRecovery(10);assert.equal(bal.gameState.health,75);
bal.difficultyKey='expert';bal.difficulty={health:175,enemies:10,growth:3};assert.equal(bal.encounterPopulation(1),10);assert.equal(bal.encounterPopulation(61),24);assert.equal(bal.enemyMaxHealth(bal.bossSpec(61),61),18620);assert.equal(bal.damageReceived(30),35);assert(bal.shieldWindow(6,false)<7);assert(bal.shieldWindow(6,true)>3.5);assert.equal(bal.bossBalance().tempo,1.3);bal.queueEscort({userData:{escortSlot:0}});assert.equal(bal.escortRespawns.length,1);
for(const w of BOSS_WAVES){bal.difficultyKey='easy';bal.difficulty.health=65;const low=bal.enemyMaxHealth(bal.bossSpec(w),w);bal.difficultyKey='expert';bal.difficulty.health=175;const high=bal.enemyMaxHealth(bal.bossSpec(w),w);assert(high>low*4);}
console.log('All seven difficulty-scaled bosses, fixed damage, Easy recovery, escort counts and shield timing passed.');

const sfx=Object.create(FPSGame.prototype);assert.equal(sfx.combatSoundProfile('unknown'),null);assert(sfx.combatSoundProfile('explosion')[0]>sfx.combatSoundProfile('gun')[0]);assert(sfx.combatSoundProfile('saber')[2]>sfx.combatSoundProfile('saber')[1]);sfx.combatSound('gun');sfx.updateCinematicFx(1);sfx.clearCinematicFx();assert.equal(sfx.cinematicSprites.length,0);assert(script.includes('list.length>=128'));assert(script.includes('this.combatAudioVoices||0)>=14'));assert(script.includes('combatSoundToggle'));console.log('Combat audio profiles, silent fallback and bounded FX wiring passed.');

const score=Object.create(FPSGame.prototype);assert.equal(score.musicScene(1,true),'solaris');assert.equal(score.musicScene(20,false,null,true),'siege');assert.equal(score.musicScene(35),'nightfall');assert.equal(score.musicScene(61),'crimson');assert.equal(score.musicScene(61,false,22),'aftermath');assert.equal(score.musicScene(61,false,23),'reveal');assert(score.musicProfile('crimson').bpm>score.musicProfile('solaris').bpm);assert(score.musicProfile('crimson').drums>score.musicProfile('solaris').drums);assert.equal(score.musicProfile('aftermath').drums,0);for(const k of ['solaris','awakening','nightfall','siege','crimson','aftermath','reveal']){const p=score.musicProfile(k);assert.equal(p.chords.length,4);assert(p.chords.every(c=>c.length===4));assert.equal(p.motif.length,8);}score.updateMusic();assert(script.includes('musicNotes.size>=48'));assert(script.includes('this.musicLevel*duck*.45'));console.log('Original adaptive soundtrack profiles, transitions and voice ducking wiring passed.');

const finale=Object.create(FPSGame.prototype);assert(finale.finalBossRevealEligible(true,61));assert(!finale.finalBossRevealEligible(false,61));assert(!finale.finalBossRevealEligible(true,60));assert.equal(finale.finaleAudioPath(),'audio/aura/finale.mp3?v=4.7');finale.campaignFloor=0;assert(finale.campaignDifficultyAllowed('easy',true));finale.advanceCampaignDifficulty('easy');assert(!finale.campaignDifficultyAllowed('easy',true));assert(!finale.campaignDifficultyAllowed('easy',false));assert(finale.campaignDifficultyAllowed('normal',true));assert(finale.campaignDifficultyAllowed('normal',false));assert(script.includes('this.lastCampaignVictory=!this.rlActive&&this.finalBossRevealEligible'));assert(script.includes("f.status==='ended'"));assert(script.includes('Browser blocked playback. Tap to hear AURA.'));assert(html.includes('REPLAY ENDING'));console.log('Shared final boss reveal, global difficulty seals and direct audio recovery wiring passed.');

const death=Object.create(FPSGame.prototype);for(let w=1;w<=61;w++)assert.equal(death.defeatVoice(w),BOSS_WAVES.includes(w)?'defeat_boss':'defeat_standard');assert.equal(death.auraLine('defeat_standard')[1],'Good night, Commander.');assert.equal(death.auraLine('defeat_boss')[1],'Well, you tried.');assert(script.includes('!victory&&this.gameState.health<=0'));console.log('All 61 defeat voice mappings and genuine death gating passed.');

const atlasRoles=anatomy.reaperAtlasRoles(),atlasRegions=atlasRoles.map(role=>anatomy.reaperAtlasRegion(role));assert.equal(atlasRoles.length,16);assert.equal(new Set(atlasRegions.map(JSON.stringify)).size,16);for(const role of atlasRoles){const r=anatomy.reaperAtlasRegion(role);for(const [u,v] of [[0,0],[1,1],[.5,.5]]){const p=anatomy.armourUV(u,v,role,1,'reaper');assert(p[0]>=r[0]&&p[0]<=r[2]&&p[1]>=r[1]&&p[1]<=r[3]);}}assert.deepEqual(anatomy.bloomDimensions(1000,600),{width:360,height:216});assert.deepEqual(anatomy.bloomDimensions(1,1),{width:1,height:1});console.log('Reaper PBR atlas region mapping and bloom render dimensions passed.');

for(const layer of [0,1]){const r=anatomy.reaperPauldronGeometry(1,layer),l=anatomy.reaperPauldronGeometry(-1,layer),p=r.attributes.position.array,q=l.attributes.position.array,u=r.attributes.uv.array;assert.equal(p.length,q.length);assert(p.length>500);assert(r.index.every(i=>Number.isInteger(i)&&i>=0&&i<p.length/3));assert(u.every(v=>v>=0&&v<=1));for(let i=0;i<p.length;i+=3){assert(Math.abs(p[i]+q[i])<1e-8&&p[i+1]===q[i+1]&&p[i+2]===q[i+2]);}let volume=0;for(let i=0;i<r.index.length;i+=3){const [a,b,c]=r.index.slice(i,i+3).map(j=>p.slice(j*3,j*3+3));volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}assert(volume>0);}for(const arm of rd.arms)assert.equal(arm.children.filter(o=>o.userData.reaperPauldron).length,1);console.log('Mirrored layered Reaper pauldrons, winding, UV bounds and attachment checks passed.');

for(const side of [-1,1]){const g=anatomy.reaperVisorGeometry(side),p=g.attributes.position.array;assert.equal(p.length,12);assert(p[7]>p[1]);assert(Math.abs(p[6])>Math.abs(p[0]));const [a,b,c]=g.index.slice(0,3).map(i=>p.slice(i*3,i*3+3));assert((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0);}assert.equal(rd.head.children.filter(o=>o.userData.reaperVisor).length,2);assert(script.includes("role==='helmet'?[]:"));console.log('Angry tapered visor, front-facing normals, single shoulder plates and no duplicate helmet emission passed.');

const compact=anatomy.reaperPauldronGeometry(1,0).attributes.position.array;let minX=Infinity,maxX=-Infinity,maxY=-Infinity;for(let i=0;i<compact.length;i+=3){minX=Math.min(minX,compact[i]);maxX=Math.max(maxX,compact[i]);maxY=Math.max(maxY,compact[i+1]);}assert(maxX-minX<.23);assert(maxY<.10);assert(anatomy.reaperArmBone({name:'finger_01',parent:{name:'hand_l'}}));assert(!anatomy.reaperArmBone({name:'clavicle_l',parent:{name:'spine_03'}}));const mockPos={getY:i=>[1.45,1.45,1.45,1.65,1.65,1.65][i],getX:i=>[.45,.55,.60,.01,.02,.03][i]};assert(!anatomy.reaperKeepBodyTriangle(mockPos,[1,1,1,0,0,0],0,1,2));assert(anatomy.reaperKeepBodyTriangle(mockPos,[0,0,0,0,0,0],0,1,2));assert(!anatomy.reaperKeepBodyTriangle(mockPos,[0,0,0,0,0,0],3,4,5));for(const blade of [rd.gunGroup,rd.secondBlade]){blade.visible=false;const wrist=blade.parent,elbow=wrist.parent,arm=elbow.parent;for(const node of [wrist,elbow,arm]){const limbs=node.children.filter(o=>o.userData.reaperLimb);assert(limbs.length>=2);assert(limbs.every(o=>o.visible&&!o.frustumCulled));}blade.visible=true;}console.log('Compact fitted pauldrons, arm skin filtering and visible hands during saber throws passed.');

const panels=anatomy.reaperMantlePanels();assert.equal(panels.length,7);for(const p of panels){const a=anatomy.reaperCapeData(p.side,0,0,null,p.kind),b=anatomy.reaperCapeData(p.side,0,0,clothState,p.kind);assert.equal(a.positions.length,273);assert(a.positions.every(Number.isFinite)&&b.positions.every(Number.isFinite));assert(a.indices.every(i=>i>=0&&i<91));const widthAt=j=>Math.abs(a.positions[(j*7+6)*3]-a.positions[j*7*3]);assert(widthAt(12)<widthAt(6));if(p.kind==='tabard'){for(let i=2;i<b.positions.length;i+=3)assert(b.positions[i]<=-.148);}if(p.kind==='rear'){for(let i=2;i<b.positions.length;i+=3)assert(b.positions[i]>=.145);}}assert.equal(rd.artPivots.filter(p=>p.panel==='ribbon').length,2);assert.equal(rd.artPivots.filter(p=>p.panel==='tabard').length,1);console.log('Seven independent tapered mantle panels, front/back placement and motion topology passed.');

const profile=Array.from({length:101},(_,i)=>anatomy.saberGlowProfile(i/100));assert(profile[0]>1);assert.equal(profile[100],0);assert.equal(anatomy.saberGlowProfile(2),0);assert(profile.every((v,i)=>Number.isFinite(v)&&v>=0&&(i===0||v<=profile[i-1])));const mockSaberParent=new ArtNode();ag.addSaberEnergy(mockSaberParent,0xff1744,1.2,.027,0,0,-.88,Math.PI/2);assert.equal(mockSaberParent.children.length,3);assert(mockSaberParent.children.every(o=>o.userData.saberEnergy));assert(Math.abs(mockSaberParent.children[1].position.z-(-.88-.573))<1e-9);assert(Math.abs(mockSaberParent.children[2].position.z-(-.88+.573))<1e-9);assert(script.includes('float energy=(.80*exp(-22.*d*d)+.34*exp(-5.8*d*d))*edge;'));assert(script.includes('glow.userData.saberHalo=true'));console.log('Continuous monotone saber glow profile, rounded depth-tested core and shared shader wiring passed.');

const omegaRoot=new ArtNode(),omegaRig=new ArtNode();omegaRoot.add(omegaRig);const od={spec:ag.bossSpec(60),rig:omegaRig,torso:pivotR(omegaRig),legs:[pivotR(omegaRig),pivotR(omegaRig)],armor:new ArtMaterial({color:0x34435d}),phase:1,stride:.5};od.head=pivotR(od.torso);od.arms=[pivotR(od.torso),pivotR(od.torso)];od.knees=od.legs.map(pivotR);od.gunGroup=pivotR(od.torso);od.secondBlade=pivotR(od.torso);od.muzzle=pivotR(od.gunGroup);od.machineArm=pivotR(pivotR(od.torso));od.hookArm=pivotR(pivotR(od.torso));od.machineMuzzle=pivotR(od.machineArm);od.hookMuzzle=pivotR(od.hookArm);omegaRoot.userData=od;ag.buildOmegaAnatomy(omegaRoot);ag.refineBossVisuals(omegaRoot);assert(od.omegaAnatomy);assert.equal(od.spec.width,7.65);assert.equal(od.spec.height,9.15);assert.equal(od.omegaLowerArms.length,2);assert.equal(od.artPivots.filter(p=>p.kind==='halo').length,3);assert.equal(od.gunGroup.parent.parent,od.reaperElbows[1]);assert.equal(od.secondBlade.parent.parent,od.reaperElbows[0]);assert.equal(od.machineMuzzle.parent,od.machineArm);assert.equal(od.hookMuzzle.parent,od.hookArm);assert.equal(od.machineArm.parent.parent,od.omegaLowerArms[1].elbow);assert.equal(od.hookArm.parent.parent,od.omegaLowerArms[0].elbow);console.log('Colossal Omega human-proportion rig, four independent weapons, three halos and preserved muzzles passed.');

assert.equal(od.torso.children.filter(o=>o.userData.omegaCuirass).length,1);assert.equal(od.gunGroup.children.filter(o=>o.isMesh).length,4);assert.equal(od.secondBlade.children.filter(o=>o.userData.saberEnergy).length,3);assert.equal(od.muzzle.position.z,-.72);assert.equal(od.machineMuzzle.position.z,-.61);assert.equal(od.hookMuzzle.position.z,-.43);assert(od.omegaLowerArms.every(a=>Math.abs(a.arm.position.x)===.35));console.log('Omega unified cuirass, compact weapons, golden saber and muzzle alignment passed.');

assert.equal(od.omegaCore.userData.bossPart,'core');assert.equal(od.omegaCoreMuzzle.parent,od.torso);assert.equal(od.omegaLowerArms.length+od.arms.length,4);const coreTarget={userData:{spec:ag.bossSpec(60),health:3500}};g.hero={rage:0,berserk:0};g.damageEnemy(coreTarget,100,false,'body');assert.equal(coreTarget.userData.health,3400);g.damageEnemy(coreTarget,100,false,'core');assert.equal(coreTarget.userData.health,3100);const coreShots=[];const coreGame=Object.create(anatomy);coreGame.enemyShoot=(e,w,m)=>coreShots.push([w,m]);od.health=od.maxHealth=3500;od.omegaCoreClock=.2;coreGame.updateOmegaCore(omegaRoot,.2);assert.equal(od.omegaCoreCharge,1.1);assert.equal(coreShots.length,0);coreGame.updateOmegaCore(omegaRoot,.5);assert.equal(coreShots.length,0);coreGame.updateOmegaCore(omegaRoot,.7);assert.equal(coreShots.length,1);assert.equal(coreShots[0][0],'blaster');assert.equal(coreShots[0][1],od.omegaCoreMuzzle);assert.equal(od.omegaCoreClock,5.2);coreGame.updateOmegaCore(omegaRoot,.1);assert.equal(coreShots.length,1);od.health=0;coreGame.updateOmegaCore(omegaRoot,20);assert.equal(coreShots.length,1);console.log('Omega four arms, 3x core damage and independent telegraphed chest plasma passed.');

const facePoint=anatomy.omegaFacePoint(0,.47),cheekPoint=anatomy.omegaFacePoint(.55,.47);assert(facePoint[2]<cheekPoint[2]);assert.deepEqual(anatomy.omegaFacePoint(0,0).slice(0,2),[0,-.142]);const maskGeo=anatomy.omegaSurface((u,v)=>anatomy.omegaFacePoint(u,v),40,44);assert(maskGeo.attributes.position.array.every(Number.isFinite));assert(maskGeo.index.every(i=>i>=0&&i<41*45));assert.equal(od.head.children.filter(o=>o.userData.omegaFace).length,1);assert.equal(od.head.children.filter(o=>o.userData.omegaSpire).length,5);assert.deepEqual(od.omegaHalos.map(h=>h.userData.omegaHaloRadius),[.66,.84,1.02]);assert(od.omegaCoreMuzzle.position.z<od.omegaCore.position.z-.06);assert.equal(od.omegaCore.userData.bossPart,'core');assert(od.arms.every(a=>Math.abs(a.position.x)===.40));console.log('Omega celestial face, monumental halo radii, wider shoulders and unobstructed core muzzle passed.');

assert.equal(od.omegaArcs.length,6);assert(od.omegaArcs.every(a=>a.length===3&&a.every(l=>l.mesh.raycast()===undefined&&!l.mesh.frustumCulled)));const lightning=anatomy.omegaLightningPoints(2,0),lightning2=anatomy.omegaLightningPoints(2,.5,1);assert.equal(lightning.length,13);assert(lightning.flat().every(Number.isFinite));assert(JSON.stringify(lightning)!==JSON.stringify(lightning2));assert.equal(anatomy.omegaArcVertices(lightning,.01).length,432);const muscle=anatomy.omegaMuscleGeometry(.16,.26,.18,'upperArm');assert(muscle.attributes.position.array.every(Number.isFinite));od.health=3500;od.omegaCoreCharge=.5;ag.updateOmegaPower(od,.1);assert(od.omegaArcs.every(a=>a.every(l=>l.mesh.visible)));od.health=0;ag.updateOmegaPower(od,.1);assert.equal(od.omegaPower.visible,false);console.log('Omega muscle geometry, six non-colliding lightning arcs, charge response and power shutdown passed.');

const flight=Object.create(FPSGame.prototype);Object.assign(flight,{camera:{position:new V(0,1.8,-50)},collisionBoxes:[],energyBurst(){}});const flying={position:new V(0,2.6,0),userData:{spec:flight.bossSpec(60),radius:3.52,omegaAnatomy:true,dashCd:100,jumpCd:0,jumpV:0,dashTime:0}};for(let i=0;i<180;i++)flight.enemyMobility(flying,1/60,new V(0,0,-1),40);assert(flying.position.y>2&&flying.position.y<3.2);assert.equal(flying.userData.jumpV,0);assert(flight.glideOmega(flying,.1,new V(0,0,-1),40));assert(flying.position.z<0);for(let i=0;i<40;i++)flight.glideOmega(flying,.1,new V(0,0,-1),8);assert(Math.abs(flying.userData.omegaVZ)<.001);flight.collisionBoxes=[{min:new V(-4,0,-9),max:new V(4,5,-4)}];flying.position.set(0,2.6,0);assert(flight.omegaHoverTarget(flying,new V(0,0,-1),40)>6);for(let i=0;i<180;i++)flight.updateOmegaHover(flying,1/60,new V(0,0,-1),40);assert(flying.position.y>5);assert.deepEqual(flight.omegaFlightPose(0,false).hips,flight.omegaFlightPose(0,true,true).hips);const aimed=flight.omegaAimDirection(new V(2,-5,-9),new V(1,-1,0));assert(Math.abs(aimed.length()-1)<1e-9);assert(aimed.y<0&&aimed.z<0);assert.equal(flight.omegaAimDirection(new V(),new V()),null);const tracking={position:new V(1,0,0),parent:{updateWorldMatrix(){},worldToLocal(v){return v.sub(new V(2,3,4));}},quaternion:{setFromUnitVectors(a,b){this.axis=a;this.direction=b;}},updateWorldMatrix(){}};assert(flight.aimOmegaWeapon(tracking,new V(3,0,-6)));assert.deepEqual(tracking.quaternion.axis,new V(0,0,-1));assert(Math.abs(tracking.quaternion.direction.x)<1e-9&&tracking.quaternion.direction.y<0);console.log('Omega flight and barrel tracking passed.');

const branchMain=anatomy.omegaLightningPoints(1,.5,.3),branches=anatomy.omegaLightningBranches(branchMain,1,.5);assert.equal(branches.length,2);assert.deepEqual(branches[0][0],branchMain[3]);assert.deepEqual(branches[1][0],branchMain[7]);const branched=anatomy.omegaBranchedArcVertices(1,.5,.3,.01);assert.equal(branched.length,720);assert(branched.every(Number.isFinite));assert(od.omegaArcs.every(a=>a.every(l=>l.mesh.geometry.attributes.position.array.length===720)));assert.equal(od.torso.children.filter(o=>o.userData.omegaBridge).length,2);for(const leg of od.legs){assert(leg.children.some(o=>o.userData.omegaBridge&&o.userData.omegaPlate));}let footCount=0;omegaRoot.traverse(o=>{if(o.userData.omegaFoot){footCount++;assert(o.parent.rotation.x<-.5);}});assert.equal(footCount,2);assert(script.includes('new THREE.PlaneGeometry(2,2),m);aura.scale'));console.log('Omega branching lightning, dissipating aura, continuous body bridges and pointed flight feet passed.');

const innerPos={getY:i=>[1.1,1.2,1.3,.2,.8,0][i],getX:()=>0};assert(anatomy.omegaKeepInnerTriangle(innerPos,[0,0,0,0,0,0],0,1,2));assert(!anatomy.omegaKeepInnerTriangle(innerPos,[0,0,0,0,0,0],0,1,4));assert(!anatomy.omegaKeepInnerTriangle(innerPos,[0,0,0,0,0,0],3,4,5));assert(!anatomy.omegaKeepInnerTriangle(innerPos,[1,1,1,0,0,0],0,1,2));assert(od.legs.every(l=>l.children.filter(o=>o.isMesh).length===2));console.log('Omega torso-only imported skin and single thigh shells passed.');

const hdPhone=anatomy.renderResolutionLimits(400,800,3);assert.equal(hdPhone.max,3);assert.equal(hdPhone.min,2.25);assert.equal(anatomy.renderQualityDecision(20,2.25,hdPhone),2.25);assert(anatomy.renderQualityDecision(60,2.25,hdPhone)>2.25);const hdLarge=anatomy.renderResolutionLimits(1440,900,2);assert(hdLarge.max*hdLarge.max*1440*900<=3000000.01);assert(hdLarge.min<=hdLarge.max);assert.equal(anatomy.renderResolutionLimits(400,800,1).min,1);assert(script.includes('new THREE.WebGLMultisampleRenderTarget'));assert(script.includes('vec3 edgeSmooth(vec2 uv)'));console.log('Native-density resolution budget, HD floor and bloom antialiasing wiring passed.');

const glowProfile=Array.from({length:101},(_,i)=>anatomy.energyGlowProfile(i/100));assert(glowProfile[0]>1);assert.equal(glowProfile[100],0);assert(glowProfile.every((v,i)=>Number.isFinite(v)&&v>=0&&(!i||v<=glowProfile[i-1])));const plasmaVisual=ag.makePlasmaBolt();assert.equal(plasmaVisual.children.length,2);assert.equal(plasmaVisual.children[1].position.z,-.72);assert(script.includes('material.color=tint'));assert(script.includes('this.makeEnergyGlow(d.spec.accent,radius*1.65)'));assert(script.includes('this.makeEnergyGlow(color,.13,3)'));console.log('Smooth projectile and particle glow profile, recoloring and plasma hierarchy passed.');
// v5.0 art modules: valid syntax, wired in, and optional.
{
 const vm=require('node:vm');for(const f of ['cast.js','world.js']){const src=fs.readFileSync(path.join(__dirname,'..','art',f),'utf8');new vm.Script(src);assert(html.includes('art/'+f));}
 for(const f of ['cast.glb','guns.glb'])assert.equal(fs.readFileSync(path.join(__dirname,'..','art',f)).toString('latin1',0,4),'glTF');
 for(const n of ['day','dusk','foundry','waste','citadel','reaper','omega','crimson','arachnid'])assert(fs.existsSync(path.join(__dirname,'..','art','sky',n+'.webp')));
 assert.equal(g.cast,null);assert.equal(g.worldArt,null);assert(!/vec3 flat\b/.test(script));
 console.log('Art modules, baked data and built-in fallback wiring passed.');
}
// v5.1 streets: chapter blocks never close a road.
{
 const src=script.slice(script.indexOf('const CITY_ROADS'),script.indexOf('function offRoad')),fn=script.slice(script.indexOf('function offRoad'));let d=0,i=fn.indexOf('{');for(;;i++){if(fn[i]==='{')d++;if(fn[i]==='}'&&!--d)break;}
 const {R,off}=new Function(src+fn.slice(0,i+1)+';return {R:CITY_ROADS,off:offRoad};')();
 for(const [x,z,w,l] of [[-22,-57,7,10],[0,-78,10,5],[34,-56,4,16],[56,-80,14,6],[-77,0,7,10],[19,56,5,14],[18,54,2.8,8],[-56,-56,8,8]]){const parts=off(x,z,w,l);assert(parts.length);for(const [a,b,c,e] of parts){assert(c>0&&e>0);for(const r of R){assert(a+c/2<=r.at-r.half||a-c/2>=r.at+r.half);assert(b+e/2<=r.at-r.half||b-e/2>=r.at+r.half);}}}
 assert.deepEqual(off(25,25,4,4),[[25,25,4,4]]);
 console.log('Chapter walls keep every road open.');
}
// v5.2 AURA: head data is intact and subtitles keep every word.
{
 const b=fs.readFileSync(path.join(__dirname,'..','art','aura','head.bin')),n=b.readUInt32LE(0),m=JSON.parse(b.subarray(4,4+n));
 for(const k of ['aa','E','I','O','U','PP','FF','SS','DD','Blink','LipCornerPuller','BrowLowerer'])assert(m.morphs.some(q=>q.n===k&&q.k>0),k);
 for(let i=0;i<m.t*3;i++)assert(b.readUInt16LE(4+n+m.off[4]+i*2)<m.v);
 for(const key of ['intro','boss_40','boss_50','boss_61','victory','defeat_boss']){const line=g.auraLine(key)[1],pages=g.captionPages(line);assert.equal(pages.join(' ').replace(/\s+/g,' '),line.replace(/\s+/g,' '));assert(pages.every(q=>q.length&&q.length<=93));}
 assert.deepEqual(g.captionPages(''),[]);assert(script.includes('this.showAuraPortrait(el,finale)'));
 console.log('AURA head data and paged subtitles passed.');
}

// v5.5 controls lesson: runs before the fight, and the game still starts without it.
{
 const vm=require('node:vm'),src=fs.readFileSync(path.join(__dirname,'..','art','tutorial.js'),'utf8');new vm.Script(src);
 assert(html.includes('art/tutorial.js'));assert(script.includes('if(!this.beginTutorial(begin))begin();'));
 for(const id of ['right','left','behind','up','level','walk','both'])assert.equal(src.split("{id:'"+id+"'").length,3,id);
 assert.equal(g.beginTutorial(()=>{}),false);g.stopTutorial();assert.equal(g.tutorial,null);
 console.log('Controls tutorial wiring and fallback passed.');
}
// v5.6 grips: every weapon goes through the measured-fist placement.
{
 const src=fs.readFileSync(path.join(__dirname,'..','art','cast.js'),'utf8');assert(!/offset\(hq/.test(src));assert(src.split('gripAt(B').length>=6);
 console.log('Weapon grips use the measured fist.');
}
// v5.7 zones, aid bays and grenades.
{
 require('../art/zones.js');const Z=globalThis.ArenaZones;delete globalThis.ArenaZones;
 assert.deepEqual([1,5,6,10,11,20,21,30,31,40,41,50,51,60,61].map(Z.themeIndex),[0,0,1,1,2,2,3,3,7,7,4,4,5,5,6]);
 // each boss is fought on the last stop of its own zone, and every zone but the final one has a way in and out
 for(const w of [10,20,30,40,50,60,61]){const r=Z.route(Z.themeIndex(w));assert.equal(r.last,w);assert.equal(Z.stop(w).index,r.stops.length-1);}
 for(const i of Z.order){const r=Z.route(i);assert.equal(!!r.exit,i!==6);assert.equal(!!r.enter,i!==0);}
 // plans differ and never build on a road
 const seen=new Set();for(const i of Z.order.slice(1)){const l=Z.layout(i,null);seen.add(JSON.stringify(l));assert(l.length>60);for(const [x,,z,w,,d,,solid] of l)if(solid)for(const [at,h] of [[-56,4.5],[0,6],[56,4.5]])for(const [c,n] of [[x,w],[z,d]])assert(c+n/2<=at-h||c-n/2>=at+h);}assert.equal(seen.size,7);
 // aid bay: 30 health in 5 s, then locked until recharged
 const a=Object.create(FPSGame.prototype);Object.assign(a,{playerHeight:1.8,hero:{},camera:{position:{x:0,y:1.8,z:0}},gameState:{health:40},aidBays:[{x:0,z:0,charge:1,update(){}}],updateUI(){}});
 for(let i=0;i<50;i++)a.updateAidBays(.05);assert(Math.abs(a.gameState.health-55)<=1);for(let i=0;i<60;i++)a.updateAidBays(.05);assert.equal(a.gameState.health,70);assert(a.aidBays[0].locked);
 // grenades return one at a time
 Object.assign(a,{weaponKey:'rifle',weaponAmmo:{grenade:0},availableWeapons:()=>['grenade']});for(let i=0;i<139;i++)a.updateGrenadeSupply(.1);assert.equal(a.weaponAmmo.grenade,0);for(let i=0;i<3;i++)a.updateGrenadeSupply(.1);assert.equal(a.weaponAmmo.grenade,1);
 console.log('Zones, aid bays and grenade supply passed.');
}
// v5.8 artwork bosses, hero and neon: every sculpted boss has its model, and the game runs without any of them.
{
 const vm=require('node:vm'),art=n=>fs.readFileSync(path.join(__dirname,'..','art',n));
 for(const f of ['bosses.js','hero.js','neon.js']){new vm.Script(art(f).toString());assert(html.includes('art/'+f));}
 for(const f of ['walker','serpent','warden','reaper','omega','annihilator','arachnid','hero','herogear']){
  const b=art('boss/'+f+'.bin'),n=b.readUInt32LE(0),h=JSON.parse(b.subarray(4,4+n));assert(h.parts.length>=1,f);
  for(const p of h.parts){assert(p.v>0&&p.t>0,f+' '+p.n);const o=4+n+p.i,big=p.b;for(let i=0;i<p.t*3;i+=97)assert((big?b.readUInt32LE(o+i*4):b.readUInt16LE(o+i*2))<p.v,f+' '+p.n+' index');}
 }
 assert(art('neon.webp').length>1e5);
 // the hero shot is optional: with no hero model the lesson starts at once
 const a=Object.create(FPSGame.prototype);let ran=0;a.heroShot=null;assert.equal(a.playHeroShot(()=>ran++),false);assert.equal(ran,1);a.cancelHeroShot();
 console.log('Artwork models, neon and hero shot fallback passed.');
}
// v5.9 graphics setting, sculpted soldiers and wet streets.
{
 const vm=require('node:vm'),art=n=>fs.readFileSync(path.join(__dirname,'..','art',n)),Q=require('../art/quality.js');delete globalThis.ArenaQuality;
 for(const f of ['quality.js','wet.js']){new vm.Script(art(f).toString());assert(html.includes('art/'+f));}
 assert.equal(Q.now.name,'high');let told=0;Q.on(()=>told++);Q.set('low');Q.set('low');Q.set('nonsense');assert.equal(Q.now.name,'low');assert.equal(told,1);assert.equal(Q.now.reflect,0);
 assert(Q.presets.low.budget<Q.presets.high.budget&&Q.presets.high.budget<Q.presets.ultra.budget);
 for(const v of ['low','high','ultra'])assert(html.includes('name="graphics" value="'+v+'"'));
 for(const k of ['medium','light','heavy']){const b=art('boss/trooper_'+k+'.bin'),n=b.readUInt32LE(0),h=JSON.parse(b.subarray(4,4+n)),p=Object.fromEntries(h.parts.map(p=>[p.n,p]));assert(p.near.t>p.far.t*2&&p.far.t<10000&&p.near.j!==undefined,k);}
 console.log('Graphics setting and soldier kits passed.');
}
// v6.0 agents and the longer lesson.
{
 const src=fs.readFileSync(path.join(__dirname,'..','art','agent.js'),'utf8');globalThis.THREE={Vector3:class{constructor(x,y,z){Object.assign(this,{x,y,z});}}};require('node:vm').runInThisContext(src);delete globalThis.THREE;const A=globalThis.ArenaAgent,B=JSON.parse(fs.readFileSync(path.join(__dirname,'..','art','agent-brains.json'),'utf8'));delete globalThis.ArenaAgent;
 for(const k of Object.keys(A.PILOTS)){assert(A.net.sane(B[k]),k);assert(html.includes('name="pilot" value="'+k+'"'));}
 const x=Array(A.NX).fill(0);x[18]=1;x[2]=1;x[19]=1;const ok=A.net.valid(x);assert(ok.includes(0)&&!ok.includes(7)&&!ok.includes(17)&&!ok.includes(15));x[54]=1;x[10]=1;assert(A.net.valid(x).includes(17)&&A.net.valid(x).includes(15));
 const p=A.net.softmax(A.net.forward(B.PPO,x).q,ok);assert(Math.abs(p.reduce((a,b)=>a+b,0)-1)<1e-6&&p[7]===0);
 const t=fs.readFileSync(path.join(__dirname,'..','art','tutorial.js'),'utf8');for(const id of ['shoot','reload','boost','dash','power','saber','slash','guard'])assert.equal(t.split("{id:'"+id+"'").length,3,id);
 // a thin wall between two cell centres is a wall for path-finding too
 const n=Object.create(FPSGame.prototype),V3=V;n.collisionBoxes=[{min:new V(-119,0,7.6),max:new V(100,4,8.4)}];n.camera={position:new V3(18,1.8,6)};n.buildNavigation();n.updateNavigation();const a=n.navIndex(18,6),b=n.navIndex(18,10);assert.equal(n.navigation[0].blocked[a]+n.navigation[0].blocked[b],0);assert(n.navigation[0].dist[b]>10);
 console.log('Agents, lesson and thin-wall navigation passed.');
}
