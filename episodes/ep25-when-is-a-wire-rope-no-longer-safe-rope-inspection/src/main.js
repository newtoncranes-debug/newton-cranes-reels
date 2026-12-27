// When Is a Wire Rope No Longer Safe? (Episode 24). Vertical 1080x1920. This film's own code is the last live block of the file.
// The picture is a pure function of t. Illustrative model: no dimensions, rope construction or discard limits are shown.
// Crane, hoist (makeHoist), overlay and subtitle code carried over from earlier films.
// Older code sits in comments / never-called functions (OLD*) or hidden parts.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from './post.js';
import { clamp, lerp, seg, ss, eio, ei, eo, track, mulberry, spring } from './lib.js';
const RND = mulberry(7);
import { GROUPS, PARTS, LISTS, CARDS, DUR, T, E, Tw, S } from './timeline.js';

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
const LX = 3, LZ = -3.5;                                     // steel load position on the floor (under the hook, hoist parked at x = -2)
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

// ---------- factory shell: two far walls with window bands (illustrative), behind the crane as seen by every camera ----------
{
  const wall = (len, x, z, ry) => {
    const tx = canvasTex(1024, 256, (g, w, hh) => {
      g.fillStyle = '#2b2f35'; g.fillRect(0, 0, w, hh);
      g.strokeStyle = 'rgba(10,11,13,.55)'; g.lineWidth = 3; for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, hh); g.stroke(); }
      for (let i = 20; i < w; i += 128) { g.fillStyle = '#6f879c'; g.fillRect(i, 40, 88, 62); g.strokeStyle = '#23262b'; g.lineWidth = 5; for (let k = 0; k < 4; k++) g.strokeRect(i + k * 22, 40, 22, 62); }
      g.fillStyle = '#41464d'; for (let i = 0; i < w; i += 128) g.fillRect(i, 0, 12, hh);
      g.fillStyle = '#d9a21e'; g.fillRect(0, hh - 22, w, 5);
      const f = g.createLinearGradient(0, 0, 0, hh); f.addColorStop(0, 'rgba(14,15,17,.95)'); f.addColorStop(.3, 'rgba(14,15,17,0)'); g.fillStyle = f; g.fillRect(0, 0, w, hh);
    });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(len, 11), new THREE.MeshStandardMaterial({ map: tx, roughness: .95, metalness: 0 }));
    o.position.set(x, 5.5, z); o.rotation.y = ry; scene.add(o);
  };
  wall(60, -15, 0, Math.PI / 2); wall(30, 0, -30, 0);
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
const SLING = 1.35;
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
const LTOP = .14 + 2 * .3;                                  // top of the bundle
{
  const C = load.g, m = load.m;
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
const hsh = part('hsh', dgHook.g);                                  // the two sheaves in the hook block (own part so they can glow alone)
{
  const G = dgHook.g, m = dgHook.m;
  for (const sx of [-1, 1]) { const s = new THREE.Group(); s.position.set(sx * CSX, CSY, 0); G.add(s); dgSh.push(sheave(hsh, CR, CTH, s)); }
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
const NEARWEB = { meshes: [], mat: null };          // near girder's side plates: faded out for the hoist close-ups so the hook block and switch can be seen
const wheelsP = part('wheels', dg.g), etP = part('et', dg.g), etOut = part('etOut', dg.g), ltGear = part('ltGear', dg.g), ltMotor = part('ltMotor', dg.g);
{
  const C = dg.g, m = dg.m, h = GTOP - GBOT;
  for (const sx of [-1, 1]) endTruck(C, sx * HS, ZD, 3.6, sx);
  for (const gz of [-GZ, GZ]) {
    const g = new THREE.Group(); g.position.set(0, (GBOT + GTOP) / 2, ZD + gz); C.add(g);
    box(SPAN + .5, .05, .5, m(M.yellow), 0, h / 2 - .025, 0, g); box(SPAN + .5, .05, .5, m(M.yellow), 0, -h / 2 + .025, 0, g);
    if (gz > 0) { const wm = m(M.yellow.clone()); NEARWEB.mat = wm; NEARWEB.meshes.push(box(SPAN + .5, h - .1, .03, wm, 0, 0, .235, g), box(SPAN + .5, h - .1, .03, wm, 0, 0, -.235, g)); }
    else { box(SPAN + .5, h - .1, .03, m(M.yellow), 0, 0, .235, g); box(SPAN + .5, h - .1, .03, m(M.yellow), 0, 0, -.235, g); }
    box(SPAN + .5, .08, .07, m(M.rail), 0, h / 2 + .04, 0, g);                         // trolley rail on top
    for (const ex of [-1, 1]) box(.03, h, .5, m(M.yellow), ex * (SPAN + .5) / 2, 0, 0, g);   // girder end plates
  }
  for (const sx of [-1, 1]) box(.3, .9, 2 * GZ - .5, m(M.yellow), sx * (HS - .1), (GBOT + GTOP) / 2, ZD, C);
  for (const sz of [1, -1]) { const bp = brandPlate(m, 6.5, -2.4, (GBOT + GTOP) / 2, ZD + sz * (GZ + .252), sz < 0, C); if (sz > 0) NEARWEB.meshes.push(bp); }
}
const dgT = part('dgT'), dgWheels = [], dgDrum = new THREE.Group();
const drumP = part('drum', dgT.g);
const WRT = .2;                                  // trolley wheel tread radius (illustrative)
const tWheel = part('tWheel', dgT.g), tPlate = part('tPlate', dgT.g), ctm = part('ctm', dgT.g), ctg = part('ctg', dgT.g), ctSpin = new THREE.Group();
{
  const T = dgT.g, m = dgT.m;
  for (const sz of [-1, 1]) box(2.1, .24, .22, m(M.dark), 0, FY, sz * GZ, T);
  for (const sx of [-1, 1]) box(.22, .24, 2 * GZ + .22, m(M.dark), sx * .94, FY, 0, T);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * .72, TRAIL + WRT, sz * GZ); g.rotation.y = Math.PI / 2; T.add(g);
    dgWheels.push(wheel(tWheel, WRT, .14, g));
    box(.48, .3, .05, tPlate.m(M.dark), sx * .72, TRAIL + .26, sz * (GZ + .1), tPlate.g);
    box(.48, .3, .05, tPlate.m(M.dark), sx * .72, TRAIL + .26, sz * (GZ - .1), tPlate.g);
  }
  // cross-travel drive (one common arrangement; designs vary): gearbox on the axle of one trolley wheel, motor alongside it
  { const gx = -.72, ay = TRAIL + WRT, z = GZ + .27, my = ay + .03;
    const G = ctg.m, Mo = ctm.m, lb = new THREE.MeshPhysicalMaterial({ color: 0x5f86ad, roughness: .4, metalness: .4, clearcoat: .3 }),
      lg = new THREE.MeshPhysicalMaterial({ color: 0x8a9098, roughness: .45, metalness: .5 });
    cyl(.045, .2, m(M.drum), 'z', gx, ay, GZ + .1, T, 20);                                       // axle stub into the gearbox
    box(.34, .34, .22, G(lg), gx, ay + .02, z, ctg.g);
    box(.38, .05, .25, G(M.dark), gx, ay - .14, z, ctg.g);
    cyl(.085, .04, G(M.drum), 'z', gx, ay, z + .125, ctg.g, 28);
    for (const bx of [-.13, .13]) for (const by of [-.09, .15]) cyl(.018, .03, G(M.dark), 'z', gx + bx, ay + by, z + .115, ctg.g, 8);
    cyl(.135, .48, Mo(lb), 'x', gx - .41, my, z, ctm.g, 40);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; box(.4, .022, .022, Mo(lb), gx - .41, my + .137 * Math.cos(a), z + .137 * Math.sin(a), ctm.g); }
    cyl(.142, .08, Mo(M.dark), 'x', gx - .68, my, z, ctm.g, 40);                                  // fan cowl
    box(.14, .07, .12, Mo(M.dark), gx - .38, my + .17, z, ctm.g);                                 // terminal box
    ctSpin.position.set(gx - .724, my, z); ctm.g.add(ctSpin);
    for (const k of [0, 1]) { const b = box(.012, .2, .026, Mo(M.orange), 0, 0, 0, ctSpin); b.rotation.x = k * Math.PI / 2; }
  }
  const dm = drumP.m;
  drumP.g.add(dgDrum); dgDrum.position.set(-.15, DRUMY, 0);
  cyl(.3, 1.1, dm(M.drum), 'x', 0, 0, 0, dgDrum, 44);
  { // rope wound on the drum in a helix: it turns with the drum, so the coils appear to travel along it (winding / unwinding)
    const pts = [], N = 12 * 24;
    for (let k = 0; k <= N; k++) { const u = k / N, a = u * 12 * Math.PI * 2; pts.push(new THREE.Vector3(-.5 + u, .318 * Math.cos(a), .318 * Math.sin(a))); }
    const hx2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 2, .02, 6, false), dm(M.rope)); hx2.castShadow = true; dgDrum.add(hx2);
  }
  box(.05, .06, .5, dm(M.orange), .58, 0, 0, dgDrum);
  box(.5, .06, .6, m(M.dark), .9, FY + .15, 0, T);
  const tm = m(new THREE.MeshStandardMaterial({ map: brandTex('#f1efe9', 2048, 160), transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }));
  for (const sz of [1, -1]) { const tp = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7 * 160 / 2048), tm); tp.position.set(0, FY, sz * (GZ + .112)); if (sz < 0) tp.rotation.y = Math.PI; T.add(tp); }
}
// equaliser sheave under the drum (the two inner falls pass over it)
const EQY = DRUMY - .5;
const eqP = part('eqs', dgT.g);
const dgEqG = new THREE.Group(); dgEqG.position.set(-.15, EQY, 0); eqP.g.add(dgEqG);
const dgEq = (() => { for (const sz of [-1, 1]) box(.12, .34, .02, eqP.m(M.dark), 0, .14, sz * .07, dgEqG); return sheave(eqP, CR, CTH, dgEqG); })();

// hoist drive on the crane trolley: motor → gearbox → rope drum (its own part, so it can glow on its own)
const gbx = part('gbx'), mot = part('mot'), cbrake = part('cbrake', mot.g);
const motSp = new THREE.Group(), gbxSp = new THREE.Group();            // input shaft (motor) and output shaft (gearbox → drum), spinning
{
  const T = gbx.g, m = gbx.m;
  box(.4, .6, .56, m(M.dark), .66, DRUMY + .06, 0, T);                                      // gearbox
  gbxSp.position.set(-.145, DRUMY, 0); T.add(gbxSp);                                        // output shaft: from the gearbox into the drum
  cyl(.07, 1.21, m(M.drum), 'x', 0, 0, 0, gbxSp, 24); box(.2, .16, .022, m(M.orange), -.1, 0, 0, gbxSp);
}
{
  const T = mot.g, m = mot.m;
  motSp.position.set(.15, DRUMY + .22, 0); T.add(motSp);                                    // input shaft: from the motor into the gearbox
  cyl(.06, 1.5, m(M.drum), 'x', 0, 0, 0, motSp, 24); box(.2, .14, .02, m(M.orange), .3, 0, 0, motSp);
  cyl(.2, .56, m(M.motor), 'x', 1.18, DRUMY + .22, 0, T, 40);                               // motor
  for (let i = 0; i < 10; i++) box(.5, .018, .03, m(M.motor), 1.18, DRUMY + .22 + .2 * Math.cos(i / 10 * Math.PI * 2), .2 * Math.sin(i / 10 * Math.PI * 2), T);
  cyl(.205, .06, m(M.dark), 'x', 1.48, DRUMY + .22, 0, T, 40);                               // fan cowl end
  box(.16, .1, .14, m(M.dark), 1.12, DRUMY + .45, .0, T);                                    // terminal box
}
// the hoist motor's brake, on the motor's far end (its own part so it can glow)
{ const T = cbrake.g, m = cbrake.m; cyl(.2, .12, m(M.dark), 'x', 1.57, DRUMY + .22, 0, T, 40); cyl(.205, .025, m(M.orange), 'x', 1.6, DRUMY + .22, 0, T, 40); }

// ================= limit switches (illustrative plunger type; real designs and mounting vary) =================
const TRIP_H = 6.525, OVT_H = .15, EXT0 = .3;              // hoist: hook-block height where the striker meets the plunger; overtravel
const XS = 4.8, TRIP_T = 3.03, OVT_T = .3;                  // trolley: striker block x on the girder; trolley centre x at first contact; overtravel
const SWY = 7.55;                                           // hoist switch body centre height
const mkLamp = () => new THREE.MeshBasicMaterial({ color: 0x2f8f5b, toneMapped: false });
const lampH = mkLamp(), lampT = mkLamp(), lampC = mkLamp();
const strikeH = part('strikeH', dgHook.g);                    // striker bar on top of the hook block
box(.14, .05, .3, strikeH.m(M.orange), 0, .55, .2, strikeH.g);
const lswG = new THREE.Group(); scene.add(lswG);              // hoist limit switch, follows the trolley (x = hook x)
const lsw = part('lsw', lswG);
box(1.1, .07, .12, lsw.m(M.dark), .55, 7.76, .22, lsw.g);
box(.22, .3, .15, lsw.m(M.steel), 0, SWY, .22, lsw.g);
box(.2, .04, .13, lsw.m(M.orange), 0, SWY + .15, .22, lsw.g);
{ const l = new THREE.Mesh(new THREE.SphereGeometry(.035, 14, 10), lampH); l.position.set(0, SWY, .22 + .08); lswG.add(l); }
const lswPlunger = cyl(.03, EXT0, lsw.m(M.drum), 'y', 0, SWY - .15, .22, lsw.g, 16);
const lswCap = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), lsw.m(M.roller)); lswCap.castShadow = true; lsw.g.add(lswCap);
const tswG = new THREE.Group(); scene.add(tswG);              // trolley travel limit switch, rides on the trolley (x = trolley x)
const tsw = part('tsw', tswG);
box(.14, .2, .1, tsw.m(M.dark), 1.1, FY, .93, tsw.g);
box(.22, .3, .16, tsw.m(M.steel), 1.28, FY + .02, .94, tsw.g);
box(.2, .04, .14, tsw.m(M.orange), 1.28, FY + .19, .94, tsw.g);
{ const l = new THREE.Mesh(new THREE.SphereGeometry(.035, 14, 10), lampT); l.position.set(1.28, FY + .02, .94 + .09); tswG.add(l); }
const tswPlunger = cyl(.03, EXT0, tsw.m(M.drum), 'x', 0, FY + .02, .94, tsw.g, 16);
const tswCap = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), tsw.m(M.roller)); tswCap.castShadow = true; tsw.g.add(tswCap);
const stk = part('stk', dg.g);                                  // fixed striker (stop) block on the girder, and the control cabinet
box(.16, .88, .2, stk.m(M.orange), XS, GTOP + .06, .98, stk.g);
const ctrl = part('ctrl', dg.g);
box(.8, 1.0, .5, ctrl.m(M.column), 5.95, 6.83, GZ + .25 + .27, ctrl.g);
box(.7, .9, .02, ctrl.m(M.dark), 5.95, 6.83, GZ + .25 + .53, ctrl.g);
box(.5, .06, .02, ctrl.m(M.orange), 5.95, 6.55, GZ + .25 + .545, ctrl.g);
{ const l = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 10), lampC); l.position.set(5.95, 7.1, GZ + .25 + .56); ctrl.g.add(l); }
for (const o of [lswG, tswG, strikeH.g, stk.g, ctrl.g]) o.visible = false;   // limit-switch parts from episode 17: not part of this film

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
// steel load hangs from the hook on two slings: the bundle rests on the floor when the hook block is HYL high
const LD = 2.74, HYL = LD, HYM = 5.4;
pend.add(load.g); load.g.position.set(0, -LD, 0); load.g.rotation.y = Math.PI / 2;
const slingP = part('sling', pend);
for (const sx of [-1, 1]) { const o = cyl(.03, 1, slingP.m(M.sling), null, 0, 0, 0, slingP.g, 10); stretch(o, V0(0, -.79, 0), V0(sx * 1.2, -LD + LTOP + .02, 0)); }
function V0(x, y, z) { return new THREE.Vector3(x, y, z); }
// C-hook (coil lifter) hanging in the hook; its lower arm runs through the coil's eye
const chook = part('chook', pend);
{
  const G = chook.g, m = chook.m;
  const eye = new THREE.Mesh(new THREE.TorusGeometry(.1, .032, 10, 28), m(M.dark)); eye.rotation.y = Math.PI / 2; eye.position.set(0, -.82, 0); eye.castShadow = true; G.add(eye);
  box(.16, .16, .96, m(M.yellow), 0, -.98, -.36, G);        // top arm
  box(.16, 1.5, .16, m(M.yellow), 0, -1.66, -.76, G);       // back
  box(.16, .13, 1.42, m(M.yellow), 0, -2.35, -.11, G);      // lower arm through the coil eye
  box(.16, .1, .08, m(M.yellow), 0, -2.26, .56, G);         // tip lip
  for (const sx of [-1, 1]) box(.004, .05, .9, m(M.stripe), sx * .082, -.98, -.36, G);
}
const COIL_RO = .62, COIL_RI = .27, COIL_W = .78, COIL_Y = -2.285 - COIL_RI;     // coil centre below the hook origin
const coil = part('coil', pend);
{
  const G = coil.g, m = coil.m; G.position.set(0, COIL_Y, 0);
  cyl(COIL_RO, COIL_W, m(M.coil), 'z', 0, 0, 0, G, 72);
  const inn = new THREE.Mesh(new THREE.CylinderGeometry(COIL_RI, COIL_RI, COIL_W + .002, 48, 1, true), m(M.coilIn)); inn.rotation.x = Math.PI / 2; G.add(inn);
  const face = m(new THREE.MeshPhysicalMaterial({ roughness: .32, metalness: .8, map: canvasTex(512, 512, (g) => {
    g.fillStyle = '#a2aab2'; g.fillRect(0, 0, 512, 512);
    for (let r = COIL_RI / COIL_RO * 256; r < 256; r += 3.2) { g.strokeStyle = `rgba(40,44,50,${.25 + .2 * Math.sin(r * 1.7) ** 2})`; g.lineWidth = 1.2; g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.stroke(); }
  }) }));
  for (const sz of [-1, 1]) { const f = new THREE.Mesh(new THREE.RingGeometry(COIL_RI, COIL_RO, 72), face); f.position.z = sz * (COIL_W / 2 + .002); if (sz < 0) f.rotation.y = Math.PI; f.receiveShadow = true; G.add(f); }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(COIL_RO + .008, .014, 8, 72), m(M.orange)); G.add(strap);
}
const hookOnFloor = -COIL_Y + COIL_RO;                   // hook height with the coil resting on the floor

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


// ================= CHAIN HOIST (illustrative): monorail beam, body with cover, motor, pocket wheel, load chain, chain bag, hook, crate =================
const CHX = 4.0, CHZ = 3.4, BYB = 7.45;              // chain hoist beam position (x, z) and bottom of the beam
const SYC = 6.65, RSP = .2, BAGT = 6.0, LP = .084;     // pocket wheel centre height, pitch radius, top of the chain bag, link pitch
const chRoot = new THREE.Group(); scene.add(chRoot); chRoot.position.set(CHX, 0, CHZ);
const chBeam = part('chBeam', chRoot), chBody = part('chBody', chRoot), chCover = part('chCover', chRoot), chMot = part('chMot', chRoot),
  chSpr = part('chSpr', chRoot), chChain = part('chChain', chRoot), chHook = part('chHook', chRoot), chCrate = part('chCrate', chHook.g), chShop = part('chShop', chRoot);
{
  const C = chBeam.g, m = chBeam.m;
  const bm = ibeam(5.2, .3, .2, .03, .025, m(M.steel), 0, BYB + .15, 0, C); bm.rotation.y = Math.PI / 2;
  for (const sx of [-1, 1]) { box(.2, BYB, .2, m(M.column), sx * 2.5, BYB / 2, 0, C); box(.5, .04, .5, m(M.column), sx * 2.5, .02, 0, C); box(.3, .05, .3, m(M.column), sx * 2.5, BYB + .02, 0, C); }
  for (const sz of [-1, 1]) { box(.62, .24, .04, m(M.dark), 0, BYB - .02, sz * .14, C); for (const sx of [-1, 1]) cyl(.06, .03, m(M.wheel), 'z', sx * .2, BYB + .06, sz * .14, C, 16); }
  box(.14, .43, .14, m(M.dark), 0, SYC + .375 + .215, 0, C);                                   // hanger from trolley to body
}
{
  const C = chBody.g, m = chBody.m;
  const HB = new THREE.MeshPhysicalMaterial({ color: 0xb8bec5, roughness: .4, metalness: .35, clearcoat: .3 });   // light grey housing: reads against the yellow girders
  box(.95, .75, .05, m(HB), 0, SYC, -.22, C);                                                  // back plate
  box(.95, .05, .5, m(HB), 0, SYC + .375, 0, C); box(.95, .05, .5, m(HB), 0, SYC - .375, 0, C);
  for (const sx of [-1, 1]) box(.05, .75, .5, m(HB), sx * .475, SYC, 0, C);
  cyl(.13, .05, m(M.dark), 'z', .3, SYC - .17, -.13, C, 24); cyl(.04, .2, m(M.drum), 'x', .38, SYC - .17, -.13, C, 12);   // gear stage behind the pocket wheel
  box(.42, .4, .36, m(M.dark), RSP, BAGT - .2, 0, C); box(.44, .03, .38, m(M.orange), RSP, BAGT - .015, 0, C);   // chain bag
  for (const sx of [-.13, .13]) box(.03, .3, .03, m(M.dark), RSP + sx, (SYC - .375 + BAGT) / 2 - .02, .0, C);
}
{
  const C = chCover.g, m = chCover.m;
  box(.95, .75, .04, m(new THREE.MeshPhysicalMaterial({ color: 0xb8bec5, roughness: .4, metalness: .35, clearcoat: .3 })), 0, SYC, .25, C);
  for (const [x, y] of [[-.38, .3], [.38, .3], [-.38, -.3], [.38, -.3]]) cyl(.025, .02, m(M.dark), 'z', x, SYC + y, .275, C, 10);
}
{
  const C = chMot.g, m = chMot.m, X0 = .475 + .28;
  cyl(.2, .55, m(M.motor), 'x', X0, SYC, 0, C, 40);
  for (let i = 0; i < 10; i++) box(.45, .018, .03, m(M.motor), X0, SYC + .2 * Math.cos(i / 10 * Math.PI * 2), .2 * Math.sin(i / 10 * Math.PI * 2), C);
  cyl(.205, .06, m(M.dark), 'x', X0 + .3, SYC, 0, C, 40); box(.14, .09, .12, m(M.dark), X0 - .05, SYC + .23, 0, C);
}
{
  const C = chSpr.g, m = chSpr.m; C.position.set(0, SYC, 0);                                   // pocket wheel: turns about z
  cyl(RSP * .9, .1, m(M.drum), 'z', 0, 0, 0, C, 40);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const b = box(.075, .075, .14, m(M.drum), Math.cos(a) * RSP, Math.sin(a) * RSP, 0, C); b.rotation.z = a; }
  cyl(.06, .22, m(M.dark), 'z', 0, 0, 0, C, 20); box(.03, .12, .02, m(M.orange), 0, RSP * .5, .06, C);
}
// load chain: instanced links, alternate links turned 90 deg
const LINKG = new THREE.TorusGeometry(.034, .014, 8, 18); LINKG.scale(1, 1.65, 1);
const NL = 110;
const chainMesh = new THREE.InstancedMesh(LINKG, chChain.m(M.rope), NL); chainMesh.castShadow = true; chainMesh.frustumCulled = false; chChain.g.add(chainMesh);
const _o = new THREE.Object3D(), _q90 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), _up = new THREE.Vector3(0, 1, 0);
function chainLinks(hc) {          // chain from the hook up the load side, over the pocket wheel, down the slack side into the bag
  const p = Path(0).to(-RSP, hc + .24).to(-RSP, SYC).arc(0, SYC, RSP, Math.PI, 0).to(RSP, BAGT - .06);
  const P = new Poly(p.pts), L = P.L;
  for (let i = 0; i < NL; i++) {
    const s = (i + .5) * LP;
    if (s >= L) { _o.scale.setScalar(0); _o.updateMatrix(); chainMesh.setMatrixAt(i, _o.matrix); continue; }
    const u = s / L, a = P.getPoint(u), tg = P.getPoint(Math.min(1, u + .004)).sub(P.getPoint(Math.max(0, u - .004))).normalize();
    _o.position.copy(a); _o.quaternion.setFromUnitVectors(_up, tg); if (i & 1) _o.quaternion.multiply(_q90);
    _o.scale.setScalar(1); _o.updateMatrix(); chainMesh.setMatrixAt(i, _o.matrix);
  }
  chainMesh.instanceMatrix.needsUpdate = true;
}
{ // chain hook block + a small crate hung from it
  const C = chHook.g, m = chHook.m;
  box(.17, .2, .15, m(M.dark), 0, .13, 0, C); cyl(.035, .2, m(M.drum), 'y', 0, -.05, 0, C, 16);
  const hk = new THREE.Mesh(new THREE.TorusGeometry(.1, .032, 14, 36, Math.PI * 1.55), m(M.drum));
  hk.rotation.z = Math.PI * .72; hk.position.set(0, -.27, 0); hk.castShadow = true; C.add(hk);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.032, 12, 10), m(M.drum)); C.add(tip);
  const a = Math.PI * .72 + Math.PI * 1.55; tip.position.set(Math.cos(a) * .1, -.27 + Math.sin(a) * .1, 0);
  const K = chCrate.g, k = chCrate.m;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.065, .016, 10, 24), k(M.dark)); ring.rotation.y = Math.PI / 2; ring.position.set(0, -.37, 0); K.add(ring);
  box(.04, .1, .04, k(M.dark), 0, -.47, 0, K);
  const wood = new THREE.MeshPhysicalMaterial({ color: 0x8a6a45, roughness: .85, metalness: 0 });
  box(.9, .6, .7, k(wood), 0, -.82, 0, K);
  for (const sx of [-.27, .27]) box(.06, .62, .72, k(M.dark), sx, -.82, 0, K);
  box(.92, .04, .72, k(M.orange), 0, -.52, 0, K);
}
{ // workshop props: work table with a few parts, tool cabinet
  const C = chShop.g, m = chShop.m;
  box(1.3, .08, .8, m(M.dark), 1.45, .9, 0, C);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.08, .9, .08, m(M.dark), 1.45 + sx * .58, .45, sz * .34, C);
  box(.4, .25, .3, m(M.motor), 1.2, 1.06, .05, C); cyl(.12, .3, m(M.drum), 'y', 1.75, 1.12, -.05, C);
  box(.7, 1.3, .5, m(M.motor), -2.0, .65, -.2, C); for (const y of [.3, .65, 1.0]) box(.6, .04, .02, m(M.orange), -2.0, y, .06, C);
}
const HCL = 1.12, HCH = 4.4;                          // chain hook height: crate on the floor / raised

// (episode-15 exploded hook block: kept for reference inside a function that is never called)
const OLD_HERO = () => {
// ================= HERO: exploded hook block (illustrative, built away from the crane at z = HZ, shown only in its shots) =================
// Same layout as the crane's hook block (two sheaves, four rope falls) but with every part its own group so it can slide apart and glow on its own.
const HSC = 2.6, HB = 6, HZ = -60, HKX = .95;      // HKX: how far the hook drops when the block is exploded
const hero = new THREE.Group(); scene.add(hero); hero.position.set(0, HB, HZ); hero.scale.setScalar(HSC);
const hhHook = part('hhHook', hero), hhLatch = part('hhLatch', hero), hhSheave = part('hhSheave', hero), hhBear = part('hhBear', hero),
  hhFront = part('hhFront', hero), hhBack = part('hhBack', hero), hhSide = part('hhSide', hero), hhCross = part('hhCross', hero), hhRope = part('hhRope', hero);
const hhS = [], hhSp = [], hhB = [], hhCap = [], hhSideB = [];
{
  for (const sx of [-1, 1]) {
    const s = new THREE.Group(); hhSheave.g.add(s); hhS.push(s); hhSp.push(sheave(hhSheave, CR, CTH, s));
    const b = new THREE.Group(); hhBear.g.add(b); hhB.push(b);
    const zc = CTH * .55 + .016, caps = [];
    for (const sz of [-1, 1]) caps.push(cyl(.05, .03, hhBear.m(M.roller), 'z', 0, 0, sz * zc, b, 28));
    hhCap.push(caps);
  }
  box(1.0, .5, .025, hhFront.m(M.stripe), 0, CSY - .02, .1, hhFront.g);
  box(1.0, .5, .025, hhBack.m(M.stripe), 0, CSY - .02, -.1, hhBack.g);
  for (const sx of [-1, 1]) hhSideB.push(box(.05, .5, .19, hhSide.m(M.dark), sx * .52, CSY - .02, 0, hhSide.g));
  box(.4, .12, .24, hhCross.m(M.dark), 0, -.12, 0, hhCross.g);
  cyl(.1, .045, hhBear.m(M.roller), 'y', 0, -.215, 0, hhBear.g, 36).userData.thrust = true;     // thrust bearing under the crosshead
  const G = hhHook.g, m = hhHook.m;
  cyl(.085, .05, m(M.dark), 'y', 0, -.215, 0, G, 24);                                               // hook nut
  cyl(.055, .22, m(M.drum), 'y', 0, -.3, 0, G);
  const hk = new THREE.Mesh(new THREE.TorusGeometry(.17, .055, 16, 48, Math.PI * 1.55), m(M.drum));
  hk.rotation.z = Math.PI * .72; hk.position.set(0, -.62, 0); hk.castShadow = true; G.add(hk);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 12), m(M.drum)); G.add(tip);
  const a = Math.PI * .72 + Math.PI * 1.55; tip.position.set(Math.cos(a) * .17, -.62 + Math.sin(a) * .17, 0);
  box(.26, .03, .05, hhLatch.m(M.orange), 0, -.49, .0, hhLatch.g); cyl(.03, .07, hhLatch.m(M.dark), 'z', -.1, -.49, 0, hhLatch.g, 14);   // safety latch across the hook mouth
}
const heroRope = ropeMesh(hhRope, .02);
const thrustMesh = hhBear.g.children.find(o => o.userData.thrust);
function heroPath(ex, lift) {     // rope in hero-local coordinates; the upper ends are fixed in the world, so the block moves down the falls
  const xi = CSX + .3 * ex, sy = CSY + .22 * ex, yT = 3.0 - lift / HSC, eq = yT - .4;
  return Path(0).to(-(xi + CRP), yT).to(-(xi + CRP), sy).arc(-xi, sy, CRP, Math.PI, 2 * Math.PI).to(-(xi - CRP), eq)
    .arc(0, eq, xi - CRP, Math.PI, 0).to(xi - CRP, sy).arc(xi, sy, CRP, Math.PI, 2 * Math.PI).to(xi + CRP, yT);
}
function heroPose(ex, lift) {
  const xo = CSX + .3 * ex, yo = CSY + .22 * ex, zc = CTH * .55 + .016;
  for (let i = 0; i < 2; i++) {
    hhS[i].position.set((i ? 1 : -1) * xo, yo, 0); hhB[i].position.set((i ? 1 : -1) * xo, yo, 0);
    hhSp[i].rotation.z = lift / HSC / CRP * .5;
    hhCap[i][0].position.z = -zc - .45 * ex; hhCap[i][1].position.z = zc + .45 * ex;
  }
  hhFront.g.position.set(0, 0, 1.0 * ex); hhBack.g.position.set(0, 0, -.5 * ex);
  hhSideB.forEach((b, i) => b.position.x = (i ? 1 : -1) * (.52 + .4 * ex));
  hhCross.g.position.y = -.2 * ex; thrustMesh.position.y = -.215 - .6 * ex;
  hhHook.g.position.y = -HKX * ex; hhLatch.g.position.set(.55 * ex, -HKX * ex, 0);
}
};
// ================= HERO 1: electric motor (illustrative, built away from the crane at z = HZ, shown only in its shots) =================
// A finned frame motor on feet with a terminal box, a fan cowl and a drive shaft that carries a marked hub so the rotation is visible. Proportions illustrative.
const HB = 6, HZ = -60;
const mH = new THREE.Group(); scene.add(mH); mH.position.set(0, HB, HZ); mH.rotation.y = -.55;
const hMot = part('hMot', mH), hMotE = part('hMotE', mH), hMotS = part('hMotS', mH);
const mSpin = new THREE.Group(); mH.add(mSpin);                    // rotor shaft + hub: spins about the motor axis (local x)
{
  const m = hMot.m, e = hMotE.m;
  const HMB = new THREE.MeshPhysicalMaterial({ color: 0x5f86ad, roughness: .4, metalness: .4, clearcoat: .3 }), HMD = new THREE.MeshPhysicalMaterial({ color: 0x8a9098, roughness: .45, metalness: .5 });   // lighter blue frame, mid-grey bells
  cyl(.8, 2.8, m(HMB), 'x', 0, 0, 0, mH, 56);
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; const b = box(2.7, .16, .07, m(HMB), 0, .86 * Math.cos(a), .86 * Math.sin(a), mH); b.rotation.x = a; }
  cyl(.84, .32, e(HMD), 'x', 1.5, 0, 0, mH, 56);                   // drive-end bell
  cyl(.86, .55, e(HMD), 'x', -1.65, 0, 0, mH, 56);                 // fan cowl
  cyl(.3, .08, e(M.drum), 'x', -1.96, 0, 0, mH, 32);
  box(2.5, .16, 1.7, e(HMD), 0, -.92, 0, mH);                      // feet
  box(.8, .42, .7, e(HMD), .1, 1.05, 0, mH);                       // terminal box
  cyl(.1, .3, e(HMD), 'y', .1, 1.35, 0, mH, 16);                   // cable gland
  const s = hMotS.m;
  cyl(.14, 1.4, s(M.drum), 'x', 2.2, 0, 0, mSpin, 32);
  cyl(.5, .14, s(M.steel), 'x', 2.55, 0, 0, mSpin, 48);
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + .4; cyl(.1, .16, s(M.dark), 'x', 2.55, .3 * Math.cos(a), .3 * Math.sin(a), mSpin, 16); }
  box(.02, .1, .86, s(M.orange), 2.63, 0, 0, mSpin);
}
// ================= HERO 2: single-stage reduction gearbox (input pinion + output gear in a housing; tooth counts illustrative: 12 and 48 = 4 : 1) =================
// Housing: back plate, four walls and a cover that lifts off; the gears and shafts stay meshed. Gear axes along z, pinion above the big gear.
const gH = new THREE.Group(); scene.add(gH); gH.position.set(0, HB + 1.05, HZ);
const N1 = 12, N2 = 48, R1 = .5, R2 = 2.0, GT = .14, GW = .5, GCY = -1.6, PCY = GCY + R1 + R2, HYC = -1.05, HHH = 5.8, HWW = 5.0;
const gbIn = part('gbIn', gH), gbOut = part('gbOut', gH), gbHous = part('gbHous', gH), gbCov = part('gbCov', gH), gbMk = part('gbMk', gH);
const pin = new THREE.Group(); pin.position.set(0, PCY, 0); gH.add(pin);
const gear = new THREE.Group(); gear.position.set(0, GCY, 0); gH.add(gear);
const GMI = [new THREE.MeshPhysicalMaterial({ color: 0x5f9bd6, roughness: .4, metalness: .35 }), new THREE.MeshPhysicalMaterial({ color: 0x8fbfe8, roughness: .4, metalness: .35 })];   // input pinion: blue like the motor
const GMO = [new THREE.MeshPhysicalMaterial({ color: 0x9aa3ad, roughness: .4, metalness: .35 }), new THREE.MeshPhysicalMaterial({ color: 0xc4cad0, roughness: .4, metalness: .35 })];   // output gear: light steel
function gearOf(P, grp, r, N, mats) {
  cyl(r - GT / 2 - .02, GW, P.m(mats[0]), 'z', 0, 0, 0, grp, 64);
  for (let k = 0; k < N; k++) {
    const a = k / N * Math.PI * 2, tw = Math.PI * 2 * r / N * .46;
    const b = box(GT, tw, GW, k === 0 ? gbMk.m(M.orange) : P.m(mats[1]), r * Math.cos(a), r * Math.sin(a), 0, grp); b.rotation.z = a;
  }
}
gearOf(gbIn, pin, R1, N1, GMI); gearOf(gbOut, gear, R2, N2, GMO);
cyl(.14, 3.4, gbIn.m(M.drum), 'z', 0, 0, -.5, pin, 24); cyl(.24, .12, gbIn.m(M.steel), 'z', 0, 0, .0, pin, 24);
box(.3, .07, .02, gbMk.m(M.orange), 0, 0, GW / 2 + .02, pin); box(.2, .05, .02, gbMk.m(M.orange), 0, .07, 1.21, pin);
cyl(.24, 3.4, gbOut.m(M.drum), 'z', 0, 0, .5, gear, 28); cyl(.42, GW + .16, gbOut.m(M.steel), 'z', 0, 0, 0, gear, 40);
for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .3; cyl(.26, GW + .02, gbOut.m(M.dark), 'z', 1.2 * Math.cos(a), 1.2 * Math.sin(a), 0, gear, 24); }
box(.8, .12, .02, gbMk.m(M.orange), .6, 0, GW / 2 + .09, gear); box(.3, .06, .02, gbMk.m(M.orange), 0, .12, 2.21, gear);
const hWalls = [];
{
  const m = gbHous.m;
  hWalls.push(box(HWW, HHH, .12, m(M.dark), 0, HYC, -.62, gH));                                            // 0 back plate
  hWalls.push(box(HWW, .14, 1.2, m(M.yellow), 0, HYC + HHH / 2 - .07, 0, gH));                            // 1 top
  hWalls.push(box(HWW, .14, 1.2, m(M.yellow), 0, HYC - HHH / 2 + .07, 0, gH));                            // 2 bottom
  hWalls.push(box(.14, HHH, 1.2, m(M.yellow), -HWW / 2 + .07, HYC, 0, gH));                               // 3 left
  hWalls.push(box(.14, HHH, 1.2, m(M.yellow), HWW / 2 - .07, HYC, 0, gH));                                // 4 right
}
const hCover = new THREE.Group(); gH.add(hCover);
{
  const m = gbCov.m;
  box(HWW, HHH, .12, m(M.yellow), 0, HYC, 0, hCover);
  for (const sx of [-1, 1]) for (const sy of [-1, 0, 1]) cyl(.08, .06, m(M.dark), 'z', sx * (HWW / 2 - .22), HYC + sy * (HHH / 2 - .22), .08, hCover, 6);
  box(1.9, .5, .02, m(M.stripe), 0, HYC + HHH / 2 - .75, .07, hCover);
}
const gbPose = (ex, phi) => {
  hCover.position.z = .68 + 3.4 * ex;
  hWalls[0].position.z = -.62 - 1.2 * ex;
  hWalls[1].position.y = HYC + HHH / 2 - .07 + .4 * ex; hWalls[2].position.y = HYC - HHH / 2 + .07 - .4 * ex;
  hWalls[3].position.x = -HWW / 2 + .07 - .5 * ex; hWalls[4].position.x = HWW / 2 - .07 + .5 * ex;
  pin.rotation.z = -Math.PI / 2 + phi;                                                                     // pinion tooth 0 meets the gear at phi = 0
  gear.rotation.z = Math.PI / 2 + Math.PI / N2 - phi * N1 / N2;                                             // gear turns the other way, N1/N2 as fast
};
/* old gear coupling hero and episode-16 motion, unused
// ================= HERO: gear coupling =================
// Two toothed hubs (external teeth) on two shafts, inside two bolted sleeves (internal teeth). Every part is its own group so it can slide apart, fade and glow alone.
// Tooth count, proportions and clearances are illustrative. Axis along local x; cpRot turns the whole coupling for the camera.
const HSC = 1.3, HB = 6, HZ = -60;
const hero = new THREE.Group(); scene.add(hero); hero.position.set(0, HB, HZ); hero.scale.setScalar(HSC);
const cpRot = new THREE.Group(); hero.add(cpRot);
const NT = 20, SHL = 2.4;                                 // teeth per hub (illustrative), shaft half length
const cpMk = part('cpMk', hero);                            // orange markers: one tooth per ring, a mark on each shaft
const slvMat = new THREE.MeshPhysicalMaterial({ color: 0xe0a51c, roughness: .48, metalness: .15, clearcoat: .35, clearcoatRoughness: .4, side: THREE.DoubleSide });
function toothRing(P, mat, parent, x0, len, r0, h, w, phase) {
  for (let k = 0; k < NT; k++) {
    const a = phase + k / NT * Math.PI * 2, rc = r0 + h / 2;
    const b = box(len, h, w, k === 0 ? cpMk.m(M.orange) : P.m(mat), x0 + len / 2, rc * Math.cos(a), rc * Math.sin(a), parent); b.rotation.x = a;
  }
}
function ringGeo(xa, xb, rin, rout) {
  const pts = [[rin, xa], [rout, xa], [rout, xb], [rin, xb], [rin, xa]];
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 56); g.rotateZ(-Math.PI / 2); g.computeVertexNormals(); return g;
}
const cp = { pv: [], sp: [], hubG: [], slG: [], slSp: [] };
for (const s of [-1, 1]) {
  const id = s < 0 ? 'A' : 'B';
  const shP = part('cpSh' + id, hero), hubP = part('cpHub' + id, hero), slP = part('cpSlv' + id, hero), stP = part('cpSlvT' + id, hero);
  const pv = new THREE.Group(); cpRot.add(pv);               // tilts for the misalignment demonstration
  const sp = new THREE.Group(); pv.add(sp);                  // spins: shaft + hub
  const hubG = new THREE.Group(); sp.add(hubG);              // hub slides along the shaft
  cyl(.12, SHL - .3, shP.m(M.drum), 'x', s * (.3 + (SHL - .3) / 2), 0, 0, sp, 32);
  box(.1, .03, .07, cpMk.m(M.orange), s * 1.5, .125, 0, sp);                       // rotation mark on the shaft
  cyl(.25, .76, hubP.m(M.steel), 'x', s * .42, 0, 0, hubG, 40);                    // hub body
  cyl(.30, .10, hubP.m(M.steel), 'x', s * .75, 0, 0, hubG, 40);                    // hub shoulder
  toothRing(hubP, M.rail, hubG, s > 0 ? .12 : -.70, .58, .25, .06, .045, 0);        // external gear teeth
  const slG = new THREE.Group(); cpRot.add(slG);             // sleeve slides outward along the shaft
  const slSp = new THREE.Group(); slG.add(slSp);
  const rm = (xa, xb, rin, rout) => { const o = new THREE.Mesh(ringGeo(s * xa, s * xb, rin, rout), slP.m(slvMat)); o.castShadow = o.receiveShadow = true; slSp.add(o); };
  rm(.06, .84, .38, .48); rm(0, .06, .38, .64); rm(.78, .84, .14, .48);            // sleeve, bolting flange, end ring
  toothRing(stP, M.dark, slSp, s > 0 ? .12 : -.70, .58, .26, .12, .04, Math.PI / NT);    // internal gear teeth
  for (let k = 0; k < 8; k++) {                                                    // flange bolts
    const a = k / 8 * Math.PI * 2, y = .56 * Math.cos(a), z = .56 * Math.sin(a);
    if (s < 0) cyl(.03, .16, slP.m(M.dark), 'x', 0, y, z, slSp, 12);
    cyl(.05, .035, slP.m(M.dark), 'x', s * .0775, y, z, slSp, 6);
  }
  cp.pv.push(pv); cp.sp.push(sp); cp.hubG.push(hubG); cp.slG.push(slG); cp.slSp.push(slSp);
}
function cpPose(ex, th, ang) {
  [-1, 1].forEach((s, i) => {
    cp.slG[i].position.x = s * 1.0 * ex; cp.hubG[i].position.x = s * .12 * ex;
    cp.pv[i].rotation.z = -s * th / 2;
    cp.sp[i].rotation.x = ang; cp.slSp[i].rotation.x = ang;
  });
}

// ---------- motion ----------
const TX0 = -2;
const kf = a => t => { if (t <= a[0][0]) return a[0][1]; for (let i = 0; i < a.length - 1; i++) if (t < a[i + 1][0]) return lerp(a[i][1], a[i + 1][1], ss(seg(t, a[i][0], a[i + 1][0]))); return a[a.length - 1][1]; };
const OLD_MOTION = () => {   // episode-15 motion and cameras, never called
// crane hook block: lifts the steel load (hook), holds while it is introduced, a little higher while the rope sections are numbered, lowers for the payoff
const HY = kf([[0, HYL], [S.a0 + .2, HYL], [S.e0 - .1, HYM], [S.p6 + .3, HYM], [S.pulley6 + .5, 4.5], [S.p8 + .1, 4.5], [S.p8 + 2.4, HYM], [DUR, HYM]]);
// hero hook block: exploded while its parts are named (phrase 4), together again for the rope (phrase 5) and for the finish (phrase 7)
const EXH = t => ss(seg(t, S.consists - .2, S.consists + .9)) * (1 - ss(seg(t, S.e4 + .1, S.e4 + .9)));
const HLIFT = kf([[0, 0], [S.supporting + .3, 0], [S.lifts + .2, 1.3], [S.lowers - .1, 1.3], [S.lowers + .7, 0], [DUR, 0]]);
// cuts between the crane and the hero hook block (short dip to dark)
const CUTS = [S.p4 - .12, S.p6 - .3, S.p7 - .3, S.p8 - .25];
const heroOn = t => (t >= CUTS[0] && t < CUTS[1]) || (t >= CUTS[2] && t < CUTS[3]);
const dipA = t => Math.max(0, ...CUTS.map(c => 1 - Math.abs(t - c) / .2));
const CAM = track([
  [0.0, [17, 22, 24, 1.2, 4.4, 1.5, 0, 52]],                       // wide: the whole crane lifting the steel bundle
  [S.e0, [15, 21, 22, 1.2, 4.6, 1.5, 0, 52]],
  [S.welcome + 3, [12, 20, 20, 1.2, 4.8, 1.5, 0, 50]],
  [S.e1 + .3, [8, 17, 18, -1, 5, 0, 0, 48]],
  [S.meet + .9, [-.3, 4.6, 7.6, -2, 4.9, 0, 0, 38]],               // zoom into the hook block
  [S.p3 + .2, [-.3, 4.6, 7.6, -2, 4.9, 0, 0, 38]],
  [S.hoisting + .3, [3.5, 9, 15, -1.8, 6.2, 0, 0, 42]],            // pull back: the hoisting system above it
  [S.p6, [-.2, 5.4, 11.5, -2, 4.9, 0, 0, 36]],                     // back from the exploded view: hook, load and rope falls
  [S.e6, [-.2, 5.4, 11.5, -2, 4.4, 0, 0, 36]],
  [S.p8, [-.2, 5.4, 11.5, -2, 4.4, 0, 0, 36]],
  [S.p8 + 2.4, [11, 17, 21, -.5, 4.8, 0, 0, 50]],                  // payoff: whole crane again
  [S.brand - .3, [11, 12, 21, 1, 5.8, 1.5, 0, 50]],
  [S.brand + 1.8, [15, 12.5, 21, -.2, 8.5, 1, 0, 50]],             // crane sits low in frame under the end card
  [DUR, [15.6, 12.8, 21.5, -.2, 8.6, 1, 0, 50]],
]);
const CAMH = track([
  [CUTS[0], [7, HB + 1.5, HZ + 21, 0, HB - 3.2, HZ, 0, 38]],      // exploded view
  [S.e4 + .4, [5.5, HB + 1.2, HZ + 15, 0, HB - .9, HZ, 0, 38]],    // assembled, rope threaded
  [CUTS[1], [4.5, HB + 1.2, HZ + 15, 0, HB - .8, HZ, 0, 38]],
  [CUTS[2], [5.5, HB + 1.2, HZ + 14, 0, HB - .8, HZ, 0, 38]],      // finish: the assembled hook block
  [CUTS[3], [-5, HB + 1.0, HZ + 14, 0, HB - .8, HZ, 0, 38]],
]);
};
// crane: the hook lifts the steel bundle (phrase 0), holds; in the payoff the whole crane works: bridge travels, trolley crosses, hook lowers and lifts
const HY = kf([[0, HYL], [S.a0 + .2, HYL], [S.e0 - .1, HYM], [S.p8 + .2, HYM], [S.p8 + 1.9, 4.4], [S.p8 + 3.7, HYM], [DUR, HYM]]);
const TX = kf([[0, TX0], [S.p8 + .1, TX0], [S.p8 + 2.4, TX0 + 3.5], [S.p8 + 4.6, TX0 - .8], [DUR, TX0 - .8]]);
const BZ = kf([[0, 0], [S.p8 + .1, 0], [S.p8 + 2.4, -5], [S.p8 + 4.6, -2], [DUR, -2]]);
const TRANS = Tw(8, 'transmission');
// coupling: exploded while its parts are named, slides together (teeth engage) in phrase 4; tilts for the misalignment demo in phrase 6
const EXC = t => ss(seg(t, S.e2 + .05, S.e2 + 1.1)) * (1 - ss(seg(t, S.p4 + .1, S.p4 + 1.5)));
const THT = kf([[0, 0], [S.small, 0], [S.misalign + .9, 8], [S.torque6 + .6, 8], [S.e6 + .3, 0], [DUR, 0]]);     // degrees, exaggerated
const WOB = t => Math.sin((t - S.misalign) * 4) * 1.6 * ss(seg(t, S.misalign + 1, S.misalign + 1.6)) * (1 - ss(seg(t, S.e6 - .3, S.e6 + .2)));
const RZ = kf([[0, .3], [S.e2 + .2, .35], [S.p3 + .5, 1.0], [S.p4, 1.0], [S.p4 + 1.3, .12], [S.p5 + .3, 0], [DUR, 0]]);
const RYY = kf([[0, -.6], [S.e2, -.6], [S.p3 + .5, -.7], [S.p4 + 1.3, -.5], [S.p5 + .3, -.12], [DUR, -.12]]);
const SEE = t => 1 - .78 * ss(seg(t, S.teeth - .3, S.teeth + .4));                 // sleeve opacity: see-through once the teeth are named
// cuts between the crane and the coupling (short dip to dark)
const CUTS = [S.gear2 - .15, S.p7 - .3];
const heroOn = t => t >= CUTS[0] && t < CUTS[1];
const dipA = t => Math.max(0, ...CUTS.map(c => 1 - Math.abs(t - c) / .2));
const TROL = [3.5, 10.8, 9.5, -1.3, 7.6, 0, 0, 38], LTC = [14.5, 7.8, 9.5, 7.3, 5.9, .4, 0, 42], WIDE = [11, 17, 21, -.5, 4.8, 0, 0, 50];
const CAM = track([
  [0.0, [17, 22, 24, 1.2, 4.4, 1.5, 0, 52]],                       // wide: the whole crane lifting the steel bundle
  [S.power - .2, [15, 21, 22, 1.2, 5, 1.5, 0, 52]],
  [S.power + .9, TROL],                                            // in on the motor, gearbox and drum shaft
  [S.e0 + .3, TROL],
  [S.welcome + 2.6, [12, 20, 20, 1.2, 4.8, 1.5, 0, 50]],
  [S.e1 + .2, [8, 17, 18, -1, 5, 0, 0, 48]],
  [S.meet + .45, TROL],                                            // zoom in, then cut to the coupling
  [S.p7 - .3, TROL],                                               // back on the crane: hoisting
  [S.travelling - .2, TROL],
  [S.travelling + .8, LTC],                                        // travelling: the long-travel drive on the end carriage
  [S.p8 - .25, LTC],
  [S.p8 + 1.5, WIDE],                                              // payoff: the complete crane at work
  [S.brand - .3, [11, 12, 21, 1, 5.8, 1.5, 0, 50]],
  [S.brand + 1.8, [15, 12.5, 21, -.2, 8.5, 1, 0, 50]],             // crane sits low in frame under the end card
  [DUR, [15.6, 12.8, 21.5, -.2, 8.6, 1, 0, 50]],
]);
const CAMH = track([
  [CUTS[0], [3.5, HB + 1.5, HZ + 13, 0, HB, HZ, 0, 38]],          // coupling assembled, turning
  [S.e2 + 1.0, [4.2, HB + 2.0, HZ + 14.5, 0, HB + .1, HZ, 0, 38]], // exploded view
  [S.p4, [4.2, HB + 2.0, HZ + 14.5, 0, HB + .1, HZ, 0, 38]],
  [S.teeth, [2.2, HB + 1.0, HZ + 8.5, 0, HB, HZ, 0, 38]],          // close on the teeth
  [S.e4, [2.2, HB + 1.0, HZ + 8.5, 0, HB, HZ, 0, 38]],
  [S.p5 + .5, [0, HB + .5, HZ + 11.5, 0, HB, HZ, 0, 38]],          // side view for the misalignment
  [S.small, [0, HB + .5, HZ + 11.5, 0, HB, HZ, 0, 38]],
  [S.misalign + 1, [0, HB + .5, HZ + 13, 0, HB, HZ, 0, 38]],
  [CUTS[1], [0, HB + .5, HZ + 13, 0, HB, HZ, 0, 38]],
]);
*/
// ---------- motion ----------
const TX0 = -2;
const kf = a => t => { if (t <= a[0][0]) return a[0][1]; for (let i = 0; i < a.length - 1; i++) if (t < a[i + 1][0]) return lerp(a[i][1], a[i + 1][1], ss(seg(t, a[i][0], a[i + 1][0]))); return a[a.length - 1][1]; };
const OLD19_MOTION = () => {   // episode-19 motion and cameras, never called
// bridge position along the runway: rolls in (hook), rests, rolls on (phrase 5 close-up), forward, backward, then on to the end
const BZ = kf([[0, -5.5], [S.e0 + .3, 0], [S.p5 - .3, 0], [S.entire, 1.8], [S.forward - .5, 1.8], [S.backward - .1, 5.2], [S.p6 - .1, -1], [S.e6 + .4, .6], [S.p7, .6], [S.brand - .2, -4.5], [DUR, -3]]);
const HYC0 = 5.4;                                                // hook height while travelling (load clear of the floor)
// the exploded drive view is shown between these two cuts (short dip to dark)
const CUT0 = S.p3 - .4, CUT1 = S.p5 - .2;
const driveOn = t => t >= CUT0 && t < CUT1;
const dipA = t => Math.max(0, ...[CUT0, CUT1].map(c => 1 - Math.abs(t - c) / .2));
// camera keys [px, py, pz, tx, ty, tz, follow (moves with the bridge), fov]
const WIDE = [17, 21, 27, 1.0, 4.4, 0, 0, 52], MOT = [13.0, 8.3, -2.2, 7.45, 5.8, .95, 1, 34], WHL = [13.2, 7.0, -2.6, 7.0, 5.75, -1.3, 1, 34];
const TOP = [18, 25, 8.5, -.2, 4.6, 0, 0, 50], REC = [18, 19, 29, 1.0, 7.6, 0, 0, 52];
const CAM = track([
  [0.0, [18, 22, 28, 1.0, 4.4, -1.5, 0, 52]],                      // wide: the whole crane on its runway, rolling in
  [S.e0, [17, 21, 27, 1.0, 4.4, 0, 0, 52]],
  [S.e1, [15, 19, 24, 1.2, 4.8, 0, 0, 52]],
  [S.p2 - .3, [15, 19, 24, 1.2, 4.8, 0, 0, 52]],
  [S.longt + .5, MOT],                                             // zoom into the long-travel motor
  [CUT0, [12.4, 8.0, -1.8, 7.45, 5.85, .95, 1, 34]],
  [CUT1, WHL],                                                     // back on the crane: a travel wheel on the rail
  [S.entire - .1, WHL],
  [S.entire + .9, WIDE],                                           // the whole crane moves
  [S.p6 - .2, WIDE],
  [S.p6 + 1.0, TOP],                                               // from above: which wheels are driven
  [S.p7 - .5, TOP],
  [S.p7 + .5, REC],                                                // recap: crane low, list above
  [S.brand - .4, REC],
  [S.brand + .9, [21, 16, 29, 1.0, 11.0, 0, 0, 52]],               // crane sits low in frame under the end card
  [DUR, [21.4, 16.2, 29.6, 1.0, 11.1, 0, 0, 52]],
]);
// exploded drive view (built at z = HZ)
const CAMD = track([
  [CUT0, [.5, HB + 7, HZ + 26, .1, HB - .5, HZ, 0, 36]],
  [S.passes + .8, [0, HB + 7.5, HZ + 27, .1, HB - .5, HZ, 0, 36]],
  [S.p4, [0, HB + 7.5, HZ + 27, .1, HB - .5, HZ, 0, 36]],
  [S.drives + 1.0, [1.5, HB + 6.5, HZ + 25, .1, HB - .4, HZ, 0, 36]],
  [CUT1, [2.0, HB + 6.2, HZ + 24.5, .1, HB - .4, HZ, 0, 36]],
]);
};
const OLD20_MOTION = () => {   // episode-20 motion and cameras, never called
// ---- Episode 20: cross travel. TX = hook / trolley position across the bridge, BZ = bridge along the runway (long travel) ----
const TX = kf([[0, -3.4], [.5, -3.4], [S.e0, 3.2], [S.welcome + .2, 3.2], [S.welcome + 3, -2.6], [S.e1, 1.0], [S.p2 - .1, -2], [S.moves3, -2], [S.e3 + .6, 1.0],
  [S.allowing - .1, 1.0], [S.e5 + .2, -1.6], [S.p6 - .1, -3.4], [S.e6 + .2, 3.4], [S.thisMv - .1, 3.4], [S.loads, -3.8], [S.large + .1, -3.8], [S.e7 + .1, 3],
  [S.p8, 3], [S.brand - .4, -2.4], [DUR, 1]]);
const BZ = kf([[0, 0], [S.long7 - .15, 0], [S.thisMv + .2, -5], [S.allows + 1.0, -5], [S.large + .2, 4.5], [S.e7, 4.5], [S.p8 + .1, 0], [DUR, 0]]);
const HYC0 = 5.4;                                                // hook height (load clear of the floor)
// the exploded drive view is shown between these two cuts (short dip to dark)
const CUT0 = S.rot - .15, CUT1 = S.allowing - .1;
const driveOn = t => t >= CUT0 && t < CUT1;
const dipA = t => Math.max(0, ...[CUT0, CUT1].map(c => 1 - Math.abs(t - c) / .2));
// camera keys [px, py, pz, tx, ty, tz, follow (moves with the trolley in x), fov]
const FRONT = [8, 17, 30, 0, 4.8, 0, 0, 52], TRO = [5.6, 11.4, 10.5, -1.9, 6.4, 0, 0, 40], MID = [6, 14, 19, -.3, 5.6, 0, 0, 46];
const DRVC = [1.7, 9.3, 5.9, -.1, 7.45, .9, 0, 36], WHL = [3.1, 8.9, 6.4, .3, 7.55, .8, 1, 34];
const SIDE = [3, 10.5, 25, 0, 5.2, 0, 0, 48], TOP = [0, 33, 9.5, 0, 0, -1.2, 0, 52], REC = [11, 18, 31, 0, 9.0, 0, 0, 50];
const CAM = track([
  [0.0, FRONT],                                                    // the whole crane in the factory
  [S.e0, [9, 17.5, 29, 0, 4.8, 0, 0, 52]],
  [S.welcome + 1, [13, 19, 27, 0, 6.6, 0, 0, 52]],                 // title card above the crane
  [S.e1, [13, 19, 27, 0, 6.4, 0, 0, 52]],
  [S.longt + .7, TRO],                                             // the trolley and hoist
  [S.p3 + .3, TRO],
  [S.moves3 + .2, MID],                                            // the trolley crossing the bridge
  [S.e3, MID],
  [S.p4 + .65, DRVC],                                              // zoom into the cross-travel drive
  [CUT0, DRVC],
  [CUT1, WHL],                                                     // driven wheel on its rail
  [S.e5 + .1, WHL],
  [S.p6 + .35, SIDE],                                              // trolley and hook move together
  [S.e6 + .1, SIDE],
  [S.p7 + .9, TOP],                                                // from above: long travel + cross travel
  [S.e7 + .1, TOP],
  [S.p8 + .7, REC],                                                // recap: crane low, list above
  [S.brand - .4, REC],
  [S.brand + .9, [21, 16, 29, 1.0, 11.0, 0, 0, 52]],               // crane sits low in frame under the end card
  [DUR, [21.4, 16.2, 29.6, 1.0, 11.1, 0, 0, 52]],
]);
// exploded drive view (built at z = HZ)
const CAMD = track([
  [CUT0, [.5, HB + 7, HZ + 26, .1, HB - .5, HZ, 0, 36]],
  [S.torque, [0, HB + 7.5, HZ + 27, .1, HB - .5, HZ, 0, 36]],
  [S.p5, [0, HB + 7.5, HZ + 27, .1, HB - .5, HZ, 0, 36]],
  [CUT1, [2.0, HB + 6.2, HZ + 24.5, .1, HB - .4, HZ, 0, 36]],
]);
};
/* old episode-17 motion, unused
const HY = kf([[0, HYL], [S.a0 + .2, HYL], [S.e0 - .1, HYM], [S.rot9, HYM], [S.rot9 + 2.0, HYL], [S.lifting - .1, HYL], [S.lifting + 1.5, HYM],
  [S.p10 + 1.0, HYM], [S.p10 + 2.7, 4.4], [S.p10 + 4.1, HYM], [DUR, HYM]]);
const TX = kf([[0, TX0], [S.p10 + .1, TX0], [S.p10 + 2.4, TX0 + 3.5], [S.p10 + 4.2, TX0 - .8], [DUR, TX0 - .8]]);
const BZ = kf([[0, 0], [S.travelling, 0], [S.travelling + 1.7, -2.5], [S.p10 + .2, -2.5], [S.p10 + 2.6, -5], [S.p10 + 4.6, -2], [DUR, -2]]);
// hero motor: shaft angle, faster once "too fast" is said (speed ramps from 30 to 52 rad/s; the integral of the smoothstep ramp is added)
const MANG = t => { const x = seg(t, S.p5, S.p5 + .8); return -(30 * t + 22 * (x < 1 ? .8 * (x ** 3 - x ** 4 / 2) : .4 + (t - S.p5 - .8)) * (t > S.p5 ? 1 : 0)); };
// hero gearbox: cover lifts off and the housing opens on "comes in"; pinion turns at 7 rad/s
const EXG = t => ss(seg(t, S.comes - .1, S.comes + 1.0));
// cuts between the crane, the motor and the gearbox (short dip to dark)
const CUTS = [S.p3 - .2, S.p6 - .35, S.p8 - .25];
const motOn = t => t >= CUTS[0] && t < CUTS[1], gbOn = t => t >= CUTS[1] && t < CUTS[2];
const dipA = t => Math.max(0, ...CUTS.map(c => 1 - Math.abs(t - c) / .2));
const TROL = [3.5, 10.8, 9.5, -1.3, 7.6, 0, 0, 38], LTC = [14.5, 7.8, 9.5, 7.3, 5.9, .4, 0, 42], WIDE = [11, 17, 21, -.5, 4.8, 0, 0, 50];
const CAM = track([
  [0.0, [17, 22, 24, 1.2, 4.4, 1.5, 0, 52]],                       // wide: the whole crane lifting the steel bundle
  [1.5, [15, 21, 22, 1.2, 5, 1.5, 0, 52]],
  [3.2, TROL],                                                     // in on the motor and the gearbox of the hoist
  [S.e0 + .3, TROL],
  [S.welcome + 2.6, [12, 20, 20, 1.2, 4.8, 1.5, 0, 50]],
  [S.e1 + .2, [8, 17, 18, -1, 5, 0, 0, 48]],
  [S.p2 + .9, TROL],                                               // "let's understand the difference": motor and gearbox again
  [CUTS[2] + .1, TROL],                                            // back on the crane after the gearbox
  [S.travelling - .2, TROL],
  [S.travelling + .8, LTC],                                        // travelling: the long-travel drive on the end carriage
  [S.p10 + .2, LTC],
  [S.p10 + 1.7, WIDE],                                             // together: the complete crane at work
  [S.brand - .3, [11, 12, 21, 1, 5.8, 1.5, 0, 50]],
  [S.brand + 1.8, [15, 12.5, 21, -.2, 8.5, 1, 0, 50]],             // crane sits low in frame under the end card
  [DUR, [15.6, 12.8, 21.5, -.2, 8.6, 1, 0, 50]],
]);
const CAMM = track([
  [CUTS[0], [5.4, HB + 2.4, HZ + 14.5, .5, HB - .5, HZ, 0, 38]],   // the electric motor
  [S.e3 + .3, [4.9, HB + 2.1, HZ + 13.8, .5, HB - .5, HZ, 0, 38]],
  [S.e4, [4.6, HB + 1.9, HZ + 13.4, .5, HB - .5, HZ, 0, 38]],     // shaft end, rotating
  [CUTS[1], [4.4, HB + 1.8, HZ + 13.2, .5, HB - .5, HZ, 0, 38]],
]);
const CAMG = track([
  [CUTS[1], [3.4, HB + 1.5, HZ + 21, 0, HB - 2.0, HZ, 0, 38]],     // closed gearbox
  [S.comes + .3, [3.4, HB + 1.5, HZ + 21, 0, HB - 2.0, HZ, 0, 38]],
  [S.p7 + .5, [3.0, HB + 1.2, HZ + 20.5, 0, HB - 2.0, HZ, 0, 38]], // opened: input and output gears
  [CUTS[2], [2.4, HB + 1.0, HZ + 20, 0, HB - 2.0, HZ, 0, 38]],
]);
*/
/* old episode-14 motion and camera, unused
const HYMID = 4.2;    // hook block heights: load on the floor / high / part way
const kf = a => t => { if (t <= a[0][0]) return a[0][1]; for (let i = 0; i < a.length - 1; i++) if (t < a[i + 1][0]) return lerp(a[i][1], a[i + 1][1], ss(seg(t, a[i][0], a[i + 1][0]))); return a[a.length - 1][1]; };
// wire rope hoist hook: lifts the load (hook), eases down while the hoist is introduced, up and down with the drum (phrase 4), lowers to the floor and lifts high (phrase 7), cycles (phrase 9)
const HY = kf([[0, HYL], [S.a0 + .2, HYL], [S.e0 - .1, HYM], [S.e1, HYM], [S.first - .1, HYMID], [S.rot, HYMID], [S.lower - .05, HYM - .3], [S.e4 + .6, HYMID],
  [S.p7 + .2, HYMID], [S.eot + .8, HYL], [S.longer - .2, HYL], [S.heights + .5, HYM], [S.p9 + .1, HYM], [S.dep, HYMID], [S.e9, HYM], [DUR, HYM]]);
// chain hoist hook: crate on the floor, lifts a little while both are compared, feeds the chain in phrase 6, sets the crate down and lifts it (phrase 8), cycles (phrase 9)
const HC = kf([[0, HCL], [S.cmp + .4, HCL], [S.e2 + .2, 3.4], [S.passes - .1, 3.4], [S.e6, HCH], [S.p8 + .3, HCH], [S.compact + .9, HCL], [S.workshops + .8, HCL], [S.lighter + .9, HCH - .3],
  [S.p9 + .3, HCH - .3], [S.dep - .6, HCL + .4], [S.e9, HCH], [DUR, HCH]]);
// wire hoist exploded: motor and gearbox slide away from the drum while the wire rope hoist is shown, back together at "Next"
const OFF_M = 2.3, OFF_G = 1.1;
const EXPM = t => ss(seg(t, S.hoist, S.hoist + .8)) * (1 - ss(seg(t, S.next, S.next + .8)));
const EXPG = t => ss(seg(t, S.hoist + .3, S.hoist + 1.1)) * (1 - ss(seg(t, S.next, S.next + .8)));
// chain hoist: cover slides off and fades, motor slides away on "lifting mechanism"; back together at phrase 7
const CVR = t => ss(seg(t, S.lifting - .2, S.lifting + .6)) * (1 - ss(seg(t, S.p7 - .1, S.p7 + .7)));
const CHPOP = t => { const k = seg(t, S.chain0 - .1, S.chain0 + .6); return k >= 1 ? 1 : ss(k) * (1 + .1 * Math.sin(k * Math.PI)); };
// ---------- camera [px,py,pz, tx,ty,tz, follow, fov] ----------
const CAM = track([
  [0.0, [17, 22, 24, 1.2, 4.4, 1.5, 0, 52]],                       // wide: crane, hoist and the monorail chain hoist's place in the bay
  [S.e0, [15, 21, 22, 1.2, 4.6, 1.5, 0, 52]],
  [S.welcome + 3, [12, 20, 20, 1.2, 4.8, 1.5, 0, 50]],
  [S.e1 + .3, [8, 18, 18, 1.0, 5.0, 1.5, 0, 50]],
  [S.cmp + 1.4, [5, 17, 16.5, 1.0, 5.0, 1.5, 0, 48]],               // both hoists side by side
  [S.first + .1, [4.4, 17, 16.5, 1.0, 5.0, 1.5, 0, 48]],
  [S.hoist + .7, [1.5, 19, 16, -.3, 6.2, 0, 0, 37]],               // exploded wire rope hoist, looking down
  [S.next - .4, [1.0, 19, 16, -.3, 6.1, 0, 0, 37]],
  [S.chn + .4, [7.5, 11, 15, 3.9, 4.9, 3.4, 0, 42]],                // swing across to the chain hoist
  [S.e5 + .4, [7.2, 10.4, 14.4, 3.8, 5.2, 3.4, 0, 40]],
  [S.e6, [7.0, 10.2, 14.2, 3.7, 5.3, 3.4, 0, 40]],
  [S.p7 + 1.6, [11, 17, 21, -.5, 4.8, 0, 0, 50]],                  // EOT crane
  [S.heights - .2, [3, 14, 15.5, -2, 4.0, 0, 0, 52]],
  [S.e7, [2.8, 13.5, 15.5, -2, 4.0, 0, 0, 52]],
  [S.p8 + .8, [5.4, 9.5, 15.4, 4.1, 3.6, 3.4, 0, 47]],             // chain hoist in the workshop
  [S.e8, [5.2, 9.5, 15.2, 4.1, 3.6, 3.4, 0, 47]],
  [S.p9 + .6, [4.4, 17, 16.5, 1.0, 4.4, 1.5, 0, 44]],              // both together
  [S.brand - .3, [11, 12, 21, 1.0, 5.8, 1.5, 0, 50]],
  [S.brand + 1.8, [15, 12.5, 21, -.2, 8.5, 1, 0, 50]],             // crane sits low in frame under the end card
  [DUR, [15.6, 12.8, 21.5, -.2, 8.6, 1, 0, 50]],
]);
*/
// ================= HERO: long-travel drive, exploded (illustrative, built away from the crane at z = HZ) =================
// One line along the local x axis: electric motor → gearbox (pinion on the motor shaft, larger gear on the output shaft) → shaft → wheel on a rail.
// The motor is the finned motor above (mH). Proportions, tooth counts and speeds are illustrative.
const drv = new THREE.Group(); scene.add(drv); drv.position.set(0, HB, HZ); drv.rotation.y = -.55;
drv.add(mH); mH.rotation.set(0, 0, 0); mH.scale.setScalar(.55);
const dBack = part('dBack', drv), dCov = part('dCov', drv), dWall = part('dWall', drv), dGi = part('dGi', drv), dGo = part('dGo', drv),
  dSh = part('dSh', drv), dWh = part('dWh', drv), dRail = part('dRail', drv), dMk = part('dMk', drv);
const GN1 = 12, GN2 = 36, GR1 = .4, GR2 = 1.2;                        // same module, so the teeth mesh
function gearX(P, parent, y, r, N, col) {
  const o = new THREE.Group(); o.position.set(0, y, 0); o.rotation.y = Math.PI / 2; parent.add(o);
  const g = new THREE.Group(); o.add(g);                              // spins about its z = drive x
  const mt = new THREE.MeshPhysicalMaterial({ color: col, roughness: .4, metalness: .45 });
  cyl(r - .08, .42, P.m(mt), 'z', 0, 0, 0, g, 64);
  for (let k = 0; k < N; k++) {
    const a = k / N * Math.PI * 2;
    const b = box(.13, Math.PI * 2 * r / N * .46, .42, k === 0 ? dMk.m(M.orange) : P.m(mt), r * Math.cos(a), r * Math.sin(a), 0, g); b.rotation.z = a;
  }
  cyl(r * .3, .5, P.m(M.dark), 'z', 0, 0, 0, g, 32);
  box(r * .55, .07, .02, dMk.m(M.orange), r * .45, 0, .26, g);
  return g;
}
const gPin = gearX(dGi, dGi.g, 1.6, GR1, GN1, 0x6aa6dd), gWhl = gearX(dGo, dGo.g, 0, GR2, GN2, 0xc4cad0);
const inSp = new THREE.Group(); inSp.position.y = 1.6; dGi.g.add(inSp);              // input shaft and its coupling half
cyl(.11, 1.25, dGi.m(M.drum), 'x', -.22, 0, 0, inSp, 24); cyl(.27, .14, dGi.m(M.steel), 'x', -.76, 0, 0, inSp, 32); box(.16, .09, .09, dMk.m(M.orange), -.76, .27, 0, inSp);
const outSp = new THREE.Group(); dGo.g.add(outSp);                                   // output stub and its flange
cyl(.17, 1.15, dGo.m(M.drum), 'x', .25, 0, 0, outSp, 24); cyl(.38, .14, dGo.m(M.steel), 'x', .8, 0, 0, outSp, 36);
const conSp = new THREE.Group(); dSh.g.add(conSp);                                   // connected shaft: flange, shaft, out to the wheel hub
cyl(.38, .14, dSh.m(M.steel), 'x', .96, 0, 0, conSp, 36); cyl(.18, 1.25, dSh.m(M.drum), 'x', 1.6, 0, 0, conSp, 24);
box(.9, .05, .1, dMk.m(M.orange), 1.55, .19, 0, conSp); box(.12, .09, .09, dMk.m(M.orange), .96, .39, 0, conSp);
const WHR = .95, WHX = 2.55;
const whG = new THREE.Group(); dWh.g.add(whG); const whSp = wheel(dWh, WHR, .6, whG);
const railG = new THREE.Group(); dRail.g.add(railG);
box(.36, .18, 4.4, dRail.m(M.rail), 0, -WHR - .09, 0, railG); box(.12, .34, 4.4, dRail.m(M.steel), 0, -WHR - .35, 0, railG); box(.62, .08, 4.4, dRail.m(M.steel), 0, -WHR - .56, 0, railG);
box(.1, 3.9, 2.9, dBack.m(M.dark), -.55, .35, 0, dBack.g);                           // gearbox back plate
const covG = new THREE.Group(); dCov.g.add(covG);                                    // gearbox cover (lifts off)
box(.1, 3.9, 2.9, dCov.m(M.yellow), .55, .35, 0, covG);
for (const y of [-1.35, .35, 2.05]) for (const z of [-1.25, 1.25]) cyl(.08, .08, dCov.m(M.dark), 'x', .62, y, z, covG, 6);
for (const y of [2.3, -1.6]) box(1.2, .1, 2.9, dWall.m(M.yellow), 0, y, 0, dWall.g);
for (const z of [-1.45, 1.45]) box(1.2, 3.8, .1, dWall.m(M.yellow), 0, .35, z, dWall.g);
// lighter paint on the crane's long-travel motor and gearbox, so they read in the close-up and match the exploded view
for (const x of REG.ltMotor.mats) if (x.base.equals(M.motor.color)) x.base.set(0x5f86ad);
for (const x of REG.ltGear.mats) if (x.base.equals(M.dark.color)) x.base.set(0x8a9098);
// ex: parts pulled apart along the axis; cv: cover off and walls see-through; phi: motor shaft angle
function drivePose(ex, cv, phi) {
  mH.position.set(-2.2 - 1.25 * ex, 1.6, 0); inSp.position.x = -.3 * ex;
  covG.position.x = 1.4 * cv; conSp.position.x = .65 * ex;
  const wx = WHX + 1.55 * ex; whG.position.x = wx; railG.position.x = wx;
  const out = -phi * GN1 / GN2;
  mSpin.rotation.x = phi; inSp.rotation.x = phi;
  gPin.rotation.z = -Math.PI / 2 + phi; gWhl.rotation.z = Math.PI / 2 + Math.PI / GN2 + out;
  outSp.rotation.x = conSp.rotation.x = whSp.rotation.x = out;
}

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
  const TL = C.title.split('\n'), ex = (TL.length - 1) * C.size * 1.15;
  TL.forEach((ln, i) => cx.fillText(ln, W / 2, y + dy + i * C.size * 1.15));
  if ('letterSpacing' in cx) cx.letterSpacing = '0px';
  cx.shadowBlur = 0; cx.fillStyle = ACC; const rw = 120 * eo(seg(t, C.t0 + .2, C.t0 + .8)); cx.fillRect(W / 2 - rw / 2, y + 30 + ex + dy, rw, 4);
  let y1 = y + 40 + ex;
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
function drawSpin(c, r, a, ph) {
  if (a <= 0) return;
  const pts = [], n = 40, span = Math.PI * 1.45;
  for (let k = 0; k <= n; k++) { const q = ph + span * k / n; const p = project(V(c.x + r * Math.cos(q), c.y + r * Math.sin(q), c.z)); if (!p.ok) return; pts.push(p); }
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
const GHOST = ['et', 'etOut', 'wheels', 'ltGear', 'ltMotor'];
const ghostMeshes = []; dg.g.traverse(o => { if (o.isMesh && GHOST.some(id => REG[id].mats.some(x => x.m === o.material))) ghostMeshes.push(o); });

const OLD_RENDER = () => {   // episode-15 render and sound events, never called
// ---------- render(t) ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const win = (t, a, b, f = .35) => Math.min(seg(t, a, a + f), 1 - seg(t, b - f, b));
window.DUR = DUR;
const WIRE_IDS = ['dgT', 'gbx', 'mot', 'cbrake', 'drum', 'ropes', 'hsh', 'eqs', 'dgHook', 'sling', 'load'];
const CH_IDS = ['chBeam', 'chBody', 'chCover', 'chMot', 'chSpr', 'chChain', 'chHook', 'chCrate', 'chShop'];
const CH_GLOW = ['chBody', 'chCover', 'chMot', 'chSpr', 'chChain', 'chHook'];
const WIRE_GLOW = ['dgT', 'gbx', 'mot', 'cbrake', 'drum', 'ropes', 'hsh', 'eqs', 'dgHook'];
window.render = t => {
  const hy = HY(t), hx = TX0, dx = hx + .15;
  const hon = heroOn(t), ex = EXH(t), lift = HLIFT(t);
  floor.visible = false; chook.g.visible = coil.g.visible = false; chRoot.visible = false;
  // ----- crane with its wire rope hoist and hook block -----
  dg.g.position.z = 0;
  dgT.g.position.set(dx, 0, 0); gbx.g.position.set(dx, 0, 0); mot.g.position.set(dx, 0, 0);
  pend.position.set(hx, hy, 0);
  const ang = hy * 2 / .31;                                                          // both rope ends wind on the drum: 2 x hook travel / drum radius
  dgDrum.rotation.x = ang; gbxSp.rotation.x = ang; motSp.rotation.x = 8 * ang;       // motor shaft turns faster than the drum (illustrative)
  for (const sh of dgSh) sh.rotation.z = hy / CRP * .5;
  const dB = DRUMY - .3, sy = hy + CSY;
  { const p = Path(0);
    p.to(hx - 3 * CRP, dB).to(hx - 3 * CRP, sy).arc(hx - CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx - CRP, EQY)
     .arc(hx, EQY, CRP, Math.PI, 0).to(hx + CRP, sy).arc(hx + CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx + 3 * CRP, dB);
    setRope(craneRope, p.pts); }
  // ----- hero hook block (exploded, then assembled with its rope) -----
  hero.visible = hon;
  hero.position.set(0, HB + lift, HZ); heroPose(ex, lift); hero.updateMatrixWorld(true);
  const hp = heroPath(ex, lift);
  if (hon) setRope(heroRope, hp.pts); else setRope(heroRope, [], 0);
  alpha('hhFront', 1 - .62 * ss(seg(t, S.consists - .1, S.consists + .5)));
  { const op = win(t, S.passes - .15, S.supporting + .4, .25) * (hon ? 1 : 0);      // glowing path along the rope while it "passes around the sheaves"
    flowM.opacity = coreM.opacity = op; FLOWS[0].o.userData.r = .075; FLOWS[0].c.userData.r = .03;
    if (op > .01) flow(hp.pts.map(p => hero.localToWorld(p.clone())), ss(seg(t, S.passes - .15, S.sheaves + .5)));
    flowsEnd(); }
  // ----- highlights (a part glows on the word that names it) -----
  const pulse = .75 + .25 * Math.sin(t * 6);
  const mx = (...p) => Math.max(...p);
  const HI = {};
  const hiHB = win(t, S.meet + .1, S.hoisting - .1, .3) * .55, hiHs = win(t, S.hoisting - .1, S.e3 + .5, .3) * .5;
  for (const id of ['dgHook', 'hsh']) HI[id] = hiHB;
  for (const id of ['dgT', 'gbx', 'mot', 'cbrake', 'drum', 'ropes', 'eqs']) HI[id] = hiHs;
  HI.dgHook = mx(HI.dgHook, win(t, S.p6 + .1, S.load - .1, .25) * .5, win(t, S.pulley6 - .1, S.e6 + .3, .3) * .45, win(t, S.p8 + .2, S.e8 + .1, .4) * .5);
  HI.hsh = mx(HI.hsh, win(t, S.pulley6 - .1, S.e6 + .3, .3) * .6);
  HI.ropes = mx(HI.ropes, win(t, S.pulley6 - .1, S.e6 + .3, .3) * .5);
  HI.sling = HI.load = win(t, S.load - .1, S.pulley6 - .15, .25) * .5;
  const cyc = a => win(t, S.p7 + a, S.p7 + a + .75, .2) * .8;                        // phrase 7 cycles through the parts
  HI.hhHook = mx(win(t, S.lhook - .1, S.pulley - .05, .2), cyc(.25));
  HI.hhSheave = mx(win(t, S.pulley - .1, S.housing - .1, .2), win(t, S.sheaves - .15, S.supporting - .1, .2) * .8, cyc(.95));
  HI.hhBear = mx(win(t, S.sheaves + .1, S.supporting + .5, .2) * .9, cyc(1.65));
  const hh = mx(win(t, S.housing - .1, S.safety - .1, .2), cyc(2.35));
  HI.hhFront = HI.hhBack = HI.hhSide = HI.hhCross = hh;
  HI.hhLatch = mx(win(t, S.safety - .05, S.e4 + .3, .2), cyc(3.05));
  HI.hhRope = mx(win(t, S.wire - .1, S.sheaves - .1, .2) * .7, cyc(3.65) * .6);
  for (const id of Object.keys(REG)) look(id, (HI[id] || 0) * pulse * .65, 0);
  // camera + light rig
  const c = Q.get('cam') ? Q.get('cam').split(',').map(Number) : (hon ? CAMH(t) : CAM(t)), f = c[6];
  if (Math.abs(camera.fov - (c[7] || 38)) > 1e-4) { camera.fov = c[7] || 38; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V(c[3], c[4], c[5]);
  const fwd = tgt.clone().sub(camera.position).setY(0).normalize(), side = V(-fwd.z, 0, fwd.x);
  key.position.copy(tgt).addScaledVector(fwd, -18).addScaledVector(side, -12).add(V(0, 30, 0)); key.target.position.copy(tgt).setY(Math.min(tgt.y, 6));
  rim.position.copy(tgt).addScaledVector(fwd, 24).addScaledVector(side, 8).add(V(0, 10, 0)); rim.target.position.copy(tgt);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  post.composer.render();
  // ----- overlay -----
  texts = [];
  cx.clearRect(0, 0, W, H);
  { const da = dipA(t); if (da > .01) { cx.save(); cx.globalAlpha = Math.min(1, da * 1.2); cx.fillStyle = '#0b0c0e'; cx.fillRect(0, 0, W, H); cx.restore(); } }
  { const lines = ['ILLUSTRATIVE MODEL'];
    cx.save(); cx.font = '500 20px JBMono'; cx.fillStyle = 'rgba(241,239,233,.42)'; cx.textAlign = 'right';
    lines.forEach((s, i) => cx.fillText(s, W - 64, 108 + i * 28)); cx.restore();
    texts.push({ id: 'note', text: lines.join(' '), x0: W - 400, y0: 88, x1: W - 64, y1: 116, pass: true }); }
  const tag = (txt, v, below, ...w) => drawTag(txt, v, mx(...w.map(([a, b]) => win(t, a, b, .25))), below);
  const HA = (x, y, z) => hero.localToWorld(V0(x, y, z));
  const pTrol = V(dx + .5, DRUMY + .75, 0), pHB = V(hx, hy + .65, 0), pHook = V(hx + .2, hy - .62, 0), pLoad = V(hx, hy - LD + LTOP, 0), pPul = V(hx, hy + .6, 0);
  tag('HOOK BLOCK', V(hx, hy - .95, 0), true, [S.meet + .15, S.hoisting - .15]);
  tag('HOISTING SYSTEM', pTrol, false, [S.hoisting - .1, S.e3 + .5]);
  // exploded hook block: hook, sheaves, housing, safety components
  const xo = CSX + .3 * ex, yo = CSY + .22 * ex, hs = hon ? 1 : 0;
  tag('LIFTING HOOK', HA(.0, -.78 - HKX * ex, 0), false, [S.lhook - .1, S.pulley - .1]);
  tag('PULLEY SHEAVES', HA(-xo, yo + .18, .1), false, [S.pulley - .1, S.housing - .1]);
  tag('HOOK HOUSING', HA(0, CSY + .24, 1.1 * ex + .1), false, [S.housing - .1, S.safety - .1]);
  tag('SAFETY COMPONENTS', HA(.55 * ex, -HKX * ex - .46, 0), false, [S.safety - .05, S.e4 + .6]);
  // wire rope around the sheaves, bearings, block lifts and lowers
  tag('WIRE ROPE', HA(-(CSX + CRP), CSY + .75, .0), false, [S.wire - .1, S.sheaves - .15]);
  tag('SHEAVES', HA(CSX, CSY + .2, .1), false, [S.sheaves - .1, S.supporting - .05]);
  tag('BEARINGS', HA(-CSX, CSY - .06, .1), true, [S.sheaves + .1, S.supporting + .5]);
  { const pa = HA(.9, -.35, 0);
    drawArrow(pa, -1, 150, 12, 'LIFT', win(t, S.lifts - .15, S.lowers, .12) * hs, 1);
    drawArrow(pa, 1, 150, 12, 'LOWER', win(t, S.lowers - .05, S.e5 + .4, .15) * hs, 1); }
  // crane: hook connects the load, pulley arrangement shares it across rope sections
  tag('HOOK', pHook, false, [S.p6 - .05, S.load - .1]);
  tag('LOAD', pLoad, false, [S.load - .1, S.pulley6 - .2]);
  tag('PULLEY ARRANGEMENT', pPul, false, [S.pulley6 - .1, S.multiple - .1]);
  { const fx = [-3, -1, 1, 3].map(k => hx + k * CRP), fy = sy + .55, gop = win(t, S.multiple - .1, S.e6 + .5, .25);
    fx.forEach((x, i) => { glow(i, V(x, sy, .02), V(x, dB, .02), .04, gop * .85 * pulse); badge(V(x, fy, .05), i + 1, win(t, S.multiple + .1 + i * .25, S.e6 + .6, .2)); });
    tag('ROPE SECTIONS', V(hx, fy + .45, 0), false, [S.multiple - .1, S.e6 + .6]); }
  // finish: designed, inspected, safe lifting
  tag('DESIGNED', HA(0, .62, 0), false, [S.designed - .1, S.inspected - .1]);
  tag('INSPECTED', HA(0, .62, 0), false, [S.inspected - .1, S.safe - .1]);
  tag('SAFE LIFTING', HA(0, .62, 0), false, [S.safe - .1, S.e7 + .6]);
  tag('HOOK BLOCK', pHB, false, [S.p8 + 1.4, S.e8 + .9]);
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
  E_.push({ t: S.a0, t1: S.e0 - .1, type: 'motor', kind: 'hoist' });                           // hook: the load is lifted
  E_.push({ t: S.meet - .1, type: 'whoosh' }, { t: S.meet + .15, type: 'tick' });               // zoom into the hook block
  E_.push({ t: S.p3 + .6, type: 'whoosh' }, { t: S.hoisting, type: 'tick' });
  E_.push({ t: CUTS[0], type: 'whoosh' }, { t: S.consists, type: 'whoosh' });                   // cut to the hero, parts slide apart
  E_.push({ t: S.lhook, type: 'tick' }, { t: S.pulley, type: 'tick' }, { t: S.housing, type: 'tick' }, { t: S.safety, type: 'tick' });
  E_.push({ t: S.e4 + .2, type: 'close' }, { t: S.wire, type: 'tick' }, { t: S.sheaves, type: 'tick' });
  E_.push({ t: S.supporting + .3, t1: S.lifts + .3, type: 'motor', kind: 'hoist' }, { t: S.lowers, t1: S.lowers + .7, type: 'motor', kind: 'hoist' });
  E_.push({ t: CUTS[1], type: 'whoosh' }, { t: S.load, type: 'tick' }, { t: S.pulley6, type: 'tick' });
  E_.push({ t: S.pulley6 + 2, t1: S.e6, type: 'motor', kind: 'hoist' });
  for (let i = 0; i < 4; i++) E_.push({ t: S.multiple + .1 + i * .25, type: 'tick' });
  E_.push({ t: CUTS[2], type: 'whoosh' }, { t: S.designed, type: 'tick' }, { t: S.inspected, type: 'tick' }, { t: S.safe, type: 'tick' });
  E_.push({ t: CUTS[3], type: 'whoosh' }, { t: S.p8 + .1, t1: S.p8 + 2.4, type: 'motor', kind: 'hoist' });
  E_.push({ t: 0, type: 'music', a: S.p4, b: S.p7, end: S.brand });
}
};
// rotation arrows around a shaft axis (local x of an object), drawn in perspective; dir +1 / -1 sets the sense
function drawSpinO(obj, x, r, a, ph, dir = 1) {
  if (a <= 0) return;
  const pts = [], n = 40, span = Math.PI * 1.35;
  for (let k = 0; k <= n; k++) { const q = ph + dir * span * k / n; const p = project(obj.localToWorld(V0(x, r * Math.cos(q), r * Math.sin(q)))); if (!p.ok) return; pts.push(p); }
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = ACC; cx.fillStyle = ACC; cx.lineWidth = 9; cx.lineCap = 'round'; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  cx.beginPath(); pts.slice(0, -3).forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.stroke();
  const b = pts[n], q = pts[n - 4], dx = b.x - q.x, dy = b.y - q.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hd = 28;
  cx.beginPath(); cx.moveTo(b.x + ux * 6, b.y + uy * 6); cx.lineTo(b.x - ux * hd - uy * hd * .6, b.y - uy * hd + ux * hd * .6); cx.lineTo(b.x - ux * hd + uy * hd * .6, b.y - uy * hd - ux * hd * .6); cx.closePath(); cx.fill();
  cx.restore();
}
// dashed centre line of a shaft (local x from xa to xb of an object)
function drawCenter(obj, xa, xb, a) {
  if (a <= 0) return; const p = project(obj.localToWorld(V0(xa, 0, 0))), q = project(obj.localToWorld(V0(xb, 0, 0))); if (!p.ok || !q.ok) return;
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = '#ffd6a0'; cx.lineWidth = 5; cx.lineCap = 'round'; cx.setLineDash([18, 12]); cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 8;
  cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); cx.stroke(); cx.restore();
}

// rotation arrow in the xy plane of obj around (px, py), at depth z (gear axes along z)
function drawSpinZ(obj, px, py, z, r, a, ph, dir = 1) {
  if (a <= 0) return;
  const pts = [], n = 40, span = Math.PI * 1.35;
  for (let k = 0; k <= n; k++) { const q = ph + dir * span * k / n; const p = project(obj.localToWorld(V0(px + r * Math.cos(q), py + r * Math.sin(q), z))); if (!p.ok) return; pts.push(p); }
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = ACC; cx.fillStyle = ACC; cx.lineWidth = 9; cx.lineCap = 'round'; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  cx.beginPath(); pts.slice(0, -3).forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.stroke();
  const b = pts[n], q = pts[n - 4], dx = b.x - q.x, dy = b.y - q.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hd = 28;
  cx.beginPath(); cx.moveTo(b.x + ux * 6, b.y + uy * 6); cx.lineTo(b.x - ux * hd - uy * hd * .6, b.y - uy * hd + ux * hd * .6); cx.lineTo(b.x - ux * hd + uy * hd * .6, b.y - uy * hd - ux * hd * .6); cx.closePath(); cx.fill();
  cx.restore();
}
// speed comparison: two bars, input fast and output slow (illustrative 4 : 1; the numbers are examples, not a product's data)
function drawRPM(a, ki, ko) {
  if (a <= 0) return;
  const x = 96, y = 1170, w = W - 192, h = 220, bx = x + 214, BL = 380;
  cx.save(); cx.globalAlpha = a;
  cx.fillStyle = 'rgba(12,13,15,.74)'; cx.beginPath(); cx.roundRect(x, y, w, h, 14); cx.fill(); cx.fillStyle = ACC; cx.fillRect(x, y, 6, h);
  cx.font = '800 30px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '2px'; cx.fillStyle = INK; cx.fillText('SHAFT SPEED', x + 36, y + 46);
  if ('letterSpacing' in cx) cx.letterSpacing = '0px';
  cx.font = '500 22px JBMono'; cx.fillStyle = INK2; cx.textAlign = 'right'; cx.fillText('ILLUSTRATIVE 4 : 1', x + w - 28, y + 44); cx.textAlign = 'left';
  const row = (label, k, len, val, yy) => {
    cx.font = '700 32px Inter'; cx.fillStyle = INK; cx.fillText(label, x + 36, yy + 31);
    if (k > 0) {
      const L = len * eo(k); cx.fillStyle = ACC; cx.beginPath(); cx.roundRect(bx, yy, Math.max(L, 12), 44, 8); cx.fill();
      cx.fillStyle = INK; cx.font = '700 32px JBMono'; cx.globalAlpha = a * Math.min(1, k * 2); cx.fillText(val, bx + L + 18, yy + 33); cx.globalAlpha = a;
    }
  };
  row('INPUT', ki, BL, '1200 RPM', y + 76); row('OUTPUT', ko, BL / 4, '300 RPM', y + 144);
  cx.restore();
  texts.push({ id: 'rpm', text: 'SHAFT SPEED ILLUSTRATIVE 4 : 1 INPUT 1200 RPM OUTPUT 300 RPM', x0: x, y0: y, x1: x + w, y1: y + h });
}
function drawNote(txt, y, a) {
  if (a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.font = '500 22px JBMono'; cx.fillStyle = 'rgba(241,239,233,.8)'; cx.textAlign = 'center'; cx.shadowColor = 'rgba(0,0,0,.8)'; cx.shadowBlur = 8;
  cx.fillText(txt, W / 2, y); cx.restore();
  texts.push({ id: 'note2', text: txt, x0: W / 2 - 440, y0: y - 24, x1: W / 2 + 440, y1: y + 6 });
}

// ---------- render(t) ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const win = (t, a, b, f = .35) => Math.min(seg(t, a, a + f), 1 - seg(t, b - f, b));
/* old episode-17 render, unused
window.DUR = DUR;
window.render = t => {
  const hy = HY(t), hx = TX(t), bz = BZ(t), dx = hx + .15;
  const mon = motOn(t), gon = gbOn(t), hon = mon || gon, ex = EXG(t);
  floor.visible = false; chook.g.visible = coil.g.visible = false; chRoot.visible = false;
  // ----- crane: bridge travels (z), trolley crosses (x), hook lifts; wheels and drive markers turn with the travel -----
  dg.g.position.z = bz; ropes.g.position.z = bz;
  dgT.g.position.set(dx, 0, bz); gbx.g.position.set(dx, 0, bz); mot.g.position.set(dx, 0, bz);
  pend.position.set(hx, hy, bz);
  for (const w of TW) w.g.rotation.x = bz / WR;
  for (const d of DRV) d.spin.rotation.z = bz / WR * 4;
  const ah = hy * 2 / .31;                                                           // both rope ends wind on the drum: 2 x hook travel / drum radius
  dgDrum.rotation.x = ah; gbxSp.rotation.x = ah; motSp.rotation.x = 8 * ah;           // motor shaft turns faster than the drum (illustrative)
  for (const sh of dgSh) sh.rotation.z = hy / CRP * .5;
  const dB = DRUMY - .3, sy = hy + CSY;
  { const p = Path(0);
    p.to(hx - 3 * CRP, dB).to(hx - 3 * CRP, sy).arc(hx - CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx - CRP, EQY)
     .arc(hx, EQY, CRP, Math.PI, 0).to(hx + CRP, sy).arc(hx + CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx + 3 * CRP, dB);
    setRope(craneRope, p.pts); }
  flowsEnd();
  // ----- hero motor and gearbox -----
  mH.visible = mon; gH.visible = gon;
  const mang = MANG(t); mSpin.rotation.x = mang;
  const phi = t * 7; gbPose(ex, phi);
  alpha('gbCov', 1 - ss(seg(ex, .15, .6))); hCover.visible = ex < .98;
  alpha('gbHous', 1 - .78 * ss(seg(ex, .2, .8)));
  mH.updateMatrixWorld(true); gH.updateMatrixWorld(true);
  // ----- highlights (a part glows on the word that names it) -----
  const pulse = .75 + .25 * Math.sin(t * 6);
  const mx = (...p) => Math.max(...p);
  const HI = {};
  const both8 = win(t, S.p8 - .1, S.e8 + .3, .25) * .5;
  HI.mot = HI.cbrake = mx(win(t, S.motor0 - .1, S.crane0 - .1, .25) * .6, win(t, S.p2 + .1, S.e2, .25) * .5, both8, win(t, S.motor9 - .1, S.gear9 - .05, .25) * .6, win(t, S.lifting - .1, S.travelling - .1, .25) * .5, win(t, S.p10, S.e10 + .3, .3) * .45);
  HI.gbx = mx(win(t, S.gearbox0 - .1, S.e0 + .6, .25) * .6, win(t, S.p2 + .1, S.e2, .25) * .5, both8, win(t, S.gear9 - .1, S.lifting - .1, .25) * .6, win(t, S.lifting - .1, S.travelling - .1, .25) * .5, win(t, S.p10, S.e10 + .3, .3) * .45);
  HI.drum = win(t, S.lifting - .1, S.travelling - .1, .25) * .5;
  HI.ltMotor = HI.ltGear = mx(win(t, S.travelling - .1, S.p10 - .1, .3) * .6, win(t, S.p10 + 1.2, S.e10 + .3, .3) * .35);
  HI.wheels = win(t, S.travelling + .2, S.p10 - .1, .3) * .5;
  HI.hMot = win(t, S.electric - .1, S.e3 + .3, .25) * .5; HI.hMotS = mx(win(t, S.mech - .1, S.producing - .05, .25) * .6, win(t, S.fast - .1, S.e5 + .2, .25) * .6);
  HI.gbIn = win(t, S.reduces - .1, S.increases - .1, .25) * .6; HI.gbOut = win(t, S.increases - .1, S.e7 + .3, .25) * .6;
  HI.gbCov = win(t, S.gearbox6 - .1, S.comes - .1, .25) * .4;
  for (const id of Object.keys(REG)) look(id, (HI[id] || 0) * pulse * .65, 0);
  // camera + light rig
  const lw = ss(seg(t, S.travelling, S.travelling + .8)) * (1 - ss(seg(t, S.p10 + .2, S.p10 + 1.6)));      // the end-carriage close-up follows the bridge
  const c0 = Q.get('cam') ? Q.get('cam').split(',').map(Number) : (mon ? CAMM(t) : gon ? CAMG(t) : CAM(t)), f = c0[6];
  const c = c0.slice(); if (!hon && !Q.get('cam')) { c[2] += bz * lw; c[5] += bz * lw; }
  if (Math.abs(camera.fov - (c[7] || 38)) > 1e-4) { camera.fov = c[7] || 38; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V(c[3], c[4], c[5]);
  const fwd = tgt.clone().sub(camera.position).setY(0).normalize(), side = V(-fwd.z, 0, fwd.x);
  key.position.copy(tgt).addScaledVector(fwd, -18).addScaledVector(side, -12).add(V(0, 30, 0)); key.target.position.copy(tgt).setY(Math.min(tgt.y, 6));
  rim.position.copy(tgt).addScaledVector(fwd, 24).addScaledVector(side, 8).add(V(0, 10, 0)); rim.target.position.copy(tgt);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  post.composer.render();
  // ----- overlay -----
  texts = [];
  cx.clearRect(0, 0, W, H);
  { const da = dipA(t); if (da > .01) { cx.save(); cx.globalAlpha = Math.min(1, da * 1.2); cx.fillStyle = '#0b0c0e'; cx.fillRect(0, 0, W, H); cx.restore(); } }
  { const lines = ['ILLUSTRATIVE MODEL'];
    cx.save(); cx.font = '500 20px JBMono'; cx.fillStyle = 'rgba(241,239,233,.42)'; cx.textAlign = 'right';
    lines.forEach((s, i) => cx.fillText(s, W - 64, 108 + i * 28)); cx.restore();
    texts.push({ id: 'note', text: lines.join(' '), x0: W - 400, y0: 88, x1: W - 64, y1: 116, pass: true }); }
  const tag = (txt, v, below, ...w) => drawTag(txt, v, mx(...w.map(([a, b]) => win(t, a, b, .25))), below);
  const LP = (o, x, y, z) => o.localToWorld(V0(x, y, z));
  const pM = V(dx + 1.18, DRUMY + .55, bz), pG = V(dx + .66, DRUMY + .42, bz);
  // hook, "let's understand", "think of it this way": motor and gearbox on the crane
  if (!hon) {
    tag('MOTOR', pM, false, [2.6, S.gearbox0 - .05], [S.p2 + .3, S.e2 + .2], [S.p8, S.e8 + .3], [S.motor9 - .1, S.motor9 + 1.6]);
    tag('GEARBOX', pG, false, [S.gearbox0 - .05, S.e0 + .6], [S.p2 + .5, S.e2 + .2], [S.p8, S.e8 + .3], [S.gear9 - .1, S.lifting - .2]);
    tag('HOISTING', V(dx + .5, DRUMY + .75, bz), false, [S.lifting - .1, S.travelling - .1]);
    tag('TRAVELLING', V(7.55, 6.4, .86 + bz), false, [S.travelling - .1, S.p10 - .1]);
    tag('MOTOR + GEARBOX', V(dx + .5, DRUMY + .75, bz), false, [S.p10 + .1, S.heavy - .1]);
    tag('HEAVY LOAD', V(hx, hy - LD + LTOP + .25, bz), false, [S.heavy - .1, S.controlled - .15]);
    tag('CONTROLLED SPEED AND TORQUE', V(dx + .5, DRUMY + .75, bz), false, [S.controlled - .1, S.e10 + .3]);
  }
  // motor hero
  if (mon) {
    tag('ELECTRIC MOTOR', LP(mH, 0, 1.5, 0), false, [S.electric - .05, S.e3 + .3]);
    drawArrow(LP(mH, .1, 2.7, 0), 1, 150, 12, 'ELECTRICAL ENERGY', win(t, S.electrical - .1, S.mech - .1, .25), 1);
    const a = win(t, S.mech - .1, S.e5 + .2, .25);
    drawSpinO(mH, 2.55, .75, a, mang, -1);
    tag('MECHANICAL ROTATION', LP(mH, 2.6, 1.0, 0), false, [S.mech - .1, S.producing - .05]);
    tag('POWER TO DRIVE THE CRANE', LP(mH, 2.6, 1.0, 0), false, [S.producing - .05, S.e4 + .3]);
    tag('TOO FAST', LP(mH, 2.6, 1.0, 0), false, [S.fast - .35, S.e5 + .2]);
  }
  // gearbox hero
  if (gon) {
    tag('GEARBOX', LP(gH, 0, HYC + HHH / 2 + .15, .7), false, [S.gearbox6 - .1, S.comes + .4]);
    const a1 = win(t, S.reduces - .05, S.increases - .1, .25), a2 = win(t, S.increases - .1, S.e7 + .3, .25);
    tag('INPUT GEAR', LP(gH, -1.9, PCY + .3, .4), false, [S.reduces - .1, S.increases - .1]);
    drawSpinZ(gH, 0, PCY, .45, .95, a1, phi, 1);
    tag('OUTPUT GEAR', LP(gH, 2.2, GCY + .2, .3), false, [S.increases - .1, S.torque7 - .1]);
    tag('MORE TORQUE', LP(gH, -2.2, GCY - .4, .3), false, [S.torque7 - .1, CUTS[2] - .2]);
    drawSpinZ(gH, 0, GCY, .45, 1.6, a2, -phi * N1 / N2, -1);
    drawRPM(win(t, S.speed - .1, CUTS[2] - .15, .3), seg(t, S.speed, S.speed + .5), seg(t, S.increases - .1, S.increases + .5));
    drawNote('A GEARBOX CREATES NO EXTRA POWER; EFFICIENCY AFFECTS OUTPUT TORQUE', 1432, win(t, S.torque7 - .1, CUTS[2] - .15, .3));
  }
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
  E_.push({ t: S.a0, t1: S.e0 - .1, type: 'motor', kind: 'hoist' });                           // hook: the load is lifted
  E_.push({ t: S.motor0, type: 'tick' }, { t: S.gearbox0, type: 'tick' });
  E_.push({ t: S.e1 + .1, type: 'whoosh' }, { t: S.p2 + .4, type: 'tick' }, { t: S.p2 + .7, type: 'tick' });
  E_.push({ t: CUTS[0], type: 'whoosh' }, { t: S.electric, type: 'tick' });                    // cut to the electric motor
  E_.push({ t: CUTS[0] + .2, t1: CUTS[1] - .1, type: 'motor', kind: 'motor' });                // motor running, faster in phrase 5
  E_.push({ t: S.electrical, type: 'tick' }, { t: S.mech, type: 'tick' }, { t: S.producing, type: 'tick' }, { t: S.fast, type: 'tick' });
  E_.push({ t: CUTS[1], type: 'whoosh' }, { t: S.gearbox6, type: 'tick' });                    // cut to the gearbox
  E_.push({ t: S.comes, type: 'explode' }, { t: S.reduces, type: 'tick' }, { t: S.speed, type: 'tick' }, { t: S.increases, type: 'tick' }, { t: S.torque7, type: 'tick' });
  E_.push({ t: CUTS[1] + .2, t1: CUTS[2] - .1, type: 'gear' });                                 // gears turning
  E_.push({ t: CUTS[2], type: 'whoosh' }, { t: S.p8 + .1, type: 'tick' }, { t: S.motor9, type: 'tick' }, { t: S.gear9, type: 'tick' });
  E_.push({ t: S.rot9, t1: S.rot9 + 2.0, type: 'motor', kind: 'hoist' }, { t: S.lifting, t1: S.lifting + 1.5, type: 'motor', kind: 'hoist' });
  E_.push({ t: S.lifting, type: 'tick' }, { t: S.travelling, type: 'tick' }, { t: S.travelling, t1: S.travelling + 1.7, type: 'roll' });
  E_.push({ t: S.p10 - .1, type: 'whoosh' }, { t: S.p10 + .3, t1: S.p10 + 4.8, type: 'motor', kind: 'hoist' }, { t: S.p10 + .3, t1: S.p10 + 4.6, type: 'roll' });
  E_.push({ t: S.heavy, type: 'tick' }, { t: S.controlled, type: 'tick' });
  E_.push({ t: 0, type: 'music', a: S.p3, b: S.p9, end: S.brand });
}
*/
// dashed line between two world points (the predetermined position)
function drawWLine(va, vb, a) {
  const p = project(va), q = project(vb); if (!p.ok || !q.ok || a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = '#ffd6a0'; cx.lineWidth = 5; cx.lineCap = 'round'; cx.setLineDash([16, 10]); cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 8;
  cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); cx.stroke(); cx.restore();
}
// signal travelling from va to vb: line drawn on by fraction k, pulse dots run along it
function drawSignal(va, vb, k, a, t) {
  const p = project(va), q = project(vb); if (!p.ok || !q.ok || a <= 0 || k <= 0) return;
  const ex = lerp(p.x, q.x, k), ey = lerp(p.y, q.y, k);
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = ACC; cx.fillStyle = ACC; cx.lineWidth = 7; cx.lineCap = 'round'; cx.setLineDash([18, 12]); cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(ex, ey); cx.stroke(); cx.setLineDash([]);
  for (let i = 0; i < 3; i++) { const f = ((t * 1.4 + i / 3) % 1) * k; cx.beginPath(); cx.arc(lerp(p.x, q.x, f), lerp(p.y, q.y, f), 11, 0, Math.PI * 2); cx.fill(); }
  cx.restore();
}
// status pill, top centre (below the logo row)
function drawStatus(txt, a) {
  if (a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.font = '800 38px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '3px';
  const tw = cx.measureText(txt).width, w = tw + 110, h = 74, x = W / 2 - w / 2, y = 196;
  cx.fillStyle = ACC; cx.beginPath(); cx.roundRect(x, y, w, h, 37); cx.fill();
  cx.fillStyle = '#121316'; cx.fillRect(x + 30, y + 25, 24, 24);
  cx.fillText(txt, x + 74, y + 50); cx.restore();
  texts.push({ id: 'status', text: txt, x0: x, y0: y, x1: x + w, y1: y + h });
}
const OLD19_RENDER = () => {   // episode-19 render and sound events, never called
window.render = t => {
  const bz = BZ(t), hy = HYC0, hx = TX0, dx = hx + .15, don = driveOn(t);
  floor.visible = false; chook.g.visible = coil.g.visible = false; chRoot.visible = false; gH.visible = false;
  // ----- crane: the whole bridge (with trolley, hook and load) travels along z; wheels and drive markers turn with it -----
  dg.g.position.z = bz; ropes.g.position.z = bz;
  dgT.g.position.set(dx, 0, bz); gbx.g.position.set(dx, 0, bz); mot.g.position.set(dx, 0, bz);
  pend.position.set(hx, hy, bz);
  for (const w of TW) w.g.rotation.x = bz / WR;
  for (const d of DRV) d.spin.rotation.z = bz / WR * 4;
  { const dB = DRUMY - .3, sy = hy + CSY, p = Path(0);
    p.to(hx - 3 * CRP, dB).to(hx - 3 * CRP, sy).arc(hx - CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx - CRP, EQY)
     .arc(hx, EQY, CRP, Math.PI, 0).to(hx + CRP, sy).arc(hx + CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx + 3 * CRP, dB);
    setRope(craneRope, p.pts); }
  // ----- exploded drive -----
  drv.visible = don;
  const ex = ss(seg(t, CUT0 + .2, S.rot + .2)) * (1 - .55 * ss(seg(t, S.p4 - .2, S.drives + .5)));   // exploded, then closed up (still readable) to drive the wheel
  const cv = ss(seg(t, S.passes - .2, S.passes + .7));
  const phi = 4.2 * (t - CUT0);
  drivePose(ex, cv, phi);
  alpha('dCov', 1 - ss(seg(cv, .1, .7))); covG.visible = cv < .97;
  alpha('dWall', 1 - .86 * cv);
  drv.updateMatrixWorld(true);
  // ----- ghosted end carriages: see the wheels (close-up and top view) -----
  const gW = ss(seg(t, CUT1 - .3, CUT1)) * (1 - ss(seg(t, S.entire + .2, S.entire + .9)));
  const gT = ss(seg(t, S.p6, S.p6 + .7)) * (1 - ss(seg(t, S.p7 - .4, S.p7 + .2)));
  alpha('etOut', 1 - .93 * Math.max(gW, gT)); alpha('et', 1 - Math.max(.78 * gW, .78 * gT));
  // ----- highlights -----
  const pulse = .75 + .25 * Math.sin(t * 6);
  const mx = (...p) => Math.max(...p);
  const HI = {};
  HI.ltMotor = mx(win(t, S.p2 + .2, CUT0 + .2, .3) * .15, win(t, S.powered - .2, S.e6 + .4, .3) * .9);
  HI.ltGear = mx(win(t, S.p2 + .8, CUT0 + .2, .3) * .08, win(t, S.powered - .2, S.e6 + .4, .3) * .7);
  HI.hMot = HI.hMotE = win(t, S.p3, S.rot + .4, .3) * .4;
  HI.dGi = win(t, S.gearboxes, S.reduce, .25) * .35;
  HI.dGo = win(t, S.reduce, S.e3 + .3, .25) * .3;
  HI.dSh = win(t, S.shaft - .1, S.e4 + .3, .25) * .7;
  HI.dWh = win(t, S.wheels4 - .1, S.shaft - .1, .25) * .5;
  for (const id of Object.keys(REG)) look(id, (HI[id] || 0) * pulse * .65, 0);
  // ----- camera + light rig -----
  const c = (Q.get('cam') ? Q.get('cam').split(',').map(Number) : don ? CAMD(t) : CAM(t)).slice();
  if (!don) { c[2] += bz * c[6]; c[5] += bz * c[6]; }
  if (Math.abs(camera.fov - (c[7] || 38)) > 1e-4) { camera.fov = c[7] || 38; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V(c[3], c[4], c[5]);
  const fwd = tgt.clone().sub(camera.position).setY(0).normalize(), side = V(-fwd.z, 0, fwd.x);
  key.position.copy(tgt).addScaledVector(fwd, -18).addScaledVector(side, -12).add(V(0, 30, 0)); key.target.position.copy(tgt).setY(Math.min(tgt.y, 6));
  rim.position.copy(tgt).addScaledVector(fwd, 24).addScaledVector(side, 8).add(V(0, 10, 0)); rim.target.position.copy(tgt);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  post.composer.render();
  // ----- overlay -----
  texts = [];
  cx.clearRect(0, 0, W, H);
  { const da = dipA(t); if (da > .01) { cx.save(); cx.globalAlpha = Math.min(1, da * 1.2); cx.fillStyle = '#0b0c0e'; cx.fillRect(0, 0, W, H); cx.restore(); } }
  { cx.save(); cx.font = '500 20px JBMono'; cx.fillStyle = 'rgba(241,239,233,.42)'; cx.textAlign = 'right';
    cx.fillText('ILLUSTRATIVE MODEL', W - 64, 108); cx.restore();
    texts.push({ id: 'note', text: 'ILLUSTRATIVE MODEL', x0: W - 400, y0: 88, x1: W - 64, y1: 116, pass: true }); }
  const tag = (txt, v, below, ...w) => drawTag(txt, v, mx(...w.map(([a, b]) => win(t, a, b, .25))), below);
  // hook: the whole crane
  tag('EOT CRANE', V(-3.5, GTOP + .15, GZ + bz), false, [S.a0 + .2, S.e0 + .3]);
  tag('RUNWAY RAIL', V(HS, RY + .1, 6), true, [S.move0 - .3, S.e0 + .3]);
  // meet the long-travel mechanism: the drive on the end carriage
  tag('LONG-TRAVEL MOTOR', V(HS + .54, 6.3, .86 + bz), false, [S.longt, CUT0]);
  tag('GEARBOX', V(HS + .54, 5.74, 1.4 + bz), true, [S.longt + .4, CUT0]);
  // exploded drive
  if (don) {
    const P = (x, y, z = 0) => drv.localToWorld(V0(x, y, z));
    const wx = whG.position.x, mxp = mH.position.x;
    if (ex > .02) { drawWLine(P(mxp + 1.6, 1.6), P(-.83 + inSp.position.x, 1.6), ex); drawWLine(P(.87, 0), P(.89 + conSp.position.x, 0), ex); drawWLine(P(2.2 + conSp.position.x, 0), P(wx - .4, 0), ex); }
    tag('ELECTRIC MOTOR', P(mxp, 2.35), false, [S.p3 - .1, S.reduce - .2], [S.p4, S.drives + .9]);
    drawSpinO(mH, 2.2, .9, win(t, S.rot - .1, S.gearboxes, .25), phi, 1);
    tag('GEARBOX', P(0, 2.4), false, [S.gearboxes - .1, S.reduce - .1], [S.p4 + .1, S.e4 + .5]);
    { const a = win(t, S.reduce - .05, S.p4 - .1, .25);
      drawSpinO(outSp, .55, .62, a, -phi / 3, -1);
      drawArrow(P(.6, 3.0), 1, 170, 14, 'SPEED', a, 1);
      drawArrow(P(3.2, 1.5), -1, 170, 14, 'TORQUE', win(t, S.torque - .25, S.p4 - .1, .25), 1); }
    tag('CRANE WHEEL', P(wx, 1.05), false, [S.wheels4 - .1, S.e4 + .5]);
    tag('CONNECTED SHAFT', P(1.05 + conSp.position.x, -.35), true, [S.shaft - .1, S.e4 + .5]);
    tag('RAIL', P(wx, -1.5, 1.8), true, [S.shaft + .5, S.e4 + .5]);
    drawSpinO(whG, .42, 1.3, win(t, S.drives + .2, CUT1, .3), -phi / 3, -1);
    drawNote('A GEARBOX TRADES SPEED FOR TORQUE; IT ADDS NO POWER', 1400, win(t, S.reduce + .2, S.p4 - .1, .3));
  }
  // wheels on the rail
  tag('CRANE WHEEL', V(HS, RY + .1 + 2 * WR + .05, -1.35 + bz), false, [S.p5 + .15, S.entire]);
  tag('RUNWAY RAIL', V(HS, RY + .05, -2.6 + bz), true, [S.rails - .2, S.entire]);
  // the entire crane moves forward / backward along the runway
  { const x = 1.5, y = 10.2;                                                             // above the bridge, moving with it
    drawAxis(V(x, y, bz - 3), V(x, y, bz + 4), 'FORWARD', win(t, S.forward - .25, S.backward - .05, .2), false, 18, [0, -100]);
    drawAxis(V(x, y, bz + 4), V(x, y, bz - 3), 'BACKWARD', win(t, S.backward, S.p6 - .1, .2), false, 18, [0, -100]); }
  // multiple powered wheels
  { const a = win(t, S.multiple - .2, S.e6 + .5, .3), b = win(t, S.powered - .15, S.e6 + .5, .3), y = RY + .1 + WR;
    for (const sx of [-1, 1]) {
      const pd = V(sx * HS, y, 1.35 + bz), pi = V(sx * HS, y, -1.35 + bz);
      ring(pd, b, t);
      drawTag('DRIVEN', pd, b, true);
      drawTag('NOT DRIVEN', pi, win(t, S.bridge - .3, S.e6 + .5, .3), false);
    }
    drawNote('EXAMPLE: 2 OF 4 WHEELS DRIVEN. DESIGNS VARY.', 300, a); }
  for (const Ls of LISTS) drawList(Ls, t);
  // end card: the company logo, large, above the name
  { const a = win(t, S.brand - .05, DUR + 1, .5); if (a > 0) {
    const lw = 250, lh = lw * LOGO.height / LOGO.width, y = 560 - lh;
    cx.save(); cx.globalAlpha = a; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 24; cx.drawImage(LOGO, W / 2 - lw / 2, y, lw, lh); cx.restore();
    texts.push({ id: 'endlogo', text: 'logo', x0: W / 2 - lw / 2, y0: y, x1: W / 2 + lw / 2, y1: y + lh }); } }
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
  const E_ = window.EV, roll = (a, b) => E_.push({ t: a, t1: b, type: 'roll' }, { t: a, t1: b, type: 'motor', kind: 'ct' });
  for (const C of CARDS) E_.push({ t: C.t0, type: 'card' });
  roll(.2, S.e0 + .2);                                                                          // hook: the crane rolls in
  E_.push({ t: S.p2 - .2, type: 'whoosh' }, { t: S.longt, type: 'tick' });                     // zoom into the motor
  E_.push({ t: CUT0, type: 'whoosh' }, { t: CUT0 + .2, t1: S.passes, type: 'motor', kind: 'motor' });
  E_.push({ t: S.rot + .2, type: 'explode' }, { t: S.gearboxes, type: 'tick' }, { t: S.passes, t1: CUT1 - .1, type: 'gear' });
  E_.push({ t: S.reduce, type: 'tick' }, { t: S.torque, type: 'tick' });
  E_.push({ t: S.p4 - .1, type: 'close' }, { t: S.drives + .5, type: 'clank' }, { t: S.wheels4, type: 'tick' }, { t: S.shaft, type: 'tick' });
  E_.push({ t: CUT1, type: 'whoosh' });
  roll(S.p5, S.p6 - .2); E_.push({ t: S.forward, type: 'tick' }, { t: S.backward, type: 'tick' });
  E_.push({ t: S.p6, type: 'whoosh' }, { t: S.powered, type: 'tick' }, { t: S.bridge, type: 'tick' });
  E_.push({ t: S.p7 - .2, type: 'whoosh' }, { t: S.p7 + .45, type: 'tick' }, { t: S.p7 + .9, type: 'tick' }, { t: S.travels, type: 'tick' });
  roll(S.p7 + .2, S.brand - .3);
  E_.push({ t: 0, type: 'music', a: S.p3, b: S.p5, end: S.brand });
}
};
const OLD20_RENDER = () => {   // episode-20 render and sound events, never called
window.render = t => {
  const bz = BZ(t), hy = HYC0, hx = TX(t), dx = hx + .15, don = driveOn(t);
  floor.visible = false; chook.g.visible = coil.g.visible = false; chRoot.visible = false; gH.visible = false;
  // ----- crane: trolley crosses (x) with hook and load; bridge travels (z) in the combined shot; wheels turn with the movement -----
  dg.g.position.z = bz; ropes.g.position.z = bz;
  dgT.g.position.set(dx, 0, bz); gbx.g.position.set(dx, 0, bz); mot.g.position.set(dx, 0, bz);
  pend.position.set(hx, hy, bz);
  for (const w of TW) w.g.rotation.x = bz / WR;
  for (const d of DRV) d.spin.rotation.z = bz / WR * 4;
  for (const w of dgWheels) w.rotation.x = dx / WRT;
  ctSpin.rotation.x = dx / WRT * 4;
  { const dB = DRUMY - .3, sy = hy + CSY, p = Path(0);
    p.to(hx - 3 * CRP, dB).to(hx - 3 * CRP, sy).arc(hx - CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx - CRP, EQY)
     .arc(hx, EQY, CRP, Math.PI, 0).to(hx + CRP, sy).arc(hx + CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx + 3 * CRP, dB);
    setRope(craneRope, p.pts); }
  // ----- exploded drive -----
  drv.visible = don;
  const ex = ss(seg(t, CUT0 + .2, CUT0 + 1.1)) * (1 - .55 * ss(seg(t, S.p5 - .5, S.drives + .3)));
  const cv = ss(seg(t, S.gearbox - .35, S.gearbox + .35));
  const phi = 4.2 * (t - CUT0);
  drivePose(ex, cv, phi);
  alpha('dCov', 1 - ss(seg(cv, .1, .7))); covG.visible = cv < .97;
  alpha('dWall', 1 - .86 * cv);
  drv.updateMatrixWorld(true);
  // ----- see-through wheel plates and gearbox so the driven wheel shows -----
  const gW = ss(seg(t, CUT1 - .3, CUT1)) * (1 - ss(seg(t, S.e5 + .2, S.p6 + .2)));
  alpha('tPlate', 1 - .9 * gW); alpha('ctg', 1 - .86 * gW);
  // ----- highlights (a part glows on the word that names it) -----
  const pulse = .75 + .25 * Math.sin(t * 6);
  const mx = (...p) => Math.max(...p);
  const HI = {};
  HI.dgT = mx(win(t, S.longt, S.hoist3, .3) * .8, win(t, S.trolley3 - .1, S.bridge3, .25) * .8);
  HI.drum = HI.gbx = HI.mot = HI.cbrake = win(t, S.hoist3 - .1, S.trolley3, .25) * .7;
  HI.dg = win(t, S.bridge3 - .15, S.e3 + .5, .25) * .45;
  HI.ctm = win(t, S.motor4 - .1, CUT0 + .2, .25) * .6;
  HI.ctg = win(t, S.motor4 + .1, CUT0 + .2, .25) * .25;
  HI.hMot = HI.hMotE = win(t, S.motor4, S.gearbox - .2, .3) * .4;
  HI.dGi = win(t, S.gearbox - .1, S.reduces, .25) * .35;
  HI.dGo = win(t, S.reduces, S.e4 + .3, .25) * .3;
  HI.dWh = win(t, S.wheels5 - .15, CUT1 + .2, .25) * .6;
  HI.tWheel = win(t, CUT1, S.rails, .25) * .55;
  for (const id of Object.keys(REG)) look(id, (HI[id] || 0) * pulse * .65, 0);
  // ----- camera + light rig -----
  const c = (Q.get('cam') ? Q.get('cam').split(',').map(Number) : don ? CAMD(t) : CAM(t)).slice();
  if (!don && c[6]) { const off = (TX(t) - TX(CUT1)) * c[6]; c[0] += off; c[3] += off; }
  if (Math.abs(camera.fov - (c[7] || 38)) > 1e-4) { camera.fov = c[7] || 38; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V(c[3], c[4], c[5]);
  const fwd = tgt.clone().sub(camera.position).setY(0).normalize(), side = V(-fwd.z, 0, fwd.x);
  key.position.copy(tgt).addScaledVector(fwd, -18).addScaledVector(side, -12).add(V(0, 30, 0)); key.target.position.copy(tgt).setY(Math.min(tgt.y, 6));
  rim.position.copy(tgt).addScaledVector(fwd, 24).addScaledVector(side, 8).add(V(0, 10, 0)); rim.target.position.copy(tgt);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  post.composer.render();
  // ----- overlay -----
  texts = [];
  cx.clearRect(0, 0, W, H);
  { const da = dipA(t); if (da > .01) { cx.save(); cx.globalAlpha = Math.min(1, da * 1.2); cx.fillStyle = '#0b0c0e'; cx.fillRect(0, 0, W, H); cx.restore(); } }
  { cx.save(); cx.font = '500 20px JBMono'; cx.fillStyle = 'rgba(241,239,233,.42)'; cx.textAlign = 'right';
    cx.fillText('ILLUSTRATIVE MODEL', W - 64, 108); cx.restore();
    texts.push({ id: 'note', text: 'ILLUSTRATIVE MODEL', x0: W - 400, y0: 88, x1: W - 64, y1: 116, pass: true }); }
  const tag = (txt, v, below, ...w) => drawTag(txt, v, mx(...w.map(([a, b]) => win(t, a, b, .25))), below);
  const pHoist = V(dx - .15, DRUMY + .35, bz);
  // 0: the hook moves sideways, the bridge stays put
  tag('EOT CRANE', V(3.8, GTOP + .1, GZ), false, [S.a0, S.without - .1]);
  drawAxis(V(-3.6, 1.7, 0), V(3.6, 1.7, 0), 'HOOK SIDEWAYS?', win(t, S.sideways - .25, S.e0 + .4, .25), true, 16, [0, 70]);
  tag('BRIDGE STAYS PUT', V(-4.6, GTOP + .1, GZ), false, [S.without, S.e0 + .4]);
  // 2: meet the cross-travel mechanism
  drawTitle('\u2194', 'CROSS TRAVEL', win(t, S.longt - .1, S.p3 - .1, .3));
  tag('TROLLEY', V(dx + .7, FY, GZ + .1), true, [S.longt + .2, S.p3 + .1], [S.trolley3 - .05, S.bridge3 - .15]);
  tag('HOIST', pHoist, false, [S.longt + .5, S.p3 + .1], [S.hoist3 - .05, S.trolley3 - .1]);
  // 3: across the bridge
  drawAxis(V(-4.6, 9.3, 0), V(4.6, 9.3, 0), 'ACROSS THE BRIDGE', win(t, S.across - .15, S.e3 + .3, .25), true, 14);
  tag('CRANE BRIDGE (GIRDERS)', V(2.8, GBOT + .25, GZ + .26), true, [S.bridge3 - .2, S.e3 + .4]);
  // 4 (on the crane): the cross-travel drive
  tag('CROSS-TRAVEL MOTOR', V(dx - 1.18, TRAIL + .46, GZ + .3), false, [S.p4 + .25, CUT0 + .1]);
  tag('GEARBOX', V(dx - .72, TRAIL + .05, GZ + .42), true, [S.p4 + .35, CUT0 + .1]);
  // exploded drive
  if (don) {
    const P = (x, y, z = 0) => drv.localToWorld(V0(x, y, z));
    const wx = whG.position.x, mxp = mH.position.x;
    if (ex > .02) { drawWLine(P(mxp + 1.6, 1.6), P(-.83 + inSp.position.x, 1.6), ex); drawWLine(P(.87, 0), P(.89 + conSp.position.x, 0), ex); drawWLine(P(2.2 + conSp.position.x, 0), P(wx - .4, 0), ex); }
    tag('ELECTRIC MOTOR', P(mxp, 2.35), false, [CUT0 + .15, S.reduces - .15], [S.p5, CUT1 + .2]);
    drawSpinO(mH, 2.2, .9, win(t, S.rot - .1, S.reduces, .25), phi, 1);
    tag('GEARBOX', P(0, 2.4), false, [S.gearbox - .1, S.reduces - .05]);
    tag('GEARBOX', P(0, -1.65), true, [S.p5 + .1, CUT1 + .2]);
    { const a = win(t, S.reduces - .05, S.p5 - .1, .25);
      drawSpinO(outSp, .55, .62, a, -phi / 3, -1);
      drawArrow(P(.6, 3.0), 1, 170, 14, 'SPEED', a, 1);
      drawArrow(P(3.2, 1.5), -1, 170, 14, 'TORQUE', win(t, S.torque - .45, S.p5 - .1, .25), 1); }
    tag('TROLLEY WHEEL', P(wx, 1.05), false, [S.wheels5 - .2, CUT1 + .2]);
    tag('DRIVE SHAFT', P(1.05 + conSp.position.x, -.35), true, [S.drives - .1, CUT1 + .2]);
    drawSpinO(whG, .42, 1.3, win(t, S.drives, CUT1 + .2, .3), -phi / 3, -1);
    drawNote('A GEARBOX TRADES SPEED FOR TORQUE; IT ADDS NO POWER', 1400, win(t, S.reduces + .3, S.p5 - .1, .3));
  }
  // 5: driven wheel on the rail
  if (!don) {
    tag('DRIVEN TROLLEY WHEEL', V(dx - .72, TRAIL + .42, GZ + .05), false, [CUT1 + .1, S.e5 + .2]);
    tag('RAIL ON THE BRIDGE GIRDER', V(dx - .2, TRAIL - .02, GZ + .05), true, [S.rails - .2, S.e5 + .2]);
    drawAxis(V(dx - .2, TRAIL + 1.15, GZ), V(dx - 1.45, TRAIL + 1.15, GZ), 'TROLLEY TRAVELS', win(t, S.travel5 - .15, S.e5 + .2, .25), false, 14, [0, -64]);
  }
  // 6: the hook follows the trolley
  { const a = win(t, S.p6 + .15, S.e6 + .4, .25);
    drawWLine(V(hx, TRAIL, GZ), V(hx, hy - .4, GZ), a * .9);
    drawTrace([V(-3.4, hy - .62, 0), V(hx, hy - .62, 0)], a); }
  tag('TROLLEY', V(dx, DRUMY + .7, 0), false, [S.p6 + .2, S.e6 + .4]);
  tag('HOOK', V(hx + .25, hy - .6, .1), true, [S.hook6 - .1, S.e6 + .4]);
  drawAxis(V(-3, 1.3, 0), V(3, 1.3, 0), 'TROLLEY + HOOK', win(t, S.sideways6 - .25, S.e6 + .4, .25), false, 16, [0, 62]);
  // 7: top view, long travel + cross travel
  { const a = win(t, S.p7 + .5, S.e7 + .5, .35);
    if (a > 0) {
      const q = [[-3.8, -5], [3.4, -5], [3.4, 4.5], [-3.8, 4.5]].map(([x, z]) => project(V(x, hy, z)));
      cx.save(); cx.globalAlpha = a * ss(seg(t, S.allows, S.allows + .8)); cx.fillStyle = 'rgba(255,107,61,.16)'; cx.strokeStyle = ACC; cx.lineWidth = 4; cx.setLineDash([18, 12]);
      cx.beginPath(); q.forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.closePath(); cx.fill(); cx.stroke(); cx.restore();
      const tr = []; for (let u = S.long7 - .15; u < t; u += .05) tr.push(V(TX(u), hy, BZ(u))); tr.push(V(hx, hy, bz));
      drawTrace(tr, a);
      ring(V(hx, hy, bz), a, t);
    }
    drawAxis(V(-5.6, GTOP, -5), V(-5.6, GTOP, 4.5), 'LONG TRAVEL', win(t, S.long7 - .1, S.e7 + .5, .3), true, 15, [110, -20]);
    drawAxis(V(-3.8, GTOP, -7.6), V(3.4, GTOP, -7.6), 'CROSS TRAVEL', win(t, S.thisMv - .1, S.e7 + .5, .3), true, 15, [0, -68]);
    tag('WORKING AREA', V(-.2, hy, -5), false, [S.large - .2, S.e7 + .5]); }
  for (const Ls of LISTS) drawList(Ls, t);
  // end card: the company logo, large, above the name
  { const a = win(t, S.brand - .05, DUR + 1, .5); if (a > 0) {
    const lw = 250, lh = lw * LOGO.height / LOGO.width, y = 560 - lh;
    cx.save(); cx.globalAlpha = a; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 24; cx.drawImage(LOGO, W / 2 - lw / 2, y, lw, lh); cx.restore();
    texts.push({ id: 'endlogo', text: 'logo', x0: W / 2 - lw / 2, y0: y, x1: W / 2 + lw / 2, y1: y + lh }); } }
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
  const E_ = window.EV, roll = (a, b) => E_.push({ t: a, t1: b, type: 'roll' }, { t: a, t1: b, type: 'motor', kind: 'ct' });
  for (const C of CARDS) E_.push({ t: C.t0, type: 'card' });
  roll(.5, S.e0);                                                                               // hook: trolley crosses
  E_.push({ t: S.without, type: 'tick' });
  E_.push({ t: S.p2 - .2, type: 'whoosh' }, { t: S.longt, type: 'tick' });                      // in on the trolley
  E_.push({ t: S.hoist3, type: 'tick' }, { t: S.trolley3, type: 'tick' }, { t: S.bridge3, type: 'tick' });
  roll(S.moves3, S.e3 + .5);
  E_.push({ t: S.p4, type: 'whoosh' }, { t: S.motor4, type: 'tick' });
  E_.push({ t: CUT0, type: 'whoosh' }, { t: CUT0 + .2, type: 'explode' }, { t: CUT0 + .2, t1: S.gearbox, type: 'motor', kind: 'motor' });
  E_.push({ t: S.gearbox, type: 'tick' }, { t: S.gearbox, t1: CUT1 - .1, type: 'gear' }, { t: S.reduces, type: 'tick' }, { t: S.torque, type: 'tick' });
  E_.push({ t: S.p5 - .3, type: 'close' }, { t: S.drives + .2, type: 'clank' }, { t: S.wheels5, type: 'tick' }, { t: CUT1, type: 'whoosh' });
  roll(CUT1, S.e5 + .2); E_.push({ t: S.rails, type: 'tick' });
  E_.push({ t: S.p6 - .1, type: 'whoosh' }); roll(S.p6, S.e6);
  E_.push({ t: S.p7, type: 'whoosh' }, { t: S.long7, type: 'tick' }, { t: S.thisMv, type: 'tick' }, { t: S.large, type: 'tick' });
  roll(S.long7, S.e7);
  E_.push({ t: S.p8, type: 'whoosh' }); roll(S.p8 + .2, S.brand - .5);
  for (const [, ts] of LISTS[0].items) E_.push({ t: ts, type: 'tick' });
  E_.push({ t: 0, type: 'music', a: S.p4, b: S.p6, end: S.brand });
}
};
/* episode-17 render, unused
const LAMP_ON = new THREE.Color(0xff6b3d).multiplyScalar(1.7), LAMP_OFF = new THREE.Color(0x2f8f5b);
window.render = t => {
  const hy = HY(t), hx = TX(t), bz = BZ(t), dx = hx + .15;
  floor.visible = false; chook.g.visible = coil.g.visible = false; chRoot.visible = false; mH.visible = gH.visible = false;
  dg.g.position.z = bz; ropes.g.position.z = bz;
  dgT.g.position.set(dx, 0, bz); gbx.g.position.set(dx, 0, bz); mot.g.position.set(dx, 0, bz);
  pend.position.set(hx, hy, bz);
  for (const w of TW) w.g.rotation.x = bz / WR;
  for (const d of DRV) d.spin.rotation.z = bz / WR * 4;
  const ah = hy * 2 / .31;
  dgDrum.rotation.x = ah; gbxSp.rotation.x = ah; motSp.rotation.x = 8 * ah;
  for (const sh of dgSh) sh.rotation.z = hy / CRP * .5;
  const dB = DRUMY - .3, sy = hy + CSY;
  { const p = Path(0);
    p.to(hx - 3 * CRP, dB).to(hx - 3 * CRP, sy).arc(hx - CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx - CRP, EQY)
     .arc(hx, EQY, CRP, Math.PI, 0).to(hx + CRP, sy).arc(hx + CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx + 3 * CRP, dB);
    setRope(craneRope, p.pts); }
  flowsEnd();
  // ----- limit switches: plungers press in, lamps go from idle green to active orange -----
  const pressH = clamp(hy - TRIP_H, 0, OVT_H), pressT = clamp(dx - TRIP_T, 0, OVT_T);
  lswG.position.set(hx, 0, bz); tswG.position.set(dx, 0, bz);
  { const tipY = SWY - .15 - (EXT0 - pressH); lswPlunger.position.y = tipY + EXT0 / 2; lswCap.position.set(0, tipY, .22); }
  { const tipX = 1.28 + .11 + (EXT0 - pressT); tswPlunger.position.x = tipX - EXT0 / 2; tswCap.position.set(tipX, FY + .02, .94); }
  const onH = pressH > .004, onT = pressT > .004, onC = onT && t >= S.system;
  lampH.color.copy(onH ? LAMP_ON : LAMP_OFF); lampT.color.copy(onT ? LAMP_ON : LAMP_OFF); lampC.color.copy(onC ? LAMP_ON : LAMP_OFF);
  { const wa = 1 - ss(seg(t, S.e1 + .3, S.p2 + .8)) + ss(seg(t, S.p5 - .2, S.p5 + .6));          // near girder side plates fade out for the hoist close-up
    const a = clamp(wa); NEARWEB.mat.transparent = a < .999; NEARWEB.mat.opacity = a; NEARWEB.mat.depthWrite = a > .6; NEARWEB.mat.needsUpdate = true;
    for (const o of NEARWEB.meshes) o.visible = a > .02; }
  // ----- highlights -----
  const pulse = .75 + .25 * Math.sin(t * 6);
  const mx = (...p) => Math.max(...p);
  const HI = {};
  HI.lsw = mx(win(t, S.p2 + .1, S.e2 + .3, .25) * .7, win(t, S.p3, S.moving - .1, .25) * .6, win(t, S.upper - .1, S.e4, .3) * .5, win(t, S.small, S.e7 + .2, .3) * .4);
  HI.strikeH = mx(win(t, S.moving - .1, S.position, .25) * .6, win(t, S.maximum - .1, S.e4, .25) * .5);
  HI.tsw = mx(win(t, S.travel - .1, S.trolley - .1, .25) * .6, win(t, S.p6, S.sends, .25) * .6, win(t, S.small, S.e7 + .2, .3) * .4);
  HI.stk = win(t, S.travel + .2, S.trolley - .1, .25) * .45;
  HI.ctrl = win(t, S.control - .1, S.stop6 - .2, .25) * .6;
  for (const id of Object.keys(REG)) look(id, (HI[id] || 0) * pulse * .65, 0);
  // camera + light rig
  const c0 = Q.get('cam') ? Q.get('cam').split(',').map(Number) : CAM(t);
  const c = c0.slice();
  if (Math.abs(camera.fov - (c[7] || 38)) > 1e-4) { camera.fov = c[7] || 38; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V(c[3], c[4], c[5]);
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
  const tag = (txt, v, below, ...w) => drawTag(txt, v, mx(...w.map(([a, b]) => win(t, a, b, .25))), below);
  const pLH = V(hx, SWY, .22 + bz), pTH = V(dx + 1.28, FY + .02, .94 + bz), pHB = V(hx, hy - .55, bz), pCt = V(5.95, 7.4, GZ + .8 + bz);
  const pHoist = V(dx + .5, DRUMY + .75, bz), pTrip = y => V(hx + .8, y, .22 + bz);
  const yTrip = SWY - .15 - EXT0;
  // hook
  tag('HOOK BLOCK', pHB, true, [S.hook - .1, S.far0 + .2]);
  tag('HOIST', pHoist, false, [S.hoist0 - .1, S.e0 + .4], [S.p4 + .9, S.upper - .05]);
  // meet / what it is
  tag('LIMIT SWITCH', pLH, false, [S.p2 + .1, S.moving - .1]);
  tag('MOVING COMPONENT', pHB, true, [S.moving - .1, S.reaches3 - .1]);
  drawWLine(V(hx - .8, yTrip, .22 + bz), pTrip(yTrip), win(t, S.predet - .1, S.p4 + 1.0, .3));
  tag('PREDETERMINED POSITION', pTrip(yTrip), false,[S.predet - .1, S.p4 + .9]);
  // hoist example
  tag('UPPER LIMIT SWITCH', pLH, false, [S.upper - .05, S.reaches4 + .1]);
  tag('SWITCH ACTIVATED', pLH, false, [S.reaches4 + .1, S.p5 - 1.0]);
  tag('MAXIMUM PERMITTED HEIGHT', pHB, true, [S.maximum - .05, S.height + .2]);
  drawStatus('LIFTING STOPPED', win(t, S.height - .1, S.p5 - .5, .3));
  // trolley travel
  tag('TRAVEL LIMIT SWITCH', pTH, false, [S.travel - .1, S.trolley - .1], [S.p6 - .1, S.activated + .8]);
  tag('TROLLEY', V(dx, FY + .7, bz), false, [S.trolley - .1, S.p6 - .2]);
  // signal to the control system
  drawSignal(pTH, V(5.95, 6.95, GZ + .8 + bz), seg(t, S.sends, S.system), win(t, S.sends - .1, S.p7 - .2, .3), t);
  tag('CONTROL SYSTEM', pCt, false, [S.control - .1, S.p7 - .2]);
  drawStatus('TROLLEY TRAVEL STOPPED', win(t, S.stop6 - .1, S.p7 - .3, .3));
  // payoff
  ring(pLH, win(t, S.small, S.e7 + .2, .3), t); ring(pTH, win(t, S.small, S.e7 + .2, .3), t);
  drawNote('A LIMIT SWITCH DOES NOT REPLACE THE BRAKE OR OTHER', 1380, win(t, S.big - .1, S.e7 + .3, .3));
  drawNote('REQUIRED SAFETY PROTECTIONS. ARRANGEMENTS VARY BY DESIGN.', 1412, win(t, S.big - .1, S.e7 + .3, .3));
  for (const Ls of LISTS) drawList(Ls, t);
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
  const E_ = window.EV, up = (a, b) => E_.push({ t: a, t1: b, type: 'motor', kind: 'hoist' });
  for (const C of CARDS) E_.push({ t: C.t0, type: 'card' });
  up(.3, S.e0 - .1);                                                                            // hook rises
  E_.push({ t: S.hook, type: 'tick' }, { t: S.e1 + .1, type: 'whoosh' });
  E_.push({ t: S.p2 + .5, type: 'tick' }, { t: S.p3 + .3, type: 'tick' }, { t: S.moving, type: 'tick' }, { t: S.predet, type: 'tick' });
  up(S.p3 - .2, S.position);                                                                    // rises to the trip position
  up(UP0 - 1.8, UP0); up(UP0 + .1, UP1 - .5);                                                    // lowers, rises again and is stopped
  E_.push({ t: S.upper, type: 'tick' }, { t: S.reaches4 + .05, type: 'clack' }, { t: S.height, type: 'tick' });
  E_.push({ t: S.p5 - .1, type: 'whoosh' }, { t: S.travel, type: 'tick' }, { t: TA, t1: S.activated + 1.5, type: 'motor', kind: 'ct' });
  E_.push({ t: S.activated + .05, type: 'clack' }, { t: S.sends, type: 'tick' }, { t: S.system, type: 'tick' }, { t: S.stop6, type: 'tick' });
  E_.push({ t: S.p7 - .2, type: 'whoosh' }, { t: S.big, type: 'tick' });
  E_.push({ t: 0, type: 'music', a: S.p2, b: S.p4, end: S.brand });
}
*/
/* old episode-16 render, unused
window.render = t => {
  const hy = HY(t), hx = TX(t), bz = BZ(t), dx = hx + .15;
  const hon = heroOn(t), ex = EXC(t), th = THT(t) + WOB(t), ang = t * 2.4;
  floor.visible = false; chook.g.visible = coil.g.visible = false; chRoot.visible = false;
  // ----- crane: bridge travels (z), trolley crosses (x), hook lifts; wheels and drive markers turn with the travel -----
  dg.g.position.z = bz; ropes.g.position.z = bz;
  dgT.g.position.set(dx, 0, bz); gbx.g.position.set(dx, 0, bz); mot.g.position.set(dx, 0, bz);
  pend.position.set(hx, hy, bz);
  for (const w of TW) w.g.rotation.x = bz / WR;
  for (const d of DRV) d.spin.rotation.z = bz / WR * 4;
  const ah = hy * 2 / .31;                                                           // both rope ends wind on the drum: 2 x hook travel / drum radius
  dgDrum.rotation.x = ah; gbxSp.rotation.x = ah; motSp.rotation.x = 8 * ah;           // motor shaft turns faster than the drum (illustrative)
  for (const sh of dgSh) sh.rotation.z = hy / CRP * .5;
  const dB = DRUMY - .3, sy = hy + CSY;
  { const p = Path(0);
    p.to(hx - 3 * CRP, dB).to(hx - 3 * CRP, sy).arc(hx - CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx - CRP, EQY)
     .arc(hx, EQY, CRP, Math.PI, 0).to(hx + CRP, sy).arc(hx + CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx + 3 * CRP, dB);
    setRope(craneRope, p.pts); }
  flowsEnd();
  // ----- hero gear coupling -----
  hero.visible = hon;
  cpRot.rotation.order = 'YZX'; cpRot.rotation.set(0, RYY(t), RZ(t));
  cpPose(ex, th * Math.PI / 180, ang + 6);
  alpha('cpSlvA', SEE(t)); alpha('cpSlvB', SEE(t));
  hero.updateMatrixWorld(true);
  // ----- highlights (a part glows on the word that names it) -----
  const pulse = .75 + .25 * Math.sin(t * 6);
  const mx = (...p) => Math.max(...p);
  const HI = {};
  HI.mot = HI.cbrake = mx(win(t, S.power - .1, S.gearbox - .05, .25) * .6, win(t, S.hoisting - .1, S.travelling - .1, .25) * .5, win(t, TRANS - .2, S.movements, .25) * .5);
  HI.gbx = mx(win(t, S.gearbox - .1, S.rotating0 - .1, .25) * .6, win(t, S.hoisting - .1, S.travelling - .1, .25) * .5, win(t, TRANS - .2, S.movements, .25) * .5);
  HI.drum = mx(win(t, S.rotating0 - .1, S.e0 + .5, .25) * .7, win(t, S.hoisting - .1, S.travelling - .1, .25) * .5);
  HI.ltMotor = HI.ltGear = mx(win(t, S.travelling - .1, S.p8 - .1, .3) * .6, win(t, TRANS - .2, S.movements, .25) * .5);
  HI.wheels = win(t, S.travelling + .2, S.p8 - .1, .3) * .5;
  const gl0 = win(t, S.gear2 + .2, S.e2 + .2, .25) * .45;
  const sleeveHi = mx(gl0, win(t, S.e2 + .5, S.p3 + .5, .25) * .6, win(t, S.p5 - .05, S.e5 + .3, .25) * .5);
  const hubHi = mx(gl0, win(t, S.p3 + .4, S.shafts - .05, .25) * .6, win(t, S.teeth - .1, S.power4 - .2, .25) * .5);
  const shHi = mx(gl0, win(t, S.shafts - .05, S.transmit - .1, .25) * .6);
  HI.cpSlvA = HI.cpSlvB = sleeveHi; HI.cpHubA = HI.cpHubB = hubHi; HI.cpShA = HI.cpShB = shHi;
  HI.cpSlvTA = HI.cpSlvTB = win(t, S.teeth - .1, S.power4 - .2, .25) * .5;
  for (const id of Object.keys(REG)) look(id, (HI[id] || 0) * pulse * .65, 0);
  // camera + light rig
  const c = Q.get('cam') ? Q.get('cam').split(',').map(Number) : (hon ? CAMH(t) : CAM(t)), f = c[6];
  if (Math.abs(camera.fov - (c[7] || 38)) > 1e-4) { camera.fov = c[7] || 38; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V(c[3], c[4], c[5]);
  const fwd = tgt.clone().sub(camera.position).setY(0).normalize(), side = V(-fwd.z, 0, fwd.x);
  key.position.copy(tgt).addScaledVector(fwd, -18).addScaledVector(side, -12).add(V(0, 30, 0)); key.target.position.copy(tgt).setY(Math.min(tgt.y, 6));
  rim.position.copy(tgt).addScaledVector(fwd, 24).addScaledVector(side, 8).add(V(0, 10, 0)); rim.target.position.copy(tgt);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  post.composer.render();
  // ----- overlay -----
  texts = [];
  cx.clearRect(0, 0, W, H);
  { const da = dipA(t); if (da > .01) { cx.save(); cx.globalAlpha = Math.min(1, da * 1.2); cx.fillStyle = '#0b0c0e'; cx.fillRect(0, 0, W, H); cx.restore(); } }
  { const lines = ['ILLUSTRATIVE MODEL']; if (hon && th > .5) lines.push('MISALIGNMENT EXAGGERATED');
    cx.save(); cx.font = '500 20px JBMono'; cx.fillStyle = 'rgba(241,239,233,.42)'; cx.textAlign = 'right';
    lines.forEach((s, i) => cx.fillText(s, W - 64, 108 + i * 28)); cx.restore();
    texts.push({ id: 'note', text: lines.join(' '), x0: W - 400, y0: 88, x1: W - 64, y1: 144, pass: true }); }
  const tag = (txt, v, below, ...w) => drawTag(txt, v, mx(...w.map(([a, b]) => win(t, a, b, .25))), below);
  const LP = (o, x, y, z) => o.localToWorld(V0(x, y, z));
  // hook: motor, gearbox, rotating shaft
  tag('MOTOR', V(dx + 1.18, DRUMY + .55, bz), false, [S.power - .1, S.gearbox - .05]);
  tag('GEARBOX', V(dx + .66, DRUMY + .42, bz), false, [S.gearbox - .1, S.rotating0 - .1]);
  tag('ROTATING SHAFT', V(dx - .15, DRUMY + .36, bz), false, [S.rotating0 - .1, S.e0 + .6]);
  // coupling
  tag('GEAR COUPLING', LP(cpRot, 0, .75, 0), false, [S.gear2 + .1, S.e2 + .45]);
  tag('OUTER SLEEVE', LP(cp.slG[0], -1.0, .5, 0), false, [S.e2 + .5, S.p3 + .5]);
  tag('TOOTHED HUBS', LP(cp.pv[1], .45, .32, 0), false, [S.p3 + .4, S.shafts - .05]);
  tag('DRIVING SHAFT', LP(cp.pv[0], -1.7, .15, 0), false, [S.shafts - .05, S.transmit - .1]);
  tag('DRIVEN SHAFT', LP(cp.pv[1], 1.7, .15, 0), true, [S.shafts - .05, S.transmit - .1]);
  { const a = win(t, S.transmit - .05, S.e3 + .5, .25);
    drawSpinO(cp.pv[0], -1.35, .3, a, t * 2.4, 1); drawSpinO(cp.pv[1], 1.35, .3, a, t * 2.4, 1);
    tag('TORQUE', LP(cpRot, 0, .95, 0), false, [S.torque - .1, S.e3 + .5]); }
  tag('GEAR TEETH', LP(cpRot, 0, .5, 0), false, [S.teeth - .1, S.transfer - .1]);
  { const a = win(t, S.transfer - .05, S.e4 + .8, .3);
    drawAxis(LP(cpRot, -1.35, -.62, 0), LP(cpRot, 1.35, -.62, 0), 'ROTATIONAL POWER', a, false, 12, [0, 62]); }
  tag('TEETH MESH INSIDE', LP(cpRot, 0, .55, 0), false, [S.interesting - .1, S.e5 + .4]);
  { const a = win(t, S.small - .1, S.e6 + .35, .3);
    drawCenter(cp.pv[0], -2.3, .9, a * .9); drawCenter(cp.pv[1], 2.3, -.9, a * .9);
    tag('SMALL MISALIGNMENT', LP(cpRot, 0, .95, 0), false, [S.misalign - .15, S.whilew - .1]);
    const b = win(t, S.whilew - .05, S.e6 + .35, .3);
    drawSpinO(cp.pv[0], -1.35, .3, b, t * 2.4, 1); drawSpinO(cp.pv[1], 1.35, .3, b, t * 2.4, 1);
    tag('STILL TRANSMITTING TORQUE', LP(cpRot, 0, .95, 0), false, [S.whilew - .05, S.e6 + .35]); }
  // crane mechanisms: hoisting and travelling
  tag('HOISTING', V(dx + .5, DRUMY + .75, bz), false, [S.hoisting - .1, S.travelling - .1]);
  tag('TRAVELLING', V(7.55, 6.4, .86 + bz), false, [S.travelling - .1, S.p8 - .1]);
  // payoff
  tag('POWER TRANSMISSION', V(dx + .5, DRUMY + .75, bz), false, [TRANS - .3, S.movements - .1]);
  tag('CRANE MOVEMENTS', V(-5.2, GTOP + .1, GZ + bz), false, [S.movements - .1, S.work + .9]);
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
  E_.push({ t: S.a0, t1: S.e0 - .1, type: 'motor', kind: 'hoist' });                           // hook: the load is lifted
  E_.push({ t: S.power - .2, type: 'whoosh' }, { t: S.power, type: 'tick' }, { t: S.gearbox, type: 'tick' }, { t: S.rotating0, type: 'tick' });
  E_.push({ t: S.e1 + .1, type: 'whoosh' }, { t: CUTS[0], type: 'whoosh' }, { t: S.gear2 + .1, type: 'tick' });   // zoom in, cut to the coupling
  E_.push({ t: CUTS[0] + .2, t1: S.e6 + .4, type: 'gear' });                                     // coupling turning
  E_.push({ t: S.e2 + .1, type: 'explode' }, { t: S.e2 + .55, type: 'tick' }, { t: S.p3 + .45, type: 'tick' }, { t: S.shafts, type: 'tick' }, { t: S.torque, type: 'tick' });
  E_.push({ t: S.p4 + .15, type: 'close' }, { t: S.p4 + 1.3, type: 'clank' }, { t: S.teeth, type: 'tick' }, { t: S.transfer, type: 'tick' });
  E_.push({ t: S.interesting - .1, type: 'whoosh' }, { t: S.small, type: 'tick' }, { t: S.misalign, type: 'tick' }, { t: S.whilew, type: 'tick' });
  E_.push({ t: CUTS[1], type: 'whoosh' }, { t: S.hoisting, type: 'tick' }, { t: S.travelling, type: 'tick' });
  E_.push({ t: S.p7, t1: S.travelling + .6, type: 'motor', kind: 'hoist' });
  E_.push({ t: S.p8 - .1, type: 'whoosh' }, { t: S.p8 + .3, t1: S.p8 + 4.8, type: 'motor', kind: 'hoist' }, { t: S.p8 + .3, t1: S.p8 + 4.6, type: 'roll' });
  E_.push({ t: TRANS, type: 'tick' }, { t: S.movements, type: 'tick' });
  E_.push({ t: 0, type: 'music', a: S.p3, b: S.p7, end: S.brand });
}
*/
/* old episode-14 render
window.render = t => {
  const hy = HY(t), hc = HC(t), hx = TX0, dx = hx + .15;
  const mex = EXPM(t), gex = EXPG(t), cvr = CVR(t);
  floor.visible = false; chook.g.visible = coil.g.visible = false;
  // ----- wire rope hoist on the crane (motor and gearbox slide away from the drum while it is introduced) -----
  dg.g.position.z = 0;
  dgT.g.position.set(dx, 0, 0); gbx.g.position.set(dx + OFF_G * gex, 0, 0); mot.g.position.set(dx + OFF_M * mex, 0, 0);
  pend.position.set(hx, hy, 0);
  const ang = hy * 2 / .31;                                                          // both rope ends wind on the drum: 2 x hook travel / drum radius
  dgDrum.rotation.x = ang; gbxSp.rotation.x = ang; motSp.rotation.x = 8 * ang;       // motor shaft turns faster than the drum (illustrative)
  for (const sh of dgSh) sh.rotation.z = hy / CRP * .5;
  const dB = DRUMY - .3, sy = hy + CSY;
  { const p = Path(0);
    p.to(hx - 3 * CRP, dB).to(hx - 3 * CRP, sy).arc(hx - CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx - CRP, EQY)
     .arc(hx, EQY, CRP, Math.PI, 0).to(hx + CRP, sy).arc(hx + CSX, sy, CRP, Math.PI, 2 * Math.PI).to(hx + 3 * CRP, dB);
    setRope(craneRope, p.pts); }
  // ----- chain hoist (pops in at "chain?") -----
  const pop = CHPOP(t);
  chRoot.visible = pop > .002; chRoot.scale.setScalar(Math.max(pop, .002)); chRoot.position.set(CHX, BYB * (1 - pop), CHZ);
  chHook.g.position.set(-RSP, hc, 0);
  chSpr.g.rotation.z = -hc / RSP;                                                    // chain rising on the load side turns the pocket wheel clockwise (seen from the front)
  chainLinks(hc);
  chCover.g.position.z = .9 * cvr; alpha('chCover', 1 - .8 * cvr); chMot.g.position.x = 1.0 * cvr;
  // ----- highlights (a part glows on the word that names it) -----
  const pulse = .75 + .25 * Math.sin(t * 6);
  const mx = (...p) => Math.max(...p);
  const hiW = mx(win(t, S.wrh - .1, S.e3 + .4, .3) * .5, win(t, S.p7 - .1, S.eot - .1, .3) * .5);
  const hiC = mx(win(t, S.chn - .1, S.e5 + .4, .3) * .5, win(t, S.p8 - .1, S.compact - .1, .3) * .5);
  const HI = {};
  for (const id of WIRE_GLOW) HI[id] = hiW;
  for (const id of CH_GLOW) HI[id] = hiC;
  HI.ropes = mx(HI.ropes, win(t, S.wire0 - .1, S.chain0 - .15, .2) * .8, win(t, S.steel - .1, S.e4 + .3, .25));
  HI.drum = mx(HI.drum, win(t, S.rot - .1, S.e4 + .3, .25));
  HI.chChain = mx(HI.chChain, win(t, S.chain0 - .1, S.e0 + .8, .25) * .8, win(t, S.lchain - .1, S.lifting - .1, .25));
  HI.chSpr = mx(HI.chSpr, win(t, S.lifting - .1, S.e6 + .3, .25)); HI.chMot = mx(HI.chMot, win(t, S.lifting - .1, S.e6 + .3, .25));
  HI.chBody = mx(HI.chBody, win(t, S.compact - .1, S.workshops - .1, .25));
  HI.chCrate = win(t, S.lighter - .1, S.e8 + .2, .3) * .6;
  HI.load = mx(win(t, S.higher - .1, S.e7 + .5, .3) * .6);
  const dimW = clamp(win(t, S.next - .1, S.p7 - .2, .4) + win(t, S.p8 - .3, S.p9 - .1, .4)), dimC = clamp(win(t, S.first - .6, S.next - .1, .4) + win(t, S.p7 - .3, S.p8 - .1, .4));
  for (const id of Object.keys(REG)) look(id, (HI[id] || 0) * pulse * .65, WIRE_IDS.includes(id) ? dimW * .7 : CH_IDS.includes(id) ? dimC * .7 : 0);
  // camera + light rig
  const c = Q.get('cam') ? Q.get('cam').split(',').map(Number) : CAM(t), f = c[6];
  if (Math.abs(camera.fov - (c[7] || 38)) > 1e-4) { camera.fov = c[7] || 38; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V(c[3], c[4], c[5]);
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
  const tag = (txt, v, below, ...w) => drawTag(txt, v, mx(...w.map(([a, b]) => win(t, a, b, .25))), below);
  const pTrol = V(dx + .5, DRUMY + .75, 0), pDrum = V(dx - .15, DRUMY + .38, 0), pRope = V(hx - 3 * CRP, (dB + sy) / 2, .05);
  const pFall = V(CHX - RSP, (SYC + hc) / 2, CHZ), pBody = V(CHX, SYC + .5, CHZ), pCrate = V(CHX - RSP, hc - .6, CHZ);
  // hook: wire rope, then chain
  tag('WIRE ROPE', pRope, false, [S.wire0 - .1, S.chain0 - .15]);
  tag('CHAIN', pFall, false, [S.chain0 - .05, S.e0 + .9]);
  // compare
  tag('WIRE ROPE HOIST', pTrol, false, [S.cmp + .4, S.e2 + .3]);
  tag('CHAIN HOIST', pBody, false, [S.cmp + .8, S.e2 + .3]);
  // 1 wire rope hoist
  drawTitle('1', 'WIRE ROPE HOIST', win(t, S.first - .1, S.next - .1, .3));
  tag('STEEL WIRE ROPE', pRope, false, [S.steel - .1, S.rot - .1]);
  tag('ROTATING DRUM', pDrum, false, [S.rot - .1, S.lift - .1]);
  { const pa = V(hx + 1.7, hy - 1.2, 0);
    drawArrow(pa, -1, 150, 12, 'LIFT', win(t, S.lift - .15, S.lower, .12), 1);
    drawArrow(pa, 1, 150, 12, 'LOWER', win(t, S.lower - .05, S.e4 + .7, .15), 1); }
  // 2 chain hoist
  drawTitle('2', 'CHAIN HOIST', win(t, S.next - .1, S.p7 - .2, .3));
  tag('LOAD CHAIN', pFall, false, [S.lchain - .1, S.passes + .6]);
  tag('LIFTING MECHANISM', V(CHX, SYC + .5, CHZ + .3), false, [S.lifting - .1, S.e6 + .7]);
  // wire rope hoists: EOT cranes, longer heights, higher capacities
  tag('WIRE ROPE HOIST', pTrol, false, [S.p7 - .05, S.eot - .1]);
  tag('EOT CRANE', V(-5.2, GTOP + .1, GZ), false, [S.eot - .1, S.longer - .15]);
  drawDim(V(hx + 1.2, 0, .3), V(hx + 1.2, hy - .4, .3), 'HEIGHT', win(t, S.longer - .15, S.higher - .1, .25), 1);
  tag('HIGHER CAPACITIES', V(hx + .2, hy - LD + LTOP + .2, 0), false, [S.higher - .1, S.e7 + .9]);
  // chain hoists: compact, workshops, lighter-duty
  tag('CHAIN HOIST', pBody, false, [S.p8 - .05, S.compact - .1]);
  tag('COMPACT', pBody, false, [S.compact - .1, S.workshops - .15]);
  tag('WORKSHOP', V(CHX - 2.0, 1.4, CHZ - .2), false, [S.workshops - .1, S.lighter - .15]);
  tag('LIGHTER-DUTY LIFTING', pCrate, false, [S.lighter - .1, S.e8 + .8]);
  // both
  tag('WIRE ROPE HOIST', pTrol, false, [S.adv - .1, S.e9 + .5]);
  tag('CHAIN HOIST', pBody, false, [S.adv - .1, S.e9 + .5]);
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
  E_.push({ t: S.a0, t1: S.e0 - .1, type: 'motor', kind: 'hoist' });                           // hook: the load is lifted
  E_.push({ t: S.wire0 - .1, type: 'tick' }, { t: S.chain0 - .05, type: 'tick' });
  E_.push({ t: S.chain0 - .1, type: 'whoosh' });                                                // chain hoist appears
  E_.push({ t: S.cmp + .3, type: 'whoosh' }, { t: S.cmp + .4, type: 'tick' }, { t: S.cmp + .8, type: 'tick' });
  E_.push({ t: S.cmp + .4, t1: S.e2 + .2, type: 'motor', kind: 'hoist' });                     // both hooks move
  E_.push({ t: S.first + .1, type: 'whoosh' }, { t: S.hoist, type: 'whoosh' });                 // zoom in, parts slide apart
  E_.push({ t: S.steel, type: 'tick' }, { t: S.rot, type: 'tick' });
  E_.push({ t: S.rot, t1: S.e4 + .6, type: 'motor', kind: 'hoist' });                           // drum turns: hook up, then down
  E_.push({ t: S.next, type: 'whoosh' }, { t: S.next + .3, type: 'close' }, { t: S.chn, type: 'tick' });
  E_.push({ t: S.lchain, type: 'tick' }, { t: S.lifting, type: 'tick' }, { t: S.lifting - .2, type: 'whoosh' });
  E_.push({ t: S.passes - .1, t1: S.e6, type: 'motor', kind: 'hoist' });                        // chain feeds through the lifting mechanism
  E_.push({ t: S.p7 - .1, type: 'close' }, { t: S.p7 + .2, type: 'whoosh' });
  E_.push({ t: S.p7 + .2, t1: S.eot + .8, type: 'motor', kind: 'hoist' }, { t: S.longer - .2, t1: S.heights + .5, type: 'motor', kind: 'hoist' });
  E_.push({ t: S.eot, type: 'tick' }, { t: S.higher, type: 'tick' });
  E_.push({ t: S.p8 - .2, type: 'whoosh' }, { t: S.compact, type: 'tick' }, { t: S.workshops, type: 'tick' }, { t: S.lighter, type: 'tick' });
  E_.push({ t: S.p8 + .3, t1: S.compact + .9, type: 'motor', kind: 'hoist' }, { t: S.workshops + .8, t1: S.lighter + .9, type: 'motor', kind: 'hoist' });
  E_.push({ t: S.p9 - .1, type: 'whoosh' }, { t: S.adv, type: 'tick' });
  E_.push({ t: S.dep - .6, t1: S.e9, type: 'motor', kind: 'hoist' });
  E_.push({ t: 0, type: 'music', a: S.first, b: S.p7, end: S.brand });
}
*/
// ================= Episode 21: How Does a Crane Rope Drum Work? (V, V0, win, kf and the overlay helpers are defined above) =================

// ================= rope drum, drive and brake =================
// Local frame: drum centre at the origin, drum axis = x, rope falls hang in the plane z = RP (front of the drum).
// Two rope ends, one clamped at each end of the drum, wind towards the middle in mirrored (left / right hand) grooves,
// so the two take-off points move symmetrically and the hook rises vertically. n = turns on each half.
const RR = .021, RP = .31, ROUT = .308, RBOT = RP - RR, PITCH = .055, XC = .55, NMIN = 3.125, NMAX = 7.0, DMAX = 5.6, EQD = -.58;
const takeX = n => XC - n * PITCH;                                  // take-off distance from the drum's middle
const depthOf = n => DMAX - (n - NMIN) * Math.PI * RP;              // hook sheave axis below the drum axis: 4 falls, 2 rope ends
const turnsOf = d => NMIN + (DMAX - d) / (Math.PI * RP);

function drumGeo() {
  const NX = 460, NA = 144, X = .575, pos = [], col = [], idx = [];
  for (let i = 0; i <= NX; i++) {
    const x = -X + 2 * X * i / NX, s = (XC - Math.abs(x)) / PITCH;
    for (let j = 0; j <= NA; j++) {
      const a = j / NA * Math.PI * 2;
      let r = ROUT, c = 1;
      if (s > -.45 && s < NMAX + .45) {
        const u = s - (a - Math.PI / 2) / (Math.PI * 2), d = Math.abs(u - Math.round(u)) * PITCH, hw = .0235;
        if (d < hw) { const q = (d / hw) ** 2; r = RBOT + (ROUT - RBOT) * q; c = .3 + .7 * q; }
      }
      pos.push(x, r * Math.cos(a), r * Math.sin(a)); col.push(c, c, c);
    }
  }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) {
    const a = i * (NA + 1) + j, b = a + NA + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
}
const DGEO = drumGeo();
const CSEG = 336;
function coilGeo(sgn) {                                              // rope lying in one half's groove, from its clamp inwards
  const pts = [];
  for (let k = 0; k <= CSEG; k++) { const s = k / CSEG * NMAX, a = Math.PI / 2 + s * Math.PI * 2; pts.push(V(sgn * (XC - s * PITCH), RP * Math.cos(a), RP * Math.sin(a))); }
  // all segments are equal in length, so the draw range maps straight to turns
  return new THREE.TubeGeometry(new Poly(pts), CSEG, RR, 8, false);
}
const drumMat = new THREE.MeshPhysicalMaterial({ color: 0x7d8791, roughness: .42, metalness: .75, vertexColors: true, side: THREE.DoubleSide });
const blue = new THREE.MeshPhysicalMaterial({ color: 0x5f86ad, roughness: .4, metalness: .4, clearcoat: .3 });
const grey = new THREE.MeshPhysicalMaterial({ color: 0x8a9098, roughness: .45, metalness: .5 });

function makeHoist(pre, parent, framed) {
  const root = new THREE.Group(); parent.add(root);
  const P = id => part(pre + id, root);
  const dr = P('Drum'), coilP = P('Coil'), falls = P('Falls'), mo = P('Mot'), gb = P('Gbx'), br = P('Brk'), cl = P('Clamp'), fr = P('Frame');
  const spin = new THREE.Group(); root.add(spin);
  { const o = new THREE.Mesh(DGEO, dr.m(drumMat)); o.castShadow = o.receiveShadow = true; spin.add(o); }
  for (const sx of [-1, 1]) {
    cyl(.34, .04, dr.m(M.wheel), 'x', sx * .595, 0, 0, spin, 56);                        // end flanges
    cyl(.085, .03, dr.m(M.dark), 'x', sx * .628, 0, 0, spin, 24);
    box(.006, .2, .045, dr.m(M.orange), sx * .618, .21, 0, spin);                        // rotation marks on the flange faces
    box(.006, .2, .045, dr.m(M.orange), sx * .618, -.21, 0, spin);
  }
  const coils = [-1, 1].map(sgn => { const o = new THREE.Mesh(coilGeo(sgn), coilP.m(M.rope)); o.castShadow = o.receiveShadow = true; spin.add(o); return o; });
  for (const sgn of [-1, 1]) {                                                           // rope end clamps (bolted plates over the rope end)
    for (const s of [.04, .17]) {
      const g = new THREE.Group(); g.rotation.x = Math.PI / 2 + s * Math.PI * 2; spin.add(g);
      const x = sgn * (XC - s * PITCH);
      box(.06, .03, .085, cl.m(M.orange), x, RP + .028, 0, g);
      for (const dz of [-.028, .028]) cyl(.012, .022, cl.m(M.dark), 'y', x, RP + .05, dz, g, 6);
    }
  }
  const fallMesh = ropeMesh(falls, RR);
  const joints = [-1, 1].map(() => { const o = new THREE.Mesh(new THREE.SphereGeometry(RR * 1.02, 14, 10), falls.m(M.rope)); root.add(o); return o; });   // closes the take-off joint
  // axle and its outer bearing
  cyl(.06, .2, fr.m(M.drum), 'x', -.68, 0, 0, fr.g, 20);
  box(.09, .2, .2, fr.m(M.dark), -.72, 0, 0, fr.g);
  box(.09, .36, .09, fr.m(M.dark), -.72, -.24, -.06, fr.g);
  // gearbox
  box(.36, .66, .56, gb.m(grey), .83, .07, 0, gb.g);
  box(.38, .05, .58, gb.m(M.dark), .83, -.28, 0, gb.g);
  cyl(.13, .04, gb.m(M.drum), 'x', .635, 0, 0, gb.g, 32);
  cyl(.11, .05, gb.m(M.dark), 'z', .83, 0, .3, gb.g, 28);
  for (const x of [.69, .97]) for (const y of [-.2, .34]) cyl(.022, .03, gb.m(M.dark), 'z', x, y, .285, gb.g, 8);
  // motor, with the brake disc on its far shaft end
  cyl(.2, .56, mo.m(blue), 'x', 1.31, .22, 0, mo.g, 40);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; box(.46, .022, .026, mo.m(blue), 1.31, .22 + .205 * Math.cos(a), .205 * Math.sin(a), mo.g); }
  cyl(.21, .05, mo.m(M.dark), 'x', 1.035, .22, 0, mo.g, 40); cyl(.21, .05, mo.m(M.dark), 'x', 1.6, .22, 0, mo.g, 40);
  box(.18, .1, .16, mo.m(M.dark), 1.27, .47, 0, mo.g);
  const msp = new THREE.Group(); msp.position.set(1.7, .22, 0); root.add(msp);
  cyl(.055, .24, br.m(M.drum), 'x', 0, 0, 0, msp, 20);
  cyl(.235, .07, br.m(M.wheel), 'x', .08, 0, 0, msp, 48);
  cyl(.09, .09, br.m(M.dark), 'x', .09, 0, 0, msp, 24);
  for (const k of [0, 1]) { const b = box(.008, .4, .04, br.m(M.orange), .12, 0, 0, msp); b.rotation.x = k * Math.PI / 2; }
  const shoes = [1, -1].map(sy => {
    const g = new THREE.Group(); root.add(g);
    box(.12, .075, .22, br.m(M.orange), 1.78, .22 + sy * .275, 0, g);
    box(.14, .05, .24, br.m(M.dark), 1.78, .22 + sy * .335, 0, g);
    return g;
  });
  box(.08, .8, .07, br.m(M.dark), 1.78, .22, -.34, br.g);                                // caliper back bar
  for (const sy of [-1, 1]) box(.08, .05, .26, br.m(M.dark), 1.78, .22 + sy * .385, -.22, br.g);
  if (framed) {                                                                          // equaliser sheave under the drum, hoist frame behind
    const eq = P('Eq'), g = new THREE.Group(); g.position.set(0, EQD, RP); eq.g.add(g);
    for (const sz of [-1, 1]) box(.1, .26, .018, eq.m(M.dark), 0, .1, sz * .065, g);
    sheave(eq, CR, CTH, g);
    box(.1, .05, .7, eq.m(M.dark), 0, EQD + .22, -.03, eq.g);
    box(.1, .14, .05, eq.m(M.dark), 0, EQD + .18, -.36, eq.g);
    box(2.75, .18, .16, fr.m(M.yellow), .55, -.44, -.42, fr.g);
    for (const x of [-.72, .83]) box(.12, .08, .46, fr.m(M.yellow), x, -.39, -.2, fr.g);
    box(.62, .06, .5, fr.m(M.dark), 1.32, -.04, -.1, fr.g);
    box(.1, .34, .4, fr.m(M.dark), 1.32, -.23, -.14, fr.g);
    for (const x of [-.55, 1.6]) cyl(.11, .1, fr.m(M.wheel), 'z', x, -.6, -.42, fr.g, 32);
  }
  const H = { root };
  H.pose = (n, gap) => {
    spin.rotation.x = -n * Math.PI * 2;                                                  // winding on: the front face of the drum moves up
    msp.rotation.x = -n * Math.PI * 2 * 6;                                               // the motor turns faster than the drum (illustrative)
    for (const o of coils) o.geometry.setDrawRange(0, Math.ceil(CSEG * clamp(n / NMAX) - 1e-6) * 48);
    shoes[0].position.y = gap; shoes[1].position.y = -gap;
    const d = depthOf(n), xt = takeX(n);
    const p = Path(RP).to(-xt, 0).to(-3 * CRP, -d).arc(-CSX, -d, CRP, Math.PI, 2 * Math.PI).to(-CRP, EQD)
      .arc(0, EQD, CRP, Math.PI, 0).to(CRP, -d).arc(CSX, -d, CRP, Math.PI, 2 * Math.PI).to(3 * CRP, -d).to(xt, 0);
    setRope(fallMesh, p.pts);
    joints.forEach((o, i) => o.position.set((i ? 1 : -1) * xt, 0, RP));
  };
  return H;
}

// crane instance (on the trolley): replaces the older drum, gearbox and motor; the trolley's own equaliser is moved to the rope plane
drumP.g.visible = gbx.g.visible = mot.g.visible = false; craneRope.visible = false;
const cH = makeHoist('c_', scene, false);
eqP.g.position.z = RP; dgEqG.position.y = DRUMY + EQD;

// hero instance (same hoist, built away from the crane, shown only in its shots), with its own hook block, slings, load and floor
const HRB = 12, HRZ = -60;
const hero = new THREE.Group(); scene.add(hero); hero.position.set(0, HRB, HRZ);
const hH = makeHoist('h_', hero, true);
{ // floor under the hero hoist: the load rests just above it at the lowest hook position
  const tx = canvasTex(1024, 1024, (g) => {
    g.fillStyle = '#3c3f44'; g.fillRect(0, 0, 1024, 1024);
    const R = mulberry(11); for (let i = 0; i < 9000; i++) { const v = 55 + R() * 35 | 0; g.fillStyle = `rgba(${v},${v + 2},${v + 5},.4)`; g.fillRect(R() * 1024, R() * 1024, 3, 3); }
    g.strokeStyle = '#d9a21e'; g.lineWidth = 9; g.strokeRect(332, 420, 360, 190);
    const f = g.createRadialGradient(512, 512, 200, 512, 512, 512); f.addColorStop(0, 'rgba(14,15,17,0)'); f.addColorStop(1, 'rgba(14,15,17,1)'); g.fillStyle = f; g.fillRect(0, 0, 1024, 1024);
  });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .9, metalness: 0 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, -DMAX - CSY - LD - .005, RP); fl.receiveShadow = true; hero.add(fl);
}

/* episode-21 motion and render, unused
const CUT0 = S.p3 - .12, CUT1 = S.p10 - .14;                        // crane -> close-ups -> crane
const heroOn = t => t >= CUT0 && t < CUT1;
const dipA = t => Math.max(0, ...[CUT0, CUT1].map(c => 1 - Math.abs(t - c) / .2));
// turns on each half of the hero drum
const NH = kf([[0, 3.7], [S.p4, 3.7], [S.p5 - .1, 4.2], [S.p5 + .25, 4.2], [S.e5 + .45, NMAX], [S.p6 + .35, NMAX], [S.e6 + .55, NMIN],
  [S.p7 + .15, NMIN], [S.p7 + 2.6, 5.3], [S.p7 + 2.9, 5.3], [S.p8 - .1, NMIN], [S.e8 - .25, NMIN], [S.stops + .4, 5.0], [DUR, 5.0]]);
// crane hook height (block origin)
const HY = kf([[0, HYL], [.4, HYL], [S.e0 + 1.2, 4.9], [S.p3, 4.9], [CUT1, 3.7], [S.p10, 3.7], [S.brand + .4, 5.5], [DUR, 5.5]]);
const HX = -2;

// cameras [px, py, pz, tx, ty, tz, fov]
const WIDE = [17, 21, 27, -.5, 4.6, 0, 52], TRO = [-4.9, 11.3, 6.4, -1.85, 7.95, .1, 40];
const CAM = track([
  [0, WIDE],
  [S.e0, [12.5, 16, 21, -1.2, 5.4, 0, 52]],
  [S.welcome + 1.2, [14, 18, 27, -1, 7.6, 0, 52]],                  // title card above the crane
  [S.e1 - .5, [13.5, 17.5, 26, -1, 7.5, 0, 52]],
  [S.p2 + .55, TRO],                                                // in on the hoist on the trolley
  [CUT0, [-4.6, 11.0, 6.0, -1.85, 8.0, .1, 40]],
  [CUT1, [13, 15, 23, -1, 5.6, 0, 52]],                             // payoff: the complete crane
  [S.brand - .35, [13.5, 14.5, 23.5, -.5, 6.2, 0, 52]],
  [S.brand + .9, [21, 16, 29, 1.0, 11.0, 0, 52]],                   // crane sits low in frame under the end card
  [DUR, [21.4, 16.2, 29.6, 1.0, 11.1, 0, 52]],
]);
// close-up cameras, relative to the drum centre
const DRUMC = [-3.0, 1.3, 5.6, .05, -.5, .1, 38], GRV = [-.9, .95, 4.0, 0, -.2, .2, 38], FULL = [-3.5, .2, 17.5, .2, -3.4, 0, 38];
const CAMH0 = track([
  [CUT0, [-2.7, 1.4, 6.6, .3, -.3, .1, 38]],
  [S.inside - .1, [-2.5, 1.45, 7.0, .35, -.35, .1, 38]],
  [S.stores, [-2.0, 1.9, 8.4, .5, -.55, 0, 38]],                    // the hoist around the drum
  [S.e3 + .1, [-2.0, 1.9, 8.4, .5, -.55, 0, 38]],
  [S.motor4 + .15, [3.3, 1.8, 7.9, .55, -.4, 0, 38]],               // motor and gearbox side
  [S.e4, [3.1, 1.8, 7.9, .52, -.4, 0, 38]],
  [S.p5 + .55, DRUMC],
  [S.winds + .5, DRUMC],
  [S.hook5 + .1, [-3.4, .5, 11.8, .1, -2.0, 0, 38]],                // rope winds on, the hook rises
  [S.e5 + .3, [-3.4, .5, 11.8, .1, -2.0, 0, 38]],
  [S.p6 + .6, DRUMC],
  [S.pays + .2, DRUMC],
  [S.lowering + .45, [-3.4, -.3, 14.5, .1, -3.6, 0, 38]],           // follow the hook down
  [S.e6 + .25, [-2.4, -4.6, 7.6, .0, -6.3, .3, 38]],                // close on the hook at its lowest point
  [S.p7 - .25, [-2.4, -4.6, 7.6, .0, -6.3, .3, 38]],
  [S.p7 + .65, GRV],                                                // the grooves
  [S.e7 + .1, [-.6, 1.0, 3.9, 0, -.2, .2, 38]],
  [S.p8 + .5, [-1.55, 1.15, 3.0, -.3, -.1, .2, 38]],                // turns left on the drum
  [S.end8 - .5, [-1.55, 1.15, 3.0, -.3, -.1, .2, 38]],
  [S.end8 + .4, [-1.3, 1.05, 2.3, -.42, .02, .2, 38]],              // the clamped rope end
  [S.e8, [-1.3, 1.05, 2.3, -.42, .02, .2, 38]],
  [S.p9 + .35, [3.9, 1.0, 3.9, 1.6, 0, 0, 38]],                     // the brake
  [S.holds + .25, [3.9, 1.0, 3.9, 1.6, 0, 0, 38]],
  [S.drum9 + .35, FULL],                                            // the full hoist holding the load
  [CUT1, [-3.3, .2, 17.0, .2, -3.4, 0, 38]],
]);

function drawPill(txt, a, y = 196) {
  if (a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.font = '800 38px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '2px';
  const tw = cx.measureText(txt).width, w = tw + 72, h = 74, x = W / 2 - w / 2;
  cx.fillStyle = 'rgba(12,13,15,.82)'; cx.beginPath(); cx.roundRect(x, y, w, h, 37); cx.fill(); cx.strokeStyle = ACC; cx.lineWidth = 3; cx.stroke();
  cx.fillStyle = INK; cx.textAlign = 'center'; cx.fillText(txt, W / 2, y + 51); cx.restore();
  texts.push({ id: 'pill ' + txt, text: txt, x0: x, y0: y, x1: x + w, y1: y + h });
}

// ---------- render(t) ----------
window.DUR = DUR;
window.render = t => {
  const hon = heroOn(t);
  floor.visible = false; dg.g.position.z = 0; chRoot.visible = false; gH.visible = false; drv.visible = false; chook.g.visible = coil.g.visible = false;
  // ----- crane -----
  const hy = HY(t), dx = HX + .15, dC = DRUMY - (hy + CSY);
  dgT.g.position.set(dx, 0, 0); pend.position.set(HX, hy, RP);
  cH.root.position.set(HX, DRUMY, 0); cH.pose(turnsOf(dC), 0);
  for (const sh of dgSh) sh.rotation.z = hy / CRP * .5;
  // ----- hero hoist -----
  hero.visible = hon;
  const n = NH(t), d = depthOf(n), rate = (NH(t + .08) - NH(t - .08)) / .16;
  // brake: released while the motor runs, closed when it stops
  const gap = t < S.p9 - .2 ? .07 * clamp(Math.abs(rate) / .3) : .1 * (1 - ss(seg(t, S.stops + .42, S.brake9 + .35)));
  hH.pose(n, gap);
  hang.position.y = -d - CSY;
  for (const sh of hSheaves) sh.rotation.z = -d / CRP * .5;
  // ----- highlights (a part glows on the word that names it) -----
  const pulse = .75 + .25 * Math.sin(t * 6), mx = (...p) => Math.max(...p);
  const HI = {};
  HI.c_Drum = mx(win(t, S.p2 - .1, CUT0 + .3, .3) * .75, win(t, S.p10, S.brand, .3) * .5);
  HI.c_Coil = win(t, S.a0 + .3, S.e0 + .4, .3) * .3;
  HI.h_Drum = mx(win(t, S.cylinder - .15, S.inside, .25) * .65, win(t, S.drum4 - .15, S.e4 + .3, .2) * .6, win(t, S.grooves - .1, S.guide + .3, .25) * .35, win(t, S.drum9 - .1, S.load9 + .2, .2) * .5);
  HI.h_Coil = mx(win(t, S.wire3 - .15, S.e3 + .3, .25) * .5, win(t, S.turns8 - .15, S.end8 - .2, .25) * .55);
  HI.h_Falls = win(t, S.pays - .1, S.lowering, .2) * .5;
  HI.h_Mot = win(t, S.motor4 - .1, S.gearbox - .05, .2) * .55;
  HI.h_Gbx = win(t, S.gearbox - .1, S.drum4 - .05, .2) * .55;
  HI.h_Clamp = win(t, S.end8 - .2, S.e8 + .4, .25) * .6;
  HI.h_Brk = win(t, S.brake9 - .1, S.load9, .2) * .45;
  for (const id of Object.keys(REG)) look(id, (HI[id] || 0) * pulse * .65, 0);
  // ----- camera + light rig -----
  let c;
  if (Q.get('cam')) c = Q.get('cam').split(',').map(Number);
  else if (hon) { c = CAMH0(t).slice(); c[1] += HRB; c[4] += HRB; c[2] += HRZ; c[5] += HRZ; }
  else c = CAM(t);
  if (Math.abs(camera.fov - c[6]) > 1e-4) { camera.fov = c[6]; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V(c[3], c[4], c[5]);
  const fwd = tgt.clone().sub(camera.position).setY(0).normalize(), side = V(-fwd.z, 0, fwd.x);
  const ly = hon ? HRB : Math.min(tgt.y, 6);
  key.position.copy(tgt).addScaledVector(fwd, -18).addScaledVector(side, -12).add(V(0, 30, 0)); key.target.position.copy(tgt).setY(ly);
  rim.position.copy(tgt).addScaledVector(fwd, 24).addScaledVector(side, 8).add(V(0, 10, 0)); rim.target.position.copy(tgt);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  post.composer.render();
  // ----- overlay -----
  texts = [];
  cx.clearRect(0, 0, W, H);
  { const da = dipA(t); if (da > .01) { cx.save(); cx.globalAlpha = Math.min(1, da * 1.2); cx.fillStyle = '#0b0c0e'; cx.fillRect(0, 0, W, H); cx.restore(); } }
  { cx.save(); cx.font = '500 20px JBMono'; cx.fillStyle = 'rgba(241,239,233,.42)'; cx.textAlign = 'right';
    cx.fillText('ILLUSTRATIVE MODEL', W - 64, 108); cx.restore();
    texts.push({ id: 'note', text: 'ILLUSTRATIVE MODEL', x0: W - 400, y0: 88, x1: W - 64, y1: 116, pass: true }); }
  const tag = (txt, v, below, a, b) => drawTag(txt, v, win(t, a, b, .25), below);
  if (!hon) {
    const C = (x, y, z) => V(HX + x, DRUMY + y, z);
    tag('EOT CRANE', V(3.2, GTOP + .1, GZ), false, S.a0, S.wire0 - .1);
    tag('WHERE DOES THE WIRE ROPE GO?', V(HX, hy - LD - .2, RP), true, S.wire0 - .1, S.e0 + .5);
    tag('ROPE DRUM', C(-.2, .36, .1), false, S.p2 + .25, CUT0);
    tag('HOIST ON THE TROLLEY', C(.3, -.75, GZ + .15), true, S.p2 + .55, CUT0);
    tag('ROPE DRUM', C(0, .5, 0), false, S.rope10 - .2, S.brand - .3);
  } else {
    const L = (x, y, z = 0) => hero.localToWorld(V(x, y, z));
    // 3: the drum inside the hoist
    tag('ROPE DRUM', L(0, .34, .05), false, S.cylinder - .15, S.inside - .05);
    tag('HOIST', L(.75, .42, 0), false, S.hoist3 - .25, S.stores - .05);
    tag('STORED WIRE ROPE', L(-.38, .22, .23), false, S.stores, S.e3 + .35);
    // 4: motor and gearbox
    tag('MOTOR', L(1.3, .55, 0), false, S.motor4 - .05, S.e4 + .4);
    tag('GEARBOX', L(.83, -.32, .28), true, S.gearbox - .05, S.e4 + .4);
    tag('ROPE DRUM', L(-.2, .34, .1), false, S.drum4 - .1, S.e4 + .4);
    drawSpinO(hero, -.76, .48, win(t, S.turn4 - .1, S.e4 + .4, .2), -n * 6.283, -1);
    // 5: winding on
    drawPill('WINDING ON', win(t, S.p5 + .1, S.e5 + .45, .25));
    drawSpinO(hero, -.76, .48, win(t, S.p5 + .3, S.hook5 - .2, .2), -n * 6.283, -1);
    tag('ROPE WINDS INTO THE GROOVES', L(takeX(n), .2, .26), false, S.winds - .1, S.hook5 - .25);
    drawArrow(L(.75, -d + .1, RP), -1, 170, 14, 'HOOK UP', win(t, S.lifting - .1, S.e5 + .45, .2), 1);
    drawNote('TWO ROPE ENDS, MIRRORED GROOVES: THE HOOK RISES STRAIGHT', 318,win(t, S.hook5, S.e5 + .45, .25));
    // 6: paying out
    drawPill('PAYING OUT', win(t, S.p6 + .1, S.e6 + .5, .25));
    drawSpinO(hero, -.76, .48, win(t, S.p6 + .4, S.lowering, .2), -n * 6.283, 1);
    drawArrow(L(.75, -d + .3, RP), 1, 170, 14, 'LOAD DOWN', win(t, S.lowering - .1, S.e6 + .3, .2), 1);
    tag('HOOK AT ITS LOWEST', L(0, -d + .65, RP), false, S.e6 + .35, S.p7 - .15);
    // 7: grooves
    drawPill('LEFT-HAND + RIGHT-HAND GROOVES', win(t, S.p7 + .45, S.e7 + .35, .25));
    tag('SPIRAL GROOVES', L(-(takeX(n) - .07), .34, .08), false, S.grooves - .05, S.neatly - .1);
    tag('EACH TURN IN PLACE', L(takeX(n), .24, .2), false, S.neatly - .1, S.reduce7 - .1);
    tag('HELPS REDUCE ROPE WEAR', L(0, .34, .05), false, S.reduce7 - .1, S.e7 + .35);
    // 8: turns that stay on the drum, clamped end
    tag('TURNS STAY ON THE DRUM', L(-.47, .25, .18), false, S.turns8 - .1, S.end8 - .15);
    tag('ROPE END CLAMP', L(-.545, .18, .3), false, S.end8 - .1, S.e8 + .45);
    drawNote('THE TURNS TAKE UP MOST OF THE PULL BEFORE THE CLAMP', 1380, win(t, S.never - .1, S.e8 + .45, .25));
    drawNote('NUMBER OF TURNS DEPENDS ON THE DESIGN', 1414, win(t, S.turns8, S.e8 + .45, .25));
    // 9: brake
    drawPill(t < S.stops + .4 ? 'MOTOR RUNNING' : 'MOTOR STOPPED', win(t, S.p9 + .1, S.holds + .45, .2));
    tag('BRAKE', L(1.78, .62, 0), false, S.brake9 - .1, S.holds + .2);
    tag('MOTOR', L(1.25, -.02, .2), true, S.p9 + .35, S.holds + .2);
    tag('BRAKE HOLDS THE DRUM', L(1.75, .65, 0), false, S.drum9 + .15, CUT1 + .2);
    tag('LOAD HELD', L(0, -d - CSY - LD + LTOP + .05, RP + .2), true, S.drum9 + .35, CUT1 + .2);
    drawNote('ONE BRAKE TYPE SHOWN; DESIGNS VARY', 1400, win(t, S.brake9, S.holds + .45, .25));
  }
  // end card: the company logo, large, above the name
  { const a = win(t, S.brand - .05, DUR + 1, .5); if (a > 0) {
    const lw = 250, lh = lw * LOGO.height / LOGO.width, y = 560 - lh;
    cx.save(); cx.globalAlpha = a; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 24; cx.drawImage(LOGO, W / 2 - lw / 2, y, lw, lh); cx.restore();
    texts.push({ id: 'endlogo', text: 'logo', x0: W / 2 - lw / 2, y0: y, x1: W / 2 + lw / 2, y1: y + lh }); } }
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
  const E_ = window.EV, run = (a, b, kind = 'hoist') => E_.push({ t: a, t1: b, type: 'motor', kind });
  const tick = (...ts) => ts.forEach(x => E_.push({ t: x, type: 'tick' }));
  for (const C of CARDS) E_.push({ t: C.t0, type: 'card' });
  run(.4, S.e0 + 1.0);                                                                          // hook: the load is lifted
  E_.push({ t: S.e1 - .3, type: 'whoosh' }); tick(S.p2 + .25);
  E_.push({ t: CUT0, type: 'whoosh' }); tick(S.cylinder, S.hoist3, S.stores);
  tick(S.motor4, S.gearbox); run(S.p4, S.p5 - .1, 'motor'); E_.push({ t: S.p4, t1: S.p5 - .1, type: 'gear' });
  run(S.p5 + .25, S.e5 + .45); tick(S.winds);
  run(S.p6 + .35, S.e6 + .55); tick(S.e6 + .6);
  E_.push({ t: S.p7 - .1, type: 'whoosh' }); run(S.p7 + .15, S.p7 + 2.6); run(S.p7 + 2.9, S.p8 - .1); tick(S.grooves, S.neatly, S.reduce7);
  tick(S.turns8, S.end8);
  run(S.e8 - .25, S.stops + .4);
  E_.push({ t: S.p9, type: 'whoosh' }, { t: S.brake9 + .3, type: 'clank' }); tick(S.drum9 + .2);
  E_.push({ t: CUT1, type: 'whoosh' }); run(S.p10 + .1, S.brand + .3);
  E_.push({ t: 0, type: 'music', a: S.p3, b: S.p8, end: S.brand });
}
const LOGO = new Image(); LOGO.src = 'brand/company-logo-transparent.png'; await LOGO.decode();
await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
*/
/* episode-22 scene, motion and render, unused
// ================= Episode 22: swivel hook =================
// A cut-away swivel hook block (top to bottom): nut, thrust bearing, crosshead, shank, hook. Nut, upper washer, shank, hook, slings and load
// turn together; lower washer, crosshead, side plates, sheaves and ropes do not.
const hex = (r, h, m, y, parent) => cyl(r, h, m, null, 0, y, 0, parent, 6);
load.g.children[0].visible = load.g.children[1].visible = false;   // timber bearers stay off the hanging load
function makeBlock(pre, parent, loadScale, loadY) {
  const root = new THREE.Group(); parent.add(root);
  const P = id => part(pre + id, root);
  const fr = P('Frame'), sh = P('Sheave'), xh = P('Cross'), front = P('Front'), br = P('Brg'), nut = P('Nut'), shank = P('Shank'), hk = P('Hook'), ld = P('Load');
  const turn = new THREE.Group(); root.add(turn);
  const cage = new THREE.Group(); root.add(cage);
  // sheaves (axis z) and their axle
  for (const sx of [-1, 1]) { const s = new THREE.Group(); s.position.set(sx * CSX, 0, 0); sh.g.add(s); sheave(sh, CR, CTH, s); }
  cyl(.028, 1.08, fr.m(M.drum), 'x', 0, 0, -.075, fr.g, 16);
  // side plates, back plate
  for (const sx of [-1, 1]) box(.06, .8, .36, fr.m(M.yellow), sx * .54, -.24, 0, fr.g);
  box(1.02, .8, .035, fr.m(M.dark), 0, -.24, -.18, fr.g);
  // front cover plate (lifted away for the cutaway)
  box(1.14, .84, .045, front.m(M.yellow), 0, -.24, .2, front.g);
  box(1.14, .13, .012, front.m(M.stripe), 0, -.58, .229, front.g);
  for (const sx of [-1, 1]) for (const y of [.11, -.44]) cyl(.028, .02, front.m(M.dark), 'z', sx * .5, y, .232, front.g, 8);
  // crosshead: the front of its middle is cut away so the shank shows inside it
  for (const sx of [-1, 1]) { box(.43, .15, .3, xh.m(M.steel), sx * .295, -.49, 0, xh.g); box(.012, .15, .3, xh.m(M.sect), sx * .08, -.49, 0, xh.g); }
  box(.16, .15, .08, xh.m(M.steel), 0, -.49, -.11, xh.g);
  // thrust bearing: lower washer (still), balls in a cage, upper washer (turns with the nut)
  const ring = (ri, ro, h, m, y, par) => {
    const pts = [[ri, -h / 2], [ro, -h / 2], [ro, h / 2], [ri, h / 2], [ri, -h / 2]].map(([r, v]) => new THREE.Vector2(r, v));
    const o = new THREE.Mesh(new THREE.LatheGeometry(pts, 56), m); o.position.y = y; o.castShadow = o.receiveShadow = true; par.add(o); return o;
  };
  ring(.078, .19, .028, br.m(M.roller), -.401, br.g);
  for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2; const o = new THREE.Mesh(new THREE.SphereGeometry(.031, 18, 12), br.m(M.roller)); o.position.set(.138 * Math.cos(a), -.358, .138 * Math.sin(a)); o.castShadow = true; cage.add(o); }
  ring(.128, .148, .014, br.m(M.orange), -.358, cage);
  ring(.066, .19, .028, br.m(M.roller), -.315, turn);
  box(.05, .022, .014, br.m(M.orange), 0, -.315, .19, turn);
  // nut on the upper washer, with a keeper plate
  hex(.145, .11, nut.m(M.drum), -.246, turn);
  box(.03, .09, .012, nut.m(M.orange), 0, -.246, .128, turn);
  box(.2, .022, .05, nut.m(M.dark), 0, -.182, 0, turn);
  // shank and hook
  cyl(.062, .72, shank.m(M.drum), null, 0, -.52, 0, turn, 32);
  cyl(.09, .1, hk.m(M.dark), null, 0, -.86, 0, turn, 32);
  const curve = new THREE.CatmullRomCurve3([[0, -.88], [.02, -.95], [.15, -1.04], [.18, -1.17], [.07, -1.28], [-.09, -1.27], [-.19, -1.17], [-.19, -1.05]].map(([x, y]) => V(x, y, 0)));
  const hm = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, .062, 16, false), hk.m(M.drum)); hm.castShadow = true; turn.add(hm);
  { const o = new THREE.Mesh(new THREE.SphereGeometry(.062, 16, 12), hk.m(M.drum)); o.position.set(-.19, -1.05, 0); turn.add(o); }
  { const o = cyl(.016, 1, hk.m(M.orange), null, 0, 0, 0, turn, 10); stretch(o, V(-.17, -1.04, 0), V(0, -.93, 0)); }   // safety latch
  // two slings and the steel bundle
  const top = loadY + LTOP * loadScale;
  for (const sx of [-1, 1]) { const o = cyl(.028, 1, ld.m(M.sling), null, 0, 0, 0, turn, 10); stretch(o, V(0, -1.23, 0), V(sx * 1.2 * loadScale, top, 0)); }
  const lg = load.g.clone(); lg.position.set(0, loadY, 0); lg.rotation.y = Math.PI / 2; lg.scale.setScalar(loadScale); turn.add(lg);
  return { root, turn, cage, front: front.g };
}

// hero: the hoist (drum above) and the cut-away block under it
const ND = 5.3, HD = depthOf(ND);
const blk = makeBlock('k_', hero, 1, -3.2); blk.root.position.set(0, -HD, RP);

// what-if view: rope parts wound around each other under a block that cannot swivel
const wif = new THREE.Group(); scene.add(wif); wif.position.set(0, 12, -100);
const wBlk = makeBlock('w_', wif, .5, -2.05); wBlk.root.position.y = -2.5;
const wTop = part('wTop', wif), wRopes = part('wRopes', wif);
box(1.5, .24, .5, wTop.m(M.dark), 0, .14, 0, wTop.g); cyl(.14, 1.2, wTop.m(M.drum), 'x', 0, -.04, 0, wTop.g);
const WX = [-3, -1, 1, 3].map(k => k * CRP);
const wMesh = WX.map(() => ropeMesh(wRopes, .034));
function whatIf(phi) {
  WX.forEach((x, i) => {
    const pts = [];
    for (let k = 0; k <= 90; k++) { const u = k / 90, a = phi * u; pts.push(V(x * Math.cos(a), lerp(-.1, -2.5, u), -x * Math.sin(a))); }
    setRope(wMesh[i], pts);
  });
  wBlk.root.rotation.y = phi;
}

// rotation-resistant rope, simplified: core, inner strand layer laid one way, outer strand layer laid the opposite way
const rr = new THREE.Group(); scene.add(rr); rr.position.set(0, 12, -140);
const rrCore = part('rrCore', rr), rrIn = part('rrIn', rr), rrOut = part('rrOut', rr);
const rrSpin = new THREE.Group(); rr.add(rrSpin);
function strand(P, mat, R, a0, k, rho, wr, ya, yb) {
  for (let j = 0; j < 7; j++) {
    const pts = [];
    for (let i = 0; i <= 80; i++) {
      const y = lerp(ya, yb, i / 80), a = a0 + k * y, pr = j ? rho : 0, q = j / 6 * Math.PI * 2 + 9 * y * Math.sign(k || 1);
      const rad = R + pr * Math.cos(q), tan = pr * Math.sin(q);
      pts.push(V(rad * Math.cos(a) - tan * Math.sin(a), y, -(rad * Math.sin(a) + tan * Math.cos(a))));
    }
    const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, wr, 7, false), P.m(mat)); o.castShadow = o.receiveShadow = true; rrSpin.add(o);
    for (const e of [pts[0], pts[80]]) { const c = new THREE.Mesh(new THREE.SphereGeometry(wr, 8, 6), P.m(M.roller)); c.position.copy(e); rrSpin.add(c); }
  }
}
const rrBlue = new THREE.MeshPhysicalMaterial({ color: 0x5f86ad, roughness: .35, metalness: .7 });
strand(rrCore, M.dark, 0, 0, 0, .07, .036, -1.75, 1.5);
for (let i = 0; i < 6; i++) strand(rrIn, rrBlue, .215, i / 6 * Math.PI * 2, -3.2, .062, .032, -1.25, 1.5);
for (let i = 0; i < 11; i++) strand(rrOut, M.rope, .425, i / 11 * Math.PI * 2, 2.1, .072, .037, -.25, 1.5);

// crane: hook, slings and load turn about the hook's vertical axis; block and ropes do not
const cTurn = new THREE.Group(); pend.add(cTurn);
for (const o of [...dgHook.g.children]) if (o.isMesh && (o.geometry.type === 'TorusGeometry' || o.geometry.type === 'SphereGeometry' || (o.geometry.type === 'CylinderGeometry' && Math.abs(o.position.y + .3) < .01))) cTurn.add(o);
cTurn.add(load.g, slingP.g);
const HX = -2, HY = 4.4;

// ================= motion (all times from the spoken words) =================
const C1 = S.why - .12, C2 = S.welcome - .18, C3 = S.inside + .5, C4 = S.p8 - .2, C5 = S.p9 - .2;
const shot = t => t < C1 ? 'crane' : t < C2 ? 'whatif' : t < C3 ? 'crane' : t < C4 ? 'hero' : t < C5 ? 'rope' : 'crane';
const dipA = t => Math.max(0, ...[C1, C2, C3, C4, C5].map(c => 1 - Math.abs(t - c) / .18));

// crane cameras [px, py, pz, tx, ty, tz, fov]
const BLOCK = [-.9, 5.3, 4.3, -2, 4.3, .3, 38];
const CAMA = track([[0, [2.2, 8.2, 16.5, -2, 4.9, 0, 50]], [C1, [1.4, 7.6, 15, -2, 4.8, 0, 50]]]);
const CAMB = track([
  [C2, [3, 13, 27, -1, 7.4, 0, 52]],                                // title card above the crane
  [S.e1 - .3, [2.6, 12, 25, -1.2, 7.2, 0, 52]],
  [S.p2 + .2, [1.2, 8, 14, -2, 5.0, .2, 48]],
  [C3, BLOCK],                                                      // zoom into the hook block
]);
const CAMF = track([
  [C5, [3.2, 9.5, 20, -1.4, 5.3, 0, 52]],
  [S.e9 + .2, [1.6, 8.0, 17, -1.8, 5.2, 0, 50]],
  [S.brand - .3, [2, 8.4, 18, -1.6, 5.6, 0, 50]],
  [S.brand + .9, [3.2, 12, 27, -1, 10.2, 0, 52]],                   // crane sits low in frame under the end card
  [DUR, [3.3, 12.2, 27.6, -1, 10.3, 0, 52]],
]);
// hero cameras, relative to the hook block's sheave axis
const CAMH = track([
  [C3, [-1.9, .7, 5.0, 0, -.5, 0, 38]],
  [S.p3 - .2, [-1.5, .55, 4.6, 0, -.52, 0, 38]],
  [S.not3 + .5, [-.9, .45, 4.2, 0, -.55, 0, 38]],
  [S.e3 + .1, [-.8, .45, 4.1, 0, -.55, 0, 38]],
  [S.thrust - .1, [-.55, .32, 2.75, 0, -.38, 0, 38]],               // close on nut and bearing
  [S.e4 + .3, [-.45, .3, 2.65, 0, -.38, 0, 38]],
  [S.carries, [-.7, .4, 3.5, 0, -.55, 0, 38]],
  [S.letting + .2, [-1.0, .75, 3.9, 0, -.62, 0, 38]],
  [S.p6 - .25, [-1.1, .8, 4.0, 0, -.62, 0, 38]],
  [S.load6 + .6, [-2.3, 1.1, 10.4, 0, -1.8, 0, 38]],                // load turns, block and ropes stay
  [S.e6 + .3, [-1.9, 1.0, 10.2, 0, -1.75, 0, 38]],
  [S.parts7, [-.9, 1.9, 10.2, 0, 1.5, 0, 38]],                     // rope parts between sheaves and drum
  [C4, [-.6, 1.9, 9.9, 0, 1.5, 0, 38]],
]);
const CAMW = track([[C1, [-1.6, -1.2, 12.6, 0, -2.2, 0, 38]], [C2, [1.0, -1.3, 12.0, 0, -2.2, 0, 38]]]);
const CAMR = track([[C4, [1.7, 1.1, 7.8, 0, -.18, 0, 38]], [C5, [1.1, .8, 7.4, 0, -.2, 0, 38]]]);

function drawPill(txt, a, y = 196, fill = 'rgba(12,13,15,.82)', edge = ACC) {
  if (a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.font = '800 38px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '2px';
  const tw = cx.measureText(txt).width, w = tw + 72, h = 74, x = W / 2 - w / 2;
  cx.fillStyle = fill; cx.beginPath(); cx.roundRect(x, y, w, h, 37); cx.fill(); cx.strokeStyle = edge; cx.lineWidth = 3; cx.stroke();
  cx.fillStyle = INK; cx.textAlign = 'center'; cx.fillText(txt, W / 2, y + 51); cx.restore();
  texts.push({ id: 'pill ' + txt, text: txt, x0: x, y0: y, x1: x + w, y1: y + h });
}
// rotation arrow about a vertical axis of obj, at height y, radius r
function drawSpinY(obj, y, r, a, ph) {
  if (a <= 0) return;
  const pts = [], n = 44, span = Math.PI * 1.4;
  for (let k = 0; k <= n; k++) { const q = ph + span * k / n; const p = project(obj.localToWorld(V(r * Math.cos(q), y, -r * Math.sin(q)))); if (!p.ok) return; pts.push(p); }
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = ACC; cx.fillStyle = ACC; cx.lineWidth = 9; cx.lineCap = 'round'; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  cx.beginPath(); pts.slice(0, -2).forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.stroke();
  const b = pts[n], q = pts[n - 3], dx = b.x - q.x, dy = b.y - q.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hd = 30;
  cx.beginPath(); cx.moveTo(b.x + ux * 6, b.y + uy * 6); cx.lineTo(b.x - ux * hd - uy * hd * .6, b.y - uy * hd + ux * hd * .6); cx.lineTo(b.x - ux * hd + uy * hd * .6, b.y - uy * hd - ux * hd * .6); cx.closePath(); cx.fill();
  cx.restore();
}

// ---------- render(t) ----------
window.DUR = DUR;
window.render = t => {
  const sh = shot(t);
  floor.visible = false; dg.g.position.z = 0; chRoot.visible = false; gH.visible = false; drv.visible = false; mH.visible = false; chook.g.visible = coil.g.visible = false;
  // ----- crane: the load slowly turns -----
  dgT.g.position.set(HX + .15, 0, 0); pend.position.set(HX, HY, RP);
  cTurn.rotation.y = .5 * t + .35;
  cH.root.position.set(HX, DRUMY, 0); cH.pose(turnsOf(DRUMY - (HY + CSY)), 0);
  // ----- hero hoist and block -----
  hero.visible = sh === 'hero';
  hH.pose(ND, 0);
  const th = .22 * (t - C3) + .35 * Math.sin((t - S.p3) * 3) * win(t, S.p3, S.e3 + .2, .4) + 3.2 * seg(t, S.letting - .2, S.p6) + 2.6 * ss(seg(t, S.p6, S.e6 + .4));
  blk.turn.rotation.y = th; blk.cage.rotation.y = th / 2;
  const cut = ss(seg(t, S.not3 - .35, S.not3 + .45));
  blk.front.position.set(0, -.15 * cut, 1.1 * cut); alpha('k_Front', 1 - cut); blk.front.visible = cut < .99;
  // ----- what-if and rope views -----
  wif.visible = sh === 'whatif';
  whatIf(Math.PI * 4 * ss(seg(t, C1 + .15, C2 - .55)));
  rr.visible = sh === 'rope'; rrSpin.rotation.y = .28 * (t - C4);
  // ----- highlights (a part glows on the word that names it) -----
  const pulse = .75 + .25 * Math.sin(t * 6), mx = (...p) => Math.max(...p);
  const HI = {};
  HI.k_Hook = win(t, S.hook3 - .1, S.rigidly, .2) * .45;
  HI.k_Cross = win(t, S.block3 - .15, S.e3 + .3, .2) * .4;
  HI.k_Brg = mx(win(t, S.thrust - .15, S.e4 + .4, .2), win(t, S.bearing5 - .1, S.weight5, .2) * .8) * .55;
  HI.k_Load = win(t, S.load5 - .1, S.letting - .1, .2) * .35;
  HI.h_Falls = win(t, S.p7 + .1, S.e7 + .4, .3) * 1.1;
  for (const id of Object.keys(REG)) look(id, (HI[id] || 0) * pulse, 0);
  // ----- camera + light rig -----
  let c;
  const off = (k, o) => { const v = k(t).slice(); for (let i = 0; i < 3; i++) { v[i] += o[i]; v[i + 3] += o[i]; } return v; };
  if (Q.get('cam')) c = Q.get('cam').split(',').map(Number);
  else if (sh === 'hero') c = off(CAMH, [0, HRB - HD, HRZ + RP]);
  else if (sh === 'whatif') c = off(CAMW, [0, 12, -100]);
  else if (sh === 'rope') c = off(CAMR, [0, 12, -140]);
  else c = (t < C1 ? CAMA : t < C3 ? CAMB : CAMF)(t);
  if (Math.abs(camera.fov - c[6]) > 1e-4) { camera.fov = c[6]; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V(c[3], c[4], c[5]);
  const fwd = tgt.clone().sub(camera.position).setY(0).normalize(), side = V(-fwd.z, 0, fwd.x);
  const ly = sh === 'crane' ? Math.min(tgt.y, 6) : tgt.y;
  key.position.copy(tgt).addScaledVector(fwd, -18).addScaledVector(side, -12).add(V(0, 30, 0)); key.target.position.copy(tgt).setY(ly);
  rim.position.copy(tgt).addScaledVector(fwd, 24).addScaledVector(side, 8).add(V(0, 10, 0)); rim.target.position.copy(tgt);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  post.composer.render();
  // ----- overlay -----
  texts = [];
  cx.clearRect(0, 0, W, H);
  { const da = dipA(t); if (da > .01) { cx.save(); cx.globalAlpha = Math.min(1, da * 1.2); cx.fillStyle = '#0b0c0e'; cx.fillRect(0, 0, W, H); cx.restore(); } }
  { cx.save(); cx.font = '500 20px JBMono'; cx.fillStyle = 'rgba(241,239,233,.42)'; cx.textAlign = 'right';
    cx.fillText('ILLUSTRATIVE MODEL', W - 64, 108); cx.restore();
    texts.push({ id: 'note', text: 'ILLUSTRATIVE MODEL', x0: W - 400, y0: 88, x1: W - 64, y1: 116, pass: true }); }
  const tag = (txt, v, below, a, b) => drawTag(txt, v, win(t, a, b, .2), below);
  if (sh === 'crane') {
    const spinA = Math.max(win(t, S.turn0 - .5, C1, .25), win(t, C5 + .2, S.brand - .2, .25));
    drawSpinY(pend, -LD + LTOP + .35, 1.25, spinA, cTurn.rotation.y);
    tag('HANGING LOAD', V(HX, HY - LD, RP + .3), true, S.a0 + .3, C1);
    tag('HOOK BLOCK', V(HX, HY + .5, RP), false, S.p2 + .5, C3 + .2);
    drawPill('ROPES STAY STRAIGHT', win(t, S.p9 + .2, S.brand - .2, .25));
    tag('LOAD TURNS', V(HX, HY - LD + .08, RP + .3), true, S.turning9 - .2, S.brand - .2);
  } else if (sh === 'whatif') {
    drawPill('✕  WHAT IF? THE PROBLEM', win(t, C1, C2, .2), 196, 'rgba(150,28,20,.92)', '#ff8a7d');
    drawNote('WHAT-IF VIEW: A BLOCK THAT TURNS WITH THE LOAD', 318, win(t, C1 + .1, C2, .2));
    tag('ROPE PARTS WIND TOGETHER', wif.localToWorld(V(.12, -1.25, 0)), false, S.twist - .2, C2);
  } else if (sh === 'hero') {
    const B = (x, y, z = 0) => blk.root.localToWorld(V(x, y, z));
    tag('HOOK BLOCK', B(0, .2, .2), false, C3 + .1, S.not3 - .2);
    // 3: not fixed
    tag('HOOK', B(.18, -1.17), true, S.hook3 - .1, S.e3 + .35);
    tag('SHANK', B(0, -.66, .07), false, S.fixed - .1, S.e3 + .35);
    drawPill('THE HOOK CAN SWIVEL', win(t, S.rigidly - .1, S.e3 + .35, .25));
    // 4: thrust bearing
    tag('NUT', B(-.13, -.21, .1), false, S.p4, S.e4 + .4);
    tag('THRUST BEARING', B(.16, -.41, .1), true, S.thrust - .1, S.e4 + .4);
    // 5: carries the weight, lets the hook turn
    drawArrow(B(.34, -.95), 1, 150, 14, 'WEIGHT', win(t, S.weight5 - .1, S.letting + .2, .2), 1);
    tag('BEARING CARRIES THE LOAD', B(0, -.45, .19), true, S.carries - .1, S.letting - .1);
    drawSpinY(blk.root, -.84, .36, win(t, S.letting - .1, S.p6 + .3, .2), th);
    tag('BLOCK STAYS STILL', B(-.54, .18, .1), false, S.letting, S.p6 - .1);
    drawNote('SOME HOOKS HAVE A SWIVEL LOCK; SOME SPECIAL HOOKS ARE FIXED', 1400, win(t, S.letting - .2, S.e5 + .4, .25));
    // 6: load rotates, block and ropes steady
    drawSpinY(blk.root, -2.1, 1.2, win(t, S.rotate - .3, S.e6 + .5, .25), th);
    tag('LOAD TURNS', B(0, -3.2, .3), true, S.rotate - .2, S.e6 + .5);
    tag('BLOCK STAYS STILL', B(-.54, .2, .1), false, S.block6 - .1, S.e6 + .5);
    tag('ROPES STAY STEADY', B(.3, 1.05), false, S.ropes6 - .1, S.e6 + .5);
    // 7: spaced rope parts
    drawPill('SPACED ROPE PARTS', win(t, S.p7, S.e7 + .4, .25));
    tag('ROPE DRUM', hero.localToWorld(V(-.55, -.3, .25)), true, S.parts7, C4 + .1);
    tag('SHEAVES IN HOOK BLOCK', B(0, .2, .1), false, S.parts7 + .3, C4 + .1);
    { const a = win(t, S.apart - .2, C4, .25); if (a > 0) {
      const p = project(B(-3 * CRP, 1.6)), q = project(B(3 * CRP, 1.6));
      cx.save(); cx.globalAlpha = a; cx.strokeStyle = INK; cx.fillStyle = INK; cx.lineWidth = 6; cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 8;
      cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); cx.stroke();
      for (const [e, s] of [[p, 1], [q, -1]]) { cx.beginPath(); cx.moveTo(e.x, e.y); cx.lineTo(e.x + s * 26, e.y - 15); cx.lineTo(e.x + s * 26, e.y + 15); cx.closePath(); cx.fill(); }
      cx.restore(); } }
    tag('WIDER SPACING RESISTS MORE', B(0, 1.45), true, S.helps, C4 + .1);
  } else {
    const R = (x, y, z = 0) => rr.localToWorld(V(x, y, z));
    drawPill('ROTATION-RESISTANT ROPE', win(t, S.special - .2, C5, .25));
    tag('OUTER STRANDS: ONE WAY', R(0, .75, .53), false, S.special, C5);
    tag('INNER STRANDS: OPPOSITE WAY', R(0, -.95, .3), true, S.rotres + .2, C5);
    drawNote('THE TWO TWISTING EFFECTS PARTLY CANCEL', 1370, win(t, S.wire8, C5, .25));
    drawNote('SIMPLIFIED CONSTRUCTION; ROPE TYPES VARY', 1410, win(t, S.special, C5, .25));
  }
  // end card: the company logo, large, above the name
  { const a = win(t, S.brand - .05, DUR + 1, .5); if (a > 0) {
    const lw = 250, lh = lw * LOGO.height / LOGO.width, y = 560 - lh;
    cx.save(); cx.globalAlpha = a; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 24; cx.drawImage(LOGO, W / 2 - lw / 2, y, lw, lh); cx.restore();
    texts.push({ id: 'endlogo', text: 'logo', x0: W / 2 - lw / 2, y0: y, x1: W / 2 + lw / 2, y1: y + lh }); } }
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
  const E_ = window.EV, run = (a, b, kind = 'hoist') => E_.push({ t: a, t1: b, type: 'motor', kind });
  const tick = (...ts) => ts.forEach(x => E_.push({ t: x, type: 'tick' }));
  for (const C of CARDS) E_.push({ t: C.t0, type: 'card' });
  run(.3, C1 - .2);
  E_.push({ t: C1, type: 'whoosh' }, { t: S.twist + .3, type: 'clank' }, { t: C2, type: 'whoosh' });
  E_.push({ t: S.p2 + .2, type: 'whoosh' }, { t: C3, type: 'whoosh' }, { t: S.not3 - .3, type: 'whoosh' });
  tick(S.hook3, S.fixed, S.p4, S.thrust, S.carries, S.letting, S.rotate, S.block6, S.ropes6, S.parts7, S.apart);
  E_.push({ t: C4, type: 'whoosh' }); tick(S.special, S.rotres + .2);
  E_.push({ t: C5, type: 'whoosh' }); tick(S.turning9);
  E_.push({ t: 0, type: 'music', a: S.p3, b: S.p6, end: S.brand });
}
*/
/* previous film (unload 10 tonnes), unused
// Illustrative model. The only figures shown are 10 t (the cargo) and 15 t (the example crane), both from the script.
hero.visible = false; load.g.visible = false; slingP.g.visible = false;
const paint = (c, rough = .5, metal = .2) => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: metal });
const wood = paint(0x7a5a3a, .85, 0), skin = paint(0xb98263, .8, 0), cloth = paint(0x34465c, .85, 0), vest = paint(0xe4702c, .7, 0), helmet = paint(0xe8e6df, .35, .1), boot = paint(0x1b1c1f, .7, .1);
const wagonRed = paint(0x8a3b2c, .6, .35), slingM = paint(0xe0641c, .7, .1);
const torus = (R, r, m, x, y, z, parent, arc = Math.PI * 2) => { const o = new THREE.Mesh(new THREE.TorusGeometry(R, r, 12, 40, arc), m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };

// ---------- layout (illustrative) ----------
const TKX = -3, STX = 3, STZ = -3.5;                  // track centre line, storage position
const DECK = 1.12, SUP = .36;                          // wagon deck top, support top
const CRW = 1.7, CRL = 2.4, CRH = 1.45, EYE = 1.53;    // crate width (x), length (z), height, lifting eye height
const SLH = 1.6, SAD = .72;                            // sling apex above the eyes, hook saddle below the hook block origin
const HANG = EYE + SLH + SAD;                          // hook block height minus load bottom, slings taut
const HY_ON = DECK + HANG, HY_TEST_LIFT = .45, HY_CARRY = 5.9, HY_SET = SUP + HANG;

// ---------- split the runway and bridge into groups that can be assembled ----------
const colG = new THREE.Group(), rwG = new THREE.Group();
for (const o of [...run.g.children]) { if (Math.abs(o.position.x) > 8) continue; (o.position.y < RY - .6 ? colG : rwG).add(o); }
run.g.add(colG, rwG);
const endG = new THREE.Group(), girG = new THREE.Group();
for (const o of [...dg.g.children]) { if (o.isGroup && o.children.length === 0) continue; if (o === stk.g || o === ctrl.g) continue; (Math.abs(o.position.x) > 5 ? endG : girG).add(o); }
dg.g.add(endG, girG);
const cap = part('cap', girG);                          // rated capacity plates on the girders
{ const tx = canvasTex(512, 240, (g, w, h) => { g.fillStyle = '#f1efe9'; g.fillRect(0, 0, w, h); g.strokeStyle = '#17181a'; g.lineWidth = 16; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#17181a'; g.font = '800 160px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('15 t', w / 2, h / 2 + 8); });
  const mt = cap.m(new THREE.MeshStandardMaterial({ map: tx, roughness: .6, polygonOffset: true, polygonOffsetFactor: -3 }));
  for (const sz of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .84), mt); p.position.set(3.4, (GBOT + GTOP) / 2, sz * (GZ + .262)); if (sz < 0) p.rotation.y = Math.PI; cap.g.add(p); }
}

// ---------- railway track ----------
const trk = part('track');
{ const m = trk.m;
  for (let z = -29.5; z <= 29.5; z += .7) box(2.3, .07, .26, m(wood), TKX, .035, z, trk.g);
  for (const sx of [-.75, .75]) { box(.1, .09, 60, m(M.rail), TKX + sx, .115, 0, trk.g); box(.18, .03, 60, m(M.steel), TKX + sx, .075, 0, trk.g); }
}
// ---------- flat wagon ----------
const wag = part('wagon'), wheelsW = [], WW = .36, RAILTOP = .16;
{ const m = wag.m, G = wag.g;
  box(2.6, .14, 7.2, m(wood), 0, DECK - .07, 0, G);
  for (const sx of [-1.27, 1.27]) box(.1, .3, 7.24, m(wagonRed), sx, DECK - .2, 0, G);
  for (const z of [-3.62, 3.62]) { box(2.64, .32, .12, m(wagonRed), 0, DECK - .2, z, G);
    for (const sx of [-.85, .85]) { cyl(.07, .26, m(M.dark), 'z', sx, DECK - .22, z + Math.sign(z) * .18, G); cyl(.17, .06, m(M.steel), 'z', sx, DECK - .22, z + Math.sign(z) * .33, G); }
    box(.14, .12, .34, m(M.dark), 0, DECK - .3, z + Math.sign(z) * .2, G); }
  for (const bz of [-2.3, 2.3]) {
    box(1.1, .14, 1.0, m(M.dark), 0, .72, bz, G);
    for (const sx of [-.94, .94]) box(.09, .26, 1.6, m(M.dark), sx, .55, bz, G);
    for (const dz of [-.55, .55]) {
      const a = new THREE.Group(); a.position.set(0, RAILTOP + WW, bz + dz); G.add(a); wheelsW.push(a);
      cyl(.06, 1.9, m(M.drum), 'x', 0, 0, 0, a, 16);
      for (const sx of [-.75, .75]) { cyl(WW, .12, m(M.wheel), 'x', sx, 0, 0, a, 40); cyl(WW + .06, .03, m(M.wheel), 'x', sx - Math.sign(sx) * .07, 0, 0, a, 40); box(.01, .4, .08, m(M.orange), sx + Math.sign(sx) * .064, 0, 0, a); }
    }
  }
}
// wheel chocks: wedges both sides of the wheels of each bogie
const chk = part('chock'), chocks = [];
{ const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.52, 0); sh.lineTo(.52, .07); sh.lineTo(.06, .3); sh.lineTo(0, .3); sh.closePath();   // tall face at local x = 0, against the wheel
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .26, bevelEnabled: false }); geo.translate(0, 0, -.13);
  const mt = chk.m(paint(0xf2b21a, .55, .2));
  for (const wz of [-2.85, -1.75, 1.75, 2.85]) for (const sx of [-.75, .75]) {
    const dir = (wz === -2.85 || wz === 1.75) ? -1 : 1;
    const o = new THREE.Mesh(geo, mt); o.castShadow = true; o.rotation.y = -dir * Math.PI / 2; o.position.set(TKX + sx, RAILTOP, wz + dir * .2); chk.g.add(o); chocks.push({ o, z: wz + dir * .2, dir });
  }
}
// ---------- the crate ----------
const crateP = part('crate'), crate = new THREE.Group(); crateP.g.add(crate);
const EYES = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => V0(a * .68, EYE, b * .98));
{ const m = crateP.m;
  const tx = canvasTex(512, 384, (g, w, h) => {
    for (let y = 0; y < h; y += 64) { g.fillStyle = y % 128 ? '#9c7848' : '#ae8957'; g.fillRect(0, y, w, 64); g.fillStyle = '#7d5f38'; g.fillRect(0, y, w, 3); }
    g.strokeStyle = '#6b4e2c'; g.lineWidth = 26; g.strokeRect(13, 13, w - 26, h - 26);
    g.fillStyle = '#17181a'; g.font = '800 170px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('10 t', w / 2, h / 2 + 8);
  });
  const face = m(new THREE.MeshStandardMaterial({ map: tx, roughness: .85 }));
  box(CRW, CRH - .12, CRL, face, 0, .12 + (CRH - .12) / 2, 0, crate);
  for (const x of [-.6, .6]) box(.24, .12, CRL, m(wood), x, .06, 0, crate);
  for (const e of EYES) { box(.22, .05, .22, m(M.dark), e.x, CRH + .02, e.z, crate); const t = torus(.085, .03, m(M.orange), e.x, EYE, e.z, crate); t.rotation.y = Math.atan2(e.x, e.z); }
}
// ---------- lifting gear laid out on the deck (phrase 3) ----------
const gearP = part('gear');
{ const m = gearP.m;
  for (let k = 0; k < 3; k++) { const t = torus(.5 - k * .07, .05, m(slingM), TKX - .25, DECK + .05 + k * .04, 2.35, gearP.g); t.rotation.x = Math.PI / 2; }
  for (const x of [.55, .9]) for (const z of [2.0, 2.6]) { const t = torus(.11, .036, m(M.drum), TKX + x, DECK + .04, z, gearP.g, Math.PI * 1.5); t.rotation.x = Math.PI / 2; cyl(.028, .24, m(M.dark), 'x', TKX + x, DECK + .04, z + .08, gearP.g, 10); }
}
// ---------- storage supports ----------
const supP = part('supports');
for (const dz of [-.8, .8]) { box(2.3, SUP - .06, .4, supP.m(wood), STX, (SUP - .06) / 2, STZ + dz, supP.g); box(2.3, .06, .4, supP.m(M.dark), STX, SUP - .03, STZ + dz, supP.g); }
// ---------- test weights ----------
const TWX = 1.2, TWZ = 4.5, tstP = part('test'), tst = new THREE.Group(); tstP.g.add(tst);
const TOP_T = 1.3;                                                  // eye height of the test weight stack
{ const m = tstP.m;
  box(1.9, .14, 2.5, m(M.dark), 0, .07, 0, tst);
  for (let l = 0; l < 2; l++) for (const x of [-.45, .45]) for (const z of [-.62, .62]) { box(.82, .46, 1.14, m(M.steel), x, .39 + l * .5, z, tst); box(.84, .08, 1.16, m(M.stripe), x, .39 + l * .5, z, tst); }
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) torus(.085, .03, m(M.orange), a * .68, TOP_T, b * .98, tst);
}
// ---------- slings (four legs from the hook) ----------
const sl4 = part('slings4');
const legs = [0, 1, 2, 3].map(() => cyl(.04, 1, sl4.m(slingM), null, 0, 0, 0, sl4.g, 10));
const master = torus(.11, .035, sl4.m(M.drum), 0, 0, 0, sl4.g);
function setSlings(apex, base, eyeY, k) {       // k: 0 → nothing, 1 → all four legs reach the lifting points
  sl4.g.visible = k > .01; if (!sl4.g.visible) return;
  master.position.copy(apex);
  legs.forEach((o, i) => { const e = V0(base.x + EYES[i].x, base.y + eyeY, base.z + EYES[i].z); stretch(o, apex, apex.clone().lerp(e, k)); });
}
// keep-clear area under the load
const zoneM = new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
const zoneE = new THREE.MeshBasicMaterial({ color: 0xff4b35, transparent: true, opacity: 0, toneMapped: false });
const zone = new THREE.Group(); scene.add(zone);
{ const f = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.2), zoneM); f.rotation.x = -Math.PI / 2; zone.add(f);
  for (const x of [-1.7, 1.7]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.1, .02, 4.3), zoneE); b.position.x = x; zone.add(b); }
  for (const z of [-2.1, 2.1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(3.5, .02, .1), zoneE); b.position.z = z; zone.add(b); }
}
// ---------- operator ----------
const manP = part('man');
const man = (() => {
  const g = new THREE.Group(); manP.g.add(g); const m = manP.m;
  [-1, 1].forEach(s => { const l = new THREE.Group(); l.position.set(s * .13, .86, 0); g.add(l); cyl(.085, .8, m(cloth), null, 0, -.4, 0, l, 16); box(.17, .11, .28, m(boot), 0, -.8, .05, l); });
  cyl(.22, .62, m(vest), null, 0, 1.17, 0, g, 24, .18); cyl(.205, .05, m(helmet), null, 0, 1.12, 0, g, 24);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.14, 24, 18), m(skin)); head.position.y = 1.64; head.castShadow = true; g.add(head);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(.165, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m(M.yellow)); hat.position.y = 1.68; hat.castShadow = true; g.add(hat);
  cyl(.19, .025, m(M.yellow), null, 0, 1.685, .02, g, 24);
  for (const s of [-1, 1]) { const a = cyl(.058, 1, m(vest), null, 0, 0, 0, g, 12), b = cyl(.048, 1, m(cloth), null, 0, 0, 0, g, 12);
    stretch(a, V0(s * .27, 1.4, 0), V0(s * .3, 1.12, .08)); stretch(b, V0(s * .3, 1.12, .08), V0(s * .1, 1.12, .34)); }
  box(.22, .12, .1, m(M.dark), 0, 1.13, .38, g); box(.05, .05, .03, m(M.orange), .05, 1.2, .38, g);       // radio remote control
  return (x, z, yaw) => { g.position.set(x, 0, z); g.rotation.y = yaw; };
})();

// ================= motion (all times from the spoken words) =================
const CUT = { meet: S.p1 - .3, check: S.p2 - .3, pick: S.p4 - .18, build: S.p5 - .22, test: S.p7 - .22, secure: S.p8 - .22 };
const dipA = t => Math.max(0, ...Object.values(CUT).map(c => 1 - Math.abs(t - c) / .14));
const kv = ks => { const f = track(ks.map(([t, v]) => [t, [v]])); return t => f(t)[0]; };
const k01 = (t, a, b) => ss(seg(t, a, b));
const wagonZ = t => t < CUT.meet ? -9 * Math.pow(1 - clamp(t / 2.3), 2) : 0;     // the wagon rolls in
// hook position: x (trolley), z (bridge + rope plane), height of the hook block
const HXf = kv([[0, TKX], [CUT.test - .01, TKX], [CUT.test, TWX], [CUT.secure - .01, TWX], [CUT.secure, .2], [S.bring - .2, .2], [S.centre - .1, TKX],
  [S.p11 - .15, TKX], [S.across + .75, STX], [DUR, STX]]);
const HZf = kv([[0, 0], [CUT.test - .01, 0], [CUT.test, TWZ], [CUT.secure - .01, TWZ], [CUT.secure, 3.4], [S.bring - .2, 3.4], [S.centre - .1, 0],
  [S.p11 - .15, 0], [S.across + .75, STZ], [DUR, STZ]]);
const HT = TOP_T + SLH + SAD;
const HYf = kv([[0, 5.8], [CUT.test - .01, 5.8], [CUT.test, HT], [S.real, HT], [S.tested + .5, HT + HY_TEST_LIFT], [CUT.secure - .01, HT + HY_TEST_LIFT],
  [CUT.secure, 5.8], [S.centre, 5.8], [S.p9, 5.6], [S.attach + .25, HY_ON], [S.lift9, HY_ON], [S.lift9 + .9, HY_ON + .25],
  [S.up - .15, HY_ON + .25], [S.up + 1.7, HY_CARRY], [S.p12 - .05, HY_CARRY], [S.supports + .75, HY_SET], [S.p13 + .25, HY_SET], [S.one + .2, HY_SET], [S.done + .5, 5.9], [DUR, 5.9]]);

// ---------- cameras [px, py, pz, tx, ty, tz, fov], one track per shot ----------
const SHOTS = [
  [0, track([[0, [5.6, 6.4, 15, -2.4, 2.3, -1.5, 46]], [CUT.meet, [4.2, 5.4, 12.6, -2.7, 2.3, -.2, 44]]])],
  [CUT.meet, track([[CUT.meet, [3, 9, 31.5, 0, 7.0, 0, 52]], [CUT.check, [2.2, 8.8, 30, -.2, 6.8, 0, 52]]])],
  [CUT.check, track([[CUT.check, [3.6, 5.6, 11, -3, 2.0, .1, 40]], [S.p3 - .2, [3, 5.2, 10.4, -3, 2.0, .1, 40]], [S.p3 + .7, [3.2, 6.6, 12.6, -2.8, 1.8, .9, 40]], [CUT.pick, [3, 6.4, 12.4, -2.8, 1.8, .9, 40]]])],
  [CUT.pick, track([[CUT.pick, [3, 8.0, 27, 0, 5.2, 0, 50]], [CUT.build, [3, 7.8, 25, .4, 5.3, 0, 50]]])],
  [CUT.build, track([[CUT.build, [3, 12, 31, 0, 3.6, -1, 52]], [S.p6 - .3, [3, 12, 30, 0, 3.8, -1, 52]], [S.mount + .4, [3, 10.4, 27, -.3, 5.8, 0, 52]], [CUT.test, [2.6, 10, 26, -.6, 5.8, 0, 52]]])],
  [CUT.test, track([[CUT.test, [5, 6.4, 21.5, .9, 3.8, TWZ, 48]], [CUT.secure, [4.4, 6, 20.5, .9, 3.8, TWZ, 48]]])],
  [CUT.secure, track([[CUT.secure, [3.4, 3.4, 11.6, -2.7, 1.3, 1.9, 40]], [S.bring - .25, [3.2, 3.3, 11.4, -2.7, 1.3, 1.8, 40]], [S.bring + .55, [3.6, 7, 17.2, -2.7, 3.6, .3, 44]], [S.centre,[3.6, 7, 17, -2.7, 3.5, 0, 44]],
    [S.p9, [3.4, 6.6, 16, -2.8, 3.3, 0, 44]], [S.attach + .5, [2.6, 4.4, 13, -3, 1.85, 0, 36]], [S.lift9 + .3, [1.8, 3.4, 12.8, -3, 1.95, 0, 36]], [S.p10 - .1, [1.8, 3.4, 12.8, -3, 1.95, 0, 36]],
    [S.up + 1.2, [4.6, 6.2, 21, -.7, 3.0, 1, 50]], [S.p11 - .2, [4.6, 6.4, 21.3, -.6, 3.0, .8, 50]], [S.p11 + .9, [3, 12.5, 24, 0, 2.6, -1.5, 50]], [S.across + .5, [3, 12.5, 23.5, .3, 2.6, -1.8, 50]],
    [S.p12 + .5, [5.6, 6.2, 11, 2.6, 1.9, -3.4, 42]], [S.supports + .7, [5.4, 5.8, 10.2, 2.8, 1.0, -3.5, 42]], [S.p13 - .1, [5.4, 5.8, 10.2, 2.8, 1.0, -3.5, 42]],
    [S.one + .4, [2, 12, 27, -.1, 2.8, -1.2, 52]], [S.brand - .35, [1.6, 12, 26.5, -.1, 2.9, -1.2, 52]], [S.brand + .8, [3, 12.5, 30, 0, 9.4, -1, 52]], [DUR, [3.1, 12.7, 30.6, 0, 9.5, -1, 52]]])],
];

function drawPill(txt, a, y = 196) {
  if (a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.font = '800 38px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '2px';
  const tw = cx.measureText(txt).width, w = tw + 72, h = 74, x = W / 2 - w / 2;
  cx.fillStyle = 'rgba(12,13,15,.82)'; cx.beginPath(); cx.roundRect(x, y, w, h, 37); cx.fill(); cx.strokeStyle = ACC; cx.lineWidth = 3; cx.stroke();
  cx.fillStyle = INK; cx.textAlign = 'center'; cx.fillText(txt, W / 2, y + 51); cx.restore();
  texts.push({ id: 'pill ' + txt, text: txt, x0: x, y0: y, x1: x + w, y1: y + h });
}
function drawQ(v, a, t) {
  if (a <= 0) return; const p = project(v); if (!p.ok) return;
  cx.save(); cx.globalAlpha = a; cx.translate(p.x, p.y + 8 * Math.sin(t * 4)); const k = .7 + .3 * eo(a); cx.scale(k, k);
  cx.fillStyle = ACC; cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 24; cx.beginPath(); cx.arc(0, 0, 100, 0, Math.PI * 2); cx.fill(); cx.shadowBlur = 0;
  cx.fillStyle = '#121316'; cx.font = '800 150px Inter'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('?', 0, 8); cx.restore();
}
function drawDash(va, vb, a) {
  const p = project(va), q = project(vb); if (a <= 0 || !p.ok || !q.ok) return;
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = '#ffd6a0'; cx.lineWidth = 6; cx.setLineDash([16, 12]); cx.shadowColor = 'rgba(0,0,0,.8)'; cx.shadowBlur = 8;
  cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); cx.stroke(); cx.setLineDash([]); cx.beginPath(); cx.arc(q.x, q.y, 12, 0, Math.PI * 2); cx.stroke(); cx.restore();
}

// ---------- render(t) ----------
window.DUR = DUR;
window.render = t => {
  floor.visible = false; chRoot.visible = false; gH.visible = false; drv.visible = false; mH.visible = false; chook.g.visible = coil.g.visible = false; hero.visible = false;
  // ----- crane: what exists at time t -----
  const building = t >= CUT.build && t < CUT.test;
  const has = (t >= CUT.meet && t < CUT.check) || (t >= CUT.pick && t < CUT.build) || t >= CUT.test;
  const kCol = building ? k01(t, CUT.build, S.build + .45) : 1, kRail = building ? k01(t, S.runway - .2, S.rails + .35) : 1;
  const kEnd = building ? k01(t, S.mount - .2, S.mount + .45) : 1, kGir = building ? k01(t, S.bridge6 - .25, S.bridge6 + .4) : 1;
  const kTro = building ? k01(t, S.trolley6 - .2, S.trolley6 + .3) : 1, kHo = building ? k01(t, S.hoist6 - .2, S.hoist6 + .35) : 1;
  colG.visible = has || (building && kCol > .01); rwG.visible = has || (building && kRail > .01);
  colG.scale.y = Math.max(.01, kCol); rwG.position.y = (1 - kRail) * 5;
  dg.g.visible = has || (building && kEnd > .01); endG.position.y = (1 - kEnd) * 4; girG.visible = !building || kGir > .01; girG.position.y = (1 - kGir) * 5;
  dgT.g.visible = has || (building && kTro > .01); pend.visible = cH.root.visible = has || (building && kHo > .01);
  const hx = HXf(t), hz = HZf(t), hy = building ? lerp(6.6, 5.4, kHo) : HYf(t), bz = hz - RP, dy = (1 - kTro) * 4;
  dg.g.position.z = bz; dgT.g.position.set(hx + .15, dy, bz); pend.position.set(hx, hy, hz);
  cH.root.position.set(hx, DRUMY + dy, bz); cH.pose(turnsOf(DRUMY - (hy + CSY)), 0);
  for (const sh of dgSh) sh.rotation.z = hy / CRP * .5;
  for (const w of TW) w.g.rotation.x = bz / WR;
  for (const w of dgWheels) w.rotation.x = hx / WRT;
  cap.g.visible = t >= CUT.pick;                       // the 15 t marking appears once the capacity has been chosen
  // ----- wagon, chocks, crate -----
  const wz = wagonZ(t);
  wag.g.position.set(TKX, 0, wz); for (const a of wheelsW) a.rotation.x = wz / WW;
  const kc = k01(t, S.secure - .15, S.wagon8 + .25);
  chk.g.visible = t >= CUT.secure && kc > .01; for (const c of chocks) c.o.position.z = c.z + c.dir * .8 * (1 - kc);
  if (t < S.lift9 - .05) crate.position.set(TKX, DECK, wz);
  else if (t < S.p11 - .15) crate.position.set(hx, Math.max(DECK, hy - HANG), hz);
  else if (t < S.p12) crate.position.set(hx, hy - HANG, hz);
  else if (t < S.p13 + .25) crate.position.set(STX, Math.max(SUP, hy - HANG), STZ);
  else crate.position.set(STX, SUP, STZ);
  gearP.g.visible = t >= S.p3 - .1 && t < CUT.pick;
  // ----- test weights -----
  const testing = t >= CUT.test && t < CUT.secure;
  tstP.g.visible = testing;
  const tb = testing ? Math.max(0, hy - HT) : 0; tst.position.set(TWX, tb, TWZ);
  // ----- slings -----
  const apex = V0(hx, hy - SAD, hz);
  if (testing) setSlings(apex, tst.position, TOP_T, 1);
  else setSlings(apex, crate.position, EYE, t >= S.attach - .05 && t < S.p13 + .45 ? k01(t, S.attach - .05, S.slings + .35) * (1 - k01(t, S.p13 + .05, S.p13 + .45)) : 0);
  // ----- operator, keep-clear area -----
  manP.g.visible = t >= CUT.test;
  if (testing) man(4.5, TWZ + 2.2, -2.2); else if (t < S.p11 - .2) man(1.3, 2.4, -2.1); else { const k = k01(t, S.p11 - .2, S.p11 + 1.2); man(lerp(1.3, .5, k), lerp(2.4, 2.6, k), lerp(-2.1, -2.6, k)); }
  const za = win(t, S.nobody - .3, S.p13 - .1, .3);
  zone.visible = za > .01; zone.position.set(hx, .02, hz); zoneM.opacity = .28 * za; zoneE.opacity = .9 * za;
  // ----- highlights (a part glows on the word that names it) -----
  const pulse = .75 + .25 * Math.sin(t * 6);
  const HI = {
    gear: win(t, S.gear3 - .25, CUT.pick, .2) * .7, crate: win(t, S.weight - .1, S.size - .1, .2) * .4 + win(t, S.cargo - .1, S.plus, .2) * .35,
    run: win(t, S.runway - .1, S.p6 - .2, .25) * .5, cap: win(t, S.fifteen - .1, CUT.build, .2) * .3,
    chock: win(t, S.secure - .15, S.bring, .2) * .6, supports: win(t, S.supports - .15, S.p13, .25) * .7,
    slings4: win(t, S.slings - .1, S.lift9, .2) * .4, track: win(t, S.track5 - .1, S.storage, .2) * .6,
  };
  for (const id of Object.keys(REG)) look(id, (HI[id] || 0) * pulse * .8, 0);
  // ----- camera + light rig -----
  let shotF = SHOTS[0][1]; for (const [t0, f] of SHOTS) if (t >= t0) shotF = f;
  const c = Q.get('cam') ? Q.get('cam').split(',').map(Number) : shotF(t);
  if (Math.abs(camera.fov - c[6]) > 1e-4) { camera.fov = c[6]; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V0(c[3], c[4], c[5]);
  const fwd = tgt.clone().sub(camera.position).setY(0).normalize(), side = V0(-fwd.z, 0, fwd.x);
  key.position.copy(tgt).addScaledVector(fwd, -18).addScaledVector(side, -12).add(V0(0, 30, 0)); key.target.position.copy(tgt).setY(Math.min(tgt.y, 3));
  rim.position.copy(tgt).addScaledVector(fwd, 24).addScaledVector(side, 8).add(V0(0, 10, 0)); rim.target.position.copy(tgt);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  post.composer.render();
  // ----- overlay -----
  texts = [];
  cx.clearRect(0, 0, W, H);
  { const da = dipA(t); if (da > .01) { cx.save(); cx.globalAlpha = Math.min(1, da * 1.2); cx.fillStyle = '#0b0c0e'; cx.fillRect(0, 0, W, H); cx.restore(); } }
  { cx.save(); cx.font = '500 20px JBMono'; cx.fillStyle = 'rgba(241,239,233,.42)'; cx.textAlign = 'right';
    cx.fillText('ILLUSTRATIVE MODEL', W - 64, 108); cx.restore();
    texts.push({ id: 'note', text: 'ILLUSTRATIVE MODEL', x0: W - 400, y0: 88, x1: W - 64, y1: 116, pass: true }); }
  const tag = (txt, v, below, a, b) => drawTag(txt, v, win(t, a, b, .2), below);
  const C = crate.position, CP = (x, y, z) => V0(C.x + x, C.y + y, C.z + z);
  // 0: the problem
  tag('10 t CARGO', CP(0, .1, CRL / 2), true, .2, CUT.meet);
  tag('TRAIN WAGON', V0(TKX + 1.3, .55, wz + 3.3), true, S.train - .2, CUT.meet);
  drawQ(CP(0, CRH + 1.9, 0), win(t, S.how - .1, CUT.meet, .25), t);
  // 1: meet the crane
  tag('EOT OVERHEAD CRANE', V0(1.8, GTOP + .15, bz + GZ), false, S.eot, CUT.check);
  // 2: weight, size, lifting points
  if (t >= CUT.check && t < S.p3 - .1) {
    drawPill('CHECK THE LOAD', win(t, S.p2 - .15, S.p3 - .1, .2));
    tag('WEIGHT: 10 t', CP(0, CRH + .75, 0), false, S.weight - .1, S.p3 - .1);
    const sa = win(t, S.size - .1, S.p3 - .1, .2), x1 = CRW / 2 + .2, z1 = CRL / 2 + .2;
    drawAxis(CP(-CRW / 2, 0, z1), CP(CRW / 2, 0, z1), 'WIDTH', sa, true, 7, [0, 62]);
    drawAxis(CP(x1, 0, CRL / 2), CP(x1, 0, -CRL / 2), 'LENGTH', sa, true, 7, [90, 56]);
    drawAxis(CP(-CRW / 2 - .15, 0, z1), CP(-CRW / 2 - .15, CRH, z1), 'HEIGHT', sa, true, 7, [-70, 0]);
    const la = win(t, S.lifting2 - .15, S.p3 - .1, .2);
    for (const e of EYES) ring(CP(e.x, e.y, e.z), la, t);
    drawNote('ORANGE RINGS: LIFTING POINTS', 1400, la);
  }
  // 3: cargo plus lifting gear
  if (t >= S.p3 - .1 && t < CUT.pick) {
    drawPill('CARGO + LIFTING GEAR', win(t, S.p3 - .1, CUT.pick, .2));
    tag('CARGO: 10 t', CP(0, CRH + .15, -.3), false, S.cargo - .1, CUT.pick);
    tag('LIFTING GEAR', V0(TKX + .4, DECK, 2.9), true, S.plus, CUT.pick);
    drawNote('THE CRANE MUST BE RATED FOR BOTH TOGETHER', 1400, win(t, S.plus, CUT.pick, .25));
  }
  // 4: capacity
  if (t >= CUT.pick && t < CUT.build) {
    drawPill('EXAMPLE CHOICE: 15 t CRANE', win(t, S.p4 - .05, CUT.build, .2));
    tag('RATED CAPACITY: 15 t', V0(3.4, GTOP + .1, bz + GZ), false, S.fifteen - .15, CUT.build);
    drawNote('CAPACITY IS SELECTED FOR THE ACTUAL', 1356, win(t, S.p4 + .2, CUT.build, .25));
    drawNote('LOAD, LIFTING GEAR AND DUTY', 1392, win(t, S.p4 + .2, CUT.build, .25));
  }
  // 5, 6: build
  if (building) {
    drawPill(t < S.p6 - .2 ? 'BUILD THE RUNWAY' : 'MOUNT THE CRANE', win(t, S.p5 - .05, CUT.test, .2));
    tag('RUNWAY RAILS', V0(-HS, RY + .15, 2), false, S.rails - .1, S.p6 - .2);
    tag('RUNWAY RAILS', V0(HS, RY + .15, -8), false, S.rails - .1, S.p6 - .2);
    tag('TRACK', V0(TKX, .2, 7), true, S.track5 - .1, S.p6 - .2);
    tag('STORAGE AREA', V0(STX, .3, STZ + 1.2), true, S.storage - .1, S.p6 - .2);
    tag('END CARRIAGE', V0(-HS + .2, ETB, bz + 1.8), true, S.mount + .3, S.trolley6 - .1);
    tag('BRIDGE', V0(1.4, GBOT, bz + GZ), true, S.bridge6 + .15, CUT.test);
    tag('TROLLEY', V0(hx + 1.3, FY + dy, bz + GZ), false, S.trolley6 + .1, CUT.test);
    tag('HOIST', V0(hx - .3, DRUMY + .45, bz), false, S.hoist6 + .1, CUT.test);
  }
  // 7: load test
  if (testing) {
    drawPill('LOAD TEST', win(t, CUT.test + .1, CUT.secure, .2));
    tag('TEST WEIGHTS', V0(TWX, tb, TWZ + 1.3), true, S.p7, CUT.secure);
    drawNote('TEST LOAD AND PROCEDURE: AS PER THE', 740, win(t, S.real, CUT.secure, .25));
    drawNote('APPLICABLE STANDARD', 776, win(t, S.real, CUT.secure, .25));
  }
  // 8: secure the wagon, centre the hook
  if (t >= CUT.secure && t < S.p9 - .1) {
    drawPill(t < S.bring - .15 ? 'SECURE THE WAGON' : 'HOOK OVER THE CENTRE', win(t, S.p8 - .05, S.p9 - .1, .2));
    tag('WHEEL CHOCKS', V0(TKX + .9, .4, 3.2), false, S.wagon8 - .1, S.bring);
    drawDash(V0(hx, hy - SAD - .1, hz), V0(TKX, DECK + CRH, 0), win(t, S.centre - .3, S.p9 - .1, .25));
    tag("LOAD'S CENTRE", V0(TKX + 1.1, DECK + CRH + .15, 0), false, S.centre - .1, S.p9 - .1);
    drawNote('NO UNLOADING UNDER LIVE', 1356, win(t, S.p8 + .3, S.p9 - .1, .25));
    drawNote('OVERHEAD RAILWAY WIRES', 1392, win(t, S.p8 + .3, S.p9 - .1, .25));
  }
  // 9: slings, trial lift
  drawPill(t < S.lift9 - .1 ? 'ATTACH RATED SLINGS' : 'SMALL LIFT: CHECK BALANCE', win(t, S.p9 - .05, S.p10 - .1, .2));
  tag('RATED SLINGS', V0(TKX + .4, DECK + CRH + 1, .55), false, S.slings - .1, S.lift9);
  tag('JUST CLEAR OF THE DECK', V0(TKX, C.y, CRL / 2), true, S.lift9 + .5, S.p10 - .1);
  // 10: up, nobody underneath
  drawPill('NOBODY UNDERNEATH', win(t, S.nobody - .15, S.p11 - .15, .2));
  tag('KEEP CLEAR', V0(hx + 1.7, .05, hz + 1.2), true, S.nobody, S.p11 - .1);
  // 11: travel
  if (t >= S.p11 - .15 && t < S.p12 - .1) {
    drawPill('CARRY IT ACROSS', win(t, S.p11 - .1, S.p12 - .1, .2));
    drawAxis(V0(-2.2, GTOP + 1.5, bz), V0(2.6, GTOP + 1.5, bz), 'TROLLEY', win(t, S.trolley11 - .15, S.p12 - .1, .2), false, 12, [0, -56]);
    drawAxis(V0(5.3, .1, 3.5), V0(5.3, .1, -4), 'BRIDGE', win(t, S.bridge11 - .15, S.p12 - .1, .2), false, 14, [-30, 70]);
  }
  // 12: set down
  drawPill('LOWER GENTLY', win(t, S.p12 - .05, S.p13 - .1, .2));
  tag('SUPPORTS', V0(STX + .9, .15, STZ + 1), true, S.supports - .25, S.p13 - .1);
  // 13: done
  tag('CARGO PLACED', V0(STX, SUP + CRH + .2, STZ), false, S.one + .35, S.brand - .25);
  tag('EMPTY WAGON', V0(TKX, .6, 3.9), true, S.one + .5, S.brand - .25);
  // end card: the company logo, large, above the name
  { const a = win(t, S.brand - .05, DUR + 1, .5); if (a > 0) {
    const lw = 250, lh = lw * LOGO.height / LOGO.width, y = 560 - lh;
    cx.save(); cx.globalAlpha = a; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 24; cx.drawImage(LOGO, W / 2 - lw / 2, y, lw, lh); cx.restore();
    texts.push({ id: 'endlogo', text: 'logo', x0: W / 2 - lw / 2, y0: y, x1: W / 2 + lw / 2, y1: y + lh }); } }
  for (const Cd of CARDS) drawCard(Cd, t);
  drawSub(t);
  { const lw = 88, lh = lw * LOGO.height / LOGO.width, x = 60, y = 70;      // company logo, top left, 88 px wide
    cx.save(); cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 8; cx.drawImage(LOGO, x, y, lw, lh); cx.restore();
    texts.push({ id: 'logo', text: 'logo', x0: x, y0: y, x1: x + lw, y1: y + lh, pass: true }); }
};
window.TEXTS = t => { window.render(t); return texts; };
window.CUES = GROUPS.map(g => ({ t0: g.t0, t1: g.t1, text: g.text }));
window.EV = [];
{
  const E_ = window.EV, run_ = (a, b, kind = 'hoist') => E_.push({ t: a, t1: b, type: 'motor', kind });
  const tick = (...ts) => ts.forEach(x => E_.push({ t: x, type: 'tick' }));
  const whoosh = (...ts) => ts.forEach(x => E_.push({ t: x, type: 'whoosh' }));
  const clank = (...ts) => ts.forEach(x => E_.push({ t: x, type: 'clank' }));
  for (const Cd of CARDS) E_.push({ t: Cd.t0, type: 'card' });
  E_.push({ t: .1, t1: 2.3, type: 'roll' }); clank(2.3);
  whoosh(...Object.values(CUT)); tick(S.how, S.weight, S.size, S.lifting2, S.plus, S.fifteen, S.track5, S.storage, S.centre, S.nobody);
  clank(S.rails + .35, S.mount + .45, S.bridge6 + .4, S.trolley6 + .3, S.hoist6 + .35, S.wagon8 + .25, S.slings + .35);
  run_(S.real, S.tested + .5);
  run_(S.bring - .2, S.centre - .1, 'ct'); E_.push({ t: S.bring - .2, t1: S.centre - .1, type: 'roll' });
  run_(S.p9, S.attach + .25); run_(S.lift9, S.lift9 + .9); run_(S.up - .15, S.up + 1.7);
  run_(S.p11 - .15, S.across + .75, 'ct'); E_.push({ t: S.p11 - .15, t1: S.across + .75, type: 'roll' });
  run_(S.p12, S.supports + .75); clank(S.supports + .75); run_(S.one + .2, S.done + .5);
  E_.push({ t: 0, type: 'music', a: S.p2, b: S.p8, end: S.brand });
}
*/
// ================= When is a wire rope no longer safe? (Episode 24) =================
// Illustrative model. No dimensions, rope construction, discard limits or load figures are shown.
const paint = (c, rough = .5, metal = .2) => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: metal });
const torus = (R, r, m, x, y, z, parent, arc = Math.PI * 2) => { const o = new THREE.Mesh(new THREE.TorusGeometry(R, r, 12, 40, arc), m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
const skin = paint(0xb98263, .8, 0), cloth = paint(0x34465c, .85, 0), vest = paint(0xe4702c, .7, 0), boot = paint(0x1b1c1f, .7, .1), white = paint(0xf1efe9, .7, 0);
hero.visible = false; load.g.children[0].visible = load.g.children[1].visible = false;

// ---------- inspector (on the factory floor, beside the lowered hook) ----------
const insP = part('inspector');
const inspector = (() => {
  const g = new THREE.Group(); insP.g.add(g); const m = insP.m;
  [-1, 1].forEach(s => { const l = new THREE.Group(); l.position.set(s * .13, .86, 0); g.add(l); cyl(.085, .8, m(cloth), null, 0, -.4, 0, l, 16); box(.17, .11, .28, m(boot), 0, -.8, .05, l); });
  cyl(.22, .62, m(vest), null, 0, 1.17, 0, g, 24, .18); cyl(.205, .05, m(white), null, 0, 1.12, 0, g, 24);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.14, 24, 18), m(skin)); head.position.y = 1.64; head.castShadow = true; g.add(head);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(.165, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m(white)); hat.position.y = 1.68; hat.castShadow = true; g.add(hat);
  cyl(.19, .025, m(white), null, 0, 1.685, .02, g, 24);
  const arm = (a, b, c) => { const u = cyl(.058, 1, m(vest), null, 0, 0, 0, g, 12), f = cyl(.048, 1, m(cloth), null, 0, 0, 0, g, 12); stretch(u, a, b); stretch(f, b, c);
    const h = new THREE.Mesh(new THREE.SphereGeometry(.06, 14, 10), m(skin)); h.position.copy(c); g.add(h); };
  arm(V0(-.27, 1.4, 0), V0(-.3, 1.3, .3), V0(-.02, 1.55, .52));                  // one hand holds the gauge at the rope
  arm(V0(.27, 1.4, 0), V0(.36, 1.1, .1), V0(.26, 1.06, .34));                    // the other holds the checklist
  const clip = new THREE.Group(); clip.position.set(.28, 1.18, .39); clip.rotation.set(-.3, .7, 0); g.add(clip);
  box(.3, .4, .03, m(M.dark), 0, 0, 0, clip); box(.25, .33, .008, m(white), 0, -.015, .02, clip); box(.12, .05, .03, m(M.orange), 0, .2, .02, clip);
  for (let i = 0; i < 4; i++) box(.16, .015, .004, m(M.dark), .02, .08 - i * .065, .027, clip);
  return (x, z, yaw) => { g.position.set(x, 0, z); g.rotation.y = yaw; };
})();
// small gauge across the rope fall in the inspector shot
const gauS = new THREE.Group(); scene.add(gauS);
{ const o = paint(0xff6b3d, .4, .3); box(.3, .05, .04, o, .06, 0, -.07, gauS); for (const x of [-.045, .045]) box(.03, .08, .14, o, x, 0, 0, gauS); box(.09, .09, .06, M.dark, .19, 0, -.07, gauS); }

// ---------- the wire rope close-up (built away from the crane, shown only in its shots) ----------
// Six strands of wires laid round a core (a simplified, illustrative rope). Axis = y. Each wire is a tube; a second shape of the same
// mesh (a morph target) carries the damage, so it can appear on the spoken word.
const RO = V0(0, 30, -110);
const ropeSt = new THREE.Group(); ropeSt.position.copy(RO); scene.add(ropeSt);
const RS = .335, RW = .0335, KL = 2 * Math.PI / 6.5, KW = -2 * Math.PI / 2.3;
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const bump = (s, w) => 1 - sm(Math.abs(s) / w);
const STEEL = [.56, .59, .63], RUST = [.55, .2, .06], RUST2 = [.34, .11, .035], HOT = [1, .2, .04];
const noise3 = (a, b, c) => .5 + .25 * Math.sin(a * 5.1 + b * 2.3) + .25 * Math.sin(b * 7.7 - c * 9.1 + a * 1.7);
function wireList(inner) {
  const L = [];
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 12; j++) L.push({ i, j, rho: 4 * RW, a: j / 12 * Math.PI * 2, r: RW, lay: 'out' });
    if (inner) for (let j = 0; j < 6; j++) L.push({ i, j, rho: 2 * RW, a: j / 6 * Math.PI * 2, r: RW, lay: 'in' });
    L.push({ i, j: 0, rho: 0, a: 0, r: RW, lay: inner ? 'in' : 'mid' });
  }
  // core: a smaller strand in the middle
  L.push({ i: -1, j: 0, rho: 0, a: 0, r: RW, lay: 'core' });
  for (let j = 0; j < 6; j++) L.push({ i: -1, j, rho: 2 * RW, a: j / 6 * Math.PI * 2, r: RW, lay: 'core' });
  if (inner) for (let j = 0; j < 12; j++) L.push({ i: -1, j, rho: 4 * RW, a: j / 12 * Math.PI * 2, r: RW, lay: 'core' });
  return L;
}
// centre line of one wire at height s. d = damage description, k = 0 (sound) or 1 (damaged)
function wirePt(w, s, d, k, out) {
  const ax = k && d.axis ? d.axis(s) : 0, ax2 = k && d.axis ? d.axis(s + .01) : 0;
  const T = V0((ax2 - ax) / .01, 1, 0).normalize(), N = V0(1, 0, 0).addScaledVector(T, -T.x).normalize(), B = V0().crossVectors(N, T);
  const th = w.i < 0 ? KL * s : w.i * Math.PI / 3 + Math.PI / 2 + KL * s;
  let R = w.i < 0 ? 0 : RS; if (k && d.R && w.i >= 0) R += d.R(s, w.i);
  const er = N.clone().multiplyScalar(Math.cos(th)).addScaledVector(B, Math.sin(th));
  const et = N.clone().multiplyScalar(-Math.sin(th)).addScaledVector(B, Math.cos(th)).addScaledVector(T, -R * KL).normalize();
  const ph = w.a + KW * s; let rho = w.rho; if (k && d.rho) rho *= d.rho(s, w.i);
  const o = er.clone().multiplyScalar(R + rho * Math.cos(ph)).addScaledVector(et, rho * Math.sin(ph));
  if (k && d.off) d.off(o, s, w);
  return out.set(ax, s, 0).add(o);
}
function ropeModel({ s0 = -11, s1 = 11, inner = false, dmg = {}, gaps = [], col, top }) {
  const list = wireList(inner), SEG = 6, DS = .05;
  const pos = [[], []], nor = [[], []], cols = [], idx = [];
  let base = 0;
  const p = V0(), pa = V0(), pb = V0();
  for (const w of list) {
    const hi = top ? top(w) : s1, n = Math.round((hi - s0) / DS);
    const gap = gaps.filter(g => g.i === w.i && g.j === w.j && w.lay === 'out');
    const cut = s => gap.some(g => Math.abs(s - g.s) < g.g);
    for (let q = 0; q <= n; q++) {
      const s = lerp(s0, hi, q / n);
      let c = STEEL; if (col) c = col(w, s);
      for (const g of gap) { const dd = Math.abs(s - g.s) - g.g; if (dd < .5) c = c.map((v, m) => lerp(HOT[m], v, sm(dd / .5))); }
      for (let k = 0; k < 2; k++) {
        wirePt(w, s, dmg, k, p); wirePt(w, s - .02, dmg, k, pa); wirePt(w, s + .02, dmg, k, pb);
        for (const g of gap) {
          const dd = Math.abs(s - g.s) - g.g;
          if (k && dd > -.06 && dd < g.L) {
            const u = (1 - Math.max(0, dd) / g.L) ** 2;
            for (const v of [p, pa, pb]) { const rx = v.x, rz = v.z, l = Math.hypot(rx, rz) || 1; v.x += rx / l * g.H * u * .4 + g.dx * g.H * u; v.z += rz / l * g.H * u * .4; v.y += Math.sign(s - g.s) * g.curl * u; }
          }
        }
        const T = pb.clone().sub(pa).normalize(), ref = V0(p.x - (k && dmg.axis ? dmg.axis(s) : 0), 0, p.z);
        if (ref.lengthSq() < 1e-8) ref.set(1, 0, 0);
        const n1 = ref.addScaledVector(T, -ref.dot(T)).normalize(), n2 = V0().crossVectors(T, n1);
        for (let a = 0; a < SEG; a++) {
          const an = a / SEG * Math.PI * 2, nx = n1.x * Math.cos(an) + n2.x * Math.sin(an), ny = n1.y * Math.cos(an) + n2.y * Math.sin(an), nz = n1.z * Math.cos(an) + n2.z * Math.sin(an);
          pos[k].push(p.x + nx * w.r, p.y + ny * w.r, p.z + nz * w.r); nor[k].push(nx, ny, nz);
        }
      }
      // shade wires that lie deep between strands (stands in for ambient occlusion)
      const ph = w.a + KW * s;
      const sh = col && (w.lay === 'in' || w.lay === 'core') ? 1 : w.i < 0 ? .8 : lerp(.28, 1, clamp((RS + w.rho * Math.cos(ph) - .22) / .26));
      for (let a = 0; a < SEG; a++) cols.push(c[0] * sh, c[1] * sh, c[2] * sh);
    }
    // faces, with a flat end wherever the wire stops
    const solid = q => q >= 0 && q < n && !cut(lerp(s0, hi, (q + .5) / n));
    for (let q = 0; q < n; q++) {
      if (!solid(q)) continue;
      for (let a = 0; a < SEG; a++) { const i0 = base + q * SEG + a, i1 = base + q * SEG + (a + 1) % SEG; idx.push(i0, i1, i0 + SEG, i1, i1 + SEG, i0 + SEG); }
      for (const [end, open, flip] of [[q, !solid(q - 1), true], [q + 1, !solid(q + 1), false]]) if (open)
        for (let a = 1; a < SEG - 1; a++) { const o = base + end * SEG; if (flip) idx.push(o, o + a + 1, o + a); else idx.push(o, o + a, o + a + 1); }
    }
    base += (n + 1) * SEG;
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos[0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor[0], 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.morphAttributes.position = [new THREE.Float32BufferAttribute(pos[1], 3)]; g.morphAttributes.normal = [new THREE.Float32BufferAttribute(nor[1], 3)];
  const mt = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, metalness: .78, side: THREE.DoubleSide });
  const o = new THREE.Mesh(g, mt); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; ropeSt.add(o); o.visible = false;
  return o;
}
// healthy rope with its top end opened out, to show wires → strands → rope
const OPEN = { R: s => .62 * sm((s + .6) / 3.2), rho: (s, i) => i === 0 ? 1 + 1.7 * sm((s - .5) / 2.1) : 1 };
const rOpen = ropeModel({ s1: 2.6, dmg: OPEN, top: w => w.i < 0 ? 3.3 : 2.6 });
// broken outer wires where their strand faces the camera (strand i faces +z at height -i * 6.5 / 6)
const wireAt = (i, s) => ((Math.round(-KW * s / (Math.PI * 2) * 12) % 12) + 12) % 12;
const GAPS = [
  { i: 0, j: wireAt(0, .05), s: .05, g: .16, H: .85, dx: -1, L: 1.0, curl: .12 }, { i: 0, j: (wireAt(0, -.2) + 11) % 12, s: -.2, g: .12, H: .7, dx: 1, L: .85, curl: .08 },
  { i: 5, j: wireAt(5, 1.08), s: 1.08, g: .14, H: .7, dx: 1, L: .9, curl: .1 }, { i: 1, j: wireAt(1, -1.08), s: -1.08, g: .14, H: .7, dx: -1, L: .9, curl: .1 },
];
const rBroken = ropeModel({ gaps: GAPS });
const rOk = ropeModel({});
const rWorn = ropeModel({ dmg: { R: s => -.025 * bump(s, 3.2), off: (o, s, w) => { const lim = .52 - .14 * sm((3.0 - Math.abs(s)) / 1.6) - w.r, r = Math.hypot(o.x, o.z); if (r > lim) { o.x *= lim / r; o.z *= lim / r; } } } });
const rustCol = (w, s) => {
  if (w.lay === 'in' || w.lay === 'core') { const n = noise3(s * 2, w.j, w.i); return n > .45 ? RUST : RUST2; }
  const n = noise3(s * 1.3, w.i * 2 + .3, s * .4 + w.j * .12), k = sm((n - .42) / .22) * (.55 + .45 * bump(s + 1.2, 3));
  return STEEL.map((v, m) => lerp(v, RUST[m], k));
};
const rRust = ropeModel({ s1: 0, inner: true, col: rustCol, top: w => w.i < 0 ? 1.15 : w.lay === 'in' ? .5 : 0 });
const rKink = ropeModel({ dmg: {
  axis: s => 1.7 * Math.exp(-(Math.sqrt(s * s + .04) - .2) / .7) - .5,
  R: (s, i) => bump(s, .9) * (.07 + .09 * Math.sin(i * 2.4)) } });
const rCrush = ropeModel({ dmg: { off: (o, s, w) => { const g = sm((1.7 - Math.abs(s)) / 1.0); o.x = o.x * (1 - .52 * g) + g * .05 * Math.sin(w.i * 2.1 + s * 7); o.z *= 1 + .8 * g; o.z += g * .1 * Math.sin(w.i * 1.3 + s * 6); } } });
// the two hard faces squeezing the crushed rope (illustrative)
const squeeze = [-1, 1].map(sx => { const g = new THREE.Group(); ropeSt.add(g); box(.42, 1.7, 1.1, M.dark, sx * .21, 0, 0, g); box(.08, 1.72, 1.12, M.stripe, sx * .44, 0, 0, g); g.visible = false; return g; });
const rCage = ropeModel({ dmg: { R: (s, i) => .78 * Math.pow(bump(s, 2.6), 1.2) * (1 + .12 * Math.sin(i * 2.2)) } });
const rNew = ropeModel({});
const ROPES = [rOpen, rBroken, rOk, rWorn, rRust, rKink, rCrush, rCage, rNew];

// caliper: flat jaws that span more than one strand, so the diameter is taken across the strand crowns
const calP = part('caliper', ropeSt), cal = new THREE.Group(); calP.g.add(cal);
const jaws = [-1, 1].map(sx => { const j = new THREE.Group(); cal.add(j); box(.18, 1.15, 1.0, calP.m(paint(0xd4d8dc, .25, .9)), sx * .09, 0, 0, j); box(.22, .32, .4, calP.m(M.dark), sx * .11, 0, -.68, j); return j; });
box(3.3, .24, .12, calP.m(paint(0xa9adb2, .3, .9)), -.45, 0, -.78, cal);
box(.62, .5, .24, calP.m(M.orange), -1.55, 0, -.74, cal); box(.42, .22, .02, calP.m(M.dark), -1.55, .03, -.61, cal);
// "do not use" tag tied to the failed rope
const tagG = new THREE.Group(); ropeSt.add(tagG);
{ const tx = canvasTex(384, 512, (g, w, h) => { g.fillStyle = '#c4281c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f1efe9'; g.lineWidth = 14; g.strokeRect(20, 20, w - 40, h - 40);
    g.fillStyle = '#f1efe9'; g.font = '800 84px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DO NOT', w / 2, 220); g.fillText('USE', w / 2, 330);
    g.fillStyle = '#17181a'; g.beginPath(); g.arc(w / 2, 70, 22, 0, Math.PI * 2); g.fill(); });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.8), new THREE.MeshStandardMaterial({ map: tx, roughness: .7, side: THREE.DoubleSide })); card.position.set(1.45, -1.25, .65); card.rotation.z = .08; card.castShadow = true; tagG.add(card);
  const str = cyl(.02, 1, M.dark, null, 0, 0, 0, tagG, 8); stretch(str, V0(.1, .15, .55), V0(1.45, -.6, .66));
  const loop = torus(.54, .025, M.dark, 0, .15, 0, tagG); loop.rotation.x = Math.PI / 2; }

// ================= motion (all times from the spoken words) =================
const CUT = { meet: S.p2 - .3, brk: S.p4 - .2, wear: S.p5 - .25, rust: S.p6 - .02, kink: S.p7 - .4, cage: S.p8 - .3, man: S.p9 - .25, gauge: S.checks + .2, fail: S.p10 - .25, wide: S.p11 + .85 };
const dipA = t => Math.max(0, ...Object.values(CUT).map(c => 1 - Math.abs(t - c) / .14));
const k01 = (t, a, b) => ss(seg(t, a, b));
const inStudio = t => (t >= CUT.meet && t < CUT.man) || (t >= CUT.gauge && t < CUT.wide);
// studio camera: distance, yaw, pitch, target x, target y
const orbit = (d, yaw, pitch, tx, ty, fov = 30) => [RO.x + tx + d * Math.sin(yaw) * Math.cos(pitch), RO.y + ty + d * Math.sin(pitch), RO.z + d * Math.cos(yaw) * Math.cos(pitch), RO.x + tx, RO.y + ty, RO.z, fov];
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const CR0 = track([[0, [3.2, 8.0, 21, -.2, 4.2, 0, 50]], [.6, [3.2, 7.8, 20, -.3, 4.3, 0, 50]], [1.9, [2.2, 6.2, 9, -.9, 4.7, 0, 42]], [2.9, [.4, 5.7, 4.3, -1, 5.4, 0, 38]], [3.9, [.3, 5.7, 4.1, -1, 5.4, 0, 38]],
  [S.p1 + .5, [3, 9, 31, 0, 7.4, 0, 52]], [CUT.meet, [2.2, 8.8, 29, -.2, 7.2, 0, 52]]]);
const CR1 = track([[CUT.wide, [3, 8, 22, -.2, 4.4, 0, 50]], [S.brand - .2, [3, 10, 28, 0, 5.4, 0, 52]], [S.brand + .9, [3, 12.5, 30, 0, 9.4, -1, 52]], [DUR, [3.1, 12.7, 30.6, 0, 9.5, -1, 52]]]);
function camAt(t) {
  if (t < CUT.meet) return CR0(t);
  if (t < CUT.brk) return mix(orbit(15, -.25, .05, 0, .3), orbit(17, .12, .08, 0, .25), k01(t, CUT.meet, S.p3 + 1.5));
  if (t < CUT.wear) return mix(orbit(17, -.2, .05, 0, -.1), orbit(11.5, .08, .02, .1, -.15), k01(t, CUT.brk, S.broken + .2));
  if (t < CUT.rust) return mix(orbit(19, -.06, .03, 0, 0), orbit(17.5, .06, .03, 0, 0), k01(t, CUT.wear, CUT.rust));
  if (t < CUT.kink) return mix(orbit(14, -.25, .12, 0, -.6), orbit(10.5, .12, .62, 0, .1), k01(t, S.even - .35, S.inside + .3));
  if (t < CUT.cage) return mix(orbit(19, -.1, .04, .1, -.1), orbit(16.5, .08, .04, .2, -.1), k01(t, CUT.kink, CUT.cage));
  if (t < CUT.man) return mix(orbit(20, -.08, .06, 0, 0), orbit(19, .08, .06, 0, 0), k01(t, CUT.cage, CUT.man));
  if (t < CUT.gauge) return mix([2.3, 2.7, 6.6, -.55, 1.6, 0, 42], [1.8, 2.4, 5.6, -.6, 1.5, 0, 42], k01(t, CUT.man, CUT.gauge));
  if (t < CUT.fail) return mix(orbit(17.5, -.14, .2, -.9, .9), orbit(16.5, .02, .17, -.9, .9), k01(t, CUT.gauge, CUT.fail));
  if (t < CUT.wide) return mix(orbit(17, .14, .04, .35, .2), orbit(18.5, -.05, .04, .35, .2), k01(t, CUT.fail, CUT.wide));
  return CR1(t);
}
const HXC = -1;                                                     // trolley position
const HYf = t => t < CUT.man ? 3.7 + .65 * k01(t, .2, 2.6) : t < CUT.wide ? .75 : 3.9 + 1.0 * k01(t, CUT.wide, S.brand + .6);

function drawPill(txt, a, y = 196, edge = ACC) {
  if (a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.font = '800 38px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '2px';
  const tw = cx.measureText(txt).width, w = tw + 72, h = 74, x = W / 2 - w / 2;
  cx.fillStyle = 'rgba(12,13,15,.82)'; cx.beginPath(); cx.roundRect(x, y, w, h, 37); cx.fill(); cx.strokeStyle = edge; cx.lineWidth = 3; cx.stroke();
  cx.fillStyle = INK; cx.textAlign = 'center'; cx.fillText(txt, W / 2, y + 51); cx.restore();
  texts.push({ id: 'pill ' + txt, text: txt, x0: x, y0: y, x1: x + w, y1: y + h });
}
function drawQ(v, a, t) {
  if (a <= 0) return; const p = project(v); if (!p.ok) return;
  cx.save(); cx.globalAlpha = a; cx.translate(p.x, p.y + 8 * Math.sin(t * 4)); const k = .7 + .3 * eo(a); cx.scale(k, k);
  cx.fillStyle = ACC; cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 24; cx.beginPath(); cx.arc(0, 0, 90, 0, Math.PI * 2); cx.fill(); cx.shadowBlur = 0;
  cx.fillStyle = '#121316'; cx.font = '800 136px Inter'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('?', 0, 8); cx.restore();
}
// short note on a dark plate, so it stays readable in front of the rope
function drawPlate(lines, y, a) {
  if (a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.font = '500 22px JBMono'; const w = Math.max(...lines.map(l => cx.measureText(l).width)) + 48;
  cx.fillStyle = 'rgba(12,13,15,.84)'; cx.beginPath(); cx.roundRect(W / 2 - w / 2, y - 36, w, 36 * lines.length + 18, 10); cx.fill(); cx.restore();
  lines.forEach((l, i) => drawNote(l, y + i * 36, a));
}
// width marker across a rope: two ticks and a double arrow between them (no value)
function drawWidth(va, vb, a) {
  const p = project(va), q = project(vb); if (a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = cx.fillStyle = '#ffd6a0'; cx.lineWidth = 6; cx.shadowColor = 'rgba(0,0,0,.9)'; cx.shadowBlur = 8;
  cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); for (const e of [p, q]) { cx.moveTo(e.x, e.y - 38); cx.lineTo(e.x, e.y + 38); } cx.stroke();
  for (const [e, d] of [[p, 1], [q, -1]]) { cx.beginPath(); cx.moveTo(e.x, e.y); cx.lineTo(e.x + d * 24, e.y - 13); cx.lineTo(e.x + d * 24, e.y + 13); cx.fill(); }
  cx.restore();
}
function drawStamp(a, k) {
  if (a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.translate(W / 2, 430); cx.rotate(-.07); const s = 1 + .2 * (1 - eo(k)); cx.scale(s, s);
  cx.fillStyle = 'rgba(12,13,15,.85)'; cx.strokeStyle = '#ff4b35'; cx.lineWidth = 9; cx.beginPath(); cx.roundRect(-390, -108, 780, 216, 18); cx.fill(); cx.stroke();
  cx.fillStyle = '#ff5a45'; cx.textAlign = 'center'; cx.font = '800 76px Inter'; cx.fillText('REMOVED FROM', 0, -10); cx.fillText('SERVICE', 0, 76); cx.restore();
  texts.push({ id: 'stamp', text: 'REMOVED FROM SERVICE', x0: 140, y0: 300, x1: 940, y1: 560 });
}
const CHECK = { t0: CUT.gauge + .05, t1: CUT.fail - .02, head: 'ROPE CHECKLIST', sub: 'against replacement limits',
  items: ['Broken wires', 'Wear (diameter)', 'Rust', 'Kinks', 'Crushing', 'Birdcage'].map((x, i) => [x, CUT.gauge + .15 + i * .24]) };

// ---------- render(t) ----------
window.DUR = DUR;
window.render = t => {
  floor.visible = false; chRoot.visible = false; gH.visible = false; drv.visible = false; mH.visible = false; chook.g.visible = coil.g.visible = false; hero.visible = false;
  const studio = inStudio(t);
  // ----- crane -----
  for (const o of [run.g, dg.g, dgT.g, pend, cH.root]) o.visible = !studio;
  const hx = HXC, hz = 0, hy = HYf(t), bz = hz - RP;
  dg.g.position.z = bz; dgT.g.position.set(hx + .15, 0, bz); pend.position.set(hx, hy, hz);
  cH.root.position.set(hx, DRUMY, bz); cH.pose(turnsOf(DRUMY - (hy + CSY)), 0);
  for (const sh of dgSh) sh.rotation.z = hy / CRP * .5;
  const manOn = t >= CUT.man && t < CUT.gauge;
  // the lettering on the near girder fades out while the camera is in close on the ropes, so it does not fill the top of the frame
  for (const o of NEARWEB.meshes) if (o.material.map) o.material.opacity = 1 - k01(t, 1.0, 1.7) * (1 - k01(t, 4.1, 4.8));
  load.g.visible = slingP.g.visible = !studio && !manOn;
  insP.g.visible = gauS.visible = manOn;
  if (manOn) { const fx = hx + 3 * CRP; inspector(fx + .52, -.17, -Math.PI / 2 + .35); gauS.position.set(fx, 1.55, 0); }
  // ----- rope close-ups -----
  ropeSt.visible = studio;
  for (const r of ROPES) { r.visible = false; r.position.set(0, 0, 0); }
  const show = (r, k, x = 0, y = 0) => { r.visible = true; r.morphTargetInfluences[0] = k; r.position.set(x, y, 0); };
  calP.g.visible = false; tagG.visible = false;
  { const on = t >= CUT.cage && t < CUT.man, k = k01(t, S.crushing - .1, S.crushing + .45);
    squeeze.forEach((o, i) => { o.visible = on; o.position.set(-1.45 + (i ? 1 : -1) * (.28 + .75 * (1 - k)), 0, 0); }); }
  if (t >= CUT.meet && t < CUT.brk) show(rOpen, k01(t, S.p3 - .1, S.twisted + .5));
  else if (t >= CUT.brk && t < CUT.wear) show(rBroken, k01(t, S.broken - .1, S.broken + .45));
  else if (t >= CUT.wear && t < CUT.rust) { show(rOk, 0, -1.2); show(rWorn, k01(t, S.wear - .1, S.thinner), 1.2); }
  else if (t >= CUT.rust && t < CUT.kink) show(rRust, 0);
  else if (t >= CUT.kink && t < CUT.cage) show(rKink, k01(t, S.bend - .15, S.kink + .15));
  else if (t >= CUT.cage && t < CUT.man) { show(rCrush, k01(t, S.crushing - .1, S.crushing + .45), -1.45); show(rCage, k01(t, S.strands - .1, S.birdcage + .15), 1.2); }
  else if (t >= CUT.gauge && t < CUT.fail) {
    show(rOk, 0); calP.g.visible = true;
    const gap = .48 + 1.0 * (1 - k01(t, CUT.gauge, CUT.gauge + .8)); jaws.forEach((j, i) => j.position.x = (i ? 1 : -1) * gap);
  }
  else if (t >= CUT.fail && t < CUT.wide) {
    const sw = k01(t, S.p11 - .4, S.p11 + .55) * 22.6;            // the new rope follows the old one down, end to end
    if (sw < 22.6) { show(rBroken, 1, 0, -sw); const k = eo(seg(t, S.comes - .2, S.comes + .2)); tagG.visible = k > .01; tagG.position.y = -sw; tagG.scale.setScalar(Math.max(.01, k)); }
    if (sw > 0) show(rNew, 0, 0, 22.6 - sw);
  }
  // ----- highlights -----
  for (const id of Object.keys(REG)) look(id, 0, 0);
  // ----- camera + light rig -----
  const c = Q.get('cam') ? Q.get('cam').split(',').map(Number) : camAt(t);
  if (Math.abs(camera.fov - c[6]) > 1e-4) { camera.fov = c[6]; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V0(c[3], c[4], c[5]);
  const fwd = tgt.clone().sub(camera.position).setY(0).normalize(), side = V0(-fwd.z, 0, fwd.x);
  key.position.copy(tgt).addScaledVector(fwd, -18).addScaledVector(side, -12).add(V0(0, studio ? 14 : 30, 0)); key.target.position.copy(tgt); if (!studio) key.target.position.y = Math.min(tgt.y, 3);
  rim.position.copy(tgt).addScaledVector(fwd, 24).addScaledVector(side, 8).add(V0(0, 10, 0)); rim.target.position.copy(tgt);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  post.composer.render();
  // ----- overlay -----
  texts = [];
  cx.clearRect(0, 0, W, H);
  { const da = dipA(t); if (da > .01) { cx.save(); cx.globalAlpha = Math.min(1, da * 1.2); cx.fillStyle = '#0b0c0e'; cx.fillRect(0, 0, W, H); cx.restore(); } }
  { cx.save(); cx.font = '500 20px JBMono'; cx.fillStyle = 'rgba(241,239,233,.42)'; cx.textAlign = 'right';
    cx.fillText('ILLUSTRATIVE MODEL', W - 64, 108); cx.restore();
    texts.push({ id: 'note', text: 'ILLUSTRATIVE MODEL', x0: W - 400, y0: 88, x1: W - 64, y1: 116, pass: true }); }
  const tag = (txt, v, below, a, b) => drawTag(txt, v, win(t, a, b, .2), below);
  const P3 = (x, y, z = 0) => V0(RO.x + x, RO.y + y, RO.z + z);
  // 0: the hook question
  tag('HOLDS THE LOAD', V0(hx + .4, hy - LD + .2, .6), true, S.holds - .1, 2.2);
  tag('CRANE WIRE ROPE', V0(hx + .4, 5.0, 0), true, 2.3, S.p1 - .2);
  drawQ(V0(hx + .15, 6.2, 0), win(t, S.isq - .1, S.p1 - .15, .25), t);
  drawPill('IS IT SAFE?', win(t, S.isq, S.p1 - .15, .2));
  // 2: meet the inspection
  drawPill('WIRE ROPE INSPECTION', win(t, S.p2 - .15, S.p3 - .3, .2));
  // 3: wires, strands, rope
  if (t >= CUT.meet && t < CUT.brk) {
    drawPill('HOW IT IS BUILT', win(t, S.p3 - .2, CUT.brk, .2));
    const k = rOpen.morphTargetInfluences[0] > .5 ? 1 : 0;
    const at = (w, s) => wirePt(w, s, OPEN, k, V0()).add(RO);
    tag('WIRE', at({ i: 0, j: 0, rho: 4 * RW, a: Math.PI / 2 - KW * 1.9 }, 1.9), false, S.wires - .1, CUT.brk);
    tag('STRAND', at({ i: 2, j: 0, rho: 0, a: 0 }, 1.6), false, S.twisted - .05, CUT.brk);
    tag('WIRE ROPE', P3(.35, -1.45, .5), true, S.together - .1, CUT.brk);
  }
  // 4: broken wires
  if (t >= CUT.brk && t < CUT.wear) {
    drawPill('WARNING SIGN: BROKEN WIRES', win(t, S.p4 - .1, CUT.wear, .2));
    const a = win(t, S.broken, CUT.wear, .2);
    for (const y of [.05, 1.08, -1.08]) ring(P3(.05, y, .75), a, t);
    tag('BROKEN WIRES', P3(.4, -1.2, .5), true, S.broken + .1, CUT.wear);
  }
  // 5: wear
  if (t >= CUT.wear && t < CUT.rust) {
    drawPill('WEAR: THINNER ROPE', win(t, S.p5 - .1, CUT.rust, .2));
    tag('HEALTHY', P3(-1.2, 2.2, .5), false, S.p5, CUT.rust);
    tag('WORN', P3(1.2, 2.2, .4), false, S.wear - .1, CUT.rust);
    drawWidth(P3(-1.71, 0, .3), P3(-.69, 0, .3), win(t, S.wear, CUT.rust, .25));
    const hw = lerp(.51, .39, rWorn.morphTargetInfluences[0]);
    drawWidth(P3(1.2 - hw, 0, .3), P3(1.2 + hw, 0, .3), win(t, S.wear, CUT.rust, .25));
  }
  // 6: rust
  if (t >= CUT.rust && t < CUT.kink) {
    drawPill('CORROSION (RUST)', win(t, S.p6, CUT.kink, .2));
    tag('RUST', P3(-.35, -1.4, .5), true, S.rust2 + .1, S.even);
    tag('INSIDE: CORE AND INNER WIRES', P3(0, 1.15, 0), false, S.inside - .15, CUT.kink);
    drawPlate(['CUTAWAY VIEW'], 1400, win(t, S.even, CUT.kink, .25));
  }
  // 7: kink
  if (t >= CUT.kink && t < CUT.cage) {
    drawPill('KINK: SHARP BEND', win(t, S.p7 - .15, CUT.cage, .2));
    tag('KINK', P3(1.75, 0, .3), false, S.kink - .1, CUT.cage);
    tag('PERMANENT DAMAGE', P3(1.2, -.9, .4), true, S.permanent - .1, CUT.cage);
  }
  // 8: crushing, birdcage
  if (t >= CUT.cage && t < CUT.man) {
    drawPill('CRUSHING · BIRDCAGE', win(t, S.p8 - .1, CUT.man, .2));
    tag('CRUSHED', P3(-1.45, -1.6, .5), true, S.crushing - .05, CUT.man);
    tag('BIRDCAGE', P3(1.2, -2.3, .5), true, S.birdcage - .1, CUT.man);
  }
  // 9: inspector, gauge, checklist
  if (manOn) {
    drawPill('TRAINED INSPECTOR', win(t, S.p9 - .15, CUT.gauge, .2));
    tag('GAUGE', V0(hx + 3 * CRP, 1.66, 0), false, CUT.man + .25, CUT.gauge);
    tag('CHECKLIST', V0(hx + 3 * CRP + .66, .94, .24), true, CUT.man + .4, CUT.gauge);
  }
  if (t >= CUT.gauge && t < CUT.fail) {
    drawList(CHECK, t);
    tag('DIAMETER GAUGE', P3(-1.55, -.3, -.6), true, CUT.gauge + .6, CUT.fail);
    drawPlate(['LIMITS DEPEND ON ROPE TYPE, CRANE DUTY,', "MAKER'S INSTRUCTIONS AND THE STANDARD"], 1356, win(t, S.replacement - .15, CUT.fail, .25));
  }
  // 10, 11: out of service, new rope
  if (t >= CUT.fail && t < CUT.wide) {
    drawPill('FAILS THE CHECK', win(t, S.fails - .15, S.p11 - .15, .2), 196, '#ff4b35');
    tag('DAMAGED ROPE', P3(-.45, 1.9, .5), false, S.p10, S.comes);
    drawStamp(win(t, S.comes, S.p11 - .2, .15), seg(t, S.comes, S.comes + .3));
    drawPill('FIT A NEW ROPE', win(t, S.p11 - .05, CUT.wide, .2));
    tag('NEW ROPE', P3(.45, 0, .5), false, S.p11 + .45, CUT.wide);
    drawPlate(['CORRECT ROPE AS SPECIFIED FOR THE CRANE'], 1400, win(t, S.p11 + .25, CUT.wide, .2));
  }
  if (t >= CUT.wide) tag('NEW ROPE FITTED', V0(hx + .4, hy + 1.2, 0), false, CUT.wide + .1, S.brand - .2);
  // end card: the company logo, large, above the name
  { const a = win(t, S.brand - .05, DUR + 1, .5); if (a > 0) {
    const lw = 250, lh = lw * LOGO.height / LOGO.width, y = 560 - lh;
    cx.save(); cx.globalAlpha = a; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 24; cx.drawImage(LOGO, W / 2 - lw / 2, y, lw, lh); cx.restore();
    texts.push({ id: 'endlogo', text: 'logo', x0: W / 2 - lw / 2, y0: y, x1: W / 2 + lw / 2, y1: y + lh }); } }
  for (const Cd of CARDS) drawCard(Cd, t);
  drawSub(t);
  { const lw = 88, lh = lw * LOGO.height / LOGO.width, x = 60, y = 70;      // company logo, top left, 88 px wide
    cx.save(); cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 8; cx.drawImage(LOGO, x, y, lw, lh); cx.restore();
    texts.push({ id: 'logo', text: 'logo', x0: x, y0: y, x1: x + lw, y1: y + lh, pass: true }); }
};
window.TEXTS = t => { window.render(t); return texts; };
window.CUES = GROUPS.map(g => ({ t0: g.t0, t1: g.t1, text: g.text }));
window.EV = [];
{
  const E_ = window.EV, run_ = (a, b, kind = 'hoist') => E_.push({ t: a, t1: b, type: 'motor', kind });
  const tick = (...ts) => ts.forEach(x => E_.push({ t: x, type: 'tick' }));
  const whoosh = (...ts) => ts.forEach(x => E_.push({ t: x, type: 'whoosh' }));
  const clank = (...ts) => ts.forEach(x => E_.push({ t: x, type: 'clank' }));
  for (const Cd of CARDS) E_.push({ t: Cd.t0, type: 'card' });
  run_(.2, 2.6); run_(CUT.wide, S.brand);
  whoosh(...Object.values(CUT));
  tick(S.isq, S.wires, S.twisted, S.together, S.broken, S.wear, S.thinner, S.inside, S.kink, S.crushing, S.birdcage, ...CHECK.items.map(i => i[1]));
  clank(S.comes + .05, S.p11 + .55);
  E_.push({ t: 0, type: 'music', a: S.p4, b: S.p9, end: S.brand });
}
/* previous film's jib crane scene, unused
load.g.children[0].visible = load.g.children[1].visible = false;      // timber bearers stay off the hanging load
const paint = (c, rough = .5, metal = .2) => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: metal });
const jibBlue = paint(0x5f86ad, .4, .4), wood = paint(0x7a5a3a, .85, 0), skin = paint(0xb98263, .8, 0), cloth = paint(0x34465c, .85, 0), vest = paint(0xe4702c, .7, 0), helmet = paint(0xe8e6df, .35, .1), boot = paint(0x1b1c1f, .7, .1);
const torus = (R, r, m, x, y, z, parent, arc = Math.PI * 2) => { const o = new THREE.Mesh(new THREE.TorusGeometry(R, r, 12, 40, arc), m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
const DEG = Math.PI / 180;

// ---------- layout (illustrative) ----------
const PIV = V0(4.4, 0, 5.0), JH = 3.6, JR = 3.3;                      // pillar position, arm height, arm length
const RMIN = .75, RMAX = 3.05;                                        // trolley travel between the end stops
const TH0 = 14, TH1 = 304;                                            // swing limits (deg): the arm stops before the column beside it
const polar = (th, r, y = 0, c = PIV) => V0(c.x + r * Math.cos(th * DEG), y, c.z - r * Math.sin(th * DEG));
const PICK = { th: 120, r: 2.5 }, PUT = { th: 200, r: 2.3 };
const HPICK = .91, HPUT = 1.73, HCARRY = 2.3;                          // hook block heights

// ---------- jib crane: pillar-mounted or wall-mounted ----------
function makeJib(pre, parent, pivot, wall) {
  const root = new THREE.Group(); root.position.set(pivot.x, 0, pivot.z); parent.add(root);
  const P = (id, p = root) => part(pre + id, p);
  const pil = P('Pillar'), arm = new THREE.Group(); root.add(arm);
  const jb = P('Arm', arm), hd = P('Head', arm), tg = new THREE.Group(); arm.add(tg);
  const tr = P('Trol', tg), hoist = P('Hoist', tg), hb = new THREE.Group(); root.add(hb);
  const hk = P('Hk', hb), ch = P('Chain');
  if (!wall) {
    const m = pil.m;
    box(1.0, .08, 1.0, m(M.dark), 0, .04, 0, pil.g);
    for (const x of [-.38, .38]) for (const z of [-.38, .38]) cyl(.045, .12, m(M.drum), null, x, .11, z, pil.g, 8);
    cyl(.2, JH - .22, m(M.column), null, 0, (JH - .22) / 2, 0, pil.g, 36);
    for (let k = 0; k < 4; k++) { const g = new THREE.Group(); g.rotation.y = k * Math.PI / 2 + Math.PI / 4; pil.g.add(g); box(.26, .42, .035, m(M.column), .3, .28, 0, g); }
    cyl(.27, .12, m(M.dark), null, 0, JH - .2, 0, pil.g, 36);
  } else {
    const m = pil.m;                                                     // two wall brackets carrying the pivot pin
    for (const y of [JH - .3, JH + .8]) { box(.6, .42, .08, m(M.dark), 0, y, -.3, pil.g); box(.24, .1, .34, m(M.column), 0, y, -.12, pil.g);
      for (const x of [-.22, .22]) for (const dy of [-.13, .13]) cyl(.03, .04, m(M.drum), 'z', x, y + dy, -.245, pil.g, 8); }
    cyl(.07, 1.3, m(M.drum), null, 0, JH + .26, 0, pil.g, 20);
  }
  { const m = hd.m, top = JH + .72;                                      // rotating head and tie rod
    cyl(.19, .42, m(M.yellow), null, 0, JH, 0, hd.g, 32);
    cyl(.1, top - JH, m(M.yellow), null, 0, (top + JH) / 2, 0, hd.g, 20);
    const rod = cyl(.03, 1, m(M.steel), null, 0, 0, 0, hd.g, 10); stretch(rod, V0(0, top - .04, 0), V0(2.35, JH + .17, 0));
    box(.14, .09, .07, m(M.dark), 2.35, JH + .2, 0, hd.g);
  }
  { const m = jb.m;                                                      // the jib: an I-beam, the trolley runs on its bottom flange
    box(JR, .05, .26, m(M.yellow), JR / 2, JH + .14, 0, jb.g); box(JR, .05, .26, m(M.yellow), JR / 2, JH - .14, 0, jb.g);
    box(JR, .24, .05, m(M.yellow), JR / 2, JH, 0, jb.g);
    box(.06, .34, .3, m(M.stripe), JR, JH, 0, jb.g);
    for (const x of [RMIN - .28, RMAX + .2]) box(.07, .1, .3, m(M.orange), x, JH - .2, 0, jb.g);
  }
  { const m = tr.m;                                                      // hoist trolley
    for (const sz of [-1, 1]) { box(.4, .3, .035, m(M.dark), 0, JH - .22, sz * .165, tr.g);
      for (const x of [-.12, .12]) cyl(.065, .07, m(M.wheel), 'z', x, JH - .1, sz * .11, tr.g, 20); }
    box(.14, .08, .34, m(M.dark), 0, JH - .34, 0, tr.g);
    const h = hoist.m;                                                   // electric chain hoist (one common choice)
    box(.34, .26, .3, h(jibBlue), 0, JH - .52, 0, hoist.g);
    cyl(.12, .2, h(M.dark), 'x', .27, JH - .52, 0, hoist.g, 28);
    box(.05, .2, .31, h(M.orange), -.19, JH - .52, 0, hoist.g);
  }
  torus(.09, .03, hk.m(M.drum), 0, -.23, 0, hk.g, Math.PI * 1.6).rotation.z = Math.PI * .7;
  box(.17, .22, .13, hk.m(M.yellow), 0, 0, 0, hk.g); cyl(.03, .1, hk.m(M.drum), null, 0, -.14, 0, hk.g, 12);
  const chain = cyl(.018, 1, ch.m(M.sling), null, 0, 0, 0, ch.g, 8);
  const cable = cyl(.012, 1, ch.m(M.dark), null, 0, 0, 0, ch.g, 6), btn = box(.09, .22, .07, ch.m(M.orange), 0, 0, 0, ch.g);
  return {
    root, arm, hb,
    pose(th, r, hy) {
      arm.rotation.y = th * DEG; tg.position.x = r;
      const x = r * Math.cos(th * DEG), z = -r * Math.sin(th * DEG);
      hb.position.set(x, hy, z); hb.rotation.y = th * DEG;
      stretch(chain, V0(x, JH - .62, z), V0(x, hy + .1, z));
      const px = x + .58 * Math.sin(th * DEG), pz = z + .58 * Math.cos(th * DEG);
      stretch(cable, V0(px, JH - .6, pz), V0(px, 1.5, pz)); btn.position.set(px, 1.4, pz);
    },
  };
}
const jibG = new THREE.Group(); scene.add(jibG);
const jib = makeJib('j_', jibG, PIV, false);
// the building column beside the jib, on its own for the top view (where the runway above it is hidden)
const tcol = part('tcol'); box(.46, RY - .8, .46, tcol.m(M.column), 7.05, (RY - .8) / 2, 6, tcol.g); box(.7, .06, .7, tcol.m(M.column), 7.05, .03, 6, tcol.g);

// ---------- workstation: a machine with a fixture, a pallet of parts ----------
const MP = polar(PUT.th, PUT.r), PP = polar(PICK.th, PICK.r);
const mc = part('mc'); mc.g.position.copy(MP);
const spindle = new THREE.Group();
{ const m = mc.m, G = mc.g;
  box(1.5, .8, .95, m(M.motor), -.2, .4, 0, G); box(1.56, .08, 1.0, m(M.dark), -.2, .04, 0, G);
  box(1.1, .12, .9, m(M.drum), 0, .89, 0, G); torus(.3, .025, m(M.dark), 0, .955, 0, G).rotation.x = Math.PI / 2;
  box(.28, 1.3, .5, m(M.motor), -.8, 1.45, 0, G); box(.36, .34, .44, m(M.motor), -.62, 1.93, 0, G);
  spindle.position.set(-.48, 1.66, 0); G.add(spindle); cyl(.07, .24, m(M.drum), null, 0, 0, 0, spindle, 16); box(.17, .05, .03, m(M.orange), 0, -.03, 0, spindle);
  box(.3, .36, .06, m(M.dark), .3, .62, .5, G); cyl(.035, .03, m(M.orange), 'z', .23, .7, .535, G, 16); box(.16, .06, .02, m(helmet), .33, .55, .535, G);
}
const pal = part('pal'); pal.g.position.copy(PP);
for (const z of [-.3, 0, .3]) box(.95, .06, .24, pal.m(wood), 0, .13, z, pal.g);
for (const x of [-.4, .4]) box(.12, .1, .84, pal.m(wood), x, .05, 0, pal.g);
const wpP = part('wp'), wp = new THREE.Group(); wpP.g.add(wp);
{ const m = wpP.m;                                                     // the part: a heavy round blank with a lifting eye
  cyl(.34, .3, m(M.coil), null, 0, 0, 0, wp, 48); cyl(.17, .06, m(M.drum), null, 0, .17, 0, wp, 32);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; cyl(.035, .012, m(M.dark), null, .255 * Math.cos(a), .152, .255 * Math.sin(a), wp, 12); }
  torus(.07, .022, m(M.orange), 0, .24, 0, wp);
}

// ---------- worker ----------
const manP = part('man');
const man = (() => {
  const g = new THREE.Group(); manP.g.add(g); const m = manP.m;
  const legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * .13, .86, 0); g.add(l); cyl(.085, .8, m(cloth), null, 0, -.4, 0, l, 16); box(.17, .11, .28, m(boot), 0, -.8, .05, l); return l; });
  cyl(.22, .62, m(vest), null, 0, 1.17, 0, g, 24, .18); cyl(.205, .05, m(helmet), null, 0, 1.12, 0, g, 24);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.14, 24, 18), m(skin)); head.position.y = 1.64; head.castShadow = true; g.add(head);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(.165, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m(M.yellow)); hat.position.y = 1.68; hat.castShadow = true; g.add(hat);
  cyl(.19, .025, m(M.yellow), null, 0, 1.685, .02, g, 24);
  const arms = [-1, 1].map(() => ({ up: cyl(.058, 1, m(vest), null, 0, 0, 0, manP.g, 12), lo: cyl(.048, 1, m(cloth), null, 0, 0, 0, manP.g, 12), hand: new THREE.Mesh(new THREE.SphereGeometry(.06, 14, 10), m(skin)) }));
  arms.forEach(a => manP.g.add(a.hand));
  return {
    // at (x, z), facing yaw; hands = two world points or null (arms at the sides)
    pose(x, z, yaw, hands, k, step) {
      g.position.set(x, 0, z); g.rotation.y = yaw;
      legs.forEach((l, i) => l.rotation.x = (i ? 1 : -1) * step);
      g.updateMatrixWorld(true);
      arms.forEach((a, i) => {
        const s = i ? 1 : -1, sh = g.localToWorld(V0(s * .27, 1.4, 0)), rest = g.localToWorld(V0(s * .34, .83, .04));
        const hand = hands ? rest.clone().lerp(hands[i], k) : rest, el = sh.clone().lerp(hand, .5); el.y -= .1;
        stretch(a.up, sh, el); stretch(a.lo, el, hand); a.hand.position.copy(hand);
      });
    },
  };
})();

// ---------- wall-mounted jib, built away from the bay, shown only in its shots ----------
const WZ = -75, WPIV = V0(0, 0, WZ);
const wallG = new THREE.Group(); scene.add(wallG);
const wjib = makeJib('w_', wallG, WPIV, true);
{ const wl = part('wWall', wallG);
  box(9, 7.6, .3, wl.m(paint(0x6b7078, .9, 0)), 0, 3.8, WZ - .49, wl.g);
  for (const x of [-3.6, 3.6]) box(.4, 7.6, .14, wl.m(M.column), x, 3.8, WZ - .3, wl.g);
  box(9, .14, .03, wl.m(M.yellow), 0, 1.0, WZ - .33, wl.g);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(22, 18), new THREE.MeshStandardMaterial({ color: 0x43464b, roughness: .9 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -.004, WZ + 8.3); fl.receiveShadow = true; wallG.add(fl);
  box(1.3, .8, .8, wl.m(M.motor), -1.2, .4, WZ + 2.2, wl.g); box(1.34, .08, .84, wl.m(M.drum), -1.2, .84, WZ + 2.2, wl.g);
}

// ================= motion (all times from the spoken words) =================
const REV = S.p2 - .45;                                                // the jib is revealed just before "Meet"
const W1a = S.or4 - .08, W1b = S.p5 - .14;                             // wall shot 1: "or fixed to a wall"
const TVa = S.p7 - .15, TVb = S.p8 - .2;                               // top view
const W2a = S.e9 + .12, W2b = S.p10 + .7;                              // wall comparison
const shot = t => (t >= W1a && t < W1b) ? 'wall' : (t >= W2a && t < W2b) ? 'wall2' : (t >= TVa && t < TVb) ? 'top' : 'main';
const dipA = t => Math.max(0, ...[W1a, W1b, TVa, TVb, S.p9 - .1, W2a, W2b].map(c => 1 - Math.abs(t - c) / .14));
const kv = ks => { const f = track(ks.map(([t, v]) => [t, [v]])); return t => f(t)[0]; };

// jib: swing angle, trolley radius, hook height
const L0 = S.lifts - .15, L1 = S.lifts + .6, M1 = S.place - .15, D1 = S.place + .5;      // lift, carry, set down
const JTH = kv([[0, 200], [S.p5 - .2, 180], [S.p6, 180], [S.swings - .2, 185], [S.pivot + .1, 250], [S.e6 + .5, 165], [TVa, TH0],
  [S.cover - .1, TH0], [S.around + .3, TH1], [TVb - .001, TH1], [TVb, PICK.th], [L1, PICK.th], [M1, PUT.th],
  [S.p9 + .3, PUT.th], [S.e9, 150], [W2b, 150], [W2b + 1.6, 122], [S.brand + .4, 122], [DUR, 196]]);
const JRR = kv([[0, 2.4], [S.p5 - .2, 2.0], [S.hoist5, 2.0], [S.closer - .15, 2.95], [S.closer + .65, .9], [S.farther, .9], [S.e5 + .4, 2.9], [S.p6 + .3, 2.5],
  [TVa, 2.6], [TVb - .001, 2.6], [TVb, PICK.r], [L1, PICK.r], [M1, PUT.r], [W2b, PUT.r], [W2b + 1.6, 2.5], [DUR, 2.2]]);
const JHY = kv([[0, 2.2], [TVb - .001, 2.2], [TVb, HPICK], [L0, HPICK], [L1, HCARRY], [M1, HCARRY], [D1, HPUT], [D1 + .35, HPUT], [D1 + 1.0, 2.4], [W2b, 2.4], [W2b + 1.6, 1.3], [S.brand + .4, 2.3], [DUR, 2.3]]);
// overhead crane: bridge along the runway, trolley across the bridge
const BZ = kv([[0, -5.5], [S.e0 + .8, -4.4], [S.p2, -6.5], [S.p5, -5], [S.p8, -6], [S.p9, -5.5], [S.e9, -8], [W2b, -6], [DUR, -3.8]]);
const BX = kv([[0, -1.6], [S.e0, -.6], [S.e1, -2.4], [S.p5, -1], [S.p8, -2.2], [S.p9, -2], [S.e9, .8], [W2b, -.4], [DUR, -2]]);
const OHY = 4.4;

// cameras [px, py, pz, tx, ty, tz, fov]
const CAMA = track([
  [0, [-1.6, 8.2, 21, 1.2, 1.7, 0, 52]],
  [S.e0 + .3, [-.6, 7.4, 19.5, 1.4, 1.7, 1, 52]],
  [S.welcome + 1.2, [.8, 9, 24, .5, 6.8, -4, 52]],                      // title card above the crane
  [S.e1 - .4, [.4, 8.8, 23, .7, 6.6, -3, 52]],
  [S.p2 + .2, [-1.8, 4.8, 15.4, 2.9, 2.3, 5, 50]],                      // the jib at its workstation
  [S.e3 + .2, [-.8, 4.7, 13.8, 2.9, 2.8, 5.2, 48]],
  [S.pillar, [.2, 3.7, 15.2, 3.2, 2.2, 5, 46]],                        // pillar from floor to arm
  [W1b - .001, [.4, 3.7, 15, 3.2, 2.2, 5, 46]],
  [W1b, [2.3, 3.9, 15.4, 2.75, 2.75, 5, 42]],                          // side on: trolley travel
  [S.e5 + .4, [2.9, 3.9, 15.2, 2.75, 2.75, 5, 42]],
  [S.swings, [-1.2, 8.4, 15.5, 3.6, 2.5, 4.9, 50]],                    // the swing
  [TVa, [-.8, 9, 15, 3.8, 2.3, 4.9, 50]],
  [TVb, [.2, 6.0, 13.4, 2.9, 1.7, 4.2, 48]],                           // lift and place
  [S.operator, [.2, 5.6, 13.2, 2.75, 1.6, 4.6, 46]],
  [D1, [.3, 4.9, 12.4, 2.6, 1.6, 5.3, 44]],
  [S.p9 - .101, [.3, 4.9, 12.4, 2.6, 1.6, 5.3, 44]],
  [S.p9 - .1, [.4, 9.0, 22.5, .9, 3.8, -.5, 52]],                       // cut: overhead crane free for other jobs
  [S.p9 + .9, [.6, 9.4, 23.5, .9, 3.9, -1, 52]],
  [W2b - .001, [1.0, 9.2, 23, .9, 3.9, -1, 52]],
  [W2b, [-1.8, 8.0, 20.5, 1.4, 3.3, 0, 52]],                           // payoff: both cranes working
  [S.brand - .3, [-1.4, 8.0, 20.5, 1.4, 3.4, 0, 52]],
  [S.brand + .8, [0, 11, 27, .8, 9.0, -1, 52]],                        // cranes sit low in frame under the end card
  [DUR, [.2, 11.2, 27.5, .8, 9.1, -1, 52]],
]);
const CAMW1 = track([[W1a, [5.6, 4.6, 10.6, .4, 2.7, 1.3, 44]], [W1b, [4.8, 4.5, 10.8, .4, 2.7, 1.3, 44]]]);
const CAMW2 = track([[W2a, [3.6, 12, 12.5, 0, 1.9, 1.3, 46]], [W2b, [2.6, 12.4, 12.2, 0, 1.9, 1.3, 46]]]);
const CAMT = track([[TVa, [4.6, 27.5, 5.62, 4.6, 3.6, 5.6, 38]], [TVb, [4.6, 26, 5.62, 4.6, 3.6, 5.6, 38]]]);

function drawPill(txt, a, y = 196) {
  if (a <= 0) return;
  cx.save(); cx.globalAlpha = a; cx.font = '800 38px Inter'; if ('letterSpacing' in cx) cx.letterSpacing = '2px';
  const tw = cx.measureText(txt).width, w = tw + 72, h = 74, x = W / 2 - w / 2;
  cx.fillStyle = 'rgba(12,13,15,.82)'; cx.beginPath(); cx.roundRect(x, y, w, h, 37); cx.fill(); cx.strokeStyle = ACC; cx.lineWidth = 3; cx.stroke();
  cx.fillStyle = INK; cx.textAlign = 'center'; cx.fillText(txt, W / 2, y + 51); cx.restore();
  texts.push({ id: 'pill ' + txt, text: txt, x0: x, y0: y, x1: x + w, y1: y + h });
}
// area the hook can reach: between the trolley end positions, from angle a0 to a1
function drawSector(c, y, a0, a1, a) {
  if (a <= 0 || a1 - a0 < 1) return;
  const n = 80, pt = (th, r) => project(polar(th, r, y, c));
  cx.save(); cx.globalAlpha = a; cx.beginPath();
  for (let k = 0; k <= n; k++) { const p = pt(lerp(a0, a1, k / n), RMAX); k ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y); }
  for (let k = n; k >= 0; k--) { const p = pt(lerp(a0, a1, k / n), RMIN); cx.lineTo(p.x, p.y); }
  cx.closePath(); cx.fillStyle = 'rgba(255,107,61,.3)'; cx.fill(); cx.strokeStyle = ACC; cx.lineWidth = 6; cx.setLineDash([18, 12]); cx.stroke(); cx.restore();
}
// curved double-headed arrow along the swing
function drawSwing(c, y, r, a0, a1, a) {
  if (a <= 0) return;
  const pts = []; for (let k = 0; k <= 30; k++) pts.push(project(polar(lerp(a0, a1, k / 30), r, y, c)));
  cx.save(); cx.globalAlpha = a; cx.strokeStyle = cx.fillStyle = ACC; cx.lineWidth = 10; cx.lineCap = 'round'; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  cx.beginPath(); pts.slice(1, -1).forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.stroke();
  for (const [b, q] of [[pts[30], pts[27]], [pts[0], pts[3]]]) {
    const L = Math.hypot(b.x - q.x, b.y - q.y) || 1, ux = (b.x - q.x) / L, uy = (b.y - q.y) / L, h = 32;
    cx.beginPath(); cx.moveTo(b.x + ux * 6, b.y + uy * 6); cx.lineTo(b.x - ux * h - uy * h * .6, b.y - uy * h + ux * h * .6); cx.lineTo(b.x - ux * h + uy * h * .6, b.y - uy * h - ux * h * .6); cx.fill();
  }
  cx.restore();
}

// ---------- render(t) ----------
window.DUR = DUR;
window.render = t => {
  const sh = shot(t), wallShot = sh === 'wall' || sh === 'wall2', topV = sh === 'top';
  floor.visible = false; chRoot.visible = false; gH.visible = false; drv.visible = false; mH.visible = false; chook.g.visible = coil.g.visible = false; hero.visible = false;
  // ----- overhead crane -----
  const bz = BZ(t), bx = BX(t);
  dg.g.position.z = bz; dgT.g.position.set(bx + .15, 0, bz); pend.position.set(bx, OHY, bz + RP);
  cH.root.position.set(bx, DRUMY, bz); cH.pose(turnsOf(DRUMY - (OHY + CSY)), 0);
  for (const w of TW) w.g.rotation.x = bz / WR;
  for (const w of dgWheels) w.rotation.x = bx / WRT;
  dg.g.visible = dgT.g.visible = pend.visible = cH.root.visible = run.g.visible = !topV && !wallShot;
  tcol.g.visible = topV;
  if ((t >= W1b && t < TVa) || (t >= TVb && t < S.p9 - .1)) dg.g.visible = dgT.g.visible = pend.visible = cH.root.visible = false;   // jib close-ups: nothing crowding the frame
  // ----- jib -----
  const th = JTH(t), r = JRR(t), hy = JHY(t);
  jibG.visible = t >= REV && !wallShot;
  jib.root.scale.y = Math.max(.02, eo(seg(t, REV, REV + .75)));
  jib.pose(th, r, hy);
  const wth = sh === 'wall' ? lerp(232, 325, ss(seg(t, W1a, W1b))) : lerp(197, 343, ss(seg(t, W2a + .1, W2b - .2)));
  wallG.visible = wallShot; wjib.pose(wth, 2.3, 2.2);
  // ----- workstation, part, worker -----
  mc.g.visible = pal.g.visible = wpP.g.visible = manP.g.visible = !wallShot;
  spindle.rotation.y = t > D1 + .8 ? (t - D1 - .8) * 9 : 0;
  if (t < L0) wp.position.set(PP.x, .31, PP.z);
  else if (t < D1) wp.position.copy(polar(th, r, Math.max(hy - .6, .31)));
  else wp.position.set(MP.x, HPUT - .6, MP.z);
  // worker: waits at the machine, walks to the pallet, guides the part across, then works at the machine
  const wait = V0(MP.x + .15, 0, MP.z + .92), beside = V0(wp.position.x + .86, 0, wp.position.z + .28);   // clear of the machine
  let mx = wait.x, mz = wait.z, yaw = Math.PI, hands = null, hk = 0, step = 0;
  if (t >= TVb && t < D1 + .5) {
    mx = beside.x; mz = beside.z; yaw = Math.atan2(wp.position.x - mx, wp.position.z - mz);
    const d = V0(wp.position.x - mx, 0, wp.position.z - mz).normalize(), sd = V0(d.z, 0, -d.x);
    hands = [-1, 1].map(s => wp.position.clone().addScaledVector(d, -.3).addScaledVector(sd, s * .24));
    hk = ss(seg(t, TVb, TVb + .4)) * (1 - ss(seg(t, D1 + .1, D1 + .5)));
    if (t > L1 && t < M1) step = .28 * Math.sin((t - L1) * 9);
  } else if (t >= D1 + .5) {
    const b = V0(MP.x + .86, 0, MP.z + .28), k = ss(seg(t, D1 + .5, D1 + 1.1));
    mx = lerp(b.x, wait.x, k); mz = lerp(b.z, wait.z, k);
    hands = [V0(wait.x + .22, 1.02, MP.z + .48), V0(wait.x - .2, 1.02, MP.z + .48)]; hk = ss(seg(t, D1 + .9, D1 + 1.4));
  }
  man.pose(mx, mz, yaw, hands, hk, step);
  // ----- highlights (a part glows on the word that names it) -----
  const pulse = .75 + .25 * Math.sin(t * 6), mx2 = (...p) => Math.max(...p);
  const HI = {};
  HI.j_Arm = mx2(win(t, S.p2, S.p3, .25) * .5, win(t, S.arm3 - .1, S.p4, .25), win(t, S.p4, S.supported + .4, .2) * .6, win(t, S.swings - .1, S.e6 + .3, .2) * .5);
  HI.j_Pillar = mx2(win(t, S.p2, S.p3, .25) * .5, win(t, S.pillar - .15, W1b, .2));
  HI.j_Head = win(t, S.pivot - .15, S.e6 + .5, .2);
  HI.j_Trol = HI.j_Hoist = win(t, S.hoist5 - .1, S.closer + .3, .25) * .8;
  HI.w_Arm = HI.w_Pillar = win(t, S.wall4 - .15, W1b + .2, .2) * .6;
  for (const id of Object.keys(REG)) look(id, (HI[id] || 0) * pulse * .8, 0);
  // ----- camera + light rig -----
  let c;
  if (Q.get('cam')) c = Q.get('cam').split(',').map(Number);
  else if (wallShot) { c = (sh === 'wall' ? CAMW1 : CAMW2)(t).slice(); c[2] += WZ; c[5] += WZ; }
  else c = (topV ? CAMT : CAMA)(t);
  if (Math.abs(camera.fov - c[6]) > 1e-4) { camera.fov = c[6]; camera.updateProjectionMatrix(); }
  camera.position.set(c[0], c[1], c[2]); camera.up.set(0, topV ? 0 : 1, topV ? -1 : 0); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  const tgt = V0(c[3], c[4], c[5]);
  const fwd = topV ? V0(0, 0, -1) : tgt.clone().sub(camera.position).setY(0).normalize(), side = V0(-fwd.z, 0, fwd.x);
  key.position.copy(tgt).addScaledVector(fwd, -18).addScaledVector(side, -12).add(V0(0, 30, 0)); key.target.position.copy(tgt).setY(Math.min(tgt.y, 3));
  rim.position.copy(tgt).addScaledVector(fwd, 24).addScaledVector(side, 8).add(V0(0, 10, 0)); rim.target.position.copy(tgt);
  key.target.updateMatrixWorld(); rim.target.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  post.composer.render();
  // ----- overlay -----
  texts = [];
  cx.clearRect(0, 0, W, H);
  if (topV) drawSector(PIV, JH, TH0, t < S.cover - .1 ? TH0 : clamp(th, TH0, TH1), win(t, S.cover - .1, TVb + .3, .2));
  if (sh === 'wall2') drawSector(WPIV, JH, 197, Math.max(197, wth), 1);
  { const da = dipA(t); if (da > .01) { cx.save(); cx.globalAlpha = Math.min(1, da * 1.2); cx.fillStyle = '#0b0c0e'; cx.fillRect(0, 0, W, H); cx.restore(); } }
  { cx.save(); cx.font = '500 20px JBMono'; cx.fillStyle = 'rgba(241,239,233,.42)'; cx.textAlign = 'right';
    cx.fillText('ILLUSTRATIVE MODEL', W - 64, 108); cx.restore();
    texts.push({ id: 'note', text: 'ILLUSTRATIVE MODEL', x0: W - 400, y0: 88, x1: W - 64, y1: 116, pass: true }); }
  const tag = (txt, v, below, a, b) => drawTag(txt, v, win(t, a, b, .2), below);
  const J = (x, y, z = 0) => jib.arm.localToWorld(V0(x, y, z));
  if (sh === 'main') {
    // 0: overhead crane busy, worker waiting
    tag('OVERHEAD CRANE: BUSY', V0(bx, TRAIL + 1.1, bz), false, S.a0, S.welcome - .25);
    tag('WORKER WAITING', V0(mx, 1.85, mz), false, S.one - .1, S.welcome - .25);
    // 2-4
    drawPill('JIB CRANE', win(t, S.jib2 - .15, S.p3 + .1, .2));
    tag('JIB (THE ARM)', J(1.8, JH + .2), false, S.arm3 - .1, S.p4);
    tag('FLOOR PILLAR', V0(PIV.x, 1.6, PIV.z + .2), true, S.pillar - .1, W1a + .2);
    tag('ARM', J(1.6, JH + .2), false, S.p4 + .1, W1a + .2);
    // 5: trolley travel
    drawPill('HOIST ALONG THE ARM', win(t, S.hoist5 - .1, S.e5 + .45, .25));
    tag('HOIST ON A TROLLEY', J(r, JH - .7, .2), true, S.hoist5 - .1, S.closer - .2);
    if (t > S.hoist5) drawAxis(J(RMIN, JH + .95), J(RMAX, JH + .95), '', win(t, S.closer - .25, S.e5 + .45, .2), true, 11);
    { const q = polar(th, r, hy - .35);
      tag('CLOSER', q, true, S.closer, S.farther - .1);
      tag('FARTHER AWAY', q, true, S.farther, S.e5 + .45); }
    // 6: swing
    drawSwing(PIV, JH + .9, 1.9, 145, 255, win(t, S.swings - .15, S.e6 + .4, .2));
    drawPill('THE ARM SWINGS', win(t, S.swings - .1, S.e6 + .45, .25));
    tag('PIVOT', V0(PIV.x, JH + .75, PIV.z), false, S.pivot - .2, S.e6 + .5);
    drawNote('SWING AND TRAVEL MAY BE MANUAL OR MOTORISED', 1400, win(t, S.swings, S.e6 + .5, .25));
    // 8: lift and place
    drawPill(t < L1 ? 'HOIST LIFTS THE PART' : t < S.guides - .1 ? 'SWING TO THE MACHINE' : 'GUIDE INTO PLACE', win(t, S.p8 - .05, S.e8 + .5, .2));
    tag('PART', V0(wp.position.x, wp.position.y - .2, wp.position.z + .2), true, S.lifts - .2, S.operator - .1);
    tag('OPERATOR', V0(mx, 1.9, mz), false, S.operator - .05, S.e8 + .5);
    // 9: overhead crane free
    tag('OVERHEAD CRANE: FREE FOR OTHER JOBS', V0(bx, TRAIL + 1.1, bz), false, S.free - .3, W2a + .2);
    tag('JIB SERVES THIS STATION', V0(PIV.x - 1, JH + .9, PIV.z), false, S.free - .1, W2a + .2);
    // 10: both at work
    tag('OVERHEAD CRANE', V0(bx, TRAIL + 1.1, bz), false, W2b + .1, S.brand - .2);
    tag('JIB CRANE', V0(PIV.x - 1, JH + .9, PIV.z), false, W2b + .1, S.brand - .2);
  } else if (topV) {
    drawPill('TOP VIEW: HOOK REACH', win(t, TVa, TVb + .3, .2));
    tag('PILLAR', V0(PIV.x, JH, PIV.z + .6), true, TVa + .2, S.semi);
    tag('WORKSTATION', V0(MP.x, 1, MP.z + .5), true, S.around - .5, TVb + .3);
    tag('COLUMN', V0(7.05, RY - .8, 6.2), true, S.cover, TVb + .3);
    drawNote('SWING RANGE VARIES WITH DESIGN AND SITE', 1330, win(t, S.semi, TVb + .3, .25));
    drawNote('THE ARM STOPS BEFORE THE COLUMN', 1374, win(t, S.circle - .2, TVb + .3, .25));
  } else if (sh === 'wall') {
    drawPill('OR FIXED TO A WALL', 1);
    tag('WALL BRACKETS', V0(0, JH + .95, WZ - .2), false, W1a, W1b + .2);
    tag('ARM', wjib.arm.localToWorld(V0(1.5, JH + .2, 0)), false, W1a, W1b + .2);
  } else {
    drawPill('COMPARE: WALL-MOUNTED JIB', 1);
    tag('WALL', V0(-2, JH + 1.2, WZ - .3), false, W2a, W2b + .2);
    drawNote('SWINGS UP TO ABOUT A HALF CIRCLE, STOPPING SHORT OF THE WALL', 1330, win(t, W2a + .1, W2b + .2, .2));
    drawNote('PILLAR JIBS CAN OFTEN TURN FURTHER', 1374, win(t, W2a + .1, W2b + .2, .2));
  }
  // end card: the company logo, large, above the name
  { const a = win(t, S.brand - .05, DUR + 1, .5); if (a > 0) {
    const lw = 250, lh = lw * LOGO.height / LOGO.width, y = 560 - lh;
    cx.save(); cx.globalAlpha = a; cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 24; cx.drawImage(LOGO, W / 2 - lw / 2, y, lw, lh); cx.restore();
    texts.push({ id: 'endlogo', text: 'logo', x0: W / 2 - lw / 2, y0: y, x1: W / 2 + lw / 2, y1: y + lh }); } }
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
  const E_ = window.EV, run = (a, b, kind = 'hoist') => E_.push({ t: a, t1: b, type: 'motor', kind });
  const tick = (...ts) => ts.forEach(x => E_.push({ t: x, type: 'tick' }));
  for (const C of CARDS) E_.push({ t: C.t0, type: 'card' });
  E_.push({ t: .2, t1: S.e0, type: 'roll' }); run(.2, S.e0, 'ct');
  E_.push({ t: S.e1 - .3, type: 'whoosh' }, { t: REV + .7, type: 'clank' }); tick(S.arm3, S.pillar);
  E_.push({ t: W1a, type: 'whoosh' }, { t: W1b, type: 'whoosh' });
  run(S.closer - .15, S.closer + .65, 'ct'); run(S.farther, S.e5 + .4, 'ct'); tick(S.hoist5);
  E_.push({ t: S.swings - .2, type: 'whoosh' }); tick(S.pivot);
  E_.push({ t: TVa, type: 'whoosh' }); tick(S.semi, S.circle); E_.push({ t: TVb, type: 'whoosh' });
  run(L0, L1); run(L1, M1, 'ct'); run(M1, D1); E_.push({ t: D1, type: 'clank' });
  E_.push({ t: S.p9, type: 'whoosh' }, { t: S.p9, t1: S.e9, type: 'roll' }, { t: W2a, type: 'whoosh' }, { t: W2b, type: 'whoosh' });
  run(W2b + .1, S.brand, 'hoist'); tick(S.free);
  E_.push({ t: 0, type: 'music', a: S.p3, b: S.p8, end: S.brand });
}
*/
const LOGO = new Image(); LOGO.src = 'brand/company-logo-transparent.png'; await LOGO.decode();
await document.fonts.ready;
window.render(Number(Q.get('t') || 0));
window.READY = true;
