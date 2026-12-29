// Why don't steel crane wheels just slip? Episode 26. 1080x1920. Wheel grip: weight, friction, gentle starts, clean rails.
// Crane, materials and text style of the approved films; the wheel close-ups follow ep26. The picture is a pure function of t.
// Illustrative model: no real dimensions, loads, speeds or friction values are shown.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, lerp, seg, ss, eo, back, env, track, TAU, hash, mulberry } from './lib.js';
import { DUR, T, E, Tw, BRAND, GROUPS } from './timeline.js';

const W = 1080, H = 1920, FH = 1010, CY = 905;                    // shots are framed for a 1010 px high band centred at y 905; the scene fills the whole frame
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
    box(world, 60, .01, .14, mat('#9a7216', 0, .8), 0, FL + .006, s * 3.7).castShadow = false;
  }
  const win = mat('#141b22', .1, .6, { emissive: '#5f7f9c', emissiveIntensity: .07 }), wall = mat('#17191c', 0, .95);
  box(world, 70, 24, .1, wall, 0, FL + 12, -9).castShadow = false;
  for (let x = -34; x <= 34; x += .5) box(world, .05, 24, .05, wall, x, FL + 12, -8.93).castShadow = false;            // sheeting ribs
  for (let x = -30; x <= 30; x += 5) { box(world, 3.6, 2.2, .08, win, x, 4.4, -8.9).castShadow = false; for (const k of [-.6, .6]) box(world, .06, 2.2, .1, M.grey, x + k, 4.4, -8.87).castShadow = false; box(world, 3.7, .08, .12, M.grey, x, 3.28, -8.87).castShadow = false; }
  for (const [x, z] of [[-7.4, -4.6], [-8.8, -4.4], [8.4, -4.7]]) for (let i = 0; i < 4; i++) box(world, 1.2, .2, 1.1, i % 2 ? mat('#5a4932', 0, .9) : mat('#4d3e2a', 0, .9), x, FL + .11 + i * .215, z);
}

const spins = [], drives = [], gird = group(bridge);
for (const s of [-1, 1]) {
  const t = group(bridge, 0, 0, s * SP), out = s;                 // end carriage; the outer side is cut away at both ends so the wheels show
  box(t, 4.5, .06, .52, M.yellow, 0, 1.03, 0); box(t, 4.5, .6, .05, M.yellow, 0, .72, -out * .235);
  box(t, 2.0, .6, .05, M.yellow, -.15, .72, out * .235); box(t, 2.0, .05, .5, M.yellow, -.15, .42, 0);
  for (const e of [-1, 1]) { box(t, .05, .6, .5, M.yellow, e * 2.24, .72, 0); cyl(t, .15, .03, M.dark, 'x', e * 2.28, .75, 0); cyl(t, .1, .2, M.black, 'x', e * 2.38, .75, 0, .12); for (const a of [-.75, .75]) for (const y of [.5, .95]) bolt(t, 'z', a * 1.12 - .15, y, out * .27); }
  for (const x of [-1.6, 1.6]) { spins.push(wheel(t, x, R, 0)); cyl(t, .05, .62, M.dark, 'z', x, R, 0); }
  for (const x of [-.75, .75]) { box(t, .62, .05, .56, M.yellow, x, 1.08, 0); for (const a of [-.26, .26]) for (const b of [-.2, 0, .2]) bolt(t, 'y', x + a, 1.12, b); }   // bolted girder seats
  drives.push(drive(t, 1.6, R, 0, s));
}
const brand = canvasTex(2048, 200, () => {});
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

// ---------- runway: two rails on beams, ending at x = ±RE, on columns, with end stops ----------
const RE = 9, cols = group(world, 0, FL, 0);
for (const s of [-1, 1]) {
  rail(world, RE * 2, 0, 0, s * SP);
  for (const x of [-7.9, -2.7, 2.7, 7.9]) { box(cols, .34, -FL - .82, .4, M.pale, x, (-FL - .82) / 2, s * SP); box(cols, .8, .08, .8, M.grey, x, .04, s * SP); }
}
for (const sx of [-1, 1]) for (const z of [-SP, SP]) { box(world, .16, 1.0, .5, M.orange, sx * (RE - .3), .5, z); box(world, .5, .1, .5, M.orange, sx * (RE - .3), .05, z); box(world, .1, .3, .36, M.black, sx * (RE - .43), .76, z); }
// ---------- trolley (frame on four wheels) and hoist (motor → gearbox → grooved drum) ----------
const trol = group(bridge, 0, GT + .12, 0), dr = group(trol, 0, .78, 0);
{
  const f = trol, c = trol, y0 = .78;
  for (const z of [-.72, .72]) { box(f, 1.9, .2, .12, M.yellow, 0, .24, z); box(f, 1.9, .03, .2, M.yellow, 0, .35, z); }
  for (const x of [-.55, .5]) box(f, .12, .18, 1.4, M.yellow, x, .24, 0);
  for (const x of [-.75, .75]) for (const z of [-.5, .5]) { const w = group(f, x, .13, z); cyl(w, .13, .09, M.steel, 'x', 0, 0, 0); for (const q of [-1, 1]) cyl(w, .16, .02, M.steel, 'x', q * .055, 0, 0); box(w, .1, .03, .24, M.orange, 0, 0, 0); box(f, .24, .16, .3, M.dark, x, .24, z); }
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
  cyl(c, .16, .16, M.dark, 'z', gx, my, -.42); cyl(c, .19, .04, M.orange, 'z', gx, my, -.36);
}
const fan = group(trol, -.72, .86, 1.165); for (let i = 0; i < 6; i++) { const b = box(fan, .14, .03, .01, M.white, Math.cos(i * TAU / 6) * .09, Math.sin(i * TAU / 6) * .09, 0); b.rotation.z = i * TAU / 6; }
// ---------- hook block, ropes, slung load ----------
const HK = -2.9;                                                  // hook height
const hang = group(bridge, 0, HK, 0);
for (const x of [-.13, .13]) for (const z of [-.17, .17]) cyl(bridge, .017, GT + .85 - HK - .45, M.rope, 'y', x, (GT + .85 + HK + .45) / 2, z);
{
  const hb = group(hang, 0, .42, 0), sp = new THREE.Shape(); sp.moveTo(-.2, .22); sp.lineTo(.2, .22); sp.lineTo(.26, .1); sp.lineTo(.2, -.26); sp.lineTo(-.2, -.26); sp.lineTo(-.26, .1); sp.closePath();
  for (const x of [-.21, .17]) add(hb, extr(sp, .03, .006), M.yellow, x, 0, 0).rotation.y = Math.PI / 2;
  for (const x of [-.09, .09]) { cyl(hb, .2, .05, M.steel, 'x', x, .04, 0); for (const q of [-1, 1]) cyl(hb, .225, .015, M.steel, 'x', x + q * .032, .04, 0); }
  cyl(hb, .05, .5, M.dark, 'x', 0, .04, 0); box(hb, .4, .14, .2, M.dark, 0, -.24, 0); for (const x of [-.225, .225]) for (const y of [-.12, -.2]) box(hb, .012, .035, .36, M.black, x, y, 0).rotation.x = .5;
  cyl(hb, .055, .16, M.steel, 'y', 0, -.36, 0);
  tube(hb, [[0, -.42], [0, -.5], [.09, -.57], [.17, -.68], [.15, -.82], [.02, -.9], [-.12, -.85], [-.18, -.73], [-.17, -.66]].map(a => V(a[0], a[1], 0)), .052, M.steel, 60); add(hb, new THREE.SphereGeometry(.052, 16, 12), M.steel, -.17, -.66, 0); box(hb, .025, .22, .05, M.orange, -.085, -.59, 0).rotation.z = -.85;
}
// a bundle of steel channels, so the crane is at work (illustrative)
for (const x of [-1, 1]) for (const z of [-.3, .3]) tube(hang, [V(0, -.42, 0), V(x * 1.15, -1.16, z)], .022, M.dark, 4);
for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const y = -1.35 - j * .42, z = (i - 1) * .46; box(hang, 3.4, .04, .4, M.load, 0, y + .17, z); box(hang, 3.4, .32, .04, M.load, 0, y, z); box(hang, 3.4, .04, .4, M.load, 0, y - .17, z); }
worker(-5.4, 2.6).rotation.y = 1.2;

// ---------- lab (as in Episode 26): one wheel in a cut-away corner of the end carriage, on a length of rail ----------
const lab = group(scene);
function unit(len, y = 0, cx = 0) {
  const g = group(lab, cx, y, 0); rail(g, len, 0, 0, 0);
  const c = group(g), w = wheel(c, 0, R, 0); cyl(c, .05, .6, M.dark, 'z', 0, R, 0);
  box(c, 1.3, .06, .54, M.yellow, 0, 1.03, 0); box(c, 1.3, .62, .05, M.yellow, 0, .71, -.245); box(c, .05, .6, .5, M.yellow, -.625, .72, 0); box(c, .05, .6, .5, M.yellow, .625, .72, 0);
  return { g, c, w, blocks: [] };
}
const uS = unit(2.4, 0, -1.35), uL = unit(2.4, 0, 1.35), uA = unit(7, 1.35), uB = unit(7, -1.25), uO = unit(9);
const weights = (u, n) => { for (let i = 0; i < n; i++) { const b = group(u.c, 0, 1.24 + i * .36, 0); box(b, 1.1, .33, .5, M.web, 0, 0, 0); box(b, .5, .1, .02, M.white, 0, 0, .25); for (const q of [-.3, .3]) tube(b, [V(q - .06, .16, 0), V(q - .05, .2, 0), V(q + .05, .2, 0), V(q + .06, .16, 0)], .012, M.steel, 8); u.blocks.push(b); } };
weights(uS, 1); weights(uL, 4);
const oil = group(uO.g);                                          // spilled oil: flat glossy pools on the rail head, with thin runs down its side
for (let i = 0; i < 16; i++) { const o = add(oil, new THREE.SphereGeometry(1, 36, 18), M.oil, -.75 + i * .135, .002, (hash(i) - .5) * .03); o.scale.set(.1 + hash(i + 40) * .1, .007 + hash(i + 9) * .005, .066 + hash(i + 60) * .02); }
for (let i = 0; i < 8; i++) { const l = .03 + hash(i + 11) * .05, dx = -.68 + i * .26 + hash(i + 20) * .12, r = add(oil, new THREE.SphereGeometry(1, 20, 20), M.oil, dx, -.004 - l * .5, .083); r.scale.set(.014, l * .7, .008); add(oil, new THREE.SphereGeometry(.012, 16, 12), M.oil, dx, -.004 - l * 1.05, .085); }
const drops = [...Array(12)].map(() => add(uO.g, new THREE.SphereGeometry(.013, 12, 10), M.oil));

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
const note = (txt, a = 1, y = 1400) => alpha(a, () => { font(500, 27); const w = g.measureText(txt).width + 36; g.fillStyle = 'rgba(12,13,15,.55)'; g.beginPath(); g.roundRect(W / 2 - w / 2, y - 22, w, 44, 22); g.fill(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, y + 1); });

// word-by-word subtitles of the earlier episodes: words pop in as spoken, the spoken word sits on an orange box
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
        if (act) { g.fillStyle = ACC; g.beginPath(); g.roundRect(-w.ww / 2 - 12, -40, w.ww + 24, 64, 12); g.fill(); g.fillStyle = '#121316'; } else { g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = INK; }
        g.textAlign = 'center'; g.fillText(w.w, 0, 18);
      });
      x += w.ww + sp;
    }
  });
}
function graph(x, y, pts, k, a) {                                 // speed against time, drawn on up to fraction k
  alpha(a, () => {
    const w = 230, h = 130; g.fillStyle = BOX; g.beginPath(); g.roundRect(x - 30, y - h - 48, w + 60, h + 100, 12); g.fill();
    g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - h - 8); g.lineTo(x, y); g.lineTo(x + w + 8, y); g.stroke();
    font(600, 26); g.fillStyle = 'rgba(241,239,233,.7)'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('Speed', x + 10, y - h - 14); g.textAlign = 'right'; g.fillText('Time', x + w, y + 34);
    g.save(); g.beginPath(); g.rect(x - 4, y - h - 10, (w + 8) * k, h + 20); g.clip(); g.strokeStyle = ACC; g.lineWidth = 8; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([u, v], i) => i ? g.lineTo(x + u * w, y - 4 - v * h * .85) : g.moveTo(x + u * w, y - 4 - v * h * .85)); g.stroke(); g.restore();
  });
}

// ---------- times ----------
const S = { hook: 0, ep: T(1) - .15, meet: T(2) - .3, push: Tw(3, 'friction') - .25, weight: T(4) - .3, grip: T(5) - .15, roll: T(6) - .15, start: T(7) - .2, oil: T(9) - .15, clean: T(10) - .1, wide: T(11) - .3 };
const IDS = Object.keys(S);
const TM = { why: Tw(0, 'why'), rails: Tw(0, 'rails'), drive: Tw(2, 'drive'), motor: Tw(3, 'motor'), turns: Tw(3, 'turns'), fric: Tw(3, 'friction'), push: Tw(3, 'pushes'), heavy: Tw(4, 'heavy'), press: Tw(4, 'presses'),
  means: Tw(5, 'means'), small: Tw(6, 'small'), start: Tw(7, 'starting') - .3, stop: Tw(7, 'stopping') + .15, up: Tw(8, 'speeds'), slow: Tw(8, 'slows'), red: Tw(9, 'reduces'), spin: Tw(9, 'spin'), skid: Tw(9, 'skid') };
const CUTS = [S.grip, S.roll, S.start, S.oil, S.clean, S.wide];   // short dark dips where the view changes place
// distance covered while speed goes 0→1 (a..b), holds, 1→0 (c..d)
const trap = (t, a, b, c, d) => { const up = clamp(t, a, b) - a, dn = clamp(t, c, d) - c; return up * up / (2 * (b - a)) + clamp(t, b, c) - b + dn - dn * dn / (2 * (d - c)); };
const travel = (t, id) => id === 'roll' ? -3 + (t - S.roll) * 1.1
  : id === 'wide' ? -2.2 + .75 * trap(t, S.wide - .8, S.wide + .6, DUR - 2.6, DUR - .4)
  : 1.5 * ss(seg(t, S.ep, E(1))) + 2.4 * ss(seg(t, TM.turns, S.weight));
// ---------- camera [camera xyz, target xyz, fov]; bridge shots follow the bridge ----------
const HOOKC = [-3.4, 2.1, 10.4, -1.35, 1.3, 5, 32], WIDEC = [-9.5, 5.4, 17, 0, -1.4, 0, 38], MEETC = [4.7, 2.5, 11.2, 1.0, 1.13, 5, 31], PUSHC = [3.3, 1.7, 10.6, 1.5, 1.12, 5, 32], WTC = [5.2, 3.6, 17, .1, .9, 3, 28];
const main = track([[0, [10.5, 5.6, 17.5, .6, -1.5, 0, 38]], [.6, [10.5, 5.6, 17.5, .6, -1.5, 0, 38]], [2.5, HOOKC], [E(0), HOOKC], [T(1) + .8, WIDEC], [E(1) - .1, [-5.5, 4.6, 18.5, 0, -1.4, 0, 38]], [T(2) + .25, MEETC], [TM.fric - .35, [4.2, 2.3, 10.8, 1.0, 1.13, 5, 30.5]], [TM.fric + .35, PUSHC], [E(3), [2.9, 1.6, 10.2, 1.5, 1.12, 5, 32]], [T(4) + .25, WTC], [S.grip, [4.4, 3.3, 16, .1, .9, 3, 28]]]);
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const CAM = {
  grip: t => mix([.5, 1.7, 9.6, 0, .95, 0, 33], [-.3, 1.6, 9.2, 0, .95, 0, 33], seg(t, S.grip, S.roll)),
  roll: t => mix([2.6, 2.4, 17.5, -.2, .55, 5, 27], [1.4, 2.2, 17, -.2, .55, 5, 27], seg(t, S.roll, S.start)),
  start: t => mix([.7, 1.5, 11.5, 0, .5, 0, 28], [.2, 1.4, 11.2, 0, .5, 0, 28], seg(t, S.start, S.oil)),
  oil: t => mix([2.5, 1.75, 5.6, .25, .42, 0, 28], [2.1, 1.6, 5.3, .3, .42, 0, 28], seg(t, S.oil, S.clean)),
  clean: t => mix([2.1, 1.6, 5.3, .3, .42, 0, 28], [1.8, 1.5, 5.2, .3, .42, 0, 28], seg(t, S.clean, S.wide)),
  wide: t => mix([11.5, 5.4, 17, .2, -1.4, 0, 38], [8, 4.6, 18.5, .2, -1.4, 0, 38], ss(seg(t, S.wide, DUR))),
};
const glow = (m, k) => { m.emissive.set('#ff5a3c'); m.emissiveIntensity = k * .55; };
// one card per phrase, shown briefly: red cross = the problem, green tick = the remedy
const CARD = { 7: ['Sudden start or stop', 0], 8: ['Change speed gently', 1], 9: ['Slippery rail', 0], 10: ['Keep the rails clean', 1] };

const TITLE = T(1) - .15;                                         // the question leaves here, for good
function frame(t) {
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  font(800, 38); g.fillStyle = RED; g.fillText('Newton Crane Industries', 64, 122);
  font(700, 23); g.fillStyle = INK; g.letterSpacing = '3px'; g.fillText('HOW MACHINES WORK', 64, 164); g.letterSpacing = '0px';
  g.fillStyle = RED; g.fillRect(64, 186, 90, 6);
  const lw = 176; alpha(.5, () => g.drawImage(logo, W - 64 - lw, 84, lw, lw * logo.height / logo.width));   // client: transparent PNG at 50% opacity
  alpha(1 - seg(t, TITLE - .35, TITLE), () => { rich([['Why don’t steel crane wheels']], 330, 800, 64, 1000); rich([['just slip?', 1]], 422, 800, 88, 1000); });
  alpha(env(t, T(1) - .1, E(1) + .25, .25, .25), () => { rich([['Episode 26:']], 330, 800, 70, 1000); rich([['Wheel grip', 1]], 422, 800, 88, 1000); });
  for (const [i, [txt, ok]] of Object.entries(CARD)) alpha(env(t, T(+i) - .05, Math.min(T(+i) + 2.3, T(+i + 1) - .3), .18, .25), () => {
    const col = ok ? GOOD : BAD; font(800, 44); const w = g.measureText(txt).width + 150, x = W / 2 - w / 2;
    g.fillStyle = 'rgba(12,13,15,.86)'; g.beginPath(); g.roundRect(x, 262, w, 88, 44); g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; g.beginPath(); if (ok) { g.moveTo(x + 42, 308); g.lineTo(x + 54, 321); g.lineTo(x + 77, 292); } else { g.moveTo(x + 44, 292); g.lineTo(x + 72, 320); g.moveTo(x + 72, 292); g.lineTo(x + 44, 320); } g.stroke();
    g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, x + 104, 308);
  });
  subs(t);
  alpha(seg(t, BRAND, BRAND + .4), () => { rich([['Newton Crane Industries', 1]], 336, 800, 74, 1000); font(800, 66); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 18; g.fillStyle = INK; g.fillText('Engineering the Movement.', W / 2, 1560); });
}
const dashRing = (v, r, a, t) => alpha(a, () => { const [x, y] = px(v), rr = Math.abs(px(v.clone().add(V(0, r, 0)))[1] - y) + 4 * Math.sin(t * 9); g.setLineDash([20, 13]); g.lineDashOffset = -t * 40; g.strokeStyle = ACC; g.lineWidth = 7; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.stroke(); });

// ---------- render(t) ----------
window.DUR = DUR;
window.render = t => {
  t = clamp(t, 0, DUR); const id = IDS.findLast(k => t >= S[k]), dt = t - S[id], isLab = ['grip', 'start', 'oil', 'clean'].includes(id);
  world.visible = !isLab; lab.visible = isLab;
  const x = isLab ? 0 : travel(t, id), fx = id === 'wide' ? 0 : x, c = CAM[id] ? CAM[id](t) : main(t);
  camera.position.set(c[0] + fx, c[1], c[2]); camera.lookAt(c[3] + fx, c[4], c[5]); camera.fov = 2 * Math.atan(Math.tan(c[6] * Math.PI / 360) * H / FH) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const span = isLab ? 5 : 14; sun.position.set(c[3] + fx + 5, c[4] + 15, c[5] + 9); sun.target.position.set(c[3] + fx, c[4], c[5]); rim.position.set(c[3] + fx - 8, c[4] + 7, c[5] - 10); rim.target.position.copy(sun.target.position);
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: .5, far: 60 }); sun.shadow.camera.updateProjectionMatrix();
  bridge.position.x = x; spins.forEach(w => { w.rotation.z = -x / R; }); drives.forEach(d => d.turn(-x / R));
  glow(drives[1].motor, env(t, TM.motor - .1, S.push)); glow(drives[1].casing, env(t, TM.motor + .45, S.push));
  for (const u of [uS, uL]) u.g.visible = id === 'grip'; for (const u of [uA, uB]) u.g.visible = id === 'start'; uO.g.visible = id === 'oil' || id === 'clean';

  // lab poses
  let A = 0, B = 0, O = 0, k = 0;
  const bt = [TM.up, TM.up + .9, TM.slow, TM.slow + 1.4], vB = 2.1 / trap(99, ...bt);
  if (id === 'grip') uL.blocks.forEach((b, i) => { b.visible = dt > .2 + i * .16; b.position.y = 1.24 + i * .36 + (1 - eo(seg(dt, .15 + i * .16, .55 + i * .16))) * 1.6; });
  else if (id === 'start') {
    const spin = clamp(t, TM.start, TM.stop) - TM.start, sk = eo(seg(t, TM.stop, TM.stop + .55));
    A = -1.75 + spin * .12 + sk * .4; uA.c.position.x = A; uA.w.rotation.z = -spin * 17;      // sudden: spins almost on the spot, then locks and slides
    B = -1.75 + vB * trap(t, ...bt); uB.c.position.x = B; uB.w.rotation.z = -(B + 1.75) / R;   // gradual: rolls without slipping
  } else if (id === 'oil') {
    const roll = 1.35 * eo(seg(t, S.oil, TM.red)), sp = clamp(t, TM.spin - .55, TM.skid - .1) - TM.spin + .55, sk = eo(seg(t, TM.skid - .1, S.clean));
    O = -1.35 + roll + sp * .06 + sk * .75; uO.c.position.x = O; uO.w.rotation.z = -roll / R - sp * 15;
    k = t > TM.spin - .55 && t < TM.skid - .1 ? 1 : 0;
  } else if (id === 'clean') { O = -1.2 + dt * .8; uO.c.position.x = O; uO.w.rotation.z = -O / R; }
  oil.visible = id === 'oil';
  drops.forEach((d, i) => { d.visible = !!k; const u = (t * 2.2 + i / 12) % 1; d.position.set(O - .1 - u * (.5 + hash(i + 3) * .6), .05 + u * (1.1 + hash(i + 5) * .5) - u * u * 1.5, .12 + hash(i + 7) * .12); });
  composer.render();

  // overlay
  g.clearRect(0, 0, W, H);
  const P = (a, b, c2) => V(a + x, b, c2), Z = SP + .2, L = d => seg(dt, d, d + .35), w = (a, b, f = .25) => env(t, a, b, f, .2);
  if (id === 'hook') {
    const q = seg(t, TM.why, TM.why + .4); alpha(q * (1 - seg(t, E(0) + .1, S.ep)), () => { const [a, b] = px(P(-.62, .72, Z)); g.translate(a, b); g.scale(back(q), back(q)); g.rotate(Math.sin(t * 5) * .06); font(900, 260); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 22; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.strokeText('?', 0, 0); g.fillStyle = ACC; g.fillText('?', 0, 0); });
    label('Steel wheel', P(-1.95, .78, Z), -140, -200, w(2.45, S.ep)); label('Steel rail', P(-2.2, -.03, SP + .08), 90, 120, w(Math.max(2.45, TM.rails), S.ep));
  } else if (id === 'meet') {
    dashRing(P(1.6, R, Z), .7, w(TM.drive - .2, TM.motor), t);
    label('Drive wheel', P(1.92, .78, Z), 190, -190, w(TM.drive, S.push)); label('Motor', P(.7, .52, SP + 1.1), -200, -230, w(TM.motor, S.push)); label('Gearbox', P(1.1, .2, SP + .5), 170, 150, w(TM.motor + .45, S.push));
    note('Number of driven wheels differs between cranes', w(TM.drive + .3, S.push));
  } else if (id === 'push' || (id === 'weight' && t < T(4) - .1)) {
    const p = px(P(1.6, 0, SP + .17)), pu = .5 + .5 * Math.sin(t * 6);
    alpha(w(S.push, T(4) - .1), () => {
      spinArc(P(1.6, R, Z), .64, 1, INK);
      const q = eo(seg(t, TM.fric - .1, TM.fric + .4)); g.beginPath(); g.fillStyle = `rgba(255,107,61,${.25 + .2 * pu})`; g.arc(p[0], p[1], 34 * q + 8 * pu * q, 0, TAU); g.fill();
      arrow(off(p, 12, 0), off(p, 12 + 300 * q, 0), 34, q); alpha(q, () => plate('Friction from the rail', p[0] + 150, p[1] + 90));
      const f = eo(seg(t, TM.push, TM.push + .5)), h = px(P(.55, 1.55, SP)); arrow(h, off(h, 380 * f, 0), 44, f, INK); alpha(f, () => plate('Crane moves forward', h[0] + 190, h[1] - 84));
    });
  } else if (id === 'weight') {
    const q = eo(seg(t, TM.heavy - .2, TM.heavy + .3)), b = 12 * Math.sin(t * 6);
    for (const wx of [-1.6, 1.6]) { const p = px(P(wx, 1.12, SP + .2)); arrow(off(p, 0, -250 * q + b), off(p, 0, -14 + b), 46, q); }
    alpha(q, () => { const p = px(P(-1.6, 1.12, SP + .2)); plate('Crane’s weight', p[0] + 30, p[1] - 310, 38); });
    label('Presses wheel onto rail', P(1.6, 0, SP + .17), -230, 210, seg(t, TM.press, TM.press + .35));
  } else if (id === 'grip') {
    const q = eo(seg(t, TM.means - .2, TM.means + .5));
    for (const [u, nm, len, wd] of [[-1.35, 'Small load', 95, 24], [1.35, 'Large load', 290, 40]]) {
      const top = px(V(u, u < 0 ? 1.5 : 2.6, .25)), p = px(V(u, 0, .2));
      alpha(L(.4), () => plate(nm, top[0], top[1] - 56, 38)); arrow(off(p, -len / 2, 66), off(p, -len / 2 + len * q, 66), wd, q); alpha(q, () => plate(u < 0 ? 'Less grip available' : 'More grip available', p[0], p[1] + 150, 34, u < 0 ? BOX : ACC, u < 0 ? INK : '#121316'));
    }
    note('Illustrative. Same wheel, same clean rail.', L(.4));
  } else if (id === 'roll') {
    const q = eo(seg(t, TM.small - .5, TM.small)), p = px(P(-2.4, .75, SP));
    arrow(off(p, -118 * q, 0), off(p, -8, 0), 26, q); alpha(q, () => plate('Small force', p[0] - 60, p[1] - 70));
    for (const wx of [-1.6, 1.6]) spinArc(P(wx, R, Z), .66, L(.2), INK);
    alpha(L(.6), () => { const q2 = px(P(-.1, -.42, SP + .3)); plate('Rolls steadily', q2[0], q2[1]); });
  } else if (id === 'start') {
    const q = seg(t, TM.start, TM.start + .15), sk = seg(t, TM.stop, TM.stop + .15), dim = 1 - .55 * seg(t, T(8), T(8) + .3), gr = seg(t, T(8) - .1, T(8) + .25);
    const pa = px(V(A, 1.35 + R, .2)), la = px(V(-2.75, 2.75, 0)), lb = px(V(-2.75, .13, 0));
    alpha(L(.1), () => plate('Sudden', la[0] + 80, la[1], 38, ACC, '#121316')); alpha(gr, () => plate('Gradual', lb[0] + 80, lb[1], 38));
    spinArc(V(A, 1.35 + R, .2), .68, q * (1 - sk)); alpha(q * dim, () => plate(sk > .5 ? 'Wheel skids' : 'Wheel spins', pa[0] + 270, pa[1] - 24));
    const kA = clamp((t - TM.start) / (TM.stop - TM.start) * .7), kB = clamp((t - bt[0]) / (bt[3] - bt[0]));
    const ga = px(V(1.42, 1.75, 0)), gb = px(V(1.42, -.85, 0));
    graph(ga[0], ga[1], [[0, 0], [.04, 0], [.05, 1], [.7, 1], [.71, 0], [1, 0]], kA, L(.2) * dim);
    graph(gb[0], gb[1], [[0, 0], [(bt[1] - bt[0]) / (bt[3] - bt[0]), .9], [(bt[2] - bt[0]) / (bt[3] - bt[0]), .9], [1, 0]], kB, gr);
    alpha(seg(t, TM.up + .2, TM.up + .5), () => { const p = px(V(B, -1.25 + R, .2)); plate(t > TM.slow + .3 ? 'Slows without skidding' : 'Rolls with grip', p[0] + 60, p[1] + 190); });
    note('Speed control differs between cranes', w(T(8), S.oil), 440);
  } else if (id === 'oil' || id === 'clean') {
    const wet = id === 'oil', p = px(V(O, 0, .17)), len = wet ? lerp(270, 85, eo(seg(t, TM.red, TM.red + .6))) : 270 * eo(L(.1));
    const dir = wet && t > TM.skid - .1 ? -1 : 1;                 // skidding: friction acts against the slide
    arrow(off(p, 6 * dir, 0), off(p, (6 + len) * dir, 0), wet ? lerp(34, 20, seg(t, TM.red, TM.red + .6)) : 34, wet ? L(.3) : L(.1)); alpha(L(.3), () => plate(wet && t > TM.red + .2 ? 'Little grip' : 'Grip', p[0] + 120 * dir, p[1] + 74));
    if (wet) {
      label('Oil or water', V(1.35, .01, .05), 60, 230, L(.3)); spinArc(V(O, R, .2), .66, k);
      const top = px(V(O, 1.3, 0));
      alpha(k * seg(t, TM.spin - .4, TM.spin - .2), () => plate('Wheel spins', top[0], top[1] - 20, 40, ACC, '#121316'));
      alpha(seg(t, TM.skid - .1, TM.skid + .05), () => plate('Wheel skids', top[0], top[1] - 20, 40, ACC, '#121316'));
    } else { spinArc(V(O, R, .2), .66, L(.1), INK); label('Clean, dry rail', V(1.35, 0, .05), 30, 230, L(.2)); }
  } else if (id === 'wide') {
    alpha(w(S.wide + .3, BRAND - .1), () => { const p = px(P(0, -.6, Z)); plate('Grip on clean rails', p[0], p[1] + 40, 38); });
  }
  let dip = 0; for (const q of CUTS) dip = Math.max(dip, 1 - Math.abs(t - q) / .12); alpha(dip, () => { g.fillStyle = '#0d0e10'; g.fillRect(0, 0, W, H); });
  frame(t);
};

// ---------- sound events for mix.py ----------
window.EV = [
  { type: 'music', t: 0, a: T(1), b: T(2), end: BRAND },
  { type: 'whoosh', t: .9 }, { type: 'button', t: TM.why },
  ...[S.ep, S.meet, S.weight, ...CUTS].map(t => ({ type: 'card', t })),
  { type: 'tick', t: TM.motor }, { type: 'tick', t: TM.motor + .45 },
  { type: 'motor', kind: 'ct', t: TM.turns, t1: S.weight }, { type: 'tick', t: TM.fric }, { type: 'land', t: TM.press },
  ...[0, 1, 2, 3].map(i => ({ type: 'clank', t: S.grip + .5 + i * .16 })),
  { type: 'roll', t: S.roll, t1: S.start },
  { type: 'spin', f0: 110, t: TM.start, t1: TM.stop }, { type: 'jolt', t: TM.stop },
  { type: 'roll', t: TM.up, t1: TM.slow + 1.4 },
  { type: 'spin', f0: 110, t: TM.spin - .55, t1: TM.skid }, { type: 'jolt', t: TM.skid },
  { type: 'roll', t: S.clean, t1: S.wide }, { type: 'roll', t: S.wide, t1: DUR - .5 },
];
await logo.decode();
{ const b = brand.image.getContext('2d'); b.clearRect(0, 0, 2048, 200); b.fillStyle = '#17181a'; b.font = '800 128px Inter'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.letterSpacing = '12px'; b.fillText('NEWTON CRANE INDUSTRIES', 1024, 100); brand.needsUpdate = true; }
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
