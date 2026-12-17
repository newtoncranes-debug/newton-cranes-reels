// How Does a Wire Rope Hoist Work? — vertical 1080x1920. Episode 13.
// The picture is a pure function of t. Illustrative model: no real crane dimensions, speeds, ratios or loads are shown.
// Crane, layout, overlay and subtitle code carried over from episode 12; adds an exploded hoist, a spinning motor/drum and a steel load on slings.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from './post.js';
import { clamp, lerp, seg, ss, eio, ei, eo, track, mulberry, spring } from './lib.js';
const RND = mulberry(7);
import { GROUPS, PARTS, CARDS, DUR, T, E, Tw, S } from './timeline.js';

const Q = new URLSearchParams(location.search);
const W = innerWidth || 1080, H = innerHeight || 1920;
const SSAA = +(Q.get('ssaa') || 1);
await document.fonts.load('800 100px Inter'); await document.fonts.load('600 40px JBMono');

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * SSAA, H * SSAA, false); renderer.domElement.style.width = W + "px"; renderer.domElement.style.height = H + "px";
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 260);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
{ // graphite seamless sweep, screen space
  const c = document.createElement('canvas'); c.width = 540; c.height = 960;
  const g = c.getContext('2d'), gr = g.createRadialGradient(270, 420, 40, 270, 480, 760);
  gr.addColorStop(0, '#3e4146'); gr.addColorStop(.55, '#202226'); gr.addColorStop(1, '#0b0c0e');
  g.fillStyle = gr; g.fillRect(0, 0, 540, 960);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; scene.background = tx;
}
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA });
post.bloom.strength = .38; post.bloom.radius = .45; post.bloom.threshold = 1.3;
post.vig.uniforms.amt.value = .34; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.warm.value = .08;

const key = new THREE.DirectionalLight(0xffe8cc, 2.6); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 140 });
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
const rim = new THREE.DirectionalLight(0x9fc4ff, 2.2);
const top = new THREE.HemisphereLight(0xdfe6ef, 0x1a1b1e, 0.55);
scene.add(key, key.target, rim, rim.target, top);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.ShadowMaterial({ opacity: .5 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// ---------- materials ----------
const M = {
  yellow: new THREE.MeshPhysicalMaterial({ color: 0xe0a51c, roughness: .48, metalness: .15, clearcoat: .35, clearcoatRoughness: .4 }),
  steel: new THREE.MeshPhysicalMaterial({ color: 0x6f767e, roughness: .42, metalness: .65 }),
  column: new THREE.MeshPhysicalMaterial({ color: 0x55606a, roughness: .55, metalness: .45 }),
  rail: new THREE.MeshPhysicalMaterial({ color: 0xa9adb2, roughness: .28, metalness: 1 }),
  dark: new THREE.MeshPhysicalMaterial({ color: 0x3b3f45, roughness: .5, metalness: .4 }),
  wheel: new THREE.MeshPhysicalMaterial({ color: 0x80878e, roughness: .34, metalness: .8 }),
  drum: new THREE.MeshPhysicalMaterial({ color: 0x9aa0a6, roughness: .3, metalness: .95 }),
  rope: new THREE.MeshPhysicalMaterial({ color: 0xc3c6ca, roughness: .38, metalness: 1 }),
  motor: new THREE.MeshPhysicalMaterial({ color: 0x3c4a57, roughness: .45, metalness: .35, clearcoat: .2 }),
  orange: new THREE.MeshPhysicalMaterial({ color: 0xff6b3d, roughness: .45, metalness: .2 }),
  sling: new THREE.MeshPhysicalMaterial({ color: 0x2b2d31, roughness: .5, metalness: .7 }),
  sect: new THREE.MeshPhysicalMaterial({ color: 0xa3a9b0, roughness: .38, metalness: .55 }),      // section faces
  coil: new THREE.MeshPhysicalMaterial({ color: 0x8e979f, roughness: .3, metalness: .85, clearcoat: .3 }),
  coilIn: new THREE.MeshPhysicalMaterial({ color: 0x4d535a, roughness: .45, metalness: .7, side: THREE.DoubleSide }),
  roller: new THREE.MeshPhysicalMaterial({ color: 0xd4d8dc, roughness: .18, metalness: 1 }),
};
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
}
M.stripe = new THREE.MeshPhysicalMaterial({ roughness: .5, metalness: .15, clearcoat: .3, map: canvasTex(256, 256, (g) => {
  g.fillStyle = '#e0a51c'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#17181a';
  for (let i = -256; i < 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 0); g.lineTo(i + 32 - 256, 256); g.lineTo(i - 256, 256); g.fill(); }
}) });
// brand lettering (the client's company name; set in Inter, not a logo)
const brandTex = (ink, w = 2048, h = 140) => canvasTex(w, h, (g, W2, H2) => {
  g.clearRect(0, 0, W2, H2); g.fillStyle = ink; g.font = `800 ${H2 * .62}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = `${H2 * .1}px`;
  g.fillText('NEWTON CRANE INDUSTRIES', W2 / 2, H2 * .54);
});

// ---------- factory floor: concrete slabs, painted walkways, a marked set-down zone under the steel load (illustrative) ----------
const LX = -1.0, LZ = 0;                                  // steel load position on the floor
{
  const FW = 44, FL = 88, PX = 24;                          // floor size, canvas px per unit
  const tx = canvasTex(FW * PX, FL * PX, (g, w, h) => {
    const X = x => (x + FW / 2) * PX, Z = z => (z + FL / 2) * PX;
    g.fillStyle = '#4a4d51'; g.fillRect(0, 0, w, h);
    const R = mulberry(3);
    for (let i = 0; i < 26000; i++) { const v = 60 + R() * 40 | 0; g.fillStyle = `rgba(${v},${v + 2},${v + 5},.35)`; g.fillRect(R() * w, R() * h, 2 + R() * 3, 2 + R() * 3); }
    g.strokeStyle = 'rgba(20,21,24,.55)'; g.lineWidth = 3;                                   // slab joints
    for (let z = -42; z <= 42; z += 6) { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(w, Z(z)); g.stroke(); }
    for (const x of [-21, -14, -7, 0, 7, 14, 21]) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), h); g.stroke(); }
    g.fillStyle = '#d9a21e';                                                                  // walkway lines outside the columns
    for (const x of [-8.6, 8.6, -10.4, 10.4]) g.fillRect(X(x) - 3.5, 0, 7, h);
    g.save(); g.translate(X(LX), Z(LZ));                                                      // set-down zone, hatched border
    const zw = 4.2 * PX, zh = 2.6 * PX, bw = .22 * PX;
    g.beginPath(); g.rect(-zw / 2, -zh / 2, zw, zh); g.rect(-zw / 2 + bw, -zh / 2 + bw, zw - 2 * bw, zh - 2 * bw); g.clip('evenodd');
    g.fillStyle = '#d9a21e'; g.fillRect(-zw, -zh, 2 * zw, 2 * zh); g.fillStyle = '#17181a';
    for (let k = -zw - zh; k < zw + zh; k += 18) { g.beginPath(); g.moveTo(k, -zh); g.lineTo(k + 9, -zh); g.lineTo(k + 9 + 2 * zh, zh); g.lineTo(k + 2 * zh, zh); g.fill(); }
    g.restore();
    const ed = g.createLinearGradient(0, 0, 0, h); ed.addColorStop(0, 'rgba(13,14,16,1)'); ed.addColorStop(.12, 'rgba(13,14,16,0)'); ed.addColorStop(.88, 'rgba(13,14,16,0)'); ed.addColorStop(1, 'rgba(13,14,16,1)');
    g.fillStyle = ed; g.fillRect(0, 0, w, h);
    const ex = g.createLinearGradient(0, 0, w, 0); ex.addColorStop(0, 'rgba(13,14,16,1)'); ex.addColorStop(.2, 'rgba(13,14,16,0)'); ex.addColorStop(.8, 'rgba(13,14,16,0)'); ex.addColorStop(1, 'rgba(13,14,16,1)');
    g.fillStyle = ex; g.fillRect(0, 0, w, h);
  });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(FW, FL), new THREE.MeshStandardMaterial({ map: tx, roughness: .9, metalness: 0 }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -.002; fl.receiveShadow = true; scene.add(fl);
}

// ---------- parts registry (each part owns its materials, so it can be highlighted or dimmed alone) ----------
const REG = {};
function part(id, parent) {
  const g = new THREE.Group(); (parent || scene).add(g);
  const cache = new Map(), mats = [];
  const m = src => { if (!cache.has(src)) { const c = src.clone(); cache.set(src, c); mats.push({ m: c, base: c.color.clone() }); } return cache.get(src); };
  return REG[id] = { g, m, mats };
}
const DIMC = new THREE.Color(0x15171a), HIC = new THREE.Color(0xff6b3d);
function look(id, hi, dim) {
  for (const { m, base } of REG[id].mats) {
    m.color.copy(base).lerp(DIMC, dim * .7);
    if (m.emissive) m.emissive.copy(HIC).multiplyScalar(hi * .34);
  }
}
const box = (w, h, d, m, x = 0, y = 0, z = 0, parent) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); return o;
};
const cyl = (r, len, m, axis, x = 0, y = 0, z = 0, parent, sg = 40, r2) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2 ?? r, len, sg), m);
  if (axis === 'x') o.rotation.z = Math.PI / 2; if (axis === 'z') o.rotation.x = Math.PI / 2;
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); return o;
};
function ibeam(len, h, w, tf, tw, m, x, y, z, parent) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  box(w, tf, len, m, 0, h / 2 - tf / 2, 0, g); box(w, tf, len, m, 0, -h / 2 + tf / 2, 0, g); box(tw, h - 2 * tf, len, m, 0, 0, 0, g);
  parent.add(g); return g;
}
function brandPlate(m, len, x, y, z, flip, parent, ink = '#17181a') {
  const mat = m(new THREE.MeshStandardMaterial({ map: brandTex(ink), transparent: true, roughness: .55, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2 }));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(len, len * 140 / 2048), mat);
  p.position.set(x, y, z); if (flip) p.rotation.y = Math.PI; parent.add(p); return p;
}



// ---------- layout (illustrative, not to any scale or rating) ----------
const SPAN = 14, HS = SPAN / 2, RY = 5.5;           // runway rail top ≈ RY + .1
const ZD = 0;                                      // the bridge is built at z = 0 and its group moved along the runway
const ETB = RY + .1, ETT = RY + .78;               // end truck bottom / top
const GZ = .82, GBOT = ETT, GTOP = ETT + 1.1, TRAIL = GTOP + .08;
const FY = TRAIL + .45, DRUMY = TRAIL + .78;
// ---------- runway (shared) ----------
const run = part('run');
{
  const C = run.g, m = run.m;
  for (const sx of [-1, 1]) {
    ibeam(64, .8, .42, .06, .05, m(M.steel), sx * HS, RY - .4, 0, C);
    box(.08, .1, 64, m(M.rail), sx * HS, RY + .05, 0, C);
    for (let z = -30; z <= 30; z += 6) {
      box(.46, RY - .8, .46, m(M.column), sx * HS + sx * .05, (RY - .8) / 2, z, C);
      box(.6, .12, .7, m(M.column), sx * HS, RY - .86, z, C);
      box(.7, .06, .7, m(M.column), sx * HS + sx * .05, .03, z, C);
    }
  }
}
// ---------- steel load (a bundle of I-beams on timber bearers) and a few floor props ----------
const load = part('load');
const LTOP = .14 + 2 * .3, SLING = 2.4;                                 // top of the bundle
{
  const C = load.g, m = load.m; C.rotation.y = Math.PI / 2;
  const wood = new THREE.MeshPhysicalMaterial({ color: 0x7a5a3a, roughness: .85, metalness: 0 });
  for (const z of [-1.1, 1.1]) box(1.5, .14, .22, m(wood), 0, .07, z, C);
  for (let l = 0; l < 2; l++) for (let i = 0; i < 3; i++) ibeam(3.2, .3, .3, .035, .03, m(M.steel), (i - 1) * .36, .14 + .15 + l * .3, 0, C);
}
{
  const C = run.g, m = run.m;
  for (const [x, z] of [[-11.8, -12], [-11.8, -3], [11.8, -9], [11.8, 1], [-11.8, 6]]) {               // machines beside the bay
    box(1.9, 1.1, 3.2, m(M.motor), x, .55, z, C); box(1.5, .4, 1.2, m(M.dark), x, 1.3, z - .6, C); box(.5, .9, .5, m(M.orange), x + Math.sign(x) * -.7, 1.0, z + 1.1, C);
  }
}

// double-flanged travel wheel (axis x) in its own spin group: the flanges straddle the rail head; web holes and an orange mark show it turning
function wheelGeo(R, w) {
  const fR = R * 1.14, fw = w * .14, hub = R * .34, web = w * .34, b = w * .05;
  const pts = [[R * .2, -w * .62], [hub, -w * .62], [hub, -web / 2], [R * .8, -web / 2], [R * .8, -w / 2], [fR, -w / 2], [fR, -w / 2 + fw], [R, -w / 2 + fw + b],
    [R, w / 2 - fw - b], [fR, w / 2 - fw], [fR, w / 2], [R * .8, w / 2], [R * .8, web / 2], [hub, web / 2], [hub, w * .62], [R * .2, w * .62]];
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 72); g.rotateZ(-Math.PI / 2); g.computeVertexNormals(); return g;
}
function wheel(P, R, w, parent) {
  const s = new THREE.Group(); parent.add(s);
  const o = new THREE.Mesh(wheelGeo(R, w), P.m(M.wheel)); o.castShadow = o.receiveShadow = true; s.add(o);
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + .4; for (const sx of [-1, 1]) { const h = cyl(R * .1, .004, P.m(M.dark), 'x', sx * w * .171, Math.cos(a) * R * .57, Math.sin(a) * R * .57, s, 16); h.castShadow = false; } }
  for (const sx of [-1, 1]) box(.004, R * .32, R * .09, P.m(M.orange), sx * (w * .17 + .003), R * .58, 0, s);
  cyl(R * .2, w * 1.3, P.m(M.dark), 'x', 0, 0, 0, s, 20);
  return s;
}
const TW = [];                                   // bridge travel wheels: { g, x, z }
const WR = .28;                                  // travel wheel tread radius (illustrative)
const DRV = [];                                  // long-travel drives: { spin, x, z, sx }
// end carriage: box section (inner plate, outer plate, top plate, bottom plates between the wheel openings), two wheels on axles,
// one wheel driven by a geared motor on the outboard side (one common arrangement; designs vary)
function endTruck(C, x, z, len, sx) {
  const m = etP.m, mo = etOut.m, yc = (ETB + ETT) / 2, ph = ETT - ETB - .1, WY = RY + .1 + WR;
  box(.06, ph, len, m(M.yellow), x - sx * .24, yc, z, C);                     // inner side plate
  box(.06, ph, len, mo(M.yellow), x + sx * .24, yc, z, C);                    // outer side plate (ghosted in the close-up)
  box(.54, .08, len, m(M.yellow), x, ETT - .04, z, C);                        // top plate (girders sit on it)
  const wz0 = len / 2 - .45, gap = .4;
  for (const [a, b] of [[-len / 2, -wz0 - gap], [-wz0 + gap, wz0 - gap], [wz0 + gap, len / 2]]) box(.42, .05, b - a, m(M.yellow), x, ETB + .075, z + (a + b) / 2, C);
  for (const ez of [-1, 1]) box(.54, ph, .05, m(M.yellow), x, yc, z + ez * (len / 2 - .025), C);   // end plates
  for (const wz of [-wz0, wz0]) {
    const g = new THREE.Group(); g.position.set(x, WY, z + wz); C.add(g);
    TW.push({ g: wheel(wheelsP, WR, .16, g), x, z: wz });
    cyl(.05, .62, m(M.dark), 'x', x, WY, z + wz, C);                                           // axle
    box(.08, .24, .32, m(M.dark), x - sx * .31, WY, z + wz, C);                                // inner bearing block
    box(.08, .24, .32, mo(M.dark), x + sx * .31, WY, z + wz, C);                               // outer bearing block
  }
  for (const gz of [-GZ, GZ]) for (const by of [ETT - .17, ETT - .32]) for (const bz2 of [-.16, 0, .16])   // bolted girder connection
    cyl(.026, .03, mo(M.dark), 'x', x + sx * .285, by, z + gz + bz2, C, 10);
  for (const bz of [-len / 2 - .08, len / 2 + .08]) cyl(.09, .18, m(M.dark), 'z', x, RY + .45, z + bz, C);   // buffers
  // long-travel drive on the outboard side, on the axle of the wheel at +wz0: gearbox on the shaft, motor alongside the carriage
  const gx = x + sx * .54, dz = z + wz0, G = ltGear.m, Mo = ltMotor.m;
  box(.26, .42, .4, G(M.dark), gx, WY + .03, dz, C);
  box(.28, .06, .44, G(M.dark), gx, WY - .17, dz, C);
  cyl(.09, .05, G(M.drum), 'x', gx + sx * .15, WY, dz, C, 28);                               // output shaft cover
  const my = WY + .08, mz = dz - .2 - .29;
  cyl(.13, .58, Mo(M.motor), 'z', gx, my, mz, C, 40);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; box(.026, .026, .5, Mo(M.motor), gx + .13 * Math.cos(a), my + .13 * Math.sin(a), mz, C); }
  cyl(.137, .07, Mo(M.dark), 'z', gx, my, mz - .325, C, 40);                                 // fan cowl
  box(.11, .07, .13, Mo(M.dark), gx, my + .16, mz + .08, C);                                 // terminal box
  const sp = new THREE.Group(); sp.position.set(gx, my, mz - .365); C.add(sp);               // rotation marker on the fan end
  for (const k of [0, 1]) { const b = box(.022, .2, .012, Mo(M.orange), 0, 0, 0, sp); b.rotation.z = k * Math.PI / 2; }
  DRV.push({ spin: sp, x: gx, y: my, mz, dz, sx });
}

// crane bottom block, front plates cut away so the two sheaves show: rope pitch radius CRP, sheaves at x = ±2·CRP
function sheaveGeo(R, th) {
  const gr = th * .38, Rh = R * .24, Rw = R * .7, pts = [];
  pts.push([0, -th * .55], [Rh, -th * .55], [Rh, -th * .2], [Rw, -th * .2], [Rw, -th * .5], [R, -th * .5]);
  for (let k = 0; k <= 12; k++) { const f = k / 12 * Math.PI; pts.push([R - gr * Math.sin(f), -gr * Math.cos(f)]); }
  pts.push([R, th * .5], [Rw, th * .5], [Rw, th * .2], [Rh, th * .2], [Rh, th * .55], [0, th * .55]);
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64); g.rotateX(Math.PI / 2); g.computeVertexNormals(); return g;
}
// one grooved sheave (axis along z) in its own spin group: web holes and an orange mark make the turning visible
function sheave(P, R, th, parent) {
  const s = new THREE.Group(); parent.add(s);
  const w = new THREE.Mesh(sheaveGeo(R, th), P.m(M.drum)); w.castShadow = w.receiveShadow = true; s.add(w);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; for (const sz of [-1, 1]) { const h = cyl(R * .1, .004, P.m(M.dark), 'z', Math.cos(a) * R * .47, Math.sin(a) * R * .47, sz * th * .2, s, 16); h.castShadow = false; } }
  for (const sz of [-1, 1]) box(R * .1, R * .3, .004, P.m(M.orange), 0, R * .5, sz * (th * .2 + .003), s);
  cyl(R * .1, th * 1.5, P.m(M.dark), 'z', 0, 0, 0, s, 20);
  return s;
}
const CR = .14, CTH = .08, CRP = CR - CTH * .38 + .02;           // crane sheave: outer radius, width, rope pitch radius
const CSX = 2 * CRP;                                               // bottom sheaves at ±CSX, falls at ±CRP and ±3·CRP
const CSY = .25;                                                   // sheave centres above the block origin
const dgHook = part('dgHook'), dgSh = [];
{
  const G = dgHook.g, m = dgHook.m;
  for (const sx of [-1, 1]) { const s = new THREE.Group(); s.position.set(sx * CSX, CSY, 0); G.add(s); dgSh.push(sheave(dgHook, CR, CTH, s)); }
  box(1.0, .5, .03, m(M.stripe), 0, CSY - .02, -.08, G);                                   // back plate
  box(1.0, .07, .03, m(M.stripe), 0, CSY + .24, .08, G); box(1.0, .07, .03, m(M.stripe), 0, CSY - .26, .08, G);   // front straps (cutaway)
  for (const sx of [-1, 1]) box(.05, .5, .19, m(M.dark), sx * .52, CSY - .02, 0, G);
  cyl(.025, .2, m(M.dark), 'z', 0, CSY, 0, G, 12);
  box(.4, .12, .24, m(M.dark), 0, -.12, 0, G);                                              // crosshead
  cyl(.055, .22, m(M.drum), 'y', 0, -.3, 0, G);
  const hk = new THREE.Mesh(new THREE.TorusGeometry(.17, .055, 16, 48, Math.PI * 1.55), m(M.drum));
  hk.rotation.z = Math.PI * .72; hk.position.set(0, -.62, 0); hk.castShadow = true; G.add(hk);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 12), m(M.drum)); G.add(tip);
  const a = Math.PI * .72 + Math.PI * 1.55; tip.position.set(Math.cos(a) * .17, -.62 + Math.sin(a) * .17, 0);
}
// ---------- DOUBLE GIRDER bridge ----------
const dg = part('dg');
const wheelsP = part('wheels', dg.g), etP = part('et', dg.g), etOut = part('etOut', dg.g), ltGear = part('ltGear', dg.g), ltMotor = part('ltMotor', dg.g);
{
  const C = dg.g, m = dg.m, h = GTOP - GBOT;
  for (const sx of [-1, 1]) endTruck(C, sx * HS, ZD, 3.6, sx);
  for (const gz of [-GZ, GZ]) {
    const g = new THREE.Group(); g.position.set(0, (GBOT + GTOP) / 2, ZD + gz); C.add(g);
    box(SPAN + .5, .05, .5, m(M.yellow), 0, h / 2 - .025, 0, g); box(SPAN + .5, .05, .5, m(M.yellow), 0, -h / 2 + .025, 0, g);
    box(SPAN + .5, h - .1, .03, m(M.yellow), 0, 0, .235, g); box(SPAN + .5, h - .1, .03, m(M.yellow), 0, 0, -.235, g);
    box(SPAN + .5, .08, .07, m(M.rail), 0, h / 2 + .04, 0, g);                         // trolley rail on top
    for (const ex of [-1, 1]) box(.03, h, .5, m(M.yellow), ex * (SPAN + .5) / 2, 0, 0, g);   // girder end plates
  }
  for (const sx of [-1, 1]) box(.3, .9, 2 * GZ - .5, m(M.yellow), sx * (HS - .1), (GBOT + GTOP) / 2, ZD, C);
  for (const sz of [1, -1]) brandPlate(m, 6.5, -2.4, (GBOT + GTOP) / 2, ZD + sz * (GZ + .252), sz < 0, C);
}
const dgT = part('dgT'), dgWheels = [], dgDrum = new THREE.Group();
{
  const T = dgT.g, m = dgT.m;
  for (const sz of [-1, 1]) box(2.1, .24, .22, m(M.dark), 0, FY, sz * GZ, T);
  for (const sx of [-1, 1]) box(.22, .24, 2 * GZ + .22, m(M.dark), sx * .94, FY, 0, T);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    dgWheels.push(cyl(.2, .1, m(M.wheel), 'z', sx * .72, TRAIL + .2, sz * GZ, T));
    box(.48, .3, .05, m(M.dark), sx * .72, TRAIL + .26, sz * (GZ + .1), T);
    box(.48, .3, .05, m(M.dark), sx * .72, TRAIL + .26, sz * (GZ - .1), T);
  }
  box(.28, .28, .28, m(M.dark), -.94, FY + .26, GZ + .05, T); cyl(.12, .4, m(M.motor), 'x', -1.28, FY + .26, GZ + .05, T);
  box(.08, .62, .8, m(M.dark), -.8, DRUMY - .2, 0, T);
  box(.5, .06, .6, m(M.dark), .9, FY + .15, 0, T);
  const tm = m(new THREE.MeshStandardMaterial({ map: brandTex('#f1efe9', 2048, 160), transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }));
  for (const sz of [1, -1]) { const tp = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7 * 160 / 2048), tm); tp.position.set(0, FY, sz * (GZ + .112)); if (sz < 0) tp.rotation.y = Math.PI; T.add(tp); }
}
// equaliser sheave under the drum (the two inner falls pass over it)
const EQY = DRUMY - .5;
const eqS = part('eqS', dgT.g);
const dgEq = (() => { const g = new THREE.Group(); g.position.set(-.15, EQY, 0); eqS.g.add(g); for (const sz of [-1, 1]) box(.12, .34, .02, eqS.m(M.dark), 0, .14, sz * .07, g); return sheave(eqS, CR, CTH, g); })();
// rope drum: its own part so it can lift out in the exploded view and glow alone. Grooves hold the wire rope wraps.
const drumP = part('drum');
{
  const m = drumP.m; drumP.g.add(dgDrum); dgDrum.position.set(-.15, DRUMY, 0);
  cyl(.3, 1.1, m(M.drum), 'x', 0, 0, 0, dgDrum, 44);
  for (const sx of [-1, 1]) cyl(.37, .05, m(M.drum), 'x', sx * .55, 0, 0, dgDrum, 44);                  // drum flanges
  for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.312, .011, 6, 40), m(M.rope)); r.rotation.y = Math.PI / 2; r.position.x = -.44 + i * .08; dgDrum.add(r); }
  box(.05, .06, .5, m(M.orange), .58, 0, 0, dgDrum);
}

// hoist drive on the crane trolley: motor → gearbox → rope drum (its own part, so it can glow on its own)
const gbox = part('gbox');
{ const T = gbox.g, m = gbox.m;
  box(.4, .6, .56, m(M.dark), .66, DRUMY + .06, 0, T);                                      // gearbox
  cyl(.07, .12, m(M.drum), 'x', .44, DRUMY + .06, 0, T, 20); cyl(.07, .12, m(M.drum), 'x', .88, DRUMY + .06, 0, T, 20);   // shaft stubs
  for (const sz of [-1, 1]) box(.3, .3, .02, m(M.drum), .66, DRUMY + .06, sz * .29, T);               // inspection cover plates
}
const drive = part('drive');
{
  const T = drive.g, m = drive.m;
  cyl(.2, .56, m(M.motor), 'x', 1.18, DRUMY + .22, 0, T, 40);                               // motor
  for (let i = 0; i < 10; i++) box(.5, .018, .03, m(M.motor), 1.18, DRUMY + .22 + .2 * Math.cos(i / 10 * Math.PI * 2), .2 * Math.sin(i / 10 * Math.PI * 2), T);
  cyl(.205, .06, m(M.dark), 'x', 1.48, DRUMY + .22, 0, T, 40);                               // fan cowl end
  box(.16, .1, .14, m(M.dark), 1.12, DRUMY + .45, .0, T);                                    // terminal box
}
// the hoist motor's brake, on the motor's far end (its own part so it can glow)
const cbrake = part('cbrake');
{ const T = cbrake.g, m = cbrake.m; cyl(.2, .12, m(M.dark), 'x', 1.57, DRUMY + .22, 0, T, 40); cyl(.205, .025, m(M.orange), 'x', 1.6, DRUMY + .22, 0, T, 40); }
// spinner on the motor's far end: a bright cross that shows the motor turning
const mSpin = new THREE.Group(); mSpin.position.set(1.66, DRUMY + .22, 0); cbrake.g.add(mSpin);
for (const k of [0, 1]) { const b = box(.03, .34, .06, cbrake.m(M.orange), 0, 0, 0, mSpin); b.rotation.x = k * Math.PI / 2; }

function stretch(o, a, b) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  o.position.copy(a).addScaledVector(d, .5); o.scale.set(1, L, 1);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}
// ---------- ropes as tubes along a polyline (rebuilt each frame; prefix f draws the rope on) ----------
class Poly extends THREE.Curve {
  constructor(pts) { super(); this.p = pts; this.c = [0]; for (let i = 1; i < pts.length; i++) this.c.push(this.c[i - 1] + pts[i].distanceTo(pts[i - 1])); this.L = this.c[this.c.length - 1]; }
  getPoint(u, out = new THREE.Vector3()) {
    const d = clamp(u) * this.L; let i = 1; while (i < this.c.length - 1 && this.c[i] < d) i++;
    const a = this.c[i - 1], b = this.c[i], k = b > a ? (d - a) / (b - a) : 0; return out.copy(this.p[i - 1]).lerp(this.p[i], k);
  }
}
function prefix(pts, f) {
  if (f >= 1) return pts; const P = new Poly(pts), d = f * P.L, out = [pts[0]];
  for (let i = 1; i < pts.length; i++) { if (P.c[i] < d) out.push(pts[i]); else { out.push(P.getPoint(d / P.L)); break; } }
  return out;
}
// path builder: moves in a plane z; arcs given by centre, radius, start / end angle
function Path(z) {
  const pts = [], o = {
    to(x, y) { pts.push(new THREE.Vector3(x, y, z)); return o; },
    arc(cx0, cy0, r, a0, a1, n = 18) { for (let k = 0; k <= n; k++) { const a = lerp(a0, a1, k / n); pts.push(new THREE.Vector3(cx0 + r * Math.cos(a), cy0 + r * Math.sin(a), z)); } return o; },
    pts };
  return o;
}
function ropeMesh(P, r) { const o = new THREE.Mesh(new THREE.BufferGeometry(), P.m(M.rope)); o.castShadow = true; o.userData.r = r; P.g.add(o); return o; }
function setRope(o, pts, f = 1) {
  o.geometry.dispose();
  if (f <= 0.001 || pts.length < 2) { o.geometry = new THREE.BufferGeometry(); return; }
  const q = prefix(pts, f), P = new Poly(q);
  o.geometry = new THREE.TubeGeometry(P, Math.max(8, Math.min(600, Math.round(P.L * 70) + q.length * 2)), o.userData.r, 8, false);
}
// glowing overlay along a rope fall (supporting falls highlight)
const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6b3d).multiplyScalar(1.7), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
const glows = [...Array(8)].map(() => { const g = cyl(1, 1, glowM.clone(), null, 0, 0, 0, scene, 12); g.castShadow = g.receiveShadow = false; g.visible = false; return g; });
function glow(i, a, b, r, op) { const g = glows[i]; g.visible = op > .01; if (!g.visible) return; stretch(g, a, b); g.scale.x = g.scale.z = r; g.material.opacity = op; }
// ================= the hook, a C-hook and a steel coil, and the rope =================
const ropes = part('ropes');
const craneRope = ropeMesh(ropes, .02);
const pend = new THREE.Group(); scene.add(pend); pend.add(dgHook.g);   // hook block origin = pend origin
// slings: a master ring on the hook and two legs to lifting lugs on the steel bundle (leg angle kept steep; illustrative)
const sling = part('sling', pend), SLEG = [];
{
  const G = sling.g, m = sling.m;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.09, .025, 10, 24), m(M.sling)); ring.position.set(0, -.86, 0); ring.castShadow = true; G.add(ring);
  for (let i = 0; i < 2; i++) SLEG.push(cyl(.03, 1, m(M.sling), null, 0, 0, 0, G, 8));
  for (const sx of [-1, 1]) box(.14, .1, .14, m(M.orange), sx * 1.5, -SLING + .02, 0, G);
}

// ================= glowing load path: tubes drawn on through the structure (seen through it) =================
const flowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6b3d).multiplyScalar(1.9), transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
const coreM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd6a0).multiplyScalar(1.6), transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
const FLOWS = [...Array(24)].map(() => {
  const o = new THREE.Mesh(new THREE.BufferGeometry(), flowM); o.renderOrder = 20; o.userData.r = .11; scene.add(o);
  const c = new THREE.Mesh(new THREE.BufferGeometry(), coreM); c.renderOrder = 21; c.userData.r = .045; scene.add(c);
  const h = new THREE.Mesh(new THREE.ConeGeometry(.27, .56, 20), flowM); h.renderOrder = 21; h.visible = false; scene.add(h);
  return { o, c, h };
});
let flowN = 0;
function flow(pts, f) {   // draw path pts up to fraction f, arrowhead at the tip
  const F = FLOWS[flowN++]; if (!F) return;
  setRope(F.o, pts, f); setRope(F.c, pts, f);
  F.h.visible = f > .02; if (!F.h.visible) return;
  const q = prefix(pts, Math.min(1, f)), a = q[q.length - 2], b = q[q.length - 1];
  const d = new THREE.Vector3().subVectors(b, a); if (d.lengthSq() < 1e-8) { F.h.visible = false; return; }
  F.h.position.copy(b); F.h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}
function flowsEnd() { for (let i = flowN; i < FLOWS.length; i++) { setRope(FLOWS[i].o, [], 0); setRope(FLOWS[i].c, [], 0); FLOWS[i].h.visible = false; } flowN = 0; }

// ---------- motion: bridge z along the runway (long travel), hook x along the bridge (cross travel), hook height ----------
// The bridge and trolley stand still over the load; only the hoist works: hook height HY(t), exploded-view amount EXP(t), and the turning angles.
const BZ = () => 0, TX = () => LX;
const HYF = SLING + LTOP, HYH = 4.4, HYT = 5.4;      // hook height: load on the floor / hovering / top of the up-and-down demo
const HY = t => HYF + (HYH - HYF) * ss(seg(t, S.lift - .3, S.lift + 2.0))
  + .6 * ss(seg(t, S.winds - .1, S.winds + .7)) - .6 * ss(seg(t, S.unwinds, S.unwinds + .7))
  + (HYT - HYH) * ss(seg(t, S.up - .4, S.up + .9)) - (HYT - HYF) * ss(seg(t, S.lowering - .3, S.lowering + .9))
  + (4.6 - HYF) * ss(seg(t, S.thats, S.thats + 2.2));
const EXP = t => ss(seg(t, S.hoist, S.hoist + 1.5)) * (1 - ss(seg(t, S.asd - .1, S.asd + 1.1)));       // exploded-view amount 0..1
const GHOSTA = t => ss(seg(t, S.welcome + 3, S.welcome + 6)) * (1 - ss(seg(t, S.thats, S.thats + 1.2)));   // girders fade so the hoist can be seen
// turning: the motor spins fast, the gearbox output (drum) slower (ratio illustrative); while the rope moves the angles follow the hook height
const integ = (f, a, t) => { if (t <= a) return 0; let s = 0, u = a; const dt = 1 / 20; while (u + dt < t) { s += f(u + dt / 2) * dt; u += dt; } return s + f((u + t) / 2) * (t - u); };
const RATIO = 6, MREV = 1.5;                                                  // motor revs per second in the demo; ratio is illustrative
const envM = t => ss(seg(t, S.motor, S.motor + .8)) * (1 - ss(seg(t, S.winds - .4, S.winds + .1)));
const envD = t => ss(seg(t, S.reduces, S.reduces + .8)) * (1 - ss(seg(t, S.winds - .4, S.winds + .1)));
const LANG = t => (HY(t) - HYH) / .3;                                          // drum angle that pays the rope in or out
const DANG = t => Math.PI * 2 * (MREV / RATIO) * integ(envD, S.reduces, t) + LANG(t);
const MANG = t => Math.PI * 2 * MREV * integ(envM, S.motor, t) + RATIO * LANG(t);
// ---------- camera [px,py,pz, tx,ty,tz, follow, fov]: follow = 1 adds the bridge z to pz and tz ----------
const HOIST = [3.2, 14.2, 10.4, 0.3, 8.9, 0, 0, 50];             // close on the exploded hoist, seen from the front and above
const CAM = track([
  [0.0, [15, 15, 20, -.5, 3.4, 0, 0, 50]],                       // 3/4 wide: the whole crane, load on the floor
  [S.lift, [14, 14.5, 19.5, -.5, 3.8, 0, 0, 50]],
  [S.e0 + .5, [12.5, 13.8, 18.5, -.5, 4.8, 0, 0, 50]],
  [S.welcome + 2.5, [9, 13.6, 15.5, -.4, 6.8, 0, 0, 50]],       // zoom toward the hoist under the title card
  [S.meet - .3, [5, 14.2, 12.5, 0, 8.2, 0, 0, 50]],
  [S.hoist + .6, HOIST],
  [S.e4, HOIST],
  [S.e6 + .3, [3.0, 12.6, 11.5, -.2, 7.4, 0, 0, 50]],
  [S.asd + 1.0, [3.5, 10.5, 15.5, -.8, 5.7, 0, 0, 50]],         // medium: drum, hook and load
  [S.e7 + .4, [3.5, 10.5, 15.5, -.8, 5.7, 0, 0, 50]],
  [S.thats + .8, [14, 14.5, 19.5, -.5, 5.2, 0, 0, 50]],          // back out to the whole crane
  [S.brand - .2, [15, 15, 20, -.5, 6.6, 0, 0, 50]],              // crane sits lower so the end card is clear
  [DUR, [15.5, 15.3, 20.3, -.5, 6.6, 0, 0, 50]],
]);

// ---------- overlay ----------
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; ov.style.width = W + 'px'; ov.style.height = H + 'px';
const cx = ov.getContext('2d');
const INK = '#f1efe9', INK2 = 'rgba(241,239,233,.62)', ACC = '#ff6b3d';
const anchors = {};
function project(v) { const p = v.clone().project(camera); return { x: (p.x * .5 + .5) * W, y: (-p.y * .5 + .5) * H, ok: p.z < 1 }; }
let texts = [];
function drawLabel(L, t) {
  const [t0, t1] = L.hi; if (t < t0 || t > t1) return;
  const fo = 1 - seg(t, t1 - .3, t1);
  const p = project(anchors[L.id]); if (!p.ok) return;
  cx.save(); cx.globalAlpha = Math.min(1, seg(t, t0, t0 + .4) * 3) * fo;
  cx.font = '500 40px Inter'; const nw = cx.measureText(L.name).width;
  cx.font = '400 25px JBMono'; const sw = L.spec ? cx.measureText(L.spec).width : 0;
  const pad = L.idx ? 62 : 22;
  const bw = Math.max(nw, sw) + pad + 26, bh = L.spec ? 104 : 66;
  const right = L.side === 'R';
  const bx = right ? W - 64 - bw : 64, by = clamp(p.y + L.dy, 250, 1320);
  const ex2 = right ? bx : bx + bw, ey = by + bh - 6;
  const gg = eo(seg(t, t0, t0 + .35));
  cx.strokeStyle = 'rgba(241,239,233,.75)'; cx.lineWidth = 2;
  cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(lerp(p.x, ex2, gg), lerp(p.y, ey, gg)); cx.stroke();
  cx.fillStyle = ACC; cx.beginPath(); cx.arc(p.x, p.y, 7, 0, Math.PI * 2); cx.fill();
  cx.strokeStyle = INK; cx.lineWidth = 2; cx.beginPath(); cx.arc(p.x, p.y, 12 + 4 * Math.sin(t * 5) ** 2, 0, Math.PI * 2); cx.stroke();
  const sl = (1 - eo(seg(t, t0 + .1, t0 + .45))) * 10 * (right ? 1 : -1);
  cx.globalAlpha *= seg(t, t0 + .1, t0 + .4);
  cx.fillStyle = 'rgba(12,13,15,.62)'; cx.beginPath(); cx.roundRect(bx + sl, by, bw, bh, 10); cx.fill();
  cx.fillStyle = ACC; cx.fillRect(bx + sl, by + bh - 4, bw, 4);
  if (L.idx) { cx.font = '600 25px JBMono'; cx.fillStyle = ACC; cx.fillText(L.idx, bx + sl + 18, by + 47); }
  cx.font = '500 40px Inter'; cx.fillStyle = INK; cx.fillText(L.name, bx + sl + pad, by + 50);
  if (L.spec) { cx.font = '400 25px JBMono'; cx.fillStyle = INK2; cx.fillText(L.spec, bx + sl + pad, by + 86); }
  cx.restore();
  texts.push({ id: L.id, text: `${L.idx} ${L.name} ${L.spec || ''}`.trim(), x0: bx, y0: by, x1: bx + bw, y1: by + bh });
}
function drawCard(C, t) {
  if (t < C.t0 || t > C.t1) return;
  const a = seg(t, C.t0, C.t0 + .5) * (1 - seg(t, C.t1 - .4, C.t1));
  cx.save(); cx.globalAlpha = a; cx.textAlign = 'center';
  const y = C.y, dy = (1 - eo(seg(t, C.t0, C.t0 + .6))) * 14;
  cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 24;
  cx.font = `800 ${C.size}px Inter`; cx.fillStyle = INK;
  if ('letterSpacing' in cx) cx.letterSpacing = C.track || '0px';
  cx.fillText(C.title, W / 2, y + dy);
  if ('letterSpacing' in cx) cx.letterSpacing = '0px';
  cx.shadowBlur = 0; cx.fillStyle = ACC; const rw = 120 * eo(seg(t, C.t0 + .2, C.t0 + .8)); cx.fillRect(W / 2 - rw / 2, y + 30 + dy, rw, 4);
  let y1 = y + 40;
  if (C.sub) { cx.shadowBlur = 18; cx.font = `500 ${C.sub_size}px Inter`; cx.fillStyle = 'rgba(241,239,233,.85)';
    C.sub.split('\n').forEach((ln, i) => cx.fillText(ln, W / 2, y + 30 + C.sub_size + 22 + dy + i * C.sub_size * 1.3));
    y1 = y + 30 + C.sub_size + 40 + (C.sub.split('\n').length - 1) * C.sub_size * 1.3; }
  cx.restore();
  texts.push({ id: C.id, text: (C.title + ' ' + C.sub).trim(), x0: 60, y0: y - C.size, x1: W - 60, y1 });
}
// comparison panel: header, small qualifier, then items ticking in as they are spoken
function drawList(Ls, t) {
  if (t < Ls.t0 || t > Ls.t1) return;
  const a = seg(t, Ls.t0, Ls.t0 + .4) * (1 - seg(t, Ls.t1 - .35, Ls.t1));
  const x = 96, y = 250, bw = W - 192, bh = 120 + Ls.items.length * 84;
  cx.save(); cx.globalAlpha = a;
  const sl = (1 - eo(seg(t, Ls.t0, Ls.t0 + .5))) * -16;
  cx.fillStyle = 'rgba(12,13,15,.66)'; cx.beginPath(); cx.roundRect(x + sl, y, bw, bh, 14); cx.fill();
  cx.fillStyle = ACC; cx.fillRect(x + sl, y, 6, bh);
  cx.font = '800 50px Inter'; cx.fillStyle = INK; if ('letterSpacing' in cx) cx.letterSpacing = '2px';
  cx.fillText(Ls.head, x + sl + 40, y + 66); if ('letterSpacing' in cx) cx.letterSpacing = '0px';
  cx.font = '400 26px JBMono'; cx.fillStyle = INK2; cx.fillText(Ls.sub.toUpperCase(), x + sl + 42, y + 104);
  Ls.items.forEach(([txt, ts], i) => {
    if (t < ts - .05) return;
    const k = eo(seg(t, ts - .05, ts + .3)), iy = y + 176 + i * 84;
    cx.save(); cx.globalAlpha = a * k; cx.translate((1 - k) * 24, 0);
    cx.fillStyle = ACC; cx.beginPath(); cx.arc(x + sl + 58, iy - 14, 13, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = '#121316'; cx.lineWidth = 4; cx.lineCap = 'round'; cx.lineJoin = 'round';
    cx.beginPath(); cx.moveTo(x + sl + 51, iy - 14); cx.lineTo(x + sl + 56, iy - 8); cx.lineTo(x + sl + 66, iy - 20); cx.stroke();
    cx.font = '600 46px Inter'; cx.fillStyle = INK; cx.fillText(txt, x + sl + 92, iy);
    cx.restore();
  });
  cx.restore();
  texts.push({ id: Ls.head, text: [Ls.head, Ls.sub, ...Ls.items.map(i => i[0])].join(' '), x0: x, y0: y, x1: x + bw, y1: y + bh });
}
// small name tag floating over a crane
function drawTag(txt, v, a, below = false) {
  if (a <= 0) return; const p = project(v); if (!p.ok) return;
  cx.save(); cx.globalAlpha = a; cx.font = '700 34px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '2px';
  const tw = cx.measureText(txt).width, bx = clamp(p.x - tw / 2 - 20, 36, W - tw - 76), by = below ? p.y + 14 : p.y - 62;
  cx.fillStyle = 'rgba(12,13,15,.7)'; cx.beginPath(); cx.roundRect(bx, by, tw + 40, 56, 10); cx.fill();
  cx.fillStyle = ACC; cx.fillRect(bx, by + 52, tw + 40, 4);
  cx.fillStyle = INK; cx.textAlign = 'center'; cx.fillText(txt, bx + 20 + tw / 2, by + 40);
  cx.beginPath(); if (below) { cx.moveTo(p.x - 10, by); cx.lineTo(p.x + 10, by); cx.lineTo(p.x, by - 14); } else { cx.moveTo(p.x - 10, by + 56); cx.lineTo(p.x + 10, by + 56); cx.lineTo(p.x, by + 70); } cx.fillStyle = ACC; cx.fill();
  cx.restore();
  texts.push({ id: 'tag ' + txt, text: txt, x0: bx, y0: by, x1: bx + tw + 40, y1: by + 56, pass: true });
}
// word-by-word subtitles: words appear as spoken; the spoken word sits on an orange highlight
const SUBF = '700 56px Inter', SUBLH = 76, SUBMAX = 920, SUBBASE = 1585;
function drawSub(t) {
  const G = GROUPS.find(c => !c.noburn && t >= c.t0 && t < c.t1); if (!G) return;
  const fade = 1 - seg(t, G.t1 - .14, G.t1);
  cx.save(); cx.font = SUBF;
  const sp = cx.measureText(' ').width + 4;
  const lines = [[]]; let lw = 0;
  for (const w of G.words) {
    const ww = cx.measureText(w.w).width;
    if (lines[lines.length - 1].length && lw + sp + ww > SUBMAX) { lines.push([]); lw = 0; }
    const L = lines[lines.length - 1]; lw += (L.length ? sp : 0) + ww; L.push({ ...w, ww });
  }
  const base = SUBBASE - (lines.length - 1) * SUBLH;
  const topY = base - 64, botY = base + (lines.length - 1) * SUBLH + 34, mid = (topY + botY) / 2, hh = (botY - topY) / 2 + 44;
  const gr = cx.createLinearGradient(0, mid - hh, 0, mid + hh);
  gr.addColorStop(0, 'rgba(8,9,11,0)'); gr.addColorStop(.3, 'rgba(8,9,11,.45)'); gr.addColorStop(.7, 'rgba(8,9,11,.45)'); gr.addColorStop(1, 'rgba(8,9,11,0)');
  cx.globalAlpha = fade * seg(t, G.t0, G.t0 + .15); cx.fillStyle = gr; cx.fillRect(0, mid - hh, W, hh * 2);
  const all = G.words;
  lines.forEach((L, li) => {
    const tot = L.reduce((s, w, i) => s + w.ww + (i ? sp : 0), 0);
    let x = W / 2 - tot / 2; const y = base + li * SUBLH;
    for (const w of L) {
      const k = all.findIndex(o => o.s === w.s && o.w === w.w), nxt = all[k + 1];
      const on = t >= w.s - .03, a = seg(t, w.s - .03, w.s + .07);
      const activeEnd = nxt ? nxt.s : w.e + .35, act = t >= w.s - .03 && t < activeEnd;
      if (on) {
        const pop = 1 + .12 * (1 - eo(seg(t, w.s - .03, w.s + .15)));
        cx.save(); cx.globalAlpha = fade * a; cx.translate(x + w.ww / 2, y - 18); cx.scale(pop, pop);
        if (act) {
          cx.fillStyle = ACC; cx.beginPath(); cx.roundRect(-w.ww / 2 - 12, -40, w.ww + 24, 64, 12); cx.fill();
          cx.fillStyle = '#121316'; cx.shadowBlur = 0;
        } else { cx.shadowColor = 'rgba(0,0,0,.9)'; cx.shadowBlur = 14; cx.shadowOffsetY = 2; cx.fillStyle = INK; }
        cx.textAlign = 'center'; cx.fillText(w.w, 0, 18);
        cx.restore();
      }
      x += w.ww + sp;
    }
  });
  cx.restore();
}
// arrow in screen space from a world point: dir -1 up, +1 down; len px; label beside it
function drawArrow(v, dir, len, lw, label, a, side = 1) {
  const p = project(v); if (!p.ok || a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = ACC; cx.fillStyle = ACC; cx.lineWidth = lw; cx.lineCap = 'round';
  cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  const y0 = p.y + dir * 18, y1 = y0 + dir * len, hd = lw * 1.6 + 12;
  cx.beginPath(); cx.moveTo(p.x, y0); cx.lineTo(p.x, y1 - dir * hd * .8); cx.stroke();
  cx.beginPath(); cx.moveTo(p.x - hd * .75, y1 - dir * hd); cx.lineTo(p.x + hd * .75, y1 - dir * hd); cx.lineTo(p.x, y1); cx.closePath(); cx.fill();
  cx.shadowBlur = 14; cx.font = '800 40px Inter'; cx.fillStyle = INK; cx.textAlign = side > 0 ? 'left' : 'right';
  const ly = (y0 + y1) / 2 + 14; cx.fillText(label, p.x + side * (lw + 22), ly);
  cx.restore();
  const tw = 30 * label.length;
  texts.push({ id: 'arrow ' + label, text: label, x0: side > 0 ? p.x + lw + 22 : p.x - lw - 22 - tw, y0: ly - 34, x1: side > 0 ? p.x + lw + 22 + tw : p.x - lw - 22, y1: ly + 8, pass: true });
}
// vertical dimension bar between two world points, with a label
function drawDim(va, vb, label, a, side = 1) {
  const p = project(va), q = project(vb); if (!p.ok || !q.ok || a <= 0) return;
  const x = p.x + side * 70;
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = INK; cx.lineWidth = 3; cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 8;
  cx.beginPath(); cx.moveTo(x, p.y); cx.lineTo(x, q.y); cx.moveTo(x - 14, p.y); cx.lineTo(x + 14, p.y); cx.moveTo(x - 14, q.y); cx.lineTo(x + 14, q.y); cx.stroke();
  if (Math.abs(q.y - p.y) > 30) {
    cx.font = '800 44px Inter'; cx.textAlign = 'center'; const tw = cx.measureText(label).width + 26, my = (p.y + q.y) / 2;
    cx.fillStyle = 'rgba(12,13,15,.75)'; cx.beginPath(); cx.roundRect(x - tw / 2, my - 32, tw, 60, 10); cx.fill();
    cx.fillStyle = ACC; cx.fillRect(x - tw / 2, my + 24, tw, 4); cx.fillStyle = INK; cx.fillText(label, x, my + 14);
  }
  cx.restore();
}
// number badge on a rope fall
function badge(v, n, a) {
  const p = project(v); if (!p.ok || a <= 0) return;
  const k = eo(a), r = 30 * (1 + .25 * (1 - k));
  cx.save(); cx.globalAlpha = Math.min(1, a * 1.5); cx.fillStyle = ACC; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  cx.beginPath(); cx.arc(p.x, p.y, r, 0, Math.PI * 2); cx.fill(); cx.shadowBlur = 0;
  cx.fillStyle = '#121316'; cx.font = '800 36px Inter'; cx.textAlign = 'center'; cx.fillText(String(n), p.x, p.y + 13);
  cx.restore();
}
// power state chip, top centre
function drawChip(on, a) {
  if (a <= 0) return;
  const txt = on ? 'POWER ON' : 'POWER OFF';
  cx.save(); cx.globalAlpha = a; cx.font = '800 38px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '3px';
  const tw = cx.measureText(txt).width, w = tw + 110, h = 74, x = W / 2 - w / 2, y = 196;
  cx.fillStyle = on ? ACC : 'rgba(12,13,15,.72)'; cx.beginPath(); cx.roundRect(x, y, w, h, 37); cx.fill();
  if (!on) { cx.strokeStyle = 'rgba(241,239,233,.5)'; cx.lineWidth = 2; cx.stroke(); }
  cx.fillStyle = on ? '#121316' : 'rgba(241,239,233,.5)'; cx.beginPath(); cx.arc(x + 44, y + h / 2, 12, 0, Math.PI * 2);
  if (on) cx.fill(); else { cx.lineWidth = 4; cx.strokeStyle = cx.fillStyle; cx.stroke(); }
  cx.fillStyle = on ? '#121316' : INK; cx.fillText(txt, x + 74, y + 50);
  cx.restore();
  texts.push({ id: 'chip', text: txt, x0: x, y0: y, x1: x + w, y1: y + h });
}
// horizontal arrow in screen space from a world point: dir +1 right, -1 left; label above it
function drawHArrow(v, dir, len, lw, label, a) {
  const p = project(v); if (!p.ok || a <= 0) return;
  const k = eo(Math.min(1, a * 1.4));
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = ACC; cx.fillStyle = ACC; cx.lineWidth = lw; cx.lineCap = 'round';
  cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  const x0 = p.x, x1 = x0 + dir * len * k, hd = lw * 1.6 + 12;
  cx.beginPath(); cx.moveTo(x0, p.y); cx.lineTo(x1 - dir * hd * .8, p.y); cx.stroke();
  cx.beginPath(); cx.moveTo(x1 - dir * hd, p.y - hd * .75); cx.lineTo(x1 - dir * hd, p.y + hd * .75); cx.lineTo(x1, p.y); cx.closePath(); cx.fill();
  cx.shadowBlur = 14; cx.font = '800 38px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '2px';
  cx.fillStyle = INK; cx.textAlign = 'center'; const tw = cx.measureText(label).width;
  const lx = clamp((x0 + x0 + dir * len) / 2, tw / 2 + 40, W - tw / 2 - 40); cx.fillText(label, lx, p.y - 30);
  cx.restore();
  texts.push({ id: 'harrow ' + label, text: label, x0: lx - tw / 2, y0: p.y - 66, x1: lx + tw / 2, y1: p.y - 24 });
}
// pulsing ring on a world point (wheel markers)
function ring(v, a, t) {
  const p = project(v); if (!p.ok || a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = ACC; cx.lineWidth = 5; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  cx.beginPath(); cx.arc(p.x, p.y, 34 + 6 * Math.sin(t * 6) ** 2, 0, Math.PI * 2); cx.stroke();
  cx.fillStyle = ACC; cx.beginPath(); cx.arc(p.x, p.y, 7, 0, Math.PI * 2); cx.fill(); cx.restore();
}

// rotation arrows around an axis along z (a motor turning), drawn in perspective
function drawSpin(c, r, a, ph, ax = 'z') {      // ax 'x': the ring lies in the y-z plane (a shaft along x)
  if (a <= 0) return;
  const pts = [], n = 40, span = Math.PI * 1.45;
  for (let k = 0; k <= n; k++) { const q = ph + span * k / n; const p = project(ax === 'x' ? V(c.x, c.y + r * Math.cos(q), c.z + r * Math.sin(q)) : V(c.x + r * Math.cos(q), c.y + r * Math.sin(q), c.z)); if (!p.ok) return; pts.push(p); }
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = ACC; cx.fillStyle = ACC; cx.lineWidth = 9; cx.lineCap = 'round'; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  cx.beginPath(); pts.slice(0, -3).forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.stroke();
  const b = pts[n], q = pts[n - 4], dx = b.x - q.x, dy = b.y - q.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hd = 30;
  cx.beginPath(); cx.moveTo(b.x + ux * 6, b.y + uy * 6); cx.lineTo(b.x - ux * hd - uy * hd * .6, b.y - uy * hd + ux * hd * .6); cx.lineTo(b.x - ux * hd + uy * hd * .6, b.y - uy * hd - ux * hd * .6); cx.closePath(); cx.fill();
  cx.restore();
}
// travel arrow crossed out (screen space, x0 = left end, y = arrow line)
function drawNoTravel(x0, y, a) {
  if (a <= 0) return;
  const k = eo(Math.min(1, a * 1.3)), len = 360, x1 = x0 + len * k, hd = 34;
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = ACC; cx.fillStyle = ACC; cx.lineWidth = 14; cx.lineCap = 'round'; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  cx.beginPath(); cx.moveTo(x0, y); cx.lineTo(x1 - hd * .8, y); cx.stroke();
  cx.beginPath(); cx.moveTo(x1 - hd, y - hd * .75); cx.lineTo(x1 - hd, y + hd * .75); cx.lineTo(x1, y); cx.closePath(); cx.fill();
  cx.font = '800 40px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '3px'; cx.fillStyle = INK; cx.textAlign = 'center'; cx.fillText('TRAVEL', x0 + len / 2, y - 58);
  const xm = x0 + len / 2, r = 48 * eo(seg(a, .3, 1));
  cx.strokeStyle = '#ff3b30'; cx.lineWidth = 16; cx.shadowBlur = 12;
  if (r > 1) { cx.beginPath(); cx.moveTo(xm - r, y - r * .9); cx.lineTo(xm + r, y + r * .9); cx.moveTo(xm + r, y - r * .9); cx.lineTo(xm - r, y + r * .9); cx.stroke(); }
  cx.restore();
  texts.push({ id: 'notravel', text: 'TRAVEL', x0, y0: y - 100, x1: x0 + len, y1: y + 50 });
}
// thick arrow between two world points (screen projected), heads at b (and a if both); label in a pill beside the middle
function drawAxis(va, vb, label, a, both = false, lw = 13, lab = [0, -64]) {
  const p = project(va), q = project(vb); if (!p.ok || !q.ok || a <= 0) return;
  const k = eo(Math.min(1, a * 1.3)), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
  const P = both ? { x: lerp(mx, p.x, k), y: lerp(my, p.y, k) } : p, Qp = both ? { x: lerp(mx, q.x, k), y: lerp(my, q.y, k) } : { x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) };
  const dx = Qp.x - P.x, dy = Qp.y - P.y, L = Math.hypot(dx, dy); if (L < 4) return;
  const ux = dx / L, uy = dy / L, hd = lw * 1.7 + 14;
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = ACC; cx.fillStyle = ACC; cx.lineWidth = lw; cx.lineCap = 'round'; cx.shadowColor = 'rgba(0,0,0,.65)'; cx.shadowBlur = 12;
  cx.beginPath(); cx.moveTo(P.x + (both ? ux * hd * .8 : 0), P.y + (both ? uy * hd * .8 : 0)); cx.lineTo(Qp.x - ux * hd * .8, Qp.y - uy * hd * .8); cx.stroke();
  const head = (x, y, sx, sy) => { cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - sx * hd - sy * hd * .72, y - sy * hd + sx * hd * .72); cx.lineTo(x - sx * hd + sy * hd * .72, y - sy * hd - sx * hd * .72); cx.closePath(); cx.fill(); };
  head(Qp.x, Qp.y, ux, uy); if (both) head(P.x, P.y, -ux, -uy);
  if (label) {
    cx.shadowBlur = 0; cx.font = '800 36px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '2px';
    const tw = cx.measureText(label).width, bx = clamp(mx + lab[0] - tw / 2 - 18, 40, W - tw - 76), by = my + lab[1] - 28;
    cx.fillStyle = 'rgba(12,13,15,.72)'; cx.beginPath(); cx.roundRect(bx, by, tw + 36, 54, 10); cx.fill();
    cx.fillStyle = ACC; cx.fillRect(bx, by + 50, tw + 36, 4); cx.fillStyle = INK; cx.fillText(label, bx + 18, by + 39);
    texts.push({ id: 'axis ' + label, text: label, x0: bx, y0: by, x1: bx + tw + 36, y1: by + 54 });
  }
  cx.restore();
}
// numbered title pill, top centre (1 LONG TRAVEL, 2 CROSS TRAVEL)
function drawTitle(n, txt, a, y = 196) {
  if (a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.font = '800 44px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '3px';
  cx.font = '800 32px Inter'; const nw = Math.max(52, cx.measureText(n).width + 26); cx.font = '800 44px Inter';
  const tw = cx.measureText(txt).width, w = tw + nw + 78, h = 84, x = W / 2 - w / 2, yy = y + (1 - eo(Math.min(1, a))) * -12;
  cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 14;
  cx.fillStyle = 'rgba(12,13,15,.78)'; cx.beginPath(); cx.roundRect(x, yy, w, h, 42); cx.fill(); cx.shadowBlur = 0;
  cx.strokeStyle = ACC; cx.lineWidth = 3; cx.stroke();
  cx.fillStyle = ACC; cx.beginPath(); cx.roundRect(x + 16, yy + 16, nw, 52, 26); cx.fill();
  cx.fillStyle = '#121316'; cx.font = '800 32px Inter'; cx.textAlign = 'center'; cx.fillText(n, x + 16 + nw / 2, yy + h / 2 + 11);
  cx.textAlign = 'left'; cx.font = '800 44px Inter'; cx.fillStyle = INK; cx.fillText(txt, x + nw + 40, yy + 58);
  cx.restore();
  texts.push({ id: 'title ' + txt, text: n + ' ' + txt, x0: x, y0: yy, x1: x + w, y1: yy + h });
}
// dashed trace of the hook's position on the floor
function drawTrace(pts, a) {
  if (a <= 0 || pts.length < 2) return;
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = '#ffd6a0'; cx.lineWidth = 7; cx.lineCap = 'round'; cx.setLineDash([16, 14]); cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 8;
  cx.beginPath(); pts.forEach((v, i) => { const p = project(v); i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y); }); cx.stroke();
  const p0 = project(pts[0]); cx.setLineDash([]); cx.fillStyle = '#ffd6a0'; cx.beginPath(); cx.arc(p0.x, p0.y, 10, 0, Math.PI * 2); cx.fill();
  cx.restore();
}

// fade a part (ghost view): transparent with its edges kept faintly visible
function alpha(id, a) {
  for (const { m } of REG[id].mats) {
    const tr = a < .999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
    m.opacity = a; m.depthWrite = a > .6;
  }
}
const GHOST = ['dg', 'et', 'etOut', 'wheels', 'ltGear', 'ltMotor'];
const ghostMeshes = []; dg.g.traverse(o => { if (o.isMesh && GHOST.some(id => REG[id].mats.some(x => x.m === o.material))) ghostMeshes.push(o); });

// ---------- render(t) ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const win = (t, a, b, f = .35) => Math.min(seg(t, a, a + f), 1 - seg(t, b - f, b));
window.DUR = DUR;
window.render = t => {
  const bz = 0, hx = LX, dx = hx + .15, hy = HY(t), ex = EXP(t);
  floor.visible = false;
  // ----- crane: the hoist parts slide apart along the exploded-view amount ex -----
  dg.g.position.z = bz;
  dgT.g.position.set(dx, 0, bz);
  drumP.g.position.set(dx, 1.5 * ex, bz); gbox.g.position.set(dx + .25 * ex, .75 * ex, bz);
  drive.g.position.set(dx + .9 * ex, 0, bz); cbrake.g.position.set(dx + 1.3 * ex, 0, bz);
  pend.position.set(hx, hy, bz);
  dgDrum.rotation.x = DANG(t); mSpin.rotation.x = MANG(t);
  for (const w of dgWheels) w.rotation.y = 0;
  const dB = DRUMY - .3 + 1.5 * ex, sy = hy + CSY;                                 // rope ends follow the drum
  { const p = Path(bz);
    p.to(hx - 3 * CRP, dB).to(hx - 3 * CRP, sy).arc(hx - CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx - CRP, EQY)
     .arc(hx, EQY, CRP, Math.PI, 0).to(hx + CRP, sy).arc(hx + CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx + 3 * CRP, dB);
    setRope(craneRope, p.pts); }
  for (const sh of dgSh) sh.rotation.z = (hy - HYH) / CRP * .5;
  // ----- steel load on slings: rests on the floor until the hook lifts it -----
  load.g.position.set(hx, Math.max(0, hy - SLING - LTOP), bz);
  { const a = V(0, -.95, 0); SLEG.forEach((l, i) => stretch(l, a, V((i ? 1 : -1) * 1.5, -SLING + .05, 0))); }
  // ----- girders and end carriages fade out so the hoist shows -----
  { const ga = GHOSTA(t); for (const id of GHOST) alpha(id, 1 - .95 * ga); for (const o of ghostMeshes) o.castShadow = ga < .5; }
  // ----- part highlights (orange glow on the word that names the part) -----
  const pulse = .75 + .25 * Math.sin(t * 6);
  const hiMo = Math.max(win(t, S.motor - .1, S.rot + .9, .3), win(t, S.motor0 - .1, S.drum0 - .05, .15) * .8);
  const hiGb = win(t, S.gear - .1, S.e4 + .3, .3);
  const hiDr = Math.max(win(t, S.drum - .1, S.wire - .1, .3), win(t, S.drum0 - .05, S.wire0 - .05, .15) * .8, win(t, S.asd, S.up - .2, .3) * .8);
  const hiRo = Math.max(win(t, S.wire - .1, S.passes + .2, .3), win(t, S.wire0 - .05, S.e0 + .5, .2) * .8, win(t, S.passes, S.pulley - .1, .25));
  const hiSh = win(t, S.pulley - .1, S.hookb - .05, .3);
  const hiHb = Math.max(win(t, S.hookb - .05, S.e6 + .4, .3), win(t, S.hook - .1, S.e7 + .2, .25) * .7);
  const hiLd = win(t, S.load - .2, S.e7 + .3, .25) * .7;
  const hiAll = win(t, S.meet, S.hoist + .3, .25) * .5;
  look('drive', Math.max(hiMo, hiAll) * pulse, 0); look('cbrake', Math.max(hiMo, hiAll) * pulse * .6, 0);
  look('gbox', Math.max(hiGb, hiAll) * pulse, 0);
  look('drum', Math.max(hiDr, hiAll) * pulse, 0);
  look('ropes', hiRo * pulse * .9, 0);
  look('eqS', hiSh * 1.1 * pulse, 0);
  look('dgHook', Math.max(hiSh * .9, hiHb * 1.1) * pulse, 0);
  look('load', hiLd * pulse, 0);
  flowsEnd();
  // camera + light rig
  const c = Q.get('cam') ? Q.get('cam').split(',').map(Number) : CAM(t), f = c[6];
  if (Math.abs(camera.fov - (c[7] || 38)) > 1e-4) { camera.fov = c[7] || 38; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2] + f * bz); camera.lookAt(c[3], c[4], c[5] + f * bz); camera.updateMatrixWorld();
  const tgt = V(c[3], c[4], c[5] + f * bz);
  const fwd = tgt.clone().sub(camera.position).setY(0).normalize(), side = V(-fwd.z, 0, fwd.x);
  key.position.copy(tgt).addScaledVector(fwd, -18).addScaledVector(side, -12).add(V(0, 30, 0)); key.target.position.copy(tgt).setY(Math.min(tgt.y, 6));
  rim.position.copy(tgt).addScaledVector(fwd, 24).addScaledVector(side, 8).add(V(0, 10, 0)); rim.target.position.copy(tgt);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  post.composer.render();
  // ----- overlay -----
  texts = [];
  cx.clearRect(0, 0, W, H);
  { const lines = ['ILLUSTRATIVE MODEL'];
    cx.save(); cx.font = '500 20px JBMono'; cx.fillStyle = 'rgba(241,239,233,.42)'; cx.textAlign = 'right';
    lines.forEach((s, i) => cx.fillText(s, W - 64, 108 + i * 28)); cx.restore();
    texts.push({ id: 'note', text: lines.join(' '), x0: W - 400, y0: 88, x1: W - 64, y1: 116, pass: true }); }
  // world anchors of the hoist parts (follow the exploded offsets)
  const mo = V(dx + 1.18 + .9 * ex, DRUMY + .22, 0), gb = V(dx + .66 + .25 * ex, DRUMY + .06 + .75 * ex, 0), dr = V(dx - .15, DRUMY + 1.5 * ex, 0);
  const rp = V(hx - 3 * CRP, (DRUMY - .3 + hy + CSY) / 2 + .75 * ex, 0), eq = V(hx, EQY, 0), sh = V(hx + CSX, hy + CSY, 0), hb = V(hx, hy - .45, 0);
  // hook: motor, drum and wire rope named on the whole crane (tags in turn)
  drawTag('MOTOR', V(hx + 1.5, DRUMY + .6, 0), win(t, S.motor0 - .1, S.drum0 - .05, .12));
  drawTag('DRUM', V(hx, DRUMY + .65, 0), win(t, S.drum0 - .05, S.wire0 - .05, .12));
  drawTag('WIRE ROPE', V(hx - .4, hy + 1.8, 0), win(t, S.wire0 - .05, S.e0 + .4, .2));
  // meet the hoist, then one numbered step per part
  drawTag('WIRE ROPE HOIST', V(hx + .6, DRUMY + .7, 0), win(t, S.meet + .3, S.hoist + .1, .2) * (1 - ex));
  drawTitle('1', 'ELECTRIC MOTOR', win(t, S.first - .1, S.e3 + .5, .3));
  drawTitle('2', 'GEARBOX', win(t, S.gear - .2, S.e4 + .5, .3));
  drawTitle('3', 'ROPE DRUM + WIRE ROPE', win(t, S.drives - .15, S.e5 + .5, .3));
  drawTitle('4', 'PULLEYS + HOOK BLOCK', win(t, S.passes - .15, S.e6 + .5, .3));
  drawTitle('5', 'LIFT AND LOWER', win(t, S.asd - .15, S.e7 + .5, .3));
  drawTag('MOTOR', mo.clone().add(V(.2, .55, 0)), win(t, S.motor - .1, S.rot + .8, .25));
  drawSpin(mo.clone().add(V(.78, 0, 0)), .5, win(t, S.motor + .3, S.gear - .1, .25), MANG(t), 'x');
  drawTag('GEARBOX', gb.clone().add(V(.9, .55, 0)), win(t, S.gear - .1, S.e4 + .3, .25));
  drawTag('LOWER SPEED', dr.clone().add(V(0, 1.0, 0)), win(t, S.speed - .1, S.torque - .15, .2));
  drawTag('MORE TORQUE', dr.clone().add(V(0, 1.0, 0)), win(t, S.torque - .1, S.e4 + .2, .2));
  drawSpin(mo.clone().add(V(.78, 0, 0)), .5, win(t, S.reduces, S.drives - .1, .25) * .6, MANG(t), 'x');
  drawSpin(dr.clone().add(V(.78, 0, 0)), .55, win(t, S.reduces + .3, S.drives + .5, .25), DANG(t), 'x');
  drawTag('ROPE DRUM', dr.clone().add(V(-.1, .7, 0)), win(t, S.drum - .1, S.wire - .1, .25));
  drawTag('WIRE ROPE', rp.clone().add(V(-.1, 0, .2)), win(t, S.wire - .1, S.passes + .2, .25), true);
  drawTag('SHEAVES', eq.clone().add(V(-.5, 0, 0)), win(t, S.pulley - .1, S.hookb - .05, .2));
  drawTag('SHEAVES', sh.clone().add(V(.35, .1, 0)), win(t, S.pulley - .1, S.hookb - .05, .2));
  drawTag('HOOK BLOCK', hb.clone().add(V(1.0, .5, 0)), win(t, S.hookb - .05, S.e6 + .4, .25));
  // drum turning, then lifting and lowering
  drawSpin(V(dx - .15 + .78, DRUMY, 0), .5, win(t, S.rotates - .1, S.hook - .1, .2), DANG(t), 'x');
  drawTag('ROPE DRUM', V(dx - .15, DRUMY + .6, 0), win(t, S.asd + .4, S.hook - .1, .2));
  { const v = HY(t + .05) - HY(t - .05), up = clamp(v * 14), dn = clamp(-v * 14), aw = win(t, S.asd, S.e7 + .4, .25);
    drawArrow(V(hx - 1.9, hy - 1.0, 0), -1, 190, 14, 'UP', aw * up, -1);
    drawArrow(V(hx - 1.9, hy - 1.0, 0), 1, 190, 14, 'DOWN', aw * dn, -1); }
  drawTag('STEEL LOAD', V(hx + 1.3, load.g.position.y + LTOP + .1, 0), win(t, S.load - .3, S.e7 + .4, .25));
  drawTag('HOOK', V(hx + 1.2, hy + .25, 0), win(t, S.hook - .1, S.up + .6, .2));
  for (const C of CARDS) drawCard(C, t);
  drawSub(t);
  { const lw = 88, lh = lw * LOGO.height / LOGO.width, x = 60, y = 70;      // company logo, top left, 88 px wide
    cx.save(); cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 8; cx.drawImage(LOGO, x, y, lw, lh); cx.restore();
    texts.push({ id: 'logo', text: 'logo', x0: x, y0: y, x1: x + lw, y1: y + lh, pass: true }); }
};
window.TEXTS = t => { window.render(t); return texts; };
window.CUES = GROUPS.map(g => ({ t0: g.t0, t1: g.t1, text: g.text }));
window.EV = [];
{
  const E_ = window.EV;
  for (const C of CARDS) E_.push({ t: C.t0, type: 'card' });
  E_.push({ t: S.lift - .3, t1: S.lift + 2.0, type: 'motor', kind: 'hoist' });                         // hook lifts the steel load
  E_.push({ t: S.motor0, type: 'tick' }, { t: S.drum0, type: 'tick' }, { t: S.wire0, type: 'tick' });
  E_.push({ t: S.welcome + 2.5, type: 'whoosh' }, { t: S.meet, type: 'tick' });
  E_.push({ t: S.hoist, type: 'whoosh' });                                                              // exploded view
  E_.push({ t: S.first - .1, type: 'tick' }, { t: S.motor, t1: S.winds - .4, type: 'motor', kind: 'hoist' });
  E_.push({ t: S.gear - .1, type: 'tick' }, { t: S.drives - .1, type: 'tick' }, { t: S.drum, type: 'tick' }, { t: S.wire, type: 'tick' });
  E_.push({ t: S.winds - .1, t1: S.unwinds + .7, type: 'motor', kind: 'hoist' });
  E_.push({ t: S.passes - .1, type: 'tick' }, { t: S.pulley, type: 'tick' }, { t: S.hookb, type: 'tick' });
  E_.push({ t: S.asd - .1, type: 'whoosh' });                                                           // parts come back together
  E_.push({ t: S.up - .4, t1: S.up + .9, type: 'motor', kind: 'hoist' }, { t: S.lowering - .3, t1: S.lowering + .9, type: 'motor', kind: 'hoist' });
  E_.push({ t: S.lowering + .9, type: 'close' });                                                       // load set down
  E_.push({ t: S.thats, t1: S.thats + 2.2, type: 'motor', kind: 'hoist' });
  E_.push({ t: 0, type: 'music', a: S.first, b: S.asd, end: S.brand });
}
const LOGO = new Image(); LOGO.src = 'brand/company-logo-transparent.png'; await LOGO.decode();
await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
