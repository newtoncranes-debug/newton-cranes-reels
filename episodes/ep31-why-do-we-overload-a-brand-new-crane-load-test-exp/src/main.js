// Why do we overload a brand new crane? Episode 28 (load test). 1080x1920.
// Crane, materials and text style from Episode 26 (steel wheels). The picture is a pure function of t.
// Illustrative model: 5 t is the script's example; no test load value, speed or dimension is shown; the girder bend is exaggerated.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, lerp, seg, ss, eo, eio, back, env, track, TAU, mulberry } from './lib.js';
import { DUR, T, E, Tw, BRAND, GROUPS } from './timeline.js';

const W = 1080, H = 1920, FH = 1010, CY = 905;                    // shots are framed for a 1010 px high band centred at y 905; the scene fills the whole frame
const CAP = '#f80100';   // the red of the logo: box behind the spoken word
const HEAD = '#f2b21b', RED = '#ff4148', ACC = '#ff6b3d', BAD = '#ff5a4e', GOOD = '#42d683', INK = '#f1efe9', BOX = 'rgba(12,13,15,.78)';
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
camera.setViewOffset(W, H, 0, H / 2 - CY, W, H);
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
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5;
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
  load: mat('#565e67', .6, .5), shoe: paint('#8b949e'),
};
const add = (p, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (p, w, h, d, m, x, y, z) => add(p, new RoundedBoxGeometry(w, h, d, 2, Math.min(.014, Math.min(w, h, d) * .3)), m, x, y, z);   // softened edges catch the light
const tube = (p, pts, r, m, n = 40) => add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 10), m);
const bolt = (p, axis, x, y, z, r = .022) => add(p, new THREE.CylinderGeometry(r, r, .03, 6), M.dark, x, y, z).rotation.set(axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0);
const cyl = (p, r, len, m, axis, x, y, z, r2 = r) => { const o = add(p, new THREE.CylinderGeometry(r, r2, len, 40), m, x, y, z); if (axis === 'x') o.rotation.z = Math.PI / 2; if (axis === 'z') o.rotation.x = Math.PI / 2; return o; };
const group = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const extr = (s, d, bevel = 0) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 40 });
const hole = (x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, TAU, true); return p; };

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

await Promise.all([500, 600, 700, 800, 900].map(w => document.fonts.load(`${w} 40px Inter`)));

// ---------- factory ----------
const floorTex = canvasTex(1024, 1024, (g, w) => {               // concrete slabs with joints and light wear
  g.fillStyle = '#34373c'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 5000; i++) { const v = Math.random(); g.fillStyle = v > .5 ? 'rgba(255,255,255,.02)' : 'rgba(0,0,0,.02)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * w, 3 + Math.random() * 22, 2 + Math.random() * 9, Math.random() * 3, 0, TAU); g.fill(); }
  g.strokeStyle = '#222428'; g.lineWidth = 5; g.strokeRect(0, 0, w, w);
}); floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(24, 16);
const SP = 5, FL = -6.4, world = group(scene), bridge = group(world);
{
  const wallPost = mat('#1d2024', .1, .8);
  const f = add(world, new THREE.PlaneGeometry(120, 80), mat('#ffffff', 0, .85, { map: floorTex }), 0, FL, 0); f.rotation.x = -Math.PI / 2; f.castShadow = false;
  for (const s of [-1, 1]) {
    for (let x = -27.5; x <= 28; x += 5) if (s < 0) box(world, .34, 16, .34, wallPost, x, FL + 8, s * (SP + 1.4));
    box(world, 60, .01, .14, mat('#9a7216', 0, .8), 0, FL + .006, s * 3.9).castShadow = false;
  }
  const win = mat('#141b22', .1, .6, { emissive: '#5f7f9c', emissiveIntensity: .07 }), wall = mat('#17191c', 0, .95);
  box(world, 70, 24, .1, wall, 0, FL + 12, -9).castShadow = false;
  for (let x = -34; x <= 34; x += .5) box(world, .05, 24, .05, wall, x, FL + 12, -8.93).castShadow = false;            // sheeting ribs
  for (let x = -30; x <= 30; x += 5) { box(world, 3.6, 2.2, .08, win, x, 4.4, -8.9).castShadow = false; for (const k of [-.6, .6]) box(world, .06, 2.2, .1, M.grey, x + k, 4.4, -8.87).castShadow = false; box(world, 3.7, .08, .12, M.grey, x, 3.28, -8.87).castShadow = false; }
  for (const [x, z] of [[-7.4, -4.6], [-8.8, -4.4], [-9.4, 4.7]]) for (let i = 0; i < 4; i++) box(world, 1.2, .2, 1.1, i % 2 ? mat('#5a4932', 0, .9) : mat('#4d3e2a', 0, .9), x, FL + .11 + i * .215, z);
}

const spins = [], drives = [], gird = group(bridge);
for (const s of [-1, 1]) {
  const t = group(bridge, 0, 0, s * SP), out = s;                  // end carriage; the outer side is cut away at both ends so the wheels show
  box(t, 4.5, .06, .52, M.yellow, 0, 1.03, 0); box(t, 4.5, .6, .05, M.yellow, 0, .72, -out * .235);
  box(t, 2.0, .6, .05, M.yellow, -.15, .72, out * .235); box(t, 2.0, .05, .5, M.yellow, -.15, .42, 0);
  for (const e of [-1, 1]) { box(t, .05, .6, .5, M.yellow, e * 2.24, .72, 0); cyl(t, .15, .03, M.dark, 'x', e * 2.28, .75, 0); cyl(t, .1, .2, M.black, 'x', e * 2.38, .75, 0, .12); for (const a of [-.75, .75]) for (const y of [.5, .95]) bolt(t, 'z', a * 1.12 - .15, y, out * .27); }
  for (const x of [-1.6, 1.6]) { spins.push(wheel(t, x, R, 0)); cyl(t, .05, .62, M.dark, 'z', x, R, 0); }
  for (const x of [-.75, .75]) { box(t, .62, .05, .56, M.yellow, x, 1.08, 0); for (const a of [-.26, .26]) for (const b of [-.2, 0, .2]) bolt(t, 'y', x + a, 1.12, b); }   // bolted girder seats
  drives.push(drive(t, 1.6, R, 0, s));
}
const brand = canvasTex(2048, 200, () => {});
const GB = 1.1, GT = 2.02, GM = (GB + GT) / 2;                    // girder bottom and top
// long girder parts carry segments along the span, so the girder can bend
const lbox = (w, h, d, m, x, y, z) => add(gird, new THREE.BoxGeometry(w, h, d, 1, 1, 60), m, x, y, z);
const lrod = (r, len, m, x, y, z) => { const o = add(gird, new THREE.CylinderGeometry(r, r, len, 12, 60), m, x, y, z); o.rotation.x = Math.PI / 2; return o; };
for (const x of [-.75, .75]) {                                    // welded box girders: two web plates, overhanging flanges, stiffener seams, trolley rail on clips
  const o = Math.sign(x);
  for (const q of [-1, 1]) lbox(.025, GT - GB - .06, 9.9, M.yellow, x + q * .15, GM, 0);
  for (const y of [GB, GT]) { lbox(.44, .04, 9.9, M.yellow, x, y, 0); for (const q of [-1, 1]) lrod(.014, 9.8, M.yellow, x + q * .166, y + (y < GM ? .024 : -.024), 0); }
  for (const e of [-1, 1]) box(gird, .42, GT - GB, .03, M.yellow, x, GM, e * 4.96);
  for (const z of [-4.55, -3.95, 3.95, 4.55]) for (const q of [-1, 1]) box(gird, .05, GT - GB - .08, .02, M.yellow, x + q * .175, GM, z);
  lbox(.12, .02, 9.7, M.rail, x, GT + .03, 0); lbox(.035, .07, 9.7, M.rail, x, GT + .06, 0); lbox(.075, .035, 9.7, M.rail, x, GT + .105, 0);
  for (let z = -4.6; z <= 4.61; z += .46) for (const q of [-1, 1]) { box(gird, .07, .035, .07, M.dark, x + q * .085, GT + .04, z); bolt(gird, 'y', x + q * .1, GT + .07, z, .014); }
  for (const e of [-1, 1]) { box(gird, .2, .22, .04, M.dark, x, GT + .13, e * 4.75); cyl(gird, .05, .1, M.black, 'z', x, GT + .18, e * 4.68); }     // trolley end stops
  if (o > 0) { const b = add(gird, new THREE.PlaneGeometry(4.7, .46, 60, 1), mat('#ffffff', 0, .6, { map: brand, transparent: true }), x + .166, GM, -1.45); b.rotation.y = Math.PI / 2; b.castShadow = false; }
}
{ // service walkway with handrail on the far girder, and the festoon cable feeding the trolley
  const wx = -1.3; lbox(.62, .03, 9.6, M.grey, wx, GT - .12, 0);
  for (let z = -4.5; z <= 4.51; z += 1.5) { box(gird, .04, .98, .04, M.yellow, wx - .29, GT + .36, z); const b = box(gird, .7, .04, .04, M.yellow, wx + .02, GT - .32, z); b.rotation.z = -.5; }
  for (const y of [.42, .84]) lrod(.02, 9.1, M.yellow, wx - .29, GT + y, 0); lbox(.015, .1, 9.1, M.yellow, wx - .29, GT - .05, 0);
  for (let i = 0; i < 9; i++) { const z = -4.4 + i * .5, fx = -.97; box(gird, .05, .06, .08, M.dark, fx, GB + .3, z); tube(gird, [V(fx, GB + .27, z), V(fx, GB - .12, z + .12), V(fx, GB - .2, z + .25), V(fx, GB - .12, z + .38), V(fx, GB + .27, z + .5)], .02, M.black, 20); }
  lrod(.02, 9.4, M.steel, -.97, GB + .34, 0);
}
{ // rated load plate on the near girder: 5 t is the script's example
  const tex = canvasTex(512, 280, (g, w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#17181a'; g.lineWidth = 22; g.strokeRect(16, 16, w - 32, h - 32); g.fillStyle = '#17181a'; g.font = '900 200px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('5 t', w / 2, h / 2 + 10); });
  box(gird, .05, .86, 1.5, M.dark, .975, GM, 2.25);
  const p = add(gird, new THREE.PlaneGeometry(1.42, .78, 20, 1), mat('#ffffff', 0, .6, { map: tex }), 1.003, GM, 2.25); p.rotation.y = Math.PI / 2; p.castShadow = false;
  for (const z of [1.56, 2.94]) for (const y of [GM - .36, GM + .36]) bolt(gird, 'x', 1.01, y, z, .02);
}
// every girder mesh is baked into girder space, so its vertices can follow the deflection curve
const bent = gird.children.map(o => { o.updateMatrix(); o.geometry.applyMatrix4(o.matrix); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.frustumCulled = false; return [o.geometry.attributes.position, o.geometry.attributes.position.array.slice()]; });
const SPAN = 2 * SP;
const shape = (z, zl) => {                                         // simply supported beam with one point load at zl; 1 = midspan sag under a central load
  let x = clamp(z + SP, 0, SPAN), a = zl + SP; if (x > a) { x = SPAN - x; a = SPAN - a; } const b = SPAN - a; return 8 * b * x * (SPAN * SPAN - b * b - x * x) / SPAN ** 4;
};
let bentKey = '';
function bend(amp, zl) {
  const key = amp.toFixed(4) + ' ' + zl.toFixed(4); if (key === bentKey) return; bentKey = key;
  for (const [p, o] of bent) { for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = o[i * 3 + 1] - amp * shape(o[i * 3 + 2], zl); p.needsUpdate = true; }
}
function worker(x, z) {
  const g = new THREE.Group(); g.position.set(x, FL, z); world.add(g);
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

// ---------- runway: two rails on beams, ending at x = ±RE, on columns ----------
const RE = 9, cols = group(world, 0, FL, 0);
for (const s of [-1, 1]) {
  rail(group(world), RE * 2, 0, 0, s * SP);
  for (const x of [-7.9, -2.7, 2.7, 7.9]) { box(cols, .34, -FL - .82, .4, M.pale, x, (-FL - .82) / 2, s * SP); box(cols, .8, .08, .8, M.grey, x, .04, s * SP); }
}
// ---------- trolley (frame on four wheels) and hoist (motor → gearbox → grooved drum) ----------
const trol = group(bridge, 0, GT + .12, 0), frm = group(trol), hst = group(trol), dr = group(hst, 0, .78, 0), tw = [];
{
  const f = frm, c = hst, y0 = .78;
  for (const z of [-.72, .72]) { box(f, 1.9, .2, .12, M.yellow, 0, .24, z); box(f, 1.9, .03, .2, M.yellow, 0, .35, z); }
  for (const x of [-.55, .5]) box(f, .12, .18, 1.4, M.yellow, x, .24, 0);
  for (const x of [-.75, .75]) for (const z of [-.5, .5]) { const w = group(f, x, .13, z); tw.push(w); cyl(w, .13, .09, M.steel, 'x', 0, 0, 0); for (const q of [-1, 1]) cyl(w, .16, .02, M.steel, 'x', q * .055, 0, 0); box(w, .1, .03, .24, M.orange, 0, 0, 0); box(f, .24, .16, .3, M.dark, x, .24, z); }
  const pts = []; for (let i = 0; i <= 240; i++) { const u = i / 240; pts.push(new THREE.Vector2(.25 + .012 * Math.abs(Math.sin(u * 30 * Math.PI)), -.5 + u)); }
  add(dr, new THREE.LatheGeometry(pts, 56), M.steel, .1, 0, 0).rotation.z = Math.PI / 2;
  const hx = []; for (let k = 0; k <= 330; k++) { const u = k / 330, a = u * 11 * TAU; hx.push(V(-.36 + u * .4, .275 * Math.cos(a), .275 * Math.sin(a))); } tube(dr, hx, .016, M.rope, 900);
  for (const x of [-.42, .62]) { cyl(dr, .33, .04, M.dark, 'x', x, 0, 0); for (let i = 0; i < 8; i++) bolt(dr, 'x', x + .03, Math.cos(i * TAU / 8) * .16, Math.sin(i * TAU / 8) * .16, .018); box(dr, .05, .14, .07, M.orange, x + .005, .24, 0); }
  const br = new THREE.Shape(); br.moveTo(-.26, 0); br.lineTo(.26, 0); br.lineTo(.12, .5); br.absarc(0, .5, .12, 0, Math.PI); br.closePath(); add(c, extr(br, .07, .008), M.yellow, .7, y0 - .5, 0).rotation.y = Math.PI / 2; cyl(c, .06, .14, M.dark, 'x', .74, y0, 0);
  box(c, 1.5, .07, .16, M.yellow, 0, .32, .3); box(c, 1.5, .07, .16, M.yellow, 0, .32, -.3);
  const gx = -.72; box(c, .34, .62, .62, M.gearbox, gx, y0 - .06, 0); box(c, .4, .04, .68, M.gearbox, gx, y0 - .04, 0); box(c, .42, .05, .72, M.gearbox, gx, y0 - .36, 0); cyl(c, .13, .05, M.dark, 'x', gx - .19, y0, 0);
  for (const y of [-.25, .16]) for (const z of [-.24, 0, .24]) bolt(c, 'x', gx - .18, y0 + y, z, .02);
  const mz = .72, my = y0 + .08; cyl(c, .19, .62, M.motor, 'z', gx, my, mz); cyl(c, .23, .05, M.motor, 'z', gx, my, .36); cyl(c, .21, .13, M.dark, 'z', gx, my, mz + .37); box(c, .2, .1, .2, M.motor, gx, my + .24, mz);
  for (let i = 0; i < 20; i++) { const b = box(c, .045, .012, .52, M.motor, gx + Math.cos(i * TAU / 20) * .205, my + Math.sin(i * TAU / 20) * .205, mz); b.rotation.z = i * TAU / 20; }
}
const fan = group(hst, -.72, .86, 1.165); for (let i = 0; i < 6; i++) { const b = box(fan, .14, .03, .01, M.white, Math.cos(i * TAU / 6) * .09, Math.sin(i * TAU / 6) * .09, 0); b.rotation.z = i * TAU / 6; }
// ---------- hoist brake: drum on the motor shaft, two lined shoes on arms pulled shut by a spring ----------
const brk = group(hst, -.72, .86, -.5), bdrum = group(brk), jaws = [];
{
  cyl(brk, .06, .24, M.steel, 'z', 0, 0, .1); cyl(bdrum, .22, .15, M.steel, 'z', 0, 0, 0); cyl(bdrum, .165, .02, M.web, 'z', 0, 0, -.08); cyl(bdrum, .07, .05, M.dark, 'z', 0, 0, -.1);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; bolt(bdrum, 'z', Math.cos(a) * .115, Math.sin(a) * .115, -.095, .016); }
  box(bdrum, .045, .13, .02, M.orange, 0, .15, -.095);
  const sector = (r0, r1, a0, a1) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, a0, a1); s.absarc(0, 0, r0, a1, a0, true); return s; };
  for (const q of [-1, 1]) {
    const j = group(brk), c = q > 0 ? 0 : Math.PI; jaws.push([j, q]);
    add(j, extr(sector(.224, .252, c - .7, c + .7), .14, .004), M.black, 0, 0, -.07); add(j, extr(sector(.254, .3, c - .75, c + .75), .13, .006), M.shoe, 0, 0, -.065);
    box(j, .07, .72, .06, M.yellow, q * .335, -.01, -.02); for (const y of [-.34, 0, .32]) bolt(j, 'z', q * .335, y, -.06, .024);
  }
  cyl(brk, .018, .86, M.steel, 'x', 0, .34, -.02); const sp = []; for (let i = 0; i <= 200; i++) { const a = i / 200 * 9 * TAU; sp.push(V(-.2 + i / 200 * .4, .34 + .05 * Math.cos(a), -.02 + .05 * Math.sin(a))); } tube(brk, sp, .012, M.orange, 400);
  for (const x of [-.4, .4]) cyl(brk, .04, .07, M.dark, 'x', x, .34, -.02);
  box(brk, .84, .08, .2, M.dark, 0, -.39, 0); box(brk, .3, .12, .3, M.dark, 0, -.45, .15);
}
// ---------- hook block, ropes, slings ----------
const hang = group(bridge), slings = group(hang), ropes = [];
for (const x of [-.13, .13]) for (const z of [-.17, .17]) ropes.push(cyl(bridge, .017, 1, M.rope, 'y', x, 0, z));
{
  const hb = group(hang, 0, .42, 0), sp = new THREE.Shape(); sp.moveTo(-.2, .22); sp.lineTo(.2, .22); sp.lineTo(.26, .1); sp.lineTo(.2, -.26); sp.lineTo(-.2, -.26); sp.lineTo(-.26, .1); sp.closePath();
  for (const x of [-.21, .17]) add(hb, extr(sp, .03, .006), M.yellow, x, 0, 0).rotation.y = Math.PI / 2;
  for (const x of [-.09, .09]) { cyl(hb, .2, .05, M.steel, 'x', x, .04, 0); for (const q of [-1, 1]) cyl(hb, .225, .015, M.steel, 'x', x + q * .032, .04, 0); }
  cyl(hb, .05, .5, M.dark, 'x', 0, .04, 0); box(hb, .4, .14, .2, M.dark, 0, -.24, 0); for (const x of [-.225, .225]) for (const y of [-.12, -.2]) box(hb, .012, .035, .36, M.black, x, y, 0).rotation.x = .5;
  cyl(hb, .055, .16, M.steel, 'y', 0, -.36, 0);
  tube(hb, [[0, -.42], [0, -.5], [.09, -.57], [.17, -.68], [.15, -.82], [.02, -.9], [-.12, -.85], [-.18, -.73], [-.17, -.66]].map(a => V(a[0], a[1], 0)), .052, M.steel, 60); add(hb, new THREE.SphereGeometry(.052, 16, 12), M.steel, -.17, -.66, 0); box(hb, .025, .22, .05, M.orange, -.085, -.59, 0).rotation.z = -.85;
  for (const x of [-1, 1]) for (const z of [-1, 1]) tube(slings, [V(0, -.42, 0), V(x * .9, -1.5, z * .7)], .024, M.dark, 4);
}
// ---------- loads (each stands on y 0 of its group) ----------
const stencil = (txt, col, size = 250) => mat('#ffffff', 0, .8, { transparent: true, map: canvasTex(512, 384, (g, w, h) => { g.fillStyle = col; g.font = `900 ${size}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 10); }) });
const face = (p, m, w, h, x, y, z, ry = 0) => { const o = add(p, new THREE.PlaneGeometry(w, h), m, x, y, z); o.rotation.y = ry; o.castShadow = false; return o; };
const crate = group(world), CR = 2.0;
{
  const wood = [paint('#b98a4e', { clearcoat: 0, roughness: .85 }), paint('#a87a42', { clearcoat: 0, roughness: .85 }), paint('#c49658', { clearcoat: 0, roughness: .85 })], fr = paint('#8a6232', { clearcoat: 0, roughness: .85 });
  for (let i = 0; i < 7; i++) box(crate, 2.4, .235, 2.0, wood[i % 3], 0, .28 + i * .245, 0);
  for (const y of [.2, CR - .08]) { for (const z of [-1, 1]) box(crate, 2.56, .18, .08, fr, 0, y, z * 1.03); for (const x of [-1, 1]) box(crate, .08, .18, 2.1, fr, x * 1.24, y, 0); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { box(crate, .2, CR - .1, .08, fr, x * 1.15, CR / 2 + .05, z * 1.03); box(crate, .08, CR - .1, .2, fr, x * 1.24, CR / 2 + .05, z * .93); }
  for (const x of [-.8, 0, .8]) box(crate, .22, .12, 2.0, fr, x, .06, 0);
  const m = stencil('5 t', '#1b1712'); face(crate, m, 1.9, 1.42, 0, 1.06, 1.012); face(crate, m, 1.7, 1.27, 1.29, 1.06, 0, Math.PI / 2);
}
// ---------- test weight carrier: base frame, four tie rods, top spreader frame; six blocks are added one by one ----------
const carrier = group(world), slingsT = group(hang), blocks = [], TH = 3.8;   // TH: hang point above the underside of the carrier
for (const x of [-.55, 0, .55]) box(carrier, .2, .1, 2.8, M.dark, x, .05, 0);
box(carrier, 1.95, .1, 2.86, M.yellow, 0, .16, 0);
for (const x of [-.9, .9]) for (const z of [-1.35, 1.35]) { box(carrier, .16, .1, .16, M.dark, x, .25, z); cyl(carrier, .032, 2.34, M.steel, 'y', x, 1.43, z); add(carrier, new THREE.TorusGeometry(.07, .022, 10, 24), M.steel, x, 2.69, z).rotation.y = Math.PI / 2; bolt(carrier, 'x', x * 1.09, .16, z * .93, .03); }
for (const z of [-1.35, 1.35]) box(carrier, 1.96, .12, .12, M.yellow, 0, 2.58, z);
for (const x of [-.9, .9]) box(carrier, .12, .12, 2.7, M.yellow, x, 2.58, 0);
for (let i = 0; i < 6; i++) {
  const b = group(carrier, 0, 0, i % 2 ? -.575 : .575), y = .46 + Math.floor(i / 2) * .5; blocks.push([b, y]);
  box(b, 1.5, .47, 1.1, i % 2 ? M.load : M.web, 0, 0, 0);
  for (const x of [-.45, .45]) add(b, new THREE.TorusGeometry(.07, .02, 8, 20, Math.PI), M.steel, x, .235, 0);
  for (const z of [-.45, .45]) for (const k of [-.15, .15]) bolt(b, 'x', .76, k, z, .024);
  face(b, stencil('TEST', '#ffffff', 170), .62, .46, .755, 0, 0, Math.PI / 2);
}
for (const x of [-1, 1]) for (const z of [-1, 1]) tube(slingsT, [V(0, -.42, 0), V(x * .9, -1.14, z * 1.35)], .024, M.orange, 4);
// ---------- barrier round the test area, and the inspector outside it ----------
const fence = group(world, 0, FL, 0), BX = 2.9, BF = 6, BZ = 3.4;   // BF: the near side stands further out, clear of the floor gap
{
  const red = paint('#c8231c'), wht = paint('#e8e6e0');
  const post = (x, z) => { cyl(fence, .2, .07, M.black, 'y', x, .035, z); cyl(fence, .045, .95, M.yellow, 'y', x, .52, z); for (const y of [.42, .72]) cyl(fence, .048, .12, M.black, 'y', x, y, z); add(fence, new THREE.SphereGeometry(.065, 16, 12), M.yellow, x, 1.02, z); };
  const chain = (a, b) => { const n = 12, at = u => a.clone().lerp(b, u).add(V(0, -.6 * u * (1 - u), 0)); for (let i = 0; i < n; i++) tube(fence, [at(i / n), at((i + .5) / n), at((i + 1) / n)], .028, i % 2 ? wht : red, 6); };
  const pts = [[-BX, -BZ], [-BX, 0], [-BX, BZ], [1.5, BZ], [BF, BZ], [BF, 0], [BF, -BZ], [1.5, -BZ]];
  pts.forEach(([x, z], i) => { post(x, z); const [u, w] = pts[(i + 1) % pts.length]; chain(V(x, .95, z), V(u, .95, w)); });
}
const man = worker(1.4, -4.35); man.rotation.y = .95;
{ const c = group(man, 0, 1.12, .34); c.rotation.x = -.5; box(c, .34, .44, .025, M.dark, 0, 0, 0); box(c, .29, .37, .008, M.white, 0, -.02, .017); box(c, .12, .05, .03, M.steel, 0, .2, .012); }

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
    for (const [s, r] of l) { g.fillStyle = r ? HEAD : INK; g.fillText(s, cx, y + (i - (lines.length - 1) / 2) * lh); cx += g.measureText(s).width; }
  });
}
// leader label: ringed dot on the part, red line with one bend, white name plate
function label(txt, v, dx, dy, a) {
  alpha(a, () => {
    const [x, y] = px(v), k = eo(a), lx = clamp(x + dx, 130, W - 130), ly = y + dy, bx = lerp(x, lx, .55);
    g.lineJoin = 'round'; for (const [c, w] of [['rgba(255,255,255,.9)', 9], [ACC, 5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(lerp(x, bx, k), lerp(y, ly, k)); g.lineTo(lerp(x, lx, k), lerp(y, ly, k)); g.stroke(); }
    g.beginPath(); g.arc(x, y, 11, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(x, y, 7.5, 0, TAU); g.fillStyle = ACC; g.fill();
    plate(txt, lx, ly);
  });
}
function plate(txt, x, y, s = 34, bg = BOX, ink = INK) {              // dark tag with an orange underline, as in the earlier episodes
  font(700, s); g.letterSpacing = '1px'; const w = g.measureText(txt).width + 40, h = s + 24; x = clamp(x, w / 2 + 24, W - w / 2 - 24);
  g.save(); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 10); g.clip(); g.fillStyle = bg; g.fillRect(x - w / 2, y - h / 2, w, h); if (bg === BOX) { g.fillStyle = ACC; g.fillRect(x - w / 2, y + h / 2 - 5, w, 5); } g.restore();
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
function spinArc(v, r, a, col = ACC) {                            // clockwise arrow over a wheel
  alpha(a, () => {
    const [x, y] = px(v), rr = Math.abs(px(v.clone().add(V(0, r, 0)))[1] - y);
    const s = Math.PI + .35, e = TAU - .4; g.lineCap = 'round'; for (const [c, w] of [['#fff', 17], [col, 9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, rr, s, e); g.stroke(); }
    g.translate(x + Math.cos(e) * rr, y + Math.sin(e) * rr); g.rotate(e + Math.PI / 2); g.fillStyle = col; g.beginPath(); g.moveTo(26, 0); g.lineTo(-6, -19); g.lineTo(-6, 19); g.fill();
  });
}
const note = (txt, a = 1, y = 1400) => alpha(a, () => { font(500, 27); const w = g.measureText(txt).width + 36; g.fillStyle = 'rgba(12,13,15,.55)'; g.beginPath(); g.roundRect(W / 2 - w / 2, y - 22, w, 44, 22); g.fill(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, y + 1); });

// word-by-word subtitles of the earlier episodes: words pop in as spoken, the spoken word sits on a box in the logo red
function subs(t) {
  const G = GROUPS.find(c => t >= c.t0 && t < c.t1); if (!G) return;
  font(700, 56); g.textBaseline = 'alphabetic'; const sp = g.measureText(' ').width + 4, lines = [[]]; let lw = 0;
  for (const w of G.words) { const ww = g.measureText(w.w).width; if (lines.at(-1).length && lw + sp + ww > 920) { lines.push([]); lw = 0; } lw += (lines.at(-1).length ? sp : 0) + ww; lines.at(-1).push({ ...w, ww }); }
  const base = 1585 - (lines.length - 1) * 76, mid = (base - 64 + 1585 + 34) / 2, hh = (1585 + 34 - base + 64) / 2 + 60, fade = 1 - seg(t, G.t1 - .14, G.t1), gr = g.createLinearGradient(0, mid - hh, 0, mid + hh);
  gr.addColorStop(0, 'rgba(8,9,11,0)'); gr.addColorStop(.3, 'rgba(8,9,11,.45)'); gr.addColorStop(.7, 'rgba(8,9,11,.45)'); gr.addColorStop(1, 'rgba(8,9,11,0)');
  alpha(fade * seg(t, G.t0, G.t0 + .15), () => { g.fillStyle = gr; g.fillRect(0, mid - hh, W, hh * 2); });
  lines.forEach((L, li) => {
    let x = W / 2 - L.reduce((q, w, i) => q + w.ww + (i ? sp : 0), 0) / 2;
    for (const w of L) {
      const nx = G.words[G.words.findIndex(o => o.s === w.s) + 1], act = t < (nx ? nx.s : w.e + .35);
      alpha(fade * seg(t, w.s - .03, w.s + .07), () => {
        const pop = 1 + .12 * (1 - eo(seg(t, w.s - .03, w.s + .15))); g.translate(x + w.ww / 2, base + li * 76 - 18); g.scale(pop, pop);
        if (act) { g.fillStyle = CAP; g.beginPath(); g.roundRect(-w.ww / 2 - 12, -40, w.ww + 24, 64, 12); g.fill(); g.fillStyle = '#fff'; } else { g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = INK; }
        g.textAlign = 'center'; g.fillText(w.w, 0, 18);
      });
      x += w.ww + sp;
    }
  });
}

// ---------- times ----------
const C1 = T(1) - .25, C5 = T(5) - .25, C6 = T(6) - .3, C7 = T(7) - .25, C8 = T(8) - .4;   // short dark dips between set-ups
const CUTS = [C1, C5, C6, C7, C8];
const ADD = [0, 1, 2, 3, 4, 5].map(i => T(2) + .25 + i * .39);      // each test weight seats
const LIFT = Tw(3, 'lift'), BEND = Tw(4, 'bends'), MEAS = Tw(4, 'measured') - .5, HOLD = Tw(5, 'hold'), SLIP = Tw(5, 'without'),
  GO = T(6) + .1, OFF = Tw(7, 'load') - .2, BACK = Tw(7, 'girder') - .5, NEVER = Tw(8, 'never'), TRUST = Tw(9, 'trust');
const move = (t, a, b) => ss(seg(t, a, b));
const AMP = .6;                                                     // drawn bend, far larger than real
// ---------- camera [camera xyz, target xyz, fov]: one continuous move between cuts ----------
const V0 = [14.2, .7, 3.7, 0, -.25, 0, 34], V0b = [13.4, .6, 3.2, 0, -.3, 0, 34], STACK = [11.2, -2.9, 3.2, 0, -4.35, 0, 32], LOW = [10.4, -4.6, 2.6, 0, -5.05, 0, 32],
  GIRD = [16.2, 1.0, 1.6, 0, .25, 0, 36], BRK = [1.0, 2.9, -4.1, -.72, 2.25, -.5, 30], BRK2 = [.7, 2.8, -3.8, -.72, 2.25, -.5, 30], END = [17.5, 1.4, 5.8, 0, -.9, 0, 36];
const CAMS = [
  [0, track([[0, V0], [C1, V0b]])],
  [C1, track([[C1, [17.6, 1.4, 3.2, 0, -1.9, -.6, 37]], [T(2) - .5, [16.8, 1.2, 3.0, 0, -1.9, -.6, 37]], [T(2) + .3, STACK], [E(2) + .3, STACK], [LIFT + .2, LOW], [E(3) + .15, LOW], [T(4) + .35, GIRD], [C5, GIRD]])],
  [C5, track([[C5, BRK], [C6, BRK2]])],
  [C6, track([[C6, [14.0, 7.6, 4.6, 0, -1.9, .3, 38]], [C7, [13.4, 7.8, 5.4, 0, -1.9, .4, 38]]])],
  [C7, track([[C7, [17.2, 1.0, 2.4, 0, -1.7, 0, 37]], [BACK - .2, [17.0, 1.0, 2.4, 0, -1.7, 0, 37]], [BACK + .8, [16.6, 1.0, 1.8, 0, -.2, 0, 36]], [C8, GIRD]])],
  [C8, track([[C8, [17, 1.0, 5.4, 0, -1.4, 0, 36]], [T(8) + 1.4, [16, .9, 4.8, 0, -.9, 0, 35]], [T(9) - .1, [15.6, .8, 4.5, 0, -.8, 0, 35]], [T(9) + .8, V0], [BRAND - .2, V0], [BRAND + 1.4, END], [DUR, [18.2, 1.6, 6.4, 0, -.9, 0, 36]]])],
];

const TITLE = T(1) - .25;                                         // the question leaves here, for good
function frame(t) {
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const lw = 141; alpha(.7, () => g.drawImage(logo, 64, 84, lw, lw * logo.height / logo.width));   // client: transparent PNG, top left, 70% opacity
  alpha(1 - seg(t, TITLE - .3, TITLE), () => { rich([['Why do we overload']], 320, 800, 74, 1000); rich([['a brand new crane?', 1]], 414, 800, 86, 1000); });
  alpha(env(t, T(1) - .1, T(1, 5) - .05, .2, .25), () => { rich([['Episode 28:']], 320, 800, 70, 1000); rich([['Crane Load Test', 1]], 414, 800, 88, 1000); });
  subs(t);
  alpha(seg(t, BRAND, BRAND + .4), () => { rich([['Newton Crane Industries', 1]], 336, 800, 74, 1000); font(800, 66); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 18; g.fillStyle = INK; g.fillText('Engineering the Movement.', W / 2, 1560); });
}
const cross = ([x, y], r, a) => alpha(a, () => { g.lineCap = 'round'; for (const [c, w] of [['#fff', 24], [BAD, 14]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); } });
const tick = ([x, y], r, a) => alpha(a, () => { const k = back(clamp(a), 1.6); g.translate(x, y); g.scale(k, k); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = GOOD; g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = r * .22; g.beginPath(); g.moveTo(-r * .48, 0); g.lineTo(-r * .12, r * .38); g.lineTo(r * .5, -r * .34); g.stroke(); });
const dashed = (pts, col, w, a, t = 0) => alpha(a, () => { g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.map(px).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.setLineDash([24, 16]); g.lineDashOffset = -t * 20; g.strokeStyle = 'rgba(12,13,15,.8)'; g.lineWidth = w + 6; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.setLineDash([]); });
const to = (a, b, w, k, col) => { const p = px(a), q = px(b); arrow(p, [lerp(p[0], q[0], k), lerp(p[1], q[1], k)], w, k, col); };

// ---------- render(t) ----------
const HF = FL + TH, HC = FL + CR + 1.5, HO = -.45;                  // hang height: carrier on the floor, crate on the floor, load raised for the hero view
window.DUR = DUR;
window.render = t => {
  t = clamp(t, 0, DUR); const part = CAMS.findLastIndex(c => t >= c[0]), c = CAMS[part][1](t);
  const first = t < C1, work = t >= C8, test = !work;
  // bridge along the runway, trolley along the girder, hook height, drawn bend
  let x = 0, z = 0, h, amp = 0;
  if (first) h = HO;
  else if (t < C5) { h = HF + .5 * move(t, LIFT, E(3)); amp = AMP * move(t, BEND - .2, BEND + .8); }
  else if (t < C6) { h = HF + .5 + .2 * (1 - seg(t, C5, HOLD + .1)); amp = AMP; }
  else if (t < C7) { h = HF + .5; amp = AMP; x = 1.3 * move(t, GO, C7); z = 1.4 * move(t, GO + .7, C7); }
  else if (test) { h = HF + .5 * (1 - move(t, OFF, OFF + 1.2)); h = lerp(h, HF + 1.9, move(t, E(7) + .05, E(7) + .8)); amp = AMP * (1 - move(t, BACK, BACK + 1.2)); }
  else { h = lerp(HC, HO, move(t, T(8) - .1, E(8))); x = 1.6 * move(t, BRAND, DUR + .3); }
  const sag = amp * shape(z, z);
  bend(amp, z);
  // poses
  bridge.position.x = x; spins.forEach(w => { w.rotation.z = -x / R; }); drives.forEach(d => d.turn(-x / R));
  trol.position.set(0, GT + .12 - sag, z); tw.forEach(w => { w.rotation.x = z / .13; });
  const top = GT + .85 - sag; hang.position.set(0, h, z); ropes.forEach((r, i) => { r.scale.y = top - h - .45; r.position.y = (top + h + .45) / 2; r.position.z = z + (i % 2 ? .17 : -.17); });
  dr.rotation.x = -h * 3.4; fan.rotation.z = -h * 22;
  bdrum.rotation.z = (h - HF - .5) * 40; const shut = t < C5 || work ? 0 : t < C6 ? eo(seg(t, HOLD - .1, HOLD + .15)) : 1; jaws.forEach(([j, q]) => { j.position.x = q * .05 * (1 - shut); });
  // loads
  const hooked = test && t < E(7) + .05;
  carrier.visible = test; fence.visible = man.visible = test && !first;
  slingsT.visible = hooked; slings.visible = work; crate.visible = work;
  crate.position.set(x, h - 1.5 - CR, z);
  const cy = test && !hooked ? FL : h - TH;                          // once unhooked the carrier stays on the floor
  carrier.position.set(x, cy, z);
  blocks.forEach(([b, y], i) => { const a = ADD[i]; b.visible = first || t > a - .3; b.position.y = y + (first ? 0 : .75 * (1 - eo(seg(t, a - .3, a)))); });
  // camera and light rig follow the shot
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.fov = 2 * Math.atan(Math.tan(c[6] * Math.PI / 360) * H / FH) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  sun.position.set(c[3] + 9, c[4] + 14, c[5] + (part === 2 ? -6 : 8)); sun.target.position.set(c[3], c[4], c[5]); rim.position.set(c[3] - 8, c[4] + 7, c[5] - 10); rim.target.position.copy(sun.target.position);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: .5, far: 60 }); sun.shadow.camera.updateProjectionMatrix();
  composer.render();

  // overlay
  g.clearRect(0, 0, W, H);
  const w = (a, b, f = .25) => env(t, a, b, f, .2), BY = GB - .03, FX = 1.02;
  const straight = a => dashed([V(FX, BY, 4.9), V(FX, BY, -4.9)], INK, 5, a);
  if (part === 0) {
    const a = seg(t, .35, .7) * (1 - seg(t, C1 - .3, C1 - .05));
    { const p = px(V(.9, h - TH + .9, -1.45)); alpha(a, () => plate('> 5 t', p[0] + 150, p[1], 52)); }
    label('Crane rating', V(1.02, GM - .45, 2.3), 20, 150, w(Tw(0, 'five') - .1, C1 - .05));
    { const q = w(Tw(0, 'why') - .1, C1 - .05), k = back(seg(t, Tw(0, 'why') - .1, Tw(0, 'why') + .35), 1.8), p = px(V(0, h - .3, -2.7)); alpha(q, () => { g.translate(p[0], p[1]); g.scale(k, k); font(900, 250); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = 'rgba(12,13,15,.9)'; g.strokeText('?', 0, 0); g.fillStyle = HEAD; g.fillText('?', 0, 0); }); }
  } else if (part === 1) {
    alpha(env(t, T(1, 5), E(1) + .35, .2, .25), () => plate('LOAD TEST', W / 2, 350, 76));
    label('Inspector stands clear', V(1.4, FL + 1.9, -4.35), -130, -190, w(T(1, 6), T(2) - .25));
    for (let i = 0; i < 6; i++) { const a = ADD[i], q = w(a - .35, a + .1, .1), zz = i % 2 ? -.575 : .575, y = cy + blocks[i][1]; if (q > 0) to(V(1, y + 1.55, zz), V(1, y + .5, zz), 26, q); }
    label('Measured test weights', V(.76, cy + .96, -.9), 40, -330, w(Tw(2, 'measured') - .1, E(2) + .3));
    label('Hook', V(0, h - .3, 0), -250, -90, w(Tw(2, 'hook') - .15, E(2) + .3));
    { const a = w(E(3) - .35, BEND - .5); if (a > 0) { dashed([V(1, FL, 1.7), V(1, FL, -1.7)], INK, 4, a); const p = px(V(1, FL, -1.75)), q = px(V(1, cy, -1.75)); arrow([p[0] + 22, p[1] + 70], [p[0] + 22, p[1] + 2], 14, a); arrow([q[0] + 22, q[1] - 70], [q[0] + 22, q[1] - 2], 14, a); alpha(a, () => plate('Just off the floor', W / 2, p[1] + 130, 42)); } }
    if (t > BEND - .5) {
      straight(w(BEND - .45, C5 + 1));
      const a = w(MEAS, C5 + 1), p = px(V(FX, BY, -.7)), q = px(V(FX, BY - amp * shape(-.7, 0), -.7));
      if (a > 0) { arrow([p[0], p[1] - 70], [p[0], p[1] - 2], 14, a); arrow([q[0], q[1] + 70], [q[0], q[1] + 2], 14, a); alpha(a, () => plate('Bend measured', p[0] + 190, q[1] + 120, 42)); }
      label('Straight line', V(FX, BY, 3.5), -20, 150, w(BEND, C5 + 1));
    }
  } else if (part === 2) {
    const B = V(-.72, GT + .98 - sag, -.55);
    label('Hoist brake', B.clone().add(V(-.3, .05, 0)), 70, -270, w(C5 + .3, C6 + 1));
    { const a = w(C5 + .2, HOLD - .1); if (a > 0) spinArc(B, .42, a); }
    { const a = w(HOLD - .1, C6 + 1), k = eo(seg(t, HOLD - .1, HOLD + .25)); if (a > 0) for (const q of [-1, 1]) to(B.clone().add(V(q * .72, -.12, 0)), B.clone().add(V(q * .42, -.12, 0)), 24, k * a); }
    alpha(w(SLIP - .1, C6 + 1), () => plate('Load held: no slipping', W / 2, 1330, 46));
  } else if (part === 3) {
    const a = w(GO, C7 + 1), k = eo(seg(t, GO, GO + .6)), y = 3.7;
    if (a > 0) {
      to(V(x + .2, 4.4, -2.6), V(x + 3.0, 4.4, -2.6), 34, k * a); alpha(a, () => { const p = px(V(x + .2, 4.4, -2.6)); plate('Bridge', p[0], p[1] - 58, 34); });
      const k2 = eo(seg(t, GO + .7, GO + 1.3)); to(V(x, y, z + .3), V(x, y, z + 3.2), 34, k2 * a, HEAD); alpha(a * k2, () => { const p = px(V(x, y, z + 2.2)); plate('Trolley', p[0], p[1] - 62, 34); });
    }
    dashed([V(BF, FL, BZ), V(BF, FL, -BZ), V(-BX, FL, -BZ), V(-BX, FL, BZ), V(BF, FL, BZ)], ACC, 6, w(C6 + .5, C7 + 1), t);
    alpha(w(Tw(6, 'slowly'), C7 + 1), () => plate('Slow travel, area below clear', W / 2, 1330, 42));
  } else if (part === 4) {
    straight(w(BACK - .5, C8 + 1));
    { const a = w(OFF, BACK - .1), k = eo(seg(t, OFF, OFF + .4)); if (a > 0) to(V(1, cy + 4.4, -2.2), V(1, cy + 2.2, -2.2), 36, k * a); }
    alpha(w(OFF, BACK), () => { const p = px(V(1, cy + 4.4, -2.2)); plate('Load comes off', p[0] - 40, p[1] - 60, 42); });
    { const a = w(BACK, BACK + 1.3); if (a > 0) for (const zz of [-.9, .9]) to(V(FX, BY - .95, zz), V(FX, BY - amp * shape(zz, 0) - .06, zz), 26, a, GOOD); }
    { const q = seg(t, BACK + 1.2, BACK + 1.55), p = px(V(FX, BY, 0)); tick([p[0] - 250, p[1] + 150], 46, q); alpha(q, () => plate('Back to its line', p[0] + 50, p[1] + 150, 44)); }
  } else {
    const pre = 1 - seg(t, BRAND - .25, BRAND);
    { const p = px(V(.9, h - 1.5 - CR, z)); alpha(w(C8 + .3, T(9) - .1) * pre, () => plate('Rated load: 5 t', p[0], Math.min(p[1] + 70, 1400), 44)); }
    { const a = w(NEVER - .1, E(8) + .35); if (a > 0) { const p = px(V(.9, h - .6, z)); alpha(a, () => plate('Never above 5 t', W / 2 + 40, 390, 52)); cross([W / 2 - 250, 390], 26, a); tick([p[0] + 270, p[1] + 90], 62, seg(t, E(8) - .5, E(8) - .15) * a); } }
    { const q = seg(t, T(9) + .5, T(9) + .9) * pre, p = px(V(.9, h - 2.4, z - 2.2)); tick(p, 92, q); }
    alpha(w(TRUST - .3, BRAND - .05), () => plate('Tested before work', W / 2, 390, 48));
  }
  if (amp > .02) note('Bend exaggerated · illustrative', clamp(amp / AMP * 3), part === 2 || part === 3 ? 1420 : 440);
  if (t > C1 && t < BEND) alpha(w(T(2), BEND - .3, .3), () => { note('Test load and procedure follow the applicable standard', 1, 1350); note('and are carried out by a competent person.', 1, 1398); });
  let dip = 0; for (const q of CUTS) dip = Math.max(dip, 1 - Math.abs(t - q) / .12); alpha(dip, () => { g.fillStyle = '#0d0e10'; g.fillRect(0, 0, W, H); });
  frame(t);
};

// ---------- sound events for mix.py ----------
window.EV = [
  { type: 'music', t: 0, a: T(4), b: T(6), end: BRAND }, { type: 'card', t: .2 }, ...CUTS.map(t => ({ type: 'whoosh', t })),
  ...ADD.map(t => ({ type: 'clank', t })), { type: 'motor', kind: 'hoist', t: LIFT, t1: E(3) }, { type: 'strain', t: BEND - .2, t1: BEND + 1.0 }, { type: 'tick', t: MEAS },
  { type: 'motor', kind: 'hoist', t: C5 + .2, t1: HOLD }, { type: 'clack', t: HOLD }, { type: 'motor', kind: 'ct', t: GO + .7, t1: C7 - .2 }, { type: 'roll', t: GO, t1: C7 - .1 },
  { type: 'motor', kind: 'hoist', t: OFF, t1: OFF + 1.2 }, { type: 'land', t: OFF + 1.15 }, { type: 'tick', t: BACK + 1.2 }, { type: 'motor', kind: 'hoist', t: T(8) - .1, t1: E(8) },
  { type: 'tick', t: E(8) - .45 }, { type: 'tick', t: T(9) + .5 }, { type: 'roll', t: BRAND, t1: DUR - .2 },
];
await logo.decode();
{ const b = brand.image.getContext('2d'); b.clearRect(0, 0, 2048, 200); b.fillStyle = '#17181a'; b.font = '800 116px Inter'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.letterSpacing = '12px'; b.fillText('NEWTON CRANE INDUSTRIES', 1024, 100); brand.needsUpdate = true; }
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
