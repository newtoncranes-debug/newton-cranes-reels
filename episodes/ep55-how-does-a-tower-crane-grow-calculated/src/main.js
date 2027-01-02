// How does a tower crane grow with the building, with the calculations? 1080x1920. Scene of ep41, engineering overlays of ep50. A miniature on its own blueprint: the crane carries floor pieces, climbs, and carries on.
// Style after the client's reference, approved 2 Jan 2027: bright pale studio, a town of plain white models, realistic yellow crane, white tags, navy and red lettering.
// The picture is a pure function of t; t below 0 is the lead-in for the loop. Illustrative: sizes, strokes, weights and speeds are not a real model's.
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
camera.far = 320;
const L = 12, WARP = 5 * L, N = 10, SL = 1.15, world = group(scene), rnd = mulberry(7);       // span length, pieces per span, piece length (1 unit is about 2 m)
const CAP_Y = 6, BY = 6.16, HUP = .45, GY = 15.4;                                // pier cap top, deck underside when seated, how much higher it hangs, girder underside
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
const LOOP = 5 * L;                                               // the camera ends five spans further on; everything the first frame sees repeats there
// ---------- the desk: wood, a blueprint sheet with the tower's plan, drawing tools, white clay neighbours ----------
const ZC = 0, SH = 1.5, N0 = 14, MT0 = N0 * SH, FX = -6.8, FZ = -4.1, NK = 9, F0 = 11, NF = F0 + 2 + NK;   // mast section and floor height, sections at the start, mast top, building centre
camera.near = .3; camera.far = 420; scene.fog = null;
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
const clay = mat('#dce1e7', 0, .88), clay2 = mat('#c6cdd6', 0, .9);
const PIC = { x: 11.6, z: 17.5, w: 5.9, h: 5.9 * 16 / 9 }, NAVY = '#14264a', HAZE = '#dfe7ef';                  // framed picture used for the loop; colour of the far distance
{
  // bright studio: pale floor that melts into a white sky, so nothing competes with the crane
  scene.fog = new THREE.Fog(HAZE, 52, 150);
  const fl = add(world, new THREE.PlaneGeometry(700, 700), mat('#a9b3c0', 0, .95), 0, -.1, 0); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
  const room = canvasTex(16, 1024, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#ffffff'); l.addColorStop(.36, '#fbfcfe'); l.addColorStop(.5, HAZE); l.addColorStop(1, HAZE); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(280, 40, 24), new THREE.MeshBasicMaterial({ map: room, side: THREE.BackSide, depthWrite: false, fog: false })); sky.renderOrder = -5; world.add(sky); noAO.push(sky);
  // the picture board at the front right: navy frame, white sheet
  const pb = group(world), nv = paint(NAVY); box(pb, PIC.w, .04, PIC.h, clay, PIC.x, -.085, PIC.z); for (const s of [-1, 1]) { box(pb, .16, .14, PIC.h + .5, nv, PIC.x + s * (PIC.w / 2 + .17), -.03, PIC.z); box(pb, PIC.w + .5, .14, .16, nv, PIC.x, -.03, PIC.z + s * (PIC.h / 2 + .17)); } bake(pb);
  // the town in plain white: simple masses on raised blocks, no windows, no colour; higher further away
  const ct = group(world), q = mulberry(21), P = 15, tree = (x, z, s = 1) => { cyl(ct, .07 * s, .7 * s, clay2, 'y', x, .3 * s, z); const o = add(ct, new THREE.IcosahedronGeometry(.62 * s, 2), clay, x, 1.1 * s, z); o.scale.y = 1.15; };
  const house = (x, z, w, h, d) => {
    const k = q(); box(ct, w, h, d, clay, x, h / 2, z); box(ct, w * .96, .14, d * .96, clay2, x, h + .04, z);
    for (let y = 1.5; y < h - .6; y += 1.5) bx(ct, w + .07, .07, d + .07, clay2, x, y, z);
    if (k < .4) { const n = h * (.15 + .25 * q()); box(ct, w * .6, n, d * .6, clay, x - w * .08, h + n / 2, z); } else if (k < .6) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, w * .32); s.closePath(); add(ct, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), clay, x, h, z - d / 2); } else { box(ct, .8, .5, .7, clay2, x + w * .25, h + .25, z + d * .2); cyl(ct, .4, .9, clay2, 'y', x - w * .25, h + .45, z - d * .2); }
  };
  for (let i = -9; i <= 9; i++) for (let j = -10; j <= 4; j++) {
    const x = i * P, z = j * P - 2; if (Math.abs(x) < 20 && z > -24 && z < 40) continue;            // the site and the camera's path stay free
    const far = Math.hypot(x, z), hi = z > 5 ? 3.5 : clamp(3 + (far - 20) * .16, 3, 15); box(ct, 12.2, .24, 12.2, clay2, x, 0, z);
    if (q() < .12) { for (let n = 0; n < 9; n++) tree(x + (q() - .5) * 10, z + (q() - .5) * 10, 1.3); continue; }
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (q() < .12) { tree(x + a * 3, z + b * 3, 1.5); continue; } house(x + a * 2.9, z + b * 2.9, 3.6 + q() * 1.6, hi * (.45 + q() * .75), 3.6 + q() * 1.6); }
    if (q() < .6) { const u = x + P / 2, v = z + (q() - .5) * 9; box(ct, 1, .9, 2.4, clay, u, .5, v); box(ct, .95, .7, .8, clay2, u, .4, v + 1.7); }
  }
  // low models in the foreground, clear of the stock yard, the picture board and the camera
  for (const [x, z, w, d] of [[-11, 14, 13, 8], [1, 15, 7, 7], [-11, 25, 13, 9], [1, 25, 7, 9], [22.5, 12, 10, 12], [22.5, 27, 10, 12]]) { box(ct, w, .24, d, clay2, x, -.02, z); const n = w > 11 ? 3 : 1; for (let i = 0; i < n; i++) { const u = x + (i - (n - 1) / 2) * 4.1; house(u, z - .8, 2.9, 1 + q() * 1.5, d * .5); for (const k of [-1, 0, 1]) tree(u + k * 1.3, z + d * .36, .8); } }
  bake(ct);
  // close neighbours in the same white
  const nb = group(world), B_ = (x, z, w, h, d, n = 0) => { const b = group(nb, x, 0, z); box(b, w, h, d, clay, 0, h / 2, 0); box(b, w * .96, .12, d * .96, clay2, 0, h + .03, 0); if (n) { box(b, w * .55, n, d * .6, clay, -w * .1, h + n / 2, 0); box(b, .6, .4, .5, clay2, w * .3, h + .25, d * .2); } for (let y = .9; y < h - .3; y += .9) box(b, w + .05, .06, d + .05, clay2, 0, y, 0); };
  B_(-16.5, -9, 5, 3.4, 5.5, 1.2); B_(-8, -14, 7, 2.6, 4, .9); B_(1.5, -14.5, 5, 4.2, 4.6, 1.4); B_(10.5, -12, 6.5, 2.2, 5); B_(-16.8, 1.5, 4, 2.2, 6.5, .7); B_(14.5, -3.5, 4.4, 3, 6, 1); for (const [x, z] of [[-13, 6.5], [-11.4, 7.3], [-9.6, 6.9], [11, 3], [12, 4.4], [6.2, -9.5], [7.6, -10], [-2.5, -11.2], [-13, -5], [16.6, 2.2]]) { cyl(nb, .07, .7, clay2, 'y', x, .35, z); const o = add(nb, new THREE.IcosahedronGeometry(.62, 2), clay, x, 1.15, z); o.scale.y = 1.15; } bake(nb);
  // the site itself: a thin concrete base, stock of floor pieces and mast sections
  const st = group(world); const pad = mat('#a4a8ac', 0, .9); box(st, 8.3, .22, 8.1, pad, FX, .02, FZ); for (const [x, z] of [[5.65, 3.9], [6.1, 7.9]]) for (const k of [-.45, .45]) box(st, 3.6, .17, .14, mat('#8a6a48', 0, .9), x, .03, z + k); for (const x of [7.5, 9.4]) for (const k of [-.3, .3]) box(st, .14, .12, x > 9 ? 2.8 : 1.2, mat('#8a6a48', 0, .9), x + k, .03, x > 9 ? .75 : 0); for (let i = 0; i < 3; i++) for (const z of [-.3, .3]) box(st, .9, .5, .5, clay2, 9.0 + (i % 2) * .2, .25, 5.1 + i * .9 + z * 0); box(st, 2.6, 1.3, 1.4, clay, -8.6, .66, 4.4); box(st, 2.7, .1, 1.5, clay2, -8.6, 1.34, 4.4); for (let i = 0; i < 7; i++) cyl(st, .05, 3.4, M.steel, 'x', -4.4, .08 + (i % 2) * .1, 3.6 + i * .1); bake(st);
  sun.color.set('#fff3e2'); sun.intensity = 2.9; rim.color.set('#cfe0ff'); rim.intensity = .7; scene.environmentIntensity = .8;
}
const bokeh = new BokehPass(scene, camera, { focus: 30, aperture: .0002, maxblur: .0075 }); composer.insertPass(bokeh, composer.passes.length - 1); bokeh.setSize(W * SS, H * SS);

const blue = weather(paint('#c5212b'), { dirt: '#4a2018', amt: .25, streak: .25, rusty: .15, scale: 1.3 }), cr = group(world, 0, 0, ZC);
// ---------- mast section: four legs, braces, ladder, joint blocks with bolts, lugs for the jacks ----------
const secSrc = (() => {
  const g = group(cr), h = .45, L2 = .9; for (const x of [-h, h]) for (const z of [-h, h]) { box(g, .11, SH, .11, yel, x, SH / 2, z); for (const y of [.11, SH - .11]) { box(g, .17, .2, .17, yel, x, y, z); bolts(g, x, y, z + Math.sign(z) * .088, 2, 2, .08, Math.sign(z)); } }
  for (const y of [.05, SH / 2, SH - .05]) for (const s of [-h, h]) { box(g, L2, .06, .06, yel, 0, y, s); box(g, .06, .06, L2, yel, s, y, 0); }
  for (const s of [-h, h]) for (const [a, b, y0, y1] of [[-h, h, .07, .74], [h, -h, .76, 1.43]]) { strut(g, V(a, y0, s), V(b, y1, s), .05, .05); strut(g, V(s, y0, a), V(s, y1, b), .05, .05); }
  for (const x of [-.3, -.04]) box(g, .03, SH, .03, galv, x, SH / 2, -.26); for (let i = 0; i < 6; i++) box(g, .26, .025, .025, galv, -.17, .12 + i * .25, -.26);
  for (const s of [-1, 1]) for (const y of [.375, 1.125]) { box(g, .34, .07, .12, stl, 0, y, s * .52); } bake(g); cr.remove(g); return g;
})();
const section = (p, y, x = 0) => { const o = secSrc.clone(); o.position.set(x, y, 0); p.add(o); return o; };
const mast = [...Array(N0)].map((_, i) => section(cr, i * SH)), extra = [...Array(NK)].map((_, i) => section(cr, MT0 + (i + 1) * SH)), fresh = section(cr, 0, 7.5); section(cr, .12, 9.4); section(cr, .12, 9.4).position.z = 1.5;
const tie = (p, y) => { const b = group(p); for (const s of [-.58, .58]) { hbeam(b, V(-.75, y, s), V(.75, y, s), .16, .14, blue); hbeam(b, V(s, y, -.75), V(s, y, .75), .16, .14, blue); } for (const s of [-1, 1]) strut(b, V(-.6, y, s * .6), V(-3.3, y, s * .6 - .9), .1, .1, blue); strut(b, V(-.6, y, .6), V(-3.3, y, -1.6), .08, .08, blue); return bake(b); };
{ const b = group(cr); box(b, 3.2, .7, 3.2, pierM, 0, .3, 0); bake(b); } for (const y of [9.1, 14.9]) tie(cr, y); const TIES = [20.6, 26.4, 31.4].map(y => tie(cr, y));
// ---------- top of the crane: support, slewing ring, cab, tower head, jib, counter-jib ----------
const top_ = group(cr), TY = 1.08, WIN = { x: .52, y: 1.06, z: 1.535, w: .27, h: .42 };
const rot = group(top_);
{
  const c0 = group(top_); { const c = c0; for (const s of [-.45, .45]) { hbeam(c, V(-.6, .1, s), V(.6, .1, s), .2, .16); hbeam(c, V(s, .1, -.6), V(s, .1, .6), .2, .16); } for (const x of [-1, 1]) for (const z of [-1, 1]) { strut(c, V(x * .45, .18, z * .45), V(x * .4, .52, z * .4), .14, .14); box(c, .17, .2, .17, yel, x * .45, .09, z * .45); }
  cyl(c, .64, .1, yel, 'y', 0, .52, 0); cyl(c, .6, .14, stl, 'y', 0, .63, 0); for (let i = 0; i < 28; i++) cyl(c, .018, .05, boltM, 'y', Math.cos(i * TAU / 28) * .55, .71, Math.sin(i * TAU / 28) * .55); bake(c); }
  const c = group(rot); box(c, 1.35, .26, 1.25, yel, 0, .83, 0); cyl(c, .11, .34, M.motor, 'y', -.55, .5, .55); cyl(c, .11, .34, M.motor, 'y', .55, .5, -.55);
  const head = V(-.05, 4.15, 0); for (const x of [-.42, .42]) for (const z of [-.36, .36]) strut(c, V(x, .95, z), V(head.x + x * .18, head.y, z * .25), .1, .1); for (let k = 1; k < 6; k++) { const u = k / 6, y = lerp(.95, head.y, u), w = lerp(.42, .08, u), d = lerp(.36, .09, u); for (const s of [-1, 1]) { box(c, w * 2, .05, .05, yel, head.x * u, y, s * d); box(c, .05, .05, d * 2, yel, head.x * u + s * w, y, 0); strut(c, V(head.x * u - s * w, y, s * d), V(head.x * u + s * w * .8, y + .5, s * d * .85), .035, .035); } } box(c, .34, .2, .34, yel, head.x, head.y, 0);
  // jib: triangular truss, 20 panels
  const JP = 20, PL = .82, jx = i => .72 + i * PL, jt = i => i < 17 ? 1.9 : lerp(1.9, 1.35, (i - 16) / 4); for (const s of [-.37, .37]) hbeam(c, V(jx(0), 1.12, s), V(jx(JP), 1.12, s), .1, .1); for (let i = 0; i < JP; i++) { const a = V(jx(i) + PL / 2, jt(i), 0); if (i < JP - 1) strut(c, a, V(jx(i + 1) + PL / 2, jt(i + 1), 0), .09, .09); for (const s of [-.37, .37]) { strut(c, V(jx(i), 1.14, s), a, .045, .045); strut(c, V(jx(i + 1), 1.14, s), a, .045, .045); } box(c, .045, .045, .74, yel, jx(i), 1.12, 0); strut(c, V(jx(i), 1.12, -.37), V(jx(i + 1), 1.12, .37), .035, .035); }
  // counter-jib with walkway, winch and concrete counterweights
  for (const s of [-.42, .42]) { hbeam(c, V(-.6, 1.02, s), V(-6.5, 1.02, s), .24, .14); for (let x = -.8; x > -6.5; x -= .7) bx(c, .03, .5, .03, yel, x, 1.38, s * 1.25); for (const y of [1.4, 1.62]) cyl(c, .013, 5.8, yel, 'x', -3.6, y, s * 1.25); } for (let x = -.8; x > -6.4; x -= .16) bx(c, .02, .03, 1.0, galv, x, 1.15, 0);
  for (let i = 0; i < 4; i++) { box(c, .36, 1.75, 1.15, conc, -5.0 - i * .4, .32, 0); box(c, .1, .12, 1.3, stl, -5.0 - i * .4, 1.24, 0); } cyl(c, .24, .6, stl, 'z', -3.6, 1.45, 0); for (const s of [-.33, .33]) cyl(c, .33, .03, yel, 'z', -3.6, 1.45, s); box(c, .5, .4, .34, M.gearbox, -4.15, 1.4, .15); cyl(c, .14, .4, M.motor, 'x', -3.0, 1.42, -.3);
  for (const [x, y] of [[6.0, 1.9], [12.6, 1.9], [-4.7, 1.15]]) for (const s of x > 0 ? [0] : [-.4, .4]) { const o = strut(c, V(head.x, head.y, s * .2), V(x, y, s), .045, .045, stl); } 
  // cab with real glass frames; its side window is where the film loops
  const K = V(.52, 1.02, 1.12); box(c, 1.0, .1, .82, yel, K.x, K.y - .5, K.z); box(c, 1.04, .08, .86, yel, K.x, K.y + .52, K.z); box(c, .96, .2, .8, yel, K.x, K.y - .4, K.z); for (const x of [-.47, .47]) for (const z of [-.38, .38]) box(c, .06, 1.02, .06, yel, K.x + x, K.y, K.z + z); hbeam(c, V(.5, .72, .5), V(.5, .5, 1.0), .12, .12); box(c, .03, .9, .05, yel, K.x - .2, K.y, K.z + .39); box(c, .03, .9, .05, yel, K.x + .28, K.y, K.z + .39);
  box(c, .3, .46, .3, M.dark, K.x - .12, K.y - .1, K.z - .1); box(c, .28, .08, .28, M.dark, K.x + .02, K.y - .16, K.z - .1);
  bake(c); const gl = mat('#16202a', .2, .1, { emissive: '#ffdca0', emissiveIntensity: .32, transparent: true, opacity: .62 }); box(rot, .92, .78, .01, gl, K.x, K.y + .08, K.z + .4).castShadow = false; box(rot, .01, .78, .76, gl, K.x + .49, K.y + .08, K.z).castShadow = false;
}
// trolley, ropes, hook block
const car_ = group(rot, 6, TY - .1, 0), hk = group(cr), hr = [0, 1].map(() => cyl(cr, .014, 1, M.rope, 'y', 0, 0, 0)), sl = [0, 1, 2, 3].map(() => cyl(cr, .012, 1, M.rope, 'y', 0, 0, 0));
{ const q = group(car_); box(q, .62, .09, .9, M.dark, 0, .02, 0); for (const x of [-.22, .22]) for (const z of [-.4, .4]) cyl(q, .06, .06, stl, 'z', x, .1, z); cyl(q, .1, .1, stl, 'z', -.12, -.04, 0); cyl(q, .1, .1, stl, 'z', .12, -.04, 0); bake(q);
  const h = group(hk); for (const z of [-.09, .06]) box(h, .34, .3, .03, yel, 0, .42, z + .015); cyl(h, .12, .08, M.steel, 'z', 0, .46, 0); box(h, .2, .09, .14, M.dark, 0, .24, 0); tube(h, [[0, .22], [0, .16], [.06, .1], [.1, .03], [.08, -.05], [0, -.09], [-.08, -.05], [-.11, .03]].map(a => V(a[0], a[1], 0)), .032, M.steel, 40); bake(h); }
// balance load: a spare mast section, 2 t (client's value)
const weight = group(cr); section(weight, 0);
// ---------- climbing frame: two halves that close round the mast, window on the jib side, platforms, rollers, jacks ----------
const halves = [-1, 1].map(e => {
  const g = group(cr), q = group(g), F = .74, z = e * F; for (const x of [-F, F]) { box(q, .1, 3.95, .1, blue, x, -2.05, z); for (const y of [-.25, -1.95, -3.0, -3.9]) { cyl(q, .07, .1, M.black, 'z', x * .78, y, e * .55); box(q, .16, .12, .1, stl, x * .88, y, e * .6); } }
  for (const y of [-.12, -1.9, -2.95, -3.98]) hbeam(q, V(-F, y, z), V(F, y, z), .12, .1, blue); for (const [a, b] of [[-3.95, -2.98], [-2.92, -1.95]]) { strut(q, V(-F, a, z), V(F, b, z), .05, .05, blue); strut(q, V(F, a, z), V(-F, b, z), .05, .05, blue); } strut(q, V(-F, -1.85, z), V(-.25, -.17, z), .05, .05, blue);
  for (const y of [-.12, -1.9, -2.95, -3.98]) { hbeam(q, V(-F, y, z), V(-F, y, 0), .12, .1, blue); if (y < -1) hbeam(q, V(F, y, z), V(F, y, 0), .12, .1, blue); } strut(q, V(-F, -1.85, z), V(-F, -.9, 0), .05, .05, blue); strut(q, V(-F, -.17, z), V(-F, -.9, 0), .05, .05, blue);
  for (const y of [-1.98, -4.02]) { for (let x = -1.4; x <= 1.41; x += .1) bx(q, .02, .03, .56, galv, x, y, e * 1.07); for (const d of [.8, 1.34]) box(q, 2.85, .06, .05, blue, 0, y, e * d); for (const s of [-1, 1]) { for (let k = 0; k < 8; k++) bx(q, .56, .03, .02, galv, s * 1.1, y, e * (.05 + k * .1)); for (const d of [.82, 1.38]) bx(q, .05, .06, .82, blue, s * d, y, e * .4); }
    for (const x of [-1.38, -.7, 0, .7, 1.38]) bx(q, .035, .62, .035, yel, x, y + .32, e * 1.35); for (const h of [.34, .62]) { cyl(q, .014, 2.8, yel, 'x', 0, y + h, e * 1.35); cyl(q, .014, 1.3, yel, 'z', -1.39, y + h, e * .7); if (y < -3) cyl(q, .014, 1.3, yel, 'z', 1.39, y + h, e * .7); } bx(q, 2.8, .1, .012, yel, 0, y + .07, e * 1.36); }
  hbeam(q, V(-F, .02, e * .34), V(2.85, .02, e * .34), .12, .1, blue); box(q, .1, .12, .74, blue, 2.8, .02, e * .17); strut(q, V(2.5, -.02, e * .34), V(F, -1.85, z), .06, .06, blue);        // rails that carry the waiting section
  if (e < 0) { cyl(q, .052, 1.05, M.dark, 'y', .0, -2.55, e * .9); cyl(q, .064, .08, stl, 'y', 0, -3.05, e * .9); cyl(q, .064, .06, stl, 'y', 0, -2.08, e * .9); } box(q, .3, .16, .26, blue, 0, -2.0, e * .86); tube(q, [V(-.06, -2.07, e * .93), V(-.2, -2.16, e * 1.0), V(-.45, -2.05, e * .95), V(-.62, -1.92, e * .9)], .018, hose, 20); bake(q);
  const rod = cyl(g, .0275, 1, chrome, 'y', 0, 0, e * .9), shoe = group(g); { const k = group(shoe); box(k, .5, .14, .34, stl, 0, 0, e * .74); box(k, .42, .08, .12, M.orange, 0, .06, e * .6); bake(k); } return { g, e, rod, shoe };
});
// pins of the joint between mast and top, and of the new section
const pinM = hot(ACC, 1.4), pinOK = hot(GOOD, 1.1), pinSet = y => [-1, 1].flatMap(x => [-1, 1].flatMap(z => [.1, -.1].map(d => { const o = group(cr); const a = cyl(o, .034, .24, pinM, 'z', 0, 0, 0), b = add(o, new THREE.CylinderGeometry(.055, .055, .04, 6), pinM, 0, 0, z * .12); b.rotation.x = Math.PI / 2; a.castShadow = b.castShadow = false; o.userData = { x: x * .45, y: y + d, z: z * .45, s: z }; return o; })));
const pins0 = pinSet(0), pins1 = pinSet(0), pins2 = pinSet(SH); for (const o of [...pins1, ...pins2]) o.children.forEach(m => { m.material = pinOK; });
// ---------- the unfinished building: slabs, columns, core, props, work lights; glass already on the lower floors ----------
const bl = group(world, FX, 0, ZC + FZ), flSrc = (() => {
  const g = group(bl); add(g, new THREE.BoxGeometry(7.2, .17, 7), conc, 0, SH - .085, 0); for (const x of [-3.35, -1.1, 1.1, 3.35]) for (const z of [-3.2, 0, 3.2]) add(g, new THREE.BoxGeometry(.34, SH - .17, .34), pierM, x, (SH - .17) / 2, z); add(g, new THREE.BoxGeometry(2.0, SH - .17, 2.2), finM, -1.2, (SH - .17) / 2, -1.4); add(g, new THREE.BoxGeometry(6.6, .22, .24), pierM, 0, SH - .28, 3.2); add(g, new THREE.BoxGeometry(.24, .22, 6.4), pierM, 3.35, SH - .28, 0); bake(g); bl.remove(g); return g; })();
const floors = [...Array(NF)].map((_, i) => { const o = flSrc.clone(); o.position.y = i * SH; bl.add(o); return o; });
{ const t = canvasTex(512, 1024, (g, w, h) => { g.fillStyle = '#8fa9bd'; g.fillRect(0, 0, w, h); const r = mulberry(3); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const v = 118 + r() * 46; g.fillStyle = `rgb(${v - 22},${v + 6},${v + 26})`; g.fillRect(x * 64 + 4, y * 64 + 5, 56, 42); } for (let y = 0; y < 16; y++) { g.fillStyle = '#dfe3e6'; g.fillRect(0, y * 64 + 49, w, 13); } }), m = new THREE.MeshStandardMaterial({ map: t, roughness: .22, metalness: .35 }), HG = 8 * SH; add(bl, new THREE.PlaneGeometry(7.3, HG), m, 0, HG / 2, 3.56); const b = add(bl, new THREE.PlaneGeometry(7.1, HG), m, 3.66, HG / 2, 0); b.rotation.y = Math.PI / 2; }
// ---------- the front ram, true size in place (160 mm bore, 1.5 m stroke), built in units of 100 mm: its front half fades away to show the piston ----------
const ram = group(halves[1].g, 0, -2.55, .9), RB = .8, RL = 10, coverM = paint('#33383e', { transparent: true }), pist = group(ram), RW = (x, y, z = 0) => ram.localToWorld(V(x, y, z)); ram.scale.setScalar(.05); {
  const sec = mat('#3c5682', .1, .55, { side: THREE.DoubleSide }), body = mat('#4a535d', .3, .5, { side: THREE.DoubleSide }), bore = mat('#b4bcc4', .8, .35, { side: THREE.DoubleSide }), lathe = (pts, m, a0) => add(ram, new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), 40, a0, Math.PI), m), out = [[.56, -RL - .5], [1.28, -RL - .5], [1.28, -RL + .9], [1.04, -RL + .9], [1.04, RL - .9], [1.28, RL - .9], [1.28, RL + .5], [0, RL + .5]];
  lathe(out, body, Math.PI / 2); lathe([[RB, -RL + .2], [RB, RL - .5], [0, RL - .5]], bore, Math.PI / 2); lathe(out, coverM, -Math.PI / 2);
  const q = [[RB, -RL + .2], [RB, RL - .5], [-RB, RL - .5], [-RB, -RL + .2], [-.56, -RL + .2], ...out.slice(0, 7).map(([x, y]) => [-x, y]), ...out.slice(0, 7).reverse(), [.56, -RL + .2]], sh = new THREE.Shape(); q.forEach((a, i) => i ? sh.lineTo(...a) : sh.moveTo(...a)); sh.closePath(); add(ram, new THREE.ShapeGeometry(sh), sec, 0, 0, .004).castShadow = false;
  cyl(pist, RB - .012, .8, M.steel, 'y', 0, 0, 0); for (const y of [-.22, .22]) cyl(pist, RB - .004, .09, M.black, 'y', 0, y, 0); cyl(pist, .55, 1, chrome, 'y', 0, -.9, 0).name = 'rod';
}
const oil = add(ram, new THREE.BoxGeometry(2 * RB - .02, 1, .02), mat('#e0a24a', 0, .3, { transparent: true, opacity: .62, depthWrite: false }), 0, 0, .03); oil.castShadow = false; const ramRod = pist.getObjectByName('rod');
// what the crane really carries, 1 unit = 2 m: two hollow-core floor planks (about 5 t), a bundle of 5.6 m reinforcing bars (about 2 t), a pack of formwork boards (about 1 t); all LH high, long side along z
const QX = FX + 2.05, QZ = FZ + 1.6, LH = .3, slingM = mat('#c2410c', 0, .8), barM = mat('#7d5038', .55, .6), boardM = mat('#b98a52', 0, .75), holeM = mat('#3c3f43', 0, .9);
const LOADS = [
  { d: [.24, .95], make: g => { for (const y of [.07, .225]) { box(g, .6, .13, 2.8, conc, 0, y, 0); for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) cyl(g, .034, .01, holeM, 'z', i * .11, y, s * 1.4); } for (const z of [-.95, .95]) { box(g, .62, .022, .07, slingM, 0, .298, z); for (const s of [-1, 1]) box(g, .02, .3, .07, slingM, s * .305, .15, z); } } },
  { d: [.07, .75], make: g => { const r = mulberry(12); for (let y = 0; y < 6; y++) for (let x = 0; x < 7 - (y % 2); x++) { const u = (x - 3 + (y % 2) * .5) * .044, v = .03 + y * .047; if (Math.hypot(u, v - .145) < .15) cyl(g, .019, 2.8 - r() * .06, barM, 'z', u, v, (r() - .5) * .05); } for (const z of [-1.2, -.4, .4, 1.2]) { const o = add(g, new THREE.TorusGeometry(.15, .01, 6, 24), M.steel, 0, .15, z); o.scale.y = .95; } for (const z of [-.75, .75]) { const o = add(g, new THREE.TorusGeometry(.158, .022, 8, 28), slingM, 0, .15, z); o.scale.z = 1.6; } } },
  { d: [.3, .42], make: g => { for (let i = 0; i < 8; i++) box(g, .62 - (i % 2) * .012, .024, 1.24, boardM, 0, .085 + i * .026, 0); for (const z of [-.42, .42]) { box(g, .62, .07, .08, mat('#8a6a48', 0, .9), 0, .035, z); box(g, .64, .02, .06, slingM, 0, .29, z); for (const s of [-1, 1]) box(g, .02, .29, .06, slingM, s * .32, .145, z); } } },
], loadOf = i => { const g = group(world); LOADS[i % 3].make(g); return bake(g); };
// stock yard: three stacks of two; the first round takes the upper ones, the second the lower ones
const SPOT = i => { const x = 4.5 + (i % 3) * 1.15, z = 3.9; return { x, z, a: -Math.atan2(z, x), r: Math.hypot(x, z), y: .12 + (i < 3 ? LH : 0) }; }, pieces = [0, 1, 2, 3, 4].map(loadOf);
for (const [k, x, y] of [[0, 5.0, .12], [0, 5.0, .42], [1, 6.2, .12], [2, 7.2, .12], [2, 7.2, .42]]) loadOf(k).position.set(x, y, 7.9);
const deck = group(bl), dq = group(deck); { const r = mulberry(5); for (const x of [-3.35, -1.1, 1.1, 3.35]) for (const z of [-3.2, 0, 3.2]) for (const a of [-.11, .11]) for (const b of [-.11, .11]) cyl(dq, .018, .8 + r() * .1, mat('#7a4a30', .5, .7), 'y', x + a, .42, z + b); for (let x = -3.5; x <= 3.6; x += .7) { bx(dq, .035, .68, .035, yel, x, .34, 3.44); } for (let z = -3.4; z <= 3.5; z += .7) bx(dq, .035, .68, .035, yel, 3.54, .34, z); for (const y of [.36, .68]) { bx(dq, 7.1, .03, .03, yel, 0, y, 3.44); bx(dq, .03, .03, 6.9, yel, 3.54, y, 0); } box(dq, 1.4, .5, .9, mat('#5a4932', 0, .9), -2.3, .25, 1.6); for (let i = 0; i < 9; i++) cyl(dq, .03, 2.6, stl, 'x', .2, .05 + (i % 3) * .06, 1.2 + i * .06); bake(dq); }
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

const person = (p, x, y, z, r) => { const m = worker(0, 0); m.scale.setScalar(.5); m.position.set(x, y, z); m.rotation.y = r; bake(m); p.add(m); return m; };
person(deck, -1.9, 0, 2.75, 1.4); person(deck, -.6, 0, 2.2, 1.6); const crewF = [person(halves[1].g, -.95, -1.97, 1.1, 2.0), person(halves[1].g, .55, -4.0, 1.12, 2.9)]; person(world, 8.4, 0, 5.4, 3.9); person(world, -6.6, 0, 3.6, 2.6);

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
// live graph: pts is the curve so far in axis values, the last point is marked
const graph = (x, y, w, h_, mx, my, tx, ty_, sx, sy, pts, a) => alpha(a, () => { const X = v => x + v / mx * w, Y = v => y - v / my * h_; g.fillStyle = 'rgba(247,249,252,.86)'; g.fillRect(x - 78, y - h_ - 62, w + 124, h_ + 112); for (const v of ty_) { g.strokeStyle = 'rgba(20,38,74,.16)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, Y(v)); g.lineTo(x + w, Y(v)); g.stroke(); txt(String(v), x - 12, Y(v), 25, LN, 500, 'right'); } for (const v of tx) { g.strokeStyle = 'rgba(20,38,74,.16)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(v), y); g.lineTo(X(v), y - h_); g.stroke(); txt(String(v), X(v), y + 23, 25, LN, 500, 'center'); }
  line([[x, y], [x, y - h_ - 18]]); tip([x, y - h_ - 26], -Math.PI / 2, 16); line([[x, y], [x + w + 18, y]]); tip([x + w + 26, y], 0, 16); txt(sy + ', ' + sx, x - 62, y - h_ - 42, 25);
  const q = pts.map(([u, v]) => [X(u), Y(v)]), p = q.at(-1); if (q.length > 1) line(q, FC, 4); line([[p[0], y], p, [x, p[1]]], FC, 1.6, [7, 6]); g.beginPath(); g.arc(p[0], p[1], 8, 0, TAU); g.fillStyle = FC; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); });
// ---------- times: hits are on the half-second grid of the 120 beats per minute score ----------
const IN0 = 4.95, CL0 = 6.6, SHUT = 7.5, PICK = 9, PARK = 12.5, GRAB = 14, MS = [14.5, 14.75, 15.25], OUT0 = 16.5, EVEN = 18.25, OUT = [19.5, 19.75, 20, 20.25], WC = [20.25, 20.5, 21], FCT = [22, 22.25, 22.75], ZI = 24, ZO = 28.75, AC = [25, 25.25, 25.75], PC = [26.75, 27, 27.5], JACK = [30.25, 31.5], GAPT = 32.5, IN = 36.5, PIN = [36.75, 37, 37.25, 37.5], BACK = 37.8, UPT = 39.3, CB = [39.75, 42.75, 45.75], TK = CB.flatMap(b => [b, b + .25, b + .5]), HC = [48, 48.25, 48.75], FLY = 53, END = 55.6, ST = .75;
// loads: when the crane picks one up and when it lands; in the time-lapse each lift stands for three floors
const CY = [[-1.6, 2], [3.25, 5.25], ...CB.map(b => [b + 1, b + 2.25])], deckAt = i => F0 + (i < 2 ? i : 2 + 3 * (i - 2));
const move = (t, a, b) => ss(seg(t, a, b)), R0 = 4.5, R1 = 294 / 19.62 / 2;                                  // trolley radius for the balance load, in units of 2 m: 9 m and 15 m
// ---------- camera [camera xyz, target xyz, fov, how many pixels the picture moves left], measured from the crane ----------
const O1 = [18, 27, 32, -1.6, 17.2, 0, 38, 0], FR = [5.6, 23.2, 10.0, 0, 19.9, 0, 35, 215], JK = [5.0, 21.6, 8.8, 0, 19.5, 0, 35, 225];
const CAM = track([[0, O1], [3, [15.5, 27.5, 29.5, -2.2, 17.2, 0, 38, 0]], [4.9, [14, 28, 27, -2.0, 16.6, 0, 38, 0]], [6.3, FR], [8.8, [5.3, 23.0, 9.8, 0, 19.9, 0, 35, 215]], [9.9, [9.0, 28.2, 12.5, 4.2, 16.4, 0, 42, 0]], [11.1, [8.6, 27.4, 12, 3.8, 17.8, 0, 42, 130]], [12.3, FR], [13.2, FR], [14.4, [5.6, 27.0, 27, 1.7, 18.4, 0, 42, 60]], [18.4, [5.0, 26.8, 26.4, 1.7, 18.4, 0, 42, 60]], [19.3, [4.2, 22.9, 6.6, .1, 20.3, 0, 34, 215]], [20.2, [4.0, 22.8, 6.4, .1, 20.3, 0, 34, 215]], [20.9, JK], [29.3, JK], [31.8, [5.0, 22.8, 8.8, 0, 20.7, 0, 35, 225]], [32.6, [4.8, 23.9, 7.6, .1, 21.0, 0, 34, 225]], [37.8, [4.6, 23.7, 7.4, .1, 21.0, 0, 34, 225]], [39.5, [18, 30, 33, -2.3, 18.6, 0, 38, 0]], [42.5, [20, 33, 37, -2.0, 20.2, 0, 38, 0]], [45.5, [22, 35.5, 42, -1.8, 22.2, 0, 38, 0]], [47.5, [23.5, 38.5, 48, -1.4, 25, 0, 38, 0]], [FLY, [23, 38.5, 47.5, -1.2, 25, 0, 38, 0]], [200, [23, 38.5, 47.5, -1.2, 25, 0, 38, 0]]]);
// height gained by the rams: the first stroke starts slowly in the close-up, then both strokes run with the words "step by step"
const SLOW = .13, push = t => [SLOW * ss(seg(t, PC[0], ZO + .3)) + (1 - SLOW) * eio(seg(t, ZO + .45, JACK[0])), eio(seg(t, JACK[1] - .9, JACK[1]))], zoom = t => ss(seg(t, ZI, ZI + 1)) * (1 - ss(seg(t, ZO, ZO + .85)));
// fly into the front ram and back out: the distance shrinks evenly, so the speed looks steady
function closeUp(c, t) { const k = zoom(t); if (k <= 0) return c; const T0 = V(c[3], c[4], c[5]), d0 = V(c[0], c[1], c[2]).sub(T0), D0 = d0.length(), D1 = .76, D = Math.exp(lerp(Math.log(D0), Math.log(D1), k)), u = (D0 - D) / (D0 - D1), T1 = V(0, MT0 - 2.225 + push(t)[0] * ST, .9), dir = d0.normalize().lerp(V(.16, .02, 1).normalize(), k).normalize(), T_ = T0.lerp(T1, u), p = T_.clone().addScaledVector(dir, D); return [p.x, p.y, p.z, T_.x, T_.y, T_.z, lerp(c[6], 30, k), lerp(c[7], 250, k)]; }
// the end: down to the framed picture on the floor until it fills the view
const PF = 32, PH = (PIC.h / 2) / (Math.tan(PF * Math.PI / 360) * H / FH) * .997, upV = V(0, 1, 0);
function cam(t) { t = Math.max(0, t); upV.set(0, 1, 0); const c = closeUp([...CAM(t)], t); if (t > FLY) { const u = seg(t, FLY, END), k = ss(u), k2 = ss(clamp(u * 1.25)), dz = (CY_ - H / 2) / H * PIC.h, q = [lerp(c[0], PIC.x, k2), lerp(c[1], PH, k), lerp(c[2], PIC.z + dz, k2), lerp(c[3], PIC.x, k2), lerp(c[4], 0, k2), lerp(c[5], PIC.z + dz, k2), lerp(c[6], PF, k2), 0]; for (let i = 0; i < 8; i++) c[i] = q[i]; upV.set(0, 1 - k2, -k2 - .0001).normalize(); } return c; }
const W_ = (x, y, z) => V(x, y, z);
// slewing angle, trolley radius and hook height for the loads; the crane never turns while it climbs
const PB = { a: Math.PI - Math.atan2(-QZ, -QX), r: Math.hypot(QX, QZ) }, landY = i => deckAt(i) * SH, SLG = 1.1, UP = i => i < 2 ? 1.9 : 5;   // UP: the empty hook first goes up, clear of the new floors
function carry(t) {
  const i = CY.findLastIndex(c => t >= c[0]), at = k => { const s = SPOT(k); return { ...s, h: s.y + LH + SLG }; }; if (i < 0) { const s = at(0); return { a: s.a, r: s.r, y: s.h, load: null }; }
  const [p, l] = CY[i], y = landY(i), nx = CY[i + 1], P = at(i), N_ = nx && at(i + 1);
  if (t <= l) { const u = (t - p) / (l - p), s = eio(seg(u, .2, .84)), b = lerp(lerp(P.y, y + 1.25, eio(seg(u, 0, .42))), y, eio(seg(u, .82, 1))); return { a: lerp(P.a, PB.a, s), r: lerp(P.r, PB.r, s), y: b + LH + SLG, load: b }; }
  const y0 = y + LH + SLG + UP(i) * ss(seg(t, l, l + (i < 2 ? .3 : .4)));
  if (i === 0) { const k = eio(seg(t, l + .1, nx[0] - .1)); return { a: lerp(PB.a, N_.a, k), r: lerp(PB.r, N_.r, k), y: lerp(y0, N_.h, eio(seg(t, l + .5, nx[0]))), load: null }; }
  if (i === 1) { const k = eio(seg(t, l + .25, CL0)); return { a: lerp(PB.a, 0, k), r: lerp(PB.r, 7.5, k), y: lerp(y0, 19.2, ss(seg(t, CL0 - .7, CL0))), load: null }; }
  if (!nx) { const k = eio(seg(t, l + .5, l + 4)); return { a: lerp(PB.a, .45, k), r: lerp(PB.r, 8.5, k), y: y0, load: null }; }
  const c = CB[i - 1], a1 = eio(seg(t, l + .05, c - .24)), a2 = eio(seg(t, c + .52, nx[0] - .01)); return { a: lerp(lerp(PB.a, 0, a1), N_.a, a2), r: lerp(PB.r, N_.r, a1), y: lerp(y0, N_.h, a2), load: null };
}

// ---------- the scene at time t; t below 0 is the lead-in for the loop ----------
let S = {};
function draw(t) {
  const c = cam(t); let hit = 0; for (const [q, a] of [...CY.map(q => [q[1], .5]), [SHUT, .6], [PARK, .4], ...JACK.map(q => [q, .4]), [IN, .6], ...PIN.map(q => [q, .3]), ...TK.map(q => [q, .3])]) if (t >= q) hit = Math.max(hit, a * Math.exp(-(t - q) * 9));
  // rams: two strokes of 1.5 m; in between the shoe locks and steps up to the next lugs
  let up = 0, ext = 0; JACK.forEach((q, i) => { const a = push(t)[i]; up += a * ST; ext += a * ST; if (!i) ext -= ST * ss(seg(t, q + .05, q + .33)); }); ext -= ST * move(t, BACK, BACK + .8);
  const grow = TK.reduce((a, q) => a + eio(seg(t, q - .23, q)), 0), ty = MT0 + up + grow * SH;
  const climbing = t > CL0 && t < UPT; let a = 0, tr, hy, lean = 0; const cw = carry(t);
  const secY = t < PICK ? .12 : t < PARK ? lerp(.12, MT0 - SH, eio(seg(t, PICK, PARK - .8))) : t < IN ? ty - SH : MT0, secX = t < PARK ? lerp(7.5, 1.95, eio(seg(t, PARK - 1.3, PARK - .1))) : lerp(1.95, 0, eio(seg(t, IN - .9, IN)));
  const wHang = ty - 5, wy = t < GRAB ? .12 : t < BACK + .2 ? lerp(.12, wHang, eio(seg(t, GRAB, 15.2))) : lerp(wHang, .12, eio(seg(t, BACK + .2, BACK + 1.25))), wx = lerp(lerp(R0, R1, ss(seg(t, OUT0, EVEN))), R0, eio(seg(t, BACK, BACK + .8)));
  if (!climbing) { a = cw.a; tr = cw.r; hy = cw.y; } else if (t < PARK + .2) { tr = secX; hy = t < PICK ? lerp(19.2, .12 + SH + .75, eio(seg(t, 7.2, PICK - .1))) : secY + SH + .75; } else if (t < BACK + 1.3) { const k = move(t, PARK + .2, PARK + .9); tr = t < GRAB ? lerp(1.95, R0, k) : wx; hy = t < GRAB ? lerp(lerp(secY + SH + .75, MT0 + .3, move(t, PARK + .2, PARK + .5)), .12 + SH + .75, eio(seg(t, PARK + .6, GRAB))) : wy + SH + .75; } else { tr = R0; hy = .12 + SH + .75 + .8 * move(t, BACK + 1.3, UPT); }
  if (t >= UPT && t < CY[2][0]) { const k = eio(seg(t, CB[0] + .52, CY[2][0] - .01)), s = SPOT(2); a = lerp(0, s.a, k); tr = lerp(R0, s.r, k); hy = lerp(.12 + SH + 1.55, s.y + LH + SLG, k); }
  if (t > GRAB + .2 && t < BACK) lean = .012 * seg(t, 14.4, 15.2) * (1 - ss(seg(t, OUT0, EVEN)));
  top_.position.y = ty; top_.rotation.z = lean; rot.rotation.y = a; car_.position.x = tr;
  const shut = eio(seg(t, SHUT - 1.7, SHUT)); halves.forEach(h => { h.g.position.set(0, ty - 20 * (1 - eo(seg(t, IN0, IN0 + 1.6))), h.e * 3.4 * (1 - shut)); h.g.rotation.y = h.e * -.35 * (1 - shut); h.g.visible = t > IN0; const sy = -3.42 - ext; h.shoe.position.y = sy; h.rod.position.y = (sy - 3.05) / 2; h.rod.scale.y = -3.05 - sy + .02; });
  fresh.position.set(secX, secY, 0); extra.forEach((o, i) => { const q = TK[i]; o.visible = t > q - .24; o.position.x = 2.2 * (1 - eo(seg(t, q - .23, q))); }); TIES.forEach((o, i) => { o.visible = t > CB[i] + 2.8; });
  weight.position.set(wx, wy, 0);
  const ca = Math.cos(a), sa = -Math.sin(a), hx = tr * ca, hz = tr * sa; hk.position.set(hx, hy, hz); hk.rotation.y = a; hr.forEach((o, i) => { const hi = ty + TY - .15 + tr * Math.sin(lean), lo = hy + .5; o.scale.y = Math.max(.02, hi - lo); const d = i ? .1 : -.1; o.position.set(hx + d * ca, (hi + lo) / 2, hz + d * sa); });
  const ci_ = CY.findLastIndex(q => t >= q[0]), on = ci_ >= 0 && t <= CY[ci_][1]; pieces.forEach((o, i) => { const s = SPOT(i); if (i > ci_) o.position.set(s.x, s.y, s.z); else if (i === ci_ && on) o.position.set(hx, cw.load, hz); else o.position.set(QX, landY(i), QZ); });
  let ld = null; if (on) ld = [...LOADS[ci_ % 3].d, cw.load + LH]; else if (climbing && t > PICK - .1 && t < PARK + .2) ld = [.43, .43, secY + SH]; else if (t > GRAB - .1 && t < BACK + 1.3 && climbing) ld = [.43, .43, wy + SH];
  sl.forEach((o, i) => { o.visible = !!ld; if (!ld) return; const e = V(hx + (i & 1 ? ld[0] : -ld[0]), ld[2], hz + (i & 2 ? ld[1] : -ld[1])), p = V(hx, hy - .06, hz), d = e.sub(p); o.position.copy(p).addScaledVector(d, .5); o.scale.y = d.length(); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); });
  // bolts: out one corner at a time, later in again
  pins0.forEach((o, i) => { const q = OUT[i >> 1], k = eo(seg(t, q - .05, q + .5)), d = o.userData; o.visible = t > 18.5 && t < q + .5; o.position.set(d.x, MT0 + d.y - .5 * k * k, d.z + d.s * (.05 + .5 * k)); }); [pins1, pins2].forEach(P => P.forEach((o, i) => { const q = PIN[i >> 1], k = eo(seg(t, q - .28, q)), d = o.userData; o.visible = t > q - .28 && t < 39.2; o.position.set(d.x, MT0 + d.y, d.z + d.s * lerp(.6, .05, k)); })); pinM.color.set('#ff5a2a').multiplyScalar(1.0 + .4 * Math.sin(t * 9));
  const nf = floors.map((_, i) => { const k = i - F0; if (k < 0) return 1; const q = k < 2 ? CY[k][1] : CY[2 + ((k - 2) / 3 | 0)][1] + (k - 2) % 3 * .2; return eo(seg(t, q + .08, q + .42)); }); floors.forEach((o, i) => { o.visible = nf[i] > .02; o.scale.y = Math.max(.02, nf[i]); }); deck.position.y = nf.reduce((x, y) => x + y, 0) * SH;
  // the piston and rod of the front ram follow the real stroke; oil fills the space above
  { const k = RL - 1.9 - ext / .05, open = ss(seg(t, ZI + .35, ZI + .95)) * (1 - ss(seg(t, 35, 35.8))); pist.position.y = k; const top = RL - .5 - k - .4; oil.scale.y = top; oil.position.y = k + .4 + top / 2; const len = k - .4 - (-3.42 - ext + 2.55) / .05; ramRod.scale.y = len; ramRod.position.y = -.4 - len / 2; coverM.opacity = 1 - open; ram.children[2].visible = open < .999; oil.visible = open > .01; halves[1].rod.visible = false; }
  const D = Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]), sh = hit * .045 * (D / 14) * (c[6] / 30); camera.up.copy(upV); camera.position.set(c[0] + sh * Math.sin(t * 90), c[1] + sh * Math.cos(t * 77), c[2]); camera.lookAt(c[3], c[4] + sh * .6 * Math.sin(t * 83), c[5]); camera.setViewOffset(W, H, c[7], H / 2 - CY_, W, H); camera.fov = 2 * Math.atan(Math.tan(c[6] * Math.PI / 360) * H / FH) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const sp = clamp(D * 1.5, 1.3, 62); bokeh.uniforms.focus.value = D; bokeh.uniforms.aperture.value = .0095 / D; sun.position.set(c[3] - 22, c[4] + 40, c[5] + 20); sun.target.position.set(c[3], c[4], c[5]); rim.position.set(c[3] + 20, c[4] + 16, c[5] - 22); rim.target.position.copy(sun.target.position); Object.assign(sun.shadow.camera, { left: -sp, right: sp, top: sp, bottom: -sp, near: -60, far: 160 }); sun.shadow.camera.updateProjectionMatrix();
  // close-up: everything behind the ram fades into the haze, so the section and the sum stand clear
  const zk = ss(seg(zoom(t), .55, 1)); scene.fog.near = zk ? D + Math.exp(lerp(Math.log(Math.max(1, 52 - D)), Math.log(.022), zk)) : 52; scene.fog.far = zk ? D + Math.exp(lerp(Math.log(150), Math.log(.125), zk)) : 150; camera.near = clamp(D * .2, .05, .3); camera.updateProjectionMatrix(); sun.shadow.normalBias = Math.min(.02, D * .002); ao.updateGtaoMaterial({ radius: clamp(D * .05, .02, .35) }); ao.blendIntensity = .9 * (1 - zk);
  composer.render(); S = { c, ty, tr, lean, sx: secX, sy: secY, wx, wy, up, grow, a }; return S;
}
const shot0 = document.createElement('canvas'); shot0.width = W; shot0.height = H; const s0 = shot0.getContext('2d');
function warp(img, P, nx, ny) { const iw = img.width, ih = img.height; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const u0 = i / nx, u1 = (i + 1) / nx, v0 = j / ny, v1 = (j + 1) / ny; for (const T3 of [[[u0, v0], [u1, v0], [u0, v1]], [[u1, v1], [u0, v1], [u1, v0]]]) { const [a, b, c] = T3.map(q => P(...q)), [s0_, s1, s2] = T3.map(([u, v]) => [u * iw, v * ih]), d = (s1[0] - s0_[0]) * (s2[1] - s0_[1]) - (s2[0] - s0_[0]) * (s1[1] - s0_[1]), m = k => [((b[k] - a[k]) * (s2[1] - s0_[1]) - (c[k] - a[k]) * (s1[1] - s0_[1])) / d, ((c[k] - a[k]) * (s1[0] - s0_[0]) - (b[k] - a[k]) * (s2[0] - s0_[0])) / d], [A, C] = m(0), [B, D] = m(1), cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, gr = p => { const l = Math.hypot(p[0] - cx, p[1] - cy) || 1; return [p[0] + (p[0] - cx) / l * .9, p[1] + (p[1] - cy) / l * .9]; }; g.save(); g.beginPath(); g.moveTo(...gr(a)); g.lineTo(...gr(b)); g.lineTo(...gr(c)); g.clip(); g.transform(A, B, C, D, a[0] - A * s0_[0] - C * s0_[1], a[1] - B * s0_[0] - D * s0_[1]); g.drawImage(img, 0, 0); g.restore(); } } }
const TITLE = 3.4;
// self-check: the jib points the same way through every climb (no slewing while climbing)
for (const q of TK) for (const d of [-.23, -.1, 0]) if (Math.abs(carry(q + d).a) > 1e-6 && q + d > CY[2][0]) throw new Error('crane slews while it climbs at ' + (q + d));
window.DUR = DUR;
window.render = t => {
  t = clamp(t, 0, DUR); const w = (a, b, f = .3) => env(t, a, b, f, .25), grow = (q, d = .5) => eo(seg(t, q - d, q)), at = (x, y) => [x, y];
  // loop: the framed picture on the floor shows the first picture of the film, and the camera goes down to it
  const past = t >= END; let pic = null; if (t > FLY - .7 && !past) { draw(t - DUR); s0.drawImage(renderer.domElement, 0, 0, W, H); pic = 1; }
  draw(past ? t - DUR : t); g.clearRect(0, 0, W, H); const ty = S.ty;
  if (pic) { const P = (u, v) => px(W_(PIC.x + (u - .5) * PIC.w, -.06 * (1 - seg(t, FLY, END)), PIC.z + (v - .5) * PIC.h)); alpha(seg(t, FLY - .7, FLY + .5), () => { warp(shot0, P, 9, 16); const k = 1 - ss(seg(t, FLY + .6, END - .5)); if (k > 0) { g.beginPath(); [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => i ? g.lineTo(...P(u, v)) : g.moveTo(...P(u, v))); g.closePath(); g.globalAlpha *= k * .5; g.fillStyle = '#eef2f6'; g.fill(); } }); }
  const F = .9, mast = (y, z = .5) => W_(0, y, z);
  // 1: the mast height and the question
  dim('H = 42 m', W_(.5, .6, .5), W_(.5, MT0, .5), 62, w(3.7, 5.1, .2), 34, 1); leader('?', W_(0, ty + 4.25, 0), 110, -70, w(3.5, 5.7), 84, FC);
  // 2: the climbing frame
  { const e = 9, p = px(W_(2.0, ty, 0)), X = 640; const to = (s, v, y, a) => { const q = px(v); leader(s, v, X - q[0], y - q[1], a, 33); }; to('slewing unit', W_(.62, ty + .62, .25), px(W_(0, ty + .62, 0))[1] + 30, w(SHUT, e)); to('climbing frame', W_(.79, ty - 2.5, .74), 1090, w(SHUT + .2, e)); to('2 hydraulic rams', W_(.05, ty - 2.75, .95), 1230, w(SHUT + .4, e)); }
  // 3: the new section
  { const a = w(10.3, 13.6); if (a > 0) dim('3 m', W_(S.sx + .5, S.sy, .5), W_(S.sx + .5, S.sy + SH, .5), 46, a, 36, 1); leader('new mast section', W_(S.sx + .3, S.sy, .5), 30, 190, w(12.4, 13.7), 33); }
  // 4: balance about the centre line of the mast. Vectors: 0.08 units per kN
  { const e = 18.7, K8 = .16, net = Math.max(0, 294 - 19.62 * S.wx * 2), a = w(14.3, e); centre([W_(0, ty + 4.9, 0), W_(0, 13.6, 0)], a);
    alpha(a, () => vec(W_(-6.1, ty - .4, 0), W_(-6.1, ty - .4 - 294 / 12.2 * K8, 0), grow(14.9), LN, 5)); leader('M = 294 kN·m', W_(-6.1, ty + 1.15, 0), 5, -170, w(14.3, e), 30); scaleBar(W_(0, ty, 0), W_(0, ty + 10 * K8, 0), 60, 480, a, '10 kN');
    alpha(a, () => { const q = W_(S.wx, S.wy, 0), b = W_(S.wx, S.wy - 19.62 * K8, 0); vec(q, b, grow(15.4), FC, 5); const p = px(b); txt('m · g', p[0] + 20, p[1] - 12, 32, FC, 800); });
    { const u = px(W_(0, 14, 0)), q = px(W_(S.wx, 14, 0)), b = w(14.5, e); dim('', u, q, 0, b); alpha(b, () => txt('r = ' + (S.wx * 2).toFixed(1) + ' m', Math.max((u[0] + q[0]) / 2, u[0] + 106), u[1] + 32, 32, LN, 600, 'center')); }
    calc(['M = m · g · r', 'r = 294 kN·m / 19.62 kN', 'r = 15 m'], MS, t, 560, 1235, null, OUT0 + .2);
    alpha(w(OUT0 - .1, e), () => { txt('net moment', 60, 270, 32); txt('= ' + net.toFixed(0) + ' kN·m', 60, 324, 40, FC, 800); });
    { const R = [], k = S.wx * 2; for (let i = 0; i <= 12; i++) { const u = lerp(R0 * 2, k, i / 12); R.push([u, Math.max(0, 294 - 19.62 * u)]); } graph(640, 420, 340, 130, 15, 150, [5, 10, 15], [0, 50, 100, 150], 'r (m)', 'net moment (kN·m)', R, w(OUT0 - .1, e)); }
    assume('Example. Balance: maker\'s chart.', w(MS[0], e), 1412, 800); }
  // 5: bolts out
  leader('joint bolts out', W_(.45, MT0 + .02, .58), px(W_(.45, MT0, .58)) && 640 - px(W_(.45, MT0, .58))[0], 1290 - px(W_(.45, MT0, .58))[1], w(OUT[0] - .2, 20.6), 34);
  // 6: lifted weight, force per ram, piston area, oil pressure. Vectors: 0.003 units per kN
  { const e = ZI + .05, K3 = .005; alpha(w(WC[2] - .4, e), () => vec(W_(0, ty + 3.5, .2), W_(0, ty + 3.5 - 588.6 * K3, .2), grow(WC[2]), LN, 7)); leader('W', W_(0, ty + 2.7, .2), 120, -40, w(WC[2], e), 40);
    alpha(w(FCT[2] - .4, e), () => { for (const z of [1.0, -1.0]) vec(W_(0, ty - 4.7, z), W_(0, ty - 4.7 + 294.3 * K3, z), grow(FCT[2]), LN, 7); }); { const v = W_(.02, ty - 4.1, 1), q = px(v); leader('F', v, 690 - q[0], 1350 - q[1], w(FCT[2], e), 40); }
    calc(['W = m · g', '  = 60,000 kg × 9.81', '  = 588.6 kN (60 t)'], WC, t, 576, 1090, null, FCT[0] - .1); calc(['F = W / 2   per ram', '  = 588.6 kN / 2', '  = 294.3 kN (30 t)'], FCT, t, 576, 1090, null, e);
    scaleBar(W_(0, ty, 0), W_(0, ty + 200 * K3, 0), 620, 1290, w(WC[2], e), '200 kN'); assume('Ideal: no friction, equal share.', w(WC[0], e), 1030, 800); }
  if (t > ZI && t < ZO + .9) { const e = ZO + .15, py = pist.position.y, X = 480, to = (s, v, y, a) => { const q = px(v); leader(s, v, X - q[0], y - q[1], a, 33); };
    centre([RW(0, RL - .6, .1), RW(0, -1, .1)], w(ZI + .9, e)); to('oil pressure p', RW(RB - .2, RL - .9, .1), 665, w(PC[0] - .1, e)); to('piston', RW(RB - .1, py, .1), 850, w(ZI + .95, e)); to('rod', RW(.5, 3.6, .5), 1390, w(ZI + 1.1, e));
    alpha(w(AC[0] - .1, PC[0]), () => { const a = px(RW(-RB, 5.4, .6)), b = px(RW(RB, 5.4, .6)); dim('', a, b, 0, 1); line([b, [X - 14, b[1]]], LN, 1.8); txt('d = 160 mm', X, b[1], 34); });
    alpha(w(PC[0], e), () => { for (let i = -2; i <= 2; i++) { const a = px(RW(i * .3, Math.min(RL - .6, py + 1.3), .2)), b = px(RW(i * .3, py + .45, .2)); line([a, b], FC, 4); tip(b, Math.PI / 2, 18, FC); } }); alpha(w(PC[2] - .3, e), () => { const a = RW(0, 2.6, .7), b = RW(0, -.4, .7); vec(a, b, grow(PC[2]), FC, 8); const p = px(b); txt('F', p[0] + 24, p[1] - 30, 38, FC, 800); });
    calc(['A = π · d² / 4', '  = π × (160 mm)² / 4', '  = 20,106 mm²'], AC, t, X, 1110, null, PC[0] - .1); calc(['p = F / A', '  = 294,300 N / 20,106 mm²', '  = 14.6 MPa (146 bar)'], PC, t, X - 8, 1110, null, e); assume('Example ram, cut open. Friction ignored.', w(PC[0] - .1, e), 1490, 715); }
  // 7: strokes
  { const e = 32.5, s = S.up / ST, a = w(ZO + .7, e); graph(700, 1310, 290, 150, 2, 3, [0, 1, 2], [1, 2, 3], 'strokes', 'height (m)', [[0, 0], [s, S.up * 2]], a); const q = t < JACK[0] + .05 ? 'stroke 1: push 1.5 m' : t < JACK[1] - .88 ? 'lock, reset the ram' : t < JACK[1] + .05 ? 'stroke 2: push 1.5 m' : '2 × 1.5 m = 3 m'; alpha(a, () => txt(q, 640, 1060, 33, t > JACK[1] ? FC : LN, 800)); }
  // 8: the gap, the section, the bolts
  { const v = W_(.5, MT0 + .75, .5), q = px(v); leader('gap = 3 m', v, 640 - q[0], 1120 - q[1], w(GAPT, 35.7), 36, FC); dim('', W_(-.05, MT0 + .04, .56), W_(-.05, MT0 + SH - .04, .56), 0, w(GAPT, 35.7)); const u = W_(.45, MT0 + SH, .6), k = px(u); leader('bolted', u, 640 - k[0], 1200 - k[1], w(PIN[0], 38.1), 34); }
  assume('No slewing while the crane climbs', w(JACK[0] - 1, 32.5) + w(35.8, 38), 1415, 790);
  // 9: the counter, then the sum
  { const n = TK.filter(q => t >= q).length + 1; alpha(w(39.5, HC[0] - .1), () => { txt('n = ' + n + (n > 1 ? ' sections' : ' section'), 90, 262, 36); txt('h = n × 3 m = ' + n * 3 + ' m', 90, 316, 41, FC, 800); });
    calc(['h = n · section height', '  = 10 × 3 m', '  = 30 m'], HC, t, 90, 250, null, 50); dim('30 m', W_(.5, MT0, .5), W_(.5, ty, .5), 105, w(HC[0], 50), 36, 1); { const v = W_(.66, 20.6, .6), q = px(v); leader('wall ties', v, 790 - q[0], 70, w(HC[0], 50), 32); }
    assume('Time-lapse. Example values, external climbing with two rams.', w(40, 50), 425); }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const lw = 141; alpha(.7, () => g.drawImage(logo, 64, 84, lw, lw * logo.height / logo.width));   // client: transparent PNG, top left, 70% opacity
  alpha(Math.max(1 - seg(t, TITLE - .35, TITLE), seg(t, END - .25, DUR - .08)), () => { rich([['How does a tower crane']], 320, 800, 74, 1000); rich([['grow with the building?', 1]], 410, 800, 80, 1000); });
  subs(t); const out = 1 - seg(t, FLY + .7, FLY + 1.2);
  alpha(seg(t, BRAND, BRAND + .4) * out, () => { rich([['Newton Crane Industries', 1]], 336, 800, 74, 1000); font(800, 66); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = '#fff'; g.shadowBlur = 18; g.fillStyle = INK; g.fillText('Engineering the Movement.', W / 2, 1560); });
};
// ---------- sound events for mix.py ----------
const both = t => [{ type: 'land', t }, { type: 'clank', t }];
window.EV = [
  { type: 'music', t: 0, a: T(4) - .3, b: IN, end: BRAND }, ...CY.flatMap(([p, l]) => [{ type: 'motor', kind: 'hoist', t: Math.max(.1, p), t1: l }, ...both(l)]), { type: 'motor', kind: 'ct', t: SHUT - 1.7, t1: SHUT }, ...both(SHUT), ...[7.75, 8, 8.25].map(t => ({ type: 'tick', t })), { type: 'motor', kind: 'hoist', t: PICK, t1: PARK - .8 }, { type: 'motor', kind: 'ct', t: PARK - 1.3, t1: PARK }, { type: 'clank', t: PARK }, { type: 'motor', kind: 'hoist', t: GRAB, t1: 15.2 }, { type: 'motor', kind: 'ct', t: OUT0, t1: EVEN }, { type: 'button', t: EVEN },
  ...[MS, WC, FCT, AC, PC, HC].flatMap(q => [{ type: 'tick', t: q[0] }, { type: 'tick', t: q[1] }, { type: 'button', t: q[2] }]), ...OUT.map(t => ({ type: 'clank', t })), { type: 'whoosh', t: ZI + .5 }, { type: 'gear', t: PC[0], t1: ZO + .3 }, { type: 'whoosh', t: ZO + .4 }, ...JACK.flatMap(t => [{ type: 'gear', t: t - .9, t1: t }, { type: 'land', t }]), { type: 'tick', t: GAPT }, { type: 'roll', t: IN - .9, t1: IN }, ...both(IN), ...PIN.map(t => ({ type: 'clank', t })), ...TK.map(t => ({ type: 'clank', t })), { type: 'whoosh', t: FLY + 1 },
];
await logo.decode();
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
