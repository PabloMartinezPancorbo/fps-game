/* ArenaQuality: one graphics setting (low, high, ultra) that any module can read.
   ArenaQuality.now -> the active preset; ArenaQuality.set(name); ArenaQuality.on(fn) is told about changes. */
(function(root){
'use strict';
const P={
    low:  {name:'low',  budget:1.35e6,floor:.55,bloom:false,shadow:1024,reflect:0,  full:false,lights:0,near:0, rain:.35},
    high: {name:'high', budget:3.0e6, floor:.85,bloom:true, shadow:2048,reflect:.36,full:false,lights:2,near:16,rain:.7},
    ultra:{name:'ultra',budget:5.6e6, floor:.90,bloom:true, shadow:4096,reflect:.55,full:true, lights:2,near:48,rain:1}
},KEY='fps-arena-graphics-v1',subs=[],Q={presets:P,now:P.high};
try{const s=root.localStorage&&root.localStorage.getItem(KEY);if(P[s])Q.now=P[s];}catch(_){}
Q.set=n=>{if(!P[n]||Q.now===P[n])return;Q.now=P[n];try{root.localStorage.setItem(KEY,n);}catch(_){}for(const f of subs)f(Q.now);};
Q.on=f=>{subs.push(f);};
// menu control: any radio group named "graphics"
Q.bind=doc=>{for(const i of doc.querySelectorAll('input[name="graphics"]')){i.checked=i.value===Q.now.name;i.addEventListener('change',()=>i.checked&&Q.set(i.value));}};
root.ArenaQuality=Q;if(typeof module!=='undefined'&&module.exports)module.exports=Q;
})(typeof window==='undefined'?globalThis:window);
