// How do you build a crane for one workstation? 1080x1920. Problem, then the part that solves it; every part stays, so the jib crane grows.
// Look, materials, lights and text style from the approved Episode 27 rebuild. The picture is a pure function of t.
// Illustrative model: no real dimensions, speeds, swing angles, ratings or test loads are shown.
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
const HEAD = '#f2b21b', RED = '#ff4148', ACC = '#ff6b3d', BAD = '#ff5a4e', GOOD = '#42d683', INK = '#f1efe9', BOX = 'rgba(12,13,15,.95)';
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
function gear(p, r, N, m, x, y, z) {
  const g = group(p, x, y, z), s = new THREE.Shape(), a = .02;
  for (let i = 0; i < N; i++) for (const [k, q] of [[-.27, -a], [-.13, a], [.13, a], [.27, -a]]) { const an = (i + k) * TAU / N, x1 = Math.cos(an) * (r + q), y1 = Math.sin(an) * (r + q); (i || k > -.27) ? s.lineTo(x1, y1) : s.moveTo(x1, y1); }
  if (r > .2) for (let i = 0; i < 4; i++) s.holes.push(hole(Math.cos(i * TAU / 4 + .4) * r * .58, Math.sin(i * TAU / 4 + .4) * r * .58, r * .17));
  add(g, extr(s, .1), m, 0, 0, -.05); cyl(g, r * .28, .15, M.dark, 'z', 0, 0, 0); return g;
}

await Promise.all([500, 600, 700, 800, 900].map(w => document.fonts.load(`${w} 40px Inter`)));

// ---------- factory ----------
const floorTex = canvasTex(1024, 1024, (g, w) => {               // concrete slabs with joints and light wear
  g.fillStyle = '#34373c'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 5000; i++) { const v = Math.random(); g.fillStyle = v > .5 ? 'rgba(255,255,255,.02)' : 'rgba(0,0,0,.02)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * w, 3 + Math.random() * 22, 2 + Math.random() * 9, Math.random() * 3, 0, TAU); g.fill(); }
  g.strokeStyle = '#222428'; g.lineWidth = 5; g.strokeRect(0, 0, w, w);
}); floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(24, 16);
const SP = 5, FL = -6.4, world = group(scene), PIT = { x: 1.7, back: 1.3, front: 2.5 };
let solidFloor, cutFloor;
{
  const wallPost = mat('#1d2024', .1, .8);
  const f = add(world, new THREE.PlaneGeometry(120, 80), mat('#ffffff', 0, .85, { map: floorTex }), 0, FL, 0); f.rotation.x = -Math.PI / 2; f.castShadow = false;
  solidFloor = f;
  { // the same floor with an opening, for the cut-away view of the foundation
    const s = new THREE.Shape(); [[-60, -40], [60, -40], [60, 40], [-60, 40]].forEach((a, i) => i ? s.lineTo(...a) : s.moveTo(...a));
    const h = new THREE.Path(); [[-PIT.x, -PIT.front], [-PIT.x, PIT.back], [PIT.x, PIT.back], [PIT.x, -PIT.front]].forEach((a, i) => i ? h.lineTo(...a) : h.moveTo(...a)); s.holes.push(h);
    const geo = new THREE.ShapeGeometry(s), uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 60) / 120, (p.getY(i) + 40) / 80);
    cutFloor = add(world, geo, f.material, 0, FL, 0); cutFloor.rotation.x = -Math.PI / 2; cutFloor.castShadow = false;
  }
  for (const s of [-1, 1]) {
    for (let x = -27.5; x <= 28; x += 5) if (s < 0) box(world, .34, 16, .34, wallPost, x, FL + 8, s * (SP + 1.4));
    box(world, 60, .01, .14, mat('#9a7216', 0, .8), 0, FL + .006, s * 3.7).castShadow = false;
  }
  const win = mat('#141b22', .1, .6, { emissive: '#5f7f9c', emissiveIntensity: .07 }), wall = mat('#17191c', 0, .95);
  box(world, 70, 24, .1, wall, 0, FL + 12, -9).castShadow = false;
  for (let x = -34; x <= 34; x += .5) box(world, .05, 24, .05, wall, x, FL + 12, -8.93).castShadow = false;            // sheeting ribs
  for (let x = -30; x <= 30; x += 5) { box(world, 3.6, 2.2, .08, win, x, 4.4, -8.9).castShadow = false; for (const k of [-.6, .6]) box(world, .06, 2.2, .1, M.grey, x + k, 4.4, -8.87).castShadow = false; box(world, 3.7, .08, .12, M.grey, x, 3.28, -8.87).castShadow = false; }
  for (const [x, z] of [[-8.4, -4.6], [-9.8, -4.4], [8.4, -4.7]]) for (let i = 0; i < 4; i++) box(world, 1.2, .2, 1.1, i % 2 ? mat('#5a4932', 0, .9) : mat('#4d3e2a', 0, .9), x, FL + .11 + i * .215, z);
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
// ---------- layout (illustrative): column at the origin, floor-relative heights; th is the swing angle, positive towards the camera ----------
const HA = 4.3, LEN = 4.6, RP = 3.2, DEG = Math.PI / 180;           // underside of the arm, arm length, working radius
const polar = (r, th, y = 0) => V(r * Math.cos(th * DEG), FL + y, r * Math.sin(th * DEG));
const base = group(world, 0, FL, 0);
const concrete = mat('#8d8a83', 0, .92, { roughnessMap: grain }), soil = mat('#2a2119', 0, 1), blue = paint('#3a6187'), cream = paint('#b9bec2'), glass = mat('#0e1a22', .4, .08, { clearcoat: 1 });
const stencil = (txt, col, size = 250) => mat('#ffffff', 0, .8, { transparent: true, map: canvasTex(512, 384, (g, w, h) => { g.fillStyle = col; g.font = `900 ${size}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 10); }) });

// ---------- foundation in its cut-away pit, anchor bolts ----------
const pit = group(base), found = group(base);
{
  const D = 2.0, zc = (PIT.front - PIT.back) / 2, len = PIT.front + PIT.back;
  box(pit, PIT.x * 2, .1, len, soil, 0, -D - .05, zc); box(pit, PIT.x * 2, D, .1, soil, 0, -D / 2 - .01, -PIT.back - .05);
  for (const s of [-1, 1]) box(pit, .1, D, len, soil, s * (PIT.x + .05), -D / 2 - .01, zc);
  for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, r = .03 + Math.random() * .06; add(pit, new THREE.DodecahedronGeometry(r), soil, s * (PIT.x - .02), -Math.random() * (D - .2) - .1, -PIT.back + Math.random() * len); }
  box(found, 2.3, 1.6, 2.1, concrete, 0, -.81, 0);
  const stone = mat('#6f6c66', 0, .9);
  for (let i = 0; i < 260; i++) add(found, new THREE.DodecahedronGeometry(.012 + Math.random() * .016), stone, Math.random() * 2.2 - 1.1, -.08 - Math.random() * 1.45, 1.05);
}
const anchors = group(base);
for (const x of [-.42, .42]) for (const z of [-.42, .42]) cyl(anchors, .04, .34, M.steel, 'y', x, .1, z);
const nuts = group(base);
for (const x of [-.42, .42]) for (const z of [-.42, .42]) { cyl(nuts, .09, .02, M.steel, 'y', x, .15, z); add(nuts, new THREE.CylinderGeometry(.072, .072, .08, 6), M.dark, x, .2, z); }

// ---------- column: base plate, gussets, fixed collar that carries the swing stops ----------
const column = group(base);
{
  box(column, 1.12, .11, 1.12, M.yellow, 0, .065, 0);
  cyl(column, .3, HA + .9, M.yellow, 'y', 0, (HA + .9) / 2 + .1, 0);
  for (let i = 0; i < 4; i++) { const g2 = group(column); g2.rotation.y = i * Math.PI / 2; const s = new THREE.Shape(); s.moveTo(.29, .11); s.lineTo(.56, .11); s.lineTo(.29, .72); s.closePath(); add(g2, extr(s, .04, .006), M.yellow, 0, 0, -.02); }
  cyl(column, .36, .07, M.yellow, 'y', 0, .16, 0);
  cyl(column, .47, .12, M.dark, 'y', 0, HA - .5, 0); for (let i = 0; i < 10; i++) bolt(column, 'y', Math.cos(i * TAU / 10) * .39, HA - .43, Math.sin(i * TAU / 10) * .39, .028);
}
// ---------- swing stops on the fixed collar; the arm meets them ----------
const TMIN = -90, TMAX = 205;
const STOPR = .95, STOPA = 19;                                     // a buffer post on a bracket, placed where the side of the arm meets it
const stops = [TMIN - STOPA, TMAX + STOPA].map(a => { const g2 = group(base), h = group(g2); g2.rotation.y = -a * DEG; box(h, .72, .12, .24, M.orange, .74, HA - .5, 0); box(h, .2, .72, .2, M.orange, STOPR, HA - .1, 0); for (const z of [-.115, .115]) box(h, .18, .28, .05, M.black, STOPR, HA + .1, z); for (const x of [.56, .72]) bolt(h, 'y', x, HA - .43, 0, .04); return h; });

// ---------- turning part: head, jib arm, tie rod ----------
const slew = group(base), head = group(slew), armG = group(slew);
{
  cyl(head, .42, 1.3, M.yellow, 'y', 0, HA + .35, 0); for (const y of [HA - .3, HA + 1.0]) cyl(head, .46, .09, M.dark, 'y', 0, y, 0);
  cyl(head, .34, .12, M.yellow, 'y', 0, HA + 1.11, 0); cyl(head, .13, .18, M.steel, 'y', 0, HA + 1.24, 0); for (let i = 0; i < 8; i++) bolt(head, 'y', Math.cos(i * TAU / 8) * .27, HA + 1.18, Math.sin(i * TAU / 8) * .27, .025);
  for (const z of [-.2, .2]) box(head, .2, .56, .07, M.yellow, .38, HA + .24, z);
  const tie = V(3.3, HA + .5, 0), top = V(.3, HA + 1.12, 0);
  tube(head, [top, tie], .035, M.steel, 2); for (const p of [top, tie]) cyl(head, .08, .14, M.dark, 'z', p.x, p.y, 0);
}
const brand = canvasTex(2048, 200, () => {});
{
  const x0 = .46, len = LEN - x0, mid = x0 + len / 2;
  for (const y of [HA + .028, HA + .392]) box(armG, len, .056, .4, M.yellow, mid, y, 0);
  box(armG, len, .32, .05, M.yellow, mid, HA + .21, 0);
  box(armG, .07, .44, .42, M.yellow, x0 + .03, HA + .21, 0); box(armG, .05, .42, .4, M.yellow, LEN, HA + .21, 0);
  box(armG, .2, .14, .1, M.yellow, 3.3, HA + .45, 0);
  for (const x of [.8, 4.35]) for (const z of [-.09, .09]) box(armG, .03, .31, .14, M.yellow, x, HA + .21, z);
  for (const y of [HA + .08, HA + .34]) for (const z of [-.13, .13]) bolt(armG, 'x', x0 + .08, y, z, .028);
  for (const x of [.62, LEN - .08]) box(armG, .08, .12, .36, M.black, x, HA + .11, 0);      // trolley end stops
  const b = add(armG, new THREE.PlaneGeometry(2.9, .283), mat('#ffffff', 0, .6, { map: brand, transparent: true }), 2.6, HA + .21, .03); b.castShadow = false;
}

// ---------- trolley / fixed clamp, electric hoist (motor, gearbox, grooved drum), hook block ----------
const carriage = group(slew), clamp0 = group(carriage), trolley = group(carriage), sides = [], tw = [], hoist = group(carriage);
{
  for (const s of [-1, 1]) {
    box(clamp0, .34, .3, .05, M.dark, 0, HA - .08, s * .235); box(clamp0, .34, .04, .14, M.dark, 0, HA + .075, s * .17); for (const x of [-.11, .11]) bolt(clamp0, 'z', x, HA - .1, s * .275, .03);
    const side = group(trolley); sides.push(side);
    box(side, .72, .38, .06, M.gearbox, 0, HA + .02, s * .255); box(side, .76, .05, .09, M.yellow, 0, HA + .22, s * .265);
    for (const x of [-.22, .22]) { const w = group(side, x, HA + .145, s * .13); tw.push(w); cyl(w, .09, .08, M.steel, 'z', 0, 0, 0); cyl(w, .108, .018, M.steel, 'z', 0, 0, -s * .045); box(w, .13, .024, .006, M.orange, 0, 0, s * .044); cyl(side, .035, .14, M.dark, 'z', x, HA + .145, s * .19); bolt(side, 'z', x, HA + .145, s * .29, .04); }
    for (const x of [-.3, .3]) bolt(side, 'z', x, HA - .1, s * .29, .028);
  }
  for (const g2 of [clamp0, trolley]) box(g2, .22, .1, .52, M.dark, 0, HA - .2, 0);
  for (const z of [-.1, .1]) box(hoist, .2, .2, .04, M.yellow, 0, HA - .3, z); cyl(hoist, .04, .26, M.steel, 'z', 0, HA - .26, 0);
  box(hoist, 1.0, .08, .34, M.yellow, 0, HA - .36, 0);
}
const DY = HA - .58, dr = group(hoist, 0, DY, 0), fan = group(hoist, .88, DY, 0);
{
  const pts = []; for (let i = 0; i <= 160; i++) { const u = i / 160; pts.push(new THREE.Vector2(.15 + .008 * Math.abs(Math.sin(u * 18 * Math.PI)), -.25 + u * .5)); }
  add(dr, new THREE.LatheGeometry(pts, 48), M.steel).rotation.z = Math.PI / 2;
  const hx = []; for (let k = 0; k <= 240; k++) { const u = k / 240, a = u * 8 * TAU; hx.push(V(-.19 + u * .38, .165 * Math.cos(a), .165 * Math.sin(a))); } tube(dr, hx, .012, M.rope, 600);
  for (const x of [-.26, .26]) { cyl(dr, .2, .03, M.dark, 'x', x, 0, 0); box(dr, .034, .09, .045, M.orange, x, .14, 0); }
  for (const x of [-.3, .3]) box(hoist, .05, .46, .36, M.yellow, x, DY + .02, 0);
  box(hoist, .24, .46, .44, M.gearbox, -.44, DY, 0); box(hoist, .03, .5, .48, M.gearbox, -.34, DY, 0); for (const y of [-.16, .16]) for (const z of [-.15, .15]) bolt(hoist, 'x', -.57, DY + y, z, .025);
  cyl(hoist, .19, .42, M.motor, 'x', .55, DY, 0); cyl(hoist, .215, .04, M.motor, 'x', .34, DY, 0); cyl(hoist, .2, .1, M.dark, 'x', .82, DY, 0);
  for (let i = 0; i < 18; i++) { const a = i * TAU / 18, b = box(hoist, .36, .012, .04, M.motor, .55, DY + Math.sin(a) * .2, Math.cos(a) * .2); b.rotation.x = -a; }
  box(hoist, .2, .12, .18, M.gearbox, .55, DY + .22, 0);
  for (let i = 0; i < 6; i++) { const b = box(fan, .01, .15, .03, M.white, 0, Math.cos(i * TAU / 6) * .09, Math.sin(i * TAU / 6) * .09); b.rotation.x = i * TAU / 6; }
}
const hang = group(slew), hb = group(hang), ropes = [-.1, .1].map(x => cyl(slew, .014, 1, M.rope, 'y', x, 0, 0));
{
  hb.scale.setScalar(.55);
  const sp = new THREE.Shape(); sp.moveTo(-.2, .22); sp.lineTo(.2, .22); sp.lineTo(.26, .1); sp.lineTo(.2, -.26); sp.lineTo(-.2, -.26); sp.lineTo(-.26, .1); sp.closePath();
  const q = group(hb, 0, .42, 0);
  for (const x of [-.21, .17]) add(q, extr(sp, .03, .006), M.yellow, x, 0, 0).rotation.y = Math.PI / 2;
  for (const x of [-.09, .09]) { cyl(q, .2, .05, M.steel, 'x', x, .04, 0); for (const s of [-1, 1]) cyl(q, .225, .015, M.steel, 'x', x + s * .032, .04, 0); }
  cyl(q, .05, .5, M.dark, 'x', 0, .04, 0); box(q, .4, .14, .2, M.dark, 0, -.24, 0); for (const x of [-.225, .225]) for (const y of [-.12, -.2]) box(q, .012, .035, .36, M.black, x, y, 0).rotation.x = .5;
  cyl(q, .055, .16, M.steel, 'y', 0, -.36, 0);
  tube(q, [[0, -.42], [0, -.5], [.09, -.57], [.17, -.68], [.15, -.82], [.02, -.9], [-.12, -.85], [-.18, -.73], [-.17, -.66]].map(a => V(a[0], a[1], 0)), .052, M.steel, 60); add(q, new THREE.SphereGeometry(.052, 16, 12), M.steel, -.17, -.66, 0); box(q, .025, .22, .05, M.orange, -.085, -.59, 0).rotation.z = -.85;
}

// ---------- the parts to be lifted (machined housings on pallets), test weights, the machine ----------
const wood = paint('#8a6a42', { clearcoat: 0, roughness: .85 });
function pallet(p, x, z, ry = 0) { const g2 = group(p, x, 0, z); g2.rotation.y = ry; for (const k of [-.5, -.17, .17, .5]) box(g2, .25, .07, 1.3, wood, k, .265, 0); for (const a of [-.55, 0, .55]) box(g2, 1.3, .16, .14, wood, 0, .15, a); for (const k of [-.55, 0, .55]) box(g2, .18, .07, 1.3, wood, k, .035, 0); return g2; }
function housing(p) {                                            // stands on y 0 of its group; lifting eye at the top
  const g2 = group(p);
  cyl(g2, .55, .16, M.load, 'y', 0, .08, 0); cyl(g2, .42, .3, M.gearbox, 'y', 0, .31, 0); cyl(g2, .47, .1, M.load, 'y', 0, .5, 0); cyl(g2, .17, .07, M.steel, 'y', 0, .58, 0);
  for (let i = 0; i < 10; i++) { bolt(g2, 'y', Math.cos(i * TAU / 10) * .49, .175, Math.sin(i * TAU / 10) * .49, .03); bolt(g2, 'y', Math.cos(i * TAU / 10 + .3) * .39, .565, Math.sin(i * TAU / 10 + .3) * .39, .022); }
  for (let i = 0; i < 6; i++) { const r = box(g2, .14, .28, .06, M.gearbox, Math.cos(i * TAU / 6) * .45, .3, Math.sin(i * TAU / 6) * .45); r.rotation.y = -i * TAU / 6; }
  cyl(g2, .07, .06, M.dark, 'y', 0, .63, 0); add(g2, new THREE.TorusGeometry(.085, .028, 12, 28), M.steel, 0, .72, 0);
  return g2;
}
const pal = pallet(base, RP, 0), part = housing(world);
const others = group(base);
for (const [a, k] of [[62, 0], [-52, 1]]) {
  const q = pallet(others, RP * Math.cos(a * DEG), RP * Math.sin(a * DEG), -a * DEG);
  if (k) { const h = housing(q); h.position.y = .3; h.scale.setScalar(.85); }
  else { gear(q, .45, 36, M.steel, 0, .42, 0).rotation.x = -Math.PI / 2; gear(q, .28, 22, M.brass, 0, .55, 0).rotation.x = -Math.PI / 2; cyl(q, .12, .5, M.steel, 'y', 0, .55, 0); add(q, new THREE.TorusGeometry(.085, .028, 12, 28), M.steel, 0, .88, 0); }
}
const tests = group(world);
for (let i = 0; i < 3; i++) { box(tests, 1.3, .32, 1.0, i % 2 ? M.motor : M.gearbox, 0, .18 + i * .36, 0); for (const x of [-.45, .45]) box(tests, .1, .04, .8, M.dark, x, .36 + i * .36, 0); const f = add(tests, new THREE.PlaneGeometry(.6, .45), stencil('TEST', '#ffffff', 170), 0, .18 + i * .36, .506); f.castShadow = false; }
for (const x of [-1, 1]) for (const z of [-1, 1]) tube(tests, [V(0, 1.6, 0), V(x * .55, 1.1, z * .4)], .018, M.dark, 2);
const MC = polar(RP, 150), machine = group(base, MC.x, 0, MC.z); machine.rotation.y = Math.atan2(-MC.x, -MC.z);
{
  const m = machine;                                             // local +z faces the column; the table takes the part, the enclosure stands behind it
  box(m, 1.5, .16, 1.3, M.dark, 0, .08, 0); box(m, .9, .8, .8, blue, 0, .56, 0); box(m, 1.3, .14, 1.2, M.steel, 0, 1.03, 0);
  for (const z of [-.4, -.13, .13, .4]) box(m, 1.3, .006, .05, M.dark, 0, 1.101, z);
  for (const x of [-.35, .35]) for (const y of [.3, .8]) bolt(m, 'z', x, y, .41, .03);
  box(m, 2.3, 2.3, 1.0, blue, 0, 1.15, -1.2); box(m, 2.34, .22, 1.04, cream, 0, 2.38, -1.2); box(m, 1.25, .95, .05, M.dark, -.35, 1.65, -.69); box(m, 1.08, .78, .02, glass, -.35, 1.65, -.66);
  box(m, .06, .8, .08, M.steel, .34, 1.65, -.64); box(m, .5, .78, .12, cream, .76, 1.6, -.66); box(m, .38, .28, .02, glass, .76, 1.8, -.59);
  for (let i = 0; i < 9; i++) cyl(m, .03, .03, [M.white, M.orange, M.dark][i % 3], 'z', .63 + (i % 3) * .13, 1.52 - Math.floor(i / 3) * .11, -.59);
  cyl(m, .05, .35, M.steel, 'y', .9, 2.66, -1.45); cyl(m, .075, .14, new THREE.MeshStandardMaterial({ color: '#1d3b2a', emissive: '#2fd07a', emissiveIntensity: .7 }), 'y', .9, 2.9, -1.45);
  cyl(m, .13, .5, M.steel, 'y', 0, 1.9, -.55); cyl(m, .05, .25, M.dark, 'y', 0, 1.55, -.55);
}
// ---------- the nearby building column ----------
const NC = polar(3.9, -110), near = group(base, NC.x, 0, NC.z);
{ for (const z of [-.22, .22]) box(near, .46, 5.4, .07, M.pale, 0, 2.7, z); box(near, .07, 5.4, .4, M.pale, 0, 2.7, 0); box(near, .8, .08, .8, M.grey, 0, .04, 0); for (const x of [-.3, .3]) for (const z of [-.3, .3]) bolt(near, 'y', x, .09, z, .05); for (let i = 0; i < 6; i++) box(near, .52, .18, .56, i % 2 ? M.black : M.yellow, 0, .18 + i * .18, 0); }
const man = worker(0, 0);
// ---------- covered floor area ----------
const flat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
const areaM = flat(ACC, .34), area = add(world, new THREE.BufferGeometry(), areaM, 0, FL + .03, 0); area.rotation.x = -Math.PI / 2; area.castShadow = area.receiveShadow = false;
let areaKey = '';
function sector(a, b, k) {                                        // between swing angles a and b, inner to outer trolley reach
  area.visible = k > 0 && b - a > .5; areaM.opacity = .34 * k; if (!area.visible) return;
  const key = a.toFixed(2) + ' ' + b.toFixed(2); if (key === areaKey) return; areaKey = key;
  area.geometry.dispose(); area.geometry = new THREE.RingGeometry(1.4, 4.35, 96, 1, -b * DEG, (b - a) * DEG);
}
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
const HOIST = Tw(1, 'hoist'), ARM = Tw(3, 'arm'), JIB = Tw(3, 'jib'), MARK = T(5), FOUND = MARK + .75, COL = Tw(5, 'column'), BOLT = Tw(5, 'bolted'), FNAME = Tw(5, 'foundation'),
  STUCK = T(6), TROL = Tw(7, 'trolley'), MOVES = Tw(7, 'moves'), SIDE = T(8), SWING = Tw(9, 'swing'), HIT = Tw(10, 'into'), SPOT = T(11), STOP = Tw(11, 'swing'),
  TEST = T(12) - .02, LIFT = Tw(12, 'test'), DONE = T(13) - .16;
const PITEND = STUCK - .16, WIDE = SIDE - .14;
const CUTS = [PITEND, WIDE, TEST, DONE];                          // short dark dips where the set-up changes
const K = keys => t => { let v = keys[0][1]; for (let i = 1; i < keys.length && t > keys[i - 1][0]; i++) v = lerp(keys[i - 1][1], keys[i][1], ss(seg(t, keys[i - 1][0], keys[i][0]))); return v; };
const move = (t, a, b) => ss(seg(t, a, b));
// swing angle, trolley radius, hook height for the three set-ups: build, load test, at work
const TH = K([[0, 0], [SWING - .2, 0], [SWING + .95, 150], [SWING + 1.05, 150], [E(9) + .85, -55], [T(10, 2), -55], [HIT + .45, -104], [E(10) + .3, -104], [SPOT + .1, -62], [STOP + .05, -62], [STOP + .65, -90]]);
const RR = K([[0, RP], [MOVES + .3, RP], [MOVES + 1.05, 1.7], [E(7) + .9, 4.15], [E(8) - .9, RP]]);
const HH = K([[0, 3.0], [E(1) - .45, 3.0], [E(1) + .4, 1.27], [STUCK + .1, 1.27], [STUCK + .9, 2.45], [E(6) - .2, 2.45], [E(6) + .45, 1.27], [TROL + .35, 1.27], [MOVES + .35, 2.6], [E(8) - .9, 2.6], [E(8) - .35, 1.27], [E(8) - .2, 1.27], [E(8) + .55, 3.0]]);
const TH2 = K([[DONE, 0], [DONE + .5, 0], [E(13) + 2.4, 150]]), RR2 = K([[DONE, RP], [DONE + 1.8, 2.5], [E(13) + 2.4, RP]]), HH2 = K([[DONE, 2.6], [DUR - 2.0, 2.6], [DUR - .7, 2.07]]);
const HT = K([[TEST, 1.84], [LIFT, 1.84], [E(12) - .1, 2.75]]);
// ---------- camera [camera xyz, target xyz, fov] ----------
const view = (x, y, z, az, el, d, fov = 36) => [x + d * Math.cos(el * DEG) * Math.sin(az * DEG), FL + y + d * Math.sin(el * DEG), z + d * Math.cos(el * DEG) * Math.cos(az * DEG), x, FL + y, z, fov];
const HO = view(3.2, 2.4, 0, 14, 11, 11.5), AR = view(2.1, 3.0, 0, 10, 9, 14), SU = view(1.9, 2.4, 0, 16, 13, 15), ST = view(2.2, 2.4, 0, 6, 10, 13.5),
  TR = view(2.5, 3.0, 0, 3, 7, 13), TOP = view(0, 1.0, -.1, 0, 76, 21), STP = view(-.5, 4.0, -1.3, -14, 68, 14);
const CAMS = [
  [0, track([[0, view(.1, 1.6, .5, 4, 23, 17)], [E(0), view(.2, 1.6, .5, 11, 21, 15.8)], [HOIST - .2, HO], [E(1) + .4, HO], [T(2) + .6, view(3.2, 3.0, 0, 8, 8, 11.5)], [E(2) + .2, view(3.2, 3.0, 0, 8, 8, 11.5)], [ARM - .1, AR], [E(3) + .3, AR], [T(4) + .5, SU], [E(4) + .1, SU],
    [FOUND - .1, view(.1, -.2, .5, 17, 31, 12.5)], [COL - .2, view(.1, -.1, .5, 17, 30, 12.8)], [BOLT + .2, view(.3, .5, .4, 20, 27, 11)], [FNAME + .2, view(1.3, 1.5, .2, 14, 20, 17)], [PITEND, view(1.4, 1.6, .2, 13, 19, 17)]])],
  [PITEND, track([[PITEND, ST], [E(6) + .2, ST], [TROL - .1, view(2.9, 3.6, 0, 16, 9, 9)], [MOVES + .1, view(2.9, 3.6, 0, 14, 9, 9.3)], [MOVES + .8, TR], [WIDE, TR]])],
  [WIDE, track([[WIDE, view(.9, .8, 0, 0, 52, 20)], [E(8), view(.9, .8, 0, 0, 56, 19.5)], [SWING - .1, TOP], [E(10) + .4, TOP], [SPOT + .45, STP], [E(11) + .3, view(-.5, 4.0, -1.4, -10, 70, 13.6)], [TEST, view(-.5, 4.0, -1.4, -8, 70, 13.5)]])],
  [TEST, track([[TEST, view(2.0, 2.2, 0, 16, 13, 14.5)], [DONE, view(2.0, 2.2, 0, 8, 12, 13.5)]])],
  [DONE, track([[DONE, view(.2, 1.9, .4, 16, 22, 19.5)], [DUR, view(-.1, 1.9, .4, 5, 27, 19)]])],
];
// one card per phrase, shown briefly: red cross = the problem, green tick = the part that solves it
const CARD = [null, ['Add an electric hoist', 1], ['Nothing to hang from', 0], ['Add an arm: the jib', 1], ['The arm needs support', 0], ['Column and foundation', 1], ['Stuck at one point', 0], ['Add a trolley', 1],
  ['What about either side?', 0], ['Let the arm swing', 1], ['What if it hits something?', 0], ['Add swing stops', 1], ['Load test first', 1], ['You built a jib crane!', 1]];

const TITLE = T(1) - .15;                                         // the question leaves here, for good
function frame(t) {
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const lw = 141; alpha(.7, () => g.drawImage(logo, 64, 84, lw, lw * logo.height / logo.width));   // client: transparent PNG, top left, 70% opacity
  alpha(1 - seg(t, TITLE - .35, TITLE), () => { rich([['How do you build a crane']], 330, 800, 70, 1000); rich([['for one workstation?', 1]], 420, 800, 84, 1000); });
  const i = CARD.findLastIndex((c, k) => c && t >= T(k) - .05);
  if (i > 0 && t < BRAND) alpha(env(t, T(i) - .05, Math.min(T(i) + 2.3, (i < 13 ? T(i + 1) : BRAND) - .05, i === 7 ? MOVES : DUR), .18, .25), () => {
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
const tag = (txt, v, a, dx = 0, dy = 0, s = 36, bg = ACC, ink = '#121316') => alpha(a, () => { const p = px(v); plate(txt, p[0] + dx, p[1] + dy, s, bg, ink); });
// curved arrow round the column, from swing angle a to b
function arc(a, b, r, y, k, col = ACC, dash = false) {
  if (k <= .003 || Math.abs(b - a) < 10) return; const n = 48, pts = [...Array(n + 1)].map((_, i) => px(polar(r, lerp(a, b, i / n), y)));
  alpha(k, () => {
    g.lineCap = g.lineJoin = 'round'; if (dash) g.setLineDash([24, 18]);
    for (const [c, w] of [['#fff', 19], [col, 11]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.slice(0, -2).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }
    g.setLineDash([]); arrow(pts[n - 5], pts[n], 16, 1, col);
  });
}
const engNote = (a, y = 1405) =>alpha(a, () => { font(500, 27); const l = ['Foundation, swing angle and stops depend', "on the crane's design and the site."]; g.fillStyle = 'rgba(12,13,15,.7)'; g.beginPath(); g.roundRect(W / 2 - 310, y - 44, 620, 88, 18); g.fill(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; l.forEach((s, i) => g.fillText(s, W / 2, y - 17 + i * 36)); });

// ---------- render(t) ----------
window.DUR = DUR;
window.render = t => {
  t = clamp(t, 0, DUR); const c = CAMS[CAMS.findLastIndex(q => t >= q[0])][1](t);
  const mode = t >= DONE ? 2 : t >= TEST ? 1 : 0;
  const th = mode === 2 ? TH2(t) : mode === 1 ? 0 : TH(t), r = mode === 2 ? RR2(t) : mode === 1 ? RP : RR(t), h = mode === 2 ? HH2(t) : mode === 1 ? HT(t) : HH(t);
  const sag = -.22 * env(t, T(4) + .3, MARK + .2, .5, .3) * (1 + .12 * Math.sin(t * 8));
  // parts arrive: hoist and arm from above, foundation from below, column and head from above, trolley sides close on the flange, stops from outside
  const land = (a, d = .45) => 1 - back(seg(t, a - d, a), 1.1), on = (o, a) => { o.visible = t > a; };
  const drop = 3.5 * land(HOIST, .55);
  on(hoist, HOIST - .55); hoist.position.y = drop; hang.visible = hoist.visible; ropes.forEach(o => { o.visible = hoist.visible; });
  on(clamp0, ARM + .25); clamp0.visible &&= t < TROL; on(trolley, TROL - .45);
  sides.forEach((o, i) => { o.position.z = (i ? 1 : -1) * .9 * land(TROL, .4); });
  on(armG, ARM - .5); armG.position.set(-3 * land(ARM + .15, .65), 2.5 * land(ARM + .15, .65) + sag, 0);
  on(found, FOUND - .6); found.position.y = -1.9 * (1 - eo(seg(t, FOUND - .6, FOUND))); on(anchors, FOUND - .05);
  on(column, COL - .45); column.position.y = 6 * land(COL + .15, .6); on(head, COL - .1); head.position.y = 4 * land(COL + .45, .5); on(nuts, BOLT); nuts.position.y = .5 * land(BOLT + .3, .3);
  stops.forEach((o, i) => { on(o, STOP - .4 + i * .08); o.position.x = 1.4 * land(STOP + i * .08, .4); });
  const cut = t >= MARK - .1 && t < PITEND; cutFloor.visible = pit.visible = cut; solidFloor.visible = !cut; if (!cut) found.visible = false;
  others.visible = near.visible = t >= WIDE;
  // poses
  slew.rotation.y = -th * DEG; carriage.position.set(r, sag, 0); tw.forEach(w => { w.rotation.z = -r / .09; });
  dr.rotation.x = -h * 6; fan.rotation.x = -h * 30;
  hang.position.set(r, h + sag + drop, 0); const top = DY + drop, low = h + .3 + drop;
  ropes.forEach((o, i) => { o.scale.y = top - low; o.position.set(r + (i ? .1 : -.1), (top + low) / 2 + sag, .12); });
  const hung = mode === 2 || (mode === 0 && ((t > STUCK + .1 && t < E(6) + .45) || (t > TROL + .35 && t < E(8) - .35)));
  const hp = polar(r, th);
  if (hung) { part.position.set(hp.x, FL + h - .97 + sag, hp.z); part.rotation.y = -th * DEG; } else { part.position.copy(polar(RP, 0, .3)); part.rotation.y = 0; }
  part.visible = mode !== 1; pal.visible = mode !== 1; tests.visible = mode === 1; tests.position.copy(polar(RP, 0, h - 1.84));
  // worker: beside the part, strains at it, then stands clear of the load
  const push = env(t, Tw(0, 'nobody') - .2, E(0) + .3, .3, .3), away = move(t, E(0) + .2, HOIST);
  if (mode === 2) { man.position.set(-4.7, FL, 3.6); man.rotation.set(0, 2.3, 0); }
  else { man.position.set(lerp(4.15, 5.0, away) - .08 * push + .03 * push * Math.sin(t * 13), FL, lerp(.55, 1.7, away)); man.rotation.set(.2 * push, lerp(-2.0, -1.9, away), 0, 'YXZ'); }
  // floor area: drawn as the arm swings, then the allowed range between the stops
  let lo = 0, hi = 0; for (let q = SWING - .2; q <= Math.min(t, E(9) + .85); q += 1 / 30) { const v = TH(q); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (t > E(9) + .85) { lo = -55; hi = 150; }
  const grow = move(t, STOP + .7, STOP + 1.2);
  if (mode === 2) sector(TMIN, TMAX, .5); else sector(lerp(lo, TMIN, grow), lerp(hi, TMAX, grow), mode === 0 ? seg(t, SWING - .2, SWING) : 0);
  // camera and light rig follow the shot
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.fov = 2 * Math.atan(Math.tan(c[6] * Math.PI / 360) * H / FH) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  sun.position.set(c[3] + 5, c[4] + 15, c[5] + 9); sun.target.position.set(c[3], c[4], c[5]); rim.position.set(c[3] - 8, c[4] + 7, c[5] - 10); rim.target.position.copy(sun.target.position);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: .5, far: 60 }); sun.shadow.camera.updateProjectionMatrix();
  composer.render();

  // overlay
  g.clearRect(0, 0, W, H);
  const F = (x, y, z = 0) => V(x, FL + y, z), w = (a, b, f = .25) => env(t, a, b, f, .2);
  if (t < T(1)) {                                                 // the job: this part, to that machine
    const a = w(Tw(0, 'has') - .2, Tw(0, 'but')), k = eo(seg(t, Tw(0, 'reach') - .2, Tw(0, 'machine') + .2));
    if (k > 0) arc(8, lerp(12, 140, k), RP, 1.7, a);
    label('Heavy part', F(RP + .3, .75, .3), 40, 190, w(Tw(0, 'heavy'), TITLE)); label('Machine', F(MC.x - .5, 2.4, MC.z - .7), -40, -170, w(Tw(0, 'machine'), TITLE));
    const q = w(Tw(0, 'nobody'), TITLE); if (q > 0) { to(F(RP, 1.2), F(RP, 2.5), 40, q, BAD); cross(px(F(RP, 1.8)), 34, q * seg(t, Tw(0, 'lift'), Tw(0, 'lift') + .15)); tag('Too heavy to lift by hand', F(RP, 2.5), q, -110, -70, 38, BAD); }
  } else if (mode === 0) {
    label('Electric hoist', F(RP + .5, DY), 80, -190, w(HOIST + .1, T(2) - .1));
    { const a = w(Tw(1, 'lifting') - .25, T(2) - .1), k = eo(seg(t, Tw(1, 'lifting') - .25, E(1) + .1)); if (a > 0) { to(F(RP - 1.2, 1.2), F(RP - 1.2, 1.2 + 1.8 * k), 38, a); tag('Lifts', F(RP - 1.2, 1.2), a, 0, 60, 36); } }
    { const a = w(Tw(2, 'needs') - .1, T(3) - .1); if (a > 0) { dashRing(F(RP, HA + .1), .42, a, t); tag('No support', F(RP, HA + .1), a, 0, -140, 38, BAD); for (const s of [-.75, .75]) to(F(RP + s, DY + .1), F(RP + s, DY - 1.0), 32, a, BAD); } }
    { const a = w(ARM - .65, ARM + .1); if (a > 0) { dashRing(F(RP, HA + .1), .42, a, t); tag('Arm goes here', F(RP, HA), a, 0, -150, 38); } }
    label('Jib arm', F(1.3, HA + .42 + sag, .2), -60, -170, w(JIB - .2, T(4) - .1));
    { const a = w(Tw(4, 'needs') - .2, MARK - .05); if (a > 0) { for (const x of [.7, 2.2]) to(F(x, HA - .15 + sag), F(x, HA - 1.5 + sag), 36, a, BAD); dashRing(F(.3, HA + .2 + sag), .45, a, t); tag('Nothing holds the arm', F(1.8, HA - 1.5), a, 0, 70, 38, BAD); } }
    { const a = w(MARK, FOUND + .2); if (a > 0) { dashRing(F(0, .15, 0), .8, a, t); tag('Column goes here', F(0, 1.7), a, 0, -55, 38); to(F(0, 1.7), F(0, .45), 34, a); } }
    label('Foundation', F(.8, -.9, 1.07), 100, 140, w(FOUND + .1, COL - .1));
    label('Column', F(.3, 2.2), 190, 40, w(COL + .35, PITEND));
    label('Anchor bolts', F(.42, .2, .42), 170, 150, w(BOLT + .25, PITEND));
    label('Foundation', F(-.7, -.8, 1.07), -40, 170, w(FNAME, PITEND));
    engNote(w(FNAME - .6, PITEND, .2));
    // stuck at one point: up and down only
    { const a = w(Tw(6, 'still') - .2, E(6) + .1), b = a * seg(t, Tw(6, 'stuck'), Tw(6, 'stuck') + .25); if (a > 0) { to(F(RP + 1.0, 1.55), F(RP + 1.0, 2.6), 34, a, ACC); to(F(RP + 1.0, 1.55), F(RP + 1.0, .5), 34, a, ACC); dashRing(F(RP, .1), .6, a, t);
      for (const s of [-1, 1]) { to(F(RP + s * .75, HA - 1.0), F(RP + s * 2.1, HA - 1.0), 34, b, BAD); cross(px(F(RP + s * 1.45, HA - 1.0)), 28, b); } tag('One point only', F(RP, 0), b, 0, 90, 38, BAD); } }
    { const a = w(T(7), TROL - .05); if (a > 0) { dashRing(F(RP, HA), .5, a, t); tag('Trolley goes here', F(RP, HA), a, -40, -190, 38); for (const s of [-1, 1]) to(F(RP + s * 1.3, HA), F(RP + s * .55, HA), 30, a); } }
    label('Trolley', F(r, HA + .1, .3), 60, -200, w(TROL + .05, MOVES - .05));
    { const a = w(MOVES, SIDE - .15); if (a > 0) { const m = 2.6, y = HA + 1.3; to(F(m, y), F(.9, y), 36, a); to(F(m, y), F(4.5, y), 36, a); tag('In and out along the arm', F(m, y), a, 0, -75, 38); } }
    { const a = w(Tw(8, 'parts') - .2, T(9) - .05), b = a * seg(t, Tw(8, 'either'), Tw(8, 'either') + .25); if (a > 0) {
      alpha(a, () => { const p = px(F(1.4, .1)), q = px(F(4.35, .1)); g.lineCap = 'round'; g.strokeStyle = ACC; g.globalAlpha *= .85; g.lineWidth = 34; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); });
      tag('Reaches this line only', F(3.4, .1), a, 30, 90, 34);
      for (const s of [62, -52]) { cross(px(polar(RP, s, .8)), 32, b); tag("Can't reach", polar(RP, s, .8), b, 0, s > 0 ? 100 : -100, 34, BAD); } } }
    { const a = w(SWING - .15, E(9) + .8); if (a > 0) { if (t < SWING + 1.05) arc(5, Math.max(8, th - 4), 5.1, HA, a); else arc(145, Math.min(142, th + 4), 5.1, HA, a); } }
    tag('The arm swings around the column', F(0, 0, 0), w(SWING + .1, T(10) - .1), 0, 450, 38);
    tag('Covered area', polar(2.8, 105, .1), w(SWING + .9, T(10) + .2), 0, 0, 36);
    { const a = w(Tw(10, 'swings') - .1, SPOT - .1); if (a > 0) { arc(-50, Math.min(-52, th - 6), 4.9, HA, a * seg(t, T(10, 2), T(10, 2) + .3), BAD, true);
      label('Nearby column', F(NC.x, HA + .3, NC.z), -150, -110, a); cross(px(F(NC.x + .15, HA + .2, NC.z + .15)), 38, a * seg(t, HIT + .25, HIT + .45)); } }
    { const a = w(SPOT - .1, STOP - .05, .15); if (a > 0) { const p = polar(STOPR, TMIN - STOPA, HA); dashRing(p, .36, a, t); tag('Stop goes here', p, a, -200, 130, 36); to(polar(2.2, TMIN - STOPA, HA), polar(1.3, TMIN - STOPA, HA), 30, a); } }
    label('Swing stop', polar(STOPR, TMIN - STOPA, HA + .2), -190, 170, w(STOP + .1, TEST - .1));
    { const a = w(STOP + .65, TEST - .05, .15); if (a > 0) { label('Arm stops here', polar(3.0, TMIN, HA + .45), 210, 70, a); to(F(-.65, HA + .45, NC.z), F(NC.x + .25, HA + .45, NC.z), 22, a, GOOD); to(F(-.65, HA + .45, NC.z), F(-.2, HA + .45, NC.z), 22, a, GOOD); tag('Stays clear', F(NC.x, HA + .45, NC.z), a, 40, -110, 36, 'rgba(12,13,15,.95)', GOOD); } }
    engNote(w(STOP + .2, TEST, .2));
  } else if (mode === 1) {
    label('Test weights', F(RP + .65, h - 1.2, .5), 80, 190, w(TEST + .3, DONE - .1));
    { const a = w(LIFT, DONE - .1), k = eo(seg(t, LIFT, LIFT + .5)); if (a > 0) { to(F(RP - 1.3, 1.0), F(RP - 1.3, 1.0 + 1.6 * k), 36, a); tag('Lift and check', F(RP - 1.3, 1.0), a, -20, 65, 36); } }
    tag('Illustrative test load', F(RP, 0), w(TEST + .3, DONE - .1), -120, 240, 28, BOX, INK);
  }
  let dip = 0; for (const q of CUTS) dip = Math.max(dip, 1 - Math.abs(t - q) / .12); alpha(dip, () => { g.fillStyle = '#0d0e10'; g.fillRect(0, 0, W, H); });
  frame(t);
};

// ---------- sound events for mix.py ----------
window.EV = [
  { type: 'music', t: 0, a: T(8), b: TEST, end: BRAND }, { type: 'card', t: .2 }, { type: 'strain', t: Tw(0, 'nobody') - .2, t1: E(0) + .3 },
  ...[HOIST, ARM + .15, FOUND, COL + .15, BOLT + .3, TROL, STOP].map(t => ({ type: 'clank', t })), ...[2, 4, 6, 8, 10, 13].map(i => ({ type: 'tick', t: T(i) })), ...CUTS.map(t => ({ type: 'whoosh', t })),
  { type: 'motor', kind: 'hoist', t: E(1) - .45, t1: E(1) + .4 }, { type: 'motor', kind: 'hoist', t: STUCK + .1, t1: STUCK + .9 }, { type: 'motor', kind: 'hoist', t: E(6) - .2, t1: E(6) + .45 },
  { type: 'motor', kind: 'hoist', t: TROL + .35, t1: MOVES + .35 }, { type: 'motor', kind: 'ct', t: MOVES + .3, t1: E(7) + .9 }, { type: 'motor', kind: 'ct', t: E(7) + .9, t1: E(8) - .9 }, { type: 'motor', kind: 'hoist', t: E(8) - .9, t1: E(8) + .55 },
  { type: 'roll', t: SWING - .2, t1: E(9) + .85 }, { type: 'roll', t: T(10, 2), t1: HIT + .45 }, { type: 'jolt', t: STOP + .65 },
  { type: 'motor', kind: 'hoist', t: LIFT, t1: E(12) - .1 }, { type: 'roll', t: DONE + .5, t1: E(13) + 2.4 }, { type: 'motor', kind: 'hoist', t: DUR - 2.0, t1: DUR - .7 },
];
await logo.decode();
{ const b = brand.image.getContext('2d'); b.clearRect(0, 0, 2048, 200); b.fillStyle = '#17181a'; b.font = '800 116px Inter'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.letterSpacing = '12px'; b.fillText('NEWTON CRANE INDUSTRIES', 1024, 100); brand.needsUpdate = true; }
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
