// Gantry crane or EOT crane: which one do you need? Episode 30. 1080x1920. A 20 m gantry crane in a steel yard and a 10 m EOT crane in a bay, both lifting a 10 t steel coil: where each carries the load, and what the legs take.
// Look of the approved films: bright pale world of plain white models, realistic yellow crane.
// The picture is a pure function of t. 1 unit = 1 m; trolley wheels, sheave and drum turn with the distance the trolley and the block have moved.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, lerp, seg, ss, eo, eio, back, env, track, monotone, TAU, mulberry } from './lib.js';
import { DUR, T, E, Tw, BRAND, GROUPS } from './timeline.js';

const W = 1080, H = 1920, FH = 1010, CY_ = 905, CY0 = 905;                    // shots are framed for a 1010 px high band centred at y 905; the scene fills the whole frame
const CAP = '#f80100';   // the red of the logo: box behind the spoken word
const HEAD = '#f2b21b', RED = '#d9202c', ACC = '#e0303a', BAD = '#e0303a', GOOD = '#1fae62', INK = '#14264a', BOX = 'rgba(255,255,255,.96)';
Math.random = mulberry(26);                                       // same shading noise in every render worker
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- renderer / light ----------
const SS = Number(new URLSearchParams(location.search).get('ssaa') || 1);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, .5, 120);
camera.setViewOffset(W, H, 0, H / 2 - CY_, W, H);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 }));
composer.setPixelRatio(1); composer.setSize(W * SS, H * SS); composer.addPass(new RenderPass(scene, camera));
const ao = new GTAOPass(scene, camera, W * SS, H * SS); ao.updateGtaoMaterial({ radius: .35, distanceExponent: 1.5, thickness: 1, scale: 1.2, samples: 8 }); ao.blendIntensity = .9; composer.addPass(ao); ao.setSize(W, H); composer.addPass(new OutputPass());
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .6; scene.backgroundIntensity = 1.9;
const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
scene.background = canvasTex(270, 480, (g, w, h) => {              // graphite sweep of the earlier episodes, brightest behind the crane
  const l = g.createRadialGradient(w / 2, h * .46, 0, w / 2, h * .46, h * .62); l.addColorStop(0, '#3e4146'); l.addColorStop(.45, '#202226'); l.addColorStop(1, '#0b0c0e');
  g.fillStyle = l; g.fillRect(0, 0, w, h);
});
{ const bg = scene.background, r = ao.render.bind(ao); ao.render = (...q) => { scene.background = null; r(...q); scene.background = bg; }; }   // else the pass draws the background quad as a 2x2 plane in the scene
const sun = new THREE.DirectionalLight('#ffe8cc', 2.9); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5;
scene.add(sun, sun.target, new THREE.HemisphereLight('#dfe6ef', '#1a1b1e', .5));
const rim = new THREE.DirectionalLight('#9fc4ff', 1.6); scene.add(rim, rim.target);   // cool light from behind lifts the edges off the dark

// ---------- materials / primitives ----------
const grain = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = 175 + Math.random() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); } });
grain.colorSpace = THREE.NoColorSpace; grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(3, 3);
const mat = (color, metalness = .15, roughness = .45, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness, roughness, ...o });
const paint = (color, o = {}) => mat(color, .1, .5, { clearcoat: .4, clearcoatRoughness: .35, roughnessMap: grain, ...o });
const M = {
  yellow: paint('#e0a51c'), gearbox: paint('#59636e'), motor: paint('#2c6aa0'), steel: mat('#a8aeb6', .9, .3, { roughnessMap: grain }), rail: mat('#a9adb2', .95, .28), dark: mat('#33383e', .4, .5),
  grey: paint('#4b535c'), pale: paint('#444c55'), brass: mat('#c99a3c', .8, .32), white: mat('#eceae4', 0, .6), rope: mat('#c3c6ca', .9, .38), web: paint('#4a525b'), orange: paint('#ff6b3d'), black: mat('#17181a', .1, .6),
  load: mat('#565e67', .6, .5), oil: mat('#7a4a12', 0, .12, { clearcoat: 1, clearcoatRoughness: .04 }),
};
const add = (p, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (p, w, h, d, m, x, y, z) => add(p, new RoundedBoxGeometry(w, h, d, 2, Math.min(.014, Math.min(w, h, d) * .3)), m, x, y, z);   // softened edges catch the light
const tube = (p, pts, r, m, n = 40) => add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 10), m);
const bolt = (p, axis, x, y, z, r = .022) => add(p, new THREE.CylinderGeometry(r, r, .03, 6), M.dark, x, y, z).rotation.set(axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0);
const cyl = (p, r, len, m, axis, x, y, z, r2 = r) => { const o = add(p, new THREE.CylinderGeometry(r, r2, len, 40), m, x, y, z); if (axis === 'x') o.rotation.z = Math.PI / 2; if (axis === 'z') o.rotation.x = Math.PI / 2; return o; };
const group = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const extr = (s, d, bevel = 0) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 40 });
const hole = (x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, TAU, true); return p; };

import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
await Promise.all([500, 600, 700, 800, 900].map(w => document.fonts.load(`${w} 40px Inter`)).concat([500, 600, 800].map(w => document.fonts.load(`${w} 40px "JetBrains Mono"`))));
const world = group(scene), rnd = mulberry(7);
const speckle = (base, n, tones, s = 512) => { const t = canvasTex(s, s, (g, w) => { g.fillStyle = base; g.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) { g.fillStyle = tones[i % tones.length]; g.beginPath(); g.ellipse(rnd() * w, rnd() * w, 1 + rnd() * 5, 1 + rnd() * 3, rnd() * 3, 0, TAU); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const conT = speckle('#a9adb1', 1800, ['rgba(70,74,80,.16)', 'rgba(235,238,240,.18)', 'rgba(120,116,108,.16)']); conT.repeat.set(.35, .35);
const conO = { map: conT, bumpMap: conT, bumpScale: .8 }; let conc, pierM, finM;
// ---------- helpers: merge static parts, weathered surfaces, glows ----------
// one mesh per material for everything static in a group: allows real detail without slowing the render
function bake(grp) {
  grp.updateMatrixWorld(true); const inv = grp.matrixWorld.clone().invert(), by = new Map(), old = [];
  grp.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const k = o.material.uuid + o.castShadow; if (!by.has(k)) by.set(k, { m: o.material, c: o.castShadow, r: o.receiveShadow, g: [] }); let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n); q.clearGroups?.(); q.applyMatrix4(inv.clone().multiply(o.matrixWorld)); by.get(k).g.push(q); old.push(o); });
  old.forEach(o => o.removeFromParent()); [...grp.children].forEach(o => { if (!o.isInstancedMesh && !o.isLight && !o.isSprite) { let has = false; o.traverse(q => { has ||= q.isMesh || q.isLight || q.isSprite; }); if (!has) o.removeFromParent(); } });
  for (const v of by.values()) { const o = new THREE.Mesh(mergeGeometries(v.g), v.m); o.castShadow = v.c; o.receiveShadow = v.r; grp.add(o); } return grp;
}
// dirt, vertical streaks and rust or stains, computed from the position on the part, so nothing is stretched
function weather(m, { dirt = '#3a3126', rust = '#6b3a1c', amt = .4, rusty = .5, streak = .35, scale = 1, off = false } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uD: { value: new THREE.Color(dirt) }, uR: { value: new THREE.Color(rust) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vNo;${off ? 'attribute vec3 aOff;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = position${off ? ' + aOff' : ''}; vNo = normal;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP; varying vec3 vNo; uniform vec3 uD, uR; float gW;
      float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fb(vec3 p){ return .5 * n3(p) + .3 * n3(p * 2.1 + 7.) + .2 * n3(p * 4.7 + 13.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 p = vP * ${scale.toFixed(2)} + 40.; float side = 1. - abs(vNo.y);
        float d = smoothstep(.42, .78, fb(p * 1.6)), st = side * smoothstep(.52, .86, n3(vec3(p.x * 7. + p.z * 7., p.y * .55, p.z * 2.))) * smoothstep(.3, .7, n3(p * .8 + 3.));
        float r = smoothstep(.66, .8, fb(p * 5.3 + 11.)) * smoothstep(.45, .7, fb(p * .9 + 5.));
        gW = clamp(d * ${amt.toFixed(2)} + st * ${streak.toFixed(2)}, 0., 1.); diffuseColor.rgb *= .86 + .28 * fb(p * .7); diffuseColor.rgb = mix(diffuseColor.rgb, uD, gW * .7); diffuseColor.rgb = mix(diffuseColor.rgb, uR, r * ${rusty.toFixed(2)}); gW = max(gW, r); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + gW * .35, 0., 1.);');
  };
  m.customProgramCacheKey = () => 'w' + dirt + rust + amt + rusty + streak + scale + off; return m;
}
// glows, light pools and the sky take no part in the contact-shading pass, or their squares would show
const noAO = []; { const r = ao.render.bind(ao); ao.render = (...q) => { const v = noAO.map(o => o.visible); noAO.forEach(o => { o.visible = false; }); r(...q); noAO.forEach((o, i) => { o.visible = v[i]; }); }; }
const glowTex = canvasTex(128, 128, (g, w) => { const l = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(.18, 'rgba(255,255,255,.42)'); l.addColorStop(.5, 'rgba(255,255,255,.09)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, w, w); });
const hot = (c, k = 5) => { const m = new THREE.MeshBasicMaterial({ color: c, fog: false }); m.color.multiplyScalar(k); return m; };
const halo = (p, c, s, x, y, z, o = .5) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, blending: THREE.AdditiveBlending, transparent: true, opacity: o, depthWrite: false, fog: false })); q.position.set(x, y, z); q.scale.setScalar(s); p.add(q); noAO.push(q); return q; };
const poolM = {}; const pool = (p, c, w, d, x, z, o = .3, y = .02) => { const m = poolM[c + o] ||= new THREE.MeshBasicMaterial({ map: glowTex, color: c, blending: THREE.AdditiveBlending, transparent: true, opacity: o, depthWrite: false }); const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); q.rotation.x = -Math.PI / 2; q.position.set(x, y, z); q.renderOrder = 2; p.add(q); noAO.push(q); return q; };
composer.insertPass(new UnrealBloomPass(new THREE.Vector2(W * SS, H * SS), .1, .4, 1.9), composer.passes.length - 1);

conc = weather(mat('#bdbfbe', 0, .88, conO), { dirt: '#5a564e', rust: '#77736a', amt: .42, rusty: .35, streak: .4, off: true }); finM = weather(mat('#aeb0ae', 0, .9, conO), { dirt: '#4a4740', rust: '#6b675e', amt: .5, rusty: .4, streak: .55, off: true }); pierM = weather(mat('#8f918f', 0, .92, conO), { dirt: '#3e3b35', rust: '#5f5a50', amt: .6, rusty: .45, streak: .7 });
const stripe = canvasTex(64, 16, (g, w, h) => { g.fillStyle = '#ddd'; g.fillRect(0, 0, w, h); });
const yel = weather(M.yellow.clone(), { dirt: '#6a5326', amt: .25, streak: .25, rusty: .15, scale: 1.1 });
const stl = weather(mat('#8b9299', .75, .42), { amt: .45, streak: .35, rusty: .55, scale: 1.6 }), galv = mat('#8f979e', .7, .45), chrome = mat('#dfe4e8', 1, .12), hose = mat('#121315', 0, .55), boltM = mat('#6d737a', .85, .38), warn = mat('#ffffff', 0, .6, { map: stripe });
const bx = (p, w, h, d, m, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
// rolled H section between two points of a vertical plane; `wd` across the plane, `ht` in it
function hbeam(p, a, b, ht, wd, m = yel, t = .028) {
  const d = b.clone().sub(a), len = d.length(), g = group(p); g.position.copy(a).addScaledVector(d, .5); if (Math.abs(d.z) < 1e-4) g.rotation.z = Math.atan2(d.y, d.x); else g.quaternion.setFromUnitVectors(V(1, 0, 0), d.normalize());
  bx(g, len, t, wd, m, 0, ht / 2 - t / 2, 0); bx(g, len, t, wd, m, 0, -ht / 2 + t / 2, 0); bx(g, len, ht - 2 * t, t, m, 0, 0, 0); return g;
}
const bolts = (p, x, y, z, nx, ny, s, side) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const o = add(p, new THREE.CylinderGeometry(.017, .017, .022, 6), boltM, x + (i - (nx - 1) / 2) * s, y + (j - (ny - 1) / 2) * s, z + side * .012); o.rotation.x = Math.PI / 2; } };
const gusset = (p, x, y, z, up) => { const s = new THREE.Shape(), q = up ? 1 : -1; s.moveTo(-.34, 0); s.lineTo(.34, 0); s.lineTo(.2, .3 * q); s.lineTo(-.2, .3 * q); s.closePath(); for (const e of [-1, 1]) { const o = add(p, new THREE.ExtrudeGeometry(s, { depth: .018, bevelEnabled: false }), yel, x, y, z + e * .07 - .009); bolts(p, x, y + q * .07, z + e * .08, 5, 1, .1, e); bolts(p, x, y + q * .18, z + e * .08, 3, 1, .1, e); } };
const strut = (p, a, b, w, d, m = yel) => { const v = b.clone().sub(a), o = box(p, w, v.length(), d, m, 0, 0, 0); o.position.copy(a).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); return o; };
// ---------- wheel, rail, gears ----------
const R = .45;                                                    // tread radius
function wheel(p, x, y, z) {                                      // double-flanged, axis along z, five web holes and a red mark so the turning shows
  const g = group(p, x, y, z);
  const pts = [[.36, -.1], [.36, -.17], [.51, -.17], [.53, -.15], [.51, -.105], [R, -.1], [R, .1], [.51, .105], [.53, .15], [.51, .17], [.36, .17], [.36, .1]];
  add(g, new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(a[0], a[1])), 72), M.steel).rotation.x = Math.PI / 2;
  const s = new THREE.Shape(); s.absarc(0, 0, .37, 0, TAU); for (let i = 0; i < 5; i++) s.holes.push(hole(Math.cos(i * TAU / 5) * .235, Math.sin(i * TAU / 5) * .235, .065));
  add(g, extr(s, .12), M.web, 0, 0, -.06);
  cyl(g, .12, .4, M.steel, 'z', 0, 0, 0);
  for (const sz of [-1, 1]) { const m = new THREE.Shape(); m.absarc(0, 0, .515, -.13, .13); m.absarc(0, 0, .375, .13, -.13, true); add(g, extr(m, .008), M.orange, 0, 0, sz > 0 ? .168 : -.176); }
  return g;
}
const railShape = (() => { const s = new THREE.Shape(); [[-.17, -.22], [.17, -.22], [.17, -.19], [.03, -.165], [.03, -.075], [.085, -.055], [.085, -.012], [.073, 0], [-.073, 0], [-.085, -.012], [-.085, -.055], [-.03, -.075], [-.03, -.165], [-.17, -.19]].forEach((a, i) => i ? s.lineTo(...a) : s.moveTo(...a)); return s; })();
function rail(p, len, x, y, z, beam = M.grey) {                   // rail top at y, on a runway beam
  const g = group(p, x, y, z);
  const r = add(g, extr(railShape, len), M.rail, -len / 2, 0, 0); r.rotation.y = Math.PI / 2;
  box(g, len, .06, .5, beam, 0, -.25, 0); box(g, len, .5, .06, beam, 0, -.52, 0); box(g, len, .06, .5, beam, 0, -.79, 0);
  for (let i = -len / 2 + .3; i < len / 2; i += .6) for (const s of [-1, 1]) box(g, .1, .05, .1, M.dark, i, -.2, s * .2);
  return g;
}
function gear(p, r, N, m, x, y, z) {
  const g = group(p, x, y, z), s = new THREE.Shape(), a = .02;
  for (let i = 0; i < N; i++) for (const [k, q] of [[-.27, -a], [-.13, a], [.13, a], [.27, -a]]) { const an = (i + k) * TAU / N, x1 = Math.cos(an) * (r + q), y1 = Math.sin(an) * (r + q); (i || k > -.27) ? s.lineTo(x1, y1) : s.moveTo(x1, y1); }
  if (r > .2) for (let i = 0; i < 4; i++) s.holes.push(hole(Math.cos(i * TAU / 4 + .4) * r * .58, Math.sin(i * TAU / 4 + .4) * r * .58, r * .17));
  add(g, extr(s, .1), m, 0, 0, -.05); cyl(g, r * .28, .15, M.dark, 'z', 0, 0, 0); return g;
}

// ---------- drive: motor, open gearbox (cut away), driven wheel at local x 0, wheel plane at z 0 ----------
function drive(p, x, y, z, sz) {
  const g = group(p, x, y, z); g.scale.z = sz;
  const gb = group(g, 0, 0, .29), cap = (r, a = 0) => { const s = a ? new THREE.Path() : new THREE.Shape(); s.absarc(0, 0, r, -Math.PI / 2, Math.PI / 2); s.absarc(-.9, 0, r * .85, Math.PI / 2, Math.PI * 1.5); s.closePath(); return s; };
  const casing = M.gearbox.clone(), motor = M.motor.clone();
  add(gb, extr(cap(.36), .03), casing); const wall = cap(.38); wall.holes.push(cap(.34, 1)); add(gb, extr(wall, .2), casing);
  const lid = new THREE.Shape(); lid.absarc(-.9, 0, .32, Math.PI * .5, Math.PI * 1.5); lid.lineTo(-.76, -.33); lid.lineTo(-.76, .33); add(gb, extr(lid, .03), casing, 0, 0, .2);
  const g1 = gear(gb, .30, 30, M.steel, 0, 0, .11), g2 = gear(gb, .24, 24, M.brass, -.54, 0, .11), g3 = gear(gb, .12, 12, M.steel, -.9, 0, .11);
  const m = group(g, -.9, 0, .52);
  cyl(m, .2, .62, motor, 'z', 0, 0, .33); cyl(m, .28, .05, motor, 'z', 0, 0, .025); cyl(m, .235, .12, M.dark, 'z', 0, 0, .68);
  for (let i = 0; i < 18; i++) { const f = box(m, .05, .014, .5, motor, Math.cos(i * TAU / 18) * .215, Math.sin(i * TAU / 18) * .215, .33); f.rotation.z = i * TAU / 18; }
  box(m, .2, .12, .24, M.grey, 0, .28, .3);
  const fan = group(m, 0, 0, .745); for (let i = 0; i < 6; i++) { const b = box(fan, .16, .03, .01, M.white, Math.cos(i * TAU / 6) * .1, Math.sin(i * TAU / 6) * .1, 0); b.rotation.z = i * TAU / 6; }
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + i * Math.PI / 8; bolt(gb, 'z', Math.cos(a) * .36, Math.sin(a) * .36, .205, .014); }
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .5; bolt(m, 'z', Math.cos(a) * .245, Math.sin(a) * .245, .055, .015); }
  return { casing, motor, turn(a) { g1.rotation.z = a; g2.rotation.z = -a * 30 / 24 + Math.PI / 24; g3.rotation.z = fan.rotation.z = a * 30 / 12; } };
}


// ---------- the yard and the bay: a white world around two cranes. 1 unit = 1 m ----------
const NAVY = '#14264a', HAZE = '#dfe7ef', clay = mat('#dce1e7', 0, .88), clay2 = mat('#c6cdd6', 0, .9);
const FL = -7.8, SP = 5, RE = 13, EX = -26, EZ = 0, EY = 7.8;        // FL: floor seen from the EOT group; SP: half span of the EOT crane (10 m); EX, EZ: centre of the bay; EY: runway rail top
camera.near = .05; camera.far = 600;
M.yellow = yel; M.rope = mat('#c9ced4', .75, .4);
const EOTg = group(world, EX, EY, EZ); EOTg.rotation.y = -Math.PI / 2;   // local x -> world z (toward the camera), local z -> world -x
const bridge = group(EOTg), carr = group(bridge);
const EW = (x, y, z) => EOTg.localToWorld(V(x, y, z));              // a point of the EOT crane in world space (after a render)
{
  scene.fog = new THREE.Fog(HAZE, 125, 300);
  const fl = add(world, new THREE.PlaneGeometry(1000, 1000), mat('#a9b3c0', 0, .95), 0, 0, 0); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
  const room = canvasTex(16, 1024, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#ffffff'); l.addColorStop(.36, '#fbfcfe'); l.addColorStop(.5, HAZE); l.addColorStop(1, HAZE); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 40, 24), new THREE.MeshBasicMaterial({ map: room, side: THREE.BackSide, depthWrite: false, fog: false })); sky.renderOrder = -5; world.add(sky); noAO.push(sky);
  // the yard: a pale slab with low plain goods on its edges, clear of the crane, its load and the camera's path
  const yd = group(world), q = mulberry(5), slab = mat('#b7c0cb', 0, .93);
  box(yd, 86, .1, 66, slab, -9, .03, 4);
  const plates = (x, z, n) => { for (let i = 0; i < n; i++) box(yd, 5.6, .16, 1.9, clay, x, .22 + i * .19, z); box(yd, 5.8, .14, .3, clay2, x, .07, z - .7); box(yd, 5.8, .14, .3, clay2, x, .07, z + .7); };
  const pipes = (x, z) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) cyl(yd, .32, 6, clay, 'x', x, .4 + r * .55, z + (i - (3 - r) / 2) * .64); box(yd, 6.2, .2, .4, clay2, x, .1, z - 1.2); box(yd, 6.2, .2, .4, clay2, x, .1, z + 1.2); };
  const beams = (x, z) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) box(yd, 7, .3, .3, clay, x, .25 + r * .34, z + (i - 1) * .4 - (r % 2) * .2); };
  const crate = (x, z, w, h, d) => { box(yd, w, h, d, clay, x, h / 2 + .1, z); box(yd, w * 1.02, .08, d * 1.02, clay2, x, h + .12, z); };
  plates(-3, 17, 5); plates(6, 18, 3); plates(-16, 20, 4); pipes(12, 24); pipes(-8, 25); beams(-2, 24); beams(14, 17.5); crate(22, 12, 3, 2, 2); crate(24.5, 14.5, 2.5, 1.4, 2.5); crate(-19, 13, 2, 1.2, 2); crate(-17.5, 16, 2, 1.8, 2);
  plates(-5, -14, 4); pipes(7, -15); beams(-10, -17); crate(16, -10, 3, 1.6, 2.4); crate(20, -13, 2.4, 1, 2.4); crate(-22, -9, 2.6, 1.3, 2.2);
  const shed = group(yd, 19, 0, -20); box(shed, 8, 3.2, 5, clay, 0, 1.7, 0); box(shed, 8.4, .2, 5.4, clay2, 0, 3.4, 0); box(shed, 1.6, 2.4, .2, clay2, -2, 1.3, 2.55);
  bake(yd);
  // the town in plain white: simple masses on raised blocks, no windows, no colour; higher further away
  const ct = group(world), P = 15, tree = (x, z, s = 1) => { cyl(ct, .07 * s, .7 * s, clay2, 'y', x, .3 * s, z); const o = add(ct, new THREE.IcosahedronGeometry(.62 * s, 2), clay, x, 1.1 * s, z); o.scale.y = 1.15; };
  const house = (x, z, w, h, d) => {
    const k = q(); box(ct, w, h, d, clay, x, h / 2, z); box(ct, w * .96, .14, d * .96, clay2, x, h + .04, z);
    for (let y = 1.5; y < h - .6; y += 1.5) bx(ct, w + .07, .07, d + .07, clay2, x, y, z);
    if (k < .4) { const n = h * (.15 + .25 * q()); box(ct, w * .6, n, d * .6, clay, x - w * .08, h + n / 2, z); } else if (k < .6) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, w * .32); s.closePath(); add(ct, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), clay, x, h, z - d / 2); } else { box(ct, .8, .5, .7, clay2, x + w * .25, h + .25, z + d * .2); cyl(ct, .4, .9, clay2, 'y', x - w * .25, h + .45, z - d * .2); }
  };
  for (let i = -9; i <= 9; i++) for (let j = -10; j <= 4; j++) {
    const x = i * P, z = j * P - 2; if (x > -56 && x < 38 && z > -38 && z < 48) continue;           // the site and the camera's path stay free
    const far = Math.hypot(x + 9, z), hi = z > 20 ? 2 : z > 5 ? 3.5 : clamp(3 + (far - 20) * .16, 3, 15); box(ct, 12.2, .24, 12.2, clay2, x, 0, z);
    if (q() < .12) { for (let n = 0; n < 9; n++) tree(x + (q() - .5) * 10, z + (q() - .5) * 10, 1.3); continue; }
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (q() < .12) { tree(x + a * 3, z + b * 3, 1.5); continue; } house(x + a * 2.9, z + b * 2.9, 3.6 + q() * 1.6, hi * (.45 + q() * .75), 3.6 + q() * 1.6); }
    if (q() < .6) { const u = x + P / 2, v = z + (q() - .5) * 9; box(ct, 1, .9, 2.4, clay, u, .5, v); box(ct, .95, .7, .8, clay2, u, .4, v + 1.7); }
  }
  // low models close to the yard edge, in front: clear of the crane, the load and the camera
  for (const [x, z, w, d] of [[-44, 40, 10, 6], [-30, 44, 12, 6], [-14, 45, 9, 6], [2, 46, 10, 6], [18, 44, 10, 6], [32, 40, 8, 6], [-46, 24, 8, 10], [34, 22, 8, 10], [36, 0, 8, 10], [-50, -4, 6, 10]]) { box(ct, w, .24, d, clay2, x, -.02, z); const n = Math.max(1, Math.round(w / 4.4)); for (let i = 0; i < n; i++) { const u = x + (i - (n - 1) / 2) * 3.6; house(u, z - .6, 2.8, .8 + q() * .6, d * .5); tree(u + .4, z + d * .36, .8); } }
  bake(ct);
  // the bay: plain white columns, roof and walls around the EOT crane; open toward the yard and the camera
  const bay = group(world, EX, 0, EZ), CH_ = 12;
  box(bay, 14.8, .12, 28.6, clay2, 0, .06, 0);
  for (const sx of [-1, 1]) for (const z of [-12, -6, 0, 6, 12]) { box(bay, .5, CH_, .5, clay, sx * 5.9, CH_ / 2, z); box(bay, 1.1, .3, 1.1, clay2, sx * 5.9, .15, z); box(bay, .62, .2, .62, clay2, sx * 5.9, CH_ - .1, z); }
  box(bay, .3, 11.6, 28, clay, -6.55, 5.9, 0); box(bay, 13.4, 11.6, .3, clay, 0, 5.9, -13.9); box(bay, .5, .6, 28.4, clay2, -6.55, CH_ - .3, 0); box(bay, .5, .6, 28.4, clay2, 6.4, CH_ - .3, 0);
  box(bay, 14.8, .5, 28.6, clay, 0, CH_ + .25, 0); for (const z of [-12, -6, 0, 6, 12]) box(bay, 12.6, .5, .4, clay2, 0, CH_ - .25, z); box(bay, 15, .2, 29, clay2, 0, CH_ + .55, 0);
  for (const z of [-11, -6.5, 8.5]) { box(bay, 1.1, .5, 1.1, clay, 3.5, .35, z); box(bay, 1, .5, 1, clay, 3.5, .85, z); }
  box(bay, 2.6, 1.3, 1.6, clay, -4, .75, -9); box(bay, 1.6, 2.2, 1.2, clay2, -4, 1.3, -9); cyl(bay, .5, 1.2, clay2, 'y', -3.2, .7, 9.5);
  bake(bay);
}
/* the hall of the copied film, not used
const NAVY = '#14264a', HAZE = '#dfe7ef', clay = mat('#dce1e7', 0, .88), clay2 = mat('#c6cdd6', 0, .9);
const FL = -7.8, SP = 5, RE = 24, bridge = group(world); camera.near = .05; camera.far = 200;
M.yellow = yel; M.rope = mat('#c9ced4', .75, .4);
{
  scene.fog = new THREE.Fog(HAZE, 16, 62);
  const fl = add(world, new THREE.PlaneGeometry(400, 400), mat('#a9b3c0', 0, .95), 0, FL, 0); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
  const room = canvasTex(16, 1024, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#ffffff'); l.addColorStop(.36, '#fbfcfe'); l.addColorStop(.5, HAZE); l.addColorStop(1, HAZE); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 40, 24), new THREE.MeshBasicMaterial({ map: room, side: THREE.BackSide, depthWrite: false, fog: false })); sky.renderOrder = -5; world.add(sky); noAO.push(sky);
  const h = group(world, 0, FL, 0), q = mulberry(21);
  // columns and crane runways of the neighbouring bays, plain white
  for (const z of [-27, -16, 16, 27]) { for (let x = -50; x <= 12; x += 6) box(h, .5, 11, .5, clay, x, 5.5, z); box(h, 64, .8, .4, clay2, -19, 6.4, z); box(h, 64, .5, .4, clay2, -19, 10.9, z); }
  for (let x = -50; x <= -20; x += 6) { box(h, .35, .7, 54, clay2, x, 11.2, 0); }
  // plain machines and stored goods: a lathe, a press, a tank, a shelf, coils, pallets
  const lathe = (x, z) => { const g = group(h, x, 0, z); box(g, 1.3, .9, 4.4, clay, 0, .45, 0); box(g, 1.2, 1.1, 1.1, clay, 0, 1.4, -1.6); cyl(g, .38, .3, clay2, 'z', 0, 1.5, -.9); box(g, .8, .6, .7, clay2, 0, 1.2, .5); box(g, .7, .9, .6, clay, 0, 1.3, 1.8); cyl(g, .16, 2.3, clay2, 'z', 0, 1.5, .4); };
  const press = (x, z) => { const g = group(h, x, 0, z); box(g, 2.2, .8, 2.4, clay, 0, .4, 0); for (const s of [-1, 1]) box(g, 1.6, 3.2, .45, clay, 0, 2.3, s * .95); box(g, 1.9, 1.1, 2.5, clay2, 0, 4.2, 0); box(g, 1.3, .6, 1.3, clay2, 0, 2.7, 0); box(g, 1.5, .25, 1.5, clay2, 0, .95, 0); };
  const tank = (x, z) => { const g = group(h, x, 0, z); cyl(g, 1.15, 3.8, clay, 'y', 0, 2.3, 0); const d = add(g, new THREE.SphereGeometry(1.15, 32, 16, 0, TAU, 0, Math.PI / 2), clay, 0, 4.2, 0); d.scale.y = .35; for (const y of [1.2, 3.2]) cyl(g, 1.19, .1, clay2, 'y', 0, y, 0); box(g, 2, .4, 2, clay2, 0, .2, 0); };
  const shelf = (x, z) => { const g = group(h, x, 0, z); for (const a of [-2.2, 0, 2.2]) for (const b of [-.5, .5]) box(g, .12, 4.2, .12, clay2, b, 2.1, a); for (let k = 0; k < 3; k++) { box(g, 1.15, .1, 4.5, clay2, 0, .5 + k * 1.4, 0); for (let i = 0; i < 4; i++) if (q() < .85) box(g, .9, .6 + q() * .4, .85, clay, 0, .95 + k * 1.4, -1.65 + i * 1.1); } };
  const coils = (x, z) => { const g = group(h, x, 0, z); for (let i = 0; i < 3; i++) { const o = add(g, new THREE.TorusGeometry(.5, .27, 20, 40), clay, 0, .75, (i - 1) * 1.7); o.rotation.y = Math.PI / 2; o.scale.z = 1.7; } box(g, 1.2, .14, 5, clay2, 0, .05, 0); };
  const pallet = (x, z) => { const g = group(h, x, 0, z); box(g, 1.1, .14, 1.1, clay2, 0, .07, 0); const n = 1 + (q() * 3 | 0); for (let i = 0; i < n; i++) box(g, 1, .5, 1, clay, 0, .41 + i * .53, 0); };
  const all = [lathe, press, tank, shelf, coils];
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { all[(i * 2 + (s > 0 ? 1 : 0)) % 5](8 - i * 6.2, s * 9.2); all[(i * 3 + 2) % 5](6 - i * 6.2, s * 13); all[(i + 3) % 5](8 - i * 6.2, s * 21); pallet(4.6 - i * 6.2, s * 7.2); }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { pallet(-9 - i * 5, s * 3.6); if (i > 1) all[(i * 2 + s + 1) % 5](-14 - i * 6, s * 1.9); } bake(h);
}
*/
// ---------- EOT bridge: two box girders on end carriages, runway rails ----------
const spins = [], drives = [], trucks = [], gird = group(bridge);
for (const s of [-1, 1]) {
  const t = group(bridge, 0, 0, s * SP), out = s; trucks.push(t);                 // end carriage; the outer side is cut away at both ends so the wheels show
  box(t, 4.5, .06, .52, M.yellow, 0, 1.03, 0); box(t, 4.5, .6, .05, M.yellow, 0, .72, -out * .235);
  box(t, 2.0, .6, .05, M.yellow, -.15, .72, out * .235); box(t, 2.0, .05, .5, M.yellow, -.15, .42, 0);
  for (const e of [-1, 1]) { box(t, .05, .6, .5, M.yellow, e * 2.24, .72, 0); cyl(t, .15, .03, M.dark, 'x', e * 2.28, .75, 0); cyl(t, .1, .2, M.black, 'x', e * 2.38, .75, 0, .12); for (const a of [-.75, .75]) for (const y of [.5, .95]) bolt(t, 'z', a * 1.12 - .15, y, out * .27); }
  for (const x of [-1.6, 1.6]) { spins.push(wheel(t, x, R, 0)); cyl(t, .05, .62, M.dark, 'z', x, R, 0); }
  for (const x of [-.75, .75]) { box(t, .62, .05, .56, M.yellow, x, 1.08, 0); for (const a of [-.26, .26]) for (const b of [-.2, 0, .2]) bolt(t, 'y', x + a, 1.12, b); }   // bolted girder seats
  drives.push(drive(t, 1.6, R, 0, s));
}
const brand = canvasTex(2048, 200, g => { g.fillStyle = '#14264a'; g.font = '800 112px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '12px'; g.fillText('NEWTON CRANE INDUSTRIES', 1024, 100); });
const GB = 1.1, GT = 2.02, GM = (GB + GT) / 2;                    // girder bottom and top
for (const x of [-.75, .75]) {                                    // welded box girders: two web plates, overhanging flanges, stiffener seams, trolley rail on clips
  const o = Math.sign(x);
  for (const q of [-1, 1]) box(gird, .025, GT - GB - .06, 9.9, M.yellow, x + q * .15, GM, 0);
  for (const y of [GB, GT]) { box(gird, .44, .04, 9.9, M.yellow, x, y, 0); for (const q of [-1, 1]) cyl(gird, .014, 9.8, M.yellow, 'z', x + q * .166, y + (y < GM ? .024 : -.024), 0); }
  for (const e of [-1, 1]) box(gird, .42, GT - GB, .03, M.yellow, x, GM, e * 4.96);
  for (const z of [-4.55, -3.95, 3.95, 4.55]) for (const q of [-1, 1]) box(gird, .05, GT - GB - .08, .02, M.yellow, x + q * .175, GM, z);
  box(gird, .12, .02, 9.7, M.rail, x, GT + .03, 0); box(gird, .035, .07, 9.7, M.rail, x, GT + .06, 0); box(gird, .075, .035, 9.7, M.rail, x, GT + .105, 0);
  for (let z = -4.6; z <= 4.61; z += .46) for (const q of [-1, 1]) { box(gird, .07, .035, .07, M.dark, x + q * .085, GT + .04, z); bolt(gird, 'y', x + q * .1, GT + .07, z, .014); }
  for (const e of [-1, 1]) { box(gird, .2, .22, .04, M.dark, x, GT + .13, e * 4.75); cyl(gird, .05, .1, M.black, 'z', x, GT + .18, e * 4.68); }     // trolley end stops
  if (o > 0) { const b = add(gird, new THREE.PlaneGeometry(6.6, .645), mat('#ffffff', 0, .6, { map: brand, transparent: true }), x + .166, GM, 0); b.rotation.y = Math.PI / 2; b.castShadow = false; }
}
{ // service walkway with handrail on the far girder, and the festoon cable feeding the trolley
  const wx = -1.3; box(gird, .62, .03, 9.6, M.grey, wx, GT - .12, 0);
  for (let z = -4.5; z <= 4.51; z += 1.5) { box(gird, .04, .98, .04, M.yellow, wx - .29, GT + .36, z); const b = box(gird, .7, .04, .04, M.yellow, wx + .02, GT - .32, z); b.rotation.z = -.5; }
  for (const y of [.42, .84]) cyl(gird, .02, 9.1, M.yellow, 'z', wx - .29, GT + y, 0); box(gird, .015, .1, 9.1, M.yellow, wx - .29, GT - .05, 0);
  for (let i = 0; i < 9; i++) { const z = -4.4 + i * .5, fx = -.97; box(gird, .05, .06, .08, M.dark, fx, GB + .3, z); tube(gird, [V(fx, GB + .27, z), V(fx, GB - .12, z + .12), V(fx, GB - .2, z + .25), V(fx, GB - .12, z + .38), V(fx, GB + .27, z + .5)], .02, M.black, 20); }
  cyl(gird, .02, 9.4, M.steel, 'z', -.97, GB + .34, 0);
}

{ // runway beams of the EOT crane on brackets of the building's columns (crane local frame: rails along x at z = +-5)
  const r0 = group(EOTg);
  for (const s of [-1, 1]) { rail(r0, RE * 2, 0, 0, s * SP, M.grey); for (const e of [-1, 1]) { box(r0, .5, .5, .5, M.dark, e * (RE + .05), .22, s * SP); } }
  for (const lx of [-12, -6, 0, 6, 12]) for (const s of [-1, 1]) {
    box(r0, .6, .2, .95, clay2, lx, -.92, s * 5.2);                           // bracket on the column, under the beam
    box(r0, .6, .5, .12, clay2, lx, -1.17, s * 5.52); box(r0, .5, .05, .5, M.dark, lx, -.815, s * 5);   // web stiffener and a bearing plate
    for (const e of [-.2, .2]) bolt(r0, 'y', lx + e, -.79, s * 5, .03);
  }
  bake(r0);
}
bake(gird);
// ---------- rope: one continuous rope from its fixed end to the drum; the strands move with the real rope travel ----------
const LAY = .09, ropeTex = canvasTex(256, 128, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = (6 * y / h + 6 * x / w) % 1, s = Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), v = (60 + 175 * s) * (.84 + .16 * Math.cos(TAU * 42 * y / h)), i = (y * w + x) * 4; im.data[i] = v; im.data[i + 1] = v * 1.01; im.data[i + 2] = v * 1.03; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
ropeTex.wrapS = ropeTex.wrapT = THREE.RepeatWrapping; const ropeM = mat('#ffffff', .55, .42, { map: ropeTex, bumpMap: ropeTex, bumpScale: 1.5 });
// tube through the points P; the texture runs by length s0 + distance, lay = one turn of the strands
function setRope(mesh, P, r, s0 = 0, lay = LAY, n = 12) {
  const N = P.length, G = mesh.geometry; if (G.userData.n !== N) { G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * (n + 1) * 3), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * (n + 1) * 3), 3)); G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * (n + 1) * 2), 2)); const ix = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } G.setIndex(ix); G.userData.n = N; }
  const p = G.attributes.position.array, nn = G.attributes.normal.array, uv = G.attributes.uv.array, T_ = V(0, 0, 0), A = V(.31, .17, .93), B = V(0, 0, 0); let s = s0, k = 0, m = 0;
  for (let i = 0; i < N; i++) { if (i) s += P[i].distanceTo(P[i - 1]); T_.copy(P[Math.min(N - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); A.addScaledVector(T_, -A.dot(T_)).normalize(); B.crossVectors(T_, A);
    for (let j = 0; j <= n; j++) { const a = j * TAU / n, c = Math.cos(a), d = Math.sin(a), x = A.x * c + B.x * d, y = A.y * c + B.y * d, z = A.z * c + B.z * d; p[k] = P[i].x + x * r; nn[k++] = x; p[k] = P[i].y + y * r; nn[k++] = y; p[k] = P[i].z + z * r; nn[k++] = z; uv[m++] = s / lay; uv[m++] = j / n; } }
  for (const q of ['position', 'normal', 'uv']) G.attributes[q].needsUpdate = true;
}
const ropeMesh = p => { const o = add(p, new THREE.BufferGeometry(), ropeM); o.frustumCulled = false; return o; };
// ---------- sheave, axis along local z: pitch radius rp, rope radius rr; th0/len = the sector that is there; cut faces in navy ----------
const secM = mat('#3c5682', .1, .55, { side: THREE.DoubleSide }), shM = weather(mat('#98a1ab', .8, .38), { amt: .2, streak: 0, rusty: .12, scale: 9 }), webM = weather(paint('#6d7782'), { amt: .2, streak: 0, rusty: .1, scale: 9 }), markM = M.orange;
const revolve = (p, prof, m, th0, len, caps = true) => {
  const o = add(p, new THREE.LatheGeometry([...prof, prof[0]].map(a => new THREE.Vector2(a[0], a[1])), Math.max(8, Math.round(96 * len / TAU)), th0 + Math.PI / 2, len), m); o.rotation.x = Math.PI / 2; o.geometry.scale(1, 1, 1); o.material = m; if (len > TAU - .01 || !caps) return o;
  for (const th of [th0, th0 + len]) { const s = new THREE.Shape(); prof.forEach((a, i) => i ? s.lineTo(a[0], -a[1]) : s.moveTo(a[0], -a[1])); const c = add(p, new THREE.ShapeGeometry(s), secM); c.castShadow = false; c.matrixAutoUpdate = false; c.matrix.makeBasis(V(Math.cos(th), Math.sin(th), 0), V(0, 0, 1), V(Math.sin(th), -Math.cos(th), 0)); }
  return o;
};
const rimProfile = (rp, rr, d = .023) => { const a = [[rp - d, -.02], [rp + d, -.024], [rp + d, -.0165]], c = rp + rr * .09, q = rr * 1.09; for (let i = -6; i <= 6; i++) { const u = i / 6 * 1.18; a.push([c - q * Math.cos(u), q * Math.sin(u)]); } return [...a, [rp + d, .0165], [rp + d, .024], [rp - d, .02]].map(([r, z]) => [r, z]); };
const halfRim = (rp, rr, d = .023) => [...rimProfile(rp, rr, d).slice(0, 10), [rp - rr * 1.02, .004], [rp - d, .004]];   // the back half only
function sheave(p, rp, rr, th0, len, hub = .07, half = false) {
  const g = group(p); revolve(g, half ? halfRim(rp, rr) : rimProfile(rp, rr), shM, th0, len); revolve(g, [[.0555, -.028], [hub, -.028], [hub, .028], [.0555, .028]], shM, th0, len);
  const ro = rp - .022, s = new THREE.Shape(); s.absarc(0, 0, ro, th0, th0 + len); s.absarc(0, 0, hub - .002, th0 + len, th0, true); s.closePath(); const n = rp > .1 ? 8 : 0, rm = (ro + hub) / 2; for (let i = 0; i < n; i++) { const a = (i + .5) * TAU / n, e = .2; let u = (a - th0) % TAU; if (u < 0) u += TAU; if (u > e && u < len - e || len > TAU - .01) s.holes.push(hole(Math.cos(a) * rm, Math.sin(a) * rm, .0135)); }
  add(g, extr(s, .014), webM, 0, 0, -.007); revolve(g, [[.048, -.022], [.055, -.022], [.055, .022], [.048, .022]], M.steel, th0, len); return g;
}
function bearing(p) { const g = group(p); revolve(g, [[.0302, -.022], [.037, -.022], [.037, .022], [.0302, .022]], M.steel, 0, TAU); for (let i = 0; i < 18; i++) cyl(g, .0052, .038, chrome, 'z', Math.cos(i * TAU / 18) * .0425, Math.sin(i * TAU / 18) * .0425, 0); return g; }
// ---------- hook block: pin at its origin, two sheaves side by side, plates, hook ----------
const A0 = .14, RP = .14, RR = .007, hb = group(carr), axisX = p => { const g = group(p); g.rotation.y = Math.PI / 2; return g; };   // in axisX local z = world x, local x = world -z
const pinM = mat('#c9ced4', .9, .22);
const s1 = axisX(hb), s2 = axisX(hb); s1.position.x = A0; s2.position.x = -A0; const s1s = group(s1), s2s = group(s2), TH = .5, TL = 1.75;   // the cut-out sector, upper front
sheave(s1s, RP, RR, 0, TAU); sheave(s2s, RP, RR, 0, TAU); bake(bearing(s1)); bake(bearing(s2));
for (const q of [s1s, s2s]) for (const e of [-1, 1]) { const m = new THREE.Shape(); m.absarc(0, 0, .112, -.9, -.67); m.absarc(0, 0, .076, -.67, -.9, true); add(q, extr(m, .002), M.orange, 0, 0, e > 0 ? .007 : -.009); }
bake(s1s); bake(s2s);
const plateS = (w, top) => { const s = new THREE.Shape(); s.moveTo(-.105, -.31); s.lineTo(.105, -.31); s.lineTo(.105, -.24); s.lineTo(w, -.17); s.lineTo(w, 0); s.absarc(0, 0, w, 0, Math.PI); s.lineTo(-w, -.17); s.lineTo(-.105, -.24); s.closePath(); return s; };
const strap = group(hb), blk = group(hb); { // front strap is a part of its own: it comes off for the view inside
  const pl = (p, x, t) => { add(p, extr(plateS(.062), t, .002), yel, x, 0, 0).rotation.y = Math.PI / 2; }; pl(strap, .182, .016); cyl(strap, .045, .016, M.dark, 'x', .207, 0, 0); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .8; add(strap, new THREE.CylinderGeometry(.006, .006, .01, 6), boltM, .217, Math.sin(a) * .032, Math.cos(a) * .032).rotation.z = Math.PI / 2; } for (const z of [-.075, .075]) add(strap, new THREE.CylinderGeometry(.013, .013, .014, 6), boltM, .206, -.275, z).rotation.z = Math.PI / 2;
  pl(blk, -.008, .016); pl(blk, -.198, .016); cyl(blk, .03, .41, pinM, 'x', -.005, 0, 0); cyl(blk, .045, .016, M.dark, 'x', -.207, 0, 0);
  for (const x of [-.085, .085]) for (const e of [-.045, .045]) cyl(blk, .038, .012, M.dark, 'x', x < 0 ? -A0 + e : A0 + e, 0, 0).scale.set(.95, 1, .95);
  box(blk, .2, .085, .125, stl, 0, -.275, 0); cyl(blk, .036, .4, stl, 'x', -.004, -.275, 0); for (const x of [-.1, .1]) cyl(blk, .05, .02, stl, 'x', x, -.275, 0); cyl(blk, .05, .02, M.dark, 'y', 0, -.225, 0); cyl(blk, .062, .03, M.steel, 'y', 0, -.33, 0); cyl(blk, .04, .1, stl, 'y', 0, -.37, 0);
  const hp = [[0, -.4], [0, -.47], [.045, -.515], [.1, -.575], [.105, -.66], [.045, -.73], [-.04, -.735], [-.1, -.68], [-.112, -.615]].map(a => V(0, a[1], a[0])); tube(blk, hp, .036, stl, 70); add(blk, new THREE.SphereGeometry(.036, 20, 14), stl, 0, -.615, -.112); box(blk, .018, .15, .03, M.steel, 0, -.545, -.055).rotation.x = .72;
  bake(blk); bake(strap);
}
// ---------- the load: a 10 t steel coil on a C-hook. Coil 1.35 m outside, 0.6 m eye, 1.1 m wide: pi/4 (1.35^2 - 0.6^2) x 1.1 = 1.26 m3 x 7.85 = 9.9 t ----------
const CO = .675, CI = .3, CW = 1.1;
const coilW = weather(mat('#858c94', .85, .36, { roughnessMap: grain }), { dirt: '#4a4d52', rust: '#7a5a3a', amt: .3, rusty: .3, streak: .2, scale: 2 }), coilE = mat('#6b7178', .8, .5, { side: THREE.DoubleSide });
const coilF = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: .85, roughness: .42, map: canvasTex(512, 512, (g, w) => { g.fillStyle = '#939aa1'; g.fillRect(0, 0, w, w); for (let r = 100; r < 258; r += 1.3) { const v = 128 + (Math.sin(r * 2.9) + Math.sin(r * 7.3)) * 14 + rnd() * 22; g.strokeStyle = `rgb(${v},${v + 3},${v + 7})`; g.lineWidth = 1.4; g.beginPath(); g.arc(256, 256, r, 0, TAU); g.stroke(); } }) });
const rigM = weather(paint('#c5212b'), { dirt: '#4a2018', amt: .25, streak: .25, rusty: .15, scale: 1.3 }), wood = mat('#8b6b47', 0, .85, { roughnessMap: grain });
function coil(p, x, y, z) {                                          // axis along local x
  const g = group(p, x, y, z);
  add(g, new THREE.CylinderGeometry(CO, CO, CW, 80, 1, true), coilW).rotation.z = Math.PI / 2;
  add(g, new THREE.CylinderGeometry(CI, CI, CW, 48, 1, true), coilE).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const f = add(g, new THREE.RingGeometry(CI, CO, 80), coilF, s * CW / 2, 0, 0); f.rotation.y = s * Math.PI / 2; add(g, new THREE.TorusGeometry(CO - .008, .014, 8, 80), coilW, s * CW / 2, 0, 0).rotation.y = Math.PI / 2; add(g, new THREE.TorusGeometry(CI + .006, .01, 8, 48), coilE, s * CW / 2, 0, 0).rotation.y = Math.PI / 2; }
  for (const x_ of [-.3, .3]) { cyl(g, CO + .007, .05, M.dark, 'x', x_, 0, 0); box(g, .05, .03, .09, M.steel, x_, CO + .012, 0); }        // steel straps
  return g;
}
// C-hook: ring on the hook, lifting eye above the coil's middle, stem beside the coil, arm through the eye. sg: side of the stem. Returns the group; userData.c is the coil's centre height
function coilRig(p, RY, rr, sg) {
  const g = group(p), topTop = RY - rr * 1.25, c = topTop - .2 - CO, armY = c + .1;
  add(g, new THREE.TorusGeometry(rr, rr * .22, 12, 40), stl, 0, RY, 0);
  box(g, rr * 1.6, rr * 1.1, .14, rigM, 0, RY - rr * 1.05, 0); cyl(g, rr * .28, .2, M.dark, 'z', 0, RY - rr * 1.05, 0);
  box(g, 1.3, .2, .26, rigM, sg * .3, topTop - .1, 0); box(g, .24, topTop - armY, .26, rigM, sg * .85, (topTop - .2 + armY - .2) / 2, 0);
  cyl(g, .19, 1.4, rigM, 'x', sg * .2, armY, 0); add(g, new THREE.SphereGeometry(.19, 24, 16), rigM, -sg * .5, armY, 0); box(g, .3, .3, .3, rigM, sg * .85, armY - .05, 0);
  for (const x_ of [.6, .95]) bolt(g, 'z', sg * x_, topTop - .1, .14, .03);
  for (const y of [armY + .02, armY - .2]) bolt(g, 'z', sg * .85, y, .14, .03);
  coil(g, 0, c, 0); bake(g); g.userData.c = c; return g;
}
const eRig = coilRig(hb, -.84, .085, -1);                           // the EOT crane's coil: stem behind the coil, away from the camera
/* the press tool of the copied film, not used
const DL = 2.35, DH = .69, load = group(hb); {
  const die = weather(paint('#51606f'), { amt: .3, streak: .2, rusty: .2, scale: 1.4 }), plate2 = weather(mat('#8d959d', .75, .42), { amt: .3, rusty: .25, scale: 2 }), L = group(load, 0, -DL - DH, 0);
  box(L, 1.15, .15, 1.7, die, 0, .075, 0); box(L, 1.15, .15, 1.7, die, 0, DH - .075, 0); box(L, .95, .17, 1.3, plate2, 0, .235, 0); box(L, .95, .16, 1.3, plate2, 0, .46, 0); for (const x of [-.47, .47]) for (const z of [-.74, .74]) cyl(L, .055, .39, chrome, 'y', x, .345, z); for (let i = 0; i < 6; i++) for (const e of [.235, .46]) add(L, new THREE.CylinderGeometry(.022, .022, .02, 6), boltM, .485, e, -.5 + i * .2).rotation.z = Math.PI / 2;
  for (const x of [-.45, .45]) for (const z of [-.7, .7]) { cyl(L, .045, .02, stl, 'y', x, DH + .01, z); const o = add(L, new THREE.TorusGeometry(.045, .014, 10, 24), stl, x, DH + .06, z); o.rotation.y = z * x > 0 ? -.6 : .6; }
  const t8 = mat('#ffffff', 0, .7, { transparent: true, map: canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#f4f5f6'; g.font = '900 118px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('8 t', w / 2, h / 2 + 8); }) }); const f = add(L, new THREE.PlaneGeometry(.58, .145), t8, .577, DH - .075, 0); f.rotation.y = Math.PI / 2; f.castShadow = false;
  const ring = add(load, new THREE.TorusGeometry(.085, .016, 12, 36), stl, 0, -.79, 0); ring.scale.y = 1.25; ring.rotation.y = Math.PI / 2;
  const lk = new THREE.TorusGeometry(.019, .0065, 8, 14); lk.scale(1, 1.55, 1);
  for (const x of [-.45, .45]) for (const z of [-.7, .7]) { const a = V(0, -.89, 0), b = V(x, -DL + .09, z), d = b.clone().sub(a), n = Math.round(d.length() / .046), Q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), Y = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2); for (let i = 0; i <= n; i++) { const o = add(load, lk, stl); o.position.copy(a).addScaledVector(d, i / n); o.quaternion.copy(Q); if (i % 2) o.quaternion.multiply(Y); } }
  bake(load);
}
*/
// ---------- EOT trolley and hoist: drum, gearbox, motor, top sheave, fixed rope end ----------
const TY = GT + .12, YT = TY + .3, YD = TY + .62, RD = .175, ZD = RP + RD, XA = -.19, PIT = .0165, DW = .25, trol = group(carr, 0, TY, 0), dr = group(carr, 0, YD, ZD), tp = group(carr, 0, YT, -RP), tps = group(tp); {
  const f = trol, y0 = YD - TY; for (const z of [-.78, .78]) box(f, 1.9, .2, .12, yel, 0, .2, z); for (const x of [-.62, .62]) { box(f, .12, .18, 1.6, yel, x, .22, 0); } for (const x of [-.75, .75]) for (const z of [-.6, .6]) { cyl(f, .13, .09, M.steel, 'x', x, .13, z); for (const q of [-1, 1]) cyl(f, .155, .02, M.steel, 'x', x + q * .055, .13, z); box(f, .24, .14, .3, M.dark, x, .27, z); }
  for (const z of [.19, .5]) box(f, 1.3, .07, .09, yel, 0, .28, z < .3 ? .5 : .62); box(f, .5, .07, .1, yel, .62, .3, ZD);
  // drum: machined grooves, end flanges, bearing stand at the front, gearbox and motor behind
  const pts = [[.06, XA - .05]]; for (let i = 0; i <= 26 * 10; i++) { const u = i / 10; pts.push([RD - RR - .0015 + .004 * Math.abs(Math.sin(u * Math.PI)), XA + (u - .5) * PIT]); } pts.push([.06, XA + 26 * PIT + .02]); add(dr, new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(a[0], a[1])), 72), shM).rotation.z = -Math.PI / 2;
  for (const x of [XA - .035, XA + 26 * PIT + .02]) { cyl(dr, .225, .022, webM, 'x', x, 0, 0); for (let i = 0; i < 8; i++) add(dr, new THREE.CylinderGeometry(.011, .011, .012, 6), boltM, x + .016, Math.cos(i * TAU / 8) * .11, Math.sin(i * TAU / 8) * .11).rotation.z = Math.PI / 2; box(dr, .006, .1, .03, M.orange, x + .012, .165, 0); } cyl(dr, .045, .8, pinM, 'x', .05, 0, 0); bake(dr);
  const br = new THREE.Shape(); br.moveTo(-.16, 0); br.lineTo(.16, 0); br.lineTo(.07, y0 - .28); br.absarc(0, y0 - .28, .075, 0, Math.PI); br.closePath(); const bs = add(f, extr(br, .05, .004), yel, .36, .28, ZD); bs.rotation.y = Math.PI / 2; cyl(f, .05, .03, M.dark, 'x', .425, y0, ZD);
  box(f, .26, .5, .56, M.gearbox, -.46, y0 - .06, ZD + .04); box(f, .3, .03, .62, M.gearbox, -.46, y0 - .02, ZD + .04); for (const z of [-.2, 0, .2]) for (const y of [-.2, .12]) bolt(f, 'x', -.32, y0 + y, ZD + .04 + z, .012); box(f, .34, .06, .6, M.gearbox, -.46, .32, ZD + .04);
  cyl(f, .14, .42, M.motor, 'z', -.46, y0 + .02, ZD + .56); cyl(f, .165, .03, M.motor, 'z', -.46, y0 + .02, ZD + .34); cyl(f, .15, .08, M.dark, 'z', -.46, y0 + .02, ZD + .8); for (let i = 0; i < 20; i++) { const a = i * TAU / 20, b = box(f, .03, .008, .36, M.motor, -.46 + Math.cos(a) * .15, y0 + .02 + Math.sin(a) * .15, ZD + .55); b.rotation.z = a; }
  // top sheave in its bracket, and the wedge socket that holds the fixed end
  for (const z of [-RP - .05, -RP + .05]) { const s = new THREE.Shape(); s.moveTo(-.05, -.04); s.lineTo(.05, -.04); s.lineTo(.07, .2); s.lineTo(-.07, .2); s.closePath(); add(f, extr(s, .012, .002), yel, 0, YT - TY, z - .006); } box(f, 1.3, .07, .17, yel, 0, YT - TY + .23, -RP); for (const x of [-.6, .6]) box(f, .07, .34, .15, yel, x, YT - TY + .07, -RP); cyl(tp, .03, .13, pinM, 'z', 0, 0, 0);
  box(f, .6, .07, .1, yel, -.35, .3, RP); box(f, .05, .12, .06, M.dark, -A0, .24, RP); cyl(f, .016, .12, M.steel, 'y', -A0, .13, RP); bake(f); bake(sheave(tps, RP, RR, 0, TAU)); bake(bearing(tp));
}
const YE = TY + .1, rope = ropeMesh(carr), turns = h => 3.2 + 4 * (h + 3.6) / (TAU * RD);
// rope path for hook block height h; returns the height-independent point list and the drum turns
function reeve(h) {
  const P = [V(-A0, YE, RP)], n = turns(h), arc = (f, k = 28) => { for (let i = 0; i <= k; i++) P.push(f(i / k * Math.PI)); };
  P.push(V(-A0, h + .3, RP)); arc(a => V(-A0, h - RP * Math.sin(a), RP * Math.cos(a))); arc(a => V(-A0 * Math.cos(a), YT + A0 * Math.sin(a), -RP)); arc(a => V(A0, h - RP * Math.sin(a), -RP * Math.cos(a)));
  const M_ = 560; for (let i = 0; i <= M_; i++) { const u = i / M_ * n; P.push(V(XA + PIT * (n - u), YD + RD * Math.sin(u * TAU), ZD - RD * Math.cos(u * TAU))); } return { P, n };
}
// self-check: the same rope at every height, so 1 m of lift really winds 4 m (0.5 % for the rope's slant to the drum and the drawn corners)
{ const len = h => { const { P } = reeve(h); let s = 0; for (let i = 1; i < P.length; i++) s += P[i].distanceTo(P[i - 1]); return s; }, d = len(-3.5) - len(-.4); console.log('rope length change over 3.1 m of lift:', d.toFixed(4)); if (Math.abs(d) > .005 * 12.4) throw new Error('rope length changes with the height: ' + d); }
// ---------- the operator, well away from the load, with a remote control ----------
function worker(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  const std = (color, roughness = .75) => new THREE.MeshStandardMaterial({ color, roughness });
  const shirt = std(0x2f4a6b), pant = std(0x2b2f38), vest = std(0xff6a13, .6), band = std(0xe8edf0, .3), skin = std(0xc98e6a, .65),
    boot = std(0x241a14, .6), glove = std(0x3a3d42), hat = std(0xf2b21b, .35), hair = std(0x1c1410);
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const limb = (a, b, r, m) => { const d = b.clone().sub(a), o = add(new THREE.CapsuleGeometry(r, d.length(), 8, 20), m, 0, 0, 0); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
  const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = add(new THREE.SphereGeometry(r, 32, 24), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
  for (const s of [-1, 1]) {
    limb(V(s * .1, .92, 0), V(s * .14, .52, .01), .085, pant); limb(V(s * .14, .52, .01), V(s * .15, .14, 0), .068, pant);
    ball(.09, boot, s * .15, .07, .05, 1, .8, 1.7);
    limb(V(s * .27, 1.42, 0), V(s * .35, 1.14, -.01), .062, shirt); limb(V(s * .35, 1.14, -.01), V(s * .37, .88, .05), .048, skin);
    ball(.055, glove, s * .372, .82, .06, 1, 1.25, .8);
    ball(.085, shirt, s * .235, 1.43, 0);
    ball(.028, skin, s * .128, 1.66, 0, .6, 1, .8);
    ball(.014, hair, s * .045, 1.675, .122);
  }
  const torso = (pts, m) => { const o = add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40), m, 0, 0, 0); o.scale.z = .66; return o; };
  torso([[0, .86], [.17, .9], [.175, 1], [.165, 1.08]], pant);
  torso([[.165, 1.06], [.19, 1.18], [.24, 1.34], [.23, 1.44], [.12, 1.51], [0, 1.52]], shirt);
  torso([[.178, 1.07], [.2, 1.18], [.25, 1.34], [.24, 1.43], [.15, 1.49]], vest);
  for (const [y, r] of [[1.16, .2], [1.3, .244]]) { const o = add(new THREE.TorusGeometry(r, .014, 8, 48), band, 0, y, 0); o.rotation.x = Math.PI / 2; o.scale.y = .66; }
  { const o = add(new THREE.TorusGeometry(.172, .022, 8, 48), boot, 0, 1.04, 0); o.rotation.x = Math.PI / 2; o.scale.y = .66; }
  limb(V(0, 1.48, 0), V(0, 1.58, 0), .055, skin);
  ball(.13, skin, 0, 1.66, 0, .96, 1.1, .98); ball(.022, skin, 0, 1.645, .128, .8, 1.1, 1);
  ball(.132, hair, 0, 1.685, -.022, 1, 1, .95);
  add(new THREE.SphereGeometry(.152, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0, 1.73, 0);
  add(new THREE.CylinderGeometry(.175, .182, .018, 40), hat, 0, 1.732, .012);
  { const o = add(new THREE.TorusGeometry(.152, .012, 8, 40, Math.PI), hat, 0, 1.73, 0); o.rotation.y = Math.PI / 2; }
  return g;
}

for (const [x, z, r] of [[-4, 9, Math.PI + .3], [EX - 4, 9.5, Math.PI - .4]]) { const man = worker(0, 0); man.position.set(x, 0, z); man.rotation.y = r; box(man, .16, .1, .07, M.orange, .3, 1.0, .2); bake(man); }   // operators with a remote control, well away from the loads
/* display stand of the copied film, not used
const STG = group(world, 26, -3.2, -17); STG.rotation.y = Math.PI / 2; const gA = group(STG), gB = group(STG), sW = (x, y, z) => STG.localToWorld(V(x, y, z));
const wireT = canvasTex(128, 128, (g, w) => { g.fillStyle = '#6f777f'; g.fillRect(0, 0, w, w); const c = (x, y, r) => { const l = g.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r); l.addColorStop(0, '#fbfcfd'); l.addColorStop(1, '#a3abb3'); g.fillStyle = l; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }; c(64, 64, 11.5); for (let i = 0; i < 6; i++) c(64 + 24 * Math.cos(i * TAU / 6), 64 + 24 * Math.sin(i * TAU / 6), 11.5); for (let i = 0; i < 12; i++) c(64 + 48 * Math.cos(i * TAU / 12 + .26), 64 + 48 * Math.sin(i * TAU / 12 + .26), 11.8); });
const wireM = mat('#ffffff', .5, .4, { map: wireT }), strandM = weather(mat('#aab2ba', .8, .35), { amt: .1, streak: 0, rusty: .05, scale: 3 });
function ropePiece(p, r, len) { const g = group(p); cyl(g, r / 3 * .98, len, strandM, 'z', 0, 0, -len / 2); const c0 = add(g, new THREE.CircleGeometry(r / 3 * .98, 32), wireM, 0, 0, .002); c0.castShadow = false; for (let k = 0; k < 6; k++) { const pt = []; for (let i = 0; i <= 40; i++) { const a = k * TAU / 6 + Math.PI / 6 - i / 40 * len / (r * 13) * TAU; pt.push(V(Math.cos(a) * r * 2 / 3, Math.sin(a) * r * 2 / 3, -i / 40 * len)); } tube(g, pt, r / 3, strandM, 60); const a = k * TAU / 6 + Math.PI / 6, c = add(g, new THREE.CircleGeometry(r / 3, 32), wireM, Math.cos(a) * r * 2 / 3, Math.sin(a) * r * 2 / 3, .003); c.castShadow = false; } return bake(g); }
const GR = .3, GRV = [[0, 1.55, .32, 1, 1], [-1.02, -.95, .235, 1, 1], [1.02, -.95, .52, 1.12, .88]].map(([x, y, q, sx, sy]) => {       // x, y of the piece, groove radius, rope squash
  const g = group(gA, x, y, 0), al = 1.17, top = 1.18, bt = .26, s = new THREE.Shape(), yc = bt + q, ex = q * Math.sin(al) + (top - yc + q * Math.cos(al)) * Math.cos(al) / Math.sin(al); s.moveTo(-.86, -.3); s.lineTo(.86, -.3); s.lineTo(.86, top); s.lineTo(ex, top); for (let i = 0; i <= 20; i++) { const a = al - i / 20 * 2 * al; s.lineTo(q * Math.sin(a), yc - q * Math.cos(a)); } s.lineTo(-ex, top); s.lineTo(-.86, top); s.closePath();
  add(g, new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }), [secM, shM], 0, 0, -1.2); box(g, 1.9, .1, 1.7, clay2, 0, -.36, -.5); const ry = q < GR ? yc + (GR - q) / Math.cos(al) : bt + GR * sy, r = ropePiece(g, GR, 1.5); r.scale.set(sx, sy, 1); r.position.z = .12; return { g, r, ry, q, al, yc, x, y };
});
{ const b = box(gA, 16, 18, .2, clay, 0, .5, -1.7); b.castShadow = false; }
// wheel sizes: the large one is the hook block's own wheel (280 mm), the small one 100 mm
const SB = 10, bigG = group(gB, -1.02, -.35, 0), smG = group(gB, 1.62, -.35, 0), R2 = .05; for (const g of [bigG, smG]) g.scale.setScalar(SB); const bigS = group(bigG), smS = group(smG);
bake(sheave(bigS, RP, RR, 0, TAU, .07, true)); bake(bearing(bigG)); { revolve(smS, halfRim(R2, RR, .0155), shM, 0, TAU); revolve(smS, [[.016, -.02], [.036, -.02], [.036, .012], [.016, .012]], shM, 0, TAU); add(smS, extr((() => { const m = new THREE.Shape(); m.absarc(0, 0, .034, -.2, .2); m.absarc(0, 0, .02, .2, -.2, true); return m; })(), .002), M.orange, 0, 0, .0125); bake(smS); cyl(smG, .016, .07, pinM, 'z', 0, 0, 0); }
cyl(bigG, .03, .09, pinM, 'z', 0, 0, 0); { const m = new THREE.Shape(); m.absarc(0, 0, .112, -.12, .12); m.absarc(0, 0, .076, .12, -.12, true); add(bigS, extr(m, .002), M.orange, 0, 0, .007); }
for (const [g, x] of [[bigG, -1.02], [smG, 1.62]]) { box(gB, .5, 2.2, .18, clay2, x, -.9, -.75); cyl(gB, .2, .6, clay2, 'z', x, -.35, -.5); } box(gB, 7, .2, 2.4, clay2, 0, -2.5, -.4); box(gB, 16, 18, .2, clay, 0, 1, -1.9).castShadow = false;
const rB = ropeMesh(gB), rS = ropeMesh(gB), uRope = (x, y, r) => { const P = [V(x + r, y + 7, 0), V(x + r, y + .4, 0)]; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; P.push(V(x + r * Math.cos(a), y - r * Math.sin(a), 0)); } P.push(V(x - r, y + .4, 0), V(x - r, y + 7, 0)); return P; };
const broken = group(gB); { const r = mulberry(31); for (let i = 0; i < 16; i++) { const a = .5 + r() * 2.1, q = .5 + .07, o = V(1.62 + Math.cos(a) * q, -.35 - Math.sin(a) * q, .02 + r() * .05), d = V(Math.cos(a) + (r() - .5) * .9, -Math.sin(a) + (r() - .5) * .9, .5 + r() * .5).normalize(); tube(broken, [o, o.clone().addScaledVector(d, .12), o.clone().addScaledVector(d, .23).add(V((r() - .5) * .12, (r() - .5) * .12, 0))], .011, stl, 6); } bake(broken); }
*/
// ---------- the gantry crane in the steel yard: legs on ground rails 20 m apart, two box girders, trolley with hoist ----------
const GH = 10, YR = .82, YB = 9.7, YGD = 1.3, YGT = YB + YGD, GZ = 1.35, GW = .7;     // half span, rail top, girder underside, depth, top, girder offset from the centre, girder width
const yelB = weather(M.yellow.clone(), { dirt: '#6a5326', amt: .25, streak: .25, rusty: .15, scale: 1.1 });   // leg B has a material of its own: it glows at the end
const gfix = group(world), gcar = group(world);
{ // ground rails on steel beams and sleepers, with stops
  for (const s of [-1, 1]) {
    const g = group(gfix, s * GH, YR, 0); g.rotation.y = Math.PI / 2; rail(g, 56, 0, 0, 0, M.grey);
    for (let z = -27; z <= 27; z += 2.4) box(gfix, 1.5, .14, .5, conc, s * GH, .07, z);
    for (const e of [-1, 1]) { box(gfix, .9, .9, .6, M.dark, s * GH, .5, e * 28.3); box(gfix, .96, .16, .66, warn, s * GH, .98, e * 28.3); }
  }
}
function legOf(s, m) {
  const g = group(gfix, s * GH, 0, 0), a0 = 2.45, yTop = YB - .55, zb = 3.3, zt = 1.6, f = y => zb + (zt - zb) * (y - a0) / (yTop - a0);
  const wg = group(g); wg.rotation.y = Math.PI / 2;
  for (const z of [-3.6, -1.6, 1.6, 3.6]) { wheel(wg, -z, YR + R, 0); for (const e of [-1, 1]) { box(g, .14, 1.05, .95, m, e * .3, 1.4, z); cyl(g, .13, .06, M.dark, 'x', e * .38, YR + R, z); } }
  drive(wg, -3.6, YR + R, 0, s);
  box(g, 1.0, .55, 9.0, m, 0, 2.18, 0); for (const z of [-4.1, -2.6, -.5, 1.0, 2.6, 4.1]) box(g, 1.04, .05, .5, m, 0, 2.47, z);
  for (const e of [-1, 1]) { box(g, .4, .3, .3, M.dark, 0, 2.05, e * 4.65); cyl(g, .1, .3, M.black, 'z', 0, 2.05, e * 4.85); }
  for (const e of [-1, 1]) {
    strut(g, V(0, a0, e * zb), V(0, yTop, e * zt), .75, .6, m);
    for (let y = 3.2; y < yTop - .3; y += .95) { for (const o of [-1, 1]) bolt(g, 'x', o * .385, y, e * f(y), .03); }
    box(g, 1.3, .06, .9, m, 0, a0 + .03, e * zb); for (const x_ of [-.42, .42]) for (const z_ of [-.3, .3]) bolt(g, 'y', x_ * .8, a0 + .08, e * zb + z_, .03);
  }
  box(g, 1.1, .6, 3.9, m, 0, YB - .3, 0); box(g, 1.2, .06, 4.1, m, 0, YB + .03, 0);
  for (const y of [6.0, 8.2]) box(g, .6, .45, 2 * f(y) - .2, m, 0, y, 0);
  for (const [y0, y1] of [[3.4, 6.0], [6.0, 8.2]]) for (const e of [-1, 1]) strut(g, V(0, y0, -e * f(y0)), V(0, y1, e * f(y1)), .4, .3, m);
  for (const z of [-1.4, 1.4]) for (const y of [YB - .15, YB - .45]) for (const e of [-1, 1]) bolt(g, 'x', e * .56, y, z, .03);
  if (s < 0) { for (let y = a0 + .4; y < yTop - .2; y += .32) box(g, .05, .04, .5, M.steel, -.55, y, f(y) + .75); for (const o of [-.25, .25]) strut(g, V(-.55, a0 + .3, f(a0 + .3) + .75 + o), V(-.55, yTop - .3, f(yTop - .3) + .75 + o), .05, .05, M.steel); }   // ladder on the outer face of leg A
  return g;
}
legOf(-1, yel); legOf(1, yelB);
{ // two welded box girders on the leg heads, trolley rails on clips, service walkway with handrail on the front girder
  for (const e of [-1, 1]) {
    const z = e * GZ, ym = YB + YGD / 2;
    for (const q of [-1, 1]) box(gfix, 21.4, YGD - .08, .03, yel, 0, ym, z + q * GW / 2);
    for (const y of [YB + .02, YGT - .02]) { box(gfix, 21.4, .04, GW + .14, yel, 0, y, z); for (const q of [-1, 1]) cyl(gfix, .012, 21.3, yel, 'x', 0, y + (y < ym ? .03 : -.03), z + q * (GW / 2 - .03)); }
    for (const x_ of [-1, 1]) box(gfix, .04, YGD, GW + .14, yel, x_ * 10.7, ym, z);
    for (let x_ = -10.2; x_ <= 10.21; x_ += .85) for (const q of [-1, 1]) box(gfix, .05, YGD - .14, .03, yel, x_, ym, z + q * (GW / 2 + .03));
    box(gfix, 21, .05, .16, M.rail, 0, YGT + .025, z); box(gfix, 21, .05, .07, M.rail, 0, YGT + .075, z); box(gfix, 21, .06, .1, M.rail, 0, YGT + .13, z);
    for (let x_ = -10.2; x_ <= 10.21; x_ += .5) for (const q of [-1, 1]) box(gfix, .12, .035, .07, M.dark, x_, YGT + .05, z + q * .1);
    for (const x_ of [-1, 1]) box(gfix, .3, .32, .5, M.dark, x_ * 10.3, YGT + .24, z);
  }
  const wz = GZ + GW / 2 + .5;
  box(gfix, 21, .05, .8, M.grey, 0, YGT - .2, wz); box(gfix, 21, .12, .04, yel, 0, YGT - .1, wz + .4);
  for (let x_ = -10.2; x_ <= 10.21; x_ += 1.7) { box(gfix, .05, 1.0, .05, yel, x_, YGT + .3, wz + .38); box(gfix, .05, .06, .78, yel, x_, YGT - .3, wz); const d = box(gfix, .04, .7, .04, yel, x_, YGT - .5, wz - .2); d.rotation.x = -.6; }
  for (const y of [YGT + .35, YGT + .8]) cyl(gfix, .022, 21, yel, 'x', 0, y, wz + .38);
  const b = add(gfix, new THREE.PlaneGeometry(10.5, 1.025), mat('#ffffff', 0, .6, { map: brand, transparent: true }), 0, YB + YGD / 2, GZ + GW / 2 + .09); b.castShadow = false;
}
bake(gfix);
// ---------- steel coils in the yard, on timber cradles: the cradle under the hook is empty (that coil is on the hook) ----------
{ const st = group(world); for (let k = -2; k <= 8; k++) { const x = 5 - k * 1.6; box(st, .5, .2, 1.3, wood, x, .1, 0); for (const e of [-1, 1]) box(st, .18, .18, .3, wood, x + e * .36, .22, 0); if (k === 0) continue; const c0 = coil(st, x, .2 + CO - .03, 0); c0.rotation.y = Math.PI / 2; }
  bake(st); }
// ---------- trolley on the girders: four wheels, frame, drum with gearbox and motor, brake ----------
const YW = YGT + .15 + .24, YF = YGT + .8, YDc = YGT + 1.55, RDg = .3, PITg = .032, RRg = .014, RPg = .3, gwh = [], gst = group(gcar);
for (const x_ of [-1.3, 1.3]) for (const e of [-1, 1]) {
  const w = group(gcar, x_, YW, e * GZ); cyl(w, .24, .14, M.steel, 'z', 0, 0, 0); for (const q of [-1, 1]) cyl(w, .27, .02, M.steel, 'z', 0, 0, q * .08); cyl(w, .07, .3, M.dark, 'z', 0, 0, 0); box(w, .2, .04, .16, M.orange, 0, .19, 0); bake(w); gwh.push(w);
  box(gst, .5, .42, .16, M.dark, x_, YW + .08, e * (GZ + .2)); box(gst, .5, .42, .16, M.dark, x_, YW + .08, e * (GZ - .2));
}
{ const f = gst;
  for (const x_ of [-1.3, 1.3]) { box(f, .45, .45, 4.6, yel, x_, YF, .55); for (const z of [-1.6, 2.7]) for (const q of [-1, 1]) bolt(f, 'x', x_ + q * .23, YF, z, .03); }
  for (const z of [-.95, .95]) box(f, 2.6, .4, .3, yel, 0, YF, z);
  box(f, .16, .16, 1.9, yel, .3, YF - .12, 0); cyl(f, .06, .16, M.dark, 'y', .3, YF - .3, 0);        // equaliser bar and socket: the fixed rope end
  for (const z of [-.85, .98]) { box(f, .7, .55, .28, M.dark, 0, YF + .48, z); cyl(f, .2, .3, M.black, 'z', 0, YDc, z); }
  cyl(f, .07, 2.6, M.steel, 'z', 0, YDc, .2);
  box(f, 1.1, 1.1, .8, M.gearbox, 0, YDc - .05, 1.55); box(f, 1.2, .06, .9, M.gearbox, 0, YDc + .52, 1.55);
  for (const x_ of [-.4, 0, .4]) for (const y of [-.4, .3]) bolt(f, 'z', x_, YDc + y, 1.96, .025);
  cyl(f, .3, .9, M.motor, 'z', 0, YDc - .05, 2.5); cyl(f, .34, .06, M.motor, 'z', 0, YDc - .05, 2.05); cyl(f, .3, .1, M.dark, 'z', 0, YDc - .05, 2.98);
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24, q = box(f, .04, .012, .8, M.motor, Math.cos(a) * .31, YDc - .05 + Math.sin(a) * .31, 2.5); q.rotation.z = a; }
  box(f, .3, .2, .4, M.grey, 0, YDc + .33, 2.5); box(f, 1.3, .1, 1.5, yel, 0, YF + .1, 2.3);
  cyl(f, .3, .05, M.dark, 'z', 0, YDc, -1.08); box(f, .22, .5, .16, M.orange, 0, YDc + .2, -1.0);
  bake(f);
}
const gdr = group(gcar, 0, YDc, 0); {
  const pts = [[.07, -.72]]; for (let i = 0; i <= 40 * 8; i++) { const u = i / 8; pts.push([RDg - .004 + .006 * Math.abs(Math.sin(u * Math.PI)), -.66 + u * PITg]); } pts.push([.07, .66 + .06]);
  add(gdr, new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(a[0], a[1])), 96), shM).rotation.x = Math.PI / 2;
  for (const z of [-.69, .69]) { cyl(gdr, .4, .04, webM, 'z', 0, 0, z); for (let i = 0; i < 12; i++) bolt(gdr, 'z', Math.cos(i * TAU / 12) * .34, Math.sin(i * TAU / 12) * .34, z + Math.sign(z) * .02, .02); box(gdr, .12, .16, .012, M.orange, 0, .33, z + Math.sign(z) * .025); }
  gear(gdr, .38, 40, M.steel, 0, 0, .8); bake(gdr);
}
// ---------- hook block: one sheave 0.6 m between yellow plates, crosshead, swivel, hook; the C-hook hangs in the hook ----------
const ghb = group(gcar), gsh = group(ghb), gbk = group(ghb); {
  const s = new THREE.Shape(); s.moveTo(-.2, -.8); s.lineTo(.2, -.8); s.lineTo(.2, -.52); s.lineTo(.4, -.22); s.lineTo(.4, 0); s.absarc(0, 0, .4, 0, Math.PI); s.lineTo(-.4, -.22); s.lineTo(-.2, -.52); s.closePath();
  for (const z of [-.13, .13]) { add(gbk, extr(s, .03, .004), yel, 0, 0, z - .015); for (const a of [[.3, -.32], [-.3, -.32], [.24, .2], [-.24, .2]]) bolt(gbk, 'z', a[0], a[1], z + Math.sign(z) * .02, .022); cyl(gbk, .07, .02, M.dark, 'z', 0, 0, z + Math.sign(z) * .03); }
  cyl(gbk, .05, .34, pinM, 'z', 0, 0, 0);
  const rp = RPg, rr = RRg * 1.05, prof = [[rp + .07, -.05], [rp + .07, -.03], [rp + .02, -.012], [rp - rr, -.004], [rp - rr, .004], [rp + .02, .012], [rp + .07, .03], [rp + .07, .05], [rp - .06, .05], [rp - .06, -.05]];
  add(gsh, new THREE.LatheGeometry([...prof, prof[0]].map(a => new THREE.Vector2(a[0], a[1])), 96), shM).rotation.x = Math.PI / 2;
  const w = new THREE.Shape(); w.absarc(0, 0, rp - .055, 0, TAU); for (let i = 0; i < 8; i++) w.holes.push(hole(Math.cos(i * TAU / 8) * .19, Math.sin(i * TAU / 8) * .19, .05)); add(gsh, extr(w, .03), webM, 0, 0, -.015);
  cyl(gsh, .11, .1, shM, 'z', 0, 0, 0); for (const z of [-.052, .052]) { const m = new THREE.Shape(); m.absarc(0, 0, .3, -.18, .18); m.absarc(0, 0, .2, .18, -.18, true); add(gsh, extr(m, .004), M.orange, 0, 0, z > 0 ? .05 : -.054); }
  box(gbk, .8, .16, .34, stl, 0, -.88, 0); cyl(gbk, .07, .5, stl, 'y', 0, -.98, 0); cyl(gbk, .11, .05, M.steel, 'y', 0, -.78, 0); cyl(gbk, .12, .07, M.dark, 'y', 0, -1.06, 0);
  const hp = [[0, -.4], [0, -.47], [.045, -.515], [.1, -.575], [.105, -.66], [.045, -.73], [-.04, -.735], [-.1, -.68], [-.112, -.615]].map(a => V(a[0] * 1.5, -.95 + (a[1] + .4) * 1.5, 0));
  tube(gbk, hp, .055, stl, 70); add(gbk, new THREE.SphereGeometry(.055, 20, 14), stl, -.168, -1.2725, 0); box(gbk, .03, .2, .05, M.steel, -.08, -1.18, .0).rotation.z = .5;
  bake(gbk); bake(gsh);
}
const grig = coilRig(ghb, -1.635, .16, 1); grig.rotation.y = Math.PI / 2;            // stem goes to -z, behind the coil as seen from the front
const GC = grig.userData.c;                                                          // coil centre, below the block's sheave
const grope = ropeMesh(gcar);
function gropeP(h, n) {                                                              // fixed end on the trolley, down the right part, under the sheave, up the left part, wound n turns on the drum
  const P = [V(.3, YF - .38, 0), V(.3, h, 0)]; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI; P.push(V(.3 * Math.cos(a), h - .3 * Math.sin(a), 0)); }
  const z0 = -.55, M_ = 220, Rw = RDg + .008; P.push(V(-.3, YDc - .4, 0)); for (let i = 0; i <= M_; i++) { const u = i / M_ * n, th = Math.PI - TAU * u; P.push(V(Rw * Math.cos(th), YDc + Rw * Math.sin(th), z0 + PITg * (n - u))); } return P;
}
sun.color.set('#fff3e2'); sun.intensity = 2.9; rim.color.set('#cfe0ff'); rim.intensity = .7; scene.environmentIntensity = .8; sun.shadow.mapSize.set(4096, 4096);
const bokeh = new BokehPass(scene, camera, { focus: 30, aperture: .0002, maxblur: .0075 }); composer.insertPass(bokeh, composer.passes.length - 1); bokeh.setSize(W * SS, H * SS);


// ---------- overlay ----------
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const logo = new Image(); logo.src = 'brand/company-logo-transparent.png';
const font = (w, s) => { g.font = `${w} ${s}px Inter`; };
const px = v => { const p = v.clone().project(camera); return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H]; };
const alpha = (a, f) => { if (a <= .003) return; g.save(); g.globalAlpha *= clamp(a); f(); g.restore(); };
// words in two colours, centred, wrapped to maxW
function rich(parts, y, w, size, maxW, lh = size * 1.25) {
  font(w, size); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const words = parts.flatMap(([s, r]) => s.split(/(?<= )/).filter(Boolean).map(x => [x, r]));
  const wrap = mw => { const ls = [[]]; let x = 0; for (const wd of words) { if (x + g.measureText(wd[0].trimEnd()).width > mw && ls.at(-1).length) { ls.push([]); x = 0; } ls.at(-1).push(wd); x += g.measureText(wd[0]).width; } return ls; };
  let lines = wrap(maxW); for (let mw = maxW - 20; mw > 200 && lines.length > 1; mw -= 20) { const l = wrap(mw); if (l.length > lines.length) break; lines = l; }   // even line lengths
  lines.forEach((l, i) => {
    let cx = (W - g.measureText(l.map(a => a[0]).join('').trimEnd()).width) / 2;
    for (const [s, r] of l) { g.fillStyle = r ? RED : INK; g.fillText(s, cx, y + (i - (lines.length - 1) / 2) * lh); cx += g.measureText(s).width; }
  });
}
// leader label: ringed dot on the part, red line with one bend, white name plate
function label(txt, v, dx, dy, a) {
  alpha(a, () => {
    const [x, y] = px(v), k = eo(a), lx = clamp(x + dx, 240, W - 240), ly = y + dy, bx = lerp(x, lx, .55);
    g.lineJoin = 'round'; for (const [c, w] of [['rgba(255,255,255,.9)', 9], [ACC, 5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(lerp(x, bx, k), lerp(y, ly, k)); g.lineTo(lerp(x, lx, k), lerp(y, ly, k)); g.stroke(); }
    g.beginPath(); g.arc(x, y, 11, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(x, y, 7.5, 0, TAU); g.fillStyle = ACC; g.fill();
    plate(txt, lx, ly, 46);
  });
}
function plate(txt, x, y, s = 34, bg = BOX, ink = INK) {              // white tag with a coloured line, as in the reference
  font(700, s); g.letterSpacing = '1px'; const w = g.measureText(txt).width + 40, h = s + 24; x = clamp(x, w / 2 + 24, W - w / 2 - 24);
  g.save(); g.shadowColor = 'rgba(20,38,74,.28)'; g.shadowBlur = 18; g.shadowOffsetY = 5; g.fillStyle = BOX; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 10); g.fill(); g.shadowColor = 'transparent'; g.clip(); g.fillStyle = bg === BOX ? ACC : bg; g.fillRect(x - w / 2, y + h / 2 - 8, w, 8); g.restore();
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y); g.letterSpacing = '0px';
}
function arrow([x0, y0], [x1, y1], w, a, col = ACC) {
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 4) return;
  alpha(a, () => {
    const h = Math.min(w * 1.9, L * .75); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0));
    g.beginPath(); [[0, -w / 2], [L - h, -w / 2], [L - h, -w * 1.15], [L, 0], [L - h, w * 1.15], [L - h, w / 2], [0, w / 2]].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = col === INK ? 'rgba(12,13,15,.75)' : '#fff'; g.stroke(); g.fillStyle = col; g.fill();
  });
}
const off = ([x, y], dx, dy) => [x + dx, y + dy];
function spinArc(v, r, a, col = ACC) {                            // clockwise arrow over a wheel
  alpha(a, () => {
    const [x, y] = px(v), rr = Math.abs(px(v.clone().add(V(0, r, 0)))[1] - y);
    {
      const s = Math.PI + .35, e = TAU - .4; g.lineCap = 'round'; for (const [c, w] of [[col === INK ? 'rgba(12,13,15,.7)' : '#fff', 17], [col, 9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, rr, s, e); g.stroke(); }
      g.save(); g.translate(x + Math.cos(e) * rr, y + Math.sin(e) * rr); g.rotate(e + Math.PI / 2); g.fillStyle = col; g.beginPath(); g.moveTo(26, 0); g.lineTo(-6, -19); g.lineTo(-6, 19); g.fill(); g.restore();
    }
  });
}
const note = (txt, a = 1, y = 1400) => alpha(a, () => { font(500, 27); const w = g.measureText(txt).width + 36; g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.roundRect(W / 2 - w / 2, y - 22, w, 44, 22); g.fill(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, y + 1); });

// word-by-word subtitles of the earlier episodes: words pop in as spoken, the spoken word sits on a box in the logo red
function subs(t) {
  const G = GROUPS.find(c => t >= c.t0 && t < c.t1); if (!G) return;
  font(700, 56); g.textBaseline = 'alphabetic'; const sp = g.measureText(' ').width + 4, lines = [[]]; let lw = 0;
  for (const w of G.words) { const ww = g.measureText(w.w).width; if (lines.at(-1).length && lw + sp + ww > 920) { lines.push([]); lw = 0; } lw += (lines.at(-1).length ? sp : 0) + ww; lines.at(-1).push({ ...w, ww }); }
  const base = 1585 - (lines.length - 1) * 76, mid = (base - 64 + 1585 + 34) / 2, hh = (1585 + 34 - base + 64) / 2 + 60, fade = 1 - seg(t, G.t1 - .14, G.t1), gr = g.createLinearGradient(0, mid - hh, 0, mid + hh);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.3, 'rgba(255,255,255,.72)'); gr.addColorStop(.7, 'rgba(255,255,255,.72)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  alpha(fade * seg(t, G.t0, G.t0 + .15), () => { g.fillStyle = gr; g.fillRect(0, mid - hh, W, hh * 2); });
  lines.forEach((L, li) => {
    let x = W / 2 - L.reduce((q, w, i) => q + w.ww + (i ? sp : 0), 0) / 2;
    for (const w of L) {
      const nx = G.words[G.words.findIndex(o => o.s === w.s) + 1], act = t < (nx ? nx.s : w.e + .35);
      alpha(fade * seg(t, w.s - .03, w.s + .07), () => {
        const pop = 1 + .12 * (1 - eo(seg(t, w.s - .03, w.s + .15))); g.translate(x + w.ww / 2, base + li * 76 - 18); g.scale(pop, pop);
        if (act) { g.fillStyle = CAP; g.beginPath(); g.roundRect(-w.ww / 2 - 12, -40, w.ww + 24, 64, 12); g.fill(); g.fillStyle = '#fff'; } else { g.shadowColor = '#fff'; g.shadowBlur = 16; g.fillStyle = INK; }
        g.textAlign = 'center'; g.fillText(w.w, 0, 18);
      });
      x += w.ww + sp;
    }
  });
}

const cross = ([x, y], r, a) => alpha(a, () => { g.lineCap = 'round'; for (const [c, w] of [['#fff', 30], [BAD, 18]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); } });
/* times, cameras and draw of the copied film, not used
const IN1 = 7.5, NUM = [14.5, 15, 15.5, 16], WS = [16.5, 17, 17.5], FS = [20, 20.5, 21.5], PULL = [26.5, 27], RS = [30, 30.5, 31.5], BOTH = [34, 34.5], ES = [35, 35.5, 36], DIP1 = 37.25, SEAT = 38.5, GS = [39, 39.5, 40], NAR = 42, WID = 43.5, DIP2 = 45.25, DS = [46, 46.5, 47], WEAR = 48, LS = [49.5, 50, 50.5], DIP3 = 52, HS = [53, 53.5, 54], UP0 = 55, UP1 = 59, TS_ = [62, 62.5, 63], LAST = 67.5;
const VL = .25, dist = (t, a, k = .5) => t < a ? 0 : t < a + k ? VL * (t - a) ** 2 / (2 * k) : VL * (t - a - k / 2);          // steady hoisting at 0.25 m/s with a soft start
const H0 = -1.6, HL = H0 - 1 - dist(DUR, LAST), hookY = t => t < DIP1 ? H0 + VL * t - dist(t, 5.1) : HL + dist(t, UP0) - dist(t, UP1) + dist(t, LAST), HH = hookY(20), lifted = t => dist(t, UP0) - dist(t, UP1);
// ---------- camera: azimuth, elevation (degrees), distance, target, field of view, 1 = follows the hook block, and how many pixels the picture moves left ----------
const K = (az, el, d, x, y, z, f, b = 0, sx = 0) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [x + d * Math.cos(e) * Math.cos(a), y + d * Math.sin(e), z + d * Math.cos(e) * Math.sin(a), x, y, z, f, b, sx]; };
const KS = (x, y, d, f = 30, up = 0, sd = 0) => { const a = sW(x + sd, y + up, d), b = sW(x, y, 0); return [a.x, a.y, a.z, b.x, b.y, b.z, f, 0, 0]; };
const O1 = K(17, 5, 13.2, 0, -.7, 0, 38);
const CAM1 = track([[0, O1], [2.9, K(18, 5, 12.5, 0, -.65, 0, 38)], [4.9, K(16, 5, 1.75, A0, .03, 0, 30, 1)], [6.2, K(18, 6, 1.5, A0, .02, 0, 30, 1)], [IN1 + .4, K(30, 14, 1.0, A0, .01, 0, 30, 1)], [13, K(36, 16, .96, A0, .01, 0, 30, 1)], [14.4, K(27, 2, 2.3, 0, .1, 0, 30, 1, 235)], [24.4, K(28, 2, 2.3, 0, .1, 0, 30, 1, 235)], [25.7, K(7, 2, 1.4, A0, .08, 0, 30, 1, 240)], [32.9, K(7, 2, 1.4, A0, .08, 0, 30, 1, 240)], [34, K(27, 3, 7, 0, -.75, 0, 32, 1, 215)], [DIP1 + .3, K(27, 3, 7, 0, -.75, 0, 32, 1, 215)]]);
const CAM2 = track([[DIP1, KS(0, 1.35, 5.2, 30, 2.0, -1.7)], [41.2, KS(0, 1.35, 5.0, 30, 1.9, -1.4)], [42.1, KS(0, .55, 8.6, 30, 2.6, -1.2)], [DIP2 + .2, KS(0, .55, 8.5, 30, 2.5, -.9)]]), CAM2B = track([[DIP2, KS(-.1, -.75, 10.6, 30, 1)], [DIP3 + .2, KS(-.16, -.75, 10.3, 30, 1)]]);
const CAM3 = track([[DIP3, K(18, 3, 15.2, 0, -1.9, 0, 38)], [55.2, K(18, 3, 15, 0, -1.9, 0, 38)], [56.6, K(52, 30, 2.5, 0, YD - .08, .22, 32)], [59.4, K(50, 28, 2.4, 0, YD - .08, .22, 32)], [61, K(18, 3, 15, 0, -1.9, 0, 38)], [66, K(18, 3, 15, 0, -1.9, 0, 38)], [DUR - .5, O1], [DUR, O1]]);
const cam = t => t < DIP1 ? CAM1(t) : t < DIP2 ? CAM2(t) : t < DIP3 ? CAM2B(t) : CAM3(t);
let S = {};
const HITS = [[SEAT, .6], [NAR, .5], [WID, .5], [UP1, .5]];
function draw(t) {
  const c = cam(t), h = hookY(t), by = h * c[7]; let hit = 0; for (const [q, a] of HITS) if (t >= q) hit = Math.max(hit, a * Math.exp(-(t - q) * 9));
  // rope, sheaves and drum all follow the height of the hook block, so every speed is the real one of a four-part reeving
  const { P, n } = reeve(h); setRope(rope, P, RR); hb.position.y = h; s1s.rotation.z = -3 * (h - HH) / RP; s2s.rotation.z = (h - HH) / RP; tps.rotation.z = -2 * h / RP; dr.rotation.x = n * TAU;
  const open = eio(seg(t, IN1 - .5, IN1)) * (1 - eio(seg(t, 13.2, 13.8))), off = t < DIP1 ? eio(seg(t, 6.3, 7)) : 0; strap.visible = off < 1; strap.position.set(.3 * off, 0, .0 * off); strap.scale.setScalar(1); wedge.visible = open < 1; wedge.position.set(.45 * open, .8 * open * open, .3 * open);
   strap.position.y = -1.7 * off * off;
  // display stand: the rope comes down into the groove; the wrong grooves follow
  gA.visible = t < DIP2; gB.visible = !gA.visible; GRV.forEach((q, i) => { const a = [SEAT, NAR, WID][i], k = eo(seg(t, a - .45, a)); q.r.position.y = q.ry + 1.3 * (1 - seg(t, a - .4, a) ** 2); q.g.visible = i === 0 || t > a - .9; q.g.position.y = q.y; });
  const run = .55 * (Math.min(t, WEAR - .3) - DIP2), v2 = run; setRope(rB, uRope(-1.02, -.35, RP * SB), RR * SB, v2, LAY * SB, 20); setRope(rS, uRope(1.62, -.35, R2 * SB), RR * SB, v2, LAY * SB, 20); bigS.rotation.z = v2 / (RP * SB); smS.rotation.z = v2 / (R2 * SB); broken.visible = t > WEAR - .05; broken.scale.setScalar(1);
  const D = Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]), sh = hit * .0035 * D * (c[6] / 30); camera.position.set(c[0], c[1] + by + sh * Math.cos(t * 77), c[2] + sh * Math.sin(t * 90)); camera.lookAt(c[3], c[4] + by + sh * .6 * Math.sin(t * 83), c[5]); camera.setViewOffset(W, H, c[8], H / 2 - CY_, W, H); camera.fov = 2 * Math.atan(Math.tan(c[6] * Math.PI / 360) * H / FH) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const sp = clamp(D * 1.5, 1.4, 30), ty = c[4] + by; bokeh.uniforms.focus.value = D; bokeh.uniforms.aperture.value = .008 / D; sun.position.set(c[3] + 20, ty + 17, c[5] + 11); sun.target.position.set(c[3], ty, c[5]); rim.position.set(c[3] - 20, ty + 14, c[5] - 16); rim.target.position.copy(sun.target.position); sun.shadow.normalBias = sp * .0012; Object.assign(sun.shadow.camera, { left: -sp, right: sp, top: sp, bottom: -sp, near: 1, far: 80 }); sun.shadow.camera.updateProjectionMatrix(); ao.updateGtaoMaterial({ radius: clamp(D * .03, .02, .35) });
  composer.render(); S = { h, n, hit, D }; return S;
}
*/
// ---------- engineering overlay: thin lines, dimensions, vectors to scale, formulas. No boxes ----------
const MONO = (w, s) => { g.font = `${w} ${s}px "JetBrains Mono"`; }, LN = NAVY, FC = '#c8141e';   // FC: forces in the rope
const P2 = v => Array.isArray(v) ? v : px(v);
const txt = (s, x, y, size = 32, col = LN, w = 600, al = 'left') => { MONO(w, size); g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(247,249,252,.94)'; g.lineWidth = 9; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
const line = (pts, col = LN, wd = 2.6, dash = null) => { const q = pts.map(P2), go = () => { g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }; g.lineCap = 'butt'; g.lineJoin = 'round'; g.setLineDash([]); g.strokeStyle = 'rgba(247,249,252,.8)'; g.lineWidth = wd + 3.4; if (!dash) go(); g.setLineDash(dash || []); g.strokeStyle = col; g.lineWidth = wd; go(); g.setLineDash([]); };
const tip = ([x, y], a, s = 20, col = LN) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.lineTo(-s, -s * .2); g.lineTo(-s, s * .2); g.closePath(); g.lineWidth = 3; g.strokeStyle = 'rgba(247,249,252,.8)'; g.stroke(); g.fillStyle = col; g.fill(); g.restore(); };
const CDASH = [26, 6, 5, 6];                                         // centre line: long, short, long
const centre = (pts, a) => alpha(a, () => line(pts, LN, 2, CDASH));
// leader: arrowhead on the part, thin line, short shelf under the name
const leader = (s, v, dx, dy, a, size = 34, col = LN) => alpha(a, () => { const p = P2(v), k = eo(a), e = [p[0] + dx * k, p[1] + dy * k], r = dx >= 0 ? 1 : -1; MONO(600, size); const w = g.measureText(s).width + 10; line([p, e, [e[0] + r * w * k, e[1]]], col); tip(p, Math.atan2(-dy, -dx), 18, col); alpha(seg(a, .5, 1), () => txt(s, e[0] + r * 5, e[1] - size * .68, size, col, 600, r > 0 ? 'left' : 'right')); });
// dimension between two points, moved out by off pixels, with extension lines
const dim = (s, v0, v1, off, a, size = 34, side = 0) => alpha(a, () => { const p = P2(v0), q = P2(v1), L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [-u[1] * off, u[0] * off], k = eo(a), e = 1 + 12 / Math.max(1, Math.abs(off)); const A = [p[0] + n[0], p[1] + n[1]], B = [q[0] + n[0], q[1] + n[1]], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], A1 = [lerp(m[0], A[0], k), lerp(m[1], A[1], k)], B1 = [lerp(m[0], B[0], k), lerp(m[1], B[1], k)]; if (off) { line([p, [p[0] + n[0] * e, p[1] + n[1] * e]], LN, 1.8); line([q, [q[0] + n[0] * e, q[1] + n[1] * e]], LN, 1.8); } line([A1, B1]); const t = Math.atan2(u[1], u[0]); tip(A1, t + Math.PI, 18); tip(B1, t, 18); if (Math.abs(u[0]) > .7) txt(s, m[0], m[1] - size * .72, size, LN, 600, 'center'); else txt(s, m[0] + (side || 1) * 14, m[1], size, LN, 600, side < 0 ? 'right' : 'left'); });
// force vector from a point on the part; its length is true to the scale bar of the shot
const vec = (v0, v1, k, col = FC, wd = 5) => { if (k <= 0) return; const p = P2(v0), q0 = P2(v1), q = [lerp(p[0], q0[0], k), lerp(p[1], q0[1], k)], t = Math.atan2(q0[1] - p[1], q0[0] - p[0]); line([p, [q[0] - Math.cos(t) * 20, q[1] - Math.sin(t) * 20]], col, wd); tip(q, t, 30, col); g.beginPath(); g.arc(p[0], p[1], 5.5, 0, TAU); g.fillStyle = col; g.fill(); };
// a calculation: symbols, values, result, one line after the other; a thin leader ties it to the part
const calc = (L, tt, t, x, y, to, e, size = 36) => { const a = env(t, tt[0] - .05, e, .2, .25); if (a <= 0) return; alpha(a, () => { const lh = size * 1.5; if (to) { const p = P2(to), s = p[0] < x ? [x - 42, y] : [x + 60, y + (L.length - .3) * lh]; line(p[0] < x ? [p, s, [x - 14, y]] : [p, s, [x, s[1]]], LN, 2); tip(p, Math.atan2(p[1] - s[1], p[0] - s[0]), 16); } L.forEach((s, i) => alpha(seg(t, tt[i] - .05, tt[i] + .2), () => txt(s, x, y + i * lh, i === L.length - 1 ? size + 5 : size, i === L.length - 1 ? FC : LN, i === L.length - 1 ? 800 : 600))); }); };
const assume = (s, a, y = 1425, x = W / 2) => alpha(a, () => txt(s, x, y, 27, '#33415f', 500, 'center'));
const scaleBar = (v0, v1, x, y, a, s = '20 kN') => alpha(a, () => { const p = px(v0), q = px(v1), L = Math.hypot(p[0] - q[0], p[1] - q[1]); line([[x, y], [x + L, y]], LN, 2.6); for (const u of [x, x + L]) line([[u, y - 9], [u, y + 9]], LN, 2.2); txt(s, x + L + 14, y, 25); });
const arcLine = (c0, r, a0, a1, a, s, size = 31) => alpha(a, () => { const k = eo(a), e = lerp(a0, a1, k), at = u => px(V(c0.x, c0.y + r * Math.sin(u), c0.z - r * Math.cos(u))), pts = []; for (let i = 0; i <= 40; i++) pts.push(at(lerp(a0, e, i / 40))); line(pts); const z = pts.length - 1, d = (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0]); tip(pts[z], d(pts[z - 1], pts[z]), 17); tip(pts[0], d(pts[1], pts[0]), 17); const m = at(-.62); txt(s, m[0] + 18, m[1] + 22, size, LN, 600); });
// ---------- times: hits are on the half-second grid of the 120 beats per minute score ----------
const STOP = 34.0, WKN = 98.1, LSP = 20, XW = 18;                          // the trolley stops on a beat; W in kN, span in m, example position in m
const xTrack = monotone([[0, 15], [27.6, 10], [29.4, 10], [STOP, 18], [40, 18], [43, 15.55], [DUR, 15]]);      // trolley, distance from leg A
const hTrack = monotone([[0, 5.9], [11, 8.0], [36.5, 8.0], [42.4, 5.4], [DUR, 5.9]]);                          // block height (sheave centre): 0.19 m/s at the start and at the end
const tzTrack = monotone([[0, -1], [6, .2], [14, 1.0], [22, 2.6], [30, -.5], [34.6, -4.0], [38, -4.0], [42.5, -1.6], [DUR, -1.0]]);   // EOT trolley along its girders
const bxOf = t => 3.8 * Math.sin(TAU * t / DUR + 1.2), heOf = t => -2.85 + .5 * Math.sin(TAU * 3 * t / DUR + .6), HH = -2.85;         // EOT bridge along the runway, EOT block height: whole cycles in DUR
const HITS = [[STOP, .6]];
// ---------- camera: azimuth, elevation (degrees), distance, target, field of view, 1 = follows the block height, pixels the picture moves left, 1 = follows the trolley ----------
const K = (az, el, d, x, y, z, f, b = 0, sx = 0, fx = 0) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [x + d * Math.cos(e) * Math.cos(a), y + d * Math.sin(e), z + d * Math.cos(e) * Math.sin(a), x, y, z, f, b, sx, fx]; };
const S0 = K(88, 5, 88, -13, 5.6, 0, 30), SG = K(80, 6, 52, 0, 7.6, 0, 30), SE = K(66, 6, 31, EX + 1, 6.6, 1, 30);
const CAM = track([[0, S0], [3.6, K(86, 5, 89, -13, 5.6, 0, 30)], [10.4, K(80, 6, 86, -12.5, 5.8, 0, 30)], [11.4, SE], [17.9, K(62, 6, 29, EX + 1, 6.6, 1, 30)], [18.9, SG], [26.2, K(82, 6, 50, 0, 7.6, 0, 30)],
  [27.2, K(72, 3, 18, 0, GC + 3.0, 0, 30, 1, -250, 1)], [31.3, K(72, 3, 18, 0, GC + 3.0, 0, 30, 1, -250, 1)], [32.0, K(84, 7, 50, 0, 6.4, 0, 30)], [34.7, K(84, 7, 50, 0, 6.4, 0, 30)],
  [35.3, K(72, 6, 40, EX + 1, 6.0, 2, 30)], [37.6, K(72, 6, 40, EX + 1, 6.0, 2, 30)], [38.3, K(82, 6, 52, 0, 6.2, 0, 30)], [40.6, K(82, 6, 52, 0, 6.2, 0, 30)], [43.2, S0], [DUR, S0]]);
let S = {};
function draw(t) {
  const c = CAM(t), xt = xTrack(t), h = hTrack(t); let hit = 0; for (const [q, a] of HITS) if (t >= q) hit = Math.max(hit, a * Math.exp(-(t - q) * 9));
  // gantry: trolley, wheels, sheave, drum and rope all follow the distance the trolley and the block have moved
  gcar.position.x = xt - GH; ghb.position.y = h; gsh.rotation.z = -(h - 5.9) / RPg; const n = 3.5 + 2 * (h - 5.0) / (TAU * RDg); setRope(grope, gropeP(h, n), RRg, 0, .09); gdr.rotation.z = -TAU * n; for (const w of gwh) w.rotation.z = -(xt - 15) / .24;
  // EOT crane: bridge along its runway, trolley along the girders, block up and down; rope, sheaves and drum follow
  const he = heOf(t), bx_ = bxOf(t), tz = tzTrack(t); bridge.position.x = bx_; carr.position.z = tz; hb.position.y = he;
  const { P, n: ne } = reeve(he); setRope(rope, P, RR); s1s.rotation.z = -3 * (he - HH) / RP; s2s.rotation.z = (he - HH) / RP; tps.rotation.z = -2 * he / RP; dr.rotation.x = ne * TAU; for (const w of spins) w.rotation.z = -bx_ / R;
  const gl = env(t, STOP - .1, 41, .5, 1.2); yelB.emissive.set('#ff7a1a'); yelB.emissiveIntensity = gl * .55; glowB.material.opacity = gl * .5; glowB.visible = gl > .01;
  const fx = c[9] * (xt - GH), by = h * c[7], D = Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]), sh = hit * .0035 * D * (c[6] / 30);
  camera.near = clamp(D * .08, .05, 6); camera.position.set(c[0] + fx, c[1] + by + sh * Math.cos(t * 77), c[2] + sh * Math.sin(t * 90)); camera.lookAt(c[3] + fx, c[4] + by + sh * .6 * Math.sin(t * 83), c[5]); camera.setViewOffset(W, H, c[8], H / 2 - CY_, W, H); camera.fov = 2 * Math.atan(Math.tan(c[6] * Math.PI / 360) * H / FH) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const sp = clamp(D * 1.5, 1.4, 34), ty = c[4] + by; bokeh.uniforms.focus.value = D; bokeh.uniforms.aperture.value = .008 / D; sun.position.set(c[3] + fx + 24, ty + 22, c[5] + 14); sun.target.position.set(c[3] + fx, ty, c[5]); rim.position.set(c[3] + fx - 20, ty + 14, c[5] - 16); rim.target.position.copy(sun.target.position); sun.shadow.normalBias = sp * .0012; Object.assign(sun.shadow.camera, { left: -sp, right: sp, top: sp, bottom: -sp, near: 1, far: 120 }); sun.shadow.camera.updateProjectionMatrix(); ao.updateGtaoMaterial({ radius: clamp(D * .03, .02, .35) });
  composer.render(); S = { xt, h, he, bx_, tz, D, gl }; return S;
}
const glowB = halo(world, '#ffb030', 13, GH, 5.2, 0, .5);
// ---------- engineering overlays ----------
const TITLE = 3.9;
function bars(t, a, xw) {                                                    // live bar graph: the two leg loads against the trolley position
  alpha(a, () => {
    const x0 = 470, y0 = 1335, wd = 520, ht = 110, sc = ht / 100; g.fillStyle = 'rgba(247,249,252,.82)'; g.fillRect(x0 - 100, y0 - ht - 62, wd + 120, ht + 105);
    const rB = WKN * xw / LSP, rA = WKN - rB;
    for (const v of [0, 50, 100]) { g.strokeStyle = 'rgba(20,38,74,.2)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, y0 - v * sc); g.lineTo(x0 + wd, y0 - v * sc); g.stroke(); txt(String(v), x0 - 12, y0 - v * sc, 25, LN, 500, 'right'); }
    line([[x0, y0], [x0, y0 - ht - 30]]); tip([x0, y0 - ht - 36], -Math.PI / 2, 16); line([[x0, y0], [x0 + wd + 10, y0]]); txt('R (kN)', x0 + 16, y0 - ht - 40, 25, LN, 600); txt('leg load', x0 + wd - 10, y0 + 28, 25, LN, 600, 'right');
    for (const [i, v, nm] of [[0, rA, 'A'], [1, rB, 'B']]) { const bxp = x0 + 70 + i * 240; g.fillStyle = i ? FC : '#4a6a9e'; g.fillRect(bxp, y0 - v * sc, 120, v * sc); txt(nm, bxp + 60, y0 + 30, 30, LN, 800, 'center'); txt(v.toFixed(2), bxp + 60, y0 - v * sc - 22, 30, LN, 800, 'center'); }
    g.setLineDash([9, 7]); g.strokeStyle = LN; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0 - 49.05 * sc); g.lineTo(x0 + wd, y0 - 49.05 * sc); g.stroke(); g.setLineDash([]); txt('49.05 each at x = 10 m', x0 + wd, y0 - ht - 40, 25, LN, 500, 'right');
  });
}
const assumes = (arr, a, y = 1418) => arr.forEach((s, i) => assume(s, a, y + i * 36));
const vpath = (a, b, t, t0, d, col = FC, wd = 4.5) => { const k = eo(seg(t, t0, t0 + d)); if (k > 0) vec(a, b, k, col, wd); };
window.DUR = DUR;
window.render = t => {
  t = clamp(t, 0, DUR); const w = (a, b, f = .3) => env(t, a, b, f, .25), grow = (q, d = .5) => eo(seg(t, q - d, q)); const s_ = draw(t); g.clearRect(0, 0, W, H);
  const xt = s_.xt, h = s_.h, gx = xt - GH, hookG = V(gx, h, 0), coilG = V(gx, h + GC, 0), bx_ = s_.bx_, tz = s_.tz, he = s_.he;
  const eP = (x, y, z) => EW(x, y, z), colX = Math.max(-12, Math.min(12, Math.round(bx_ / 6) * 6));
  // 0 and 1: the two cranes, each named by what its rails stand on
  { const a = w(1.0, 10.6, .6); leader('EOT: rails on the building', eP(13, -.4, -5), 70, -320, a, 34); leader('Gantry: rails on the ground', V(GH, YR, 5), -40, 230, a, 34); }
  // 2, 3: the EOT crane: runway beams on the building's columns; the load path into the building
  { const e = 17.95;
    alpha(w(Tw(2, 'rails') - .2, e), () => { for (const s of [-1, 1]) { line([eP(-13, -.22, s * 5), eP(13, -.22, s * 5)], FC, 4.5); } });
    leader('runway beam', eP(-4, -.5, 5), -30, 330, w(Tw(2, 'rails'), e), 34); leader('column', eP(12, 5.5, 5.9), -90, 40, w(Tw(2, 'columns') - .3, e), 34); leader('roof', eP(0, 4.5, 6.6), -60, -150, w(Tw(3, 'roof') - .3, e), 34);
    const t0 = T(3, 0) + .05, hk = eP(bx_, he, tz), gd = eP(bx_, 1.56, tz), ends = [-1, 1].map(s => [eP(bx_, 1.56, s * 4.9), eP(bx_, .3, s * 5), eP(bx_, -.62, s * 5)]), cols = [-1, 1].map(s => [eP(colX, -1.0, s * 5.2), eP(colX, FL + .4, s * 5.9)]);
    alpha(w(t0, e - .3), () => { vpath(hk, gd, t, t0, .35); ends.forEach((q, i) => { vpath(gd, q[0], t, t0 + .5, .4); vpath(q[0], q[2], t, t0 + 1.0, .3); vpath(q[2], cols[i][0], t, t0 + 1.4, .3); vpath(cols[i][0], cols[i][1], t, t0 + 1.7, .5); }); });
    leader('girder', eP(bx_, 1.56, tz + 2.2), 70, -110, w(t0 + .6, e - .3), 32); leader('foundation', eP(colX, FL + .3, 5.9), -70, 80, w(t0 + 1.9, e - .3), 32);
    alpha(w(t0 + .2, e - .3), () => txt('The building carries the load', W / 2, 420, 40, FC, 800, 'center')); }
  // 4, 5: the gantry crane: legs on rails in the ground; the load path straight down the legs
  { const e = 26.3, t0 = T(5, 0) + .05, legs = [-1, 1].map(s => [V(s * GH, YB - .3, 0), V(s * GH, YR + .05, 0)]);
    alpha(w(Tw(4, 'legs') - .2, e), () => { for (const s of [-1, 1]) line([V(s * GH, YR + .2, -26), V(s * GH, YR + .2, 26)], FC, 4.5, null); });
    leader('leg', V(-GH, 6.2, 0), 190, -20, w(Tw(4, 'legs') - .2, e), 34); leader('ground rail', V(GH, YR + .2, 9), -60, 110, w(Tw(4, 'rails') - .2, e), 34);
    alpha(w(t0, e - .3), () => { vpath(hookG, V(gx, YB + .65, 0), t, t0, .35); legs.forEach((q, i) => { vpath(V(gx, YB + .65, 0), V(q[0].x, YB + .65, 0), t, t0 + .5, .5); vpath(q[0], q[1], t, t0 + 1.0, .7); }); });
    alpha(w(t0 + .2, e - .3), () => txt('Legs carry the load', W / 2, 420, 40, FC, 800, 'center'));
    // no building is needed: the roof it does not need, crossed out in red
    { const cx = W / 2, cy = 545, hs = [[cx - 130, cy + 70], [cx - 130, cy - 10], [cx, cy - 80], [cx + 130, cy - 10], [cx + 130, cy + 70], [cx - 130, cy + 70]]; alpha(w(Tw(5, 'building') - .2, e), () => { line(hs, BAD, 3, [16, 10]); cross([cx, cy + 5], 55, 1); txt('no building', cx, cy + 125, 32, BAD, 700, 'center'); }); } }
  // 6: W = m g on the hanging coil; the arrow to scale 0.03 m per kN
  { const e = 31.6, ks = .015, tt =[Tw(6, 'ten'), Tw(6, 'coil') + .1, Tw(6, 'ninety-eight')];
    calc(['W = m g', 'W = 10,000 kg × 9.81 m/s²', 'W = 98,100 N = 98.1 kN (10 t)'], tt, t, 50, 245, null, e);
    alpha(w(tt[2], e), () => { vec(coilG, V(gx, h + GC - WKN * ks, 0), grow(tt[2] + .3, .6), LN, 6); const p = px(V(gx, h + GC - WKN * ks, 0)); txt('W', p[0] + 26, p[1] - 10, 38, LN, 800); });
    scaleBar(V(gx, 0, 0), V(gx, 20 * ks, 0), 880, 1330, w(tt[2], e)); { const a_ = w(tt[0], e); assume('Example: 10 t coil.', a_, 1418, 620); assume('Self weight, wind, lifting factor ignored.', a_, 1452, 620); } }
  // 7: R_B = W x / L with the trolley moving, dimensions L and x, live bars
  { const e = 35.0, tt = [32.0, 32.6, 33.2], xw = clamp(xt, 0, 20), yy = 14.0;
    const legA = V(-GH, yy, 0), legB = V(GH, yy, 0), tro = V(gx, yy, 0), a = w(31.9, e, .4);
    centre([V(-GH, YR, 0), V(-GH, yy + .4, 0)], a); centre([V(GH, YR, 0), V(GH, yy + .4, 0)], a); centre([V(gx, h, 0), V(gx, yy + .4, 0)], a);
    dim('L = 20 m', legA, legB, -105, a, 34); dim('x = ' + xw.toFixed(1) + ' m', legA, tro, -40, a, 34); dim('2 m', tro, legB, -40, w(STOP - .2, e), 34);
    calc(['R_B = W x / L', 'R_B = 98.1 kN × 18 m / 20 m', 'R_B = 88.29 kN (9 t)'], tt, t, 50, 255, null, e);
    alpha(w(tt[2] + .4, e), () => txt('R_A = 98.1 − 88.29 = 9.81 kN (1 t)', 50, 420, 27, LN, 600));
    bars(t, a, xw); assumes(['Example: 10 t, 20 m span, x = 18 m.', 'Self weight, wind, lifting factor ignored.'], w(32.0, e));
    // at rest: the reactions to one scale, leg B glows
    const ks = .04, a2 = Math.max(w(STOP + .1, 35.1), w(38.4, 40.8));
    alpha(a2, () => { vec(V(GH, YR + .02, 0), V(GH, YR + .02 + WKN * xw / LSP * ks, 0), grow(STOP + .5, .5), FC, 7); vec(V(-GH, YR + .02, 0), V(-GH, YR + .02 + WKN * (1 - xw / LSP) * ks, 0), grow(STOP + .5, .5), FC, 7); const p = px(V(GH, YR + .02 + 88.29 * ks, 0)), q = px(V(-GH, YR + 1, 0)); alpha(w(STOP + .1, 35.1), () => { txt('R_B = 88.29 kN', p[0] - 24, p[1] - 30, 30, FC, 800, 'right'); txt('R_A = 9.81 kN', q[0] + 30, q[1] - 70, 30, FC, 800, 'left'); }); });
    scaleBar(V(0, 0, 3), V(0, 20 * ks, 3), 760, 1200, a2, '20 kN'); }
  // 8: the same sum on the two runway beams of the EOT crane; closing label
  { const e = 37.9, ks = .04, a = w(35.3, e, .3), xE = 5 - tz, rB = WKN * xE / 10, rA = WKN - rB, yb = -.85;
    alpha(a, () => { for (const [s, r, nm] of [[-1, rB, 'R_B'], [1, rA, 'R_A']]) { vec(eP(bx_, yb - r * ks, s * 5), eP(bx_, yb, s * 5), grow(35.9, .5), FC, 7); const p = px(eP(bx_, yb - r * ks, s * 5)); if (s < 0) txt(nm + ' = ' + r.toFixed(2) + ' kN', p[0] + 30, p[1] + 6, 28, FC, 800, 'left'); else txt(nm + ' = ' + r.toFixed(2) + ' kN', p[0], p[1] + 80, 28, FC, 800, 'center'); } });
    scaleBar(eP(0, 0, 0), eP(0, 20 * ks, 0), 800, 1300, a); assumes(['Same sum for the EOT crane:', '10 t at 0.9 of its span (example).'], a);
    leader('Indoors under a roof: EOT', eP(0, 5.4, 0.5), 20, -240, w(Tw(8, 'indoors'), e), 30); }
  // 9: outdoors
  leader('Outdoors in a yard: gantry', V(0, YGT + 2.3, 0), -5, -170, w(Tw(9, 'outdoors'), 40.5), 28);
  // logo, title, episode line, subtitles, brand
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const lw = 141; alpha(.7, () => g.drawImage(logo, 64, 84, lw, lw * logo.height / logo.width));   // client: transparent PNG, top left, 70% opacity
  alpha(Math.max(1 - seg(t, TITLE - .35, TITLE), seg(t, DUR - .5, DUR - .15)), () => rich([['A crane with legs, '], ['or one hung from a building?', 1]], 340, 800, 64, 960));
  alpha(env(t, T(1) - .05, 10.7, .25, .3), () => rich([['Episode 30: '], ['Gantry or EOT crane', 1]], 340, 800, 66, 1000));
  subs(t); alpha(seg(t, BRAND, BRAND + .4) * (1 - seg(t, DUR - 1.1, DUR - .6)), () => { rich([['Newton Crane Industries', 1]], 336, 800, 74, 1000); font(800, 66); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = '#fff'; g.shadowBlur = 18; g.fillStyle = INK; g.fillText('Engineering the Movement.', W / 2, 1560); });
};
// ---------- sound events for mix.py ----------
window.EV = [
  { type: 'music', t: 0, a: T(2) - .3, b: T(6), end: BRAND }, { type: 'motor', kind: 'hoist', t: .1, t1: 11 }, { type: 'pulley', t: .1, t1: 11 }, { type: 'roll', t: 29.4, t1: STOP }, { type: 'whoosh', t: 11 }, { type: 'whoosh', t: 18.9 }, { type: 'whoosh', t: 26.9 }, { type: 'whoosh', t: 31.7 },
  { type: 'tick', t: Tw(6, 'ten') }, { type: 'tick', t: Tw(6, 'coil') + .1 }, { type: 'button', t: Tw(6, 'ninety-eight') }, { type: 'tick', t: 32.0 }, { type: 'tick', t: 32.6 }, { type: 'button', t: 33.2 },
  { type: 'jolt', t: STOP }, { type: 'clank', t: STOP }, { type: 'whoosh', t: 35 }, { type: 'tick', t: 35.9 }, { type: 'whoosh', t: 38 }, { type: 'motor', kind: 'hoist', t: 36.5, t1: 42.4 }, { type: 'pulley', t: 36.5, t1: 42.4 }, { type: 'motor', kind: 'hoist', t: 42.4, t1: DUR }, { type: 'pulley', t: 42.4, t1: DUR },
];
await logo.decode();
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
/* graph and render of the copied film, not used
const graph = (h, a) => alpha(a, () => { const x = 600, y = 404, w = 360, H_ = 150; g.fillStyle = 'rgba(247,249,252,.82)'; g.fillRect(x - 74, y - H_ - 46, w + 120, H_ + 92); for (let i = 1; i <= 4; i++) { g.strokeStyle = 'rgba(20,38,74,.16)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - i / 4 * H_); g.lineTo(x + w, y - i / 4 * H_); g.moveTo(x + i / 4 * w, y); g.lineTo(x + i / 4 * w, y - H_); g.stroke(); txt(String(i), x - 12, y - i / 4 * H_, 23, LN, 500, 'right'); } txt('0', x - 12, y + 2, 23, LN, 500, 'right'); txt('0.5', x + w / 2, y + 22, 23, LN, 500, 'center'); txt('1.0', x + w, y + 22, 23, LN, 500, 'center');
  line([[x, y], [x, y - H_ - 24]]); tip([x, y - H_ - 30], -Math.PI / 2, 16); line([[x, y], [x + w + 20, y]]); tip([x + w + 28, y], 0, 16); txt('L (m) rope, h (m) lift', x + 16, y - H_ - 26, 24); txt('h (m)', x + w * .76, y + 22, 22, LN, 600, 'center');
  const p = [x + h * w, y - h * H_]; line([[x, y], p], FC, 4); line([[p[0], y], p, [x, p[1]]], FC, 1.6, [7, 6]); g.beginPath(); g.arc(p[0], p[1], 8, 0, TAU); g.fillStyle = FC; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); });
const TITLE = 3.3;
window.DUR = DUR;
window.render = t => {
  t = clamp(t, 0, DUR); const w = (a, b, f = .3) => env(t, a, b, f, .25), grow = (q, d = .5) => eo(seg(t, q - d, q)); draw(t); g.clearRect(0, 0, W, H); const h = S.h;
  const C1 = V(A0 + .03, h, 0), FALL = [[-A0, RP], [A0, RP], [-A0, -RP], [A0, -RP]], on1 = (th, q, x = A0) => V(x, h + q * Math.sin(th), -q * Math.cos(th));
  // 0: the question
  { const e = T(1) - .5, a = w(4.8, e), c = []; for (let i = 0; i <= 60; i++) c.push(on1(i * TAU / 60, .178, A0 + .03)); centre(c, a); leader('?', on1(.9, .178, A0 + .03), 90, -110, w(5, e), 84, FC); }
  // 1: inside the sheave, parts on leaders, centre lines through the pin
  { const e = 13.1; centre([on1(0, .2, A0 + .03), on1(Math.PI, .2, A0 + .03)], w(8.5, e)); centre([on1(Math.PI / 2, .2, A0 + .03), on1(-Math.PI / 2, .2, A0 + .03)], w(8.5, e)); leader('groove', on1(TH, .139), 70, -240, w(9.5, e)); leader('rope d = 14 mm', V(A0 + .006, h + .2, RP), 90, -250, w(10, e)); leader('bearing', on1(TH + .95, .0425, A0 + .02), 60, -330, w(10.5, e)); leader('pin', on1(-.9, .012, .2), 150, 330, w(11, e)); }
  // 2, 3: weight of the load, then its share in each rope part. Vectors: 0.005 m per kN
  { const e = 24.6, K5 = .005, y0 = h + .26; FALL.forEach(([x, z], i) => { const a = w(NUM[i], e), v = V(x, y0, z); centre([V(x, h + .2, z), V(x, h + .8, z)], a * (1 - seg(t, FS[2] - .3, FS[2]))); alpha(a * (1 - seg(t, FS[2] - .3, FS[2])), () => { const p = px(V(x, h + .74 - (i % 2) * .0, z)); txt(String(i + 1), p[0] + 9, p[1], 30); }); alpha(w(FS[2] - .3, e), () => { vec(v, V(x, y0 + 19.62 * K5, z), grow(FS[2])); const p = px(V(x, y0 + 19.62 * K5 + .03, z)); txt('F', p[0], p[1], 28, FC, 800, 'center'); }); });
    leader('n = 4 rope parts', V(A0, h + .62, -RP), 90, -60, w(NUM[3] + .1, FS[0] - .4), 32);
    alpha(w(WS[2] - .3, FS[0] - .4), () => { const a = V(0, h - .78, 0), b = V(0, h - .78 - 78.48 * K5, 0); vec(a, b, grow(WS[2]), LN, 6); const p = px(b); txt('W', p[0] + 26, p[1] - 30, 34, LN, 800); });
    calc(['W = m · g', '  = 8000 kg × 9.81 m/s²', '  = 78.48 kN (8 t)'], WS, t, 545, 1010, V(.03, h - .6, -.1), FS[0] - .4);
    calc(['F = W / n', '  = 78.48 kN / 4', '  = 19.62 kN (2 t)'], FS, t, 600, 800, V(A0, y0 + .03, -RP), e);
    scaleBar(V(0, h, 0), V(0, h + 20 * K5, 0), 600, 1010, w(FS[2], e)); assume('Ideal: no friction, hook block weight ignored, ropes vertical', w(WS[1], FS[0] - .4)); assume('Ideal: no friction, hook block weight ignored', w(FS[0], e)); }
  // 4, 5: two rope pulls on one wheel add up on its pin. Vectors: 0.01 m per kN
  { const e = RS[2] + 2, K1 = .01; centre([on1(Math.PI / 2, .24, A0 + .03), on1(-Math.PI / 2, .2, A0 + .03)], w(25.9, e)); centre([on1(0, .2, A0 + .03), on1(Math.PI, .2, A0 + .03)], w(25.9, e)); [[RP, PULL[0]], [-RP, PULL[1]]].forEach(([z, q]) => alpha(w(q - .5, e), () => { const a = V(A0 + .01, h + .02, z), b = V(A0 + .01, h + .02 + 19.62 * K1, z); vec(a, b, grow(q)); const p = px(b); txt('F', p[0] + 20, p[1] + 14, 34, FC, 800); }));
    arcLine(V(A0 + .03, h, 0), .185, -Math.PI, 0, w(27.6, e, .6), 'α = 180° rope contact'); alpha(w(RS[2] - .4, e), () => { const a = V(.205, h, 0), b = V(.205, h + 39.24 * K1, 0); vec(a, b, grow(RS[2]), LN, 8); const p = px(b); txt('R', p[0] + 24, p[1] + 16, 38, LN, 800); });
    calc(['R = F + F', '  = 19.62 kN + 19.62 kN', '  = 39.24 kN (4 t)'], RS, t, 546, 820, V(.205, h + .012, -.012), e); scaleBar(V(A0, h, 0), V(A0, h + 20 * K1, 0), 590, 1010, w(PULL[0], e)); assume('Ideal: no friction, both rope parts pull equally', w(PULL[0], e)); }
  // both wheels together carry the load. Vectors: 0.012 m per kN
  { const e = DIP1 - .1, K2 = .012; [[A0, BOTH[0], -34, 'R1'], [-A0, BOTH[1], 34, 'R2']].forEach(([x, q, o, s]) => alpha(w(q - .4, e), () => { const p = px(V(x, h, 0)), b = px(V(x, h + 39.24 * K2, 0)); line([p, [p[0] + o, p[1] - 40]], LN, 1.8); vec([p[0] + o, p[1] - 40], [p[0] + o, p[1] - 40 + b[1] - p[1]], grow(q), LN); txt(s, p[0] + o * 1.5, p[1] - 70, 32, LN, 800, o < 0 ? 'right' : 'left'); }));
    alpha(w(ES[2] - .4, e), () => { const a = V(.58, h - DL - DH, 0), b = V(.58, h - DL - DH - 78.48 * K2, 0); vec(a, b, grow(ES[2]), LN, 6); const p = px(b); txt('W', p[0] + 24, p[1] - 30, 36, LN, 800); });
    calc(['W = R1 + R2', '  = 39.24 kN + 39.24 kN', '  = 78.48 kN (8 t)'], ES, t, 540, 790, V(.03, h - .55, -.1), e); scaleBar(V(0, h, 0), V(0, h + 20 * K2, 0), 560, 1600, w(BOTH[0], e)); assume('Ideal: no friction, hook block weight ignored', w(ES[0], e), 1800, 375); }
  // 6: groove radius against rope radius; small arrows show where the groove presses on the rope
  if (t > DIP1 && t < DIP2) { const [A, B, D] = GRV, at = (q, r, u, yc = q.yc) => sW(q.x + r * Math.sin(u), q.y + yc - r * Math.cos(u), .03), press = (q, us, r, yc, a) => alpha(a, () => us.forEach(u => { const p = px(at(q, r + .24, u, yc)), e = px(at(q, r, u, yc)); line([p, e], FC, 3); tip(e, Math.atan2(e[1] - p[1], e[0] - p[0]), 17, FC); })), e = DIP2, rad = (q, a) => { const c = at(q, 0, 0), p = at(q, q.q, .95); alpha(a, () => { line([c, p]); tip(px(p), Math.atan2(px(p)[1] - px(c)[1], px(p)[0] - px(c)[0]), 15); }); };
    press(A, [-.9, -.6, -.3, 0, .3, .6, .9], A.q, A.yc, w(SEAT + .1, e)); centre([sW(A.x, A.y + 1.45, .03), sW(A.x, A.y - .2, .03)], w(SEAT, GS[2] + 1.2));
    calc(['r > d / 2', 'd / 2 = 14 mm / 2 = 7 mm', 'r = 7.5 mm (example)'], GS, t, 290, 1225, null, GS[2] + 1.2); dim('d = 14 mm', sW(A.x - GR, A.y + A.ry, .13), sW(A.x + GR, A.y + A.ry, .13), -330, w(GS[1], GS[2] + 1.2));
    const cap = (q, l, a) => alpha(a, () => { const p = px(sW(q.x, q.y - .42, .2)); l.forEach((s, i) => txt(s, p[0], p[1] + 36 + i * 42, i ? 31 : 35, i ? LN : FC, i ? 500 : 800, 'center')); });
    cap(A, ['r = 7.5 mm', 'load spread evenly'], w(NAR - .2, e)); cap(B, ['r = 5.5 mm < d / 2', 'rope pinched'], w(NAR + .1, e)); cap(D, ['r = 12 mm >> d / 2', 'rope flattens'], w(WID + .1, e)); press(B, [-1.17, 1.17], GR, B.ry, w(NAR + .1, e)); press(D, [0], D.q, D.yc, w(WID + .1, e)); }
  // 7: wheel diameter against rope diameter
  if (t > DIP2 && t < DIP3) { const e = DIP3, cs = (x, r, a) => { centre([sW(x - r, -.35, .1), sW(x + r, -.35, .1)], a); centre([sW(x, -.35 - r, .1), sW(x, -.35 + r, .1)], a); }; cs(1.62, .85, w(DIP2 + .3, e)); cs(-1.02, 1.8, w(DIP2 + .3, e));
    dim('D = 100 mm', sW(1.62 - .5, -.35, .1), sW(1.62 + .5, -.35, .1), -235, w(DS[0], e), 32); leader('rope d = 14 mm', sW(-1.02 + 1.4 - .07, .95, .1), -60, -110, w(DIP2 + .6, LS[0] - .3), 32); leader('broken wires', sW(1.62 + .25, -.95, .12), -60, 130, w(WEAR, e), 32, FC);
    calc(['i = D / d', '  = 100 mm / 14 mm', '  = 7.1 (sharp bend)'], DS, t, 300, 1190, null, LS[0] - .3); calc(['D = 20 · d', '  = 20 × 14 mm', '  = 280 mm (example)'], LS, t, 300, 1190, null, e); dim('D = 280 mm', sW(-1.02 - 1.4, -.35, .1), sW(-1.02 + 1.4, -.35, .1), -345, w(LS[2] - .1, e), 34);
    assume('Example. The ratio D / d depends on duty class and standard.', w(DIP2 + .6, e), 1400); }
  // 8: one metre of lift, four metres of rope: formula first, then the live graph while the load rises
  { const up = lifted(t), by = HL - DL - DH, e = 61.5, tall = w(HS[0], UP0 + 1) + w(60.8, LAST - .5); calc(['L = n · h', '  = 4 × 1 m', '  = 4 m'], HS, t, 90, 250, V(0, YD + .1, ZD + .12), UP0 - .2);
    graph(up, w(UP0 - .1, e)); alpha(w(UP0 - .1, e), () => { txt('h = ' + up.toFixed(2) + ' m', 90, 260, 36); txt('L = 4 · h', 90, 314, 36); txt('  = ' + (4 * up).toFixed(2) + ' m', 90, 368, 41, FC, 800); });
    if (tall > 0 && up > .02) dim('h = ' + up.toFixed(2) + ' m', V(.58, by, .85), V(.58, by + up, .85), -95, Math.min(1, tall) * seg(up, .1, .25), 34, -1); leader('rope drum', V(-.05, YD + .15, ZD + .09), 120, -230, w(56.6, 59.6), 30);
    alpha(w(56.8, 59.2), () => { txt('hook speed v = 0.25 m/s', 90, 1330, 33); txt('rope speed 4 · v = 1 m/s', 90, 1382, 35, FC, 800); });
    // 9: the trade, as work in and work out
    calc(['W · h = F · L', '78.48 kN × 1 m = 19.62 kN × 4 m', '78.48 kJ = 78.48 kJ'], TS_, t, 90, 250, null, LAST - 1); assume('Ideal: no friction, hook block weight ignored', w(TS_[0], LAST - 1), 1425); leader('F = 19.62 kN (2 t)', V(A0, .3, RP), -90, 130, w(TS_[1], LAST - 1), 31, FC); leader('W = 78.48 kN (8 t)', V(.58, HL + 1 - DL - .3, -.85), 20, -130, w(TS_[1], LAST - 1), 31); }
  // last shot: the first view again, with the sheave marked
  { const a = w(69, DUR - .55, .4), c = []; for (let i = 0; i <= 60; i++) c.push(on1(i * TAU / 60, .21, A0 + .03)); alpha(a, () => line(c, FC, 3)); leader('sheave', on1(.6, .21, A0 + .03), 90, -110, a, 32); }
  let dip = 0; for (const q of [DIP1, DIP2, DIP3]) dip = Math.max(dip, 1 - Math.abs(t - q) / .14); alpha(dip, () => { g.fillStyle = '#f3f6f9'; g.fillRect(0, 0, W, H); });
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const lw = 141; alpha(.7, () => g.drawImage(logo, 64, 84, lw, lw * logo.height / logo.width));   // client: transparent PNG, top left, 70% opacity
  alpha(Math.max(1 - seg(t, TITLE - .35, TITLE), seg(t, DUR - .5, DUR - .15)), () => { rich([['What is that']], 320, 800, 74, 1000); rich([['small wheel doing?', 1]], 410, 800, 80, 1000); });
  subs(t); alpha(seg(t, BRAND, BRAND + .4) * (1 - seg(t, DUR - 1.1, DUR - .6)), () => { rich([['Newton Crane Industries', 1]], 336, 800, 74, 1000); font(800, 66); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = '#fff'; g.shadowBlur = 18; g.fillStyle = INK; g.fillText('Engineering the Movement.', W / 2, 1560); });
};
// ---------- sound events for mix.py ----------
const both = t => [{ type: 'land', t }, { type: 'clank', t }];
window.EV = [
  { type: 'music', t: 0, a: T(2) - .3, b: T(8), end: BRAND }, { type: 'motor', kind: 'hoist', t: .1, t1: 5.5 }, { type: 'pulley', t: .1, t1: 5.5 }, { type: 'button', t: 5 }, { type: 'whoosh', t: 6.6 }, ...both(IN1), ...[9.5, 10, 10.5, 11, ...NUM].map(t => ({ type: 'tick', t })), ...[WS, FS, RS, ES, GS, DS, LS, HS, TS_].flatMap(q => [{ type: 'tick', t: q[0] }, { type: 'tick', t: q[1] }, { type: 'button', t: q[2] }]), ...[...PULL, ...BOTH].map(t => ({ type: 'tick', t })), { type: 'whoosh', t: DIP1 }, ...both(SEAT), ...both(NAR), ...both(WID), { type: 'whoosh', t: DIP2 },
  { type: 'clank', t: WEAR }, { type: 'whoosh', t: DIP3 }, { type: 'motor', kind: 'hoist', t: UP0, t1: UP1 }, { type: 'pulley', t: UP0, t1: UP1 }, ...both(UP1), { type: 'motor', kind: 'hoist', t: LAST, t1: DUR }, { type: 'pulley', t: LAST, t1: DUR },
];
await logo.decode();
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
*/
