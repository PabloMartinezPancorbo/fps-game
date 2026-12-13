'use strict';
// Runs with Node without WebGL. Exercises the actual browser controller and imported DQN.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const nn=require('../rl/nn.js'),source=fs.readFileSync(path.join(__dirname,'../rl/arena-lab.js'),'utf8');
const values={arenaController:{value:'train'},arenaBudget:{value:'120'},arenaLR:{value:'.0005'},arenaGamma:{value:'.97'},arenaEpsilon:{value:'.35'},arenaRecord:{checked:false},arenaCheckpoint:{value:'latest'},gameContainer:{classList:{toggle(){},remove(){}}},arenaAgentHUD:{}};
const storage=new Map(),localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},document={getElementById:id=>values[id]};
const window={NN:nn};new Function('window','document','localStorage',source)(window,document,localStorage);
const api=window.ArenaRL, key='omega-arena-rl-v1',demoKey='omega-arena-demo-v1';
const eq=(a,b)=>assert.equal(a,b);
const g={gameState:{health:100,ammo:30,maxAmmo:30,isReloading:false,wave:1,score:0},weaponKey:'rifle',camera:{position:{y:1.7},rotation:{set(){}}},mouse:{x:0,y:0},hero:{energy:1,dashCd:0,berserk:0,shield:0},enemies:[],bullets:[],keys:new Set(),mobileControls:{moveJoystick:{x:0,y:0}},gameMode:'campaign',bossTest:'all',difficultyKey:'normal',reload(){},startDash(){}};
assert.ok(Math.abs(api.reward({score:0,health:100},{score:1000,health:75},1,'win')-9.96)<1e-8);
assert.ok(api.reward({score:0,health:75},{score:0,health:100},1)<0);
const row={s:Array(api.INPUTS).fill(0),keys:[],move:[0,0],fire:false};row.s[5]=1;
eq(api.demoLabel(row),0);eq(api.demoLabel({...row,fire:true,keys:['KeyW']}),1);eq(api.demoLabel({...row,fire:true,keys:['KeyS']}),2);eq(api.demoLabel({...row,fire:true,keys:['KeyA']}),3);eq(api.demoLabel({...row,fire:true,keys:['KeyD']}),4);eq(api.demoLabel({...row,fire:true}),5);eq(api.demoLabel({...row,reload:true}),6);eq(api.demoLabel({...row,fire:true,keys:['KeyD','KeyW']}),null);eq(api.demoLabel({...row,boost:true}),null);
eq(api.imitate().ok,false);
localStorage.setItem(demoKey,JSON.stringify({runs:[{rows:Array.from({length:40},(_,i)=>({...row,fire:i%2===0}))}]}));
eq(api.imitate().ok,true);assert.ok(JSON.parse(storage.get(key)).imitationModel);assert.ok(!JSON.parse(storage.get(key)).model);
values.arenaCheckpoint.value='demo';const train=new api.Lab();eq(train.checkpointSource,'human warm-start');train.start(g);
for(let i=0;i<300;i++){g.gameState.score+=1;train.tick(g,.1);}
assert.ok(train.agent.steps>=128);assert.ok(train.agent.net.adam?.t>0);train.finish(g,false);
const data=JSON.parse(storage.get(key));assert.ok(api.validWeights(data.model,train.agent.net.sizes));assert.ok(data.imitationModel);assert.ok(data.steps>=128);eq(data.history[0].status,'stopped');
values.arenaCheckpoint.value='latest';values.arenaController.value='watch';const watch=new api.Lab();eq(watch.checkpointSource,'RL checkpoint');watch.start(g);
const before=JSON.stringify(watch.agent.net.toJSON());for(let i=0;i<20;i++)watch.tick(g,.1);watch.finish(g,false);eq(watch.agent.steps,0);eq(JSON.stringify(watch.agent.net.toJSON()),before);eq(JSON.stringify(JSON.parse(storage.get(key)).model),JSON.stringify(data.model));
values.arenaController.value='train';values.arenaBudget.value='10';const timed=new api.Lab();timed.start(g);g.gameOver=()=>timed.finish(g,false);
for(let i=0;i<110&&!timed.ended;i++)timed.tick(g,.1);eq(timed.result.status,'budget');
values.arenaController.value='human';values.arenaRecord.checked=true;const human=new api.Lab();human.start(g);for(let i=0;i<20;i++)human.tick(g,.1);human.finish(g,false);assert.ok(JSON.parse(storage.get(demoKey)).runs.length>=2);
console.log('Arena RL smoke checks passed: imitation, training, frozen evaluation, budget and demonstration recording.');
