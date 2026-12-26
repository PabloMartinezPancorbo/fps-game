// usage: node shot.cjs outprefix W H script.js
const {chromium}=require('playwright-core'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.env.ROOT||require('path').join(__dirname,'../..'),NM=process.env.THREE_DIR||'node_modules/three/';
const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',glb:'model/gltf-binary',png:'image/png',webp:'image/webp',jpg:'image/jpeg',json:'application/json',mp3:'audio/mpeg',mp4:'video/mp4'};
(async()=>{
 const srv=http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}let b=fs.readFileSync(f);if(f.endsWith('.html'))b=b.toString().replace('const game = new FPSGame','const game = window.game = new FPSGame').replace(/^/,'<script>window.__raf=window.requestAnimationFrame;window.requestAnimationFrame=f=>{window.__f=f;return 1}</script>');s.writeHead(200,{'content-type':mime[f.split('.').pop()]||'application/octet-stream'});s.end(b)}).listen(0);
 const port=srv.address().port;
 const br=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const W=+process.argv[3]||900,H=+process.argv[4]||506;
 const pg=await br.newPage({viewport:{width:W,height:H}});
 pg.on('pageerror',e=>console.log('PAGEERR',e.message));pg.on('console',m=>{if(['error','warning'].includes(m.type())||m.text().startsWith('T:'))console.log(m.type(),(/shader error/.test(m.text())?(t=>{const n=+(t.match(/ERROR: 0:(\d+)/)||[])[1];return t.slice(0,300)+' >>> '+t.split('\n').filter(l=>new RegExp('^('+[n-1,n,n+1].join('|')+'):').test(l)).join('\n')})(m.text()):m.text().slice(0,6000)))});
 await pg.route(/cdnjs|jsdelivr/,r=>{const u=r.request().url();const f=/three\.min\.js/.test(u)?NM+'build/three.min.js':NM+u.split('three@0.128.0/')[1];r.fulfill({path:f,contentType:'text/javascript'})});
 const t0=Date.now();await pg.goto(`http://localhost:${port}/shoot-the-shooters.html`);await pg.waitForFunction('window.game',null,{timeout:120000});console.log('loaded',Date.now()-t0);
 await pg.addScriptTag({content:`
 window.G=window.game;window.wait=ms=>new Promise(r=>setTimeout(r,ms));
 window.begin=async w=>{G.initCombatAudio=()=>{};G.initMusic=()=>{};G.assistantSay=()=>{};G.showAuraHologram=()=>{};G.startGame();G.cancelHeroShot&&G.cancelHeroShot();G.peacefulOpening=0;for(const e of G.enemies)G.disposeEnemy(e);G.enemies=[];G.gameState.wave=w;G.applyCampaignTheme(w,true);G.gameState.isPlaying=true;const s=document.createElement('style');s.textContent=window.HUD?'':'body>*:not(#gameContainer),#gameContainer>*:not(canvas){visibility:hidden!important}#gameCanvas{visibility:visible!important}';document.head.append(s)};
 window.shot=()=>{G.updateContactShadows();G.scene.updateMatrixWorld(true);G.renderWithBloom()};`});
 const code=(process.env.PRE||'')+fs.readFileSync(process.argv[5],'utf8');
 const save=async n=>{await pg.screenshot({path:process.argv[2]+n+'.jpg',type:'jpeg',quality:85,timeout:120000})};
 await pg.exposeFunction('save',save);await pg.exposeFunction('out',s=>fs.appendFileSync(process.env.OUT||'/tmp/teach.jsonl',s));
 await pg.evaluate(`(async()=>{${code}})()`);
 await br.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
