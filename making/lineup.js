// The hero and the seven bosses, side by side at the game's own scale. Models are lighter copies of the ones in art/boss.
import * as T from 'three';
export async function lineup(canvas, big) {
  const meta = await (await fetch('lineup.json')).json(), buf = await new Response((await fetch('lineup.bin')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 600), HAZE = new T.Color('#c3c8d8');
  ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; scene.background = HAZE; scene.fog = new T.Fog(HAZE, 60, 260);
  scene.add(new T.HemisphereLight('#e6ecff', '#8a7f8c', 2.1)); const key = new T.DirectionalLight('#ffd9b8', 4.2); key.position.set(-38, 62, 58); key.target.position.set(26, 6, 0); key.castShadow = true; key.shadow.mapSize.set(big ? 4096 : 2048, big ? 4096 : 2048); Object.assign(key.shadow.camera, { left: -62, right: 62, top: 48, bottom: -34, near: 10, far: 170 }); key.shadow.bias = -.0006; key.shadow.normalBias = .05; scene.add(key, key.target); const rim = new T.DirectionalLight('#8fa6ff', 2.6); rim.position.set(40, 22, -50); scene.add(rim);
  const floor = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#b3b7c6', roughness: 1 })); floor.receiveShadow = true; scene.add(floor);
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .32, side: T.DoubleSide }); mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'vec3 own=vColor.rgb*vColor.rgb;diffuseColor.rgb*=own*1.7+.012;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=own*vColor.a*1.6;') };
  const X = { 0: 0, 3: 5, 4: 11.5, 7: 19, 1: 28, 2: 41, 6: 58, 5: 84 }, YAW = { 2: 1.05 }, stops = {}, all = {};
  for (const m of meta) {
    const g = new T.BufferGeometry(), q = new Uint16Array(buf, m.at[0], m.n * 3), p = new Float32Array(m.n * 3), lift = m.tier === 5 ? 0 : -m.lo[1]; for (let i = 0; i < p.length; i++) p[i] = q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]) + m.lo[i % 3];
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(buf, m.at[1], m.n * 4), 4, true)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(buf, m.at[3], m.n * 4), 4), 3, 0, true)); g.setIndex(new T.BufferAttribute(new Uint32Array(buf, m.at[2], m.t * 3), 1)); g.translate(-(m.lo[0] + m.hi[0]) / 2, lift, -(m.lo[2] + m.hi[2]) / 2); g.rotateY((YAW[m.tier] || 0) + Math.PI);
    const o = new T.Mesh(g, mat); o.castShadow = o.receiveShadow = true; o.position.x = X[m.tier]; scene.add(o); all[m.tier] = o; g.computeBoundingBox(); const b = g.boundingBox; stops[m.tier] = { x: X[m.tier], h: b.max.y, w: b.max.x - b.min.x, d: b.max.z - b.min.z };
  }
  // height marks behind the line
  const marks = new T.Group(); scene.add(marks);
  for (const y of [10, 20, 30]) { const l = new T.Mesh(new T.PlaneGeometry(150, .09), new T.MeshBasicMaterial({ color: '#5d637c', fog: false, transparent: true, opacity: .55 })); l.position.set(98, y, -16); marks.add(l); const c = document.createElement('canvas'); c.width = 256; c.height = 96; const k = c.getContext('2d'); k.font = '700 78px "Saira Condensed",sans-serif'; k.fillStyle = '#3c4157'; k.fillText(y + ' m', 4, 76); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; for (const x of [30, 64]) { const s = new T.Mesh(new T.PlaneGeometry(4.6, 1.72), new T.MeshBasicMaterial({ map: tx, transparent: true, fog: false })); s.position.set(x, y + 1.1, -16); marks.add(s) } }
  const cur = { x: 34, y: 12, d: 130, a: 0 }, S = { stops, who: null, drag: 0, dirty: 1, meta }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  S.size = () => { const r = canvas.getBoundingClientRect(); ren.setPixelRatio(Math.min(devicePixelRatio || 1, big ? 1.8 : 1.6)); ren.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); S.dirty = 1 };
  let shown;
  S.frame = (dt, snap) => {
    const tall = cam.aspect < 1, s = stops[S.who], f = Math.tan(16 * Math.PI / 180), fit = (w, h) => Math.max(h / 2 / f, w / 2 / f / cam.aspect), hero = all[0]; let to;
    if (shown !== S.who) { shown = S.who; for (const k in all) all[k].visible = !s || k == 0 || k == S.who; hero.position.set(s ? s.x + s.w / 2 + Math.max(1.1, s.w * .06) : 0, 0, s ? Math.min(s.d / 2, 4) : 0); ren.shadowMap.needsUpdate = true; S.dirty = 1; if (!calm && !snap) { cur.d *= s ? 1.12 : .9 } }
    if (s) { const w = s.w + 3.4; to = { x: s.x + .8, y: s.h * .5, d: fit(w * (tall ? 1.12 : 1.75), s.h * (tall ? 2.1 : 1.5)) + s.d * .4, a: .3, e: s.h * .4, o: tall ? .1 : 0, q: tall ? 0 : .17, fov: 32 } }
    else to = tall ? { x: 30, y: 11.5, d: 50.4, a: -1.45, e: 2.7, o: -.045, q: .1, fov: 46 } : { x: 38, y: 10.5, d: fit(118, 42), a: -.1, e: 9, o: -.1, q: 0, fov: 32 };
    const k = calm || snap ? 1 : 1 - Math.exp(-dt * 2.6); to.a += S.drag * (tall && !s ? .25 : 1); let mv = 0; for (const n in to) { cur[n] ??= to[n]; const v = to[n] - cur[n]; if (Math.abs(v) > 1e-3) { cur[n] += v * k; mv = 1 } } if (!mv && !S.dirty) return; S.dirty = 0;
    cam.fov = cur.fov; marks.visible = !tall || !!s; scene.fog.near = tall && !s ? 60 : cur.d * .9; scene.fog.far = scene.fog.near + 230; cam.position.set(cur.x + Math.sin(cur.a) * cur.d, cur.e, Math.cos(cur.a) * cur.d); cam.lookAt(cur.x, cur.y, 0); const W = ren.domElement.width, H = ren.domElement.height; cam.setViewOffset(W, H, -W * cur.q, H * cur.o, W, H); ren.render(scene, cam);
  };
  ren.shadowMap.autoUpdate = false; ren.shadowMap.needsUpdate = true;
  S.size(); return S;
}
