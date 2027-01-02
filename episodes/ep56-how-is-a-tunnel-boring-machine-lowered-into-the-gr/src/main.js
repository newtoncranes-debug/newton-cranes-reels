// How is a tunnel boring machine lowered into the ground? 1080x1920. A gantry crane lowers the cutter head and two shields into a cut-open launch shaft.
// Look of ep50 / ep55 (approved): bright pale world of plain white models, realistic yellow crane. The hoist is the approved hoist of ep50, built 3.5 times larger.
// The picture is a pure function of t. 1 unit = 1 m. The first and the last seconds show the same state (the loop): see stateAt().
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, lerp, seg, ss, eo, eio, back, env, track, TAU, mulberry } from './lib.js';
import { DUR, T, E, Tw, BRAND, GROUPS } from './timeline.js';


const W = 1080, H = 1920, FH = 1010, CY_ = 905, CY0 = 905;                    // shots are framed for a 1010 px high band centred at y 905; the scene fills the whole frame
const CAP = '#f80100';   // the red of the logo: box behind the spoken word
const HEAD = '#f2b21b', RED = '#d9202c', ACC = '#e0303a', BAD = '#e0303a', GOOD = '#1fae62', INK = '#14264a', BOX = 'rgba(255,255,255,.96)';
Math.random = mulberry(56);                                       // same shading noise in every render worker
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
scene.background = canvasTex(16, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#ffffff'); l.addColorStop(.5, '#eef2f7'); l.addColorStop(1, '#dfe7ef'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
{ const bg = scene.background, r = ao.render.bind(ao); ao.render = (...q) => { scene.background = null; r(...q); scene.background = bg; }; }   // else the pass draws the background quad as a 2x2 plane in the scene
const sun = new THREE.DirectionalLight('#fff3e2', 2.9); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5;
scene.add(sun, sun.target, new THREE.HemisphereLight('#eef3f9', '#a9b3c0', .75));
const rim = new THREE.DirectionalLight('#cfe0ff', .7); scene.add(rim, rim.target);   // cool light from behind lifts the edges
scene.environmentIntensity = .8;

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

// ---------- the site: a world of plain white models. Ground at y 0; the site is a raised block whose front is cut away over the shaft ----------
const NAVY = '#14264a', HAZE = '#dfe7ef', clay = mat('#dce1e7', 0, .88), clay2 = mat('#c6cdd6', 0, .9);
const ZC = 10.5, SX = 12, SD = 18, FLOOR = -19.5, SZ = 4.5, YAX = -14.2;   // cut plane, half length of the shaft, its depth, world floor, half width, axis height of the machine in the cradle
M.yellow = yel; M.rope = mat('#c9ced4', .75, .4); camera.near = .3; camera.far = 700;
const earthM = weather(mat('#c3bfb6', 0, .95), { dirt: '#8b867b', rust: '#a59f92', amt: .55, rusty: .25, streak: .8, scale: .13 }), groundM = mat('#b9c2cd', 0, .93);
const concM = weather(mat('#c4c7c8', 0, .9, conO), { dirt: '#5d5a53', rust: '#7a756a', amt: .4, rusty: .25, streak: .5, scale: .5 }), slabM = weather(mat('#b3b7ba', 0, .92, conO), { dirt: '#4e4b45', rust: '#6b675e', amt: .5, rusty: .3, streak: .4, scale: .5 });
const jointM = mat('#8f9498', 0, .9), plainM = mat('#eceff3', 0, .8);
const tg = { soilG: null };
{
  scene.fog = new THREE.Fog(HAZE, 120, 400);
  const fl = add(world, new THREE.PlaneGeometry(1800, 1800), mat('#a9b3c0', 0, .95), 0, FLOOR, 0); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
  const room = canvasTex(16, 1024, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#ffffff'); l.addColorStop(.36, '#fbfcfe'); l.addColorStop(.5, HAZE); l.addColorStop(1, HAZE); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 24), new THREE.MeshBasicMaterial({ map: room, side: THREE.BackSide, depthWrite: false, fog: false })); sky.renderOrder = -5; world.add(sky); noAO.push(sky);
  // the raised site (soil): box faces are [+x, -x, top, bottom, +z, -z]
  const G = group(world), BS = (x0, x1, y0, y1, z0, z1, m = [earthM, earthM, groundM, earthM, earthM, earthM]) => add(G, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  BS(-600, -13, FLOOR, 0, -600, ZC); BS(13, 600, FLOOR, 0, -600, ZC); BS(-13, 13, FLOOR, 0, -600, -5.5);
  BS(-13, 13, -1.8, 0, SZ, ZC, [concM, concM, slabM, concM, concM, concM]);                       // the collar over the front of the shaft: the front rail stands on it
  // concrete lining of the shaft: back wall, floor slab, side walls; the launch eye in the left wall
  BS(-13, 13, FLOOR, .3, -5.5, -SZ, concM); BS(-13, 13, FLOOR, -SD, -5.5, ZC, slabM); BS(12, 13, FLOOR, .3, -5.5, ZC, concM);
  { const s = new THREE.Shape(); s.moveTo(-5.5, FLOOR); s.lineTo(ZC, FLOOR); s.lineTo(ZC, .3); s.lineTo(-5.5, .3); s.closePath(); s.holes.push(hole(0, YAX, 3.75)); add(G, extr(s, 1), concM, -12, 0, 0).rotation.y = -Math.PI / 2; }
  // the soil still inside the shaft: its top goes down while the workers dig
  tg.soilG = group(world, 0, -SD, 0); add(tg.soilG, new THREE.BoxGeometry(24, SD, ZC + SZ), [earthM, earthM, earthM, earthM, earthM, earthM], 0, SD / 2, (ZC - SZ) / 2);
  // dressing of the shaft: segment joints, ladder, edge rails, the launch seal, the cradle
  const D = group(world);
  for (let y = -3; y > -SD; y -= 3) bx(D, 26, .05, .04, jointM, 0, y, -SZ + .02); for (let x = -12; x <= 12; x += 4) bx(D, .05, SD, .04, jointM, x, -SD / 2, -SZ + .02);
  for (let y = -3; y > -SD; y -= 3) { bx(D, .04, .05, ZC - SZ, jointM, 11.98, y, (ZC + SZ) / 2 - SZ + .5); }
  for (const x of [10.3, 10.8]) cyl(D, .03, SD + 1, M.steel, 'y', x, -SD / 2 + .5, -SZ + .12); for (let y = -SD + .4; y < .8; y += .32) cyl(D, .02, .5, M.steel, 'x', 10.55, y, -SZ + .12);
  const seal = add(D, new THREE.TorusGeometry(3.85, .16, 12, 64), M.dark, -11.9, YAX, 0); seal.rotation.y = Math.PI / 2; for (let i = 0; i < 24; i++) { const a = i * TAU / 24; cyl(D, .07, .12, stl, 'x', -11.8, YAX + Math.cos(a) * 3.85, Math.sin(a) * 3.85); }
  for (const z of [-SZ - .1, SZ + .1]) { for (let x = -12; x <= 12; x += 3) cyl(D, .03, 1.1, plainM, 'y', x, .55, z); for (const y of [.55, 1.05]) bx(D, 24, .05, .05, plainM, 0, y, z); }
  for (const x of [-12.1, 12.1]) { for (const z of [-3, 0, 3]) cyl(D, .03, 1.1, plainM, 'y', x, .55, z); for (const y of [.55, 1.05]) bx(D, .05, .05, 2 * SZ, plainM, x, y, 0); }
  // launch cradle: cross beams, two longitudinal beams, saddle blocks under the shells
  const CB = group(world);
  for (const x of [-11, -8.5, -6, -3.5, -1, 1.5, 3.2]) box(CB, .45, .3, 5.4, stl, x, -SD + .15, 0);
  for (const z of [-1.9, 1.9]) { box(CB, 15.2, .5, .5, stl, -4, -SD + .55, z); box(CB, 15.2, .04, .62, stl, -4, -SD + .82, z); box(CB, 15.2, .04, .62, stl, -4, -SD + .28, z); for (let x = -11.3; x < 3.4; x += .8) box(CB, .03, .4, .5, M.grey, x, -SD + .55, z + (z > 0 ? .26 : -.26)); }
  for (const x of [-9.5, -7.7, -5.7, -3.7, -1.5]) for (const z of [-1.9, 1.9]) { box(CB, 1.3, .3, .5, stl, x, -17.05, z); bolts(CB, x, -17.05, z + (z > 0 ? .26 : -.26), 4, 1, .3, z > 0 ? 1 : -1); }
  box(CB, .4, 1.0, 5.4, stl, 3.8, -17.5, 0); bake(D); bake(CB);
  // the town in plain white: simple masses on raised blocks, no windows, no colour; lower near the crane, higher further away
  const ct = group(world), q = mulberry(21), P = 34;
  const tree = (x, y, z, s = 1) => { cyl(ct, .16 * s, 1.5 * s, clay2, 'y', x, y + .75 * s, z); const o = add(ct, new THREE.IcosahedronGeometry(1.5 * s, 2), clay, x, y + 2.5 * s, z); o.scale.y = 1.15; };
  const house = (x, y, z, w, h, d) => {
    const k = q(); bx(ct, w, h, d, clay, x, y + h / 2, z); bx(ct, w * .96, .3, d * .96, clay2, x, y + h + .08, z);
    for (let yy = 3; yy < h - 1; yy += 3) bx(ct, w + .15, .14, d + .15, clay2, x, y + yy, z);
    if (k < .4) { const n = h * (.15 + .25 * q()); bx(ct, w * .6, n, d * .6, clay, x - w * .08, y + h + n / 2, z); } else if (k < .6) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, w * .32); s.closePath(); add(ct, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), clay, x, y + h, z - d / 2); } else { bx(ct, 1.8, 1.1, 1.5, clay2, x + w * .25, y + h + .55, z + d * .2); cyl(ct, .8, 1.8, clay2, 'y', x - w * .25, y + h + .9, z - d * .2); }
  };
  for (let i = -9; i <= 9; i++) for (let j = -9; j <= 6; j++) {
    const x = i * P, z = j * P - 20, far = Math.hypot(x, z), onTop = z + 15 < ZC, y0 = onTop ? 0 : FLOOR;
    if (!onTop && z - 15 < ZC + 12) continue;                                                               // the cliff edge
    if (onTop && x > -100 && x < 66 && z > -46) continue;                                                   // the site and the camera's path stay free
    if (!onTop && Math.abs(x) < 20 && z < 120) continue;                                                    // nothing in front of the window
    const hi = onTop ? clamp(9 + (far - 70) * .09, 9, 34) : 5; bx(ct, 30.4, .5, 30.4, clay2, x, y0 - .1, z);
    if (q() < .12) { for (let n = 0; n < 9; n++) tree(x + (q() - .5) * 24, y0, z + (q() - .5) * 24, 1.3); continue; }
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (q() < .12) { tree(x + a * 7.5, y0, z + b * 7.5, 1.5); continue; } house(x + a * 7.3, y0, z + b * 7.3, 9 + q() * 4, hi * (.45 + q() * .75), 9 + q() * 4); }
  }
  // low models close to the site: neighbours behind the crane, stores on both sides, low blocks in the corners in front of the cliff
  for (let i = -6; i <= 4; i++) { const x = i * 17 + 4 * q(), z = -24 - 5 * q(); house(x, 0, z, 9 + 4 * q(), 3.5 + 4 * q(), 8); if (q() < .5) tree(x + 8, 0, z + 6, 1.1); }
  for (const [x, z, w, h] of [[30, -15, 6, 2.6], [37, -15, 6, 2.6], [33.5, -15, 6, 5.2], [46, -6, 8, 3], [52, 4, 7, 2.6], [48, 10, 6, 2.4], [-62, -14, 10, 3], [-62, 4, 9, 2.8], [-58, 12, 6, 2.4]]) { bx(ct, w, h, 5.2, clay, x, h / 2, z); bx(ct, w * .96, .3, 5.4, clay2, x, h + .1, z); }
  for (let i = 0; i < 5; i++) for (const z of [-11.8, -11]) cyl(ct, .35, 9, clay2, 'x', 24 + (i % 2) * .3, .4 + i * .25, z - i * .02);
  for (const [x, z, w, d] of [[-42, 26, 16, 12], [-60, 30, 12, 14], [30, 26, 16, 12], [52, 30, 12, 12], [-46, 44, 14, 12], [34, 44, 18, 12]]) { bx(ct, w, .4, d, clay2, x, FLOOR + .1, z); const n = w > 13 ? 3 : 2; for (let i = 0; i < n; i++) { const u = x + (i - (n - 1) / 2) * (w / n); house(u, FLOOR, z - 1.5, w / n - 2, 2.5 + q() * 2.5, d * .5); tree(u, FLOOR, z + d * .34, .9); } }
  for (let i = -3; i <= 3; i++) for (const z of [19, 28]) { if (q() < .3) continue; const x = i * 11 + (q() - .5) * 3; house(x, FLOOR, z, 7 + q() * 2, 1.6 + q() * .8, 5); if (q() < .6) tree(x + 5, FLOOR, z + 1, .45); }   // low models in the foreground, below the cradle
  bake(ct);
  sun.color.set('#fff3e2'); sun.intensity = 2.9; rim.color.set('#cfe0ff'); rim.intensity = .7;
}
// ---------- the small digger in the shaft: a plain white model; it digs down with the soil, then stands idle at the bottom ----------
const EXL1 = 7, EXL2 = 5.5, EX = group(world, 8.5, -SD, 0), exB = group(EX), exP = group(EX, -1.4, 2.6, 0), exA = group(exP, EXL1, 0, 0), exK = group(exA, EXL2, 0, 0);
for (const z of [-1.35, 1.35]) { box(exB, 5, 1.1, 1.1, clay2, 0, .55, z); for (let x = -2.2; x <= 2.2; x += .55) bx(exB, .08, .12, 1.14, clay, x, 1.1, z); }
box(exB, 4.4, 1.0, 3.2, clay, 0, 1.6, 0); box(exB, 1.3, 1.5, 3, clay2, 1.6, 2.6, 0); box(exB, 1.9, 1.9, 1.5, clay, -.2, 3.0, .8); box(exB, .2, 1.1, 1.0, clay2, -1.1, 3.1, .8); cyl(exB, .35, 1.2, clay2, 'y', 1.4, 3.6, -.6); bake(exB);
box(exP, EXL1, .8, .6, clay, EXL1 / 2, 0, 0); box(exA, EXL2, .6, .5, clay, EXL2 / 2, 0, 0); box(exK, 1.5, 1.0, 1.7, clay2, .4, -.3, 0); box(exK, .12, .5, 1.7, clay, 1.2, -.7, 0);
function digArm(t, ys) {                                             // two-link reach to the soil in front of the digger
  const cyc = t * 1.6, u = cyc - Math.floor(cyc), tx = 5.2 - 2.4 * Math.sin(Math.PI * u), ty = -2.6 + 5.2 * Math.sin(Math.PI * u) ** 2 * .5 - .8 * (1 - u);   // pivot-relative target; x to the left
  const D_ = clamp(Math.hypot(tx, ty), 1.6, EXL1 + EXL2 - .2), f = Math.atan2(ty, tx), gm = Math.acos(clamp((EXL1 ** 2 + D_ ** 2 - EXL2 ** 2) / (2 * EXL1 * D_), -1, 1)), a1 = f + gm, ex = EXL1 * Math.cos(a1), ey = EXL1 * Math.sin(a1), a2 = Math.atan2(D_ * Math.sin(f) - ey, D_ * Math.cos(f) - ex);
  exP.rotation.z = Math.PI - a1; exA.rotation.z = a1 - a2; exK.rotation.z = -(.5 + .6 * Math.sin(Math.PI * u));
}

// ---------- gantry crane: runway rails, four wheeled trucks with drives, four legs, two head beams, two box girders; trolley and hoist come further down ----------
const K = 3.5, RW = 1.5, SP = 8, LX = 5.5, RY = 1.2, LB = 2.79, LT = 13.9, GB = 15.2, GTW = 16.7, GXG = 2.625, YR = GTW + .17, M0 = YR - .12 * K, RE0 = -54, RE1 = 40;
const gantry = group(world), bridge = group(gantry, 0, M0, 0); bridge.scale.setScalar(K);      // the hoist of ep50, built 3.5 times larger, rides on the girders
const spins = [], drives = [];
const brandTex = canvasTex(2048, 200, g => { g.fillStyle = '#14264a'; g.font = '800 112px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '12px'; g.fillText('NEWTON CRANE INDUSTRIES', 1024, 100); });
{ // runway rails on the ground, both sides of the shaft (the front one on the collar), with end stops
  const r0 = group(world);
  for (const s of [-1, 1]) { const rg = group(r0, (RE0 + RE1) / 2, RY, s * SP); rg.scale.setScalar(RW); rail(rg, (RE1 - RE0) / RW, 0, 0, 0, clay2); for (let x = RE0; x <= RE1; x += 3.2) box(r0, .7, .06, 1.3, clay, x, .03, s * SP); for (const x of [RE0 + .3, RE1 - .3]) { box(r0, .5, 1.3, 1.3, M.dark, x, RY + .2, s * SP); cyl(r0, .25, .3, M.black, 'x', x + (x < 0 ? .4 : -.4), RY + .3, s * SP); } }
  bake(r0);
}
for (const s of [-1, 1]) for (const ee of [-1, 1]) {                   // the end carriage of ep50, 1.5 times larger: one truck under each leg, two wheels each, one driven
  const t = group(gantry, ee * 4.6, RY, s * SP), out = s; t.scale.setScalar(RW);
  box(t, 4.5, .06, .52, M.yellow, 0, 1.03, 0); box(t, 4.5, .6, .05, M.yellow, 0, .72, -out * .235);
  box(t, 2.0, .6, .05, M.yellow, -.15, .72, out * .235); box(t, 2.0, .05, .5, M.yellow, -.15, .42, 0);
  for (const e of [-1, 1]) { box(t, .05, .6, .5, M.yellow, e * 2.24, .72, 0); cyl(t, .15, .03, M.dark, 'x', e * 2.28, .75, 0); cyl(t, .1, .2, M.black, 'x', e * 2.38, .75, 0, .12); for (const a of [-.75, .75]) for (const y of [.5, .95]) bolt(t, 'z', a * 1.12 - .15, y, out * .27); }
  for (const x of [-1.6, 1.6]) { spins.push(wheel(t, x, R, 0)); cyl(t, .05, .62, M.dark, 'z', x, R, 0); }
  drives.push(drive(t, 1.6, R, 0, s));
}
const gS = group(gantry);                                              // all static steel of the gantry, baked into one mesh per material
{
  const hLeg = LT - LB, yL = (LT + LB) / 2, hb_ = GB - LT, yB = (LT + GB) / 2, gl = 18.6, gm = (GB + GTW) / 2, gh = GTW - GB;
  for (const s of [-1, 1]) {
    const lz = s * SP;
    for (const e of [-1, 1]) {                                         // welded box-section legs: plates, corner angles, stiffener rings, base and top plates, bolts
      const lx = e * LX;
      for (const q of [-1, 1]) { box(gS, .035, hLeg, 1.0, yel, lx + q * .55, yL, lz); box(gS, 1.1, hLeg, .035, yel, lx, yL, lz + q * .5); for (const b of [-1, 1]) box(gS, .09, hLeg, .09, yel, lx + q * .55, yL, lz + b * .5); }
      for (let y = LB + 1.6; y < LT - .6; y += 2.2) box(gS, 1.16, .06, 1.06, yel, lx, y, lz);
      for (const q of [-1, 1]) for (const b of [-.22, .22]) { box(gS, .02, hLeg - .5, .1, yel, lx + q * .575, yL, lz + b); box(gS, .1, hLeg - .5, .02, yel, lx + b, yL, lz + q * .515); }
      for (const y of [LB + .04, LT - .04]) { box(gS, 1.5, .08, 1.4, yel, lx, y, lz); for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [0, 1]) bolt(gS, 'y', lx + a * (.62 + c * .08), y + .06, lz + b * (.56 + c * .08), .03); }
      if (s > 0) { for (const a of [-.22, .22]) cyl(gS, .025, hLeg - .2, M.steel, 'y', lx + a, yL, lz + .6); for (let y = LB + .4; y < LT - .3; y += .3) cyl(gS, .016, .5, M.steel, 'x', lx, y, lz + .6); }        // ladder on the front legs
      box(gS, .7, 1.2, .45, M.grey, lx + (e > 0 ? .95 : -.95), 4.4, lz + s * .1); box(gS, .66, .05, .04, M.dark, lx + (e > 0 ? .95 : -.95), 4.9, lz + s * .33);       // electrical cabinet
    }
    // head beam across the tops of the two legs: welded box girder with diaphragms
    box(gS, 14.6, .05, 1.5, yel, 0, LT + .025, lz); box(gS, 14.6, .05, 1.5, yel, 0, GB - .025, lz); for (const q of [-1, 1]) box(gS, 14.6, hb_ - .1, .03, yel, 0, yB, lz + q * .72);
    for (let x = -7.1; x <= 7.11; x += 1.2) { box(gS, .03, hb_ - .1, 1.4, yel, x, yB, lz); for (const q of [-1, 1]) box(gS, .05, hb_ - .12, .02, yel, x, yB, lz + q * .74); }
    // bracing between the legs of one side
    strut(gS, V(-LX + .45, LB + 1.4, lz - s * .7), V(LX - .45, LT - 1.1, lz - s * .7), .3, .26); strut(gS, V(LX - .45, LB + 1.4, lz - s * .7), V(-LX + .45, LT - 1.1, lz - s * .7), .3, .26); box(gS, 2 * LX - 1.1, .3, .26, yel, 0, 8.4, lz - s * .7);
  }
  for (const x of [-GXG, GXG]) {                                        // the two bridge girders: welded box sections, flange edges, diaphragms, stiffener seams, trolley rail on clips
    const o = Math.sign(x);
    for (const q of [-1, 1]) box(gS, .025, gh - .08, gl, yel, x + q * .38, gm, 0);
    for (const y of [GB, GTW]) { box(gS, .84, .04, gl, yel, x, y, 0); for (const q of [-1, 1]) cyl(gS, .014, gl - .1, yel, 'z', x + q * .4, y + (y < gm ? .024 : -.024), 0); }
    for (const e of [-1, 1]) box(gS, .8, gh, .03, yel, x, gm, e * gl / 2);
    for (let z = -8.4; z <= 8.41; z += 1.4) { box(gS, .72, gh - .08, .02, yel, x, gm, z); for (const q of [-1, 1]) box(gS, .05, gh - .1, .02, yel, x + q * .405, gm, z); }
    box(gS, .3, .03, 18.4, M.rail, x, GTW + .015, 0); box(gS, .07, .09, 18.4, M.rail, x, GTW + .075, 0); box(gS, .13, .06, 18.4, M.rail, x, GTW + .14, 0);
    for (let z = -9; z <= 9.01; z += .5) for (const q of [-1, 1]) { box(gS, .07, .05, .12, M.dark, x + q * .1, GTW + .055, z); bolt(gS, 'y', x + q * .1, GTW + .09, z, .016); }
    for (const e of [-1, 1]) { box(gS, .32, .45, .2, M.dark, x, GTW + .4, e * 9.1); cyl(gS, .12, .2, M.black, 'z', x, GTW + .45, e * 8.95); }
    const wx = o * 3.45;                                                  // service walkway with handrail on the outer side of each girder
    box(gS, .8, .04, 17.6, M.grey, wx, GTW - .6, 0);
    for (let z = -8.4; z <= 8.41; z += 1.4) { box(gS, .05, 1.1, .05, yel, wx + o * .4, GTW - .04, z); box(gS, .8, .05, .05, yel, wx, GTW - .85, z); box(gS, .04, .3, .04, yel, wx - o * .2, GTW - .72, z); }
    for (const y of [-.06 + .5, -.06 + 1.0]) cyl(gS, .02, 17.6, yel, 'z', wx + o * .4, GTW + y - .5, 0); box(gS, .015, .1, 17.6, yel, wx + o * .4, GTW - .5, 0);
  }
  // operator's cab on a bracket at the outer side of the front left leg
  const glass = mat('#27313d', .5, .15), cab = group(gS, -LX - 1.75, 8.6, SP);
  box(gS, 1.5, .2, 1.0, yel, -LX - 1.05, 7.4, SP); box(cab, 2.0, 2.0, 1.7, yel, 0, 0, 0); box(cab, 2.2, .08, 1.9, yel, 0, 1.04, 0); box(cab, 2.3, .1, 2.0, M.grey, 0, -1.05, 0);
  box(cab, 1.5, .95, .04, glass, 0, .25, .86); box(cab, .04, .95, 1.3, glass, -1.01, .25, 0); box(cab, .04, .95, 1.3, glass, 1.01, .25, 0); for (const z of [-1, 1]) for (const x of [-1.1, 1.1]) cyl(cab, .02, 1.0, yel, 'y', x, -.5, z);
  bake(gS);
}
for (const x of [-GXG, GXG]) { const b = add(gantry, new THREE.PlaneGeometry(7, .7), mat('#ffffff', 0, .6, { map: brandTex, transparent: true }), x - Math.sign(x) * .394, (GB + GTW) / 2, 0); b.rotation.y = -Math.sign(x) * Math.PI / 2; b.castShadow = false; }
function setGantry(gx) { gantry.position.x = gx; const a = -gx / (R * RW); spins.forEach(w => { w.rotation.z = a; }); drives.forEach(d => d.turn(a)); }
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
const A0 = .14, RP = .14, RR = .007, hb = group(bridge), axisX = p => { const g = group(p); g.rotation.y = Math.PI / 2; return g; };   // in axisX local z = world x, local x = world -z
const pinM = mat('#c9ced4', .9, .22);
const s1 = axisX(hb), s2 = axisX(hb); s1.position.x = A0; s2.position.x = -A0; const s1s = group(s1), s2s = group(s2), TH = .5, TL = 1.75;   // the cut-out sector, upper front
sheave(s1s, RP, RR, TH + TL, TAU - TL); const wedge = sheave(s1s, RP, RR, TH, TL); bake(sheave(s2s, RP, RR, 0, TAU)); bake(bearing(s1)); bake(bearing(s2));
for (const q of [s1s, s2s]) for (const e of [-1, 1]) { const m = new THREE.Shape(); m.absarc(0, 0, .112, -.9, -.67); m.absarc(0, 0, .076, -.67, -.9, true); add(q, extr(m, .002), M.orange, 0, 0, e > 0 ? .007 : -.009); }
bake(s1s.children[0]); bake(s2s);
const plateS = (w, top) => { const s = new THREE.Shape(); s.moveTo(-.105, -.31); s.lineTo(.105, -.31); s.lineTo(.105, -.24); s.lineTo(w, -.17); s.lineTo(w, 0); s.absarc(0, 0, w, 0, Math.PI); s.lineTo(-w, -.17); s.lineTo(-.105, -.24); s.closePath(); return s; };
const strap = group(hb), blk = group(hb); { // front strap is a part of its own: it comes off for the view inside
  const pl = (p, x, t) => { add(p, extr(plateS(.062), t, .002), yel, x, 0, 0).rotation.y = Math.PI / 2; }; pl(strap, .182, .016); cyl(strap, .045, .016, M.dark, 'x', .207, 0, 0); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .8; add(strap, new THREE.CylinderGeometry(.006, .006, .01, 6), boltM, .217, Math.sin(a) * .032, Math.cos(a) * .032).rotation.z = Math.PI / 2; } for (const z of [-.075, .075]) add(strap, new THREE.CylinderGeometry(.013, .013, .014, 6), boltM, .206, -.275, z).rotation.z = Math.PI / 2;
  pl(blk, -.008, .016); pl(blk, -.198, .016); cyl(blk, .03, .41, pinM, 'x', -.005, 0, 0); cyl(blk, .045, .016, M.dark, 'x', -.207, 0, 0);
  for (const x of [-.085, .085]) for (const e of [-.045, .045]) cyl(blk, .038, .012, M.dark, 'x', x < 0 ? -A0 + e : A0 + e, 0, 0).scale.set(.95, 1, .95);
  box(blk, .2, .085, .125, stl, 0, -.275, 0); cyl(blk, .036, .4, stl, 'x', -.004, -.275, 0); for (const x of [-.1, .1]) cyl(blk, .05, .02, stl, 'x', x, -.275, 0); cyl(blk, .05, .02, M.dark, 'y', 0, -.225, 0); cyl(blk, .062, .03, M.steel, 'y', 0, -.33, 0); cyl(blk, .04, .1, stl, 'y', 0, -.37, 0);
  const hp = [[0, -.4], [0, -.47], [.045, -.515], [.1, -.575], [.105, -.66], [.045, -.73], [-.04, -.735], [-.1, -.68], [-.112, -.615]].map(a => V(0, a[1], a[0])); tube(blk, hp, .036, stl, 70); add(blk, new THREE.SphereGeometry(.036, 20, 14), stl, 0, -.615, -.112); box(blk, .018, .15, .03, M.steel, 0, -.545, -.055).rotation.x = .72;
  bake(blk); bake(strap);
}

// ---------- the machine: cutter head and two shields, each with four lifting lugs; four-leg wire rope slings at 60 degrees ----------
const GT = 0;                                                       // girder top in the frame of the hoist (the hoist rides on the rail at local 0)
const RING = .372, RUN = Math.hypot(.6, 2.36), YA = 3.10, TAN60 = Math.tan(Math.PI / 3), HP = YA + RUN * TAN60 + RING, LSL = RUN / Math.cos(Math.PI / 3);   // ring centre to the machine's centre with all four legs taut at 60 degrees; leg length
{ const o = add(hb, new THREE.TorusGeometry(.085, .016, 12, 36), stl, 0, -.79, 0); o.scale.y = 1.25; o.rotation.y = Math.PI / 2; }                      // the master link in the hook
const steelH = weather(paint('#56606b'), { dirt: '#2b2620', rust: '#7b4a2a', amt: .5, rusty: .55, streak: .5, scale: .9 }), steelP = weather(paint('#6a747e'), { dirt: '#2b2620', rust: '#7b4a2a', amt: .45, rusty: .45, streak: .5, scale: .9 });
const PC = [
  { nm: 'cutter head', R: 3.3, len: 1.6, lx: .6, az: 2.36, rest: [-18, 3.75], fin: [-9.5, YAX] },
  { nm: 'front shield', R: 3.25, len: 4.0, lx: 1.3, az: 2.06, rest: [-43, 3.70], fin: [-6.7, YAX] },
  { nm: 'tail shield', R: 3.2, len: 4.4, lx: 1.4, az: 1.99, rest: [-50, 3.65], fin: [-2.5, YAX] },
];
const ringX = (p, m, rin, rout, x0, x1, seg = 72) => { const o = add(p, new THREE.LatheGeometry([[rout, x0], [rout, x1], [rin, x1], [rin, x0], [rout, x0]].map(a => new THREE.Vector2(a[0], a[1])), seg), m); o.rotation.z = -Math.PI / 2; return o; };   // ring around the x axis
function lug(p, x, sz, R, az) {                                      // lifting lug welded to the shell, shackle through its eye; the sling eye hangs on the shackle at radius r
  const r = Math.hypot(YA, az), al = Math.atan2(az, YA) * sz, L = group(p, x, 0, 0); L.rotation.set(al, Math.PI / 2, 0);
  const s = new THREE.Shape(); s.moveTo(-.32, R - .3); s.lineTo(.32, R - .3); s.lineTo(.2, r - .25); s.absarc(0, r - .25, .2, 0, Math.PI, false); s.closePath(); s.holes.push(hole(0, r - .25, .085));
  add(L, extr(s, .12), steelP, 0, 0, -.06); add(L, new THREE.TorusGeometry(.13, .035, 8, 24), M.steel, 0, r - .25 + .13, 0); cyl(L, .045, .3, M.steel, 'z', 0, r - .25, 0);
}
PC.forEach((p, i) => {
  const g = group(world), b = group(g), R = p.R, h = p.len / 2; p.g = g;
  if (i === 0) {                                                     // cutter head: skirt, rear flange, six spokes with disc cutters, hub and nose, scraper lips
    ringX(b, steelH, 3.0, 3.3, -.55, .8); ringX(b, steelH, 2.6, 3.3, .6, .8); ringX(b, steelP, 3.0, 3.38, -.05, .12); ringX(b, M.dark, .01, 3.0, -.3, -.2);
    cyl(b, 1.0, .9, steelH, 'x', -.5, 0, 0); cyl(b, .3, .5, steelH, 'x', -1.15, 0, 0, 1.0);
    for (let k = 0; k < 6; k++) {
      const sp = group(b); sp.rotation.x = k * TAU / 6; box(sp, .5, 2.5, .85, steelH, -.55, 2.05, 0);
      for (const [c, rr] of [[0, 1.25], [1, 1.8], [0, 2.35], [1, 2.85], [0, 3.15]]) { const zz = (c ? 1 : -1) * .22; box(sp, .3, .34, .3, M.dark, -.85, rr, zz); cyl(sp, .21, .08, M.steel, 'z', -.99, rr, zz); cyl(sp, .13, .1, M.dark, 'z', -.99, rr, zz); }
      const sl = group(b); sl.rotation.x = (k + .5) * TAU / 6; box(sl, .4, .32, .7, M.dark, -.66, 3.18, 0);
    }
  } else {                                                           // shields: skin, flanges at both ends, stiffening rings, hatch; the tail shield has the dark seal rings at its rear
    const sh = i === 1 ? steelP : steelH;
    ringX(b, sh, R - .1, R, -h + .2, h - .2); for (const e of [-1, 1]) ringX(b, sh, 2.6, R, e > 0 ? h - .2 : -h, e > 0 ? h : -h + .2);
    for (let x = -h + 1; x < h - .5; x += 1) ringX(b, steelP, R - .02, R + .07, x - .06, x + .06); box(b, .9, .26, .9, M.dark, 0, R + .02, 0);
    if (i === 2) for (const x of [h - .95, h - .75, h - .55]) ringX(b, M.dark, R - .25, R + .03, x - .07, x + .07);
    if (i === 1) ringX(b, M.dark, R - .05, R + .06, .9, 1.2);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) lug(b, sx * p.lx, sz, R, p.az);
  bake(b);
});
// bolts of the two joints: radial pins through the skin, two rows of twelve; they go in four batches
const boltG = [0, 1].map(i => { const xI = PC[i].fin[0] + PC[i].len / 2, bs = []; for (let j = 0; j < 24; j++) { const side = j & 1 ? 1 : -1, a = (j >> 1) * TAU / 12 + (side > 0 ? .13 : 0), b = group(world, xI + side * .26, YAX, 0); b.rotation.x = a; const sl = group(b); cyl(sl, .05, .56, M.dark, 'y', 0, 3.22, 0); add(sl, new THREE.CylinderGeometry(.11, .11, .08, 6), boltM, 0, 3.53, 0); bs.push({ b, sl, batch: (j >> 1) % 4 }); } return { xI, bs }; });
// slings: wire rope legs from the master link to the four shackles; thimbles at the lower ends
const slingM = [0, 1, 2, 3].map(() => ropeMesh(world)), thimb = [0, 1, 2, 3].map(() => add(world, new THREE.SphereGeometry(.085, 12, 8), M.steel));
// ---------- trolley and hoist: drum, gearbox, motor, top sheave, fixed rope end ----------
const TY = GT + .12, YT = TY + .3, YD = TY + .62, RD = .175, ZD = RP + RD, XA = -.19, PIT = .0165, DW = .25, trol = group(bridge, 0, TY, 0), dr = group(bridge, 0, YD, ZD), tp = group(bridge, 0, YT, -RP), tps = group(tp); {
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
const YE = TY + .1, rope = ropeMesh(bridge), turns = h => 3.2 + 4 * (h + 6.4) / (TAU * RD);
// rope path for hook block height h; returns the height-independent point list and the drum turns
function reeve(h) {
  const P = [V(-A0, YE, RP)], n = turns(h), arc = (f, k = 28) => { for (let i = 0; i <= k; i++) P.push(f(i / k * Math.PI)); };
  P.push(V(-A0, h + .3, RP)); arc(a => V(-A0, h - RP * Math.sin(a), RP * Math.cos(a))); arc(a => V(-A0 * Math.cos(a), YT + A0 * Math.sin(a), -RP)); arc(a => V(A0, h - RP * Math.sin(a), -RP * Math.cos(a)));
  const M_ = 560; for (let i = 0; i <= M_; i++) { const u = i / M_ * n; P.push(V(XA + PIT * (n - u), YD + RD * Math.sin(u * TAU), ZD - RD * Math.cos(u * TAU))); } return { P, n };
}
// self-check: the same rope at every height, so 1 m of lift really winds 4 m (0.5 % for the rope's slant to the drum and the drawn corners)
{ const len = h => { const { P } = reeve(h); let s = 0; for (let i = 1; i < P.length; i++) s += P[i].distanceTo(P[i - 1]); return s; }, d = len(-6.2) - len(-.4); console.log('rope length change over 5.8 m of lift:', d.toFixed(4)); if (Math.abs(d) > .01 * 23.2) throw new Error('rope length changes with the height: ' + d); }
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

// ---------- people on the site: none under a load or in its path ----------
for (const [x, z, r] of [[-6, -11.5, .15], [4.5, -11.8, -.2], [-22, -12, .2]]) { const m = worker(0, 0); m.position.set(x, 0, z); m.rotation.y = r; box(m, .16, .1, .07, M.orange, .3, 1.0, .2); bake(m); }
const bokeh = new BokehPass(scene, camera, { focus: 30, aperture: .0002, maxblur: .0075 }); composer.insertPass(bokeh, composer.passes.length - 1); bokeh.setSize(W * SS, H * SS);

// ---------- times. Hits are on the half-second grid of the 120 beats per minute score (a few on the quarter beat while like parts go in faster) ----------
const CUT0 = 7.6, CUT1 = 32.95, CUT2 = 35.75, CUT3 = 40.15;                 // pale dips: opening -> story, head in the cradle -> second piece, -> third piece, story -> opening again (the loop)
const LAND = [32.5, 34.0, 37.5], LIFT = 26.0, SLING = [19.5, 20.5, 21.0, 21.25], BOLT1 = [34.5, 35.0, 35.25, 35.5], BOLT2 = [38.0, 38.25, 38.5, 38.75];
const WS = [17.5, 17.75, 18.0], TS = [23.25, 23.5, 23.75], QS = 24.95, CG_HI = 1.5;   // the sums: weight, sling force, a quarter of the weight
const T0r = PC[0].rest[1] + HP;                                              // ring height with the head on the ground and the four legs just taut
const yTea = s => { if (s <= 4.2) return s < 0 ? 4.2 - .7 * s - .3 * s * s : 4.2 - .7 * s - .05 * s * s; if (s >= 7) return YAX; const u = (s - 4.2) / 2.8, a = u * u, b = a * u, f0 = 4.2 - .7 * 4.2 - .05 * 4.2 * 4.2, v0 = -(.7 + .1 * 4.2); return (2 * b - 3 * a + 1) * f0 + (b - 2 * a + u) * 2.8 * v0 + (-2 * b + 3 * a) * YAX; };   // opening: the head comes down at a steady pace, settles into the cradle at 7.0 s; the same smooth curve runs before 0 (the loop)
// the crane in the story (pure function of t): gantry x, ring height (the master link in the hook), which piece hangs on it (-1 none)
function crane(t) {
  let gx, ring, k;
  if (t < CUT1) {
    gx = t < 10.4 ? 26 : t < 12.6 ? lerp(26, 0, eio(seg(t, 10.4, 12.6))) : t < 13.5 ? 0 : t < 15.3 ? lerp(0, -18, eio(seg(t, 13.5, 15.3))) : t < 29.4 ? -18 : t < 30.3 ? lerp(-18, -9.5, eio(seg(t, 29.4, 30.3))) : -9.5;
    ring = t < 10.4 ? 9 : t < 12.6 ? lerp(9, 12, eio(seg(t, 10.4, 12.6))) : t < 13.5 ? 12 : t < 16 ? lerp(12, T0r - .6, eio(seg(t, 13.5, 16))) : t < 21.6 ? T0r - .6 : t < 22.6 ? lerp(T0r - .6, T0r, eio(seg(t, 21.6, 22.6))) : t < LIFT ? T0r
      : t < 27 ? lerp(T0r, T0r + .4, eio(seg(t, LIFT, 27))) : t < 28.9 ? T0r + .4 : t < 29.4 ? lerp(T0r + .4, T0r + 1, eio(seg(t, 28.9, 29.4))) : t < 30.2 ? T0r + 1 : t < LAND[0] ? lerp(T0r + 1, YAX + HP, eio(seg(t, 30.2, LAND[0]))) : YAX + HP - .4 * eo(seg(t, LAND[0], LAND[0] + .4));
    k = t < 13.5 ? -1 : 0;
  } else {
    const j = t < CUT2 ? 1 : 2, Lt = LAND[j], p = PC[j].fin[0]; gx = p;
    ring = t < Lt - .95 ? CG_HI + HP : t < Lt ? lerp(CG_HI + HP, YAX + HP, 1 - (1 - seg(t, Lt - .95, Lt)) ** 2) : t < 38.95 ? YAX + HP - .4 * eo(seg(t, Lt, Lt + .4)) : lerp(YAX + HP - .4, 9, eio(seg(t, 38.95, 40.1)));
    k = t >= 38.95 ? -1 : j;
  }
  return { gx, ring, k };
}
// everything that moves, as a function of time only. Opening and closing seconds share the teaser state: s = t before the first dip, t - DUR after the last
function stateAt(t) {
  const tea = t < CUT0 || t >= CUT3, s = t >= CUT3 ? t - DUR : t; let gx, ring, k, ys = -SD, px_ = 0, pz_ = 0;
  if (tea) { gx = -9.5 + .6 * Math.max(0, 7 - s); ring = s < 7 ? yTea(s) + HP : YAX + HP - .4 * eo(seg(s, 7, 7.5)); k = 0; }
  else {
    ({ gx, ring, k } = crane(t));
    if (t < 10.2) ys = t < 8.06 ? -11 : lerp(-11, -SD, eio(seg(t, 8.06, 10.2)));
    const vx = (crane(clamp(t + .02, CUT0, CUT1 - .001)).gx - crane(clamp(t - .02, CUT0, CUT1 - .001)).gx) / .04;
    if (k === 0 && t < CUT1) { px_ = clamp(-vx * .006, -.06, .06); if (t > LIFT + .3) pz_ = .035 * Math.exp(-(t - LIFT - .3) * 1.6) * Math.sin(5.5 * (t - LIFT - .3)); }
  }
  const poses = PC.map((p, i) => {
    const cradle = tea ? i === 0 : i === 0 ? t >= 30.2 : i === 1 ? t >= CUT1 : t >= CUT2, sup = cradle ? p.fin : p.rest, on = k === i && ring - HP > sup[1] + 1e-3;
    return on ? { x: gx + HP * Math.sin(px_), y: ring - HP * Math.cos(px_) * Math.cos(pz_), z: HP * Math.sin(pz_), rx: -pz_, rz: px_, lifted: true } : { x: sup[0], y: sup[1], z: 0, rx: 0, rz: 0, lifted: false };
  });
  return { tea, s, gx, ring, k, ys, poses };
}
// sling ends: which of the four eyes sit on their shackles (1), are parked near them (0), hang free from the master link
function slingEnd(t, st, i, B, A, H) {
  if (st.tea) return A;
  if (st.k < 0) return H;
  if (st.k === 0 && t < CUT1) { const park = A.clone().add(V((i & 1 ? -.2 : .2), .6, (i & 2 ? -.2 : .2))), m = eio(seg(t, 13.6, 15.8)), e = eo(seg(t, SLING[i] - .35, SLING[i])); return H.clone().lerp(park, m).lerp(A, e); }
  return t > 38.7 ? A.clone().lerp(H, eio(seg(t, 38.7, 38.95))) : A;
}
// ---------- camera: azimuth, elevation (degrees), distance, target, field of view, pixels the picture moves left ----------
const K_ = (az, el, d, x, y, z, f, sx = 0) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [x + d * Math.cos(e) * Math.cos(a), y + d * Math.sin(e), z + d * Math.cos(e) * Math.sin(a), x, y, z, f, sx]; };
// the opening and the last shots keep y 230 to 490 free for the headline: the whole crane stands below it
const CT = track([[-4.8, K_(94, 6, 57, -3, 3.9, 0, 40)], [0, K_(94, 6, 56, -3.5, 3.8, 0, 40)], [3.85, K_(94, 6, 55, -3.9, 3.6, 0, 40)], [5.5, K_(96, 5.5, 46, -7, -6, 0, 30)], [CUT0, K_(97, 5, 40, -8, -8.5, 0, 30)]]);
const CS0 = track([[CUT0 - .1, K_(92, 7, 58, -3, -2, 0, 36, -100)], [10.6, K_(92, 7, 56, -3, -1, 0, 36, -100)], [13.3, K_(92, 8, 52, -2.5, 4, 0, 40, -60)], [14.5, K_(140, 8, 32, -18, 5.5, 0, 30)], [16, K_(158, 8, 22.5, -18, 3.4, 0, 30)], [25, K_(158, 8, 21.8, -18, 3.5, 0, 30)], [28.9, K_(158, 8, 22.3, -18, 4.0, 0, 30)], [29.6, K_(150, 8, 27, -16, 5.2, 0, 30)], [30.4, K_(112, 7, 34, -10.5, 1, 0, 33, -160)], [31.2, K_(98, 5, 32, -9.5, -6, 0, 32, -250)], [32.5, K_(94, 4, 28, -9.5, -11, 0, 32, -250)], [CUT1, K_(94, 4, 28, -9.5, -11.8, 0, 32, -250)]]);
const CS1 = track([[CUT1 - .1, K_(94, 4, 28, -9.5, -12.2, 0, 36, -130)], [34, K_(94, 4, 28, -9.5, -12.2, 0, 36, -130)], [CUT2, K_(94, 4, 27, -9.5, -12.6, 0, 36, -130)]]);
const CS2 = track([[CUT2 - .1, K_(92, 8, 52, -3.5, 2.6, 0, 40, -150)], [38.6, K_(92, 8, 55, -3.5, 3.2, 0, 40, -150)], [CUT3, K_(92, 8, 56, -3.5, 3.6, 0, 40, -150)]]);
const cam = (t, st) => st.tea ? CT(st.s) : t < CUT1 ? CS0(t) : t < CUT2 ? CS1(t) : CS2(t);
const HITS = [[LIFT, .45], [LAND[0], .6], [LAND[1], .6], [LAND[2], .6], ...SLING.map(q => [q, .2]), ...[...BOLT1, ...BOLT2].map(q => [q, .22])], THITS = [[7.0, .6]];
let S = {};
const lugOf = (k, i) => V((i & 1 ? 1 : -1) * PC[k].lx, YA, (i & 2 ? 1 : -1) * PC[k].az);
function draw(t) {
  const st = stateAt(t), { tea, gx, ring, k, poses } = st;
  setGantry(gx); const pin = ring + .79 * K, h = (pin - M0) / K, { P, n } = reeve(h); setRope(rope, P, RR); hb.position.y = h; s1s.rotation.z = -3 * (h + 1) / RP; s2s.rotation.z = (h + 1) / RP; tps.rotation.z = -2 * h / RP; dr.rotation.x = n * TAU;
  PC.forEach((p, i) => { p.g.position.set(poses[i].x, poses[i].y, poses[i].z); p.g.rotation.set(poses[i].rx, 0, poses[i].rz); p.g.updateMatrixWorld(true); });
  tg.soilG.scale.y = Math.max(.0001, (st.ys + SD) / SD); tg.soilG.visible = !tea && st.ys > -SD + .01; EX.position.y = st.ys; digArm(!tea && t >= 8.06 && t < 10.2 ? t : .3, st.ys);
  boltG.forEach((bg, i) => bg.bs.forEach(o => { const tb = (i ? BOLT2 : BOLT1)[o.batch]; o.b.visible = !tea && t > tb - .34; o.sl.position.y = .9 * (1 - eo(seg(t, tb - .34, tb))); }));
  // slings from the master link to the four shackles (or hanging free)
  const A = [], ends = [];
  for (let i = 0; i < 4; i++) {
    const B = V(gx + (i & 1 ? .07 : -.07), ring - RING, (i & 2 ? .07 : -.07)), a = k >= 0 ? PC[k].g.localToWorld(lugOf(k, i)) : B.clone(), Hh = B.clone().add(V((i & 1 ? .35 : -.35), -3.4, (i & 2 ? .2 : -.2))), E = slingEnd(t, st, i, B, a, Hh);
    const c = B.distanceTo(E), sag = E === Hh || k < 0 ? .08 : Math.sqrt(3 * c * Math.max(0, LSL - c) / 8), pts = []; for (let j = 0; j <= 12; j++) { const u = j / 12; pts.push(B.clone().lerp(E, u).add(V(0, -sag * 4 * u * (1 - u), 0))); }
    setRope(slingM[i], pts, .03, 0, .22, 10); thimb[i].position.copy(E); A.push(a); ends.push(E);
  }
  // camera
  const c = cam(t, st); let hit = 0; for (const [q, a] of tea ? THITS : HITS) { const x = tea ? st.s : t; if (x >= q) hit = Math.max(hit, a * Math.exp(-(x - q) * 9)); }
  const D = Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]), sh = hit * .0035 * D * (c[6] / 30);
  camera.position.set(c[0], c[1] + sh * Math.cos(t * 77), c[2] + sh * Math.sin(t * 90)); camera.lookAt(c[3], c[4] + sh * .6 * Math.sin(t * 83), c[5]); camera.setViewOffset(W, H, c[7], H / 2 - CY_, W, H); camera.fov = 2 * Math.atan(Math.tan(c[6] * Math.PI / 360) * H / FH) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const sp = clamp(D * 1.3, 6, 70), dx = c[0] - c[3], dz = c[2] - c[5], dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;      // the sun stands on the camera's side, so the faces you look at are lit
  bokeh.uniforms.focus.value = D; bokeh.uniforms.aperture.value = .008 / D; sun.position.set(c[3] + ux * 12 - uz * 10, c[4] + 26, c[5] + uz * 12 + ux * 10); sun.target.position.set(c[3], c[4], c[5]); rim.position.set(c[3] - ux * 20, c[4] + 14, c[5] - uz * 20); rim.target.position.copy(sun.target.position);
  sun.shadow.normalBias = sp * .0012; Object.assign(sun.shadow.camera, { left: -sp, right: sp, top: sp, bottom: -sp, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix(); ao.updateGtaoMaterial({ radius: clamp(D * .02, .05, .35) });
  composer.render(); S = { ...st, pin, h, D, A, ends, cg: poses.map(p => V(p.x, p.y, p.z)), c }; return S;
}
// ---------- overlay ----------
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const logo = new Image(); logo.src = 'brand/company-logo-transparent.png';
const font = (w, s) => { g.font = `${w} ${s}px Inter`; };
const px = v => { const p = v.clone().project(camera); return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H]; };
const alpha = (a, f) => { if (a <= .003) return; g.save(); g.globalAlpha *= clamp(a); f(); g.restore(); };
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

// ---------- engineering overlay of this film: scale bar, angle arc, live depth graph ----------
const pxm = v => Math.abs(px(v.clone().add(V(0, 1, 0)))[1] - px(v)[1]);                  // pixels per metre near v
const scaleBar = (L, label, x, y, a) => alpha(a, () => { line([[x, y], [x + L, y]], LN, 2.6); for (const u of [x, x + L]) line([[u, y - 9], [u, y + 9]], LN, 2.2); txt(label, x + L + 14, y, 25); });
const depthOf = tt => PC[0].R - stateAt(tt).poses[0].y;                                  // depth of the lowest point of the cutter head below ground
const graph = (t0, t1, t, a) => alpha(a, () => {
  const X0 = 120, X1 = 410, Y0 = 1040, Y1 = 1330, d0 = -2, d1 = 20, yy = d => Y0 + (d - d0) / (d1 - d0) * (Y1 - Y0);
  g.fillStyle = 'rgba(247,249,252,.84)'; g.fillRect(X0 - 80, Y0 - 108, X1 - X0 + 130, Y1 - Y0 + 140);
  for (const d of [0, 5, 10, 15, 20]) { line([[X0, yy(d)], [X1, yy(d)]], 'rgba(20,38,74,.2)', 1.5, d ? null : [9, 6]); txt(String(d), X0 - 14, yy(d), 25, LN, 500, 'right'); }
  line([[X0, Y0 - 16], [X0, Y1 + 6]]); line([[X0, yy(0)], [X1 + 14, yy(0)]], LN, 2); tip([X1 + 20, yy(0)], 0, 15); tip([X0, Y1 + 12], Math.PI / 2, 15);
  txt('depth d (m)', X0 - 66, Y0 - 76, 26, LN, 600); txt('time', X1 - 30, yy(0) - 22, 24, LN, 500, 'center');
  const e = Math.min(t, t1), pts = []; for (let i = 0; i <= 60; i++) { const tt = lerp(t0, e, i / 60); pts.push([X0 + (tt - t0) / (t1 - t0) * (X1 - X0), yy(clamp(depthOf(tt), d0, d1))]); }
  line(pts, FC, 4); const p = pts.at(-1); g.beginPath(); g.arc(p[0], p[1], 8, 0, TAU); g.fillStyle = FC; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
  txt('d = ' + Math.max(0, depthOf(t)).toFixed(1) + ' m', X1 + 40, Y0 - 76, 30, FC, 800, 'right'); });
// a label whose text ends (left of its part) or starts (right of it) at a fixed place, so it stays on plain sky, ground or soil
const to = (s, v, x, y, a, size = 32) => { const q = px(v); leader(s, v, x - q[0], y - q[1], a, size); };
const TITLE = T(1) - .3;
window.DUR = DUR;
window.render = t => {
  t = clamp(t, 0, DUR); const w = (a, b, f = .3) => env(t, a, b, f, .25), grow = (q, d = .5) => eo(seg(t, q - d, q)); draw(t); g.clearRect(0, 0, W, H);
  const { tea, s, gx, ring, A, cg } = S, hd = cg[0], fx = hd.x - 1.3, LM = 90;
  // opening: the launch cradle at the bottom of the shaft, where the head settles
  if (tea) to('launch cradle', V(-9.5, -17.05, 2.22), 300, 1250, env(s, 5.7, 7.5, .3, .25));
  if (!tea) {
    // 2: the shaft is dug; the cradle appears
    to('shaft', V(-11.9, -8, 0), 330, 1010, w(8.4, 10.5)); to('launch cradle', V(-9.5, -17.05, 2.22), 330, 1260, w(9.5, 10.6));
    // 3: the gantry crane
    to('gantry crane', V(gx - 5.5, LT + .7, SP + .76), 330, 430, w(12.3, 13.7));
    // 4, 5: the cutter head, its size, its weight. Vectors: 1 m per 300 kN
    { const a = w(15.0, 19.7), wa = w(16.9, 19.6), v0 = V(fx, hd.y, 0), v1 = v0.clone().add(V(0, -981 / 300, 0)), pm = pxm(v0);
      to('cutter head', V(hd.x - .8, hd.y + 2.3, 2.3), 780, 470, w(15.2, 17));
      dim('', V(fx, hd.y - 3.3, 0), V(fx, hd.y + 3.3, 0), 320, a); alpha(a, () => txt('Ø 6.6 m', px(v0)[0] + 338, 700, 34));
      alpha(wa, () => { vec(v0, v1, grow(17.75), LN, 6); }); to('W', v0.clone().add(V(0, -2.2, 0)), 800, 1215, w(17.9, 19.6), 38); scaleBar(pm * 1, '300 kN', LM, 1180, wa);
      calc(['W = m · g', '  = 100,000 kg × 9.81 m/s²', '  = 981 kN (100 t)'], WS, t, LM, 1222, null, 19.6, 34); assume('Example weight. Ideal: four slings share it equally.', w(16.7, 21.6), 1432); }
    // 6: four slings, one after the other, faster and faster; a small counter
    { const n = SLING.filter(q => t >= q).length; alpha(w(19.65, 21.7, .15), () => txt('slings ' + n + ' / 4', W / 2, 1290, 40, LN, 800, 'center')); }
    // 7: the sling force is larger than a quarter. Vectors: 1 m per 100 kN
    { const a = w(22.2, 25.1), B = V(gx, ring - RING, 0), k = eo(seg(t, TS[0] - .3, TS[0] + .4)), A2 = A[2];
      if (t > 22 && t < 26.5) {
        for (let i = 0; i < 4; i++) { const Ai = A[i], d = B.clone().sub(Ai).normalize(); alpha(a, () => { vec(Ai, Ai.clone().addScaledVector(d, 283.2 / 100), k, FC, 5); }); }
        alpha(a, () => { const p = px(A2.clone().addScaledVector(B.clone().sub(A2).normalize(), 2.95)); txt('T', p[0] + 24, p[1] - 6, 36, FC, 800); });
        const hz = V(gx - A2.x, 0, -A2.z).normalize(), at = u => A2.clone().addScaledVector(hz, 1.3 * Math.cos(u)).add(V(0, 1.3 * Math.sin(u), 0)); alpha(w(22.6, 25.1), () => { line([A2, A2.clone().addScaledVector(hz, 1.9)], LN, 2, [10, 6]); const pts = []; for (let i = 0; i <= 24; i++) pts.push(px(at(i / 24 * Math.PI / 3))); line(pts); const z = pts.length - 1; tip(pts[z], Math.atan2(pts[z][1] - pts[z - 1][1], pts[z][0] - pts[z - 1][0]), 16); tip(pts[0], Math.atan2(pts[0][1] - pts[1][1], pts[0][0] - pts[1][0]), 16); const m = px(at(Math.PI / 6)); txt('60°', m[0] - 70, m[1] + 6, 30, LN, 700, 'center'); });
        scaleBar(pxm(A2), '100 kN', LM, 1158, a);
        alpha(w(QS, 26.4), () => { const a0 = A2, a1 = a0.clone().add(V(0, 2.4525, 0)); line([a0, a1], LN, 3, [10, 6]); tip(px(a1), -Math.PI / 2, 18); const p = px(a1); txt('W / 4 = 981 / 4 = 245 kN', LM, 1222, 34, LN, 700); txt('245', p[0] + 20, p[1] - 4, 27, LN, 700); });
      }
      calc(['T = W / (4 sin 60°)', '  = 981 kN / 3.464', '  = 283 kN (28.9 t) each'], TS, t, LM, 1222, null, QS, 34);
      assume('Example weight and angle. Four slings may not share equally,', w(22.0, 28.8), 1400); assume('so real lifts are often rated on two legs.', w(22.0, 28.8), 1432); }
    // 8: lifted just clear; hook over the centre of gravity, the load level
    { const a = w(26.6, 28.9); centre([V(gx, ring, 0), V(hd.x, hd.y - 3.9, hd.z)], a); to('centre of gravity', V(fx, hd.y, hd.z), 430, 1265, a); to('just clear', V(fx, hd.y - 3.3, 0), 690, 1265, w(26.9, 28.9)); to('level', V(fx, hd.y, hd.z + 3.9), 905, 720, a, 30);
      alpha(a, () => { line([V(fx, hd.y, hd.z - 3.9), V(fx, hd.y, hd.z + 3.9)], LN, 2, [12, 7]); }); }
    // 9: over the shaft, then down: arrows, live depth graph
    { const a1 = w(29.5, 30.8), a2 = w(31.0, 31.75), p0 = V(hd.x + 2.2, hd.y, 0);
      alpha(a1, () => { const q0 = px(p0), q1 = px(p0.clone().add(V(5, 0, 0))); line([q0, q1], LN, 3.4); tip(q1, Math.atan2(q1[1] - q0[1], q1[0] - q0[0]), 24); });
      alpha(a2, () => { const b0 = V(hd.x, hd.y - 3.7, 0), q0 = px(b0), q1 = px(b0.clone().add(V(0, -5, 0))); line([q0, q1], LN, 3.4); tip(q1, Math.atan2(q1[1] - q0[1], q1[0] - q0[0]), 24); });
      graph(30.2, 32.9, t, w(30.75, 32.9)); }
    // 10: the shield joins the head; the bolts go in
    { const n = BOLT1.filter(q => t >= q).length; alpha(w(34.2, 35.7), () => txt('bolts ' + n + ' / 4', 44, 1120, 36, LN, 800)); to('bolted joint', V(-8.7, YAX + 3.4, 0), 300, 760, w(34.3, 35.7)); }
    // 11: the finished machine
    to('tunnel boring machine', V(-9.6, YAX + 1, 3), 440, 1090, w(38.6, 40.1), 31);
    { const n = BOLT2.filter(q => t >= q).length; alpha(w(37.7, 38.5), () => txt('bolts ' + n + ' / 4', 60, 1080, 36, LN, 800)); }
  }
  let dip = 0; for (const q of [CUT0, CUT1, CUT2, CUT3]) dip = Math.max(dip, 1 - Math.abs(t - q) / .14); alpha(dip, () => { g.fillStyle = '#f3f6f9'; g.fillRect(0, 0, W, H); });
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const lw = 141; alpha(.7, () => g.drawImage(logo, 64, 84, lw, lw * logo.height / logo.width));   // client: transparent PNG, top left, 70% opacity
  alpha(Math.max(1 - seg(t, TITLE - .35, TITLE), seg(t, DUR - .5, DUR - .15)), () => rich([['How do you get a giant ', 0], ['tunnel boring machine underground?', 1]], 370, 800, 70, 960));
  subs(t); alpha(seg(t, BRAND, BRAND + .4) * (1 - seg(t, DUR - 1.1, DUR - .6)), () => { rich([['Newton Crane Industries', 1]], 336, 800, 74, 1000); font(800, 66); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = '#fff'; g.shadowBlur = 18; g.fillStyle = INK; g.fillText('Engineering the Movement.', W / 2, 428); });
};
// ---------- sound events for mix.py ----------
const both = t => [{ type: 'land', t }, { type: 'clank', t }], hoist = (a, b) => [{ type: 'motor', kind: 'hoist', t: a, t1: b }, { type: 'pulley', t: a, t1: b }];
window.EV = [
  { type: 'music', t: 0, a: T(2) - .3, b: T(8), end: BRAND },
  ...hoist(.1, 7.4), ...both(7.0), { type: 'whoosh', t: CUT0 },
  { type: 'roll', t: 10.4, t1: 12.6 }, { type: 'roll', t: 13.5, t1: 15.3 }, ...hoist(13.5, 16), ...hoist(21.6, 22.6),
  { type: 'tick', t: 15.2 }, { type: 'tick', t: 16.7 },
  ...[WS, TS].flatMap(q => [{ type: 'tick', t: q[0] }, { type: 'tick', t: q[1] }, { type: 'button', t: q[2] }]), { type: 'tick', t: QS },
  ...SLING.flatMap(q => [{ type: 'clank', t: q }, { type: 'tick', t: q }]),
  { type: 'clank', t: LIFT }, ...hoist(LIFT, 27), ...hoist(28.9, 29.4), { type: 'roll', t: 29.4, t1: 30.3 }, ...hoist(30.2, CUT1),
  ...both(LAND[0]), { type: 'whoosh', t: CUT1 }, ...hoist(33.05, LAND[1]), ...both(LAND[1]),
  ...BOLT1.flatMap((q, i) => [{ type: 'tick', t: q }, ...(i === 3 ? [{ type: 'clank', t: q }] : [])]), { type: 'whoosh', t: CUT2 },
  ...hoist(35.9, LAND[2]), ...both(LAND[2]), ...BOLT2.flatMap((q, i) => [{ type: 'tick', t: q }, ...(i === 3 ? [{ type: 'clank', t: q }] : [])]),
  ...hoist(38.95, CUT3), { type: 'whoosh', t: CUT3 }, ...hoist(CUT3 + .1, DUR),
];
await logo.decode();
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
