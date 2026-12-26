// The hero and the seven bosses in a dusk arena, at the game's own scale. First a line-up, then each boss from the hero's own eyes, with a blaster in hand.
// Models are lighter copies of the ones in art/boss.
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const X = { 0: 0, 3: 5, 4: 11.5, 7: 19, 1: 28, 2: 41, 6: 58, 5: 84 }, YAW = { 2: 1.05 }, EYE = 1.68;
// how each boss arrives, how long it takes, where the sights rest (share of its height) and whether it shoots back
const ACT = { 1: ['drop', .55, .62, 1], 2: ['rise', 1.5, .8, 0], 3: ['form', 1, .6, 1], 7: ['drop', .55, .6, 0], 4: ['form', .6, .62, 0], 5: ['rise', 2.8, .3, 1], 6: ['form', 1.6, .34, 1] };
const mix = T.MathUtils.lerp, sm = T.MathUtils.smoothstep, clamp = T.MathUtils.clamp;

export async function lineup(canvas, big) {
  const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r };
  const meta = await (await get('lineup.json')).json(), buf = await new Response((await get('lineup.bin')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .5, 900), HAZE = new T.Color('#4a1c33');
  ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; scene.fog = new T.Fog(HAZE, 80, 320);
  const time = { value: 0 };

  // light: warm key, crimson rim from behind, cold rim from the side
  scene.add(new T.HemisphereLight('#a9b6ff', '#3a1626', 1.5));
  const key = new T.DirectionalLight('#ffd2b0', 3.6); key.position.set(-38, 62, 58); key.target.position.set(26, 6, 0); key.castShadow = true; key.shadow.mapSize.setScalar(big ? 4096 : 2048); Object.assign(key.shadow.camera, { left: -62, right: 62, top: 48, bottom: -34, near: 10, far: 170 }); key.shadow.bias = -.0006; key.shadow.normalBias = .05; scene.add(key, key.target);
  const rim = new T.DirectionalLight('#ff3b4e', 4.4); rim.position.set(40, 18, -50); scene.add(rim);
  const cold = new T.DirectionalLight('#5f8dff', 2.4); cold.position.set(-60, 24, -30); scene.add(cold);

  // sky
  const sky = new T.Mesh(new T.SphereGeometry(600, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { haze: { value: HAZE }, top: { value: new T.Color('#070a18') }, glow: { value: new T.Color('#c2423a') } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 haze,top,glow;varying vec3 d;void main(){float h=max(d.y,0.);vec3 c=mix(haze,top,smoothstep(0.,.42,h));c=mix(c,vec3(.012,.01,.028),1.-smoothstep(-.03,0.,d.y));c+=glow*exp(-abs(d.y)*22.)*.5*(.55+.45*smoothstep(-1.,1.,d.x));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); scene.add(sky);

  // floor with a faint arena grid
  const floorMat = new T.MeshStandardMaterial({ color: '#232338', roughness: .86, metalness: .12, transparent: true, opacity: .8 });
  floorMat.onBeforeCompile = s => { s.vertexShader = 'varying vec3 wp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = 'varying vec3 wp;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec2 g=abs(fract(wp.xz/5.)-.5)/fwidth(wp.xz/5.);float l=1.-min(min(g.x,g.y),1.);totalEmissiveRadiance+=vec3(.55,.08,.12)*l*.35*(1.-smoothstep(30.,190.,distance(wp.xz,vec2(34.,0.))));') };
  const floor = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), floorMat); floor.receiveShadow = true; floor.renderOrder = -2; scene.add(floor);

  // towers on the horizon, with lit slits
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const box = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), towers = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: '#160f24' }), 90), slits = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: new T.Color('#ff5a3c').multiplyScalar(1.6) }), 90), o3 = new T.Object3D();
  for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2 + rnd() * .05, r = 190 + rnd() * 70, w = 5 + rnd() * 9, h = 8 + rnd() * rnd() * 46; o3.position.set(34 + Math.cos(a) * r, 0, Math.sin(a) * r); o3.rotation.y = -a; o3.scale.set(w, h, w); o3.updateMatrix(); towers.setMatrixAt(i, o3.matrix); o3.position.set(34 + Math.cos(a) * (r - w * .52), h * .25, Math.sin(a) * (r - w * .52)); o3.scale.set(.35, h * (.2 + rnd() * .45), .35); o3.updateMatrix(); slits.setMatrixAt(i, o3.matrix) }
  scene.add(towers, slits);
  const PY = 34, pylons = new T.InstancedMesh(box, new T.MeshStandardMaterial({ color: '#1d1a2c', roughness: .7, metalness: .3 }), PY), strips = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: new T.Color('#ff3b3b').multiplyScalar(1.8) }), PY);
  for (let i = 0; i < PY; i++) { const x = -40 + i * 5 + rnd() * 3, z = -38 - rnd() * 34, h = 3 + rnd() * rnd() * 15; o3.rotation.set(0, 0, 0); o3.position.set(x, 0, z); o3.scale.set(2.2, h, 2.2); o3.updateMatrix(); pylons.setMatrixAt(i, o3.matrix); o3.position.set(x, h * .15, z + 1.12); o3.scale.set(.16, h * .7, .06); o3.updateMatrix(); strips.setMatrixAt(i, o3.matrix) }
  scene.add(pylons, strips);
  const beams = [], bg = new T.CylinderGeometry(7, .6, 150, 20, 1, true).translate(0, 75, 0), bm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float h;varying float e;void main(){h=uv.y;vec3 n=normalize(normalMatrix*normal);vec4 v=modelViewMatrix*vec4(position,1.);e=abs(dot(n,normalize(v.xyz)));gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float h;varying float e;void main(){gl_FragColor=vec4(1.,.35,.38,pow(max(0.,1.-h),1.6)*e*e*.2);}' });
  for (let i = 0; i < 6; i++) { const b = new T.Mesh(bg, bm); b.position.set(-50 + i * 34, 0, -92 - (i % 2) * 24); scene.add(b); beams.push(b) }

  // the models: each can dissolve in and out, with a hot edge
  const make = (u, up) => {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .42, side: T.DoubleSide }), H = 'float h3(vec3 p){return fract(sin(dot(floor(p),vec3(12.9898,78.233,37.719)))*43758.5453);}\n';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, { uUp: { value: up } });
      s.vertexShader = 'uniform float uDie;varying vec3 op;varying float wy;\n' + H + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nop=position;float hd=h3(position*2.2);transformed+=normal*uDie*hd*1.5+vec3(0.,uDie*uDie*hd*2.,0.);wy=(modelMatrix*vec4(transformed,1.)).y;');
      s.fragmentShader = 'uniform float uShow,uHitA,uUp;uniform vec3 uHit;varying vec3 op;varying float wy;\n' + H + s.fragmentShader.replace('#include <color_fragment>', 'if(wy*uUp<-.01)discard;float n=h3(op*7.)*.35+h3(op*1.7)*.65;if(uShow<.999&&n>uShow)discard;vec3 own=vColor.rgb*vColor.rgb;diffuseColor.rgb*=own*1.7+.012;').replace('#include <emissivemap_fragment>', 'float hr=distance(op,uHit);totalEmissiveRadiance+=own*vColor.a*1.8+(uShow<.999?vec3(3.,.5,.25)*smoothstep(uShow-.1,uShow,n):vec3(0.))+vec3(2.4,.8,.25)*uHitA*(exp(-hr*hr*9.)+.012);').replace('#include <opaque_fragment>', 'outgoingLight=min(outgoingLight,vec3(5.));\n#include <opaque_fragment>')
    }; return m
  };
  const stops = {}, all = {};
  for (const m of meta) {
    const g = new T.BufferGeometry(), q = new Uint16Array(buf, m.at[0], m.n * 3), p = new Float32Array(m.n * 3), lift = m.tier === 5 ? 0 : -m.lo[1]; for (let i = 0; i < p.length; i++) p[i] = q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]) + m.lo[i % 3];
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(buf, m.at[1], m.n * 4), 4, true)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(buf, m.at[3], m.n * 4), 4), 3, 0, true)); g.setIndex(new T.BufferAttribute(new Uint32Array(buf, m.at[2], m.t * 3), 1)); g.translate(-(m.lo[0] + m.hi[0]) / 2, lift, -(m.lo[2] + m.hi[2]) / 2); g.rotateY((YAW[m.tier] || 0) + Math.PI);
    const show = { value: calm ? 1 : 0 }, u = { uShow: show, uDie: { value: 0 }, uHit: { value: new T.Vector3() }, uHitA: { value: 0 } }, o = new T.Mesh(g, make(u, 1)), r = new T.Mesh(g, make(u, -1)); o.castShadow = o.receiveShadow = true; o.position.x = X[m.tier]; o.frustumCulled = r.frustumCulled = false; scene.add(o, r); all[m.tier] = { o, r, show, u, t: 9, hp: m.health, max: m.health, dead: 0 }; g.computeBoundingBox(); const b = g.boundingBox; stops[m.tier] = { x: X[m.tier], h: b.max.y, w: b.max.x - b.min.x, d: b.max.z - b.min.z };
  }

  // the serpent's head, so it can turn to face you
  const sn = new T.Vector3(); { const p = all[2].o.geometry.attributes.position, h = stops[2].h; let n = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > h * .8) { sn.x += p.getX(i); sn.y += p.getY(i); sn.z += p.getZ(i); n++ } sn.divideScalar(n) }
  const snR = Math.hypot(sn.x, sn.z), snTurn = .12 - Math.atan2(sn.x, sn.z), snAt = new T.Vector3(Math.sin(.12) * snR, sn.y, Math.cos(.12) * snR);

  // a ring of light under whoever is in focus
  const ring = new T.Mesh(new T.RingGeometry(.94, 1, 96).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color('#ff4a32').multiplyScalar(2.4), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })), halo = new T.Mesh(new T.PlaneGeometry(2.8, 2.8).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying vec2 u;void main(){float r=length(u)*1.4;gl_FragColor=vec4(1.,.16,.12,a*.3*exp(-pow(r-1.,2.)*14.));}' })); scene.add(ring, halo);

  // embers
  const N = big ? 900 : 300, ep = new Float32Array(N * 3); for (let i = 0; i < N; i++) ep.set([-40 + rnd() * 160, rnd() * 40, -45 + rnd() * 90], i * 3);
  const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.BufferAttribute(ep, 3));
  const px = { value: 1 }, embers = new T.Points(eg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: time, px }, vertexShader: 'uniform float t,px;varying float a;void main(){vec3 p=position;float k=fract(sin(p.x*91.7+p.z*47.3)*4375.5);p.y=mod(p.y+t*(.6+k*1.6),40.);p.x+=sin(t*.4+k*30.)*1.5;vec4 v=modelViewMatrix*vec4(p,1.);a=(1.-p.y/40.)*(.35+.65*k);gl_PointSize=clamp(px*(55.+90.*k)/-v.z,1.,7.*px);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(2.2,.7,.25,a*max(0.,1.-d));}' })); embers.frustumCulled = false; scene.add(embers);

  // height marks behind the line
  const marks = new T.Group(); scene.add(marks);
  for (const y of [10, 20, 30]) { const l = new T.Mesh(new T.PlaneGeometry(150, .07), new T.MeshBasicMaterial({ color: '#ffb6a8', fog: false, transparent: true, opacity: .26, depthWrite: false })); l.position.set(98, y, -16); marks.add(l); const c = document.createElement('canvas'); c.width = 256; c.height = 96; const k = c.getContext('2d'); k.font = '700 78px "Saira Condensed",sans-serif'; k.fillStyle = '#f6d9d4'; k.fillText(y + ' m', 4, 76); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; for (const x of [39, 66]) { const s = new T.Mesh(new T.PlaneGeometry(4.6, 1.72), new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: .8, fog: false, depthWrite: false })); s.position.set(x, y + 1.1, -16); s.userData.x = x; marks.add(s) } }

  // glow, on computers only, and dropped if frames get slow
  let composer = null;
  if (big) { composer = new EffectComposer(ren, new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, samples: 4 })); composer.addPass(new RenderPass(scene, cam)); composer.addPass(new UnrealBloomPass(new T.Vector2(2, 2), .38, .5, 1.05)); composer.addPass(new OutputPass()) }

  // the blaster, straight from the game
  const gun = new T.Group(), tip = new T.Vector3(0, .02, -.74), flash = new T.Mesh(new T.PlaneGeometry(.5, .5), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying vec2 u;void main(){float r=length(u),k=atan(u.y,u.x);gl_FragColor=vec4(3.,1.5,.6,a*max(0.,1.-r)*(.5+.5*abs(cos(k*3.))));}' })); flash.position.copy(tip); gun.add(flash); gun.visible = false; cam.add(gun); scene.add(cam);
  new GLTFLoader().loadAsync('../art/guns.glb?v=5').then(g => { const m = g.scene.getObjectByName('blaster'); m.position.set(0, 0, 0); m.material.emissiveIntensity = .45; m.frustumCulled = false; gun.add(m); S.dirty = 1 }).catch(() => { });

  // bolts, sparks and a shock ring
  const add = c => new T.MeshBasicMaterial({ color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), bolts = Array.from({ length: 10 }, () => { const m = new T.Mesh(new T.BoxGeometry(.05, .05, 1), add(new T.Color('#ff9a4a').multiplyScalar(4))); m.visible = false; scene.add(m); return { m, t: 1, a: new T.Vector3(), b: new T.Vector3(), done: null } });
  const SN = big ? 1400 : 700, sp = new Float32Array(SN * 3), sv = new Float32Array(SN * 3), sl = new Float32Array(SN); let si = 0, live = 0; const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('life', new T.BufferAttribute(sl, 1));
  const sparks = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { px }, vertexShader: 'attribute float life;uniform float px;varying float a;void main(){a=clamp(life,0.,1.);vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=a<=0.?0.:clamp(px*70./-v.z,1.5*px,9.*px);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(3.,.7+a*1.1,.2+a*.5,a*max(0.,1.-d));}' })); sparks.frustumCulled = false; scene.add(sparks);
  const R = () => Math.random() - .5, burst = (p, n, v, spread = 0, up = .4) => { if (calm) return; for (let i = 0; i < n; i++) { const k = si++ % SN * 3; sp[k] = p.x + R() * spread; sp[k + 1] = Math.max(.05, p.y + R() * spread); sp[k + 2] = p.z + R() * spread; sv[k] = R() * v; sv[k + 1] = (R() + up) * v; sv[k + 2] = (R() + .15) * v; sl[k / 3] = .5 + Math.random() * .9 } live = 1.6 };
  const wave = new T.Mesh(new T.RingGeometry(.86, 1, 80).rotateX(-Math.PI / 2), add(new T.Color('#ff7a4a').multiplyScalar(2))); wave.visible = false; scene.add(wave); let wt = 9;
  const orb = new T.Mesh(new T.SphereGeometry(.42, 20, 14), new T.MeshBasicMaterial({ color: new T.Color('#ff4a5a').multiplyScalar(3) })); orb.visible = false; scene.add(orb); const oa = new T.Vector3(), ob = new T.Vector3(); let ot = 9, next = 3;

  const cur = { x: 34, y: 12, d: calm ? 130 : 210, a: calm ? 0 : -.7 }, P = new T.Vector3(), L = new T.Vector3(), tp = new T.Vector3(), tl = new T.Vector3(), v = new T.Vector3(), was = new T.Vector3(), ray = new T.Raycaster(), nd = new T.Vector2(), FACE = new T.Vector3(), say = {};
  { const p = all[0].o.geometry.attributes.position, h = stops[0].h; let n = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > h * .9) { FACE.x += p.getX(i); FACE.y += p.getY(i); FACE.z += p.getZ(i); n++ } FACE.divideScalar(n); FACE.y -= .08 }
  const S = { stops, who: null, dive: 0, drag: 0, look: { x: 0, y: 0 }, aim: null, dirty: 1, meta, all, on: (n, ...a) => say[n]?.(...a), say };
  S.size = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, S.low ? 1 : big ? 1.6 : 1.5); ren.setPixelRatio(dpr); ren.setSize(r.width, r.height, false); composer?.setPixelRatio(dpr); composer?.setSize(r.width, r.height); px.value = dpr; S.w = r.width; S.h = r.height; cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); S.dirty = 1 };
  let shown = null, eye = false, age = 0, slow = 0, frames = 0, shake = 0, kick = 0, cool = 0, fov = 32, oq = 0, oo = 0, speed = 0, walk = 0;
  const spot = t => t === 2 ? v.copy(snAt).setX(X[2] + snAt.x) : v.set(X[t] + (t === 1 ? .75 : 0), stops[t].h * ACT[t][2], stops[t].d * .3), quake = n => { if (!calm) shake = Math.max(shake, n) }, home = m => { m.o.position.y = 0; m.u.uDie.value = 0; m.hp = m.max; m.dead = 0; m.o.rotation.y = m.r.rotation.y = 0 };
  const enter = t => { const m = all[t]; home(m); if (t === 2) m.o.rotation.y = m.r.rotation.y = snTurn; m.t = calm ? 9 : eye ? -.35 : -.95; m.landed = calm; m.show.value = calm ? 1 : 0; next = 3.4; ot = 9; orb.visible = false; S.on('hp', 1, m.max) };

  // one shot. Without a pointer, the sights sit on the boss.
  S.fire = () => {
    const m = all[S.who]; if (!m || S.who === 0 || cool > 0) return; cool = .13; kick = 1; flash.material.uniforms.a.value = 1; flash.rotation.z = Math.random() * 3; S.dirty = 1;
    cam.updateMatrixWorld(); if (S.aim) nd.copy(S.aim); else { const p = spot(S.who).project(cam); nd.set(p.x + R() * .02, p.y + R() * .02) } ray.setFromCamera(nd, cam);
    const up = m.t >= ACT[S.who][1] && !m.dead, hit = up ? ray.intersectObject(m.o, false)[0] : null, to = hit ? hit.point.clone() : ray.ray.direction.y < -.01 ? ray.ray.at(Math.min(120, -ray.ray.origin.y / ray.ray.direction.y), new T.Vector3()) : ray.ray.at(120, new T.Vector3()), who = S.who;
    const land = () => {
      if (!hit) { if (to.y < .1) burst(to, 14, 5); return } if (S.who !== who || m.dead) return;
      const soft = who !== 2 || hit.point.y > stops[2].h * .58, c = m.o.geometry.attributes.color, crit = who === 5 && Math.max(c.getW(hit.face.a), c.getW(hit.face.b), c.getW(hit.face.c)) > .4;
      m.u.uHit.value.copy(m.o.worldToLocal(hit.point.clone())); m.u.uHitA.value = soft ? 1 : .25; burst(to, soft ? 26 : 8, soft ? 9 : 4); S.on('hit', soft, crit); if (!soft) return;
      m.hp = Math.max(0, m.hp - m.max / (who === 6 ? 22 : 15) * (crit ? 2.5 : 1)); if (m.hp < 1) m.hp = 0; S.on('hp', m.hp / m.max, m.hp);
      if (!m.hp) { m.dead = .001; quake(1); const s = stops[who]; if (!calm) for (let i = 0; i < 7; i++) burst(v.set(X[who] + R() * s.w * .6, s.h * (.15 + i * .12), R() * s.d * .5), 70, 16, s.h * .2); ring0(who, Math.max(s.w, s.d) * 1.8); S.on('down') }
    };
    if (calm) return land(); const b = bolts.find(b => b.t >= 1); if (!b) return land(); gun.updateMatrixWorld(); b.a.copy(gun.localToWorld(tip.clone())); b.b.copy(to); b.t = 0; b.k = 1 / clamp(b.a.distanceTo(to) / 190, .04, .3); b.done = land
  };
  let wr = 1; const ring0 = (t, r) => { if (calm) return; wt = 0; wr = r; wave.position.set(X[t], .06, 0) };

  S.frame = (dt, snap) => {
    const tall = cam.aspect < 1, s = stops[S.who], hero = all[0].o; let moving = 0; age += dt; if (!calm) time.value += dt;
    if (shown !== S.who) { if (s) enter(S.who); else for (const t in all) { home(all[t]); all[t].t = 9 } if (!!s !== eye || snap) { eye = !!s; P.set(0, 0, 0); S.on('cut', eye) } shown = S.who; ren.shadowMap.needsUpdate = true; S.dirty = 1 }

    // where the camera wants to be
    let wf, wq, wo; const lx = S.look.x, ly = S.look.y, tt = time.value;
    if (s) { // through the hero's eyes
      wf = tall ? 66 : 62; const f = Math.tan(wf * Math.PI / 360), d = S.who === 2 ? snAt.z + (tall ? 8.5 : 7) : Math.max(4.6, s.h * .62, s.w / 2 / f / cam.aspect * (tall ? .92 : 1.25)) + s.d * .42, a = -lx * .07 + S.drag * .5; wq = tall ? 0 : .15; wo = tall ? .13 : -.02;
      tp.set(s.x + Math.sin(S.drag * .8) * d * .5 + (calm ? 0 : Math.sin(tt * .5) * .12), EYE + (calm ? 0 : Math.sin(tt * 1.3) * .018), s.d * 0 + d); const pitch = Math.atan2(s.h * .5 - EYE, S.who === 2 ? 7 : d) + ly * .05, yaw = Math.atan2(s.x - tp.x, tp.z) + a * .2 - lx * .02; tl.set(tp.x + Math.sin(yaw) * 10, tp.y + Math.tan(pitch) * 10, tp.z - Math.cos(yaw) * 10)
    } else { // the line-up, and the dive into the hero's eyes
      const f = Math.tan(16 * Math.PI / 180), to = tall ? { x: 30, y: 11.5, d: 50.4, a: -1.45, e: 2.7 } : { x: 40, y: 12, d: Math.max(20 / f, 56 / f / cam.aspect), a: -.14, e: 6 }; to.a += S.drag * (tall ? .25 : 1) + (calm ? 0 : Math.sin(tt * .16) * .025); const k = calm || snap ? 1 : 1 - Math.exp(-dt * 2.4); for (const n in to) { cur[n] ??= to[n]; if (Math.abs(to[n] - cur[n]) > 1e-3) { cur[n] += (to[n] - cur[n]) * k; moving = 1 } }
      const u = calm ? 0 : S.dive, e = sm(u, 0, .96), g = sm(u, 0, .6); tl.set(cur.x, cur.y, 0); tp.set(cur.x + Math.sin(cur.a) * cur.d, cur.e, Math.cos(cur.a) * cur.d).sub(tl); const D = tp.length(); tp.normalize().lerp(v.set(.12, .03, 1), g).normalize(); tl.lerp(FACE, g); tp.multiplyScalar(Math.pow(D, 1 - e) * Math.pow(.75, e)).add(tl); wf = mix(tall ? 46 : 32, 50, e); wq = mix(tall ? .1 : .02, tall ? 0 : .14, g); wo = mix(tall ? -.045 : .02, 0, g)
    }
    was.copy(P); if (!P.lengthSq() || calm || snap) { P.copy(tp); L.copy(tl); fov = wf; oq = wq; oo = wo; if (was.distanceTo(P) > 1e-3) moving = 1 } else { const k = 1 - Math.exp(-dt * (s ? 3.4 : 9)); P.lerp(tp, k); L.lerp(tl, k); fov = mix(fov, wf, k); oq = mix(oq, wq, k); oo = mix(oo, wo, k) }
    if (dt > 0) speed = mix(speed, s && !snap ? Math.min(40, was.distanceTo(P) / dt) : 0, .3); walk += dt * Math.min(14, speed);

    // who is on stage, and how they got there
    let i = 0; for (const t of [0, 3, 4, 7, 1, 2, 6, 5]) {
      const m = all[t], o = m.o, w0 = m.show.value, y0 = o.position.y, on = !s || t === S.who; if (s && t === S.who) {
        m.t += dt; const [how, T1] = ACT[t], k = clamp(m.t / T1, 0, 1), h = stops[t].h;
        if (how === 'form') m.show.value = k; else m.show.value = m.t > 0 ? 1 : 0; o.position.y = how === 'drop' ? 34 * (1 - k * k) : how === 'rise' ? -h * 1.02 * Math.pow(1 - k, 2.2) : 0;
        if (m.t > 0 && k < 1 && how !== 'drop') { quake(how === 'rise' ? h * .008 : .08); if (Math.random() < dt * 40) { const an = Math.random() * 6.28; burst(v.set(X[t] + Math.cos(an) * stops[t].w * .45, .1, Math.sin(an) * stops[t].d * .45), 9, 8, .6, .7) } }
        if (k >= 1 && !m.landed) { m.landed = 1; if (how === 'drop') { quake(1); ring0(t, Math.max(stops[t].w, stops[t].d) * 1.9); for (let j = 0; j < 14; j++) { const an = j / 14 * 6.28; burst(v.set(X[t] + Math.cos(an) * stops[t].w * .5, .1, Math.sin(an) * stops[t].d * .5), 16, 9, .5, .5) } } S.on('ready') }
        if (m.dead) { m.dead += dt; m.show.value = calm ? 0 : clamp(1 - m.dead / 1.1, 0, 1); m.u.uDie.value = calm ? 0 : Math.min(1.2, m.dead); moving = 1; if (m.dead > 2.6) enter(t) }
      } else if (calm || snap) m.show.value = on ? 1 : 0; else if (on ? age > i * .16 : 1) m.show.value = clamp(w0 + (on ? dt * 1.4 : -dt * 2.4), 0, 1);
      i++; if (t === 0 && !s && S.dive > .985 && !calm) m.show.value = 0;
      if (m.u.uHitA.value > .004) { m.u.uHitA.value *= Math.exp(-dt * 9); moving = 1 } else m.u.uHitA.value = 0;
      const vis = m.show.value > 0, cast = m.show.value > .5; if (o.visible !== vis || o.castShadow !== cast || y0 !== o.position.y) { o.visible = vis; o.castShadow = cast; ren.shadowMap.needsUpdate = true; moving = 1 } if (w0 !== m.show.value) moving = 1;
      if (!calm && t !== 2 && t !== 5 && t !== 6) { const w = Math.sin(tt * 1.5 + t * 1.7); o.scale.y = 1 + w * .007; if ((t === 3 || t === 4) && !m.dead) o.position.y = .1 + w * .08 }
      m.r.visible = vis; m.r.position.set(o.position.x, -o.position.y, o.position.z); m.r.scale.y = -o.scale.y
    }

    // shots, sparks, shock ring, return fire
    cool -= dt; kick *= Math.exp(-dt * 12); const fl = flash.material.uniforms.a; fl.value = fl.value < .02 ? 0 : fl.value * Math.exp(-dt * 26); if (cool > 0 || kick > .01) moving = 1;
    for (const b of bolts) { if (b.t >= 1) { b.m.visible = false; continue } b.t += dt * b.k; const e = Math.min(1, b.t), len = b.a.distanceTo(b.b); b.m.visible = true; b.m.position.lerpVectors(b.a, b.b, e); b.m.lookAt(b.b); b.m.scale.z = Math.min(5, len * .4); if (b.t >= 1) { b.m.visible = false; b.done() } }
    if (live > 0) { live -= dt; for (let k = 0; k < SN; k++) if (sl[k] > 0) { sl[k] -= dt; const j = k * 3; sv[j + 1] -= 13 * dt; sp[j] += sv[j] * dt; sp[j + 1] += sv[j + 1] * dt; sp[j + 2] += sv[j + 2] * dt; if (sp[j + 1] < .03) { sp[j + 1] = .03; sv[j + 1] *= -.35 } } sg.attributes.position.needsUpdate = sg.attributes.life.needsUpdate = true }
    wt += dt; wave.visible = wt < .8; if (wave.visible) { wave.scale.setScalar(.5 + wr * (1 - Math.pow(1 - wt / .8, 3))); wave.material.opacity = 1 - wt / .8 }
    if (s && !calm && ACT[S.who][3] && all[S.who].landed && !all[S.who].dead) { next -= dt; if (next < 0) { next = 3.6 + Math.random() * 1.6; ot = 0; oa.copy(spot(S.who)); ob.copy(P).add(v.set((Math.random() < .5 ? -1 : 1) * 1.1, .5, 1)) } }
    ot += dt / 1.15; const flying = ot < 1 && s; if (orb.visible && !flying && s) { quake(.35); S.on('near') } orb.visible = !!flying; if (flying) { orb.position.lerpVectors(oa, ob, ot * ot); orb.scale.setScalar(.5 + ot * .7) }

    if (calm && !moving && !S.dirty) return; S.dirty = 0;
    const rad = s ? Math.max(s.w, s.d) * .6 : 1, glow = s ? all[S.who].show.value : 0; ring.position.set(s ? s.x : 0, .04, 0); halo.position.set(ring.position.x, .03, 0); ring.scale.setScalar(rad * (1 + Math.sin(tt * 2) * .015)); halo.scale.copy(ring.scale); ring.material.opacity = glow * .8; halo.material.uniforms.a.value = glow;
    beams.forEach((b, j) => b.rotation.set(-.12, 0, Math.sin(tt * .13 + j * 1.9) * .42));

    // camera, weapon, picture
    shake *= Math.exp(-dt * 5); const q = shake * shake * .22 + shake * .05; cam.near = s ? .05 : S.dive > .5 ? .12 : .5; cam.fov = fov + Math.min(12, speed * .55); const far = P.distanceTo(L); marks.visible = !tall || !!s; for (const l of marks.children) if (l.userData.x) { l.visible = !s || l.userData.x === 39; l.position.x = s ? s.x + s.w * .5 + 4 : l.userData.x } ren.toneMappingExposure = 1.12 - (s || calm ? 0 : .5 * sm(S.dive, .4, .8)); scene.fog.near = s ? 34 : tall ? 70 : Math.max(60, far * .95); scene.fog.far = scene.fog.near + 300;
    cam.position.copy(P); if (s) cam.position.y += Math.abs(Math.sin(walk * .55)) * Math.min(.09, speed * .02); cam.position.x += R() * q; cam.position.y += R() * q; cam.lookAt(L); cam.rotation.z += R() * q * .05 - (s ? clamp((P.x - was.x) / Math.max(dt, .004) * .0016, -.05, .05) : 0);
    const W = ren.domElement.width, H = ren.domElement.height; cam.setViewOffset(W, H, -W * oq, H * oo, W, H);
    gun.visible = !!s; if (s) { gun.scale.setScalar(tall ? .72 : 1); const low = Math.min(.16, speed * .012); gun.position.set((tall ? .095 : .21) - lx * .012 + Math.sin(walk * .55) * .012, (tall ? -.215 : -.27) - low + Math.sin(tt * 1.3) * .003 - Math.abs(Math.cos(walk * .55)) * Math.min(.012, speed * .002), (tall ? -.5 : -.6) + kick * .07); const ax = S.aim ? S.aim.x - oq * 2 : 0, ay = S.aim ? S.aim.y - oo * 2 : 0; gun.rotation.set(ay * .22 + kick * .07 - low * 1.5, .06 - ax * .3, -.02) }
    cam.updateMatrixWorld(); if (s) { if (S.aim) S.on('aim', S.aim.x, S.aim.y); else { const p = spot(S.who).project(cam); S.on('aim', p.x, p.y) } }
    if (composer) composer.render(); else ren.render(scene, cam);
    if (dt > 0 && age > 4) { slow += dt; if (++frames === 90) { if (slow / frames > .034) { if (composer) { composer.dispose(); composer = null } else if (!S.low) { S.low = 1; S.size() } } slow = frames = 0 } }
  };
  ren.shadowMap.autoUpdate = false; ren.shadowMap.needsUpdate = true;
  S.size(); return S;
}
