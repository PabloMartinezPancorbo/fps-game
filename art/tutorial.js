/* ArenaTutorial: a short hands-on controls lesson for a first-person Three.js game.
   start(host) returns {update(dt), stop()}. host: {scene, camera, container, touch, view()->{yaw,pitch}, stand(x,z)->bool,
   floorY, shots()->n, zones:{look,move,fire} elements, onDone(skipped)}. Nothing here touches collision or input. */
(function(root){
'use strict';
const wrap=a=>{a=(a+Math.PI)%(Math.PI*2);return a<0?a+Math.PI:a-Math.PI;},clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const CSS=`.atut{position:absolute;inset:0;z-index:120;pointer-events:none;font-family:system-ui,sans-serif;color:#f2fff9;overflow:hidden}
.atut *{box-sizing:border-box}
.atut-card{position:absolute;left:50%;top:25.5%;transform:translateX(-50%);width:min(88%,430px);padding:10px 12px;border-radius:12px;background:rgba(6,20,30,.86);border:1px solid #63e8c4;text-align:center;box-shadow:0 6px 26px #0008}
.atut-step{font-size:11px;font-weight:700;letter-spacing:.06em;color:#8ff0d3}
.atut-title{font-size:20px;font-weight:800;line-height:1.15;margin:2px 0 6px}.atut-step,.atut-title{text-align:left;padding-right:72px}.atut-text{text-align:left}
.atut-text{font-size:14px;line-height:1.35;color:#d8ebe6}
.atut-bar{height:5px;border-radius:3px;background:#ffffff22;margin-top:8px;overflow:hidden}.atut-bar i{display:block;height:100%;width:0;background:#63e8c4}
.atut-skip{position:absolute;right:6px;top:6px;pointer-events:auto;touch-action:manipulation;min-height:44px;min-width:62px;padding:0 12px;border-radius:9px;border:1px solid #ffffff77;background:#17394a;color:#fff;font:700 14px system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.atut-skip:focus-visible{outline:3px solid #ffd36b}
.atut-zone{position:absolute;border:2px dashed #63e8c4cc;border-radius:16px;background:#63e8c414}
.atut-ring{position:absolute;border:3px solid #ffd36b;border-radius:50%;animation:atutPulse 1s ease-out infinite}
.atut-hand{position:absolute;width:58px;height:58px;margin:-12px 0 0 -22px;filter:drop-shadow(0 2px 4px #000a)}
.atut-trail{position:absolute;height:12px;border-radius:6px;transform-origin:0 50%}
.atut-side{position:absolute;font-size:46px;font-weight:900;line-height:1;color:#ffd36b;text-shadow:0 2px 8px #000c;letter-spacing:-.12em}
.atut-ok .atut-card{border-color:#ffd36b}.atut-ok .atut-title{color:#ffd36b}
@keyframes atutPulse{from{transform:scale(.92);opacity:1}to{transform:scale(1.28);opacity:0}}
@media (orientation:landscape) and (max-height:560px){.atut-card{top:3%;padding:8px 12px}.atut-title{font-size:18px}.atut-text{font-size:13px}}
@media (prefers-reduced-motion:reduce){.atut-ring{animation:none}}`;
const HAND='<svg viewBox="0 0 48 48" width="58" height="58"><path d="M17 5c2.300 0 4 1.700 4 4v11l1.200-.3V17c0-2 1.500-3.300 3.300-3.300S29 15 29 17v2.200c.5-1 1.600-1.700 2.900-1.700 1.900 0 3.300 1.400 3.300 3.300v1.300c.5-.6 1.300-1 2.300-1 1.900 0 3.200 1.400 3.200 3.300V32c0 7-4.600 12-11.700 12h-2.500c-4 0-7-1.600-9.300-4.800L8.500 29.500c-1.300-1.800-.9-4 .7-5.100 1.300-.9 2.900-.6 3.800.500V9c0-2.300 1.700-4 4-4z" fill="#fff" stroke="#08202a" stroke-width="1.800" stroke-linejoin="round"/></svg>';
function steps(touch){return touch?[
    {id:'right',yaw:-70,title:'Turn right',text:'Put a finger on the <b>right half</b> of the screen and slide it <b>right</b>. Find the green light.',hand:'right'},
    {id:'left',yaw:70,title:'Turn left',text:'Now slide <b>left</b>. Ran out of screen? Lift your finger and slide again.',hand:'left'},
    {id:'behind',yaw:180,title:'Look behind you',text:'Slide the <b>same way</b> a few times until you face the other way.',hand:'right'},
    {id:'up',yaw:0,pitch:32,title:'Look up',text:'Slide your finger <b>up</b> to raise your view.',hand:'up'},
    {id:'level',yaw:0,pitch:0,level:true,title:'Look ahead again',text:'Slide <b>down</b> to bring your view back to the street.',hand:'down'},
    {id:'walk',walk:0,title:'Walk',text:'With your <b>left thumb</b>, push the round pad <b>up</b> to walk into the light.',move:'up'},
    {id:'both',walk:95,title:'Walk and turn together',text:'Left thumb walks, right thumb turns. Use <b>both</b> to reach the light.',hand:'auto',move:'up'}
]:[
    {id:'right',yaw:-70,title:'Turn right',text:'Click the game, then move the mouse <b>right</b>. Find the green light.'},
    {id:'left',yaw:70,title:'Turn left',text:'Move the mouse <b>left</b>. You can also hold the button and drag.'},
    {id:'behind',yaw:180,title:'Look behind you',text:'Keep moving the mouse the <b>same way</b> until you face the other way.'},
    {id:'up',yaw:0,pitch:32,title:'Look up',text:'Move the mouse <b>away</b> from you to look up.'},
    {id:'level',yaw:0,pitch:0,level:true,title:'Look ahead again',text:'Pull the mouse <b>towards</b> you to bring your view back down.'},
    {id:'walk',walk:0,title:'Walk',text:'Hold <b>W</b> to walk into the light. S goes back, A and D step sideways.'},
    {id:'both',walk:95,title:'Walk and turn together',text:'Hold <b>W</b> and steer with the mouse to reach the light.'}
];}
function beacon(){
    const g=new THREE.Group(),col=0x12d98a,add=(geo,op,o)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,depthTest:false,side:THREE.DoubleSide,fog:false,toneMapped:false}));m.raycast=()=>{};m.renderOrder=30;Object.assign(m.userData,o);g.add(m);return m;};
    g.beam=add(new THREE.CylinderGeometry(.55,.55,26,24,1,true),.34);g.core=add(new THREE.CylinderGeometry(.14,.14,26,12,1,true),.6);
    g.ring=add(new THREE.TorusGeometry(1.7,.07,8,48),.95);g.ring.rotation.x=Math.PI/2;g.orb=add(new THREE.OctahedronGeometry(.42),.95);g.halo=add(new THREE.TorusGeometry(.85,.05,8,40),.9);return g;
}
root.ArenaTutorial={start(host){
    const touch=host.touch,list=steps(touch),el=document.createElement('div');el.className='atut';el.setAttribute('role','region');el.setAttribute('aria-label','Controls tutorial');
    if(!document.getElementById('atutStyle')){const s=document.createElement('style');s.id='atutStyle';s.textContent=CSS;document.head.appendChild(s);}
    el.innerHTML='<div class="atut-zone" hidden></div><div class="atut-ring" hidden></div><div class="atut-trail" hidden></div><div class="atut-hand" hidden>'+HAND+'</div><div class="atut-hand" hidden>'+HAND+'</div><div class="atut-side" hidden></div><div class="atut-card"><div class="atut-step"></div><div class="atut-title" aria-live="polite"></div><div class="atut-text"></div><div class="atut-bar"><i></i></div><button type="button" class="atut-skip" aria-label="Skip tutorial">Skip</button></div>';
    host.container.appendChild(el);const quiet=(host.quiet||[]).filter(Boolean).map(n=>[n,n.style.visibility]);quiet.forEach(([n])=>n.style.visibility='hidden');const calm=()=>quiet.forEach(([n,v])=>n.style.visibility=v);const $=s=>el.querySelector(s),zone=$('.atut-zone'),ring=$('.atut-ring'),trail=$('.atut-trail'),hands=el.querySelectorAll('.atut-hand'),side=$('.atut-side'),card=$('.atut-card'),bar=$('.atut-bar i'),skip=$('.atut-skip');
    const light=beacon();host.scene.add(light);let i=-1,t=0,hold=0,won=0,over=false,home=host.view().yaw,target=null,from=1,shots=0;
    const rect=n=>{const r=n.getBoundingClientRect(),b=host.container.getBoundingClientRect();return {x:r.left-b.left,y:r.top-b.top,w:r.width,h:r.height};};
    const spot=(base,want)=>{const p=host.camera.position;for(const d of [8,6.5,5])for(const o of [0,15,-15,30,-30,45,-45,65,-65,90,-90,120,-120,150,-150,180]){const a=base+(want+o)*Math.PI/180;let ok=true;for(let s=.5;s<=d&&ok;s+=.5)ok=host.stand(p.x-Math.sin(a)*s,p.z-Math.cos(a)*s);if(ok)return {x:p.x-Math.sin(a)*d,z:p.z-Math.cos(a)*d};}return {x:p.x,z:p.z};};
    function finish(skipped){if(over)return;over=true;calm();host.scene.remove(light);light.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});el.remove();host.onDone(skipped);}
    skip.addEventListener('click',e=>{e.stopPropagation();finish(true);});
    function next(){
        i++;t=hold=won=0;el.classList.remove('atut-ok');if(i>=list.length){finish(false);return;}
        const s=list[i],v=host.view(),p=host.camera.position;$('.atut-step').textContent=(i+1)+' of '+list.length;$('.atut-title').textContent=s.title;$('.atut-text').innerHTML=s.text;shots=host.shots();
        if(s.walk!==undefined){const q=spot(v.yaw,s.walk);target={x:q.x,y:host.floorY,z:q.z,walk:true};from=Math.max(.1,Math.hypot(q.x-p.x,q.z-p.z)-1.7);}
        else if(s.fire){target=null;}
        else{const a=(s.id==='behind'||s.level?v.yaw:home)+s.yaw*Math.PI/180,e=(s.pitch||0)*Math.PI/180,d=15;target={x:p.x-Math.sin(a)*d*Math.cos(e),y:p.y+Math.sin(e)*d,z:p.z-Math.cos(a)*d*Math.cos(e),up:!!s.pitch||!!s.level};from=null;}
        light.visible=!!target;if(target){light.position.set(target.x,0,target.z);light.beam.visible=light.core.visible=!target.up;light.beam.position.y=light.core.position.y=13;light.ring.visible=!!target.walk;light.ring.position.y=host.floorY+.12;}
    }
    function swipe(hand,r,dir,phase){// one finger stroke inside a rectangle
        const k=clamp(phase/.72),e=k*k*(3-2*k),gone=phase>.86,len=Math.min(r.w*.52,r.h*.30,130),cx=r.x+r.w/2,cy=r.y+r.h/2,vx=dir==='right'?1:dir==='left'?-1:0,vy=dir==='up'?-1:dir==='down'?1:0,x0=cx-vx*len/2,y0=cy-vy*len/2,x=x0+vx*len*e,y=y0+vy*len*e;
        hand.hidden=false;hand.style.left=x+'px';hand.style.top=y+'px';hand.style.opacity=gone?0:1;return {x0,y0,x,y,gone,vx,vy,len:len*e};
    }
    function place(){// short landscape screens: sit between the status panel and the map
        const W=el.clientWidth,short=W>el.clientHeight&&el.clientHeight<=560,a=short&&host.zones.status?rect(host.zones.status):null,b=short&&host.zones.map?rect(host.zones.map):null,x0=a&&a.w?a.x+a.w+8:0,x1=b&&b.w?b.x-8:W;
        const fit=short&&x1-x0>230;card.style.left=fit?(x0+x1)/2+'px':'';card.style.width=fit?Math.min(430,x1-x0)+'px':'';return fit?{x0,x1}:null;}
    function draw(s,dir){
        const gap=place();
        const phase=(t%1.7)/1.7,show=!won;zone.hidden=ring.hidden=trail.hidden=side.hidden=hands[0].hidden=hands[1].hidden=true;if(!show)return;
        if(dir==='left'||dir==='right'){side.hidden=false;side.textContent=dir==='left'?'‹‹‹':'›››';side.style[dir]=(gap?(dir==='left'?gap.x0:el.clientWidth-gap.x1)+4:10)+'px';side.style[dir==='left'?'right':'left']='auto';side.style.opacity=.6+.4*Math.sin(t*6);{const c=rect(card),low=c.y+c.h+6;side.style.top=(c.w>el.clientWidth*.7?low:el.clientHeight*(gap?.46:.34))+'px';}}
        if(!touch)return;
        if(s.hand){const z=rect(host.zones.look),c=rect(card),H=el.clientHeight,W=el.clientWidth,land=W>H,f=rect(host.zones.fire),top=land?H*.12:c.y+c.h+10,bot=land?H-16:f.y-14,r={x:z.x+6,y:top,w:z.w-(land?W-f.x+10:12),h:bot-top};zone.hidden=false;Object.assign(zone.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});
            const d=s.hand==='auto'?dir:dir||s.hand;if(d){const q=swipe(hands[0],r,d,phase);trail.hidden=q.gone;trail.style.left=q.x0+'px';trail.style.top=(q.y0-6)+'px';trail.style.width=q.len+'px';trail.style.transform='rotate('+Math.atan2(q.vy,q.vx)+'rad)';trail.style.background='linear-gradient(90deg,#63e8c400,#63e8c4)';}}
        if(s.move){const r=rect(host.zones.move);ring.hidden=false;Object.assign(ring.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});swipe(hands[1],{x:r.x,y:r.y-r.h*.30,w:r.w,h:r.h*1.25},s.move,phase);}
        if(s.fire){const r=rect(host.zones.fire);ring.hidden=false;Object.assign(ring.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});hands[0].hidden=false;const k=Math.abs(Math.sin(t*3.4));hands[0].style.left=r.x+r.w/2+'px';hands[0].style.top=r.y+r.h/2+10*k+'px';hands[0].style.opacity=1;}
    }
    function update(dt){
        if(over)return;t+=dt;const s=list[i],v=host.view(),p=host.camera.position;let done=0,dir=null;
        if(target){const dx=target.x-p.x,dz=target.z-p.z,dist=Math.hypot(dx,dz),off=wrap(Math.atan2(-dx,-dz)-v.yaw),deg=off*180/Math.PI;
            if(target.walk){done=clamp(1-(dist-1.7)/from);if(dist>1.7&&Math.abs(deg)>16)dir=deg>0?'left':'right';if(dist<=1.9)done=1;}
            else{const pe=(Math.atan2(target.y-p.y,dist)-v.pitch)*180/Math.PI,err=target.up?Math.max(Math.abs(pe),Math.abs(deg)*.6):Math.abs(deg),lim=target.up?11:10;if(from===null)from=Math.max(err,lim+1);
                if(err<=lim){hold+=dt;done=hold>.22?1:.95;}else{hold=0;done=clamp(1-(err-lim)/(from-lim),0,.95);}
                if(Math.abs(deg)>(target.up?16:lim))dir=s.id==='behind'&&Math.abs(deg)>120?'right':deg>0?'left':'right';else if(target.up&&Math.abs(pe)>lim)dir=pe>0?'up':'down';}
            const y=target.walk?host.floorY+1.7:target.y;light.orb.position.y=light.halo.position.y=y;light.orb.rotation.y=t*2;light.halo.lookAt(p.x,y,p.z);light.halo.scale.setScalar(1+.12*Math.sin(t*4));light.ring.scale.setScalar(1+.06*Math.sin(t*4));}
        else done=host.shots()!==shots?1:0;
        bar.style.width=Math.round(done*100)+'%';
        if(done>=1&&!won){won=.001;el.classList.add('atut-ok');$('.atut-title').textContent=i===list.length-1?(touch?'Ready! FIRE to attack':'Ready! Click to attack'):'Good!';bar.style.width='100%';}
        draw(s,dir);
        if(won){won+=dt;if(won>(i===list.length-1?1.6:.55))next();}
    }
    next();
    return {update,stop(){if(over)return;over=true;calm();host.scene.remove(light);light.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});el.remove();},get step(){return list[i]&&list[i].id;},el};
}};
})(typeof window==='undefined'?globalThis:window);
