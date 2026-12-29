// How do you build a crane that lifts 5 tonnes? 1080x1920. Problem, then the part that solves it; every part stays, so the crane grows.
// Crane, materials and text style from Episode 26 (steel wheels). The picture is a pure function of t.
// Illustrative model in a simplified order: no real dimensions, speeds, ratings or test loads are shown.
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

// ---------- runway: two rails on beams, ending at x = ±RE, on columns ----------
const RE = 9, rails = [], cols = group(world, 0, FL, 0);
for (const s of [-1, 1]) {
  const g = group(world); rail(g, RE * 2, 0, 0, s * SP); rails.push(g);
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
  cyl(c, .16, .16, M.dark, 'z', gx, my, -.42); cyl(c, .19, .04, M.orange, 'z', gx, my, -.36);
}
const fan = group(hst, -.72, .86, 1.165); for (let i = 0; i < 6; i++) { const b = box(fan, .14, .03, .01, M.white, Math.cos(i * TAU / 6) * .09, Math.sin(i * TAU / 6) * .09, 0); b.rotation.z = i * TAU / 6; }
// overload protection: load limiter box with a lamp on the trolley (illustrative)
const lamp = () => new THREE.MeshStandardMaterial({ color: '#1d3b2a', emissive: '#2fd07a', emissiveIntensity: .8, roughness: .3 });
const ovl = group(trol, .8, .52, .62), ovLamp = lamp(); box(ovl, .42, .5, .3, M.pale, 0, 0, 0); box(ovl, .34, .3, .02, M.dark, 0, -.04, .155); box(ovl, .22, .035, .03, M.white, 0, .05, .165); box(ovl, .22, .035, .03, M.white, 0, -.05, .165); add(ovl, new THREE.SphereGeometry(.09, 24, 16), ovLamp, 0, .28, 0);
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
// ---------- loads (each stands on y 0 of its group; the slings reach their tops 1.5 below the hang point) ----------
const stencil = (txt, col, size = 250) => mat('#ffffff', 0, .8, { transparent: true, map: canvasTex(512, 384, (g, w, h) => { g.fillStyle = col; g.font = `900 ${size}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 10); }) });
const face = (p, m, w, h, x, y, z, ry = 0) => { const o = add(p, new THREE.PlaneGeometry(w, h), m, x, y, z); o.rotation.y = ry; o.castShadow = false; return o; };
const crate = group(world), CR = 2.0;
{
  const wood = [paint('#b98a4e', { clearcoat: 0, roughness: .85 }), paint('#a87a42', { clearcoat: 0, roughness: .85 }), paint('#c49658', { clearcoat: 0, roughness: .85 })], fr = paint('#8a6232', { clearcoat: 0, roughness: .85 });
  for (let i = 0; i < 7; i++) box(crate, 2.4, .235, 2.0, wood[i % 3], 0, .28 + i * .245, 0);
  for (const y of [.2, CR - .08]) { for (const z of [-1, 1]) box(crate, 2.56, .18, .08, fr, 0, y, z * 1.03); for (const x of [-1, 1]) box(crate, .08, .18, 2.1, fr, x * 1.24, y, 0); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { box(crate, .2, CR - .1, .08, fr, x * 1.15, CR / 2 + .05, z * 1.03); box(crate, .08, CR - .1, .2, fr, x * 1.24, CR / 2 + .05, z * .93); }
  for (const x of [-.8, 0, .8]) box(crate, .22, .12, 2.0, fr, x, .06, 0);
  const m = stencil('5 t', '#1b1712'); face(crate, m, 1.9, 1.42, 0, 1.06, 1.012); face(crate, m, 1.7, 1.27, 1.212, 1.06, 0, Math.PI / 2);
}
const heavy = group(world), HV = 2.4;
{ for (let i = 0; i < 4; i++) { box(heavy, 2.8, .56, 2.2, i % 2 ? M.gearbox : M.web, 0, .32 + i * .6, 0); for (const x of [-1, 1]) box(heavy, .14, .5, 2.24, M.dark, x * .95, .32 + i * .6, 0); } face(heavy, stencil('> 5 t', '#ffffff'), 2.3, 1.72, 0, 1.3, 1.13); }
const tests = group(world), TS = 1.8;
for (let i = 0; i < 3; i++) { box(tests, 2.2, .54, 1.7, i % 2 ? M.motor : M.gearbox, 0, .29 + i * .6, 0); face(tests, stencil('TEST', '#ffffff', 170), 1.0, .75, 0, .29 + i * .6, .856); }
const man = worker(-2.0, 1.3);
// ---------- limit switch on the near end carriage, its striker on the runway, and the end stops ----------
const sw = group(trucks[1], 2.08, 1.0, .42), arm = group(sw, 0, -.12, .1), swLamp = lamp(), strike = group(world, 7.5, 0, SP + .52), stops = group(world);
box(sw, .24, .3, .2, M.pale, 0, 0, 0); box(sw, .16, .16, .02, M.dark, 0, .02, .105); add(sw, new THREE.SphereGeometry(.05, 20, 14), swLamp, 0, .19, 0); box(sw, .06, .05, .3, M.dark, 0, 0, -.2);
box(arm, .045, .42, .035, M.dark, 0, -.2, .02); cyl(arm, .06, .05, M.orange, 'z', 0, -.4, .02);
{ const r = new THREE.Shape(); r.moveTo(-.14, 0); r.lineTo(.12, .5); r.lineTo(.42, .5); r.lineTo(.42, 0); r.closePath(); add(strike, extr(r, .08), M.orange, 0, .02, -.02); box(strike, .1, .6, .08, M.dark, .3, -.26, .02); box(strike, .1, .08, .4, M.dark, .3, -.5, -.14); }
for (const sx of [-1, 1]) for (const z of [-SP, SP]) { box(stops, .16, 1.0, .5, M.orange, sx * (RE - .3), .5, z); box(stops, .5, .1, .5, M.orange, sx * (RE - .3), .05, z); const b = box(stops, .1, .95, .1, M.orange, sx * (RE - .08), .42, z); b.rotation.z = sx * .42; box(stops, .1, .3, .36, M.black, sx * (RE - .43), .76, z); }
// ---------- arrows painted on the floor for "one beam only covers one line" ----------
const flat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false, side: THREE.DoubleSide });
const lineM = flat(ACC), sideM = flat(BAD);
const floorArrow = (p, len, w, m, both) => { const s = new THREE.Shape(), h = w * 1.7, q = w * 1.5; const a = both ? [[-len, 0], [-len + h, q], [-len + h, w / 2]] : [[0, w / 2]]; const pts = [...a, [len - h, w / 2], [len - h, q], [len, 0], [len - h, -q], [len - h, -w / 2], ...(both ? [[-len + h, -w / 2], [-len + h, -q]] : [[0, -w / 2]])]; pts.forEach((v, i) => i ? s.lineTo(...v) : s.moveTo(...v)); const o = add(p, new THREE.ShapeGeometry(s), m); o.rotation.x = -Math.PI / 2; o.castShadow = o.receiveShadow = false; return o; };
const lineG = group(world, 0, FL + .04, 0), sideG = group(world, 0, FL + .04, 0); floorArrow(lineG, 4.4, .42, lineM, true).rotation.z = Math.PI / 2;
const sides = [1, -1].map(s => { const g = group(sideG, s * 1.0, 0, 0); floorArrow(g, 2.6, .4, sideM, false).rotation.z = s > 0 ? 0 : Math.PI; return g; });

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

// ---------- times ----------
const HOIST = Tw(1, 'electric'), WIND = Tw(1, 'winds'), GRAB = E(1) + .15, UP = Tw(2, 'only'), DOWN = Tw(2, 'down'), TROL = Tw(3, 'trolley'), BEAM = Tw(3, 'from'), ROLLS = Tw(3, 'rolls'),
  LINE = T(4), W1 = Tw(5, 'wheels'), W2 = Tw(5, 'ends') + .15, MOVE = Tw(5, 'whole'), RAILS = Tw(7, 'runway'), COLS = Tw(7, 'on'), FAR = Tw(8, 'travels'), LIM = Tw(9, 'limit'), STOP = Tw(9, 'end'),
  HEAVY = T(10) - .2, OVER = Tw(11, 'overload'), TEST = T(12) - .1, LIFT = Tw(12, 'load'), DONE = T(13) - .2;
const CUTS = [HEAVY, TEST, DONE];                                 // short dark dips where the load is swapped
const move = (t, a, b) => ss(seg(t, a, b));
// ---------- camera [camera xyz, target xyz, fov]: one continuous move between cuts ----------
const HO = [3.4, 3.9, 7.8, 0, 2.75, 0, 33], UD = [7.0, -.4, 17, 0, -1.7, 0, 38], TR = [8.6, 4.4, 13, 0, .9, 0, 38], LN = [9.6, 8.8, 12.5, .1, -2.9, 0, 39], WA = [4.6, .7, 11, .2, .85, 5, 32],
  WB = [-7.6, 2.5, 16.5, .3, .1, 0, 40], RD = [-5.6, .7, 13.8, -.2, .1, 4.4, 34], WD = [11.0, 2.8, 17.5, .2, -1.8, 0, 40], FR = [13.2, 3.2, 14, 6.2, -.3, 3.6, 36], LS = [10.6, 1.9, 10.6, 7.55, .5, 5, 30];
const CAMS = [
  [0, track([[0, [4.4, -4.3, 8.8, -.45, -5.1, 0, 37]], [3.5, [3.8, -4.2, 8.2, -.45, -5.1, 0, 37]], [HOIST + .1, HO], [WIND - .1, HO], [GRAB + .3, UD], [T(3) - .1, UD], [TROL - .1, TR], [E(3) + .2, TR], [LINE + .6, LN], [E(4) + .15, LN], [W1 - .05, WA], [W1 + .6, WA], [W2 + .35, WB], [E(5), WB],
    [T(6) + .5, RD], [E(6) - .05, RD], [RAILS + .75, WD], [E(7), WD], [FAR + .2, FR], [E(8), FR], [LIM + .05, LS], [HEAVY, LS]])],
  [HEAVY, track([[HEAVY, [3.2, -.5, 17, 0, -2.0, 0, 38]], [T(11) - .1, [2.8, -.5, 16.4, 0, -2.0, 0, 38]], [OVER + .15, [3.6, 3.7, 8.4, .25, 2.6, 0, 34]], [OVER + .85, [3.4, 3.6, 8.1, .25, 2.6, 0, 34]], [TEST - .1, [2.8, -.5, 16.4, 0, -2.0, 0, 38]]])],
  [TEST, track([[TEST, [3.0, -.3, 17.5, 0, -1.9, 0, 38]], [DONE, [2.2, -.3, 16.8, 0, -1.9, 0, 38]]])],
  [DONE, track([[DONE, [11.0, 2.4, 17.5, .1, -1.7, 0, 39]], [DUR, [7.6, 2.2, 18.5, .1, -1.7, 0, 39]]])],
];
// one card per phrase, shown briefly: red cross = the problem, green tick = the part that solves it
const CARD = [null, ['Add an electric hoist', 1], ['Only up and down', 0], ['Add a trolley on a beam', 1], ['Only one line', 0], ['Add wheels at both ends', 1], ['Nothing to ride on', 0], ['Add runway rails', 1],
  ['What if it goes too far?', 0], ['Limit switches and end stops', 1], ['What if it is too heavy?', 0], ['Add overload protection', 1], ['Load test first', 1], ['You built an EOT crane!', 1]];

const TITLE = T(1) - .15;                                         // the question leaves here, for good
function frame(t) {
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  font(800, 38); g.fillStyle = RED; g.fillText('Newton Crane Industries', 64, 122);
  font(700, 23); g.fillStyle = INK; g.letterSpacing = '3px'; g.fillText('HOW MACHINES WORK', 64, 164); g.letterSpacing = '0px';
  g.fillStyle = RED; g.fillRect(64, 186, 90, 6);
  const lw = 176; alpha(.5, () => g.drawImage(logo, W - 64 - lw, 84, lw, lw * logo.height / logo.width));   // client: transparent PNG at 50% opacity
  alpha(1 - seg(t, TITLE - .35, TITLE), () => { rich([['How do you build a crane']], 330, 800, 70, 1000); rich([['that lifts 5 tonnes?', 1]], 420, 800, 84, 1000); });
  const i = CARD.findLastIndex((c, k) => c && t >= T(k) - .05);
  if (i > 0 && t < BRAND) alpha(env(t, T(i) - .05, Math.min(T(i) + 2.3, (i < 13 ? T(i + 1) : BRAND) - .05), .18, .25), () => {
    const [txt, ok] = CARD[i], col = ok ? GOOD : BAD; font(800, 44); const w = g.measureText(txt).width + 150, x = W / 2 - w / 2;
    g.fillStyle = 'rgba(12,13,15,.86)'; g.beginPath(); g.roundRect(x, 262, w, 88, 44); g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; g.beginPath(); if (ok) { g.moveTo(x + 42, 308); g.lineTo(x + 54, 321); g.lineTo(x + 77, 292); } else { g.moveTo(x + 44, 292); g.lineTo(x + 72, 320); g.moveTo(x + 72, 292); g.lineTo(x + 44, 320); } g.stroke();
    g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, x + 104, 308);
  });
  subs(t);
  alpha(seg(t, BRAND, BRAND + .4), () => { rich([['Newton Crane Industries', 1]], 336, 800, 74, 1000); font(800, 66); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 18; g.fillStyle = INK; g.fillText('Engineering the Movement.', W / 2, 1560); });
}
const cross = ([x, y], r, a) => alpha(a, () => { g.lineCap = 'round'; for (const [c, w] of [['#fff', 30], [BAD, 18]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); } });
const dashRing = (v, r, a, t) => alpha(a, () => { const [x, y] = px(v), rr = Math.abs(px(v.clone().add(V(0, r, 0)))[1] - y) + 4 * Math.sin(t * 9); g.setLineDash([20, 13]); g.lineDashOffset = -t * 40; g.strokeStyle = ACC; g.lineWidth = 7; g.fillStyle = 'rgba(255,107,61,.16)'; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); g.stroke(); });
const to = (a, b, w, k, col) => { const p = px(a), q = px(b); arrow(p, [lerp(p[0], q[0], k), lerp(p[1], q[1], k)], w, k, col); };

// ---------- render(t) ----------
const HD = FL + CR + 1.5, HU = HD + 2.0;                          // hang height: slings just tight on the crate, crate raised
window.DUR = DUR;
window.render = t => {
  t = clamp(t, 0, DUR); const part = CAMS.findLastIndex(c => t >= c[0]), c = CAMS[part][1](t);
  // bridge along the runway, trolley along the beam, hook height
  let x = 1.9 * Math.sin(Math.PI * move(t, MOVE, T(6) + .5)) + 5.9 * move(t, FAR - .6, E(8)) - 1.8 * move(t, E(8) + .05, LIM + .1) + 1.2 * move(t, LIM + .3, STOP - .1);
  if (part === 1 || part === 2) x = 0; if (part === 3) x = lerp(-3.6, 2.6, move(t, DONE - .8, DUR + .6));
  const z = 2.7 * move(t, ROLLS - .1, E(3) + .15) - 5.6 * move(t, LINE + .1, E(4)) + 2.9 * move(t, E(4) + .05, W1 + .2);
  let h = lerp(1.35, HD, move(t, WIND - .35, GRAB)); h = lerp(h, HD + 2.3, move(t, UP - .15, DOWN - .25)); h = lerp(h, HD + .3, move(t, DOWN - .1, DOWN + .6)); h = lerp(h, HU, move(t, T(3), TROL));
  const strain = part === 1 ? seg(t, HEAVY + .3, HEAVY + .8) * (1 - seg(t, OVER + .5, OVER + .7)) : 0;
  if (part === 1) h = FL + HV + 1.5 + .03 * strain * Math.abs(Math.sin(t * 17)); if (part === 2) h = lerp(FL + TS + 1.5, FL + TS + 3.4, move(t, LIFT, E(12) - .1));
  // parts arrive: hoist and frame from above, girders from above, wheels from below, rails from the side, columns grow
  const land = (a, d = .45) => 1 - back(seg(t, a - d, a), 1.1), on = (o, a) => { o.visible = t > a; };
  on(hst, HOIST - .5); on(frm, TROL - .45); on(gird, BEAM - .2); hst.position.y = 4 * land(HOIST); frm.position.y = -2.2 * land(TROL); gird.position.y = 5 * land(BEAM + .35, .55);
  trucks.forEach((o, i) => { const a = i ? W1 + .35 : W2; o.visible = t > a - .4; o.position.y = -2.4 * land(a, .4); });
  rails.forEach((o, i) => { on(o, RAILS - .35); o.position.x = (i ? 1 : -1) * 20 * (1 - eo(seg(t, RAILS - .35, RAILS + .45))); }); on(cols, COLS - .1); cols.scale.y = Math.max(.001, eo(seg(t, COLS - .1, COLS + .75)));
  on(sw, LIM - .3); sw.position.y = 1.0 + 1.6 * land(LIM); on(strike, LIM - .1); on(stops, STOP - .35); stops.position.y = 2 * land(STOP, .35); on(ovl, OVER - .35); ovl.position.y = .52 + 2.2 * land(OVER, .35);
  // poses
  bridge.position.x = x; spins.forEach(w => { w.rotation.z = -x / R; }); drives.forEach(d => d.turn(-x / R)); trol.position.z = z; tw.forEach(w => { w.rotation.x = z / .13; });
  const top = GT + .85 + hst.position.y; hang.position.set(0, h, z); hang.visible = hst.visible; ropes.forEach((r, i) => { r.visible = hst.visible; r.scale.y = top - h - .45; r.position.y = (top + h + .45) / 2; r.position.z = z + (i % 2 ? .17 : -.17); });
  dr.rotation.x = -h * 3.4 + strain * .05 * Math.sin(t * 40); fan.rotation.z = -h * 22; hst.position.x = strain * .012 * Math.sin(t * 61);
  slings.visible = t > GRAB - .1;
  crate.visible = part === 0 || part === 3; heavy.visible = part === 1; tests.visible = part === 2;
  crate.position.set(t > GRAB ? x : 0, t > GRAB ? h - 1.5 - CR : FL, t > GRAB ? z : 0); heavy.position.set(0, FL + .03 * strain * Math.abs(Math.sin(t * 17)), 0); tests.position.set(0, h - 1.5 - TS, 0);
  const push = env(t, Tw(0, 'nobody') - .3, E(0) + .2, .3, .3), walk = move(t, T(1), HOIST + 1.2); man.position.set(lerp(-1.75, -5.4, walk) + .05 * push * Math.sin(t * 13), FL, lerp(1.0, 2.6, walk)); man.rotation.set(0, lerp(.9, 1.2, walk), -.2 * push, 'YXZ');
  const hit = t > STOP - .25 && part === 0, red = m => { m.color.set('#4a1512'); m.emissive.set('#ff2d1e'); m.emissiveIntensity = Math.sin(t * 16) > -.3 ? 2.4 : .5; }, grn = m => { m.color.set('#1d3b2a'); m.emissive.set('#2fd07a'); m.emissiveIntensity = .9; };
  arm.rotation.z = -.75 * ss(clamp((x + 2.08 - 7.2) / .2)) * (part === 0 ? 1 : 0); (hit ? red : grn)(swLamp); (part === 1 && t > OVER + .3 ? red : grn)(ovLamp);
  const lk = env(t, LINE + .3, W1 - .35, .35, .3); lineG.visible = sideG.visible = lk > 0; lineM.opacity = lk; lineG.scale.z = Math.max(.01, eo(seg(t, LINE + .3, LINE + 1.0))); const sk = eo(seg(t, LINE + 1.0, LINE + 1.45)); sideM.opacity = lk * clamp(sk * 3) * .95; sides.forEach(o => { o.scale.x = Math.max(.01, sk); });
  // camera and light rig follow the shot
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.fov = 2 * Math.atan(Math.tan(c[6] * Math.PI / 360) * H / FH) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  sun.position.set(c[3] + 5, c[4] + 15, c[5] + 9); sun.target.position.set(c[3], c[4], c[5]); rim.position.set(c[3] - 8, c[4] + 7, c[5] - 10); rim.target.position.copy(sun.target.position);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: .5, far: 60 }); sun.shadow.camera.updateProjectionMatrix();
  composer.render();

  // overlay
  g.clearRect(0, 0, W, H);
  const P = (a, b, c2) => V(a + x, b, c2), hy = GT + .12, w = (a, b, f = .25) => env(t, a, b, f, .2), Z = SP + .2;
  if (part === 0) {
    const q = w(Tw(0, 'nobody'), TITLE); if (q > 0) { const p = px(V(0, FL + CR + .1, 0)); to(V(0, FL + CR + .15, 0), V(0, FL + CR + 1.1, 0), 40, q, BAD); cross([p[0], p[1] - 60], 34, q * seg(t, Tw(0, 'lift'), Tw(0, 'lift') + .15)); }
    label('Electric hoist', V(.3, hy + 1.05, .1), 190, -170, w(HOIST, WIND + .1)); label('Motor', V(-.72, hy + .9, 1.1), -150, 210, w(Tw(1, 'motor') - .1, WIND + .4)); label('Wire rope', V(.13, 1.7, .17), 210, 130, w(Tw(1, 'motor') + .2, GRAB));
    { const a = w(UP - .2, T(3) - .1), k = eo(seg(t, UP - .2, UP + .3)); if (a > 0) { arrow(px(V(2.2, -3.4, 0)), px(V(2.2, lerp(-3.4, -.6, k), 0)), 40, a); arrow(px(V(2.2, -3.4, 0)), px(V(2.2, lerp(-3.4, -6.0, k), 0)), 40, a); alpha(a, () => { const p = px(V(2.2, -3.4, 0)); plate('Up and down only', p[0] + 215, p[1], 36); }); } }
    label('Trolley', V(.8, hy + .25, z + .75), 200, 190, w(TROL, LINE)); label('Bridge girder', V(.95, 1.3, 4.5), -190, 200, w(BEAM + .35, LINE));
    { const a = w(ROLLS, E(3) + .4); if (a > 0) to(V(-.4, hy + 1.8, z - .4), V(-.4, hy + 1.8, z + 2.0), 34, eo(a)); }
    alpha(lk, () => { const p = px(V(0, FL, 4.4)); plate('Reaches this line only', p[0] + 60, p[1] + 62, 36, ACC, '#121316'); });
    alpha(lk * sk, () => { for (const s of [1, -1]) { const p = px(V(s * 4.1, FL, 0)); cross(p, 30, 1); plate("Can't reach", p[0], p[1] + 84, 32); } });
    // where the wheels go: marked spots under the near end, then under the far end
    const s1 = w(E(4) + .3, W1 + .3, .2), s2 = w(W1 + .75, W2, .2); for (const q of [-1.6, 1.6]) { dashRing(P(q, R, Z), .56, s1, t); dashRing(P(q, R, -SP), .56, s2, t); }
    alpha(s1, () => { const p = px(P(0, -.35, Z)); plate('Wheels go here', p[0], p[1] + 30, 38, ACC, '#121316'); });
    for (const [a, zz] of [[W1, SP], [W2 - .25, -SP]]) { const q = w(a, a + 1.0); if (q > 0) for (const wx of [-1.6, 1.6]) to(P(wx, -1.7, zz), P(wx, -.35, zz), 34, q); }
    { const a = w(W2 + .3, T(6) - .15); label('Wheels', P(-1.6, .4, Z), 250, 130, a); label('Wheels', P(-1.6, .3, -SP + .25), -130, 200, a); }
    { const a = w(MOVE + .1, T(6) - .1), k = eo(seg(t, MOVE + .1, MOVE + .7)); if (a > 0) { const m = V(x + .9, 2.7, 0); arrow(px(m), px(V(m.x + 3.0 * k, 2.7, 0)), 40, a); alpha(a, () => { const p = px(m); plate('The whole beam moves', p[0], p[1] - 230, 38); }); } }
    { const a = w(T(6) + .25, RAILS - .2); alpha(a, () => { const p = px(P(-3, -.04, Z)), q = px(P(3, -.04, Z)), m = px(P(0, -.9, Z)); g.setLineDash([26, 18]); g.strokeStyle = BAD; g.lineWidth = 9; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); g.setLineDash([]); plate('No track under the wheels', m[0], m[1] + 20, 38); }); }
    label('Runway rail', V(3.2, 0, SP + .08), 40, 230, w(RAILS + .3, E(7) + .3)); label('Column', V(-2.7, -3.2, SP + .2), -130, 130, w(COLS + .35, E(7) + .3));
    { const a = w(T(8) + .3, E(8) + .5), k = eo(seg(t, T(8) + .3, T(8) + .9)), p = px(V(RE, 0, SP)); if (a > 0) { arrow(px(P(.6, 2.6, SP)), px(V(x + .6 + 2.6 * k, 2.6, SP)), 38, a, BAD); alpha(a, () => plate('End of the rail', p[0] - 40, p[1] + 190, 38)); label('', V(RE - .05, 0, SP), -40, 160, 0); dashRing(V(RE, .2, SP), .7, a, t); } }
    label('Limit switch', P(2.08, 1.0, SP + .5), -210, -190, w(LIM, STOP + .5)); alpha(w(STOP - .2, HEAVY - .1), () => { const p = px(P(2.08, 1.0, SP + .5)); plate('Travel stops', p[0] - 170, p[1] - 330, 38, ACC, '#121316'); }); label('End stop', V(RE - .3, .9, SP + .25), -30, -240, w(STOP, HEAVY - .1));
  } else if (part === 1) {
    const a = w(HEAVY + .5, T(11) - .15), sh = 6 * Math.sin(t * 40) * strain; if (a > 0) { to(V(0, FL + HV + 2.4, 1.2), V(0, FL + HV + 4.0, 1.2), 40, a, BAD); const p = px(V(0, FL + HV + 2.3, 1.2)); alpha(a, () => plate('Too heavy', p[0] + 210 + sh, p[1] - 30, 42, BAD, '#121316')); }
    label('Overload protection', V(.8, hy + .75, .7), 150, -200, w(OVER, OVER + 1.0)); alpha(w(OVER + .45, TEST - .1), () => plate('Lifting stopped', W / 2, 560, 44, ACC, '#121316'));
  } else if (part === 2) label('Test weights', V(1.1, h - 2.4, .85), 170, 150, w(TEST + .3, DONE - .1));
  let dip = 0; for (const q of CUTS) dip = Math.max(dip, 1 - Math.abs(t - q) / .12); alpha(dip, () => { g.fillStyle = '#0d0e10'; g.fillRect(0, 0, W, H); });
  alpha(w(T(1), T(2), .3), () => { font(500, 25); g.fillStyle = 'rgba(241,239,233,.7)'; g.textAlign = 'center'; g.fillText('Simplified order. Real design starts with load, span, height and duty.', W / 2, 1690); });
  frame(t);
};

// ---------- sound events for mix.py ----------
window.EV = [
  { type: 'music', t: 0, a: T(8), b: TEST, end: BRAND }, { type: 'card', t: .2 }, { type: 'strain', t: Tw(0, 'nobody') - .2, t1: E(0) + .3 },
  ...[HOIST, TROL, BEAM + .35, W1 + .35, W2, RAILS + .3, COLS + .5, LIM, STOP, OVER].map(t => ({ type: 'clank', t })), ...[2, 4, 6, 8, 10, 13].map(i => ({ type: 'tick', t: T(i) })), ...CUTS.map(t => ({ type: 'whoosh', t })),
  { type: 'motor', kind: 'hoist', t: WIND - .35, t1: GRAB }, { type: 'motor', kind: 'hoist', t: UP - .15, t1: DOWN + .6 }, { type: 'motor', kind: 'ct', t: ROLLS, t1: E(4) }, { type: 'roll', t: MOVE, t1: E(5) + .3 }, { type: 'roll', t: FAR - .4, t1: E(8) }, { type: 'jolt', t: STOP - .15 },
  { type: 'strain', t: HEAVY + .3, t1: T(11) }, { type: 'alarm', t: OVER + .3, t1: OVER + 1.5 }, { type: 'motor', kind: 'hoist', t: LIFT, t1: E(12) }, { type: 'roll', t: DONE, t1: DUR - .5 },
];
await logo.decode();
{ const b = brand.image.getContext('2d'); b.clearRect(0, 0, 2048, 200); b.fillStyle = '#17181a'; b.font = '800 128px Inter'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.letterSpacing = '12px'; b.fillText('NEWTON CRANE INDUSTRIES', 1024, 100); brand.needsUpdate = true; }
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
