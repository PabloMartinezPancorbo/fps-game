'use strict';
// Live, assisted tactical policy. No direct damage, teleportation or altered combat rules.
(function(root){
  const ACTIONS=['hold','advance + fire','retreat + fire','strafe left + fire','strafe right + fire','fire','reload / guard','dash'];
  const INPUTS=18, KEY='omega-arena-rl-v1', DEMO='omega-arena-demo-v1', MAX_DEMO_ROWS=3000;
  const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
  const read=(id,fallback,min,max)=>{const n=Number(document.getElementById(id)?.value);return Number.isFinite(n)?clip(n,min,max):fallback;};
  function load(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch(_){return fallback;}}
  function save(key,x){try{localStorage.setItem(key,JSON.stringify(x));return true;}catch(_){return false;}}
  function download(name,obj){const u=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
  function snapshot(g){
    const p=g.camera.position, yaw=g.mouse.x, h=g.hero, s=g.gameState;
    let target=null, distance=Infinity, angle=0, elevation=0, visibleCount=0;
    for(const e of g.enemies){
      if(e.userData.health<=0||e.userData.dying||e.userData.panicking)continue;
      const v=g.enemyAimPoint(e).sub(p), len=v.length();
      if(len<.001||len>70)continue;
      const a=wrap(Math.atan2(-v.x,-v.z)-yaw);
      if(Math.abs(a)>Math.PI/2||g.firstSolidHit(p,v.clone().normalize(),len,.01))continue;
      visibleCount++;
      if(len<distance){target=e;distance=len;angle=a;elevation=Math.atan2(v.y,Math.hypot(v.x,v.z));}
    }
    let danger=1;
    for(const b of g.bullets){if(b.userData.isPlayerBullet)continue;danger=Math.min(danger,b.position.distanceTo(p)/12);}
    const features=Float32Array.from([
      clip(s.health/100),g.weaponKey==='saber'?1:clip(s.ammo/Math.max(1,s.maxAmmo)),
      Number(s.isReloading),Number(g.weaponKey==='saber'),clip((s.wave-1)/60),
      Number(!!target),target?clip(distance/70):1,angle/Math.PI,elevation/(Math.PI/2),
      clip(visibleCount/8),Number(!!target?.userData?.spec?.boss),
      Number(!!target?.userData?.shieldUp),clip(danger),
      clip(h.energy??1),Number((h.dashCd??1)<=0),Number(h.berserk>0),
      Number(h.shield>0),clip(p.y/9)
    ]);
    return {features,target,distance,angle,elevation};
  }
  function reward(prev,current,dt,terminal=null){
    return Math.max(0,current.score-prev.score)/1000
      -Math.max(0,prev.health-current.health)/25-.04*dt
      +(terminal==='win'?10:terminal==='death'?-5:0);
  }
  function validWeights(model,sizes){
    return model&&JSON.stringify(model.sizes)===JSON.stringify(sizes)&&
      ['W','b'].every(k=>Array.isArray(model[k])&&model[k].length===sizes.length-1&&model[k].every((a,i)=>Array.isArray(a)&&a.length===(k==='W'?sizes[i]*sizes[i+1]:sizes[i+1])&&a.every(Number.isFinite)));
  }
  // Only label samples that fit the exact macro-action vocabulary. No fabricated
  // low-level aiming labels; jetpack, powers, diagonal movements and taps may be absent.
  function demoLabel(row){
    if(row.boost||row.special||row.dash)return null;
    const keys=new Set(row.keys||[]),m=row.move||[0,0];
    const x=(m[0]||0)+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    const z=-(m[1]||0)+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    const right=Math.abs(x)>.25, forward=Math.abs(z)>.25;
    if(right&&forward)return null;
    if(row.guard||row.reload)return !right&&!forward&&!row.fire?6:null;
    if(row.fire){if(!row.s?.[5])return null;return forward?(z>0?1:2):right?(x<0?3:4):5;}
    return !right&&!forward?0:null;
  }
  function demoRows(data){
    if(Array.isArray(data.runs))return data.runs.flatMap(r=>r.rows||[]);
    return Array.isArray(data.rows)?data.rows:[];
  }
  function imitate(){
    if(!root.NN)return {ok:false,message:'Network unavailable.'};
    const groups=Array.from({length:ACTIONS.length},()=>[]);
    for(const row of demoRows(load(DEMO,{}))){
      const a=demoLabel(row);
      if(a!==null&&Array.isArray(row.s)&&row.s.length===INPUTS&&row.s.every(Number.isFinite))groups[a].push(row.s);
    }
    const usable=groups.reduce((n,g)=>n+g.length,0), active=groups.map((g,i)=>g.length?i:-1).filter(i=>i>=0);
    if(usable<20||active.length<2||!active.some(i=>i>=1&&i<=5))return {ok:false,message:'Record more varied combat: need at least 20 compatible samples, including a firing action.'};
    const net=new root.NN.MLP([INPUTS,64,64,ACTIONS.length]);
    // Balanced mini-batches of labelled human tactical choices. Softmax cross-
    // entropy initializes action preferences, not calibrated Q-values.
    const updates=60;
    for(let i=0;i<updates;i++){
      const batch=[];
      for(let j=0;j<16;j++){
        const a=active[Math.floor(Math.random()*active.length)],g=groups[a];
        const x=Float32Array.from(g[Math.floor(Math.random()*g.length)]),q=net.forward(x);
        const max=Math.max(...q),p=Float32Array.from(q,v=>Math.exp(v-max));const sum=p.reduce((a,b)=>a+b,0);
        for(let k=0;k<p.length;k++)p[k]=p[k]/sum-Number(k===a);
        batch.push({x,grad:p});
      }
      net.train(batch,.001);
    }
    const data=load(KEY,{});
    data.imitationModel=net.toJSON();data.imitation={samples:usable,updates,counts:groups.map(g=>g.length)};
    if(!save(KEY,data))return {ok:false,message:'Storage full or unavailable; imitation checkpoint not saved.'};
    return {ok:true,message:'Human warm-start saved · '+usable+' samples · '+updates+' updates. Select Human warm-start before Train or Watch.'};
  }
  class Lab{
    constructor(){
      this.mode=document.getElementById('arenaController')?.value||'human';
      this.controlled=this.mode!=='human';this.training=this.mode==='train';
      this.recording=!this.controlled&&!!document.getElementById('arenaRecord')?.checked;
      this.elapsed=0;this.acc=0;this.total=0;this.previous=null;this.action=0;this.decisions=0;
      this.budget=read('arenaBudget',120,10,3600);
      this.demo=[];this.ended=false;
      if(!this.controlled)return;
      if(!root.NN)throw new Error('RL network not loaded');
      this.config={lr:read('arenaLR',.0005,.00001,.02),gamma:read('arenaGamma',.97,0,.999),epsStart:read('arenaEpsilon',.35,0,1),epsEnd:.03,epsSteps:10000,capacity:10000,warmup:128,batch:32,trainEvery:4,syncEvery:250,hidden:[64,64]};
      this.config.epsEnd=Math.min(.03,this.config.epsStart);
      this.agent=new root.NN.DQNAgent(INPUTS,ACTIONS,this.config);
      this.saved=load(KEY,{});
      const source=document.getElementById('arenaCheckpoint')?.value||'latest';
      const useDemo=source==='demo'||(!validWeights(this.saved.model,this.agent.net.sizes)&&validWeights(this.saved.imitationModel,this.agent.net.sizes));
      const weights=useDemo?this.saved.imitationModel:this.saved.model;
      this.priorSteps=0;this.checkpointSource='untrained';
      if(validWeights(weights,this.agent.net.sizes)){
        this.agent.net=root.NN.MLP.fromJSON(weights);
        this.agent.target.copyFrom(this.agent.net);
        this.priorSteps=!useDemo&&Number.isFinite(this.saved.steps)?this.saved.steps:0;
        this.checkpointSource=useDemo?'human warm-start':'RL checkpoint';
      }
    }
    start(g){
      this.previousStats={score:g.gameState.score,health:g.gameState.health};
      document.getElementById('gameContainer')?.classList.toggle('arena-agent',this.controlled);
      const hud=document.getElementById('arenaAgentHUD');if(hud){hud.hidden=!this.controlled&&!this.recording;hud.textContent=this.controlled?(this.training?'RL TRAINING':'RL EVALUATION')+' · '+this.checkpointSource:'DEMONSTRATION RECORDING';}
    }
    apply(g,obs,dt){
      // Bounded target-centering is assistance, not learned low-level aim.
      const turn=obs.target?clip(obs.angle,-2.5*dt,2.5*dt):.7*dt;
      const pitch=obs.target?clip(obs.elevation-g.mouse.y,-2*dt,2*dt):clip(-g.mouse.y,-dt,dt);
      g.mouse.x=wrap(g.mouse.x+turn);g.mouse.y=clip(g.mouse.y+pitch,-1.5,1.5);
      g.camera.rotation.set(g.mouse.y,g.mouse.x,0,'YXZ');
      g.keys.clear();g.boostHeld=false;
      g.mobileControls.moveJoystick={active:false,x:0,y:0};
      g.guardHeld=this.action===6&&g.weaponKey==='saber';
      if(this.action===1)g.keys.add('KeyW');
      if(this.action===2)g.keys.add('KeyS');
      if(this.action===3)g.keys.add('KeyA');
      if(this.action===4)g.keys.add('KeyD');
      g.fireHeld=this.action>=1&&this.action<=5&&!!obs.target&&Math.abs(obs.angle)<.18;
    }
    tick(g,dt){
      if(this.ended||(!this.controlled&&!this.recording))return true;
      if(g.peacefulOpening>0)return true;
      this.elapsed+=dt;this.acc+=dt;
      const sample=this.acc>=.2||!this.previous;
      const obs=snapshot(g);
      if(!this.controlled){
        if(sample){this.acc=0;this.previous=obs.features;
          const m=g.mobileControls.moveJoystick;
          if(this.demo.length<MAX_DEMO_ROWS)this.demo.push({t:this.elapsed,s:Array.from(obs.features),yaw:g.mouse.x,pitch:g.mouse.y,keys:[...g.keys],move:[m.x,m.y],fire:!!g.fireHeld,guard:!!g.guardHeld,boost:!!g.boostHeld||g.keys.has('Space')||g.keys.has('KeyJ'),reload:!!g.gameState.isReloading,dash:g.hero.dash>0,special:!!(g.hero.grapple||g.hero.thrown||g.hero.ultimateFreeze>0||g.hero.shield>0||g.hero.slow>0),weapon:g.weaponKey,score:g.gameState.score,health:g.gameState.health,wave:g.gameState.wave});
          const hud=document.getElementById('arenaAgentHUD');if(hud)hud.textContent='DEMO · '+this.demo.length+' samples';
        }return true;
      }
      if(sample){
        const interval=this.acc;this.acc=0;
        const current={score:g.gameState.score,health:g.gameState.health};
        if(this.previous){
          const r=reward(this.previousStats,current,interval);this.total+=r;
          if(this.training)this.agent.remember(this.previous,this.action,r,obs.features,false);
        }
        this.previous=obs.features;this.previousStats=current;
        this.action=this.agent.choose(obs.features,this.training);this.decisions++;
        if(this.action===6&&g.weaponKey!=='saber')g.reload();
        if(this.action===7)g.startDash();
        const hud=document.getElementById('arenaAgentHUD');if(hud)hud.textContent=(this.training?'TRAIN':'EVAL')+' · '+Math.floor(this.elapsed)+'s · '+ACTIONS[this.action]+' · reward '+this.total.toFixed(2)+' · '+this.decisions+' decisions';
      }
      if(this.training&&this.elapsed>=this.budget){this.timedOut=true;g.gameOver(false);return false;}
      this.apply(g,obs,dt);return true;
    }
    finish(g,victory){
      if(this.ended)return;this.ended=true;
      document.getElementById('gameContainer')?.classList.remove('arena-agent');
      const hud=document.getElementById('arenaAgentHUD');if(hud)hud.hidden=true;
      if(this.recording){const prior=load(DEMO,{});const runs=[...(prior.runs||[]),{mode:g.gameMode,difficulty:g.difficultyKey,rows:this.demo}].slice(-8);let count=runs.reduce((n,r)=>n+r.rows.length,0);while(count>MAX_DEMO_ROWS&&runs.length>1)count-=runs.shift().rows.length;this.persisted=save(DEMO,{schema:2,description:'Sampled human controls; only compatible macros can be labelled',runs});}
      if(!this.controlled)return;
      const status=this.timedOut?'budget':this.aborted?'aborted':victory?'win':g.gameState.health<=0?'death':'stopped';
      const current={score:g.gameState.score,health:g.gameState.health};
      if(this.previous){
        const r=reward(this.previousStats,current,this.acc,status);this.total+=r;
        if(this.training&&['win','death'].includes(status))this.agent.remember(this.previous,this.action,r,new Float32Array(INPUTS),true);
      }
      const result={status,mode:this.mode,checkpointSource:this.checkpointSource,gameMode:g.gameMode,bossTest:g.bossTest,difficulty:g.difficultyKey,wave:g.gameState.wave,score:g.gameState.score,health:g.gameState.health,seconds:this.elapsed,decisions:this.decisions,reward:this.total,config:this.config};
      const data=this.saved||{};data.history=[...(data.history||[]).slice(-49),result];
      if(this.training&&this.agent.steps){data.model=this.agent.net.toJSON();data.steps=this.priorSteps+this.agent.steps;}
      this.persisted=save(KEY,data);
      this.result=result;
    }
  }
  const api={Lab,ACTIONS,INPUTS,reward,validWeights,demoLabel,imitate,exportModel:()=>download('omega-arena-checkpoint.json',load(KEY,{})),exportDemo:()=>download('omega-arena-demonstration.json',load(DEMO,{})),summary:()=>{const d=load(KEY,{}),h=d.history||[],last=h[h.length-1];return (d.steps||0)+' RL transitions · '+demoRows(load(DEMO,{})).length+' demo samples'+(d.imitation?' · Human warm-start available':'')+(last?' · Last '+last.mode+': W'+last.wave+', score '+last.score+', '+last.status:'');}};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaRL=api;
})(typeof window!=='undefined'?window:globalThis);
