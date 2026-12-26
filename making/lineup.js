// The hero and the seven bosses in a dusk arena, at the game's own scale. Models are lighter copies of the ones in art/boss.
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const X = { 0: 0, 3: 5, 4: 11.5, 7: 19, 1: 28, 2: 41, 6: 58, 5: 84 }, YAW = { 2: 1.05 };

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
  const sky = new T.Mesh(new T.SphereGeometry(600, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { haze: { value: HAZE }, top: { value: new T.Color('#070a18') }, glow: { value: new T.Color('#c2423a') } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 haze,top,glow;varying vec3 d;void main(){float h=max(d.y,0.);vec3 c=mix(haze,top,smoothstep(0.,.42,h));c+=glow*exp(-h*22.)*.5*(.55+.45*smoothstep(-1.,1.,d.x));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); scene.add(sky);

  // floor with a faint arena grid
  const floorMat = new T.MeshStandardMaterial({ color: '#232338', roughness: .86, metalness: .12 });
  floorMat.onBeforeCompile = s => { s.vertexShader = 'varying vec3 wp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = 'varying vec3 wp;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec2 g=abs(fract(wp.xz/5.)-.5)/fwidth(wp.xz/5.);float l=1.-min(min(g.x,g.y),1.);totalEmissiveRadiance+=vec3(.55,.08,.12)*l*.35*(1.-smoothstep(30.,190.,distance(wp.xz,vec2(34.,0.))));') };
  const floor = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), floorMat); floor.receiveShadow = true; scene.add(floor);

  // towers on the horizon, with lit slits
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const box = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), towers = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: '#160f24' }), 90), slits = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: new T.Color('#ff5a3c').multiplyScalar(1.6) }), 90), o3 = new T.Object3D();
  for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2 + rnd() * .05, r = 190 + rnd() * 70, w = 5 + rnd() * 9, h = 8 + rnd() * rnd() * 46; o3.position.set(34 + Math.cos(a) * r, 0, Math.sin(a) * r); o3.rotation.y = -a; o3.scale.set(w, h, w); o3.updateMatrix(); towers.setMatrixAt(i, o3.matrix); o3.position.set(34 + Math.cos(a) * (r - w * .52), h * .25, Math.sin(a) * (r - w * .52)); o3.scale.set(.35, h * (.2 + rnd() * .45), .35); o3.updateMatrix(); slits.setMatrixAt(i, o3.matrix) }
  scene.add(towers, slits);

  // the models: each can dissolve in and out, with a hot edge
  const make = show => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .42, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uShow = show; s.vertexShader = 'varying vec3 op;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nop=position;'); s.fragmentShader = 'uniform float uShow;varying vec3 op;\nfloat h3(vec3 p){return fract(sin(dot(floor(p),vec3(12.9898,78.233,37.719)))*43758.5453);}\n' + s.fragmentShader.replace('#include <color_fragment>', 'float n=h3(op*7.)*.35+h3(op*1.7)*.65;if(uShow<.999&&n>uShow)discard;vec3 own=vColor.rgb*vColor.rgb;diffuseColor.rgb*=own*1.7+.012;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=own*vColor.a*1.8+(uShow<.999?vec3(3.,.5,.25)*smoothstep(uShow-.1,uShow,n):vec3(0.));') }; return m };
  const stops = {}, all = {};
  for (const m of meta) {
    const g = new T.BufferGeometry(), q = new Uint16Array(buf, m.at[0], m.n * 3), p = new Float32Array(m.n * 3), lift = m.tier === 5 ? 0 : -m.lo[1]; for (let i = 0; i < p.length; i++) p[i] = q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]) + m.lo[i % 3];
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(buf, m.at[1], m.n * 4), 4, true)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(buf, m.at[3], m.n * 4), 4), 3, 0, true)); g.setIndex(new T.BufferAttribute(new Uint32Array(buf, m.at[2], m.t * 3), 1)); g.translate(-(m.lo[0] + m.hi[0]) / 2, lift, -(m.lo[2] + m.hi[2]) / 2); g.rotateY((YAW[m.tier] || 0) + Math.PI);
    const show = { value: calm ? 1 : 0 }, o = new T.Mesh(g, make(show)); o.castShadow = o.receiveShadow = true; o.position.x = X[m.tier]; scene.add(o); all[m.tier] = { o, show }; g.computeBoundingBox(); const b = g.boundingBox; stops[m.tier] = { x: X[m.tier], h: b.max.y, w: b.max.x - b.min.x, d: b.max.z - b.min.z };
  }

  // a ring of light under whoever is in focus
  const ring = new T.Mesh(new T.RingGeometry(.94, 1, 96).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color('#ff4a32').multiplyScalar(2.4), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })), halo = new T.Mesh(new T.PlaneGeometry(2.8, 2.8).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying vec2 u;void main(){float r=length(u)*1.4;gl_FragColor=vec4(1.,.16,.12,a*.3*exp(-pow(r-1.,2.)*14.));}' })); scene.add(ring, halo);

  // embers
  const N = big ? 900 : 300, ep = new Float32Array(N * 3); for (let i = 0; i < N; i++) ep.set([-40 + rnd() * 160, rnd() * 40, -45 + rnd() * 90], i * 3);
  const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.BufferAttribute(ep, 3));
  const px = { value: 1 }, embers = new T.Points(eg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: time, px }, vertexShader: 'uniform float t,px;varying float a;void main(){vec3 p=position;float k=fract(sin(p.x*91.7+p.z*47.3)*4375.5);p.y=mod(p.y+t*(.6+k*1.6),40.);p.x+=sin(t*.4+k*30.)*1.5;vec4 v=modelViewMatrix*vec4(p,1.);a=(1.-p.y/40.)*(.35+.65*k);gl_PointSize=clamp(px*(55.+90.*k)/-v.z,1.,7.*px);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(2.2,.7,.25,a*max(0.,1.-d));}' })); embers.frustumCulled = false; scene.add(embers);

  // height marks behind the line
  const marks = new T.Group(); scene.add(marks);
  for (const y of [10, 20, 30]) { const l = new T.Mesh(new T.PlaneGeometry(150, .07), new T.MeshBasicMaterial({ color: '#ffb6a8', fog: false, transparent: true, opacity: .26, depthWrite: false })); l.position.set(98, y, -16); marks.add(l); const c = document.createElement('canvas'); c.width = 256; c.height = 96; const k = c.getContext('2d'); k.font = '700 78px "Saira Condensed",sans-serif'; k.fillStyle = '#f6d9d4'; k.fillText(y + ' m', 4, 76); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; for (const x of [39, 66]) { const s = new T.Mesh(new T.PlaneGeometry(4.6, 1.72), new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: .8, fog: false, depthWrite: false })); s.position.set(x, y + 1.1, -16); marks.add(s) } }

  // glow, on computers only, and dropped if frames get slow
  let composer = null;
  if (big) { composer = new EffectComposer(ren, new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, samples: 4 })); composer.addPass(new RenderPass(scene, cam)); composer.addPass(new UnrealBloomPass(new T.Vector2(2, 2), .38, .5, 1.05)); composer.addPass(new OutputPass()) }

  const cur = { x: 34, y: 12, d: calm ? 130 : 210, a: calm ? 0 : -.7 }, S = { stops, who: null, drag: 0, dirty: 1, meta };
  S.size = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, big ? 1.6 : 1.5); ren.setPixelRatio(dpr); ren.setSize(r.width, r.height, false); composer?.setPixelRatio(dpr); composer?.setSize(r.width, r.height); px.value = dpr; cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); S.dirty = 1 };
  let shown, age = 0, slow = 0, frames = 0;
  S.frame = (dt, snap) => {
    const tall = cam.aspect < 1, s = stops[S.who], f = Math.tan(16 * Math.PI / 180), fit = (w, h) => Math.max(h / 2 / f, w / 2 / f / cam.aspect), hero = all[0].o; let to;
    if (!calm) { time.value += dt; age += dt }
    if (shown !== S.who) { shown = S.who; hero.position.set(s ? s.x + s.w / 2 + Math.max(1.1, s.w * .06) : 0, 0, s ? Math.min(s.d / 2, 4) : 0); all[0].show.value = calm || snap ? 1 : 0; ren.shadowMap.needsUpdate = true; S.dirty = 1; if (!calm && !snap && age > 1) cur.d *= s ? 1.18 : .9 }
    if (s) { const w = s.w + 3.4; to = { x: s.x + .8, y: s.h * .5, d: fit(w * (tall ? 1.12 : 1.55), s.h * (tall ? 2.2 : 1.45)) + s.d * .4, a: .3, e: s.h * .34, o: tall ? .14 : 0, q: tall ? 0 : .17, fov: 32 } }
    else to = tall ? { x: 30, y: 11.5, d: 50.4, a: -1.45, e: 2.7, o: -.045, q: .1, fov: 46 } : { x: 40, y: 12, d: fit(112, 40), a: -.14, e: 6, o: .02, q: .02, fov: 32 };
    to.a += S.drag * (tall && !s ? .25 : 1) + (calm ? 0 : Math.sin(time.value * .16) * (s ? .09 : .025));
    const k = calm || snap ? 1 : 1 - Math.exp(-dt * 2.4); let moving = 0; for (const n in to) { cur[n] ??= to[n]; const v = to[n] - cur[n]; if (Math.abs(v) > 1e-3) { cur[n] += v * k; moving = 1 } }
    // bosses materialise one after another, and dissolve when another takes the stage
    let i = 0; for (const t of [0, 3, 4, 7, 1, 2, 6, 5]) { const m = all[t], want = !s || t === 0 || t === S.who ? 1 : 0, was = m.show.value; if (calm || snap) m.show.value = want; else if (age > i * .16 || s) m.show.value = T.MathUtils.clamp(was + (want ? dt : -dt) * 1.4, 0, 1); i++; if (was !== m.show.value) moving = 1; const vis = m.show.value > 0, cast = m.show.value > .5; if (m.o.visible !== vis || m.o.castShadow !== cast) { m.o.visible = vis; m.o.castShadow = cast; ren.shadowMap.needsUpdate = true; moving = 1 } }
    if (calm && !moving && !S.dirty) return; S.dirty = 0;
    // idle life. The Serpent and the fortress stay planted.
    if (!calm) for (const t of [0, 3, 4, 7, 1]) { const o = all[t].o, w = Math.sin(time.value * 1.5 + t * 1.7); o.scale.y = 1 + w * .007; if (t === 3 || t === 4) o.position.y = .12 + w * .1 }
    const rad = s ? Math.max(s.w, s.d) * .6 : 1; ring.position.set(s ? s.x : 0, .04, 0); halo.position.set(ring.position.x, .03, 0); ring.scale.setScalar(rad * (1 + Math.sin(time.value * 2) * .015)); halo.scale.copy(ring.scale); const glow = s ? all[S.who].show.value : 0; ring.material.opacity = glow * .8; halo.material.uniforms.a.value = glow;
    cam.fov = cur.fov; marks.visible = !tall || !!s; scene.fog.near = tall && !s ? 70 : cur.d * .95; scene.fog.far = scene.fog.near + 300; cam.position.set(cur.x + Math.sin(cur.a) * cur.d, cur.e, Math.cos(cur.a) * cur.d); cam.lookAt(cur.x, cur.y, 0); const W = ren.domElement.width, H = ren.domElement.height; cam.setViewOffset(W, H, -W * cur.q, H * cur.o, W, H);
    if (composer) { composer.render(); if (dt > 0 && age > 3) { slow += dt; if (++frames === 90) { if (slow / frames > .034) { composer.dispose(); composer = null } slow = frames = 0 } } } else ren.render(scene, cam);
  };
  ren.shadowMap.autoUpdate = false; ren.shadowMap.needsUpdate = true;
  S.size(); return S;
}
