// How are huge metro bridge sections placed above a busy road? 1080x1920. A launching girder builds one span, then slides to the next.
// Look, materials and text helpers from the approved films. The picture is a pure function of t; pieces lock in on a 120 beats per minute grid.
// Illustrative span-by-span method (one common way of building): sizes, piece count and timing are not a real project's.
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
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
await Promise.all([500, 600, 700, 800, 900].map(w => document.fonts.load(`${w} 40px Inter`)));
camera.far = 320;
const L = 12, WARP = 5 * L, N = 10, SL = 1.15, world = group(scene), rnd = mulberry(7);       // span length, pieces per span, piece length (1 unit is about 2 m)
const CAP_Y = 6, BY = 6.16, HUP = .45, GY = 9.3;                                // pier cap top, deck underside when seated, how much higher it hangs, girder underside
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
composer.insertPass(new UnrealBloomPass(new THREE.Vector2(W * SS, H * SS), .32, .55, 1.7), composer.passes.length - 1);

conc = weather(mat('#bdbfbe', 0, .88, conO), { dirt: '#5a564e', rust: '#77736a', amt: .42, rusty: .35, streak: .4, off: true }); finM = weather(mat('#aeb0ae', 0, .9, conO), { dirt: '#4a4740', rust: '#6b675e', amt: .5, rusty: .4, streak: .55, off: true }); pierM = weather(mat('#8f918f', 0, .92, conO), { dirt: '#3e3b35', rust: '#5f5a50', amt: .6, rusty: .45, streak: .7 });
const LOOP = 5 * L;                                               // the camera ends five spans further on; everything the first frame sees repeats there
// ---------- sky, haze ----------
let skyDome; const farSky = [];
scene.fog = new THREE.Fog('#272a31', 44, 230);
{
  const sky = canvasTex(2048, 1024, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#0a0c11'); l.addColorStop(.3, '#14171e'); l.addColorStop(.43, '#262931'); l.addColorStop(.485, '#46423f'); l.addColorStop(.505, '#5a4f45'); l.addColorStop(.52, '#272a31'); l.addColorStop(1, '#191b20'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const y = h * (.18 + rnd() * .3), a = .012 + rnd() * .03, r = 40 + rnd() * 170, x = rnd() * w; g.save(); g.translate(x, y); g.scale(1, .16 + rnd() * .14); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(${150 + y / 8},146,144,${a * 2.2})`); q.addColorStop(1, 'rgba(150,146,144,0)'); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(220,228,255,${.1 + rnd() * .35})`; g.fillRect(rnd() * w, rnd() * h * .33, 1.4, 1.4); }
  });
  const o = skyDome = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 32), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false })); o.renderOrder = -5; o.frustumCulled = false; world.add(o); noAO.push(o);
}
// far skyline in two hazy layers
for (const [z, hh, base, lit, seed] of [[-118, 52, '#2e3036', .13, 3], [-74, 36, '#1f2126', .22, 9]]) {
  const r = mulberry(seed), t = canvasTex(4096, 512, (g, w, h) => { for (let x = -20; x < w;) { const bw = 34 + r() * 90, bh = h * (.22 + r() * r() * .75); g.fillStyle = base; g.fillRect(x, h - bh, bw, bh); if (r() < .3) g.fillRect(x + bw * .35, h - bh - 16, bw * .3, 16); for (let a = x + 5; a < x + bw - 5; a += 7) for (let b = h - bh + 7; b < h; b += 9) if (r() < lit) { g.fillStyle = r() < .7 ? `rgba(255,206,140,${.25 + r() * .45})` : `rgba(190,214,255,${.2 + r() * .35})`; g.fillRect(a, b, 3.4, 4); } x += bw + r() * 14; } });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(420, hh), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false })); o.position.set(25, hh / 2 - .5, z); o.renderOrder = -4; world.add(o); noAO.push(o); farSky.push(o);
}
// ---------- buildings: facades drawn window by window (one bay 1.5 wide, one floor 1.5 high), balconies, shops, roof gear ----------
const FC = 8, FF = 8;
function facade(kind, wall, litP) {
  const cw = 128, ch = 144, W2 = FC * cw, H2 = FF * ch, em = document.createElement('canvas'); em.width = W2; em.height = H2; const e = em.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, W2, H2);
  const map = canvasTex(W2, H2, g => {
    g.fillStyle = wall; g.fillRect(0, 0, W2, H2); for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.03)'; g.fillRect(rnd() * W2, rnd() * H2, 2 + rnd() * 40, 2 + rnd() * 60); }
    for (let f = 0; f < FF; f++) { const strip = rnd() < .35, fl = rnd();
      for (let c = 0; c < FC; c++) {
        const x = c * cw, y = f * ch, on = kind === 'glass' ? (strip ? rnd() < .85 : rnd() < litP * .4) : rnd() < litP, warm = kind === 'glass' ? rnd() < .25 : rnd() < .8, col = warm ? [255, 196 + rnd() * 30, 120 + rnd() * 40] : [205, 225, 255], a = .35 + rnd() * .55;
        const win = (wx, wy, ww, wh) => {
          g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(wx - 5, wy - 5, ww + 10, wh + 12); g.fillStyle = kind === 'glass' ? '#39424d' : '#8f8d86'; g.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
          const q = g.createLinearGradient(wx, wy, wx + ww * .6, wy + wh); q.addColorStop(0, '#2b3644'); q.addColorStop(.5, '#151b24'); q.addColorStop(1, '#0d1118'); g.fillStyle = q; g.fillRect(wx, wy, ww, wh);
          if (on) { const l = e.createLinearGradient(0, wy, 0, wy + wh); l.addColorStop(0, `rgba(${col},${a})`); l.addColorStop(1, `rgba(${col},${a * .45})`); e.fillStyle = l; e.fillRect(wx, wy, ww, wh); if (kind !== 'glass') { e.fillStyle = `rgba(0,0,0,${.3 + rnd() * .35})`; const cu = ww * (.12 + rnd() * .22); e.fillRect(wx, wy, cu, wh); e.fillRect(wx + ww - cu, wy, cu, wh); if (rnd() < .5) e.fillRect(wx + ww * (.3 + rnd() * .3), wy + wh * .55, ww * .16, wh * .45); } else { e.fillStyle = 'rgba(255,255,255,.35)'; e.fillRect(wx + 8, wy + 8, ww - 16, 5); e.fillStyle = 'rgba(0,0,0,.45)'; e.fillRect(wx, wy + wh * .72, ww, wh * .28); } }
          g.fillStyle = kind === 'glass' ? '#39424d' : '#77756f'; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); e.fillStyle = '#000'; e.fillRect(wx + ww / 2 - 2, wy, 4, wh);
        };
        if (kind === 'glass') win(x + 5, y + 14, cw - 10, ch - 22);
        else if (kind === 'flat') { win(x + 26, y + 34, 76, 74); g.fillStyle = 'rgba(210,208,200,.5)'; g.fillRect(x + 18, y + 114, 92, 6); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + 30, y + 120, 8 + rnd() * 20, 24); if (rnd() < .3) { g.fillStyle = '#b9bab8'; g.fillRect(x + 84, y + 84, 36, 26); g.fillStyle = '#6c6e6e'; g.beginPath(); g.arc(x + 102, y + 97, 10, 0, TAU); g.fill(); } }
        else { win(x + (c % 2 ? 14 : 34), y + 26, 80, 104); }
      }
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, f * ch + ch - 5, W2, 5); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, f * ch, W2, 6);
    }
  });
  const et = new THREE.CanvasTexture(em); et.colorSpace = THREE.SRGBColorSpace; et.anisotropy = 8; for (const t of [map, et]) t.wrapS = t.wrapT = THREE.RepeatWrapping; return { map, et, kind };
}
const FAC = [['flat', '#8b8171', .3], ['glass', '#2c343e', .3], ['bal', '#93897a', .32], ['flat', '#75797e', .26], ['bal', '#7d6f63', .34], ['glass', '#38424b', .25], ['flat', '#8f7a66', .3], ['bal', '#868c90', .3]].map(a => facade(...a));
const shopT = [0, 1].map(() => { const n = 8, cw = 256, em = document.createElement('canvas'); em.width = n * cw; em.height = 256; const e = em.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, n * cw, 256);
  const names = ['MEDICAL', 'BAKERY', 'HARDWARE', 'TEA STALL', 'BOOKS', 'ELECTRICALS', 'TAILOR', 'SWEETS', 'PAINTS', 'STATIONERY', 'FRUIT', 'TYRES'], cols = ['#b3262b', '#1d5fa8', '#1f7a45', '#b5651d', '#5a3a8c', '#137b80'];
  const map = canvasTex(n * cw, 256, g => { g.fillStyle = '#4c4a46'; g.fillRect(0, 0, n * cw, 256); for (let i = 0; i < n; i++) { const x = i * cw, open = rnd() < .62, c = cols[Math.floor(rnd() * 6)], nm = names[Math.floor(rnd() * names.length)];
    for (const [q, k] of [[g, 1], [e, open ? .75 : .1]]) { q.globalAlpha = k; q.fillStyle = c; q.fillRect(x + 8, 10, cw - 16, 56); q.fillStyle = '#fff'; q.font = '800 34px Inter'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(nm, x + cw / 2, 40, cw - 40); q.globalAlpha = 1; }
    if (open) { const l = e.createLinearGradient(0, 80, 0, 250); l.addColorStop(0, 'rgba(255,236,200,.95)'); l.addColorStop(1, 'rgba(255,205,140,.5)'); e.fillStyle = l; e.fillRect(x + 16, 78, cw - 32, 172); g.fillStyle = '#7a6a55'; g.fillRect(x + 16, 78, cw - 32, 172); for (let s = 0; s < 4; s++) { e.fillStyle = 'rgba(20,14,8,.75)'; e.fillRect(x + 22, 112 + s * 34, cw - 44, 4); for (let b = 0; b < 14; b++) { e.fillStyle = `rgba(${40 + rnd() * 160},${30 + rnd() * 120},${20 + rnd() * 90},.7)`; e.fillRect(x + 24 + b * 15, 90 + s * 34, 11, 21); } } e.fillStyle = 'rgba(0,0,0,.8)'; const px0 = x + 50 + rnd() * 130; e.fillRect(px0, 160, 26, 90); e.beginPath(); e.arc(px0 + 13, 150, 12, 0, TAU); e.fill(); }
    else { for (let y = 78; y < 250; y += 9) { g.fillStyle = y % 18 ? '#7e8386' : '#5f6467'; g.fillRect(x + 16, y, cw - 32, 9); } } } });
  const et = new THREE.CanvasTexture(em); et.colorSpace = THREE.SRGBColorSpace; et.wrapS = map.wrapS = THREE.RepeatWrapping; return { map, et }; });
{
  const slabs = [], rails = [], roof = group(world), tank = mat('#15171a', 0, .6), rc = mat('#2c2e31', 0, .95);
  // each building has its own groups and remembers its random numbers, so it can be removed or built again elsewhere
  const blds = []; let tape = null, ti = 0, log = [], gw, gr; const rb = () => { if (tape) return tape[ti++]; const v = rnd(); log.push(v); return v; };
  const build = (...q) => { log = []; gw = group(world); gr = group(roof); const a = slabs.length, r = raise(...q); blds.push({ q, row: q[6] ? 1 : 2, x0: r[0], x1: r[1], tape: log, gw, gr, a, b: slabs.length }); };
  const raise = (x, z, w, h, d, f, shop) => {
    const cl = (t, rx, ry) => { const q = t.clone(); q.needsUpdate = true; q.repeat.set(rx, ry); q.offset.set(ox, oy); return q; }, ox = Math.floor(rb() * 8) / 8, oy = Math.floor(rb() * 8) / 8, nb = Math.round(w / 1.5), nf = Math.round(h / 1.5); w = nb * 1.5; h = nf * 1.5;
    const m = new THREE.MeshStandardMaterial({ map: cl(f.map, nb / FC, nf / FF), emissiveMap: cl(f.et, nb / FC, nf / FF), emissive: '#ffffff', emissiveIntensity: 1.0, color: f.kind === 'glass' ? '#8a8f98' : '#5b5a5c', roughness: f.kind === 'glass' ? .34 : .92, metalness: f.kind === 'glass' ? .25 : 0 }), y0 = shop ? 1.8 : 0;
    const o = add(gw, new THREE.BoxGeometry(w, h, d), [m, m, rc, rc, m, m], x, y0 + h / 2, z); o.castShadow = false;
    if (shop) { const s = shopT[Math.floor(rb() * 2)], k = Math.round(w / 1.9), sx = Math.floor(rb() * 8) / 8, c2 = t => { const q = t.clone(); q.needsUpdate = true; q.repeat.set(k / 8, 1); q.offset.set(sx, 0); return q; }, sm = new THREE.MeshStandardMaterial({ map: c2(s.map), emissiveMap: c2(s.et), emissive: '#ffffff', emissiveIntensity: 1.15, roughness: .8 }); add(gw, new THREE.BoxGeometry(w, 1.8, d + .3), [rc, rc, rc, rc, sm, rc], x, .9, z).castShadow = false; box(gr, w + .1, .06, 1.0, rc, x, 1.82, z + d / 2 + .45); pool(gw, '#ffcf95', w * 1.1, 4.4, x, z + d / 2 + 2.0, .16, .19); }
    box(gr, w + .1, .35, .12, rc, x, y0 + h + .17, z + d / 2); for (const s of [-1, 1]) box(gr, .12, .35, d, rc, x + s * w / 2, y0 + h + .17, z); box(gr, 1.6, 1.3, 1.6, rc, x + w * .2, y0 + h + .65, z - d * .1);
    for (let i = 0; i < 1 + rb() * 3; i++) cyl(gr, .42, .8, tank, 'y', x - w * .35 + i * 1.0, y0 + h + .55, z + d * .15); if (h > 17) { cyl(gr, .03, 3.4, M.dark, 'y', x - w * .2, y0 + h + 1.7, z); box(gr, .12, .12, .12, hot('#ff2a1c', 5), x - w * .2, y0 + h + 3.45, z).castShadow = false; halo(gw, '#ff3a28', 2.4, x - w * .2, y0 + h + 3.45, z, .5); }
    if (f.kind === 'bal') for (let a = 0; a < nf; a++) for (let b = 0; b < nb; b += 2) { const cx = x - w / 2 + b * 1.5 + 1.5, y = y0 + a * 1.5; if (cx + 1.3 > x + w / 2 + .1) continue; slabs.push([cx, y + .05, z + d / 2 + .38]); rails.push([cx, y + .34, z + d / 2 + .74]); }
    return [x - w / 2, x + w / 2];
  };
  for (let x = -120, i = 0; x < 178; i++) { const w = 7.5 + Math.floor(rnd() * 5) * 1.5, h = 6 + Math.floor(rnd() * 8) * 1.5; build(x + w / 2, -17.5 - rnd() * 1.5, w, h, 7.5, FAC[Math.floor(rnd() * 8)], true); x += w + .4 + (rnd() < .22 ? 4 : 0); }
  for (let x = -130; x < 190;) { const w = 9 + Math.floor(rnd() * 5) * 1.5, h = 16.5 + Math.floor(rnd() * 13) * 1.5; build(x + w / 2, -33 - rnd() * 7, w, h, 9, FAC[Math.floor(rnd() * 8)], false); x += w + 1.5 + rnd() * 6; }
  { // the first frame sees x -20..5 of the front row and -50..3 of the row behind it
    const see = { 1: [-20, 5], 2: [-50, 3] }, cp = blds.filter(o => o.x1 > see[o.row][0] && o.x0 < see[o.row][1]), gone = blds.filter(o => cp.some(c => c.row === o.row && o.x1 > c.x0 + LOOP && o.x0 < c.x1 + LOOP));
    for (const o of gone) { o.gw.removeFromParent(); o.gr.removeFromParent(); for (let i = o.a; i < o.b; i++) slabs[i] = rails[i] = null; }
    for (const c of cp) { tape = c.tape; ti = 0; gw = group(world); gr = group(roof); raise(c.q[0] + LOOP, ...c.q.slice(1)); } tape = null;
  }
  const inst = (geo, m, L3) => { const L2 = L3.filter(Boolean); const o = new THREE.InstancedMesh(geo, m, L2.length), q = new THREE.Matrix4(); L2.forEach((p, i) => o.setMatrixAt(i, q.makeTranslation(...p))); o.receiveShadow = true; o.frustumCulled = false; world.add(o); return o; };
  inst(new THREE.BoxGeometry(2.6, .1, .78), rc, slabs); inst(new THREE.BoxGeometry(2.6, .5, .03), mat('#3b3d40', .2, .6), rails); bake(roof);
}
// ---------- road: worn asphalt, faded lines, painted kerbs, pavements, trees, street lights ----------
{
  const aspD = (() => { const t = canvasTex(1024, 1024, (g, w) => {
    g.fillStyle = '#3a3b3e'; g.fillRect(0, 0, w, w); for (let i = 0; i < 42000; i++) { const v = rnd(); g.fillStyle = v < .5 ? `rgba(0,0,0,${.1 + rnd() * .2})` : `rgba(210,208,200,${.04 + rnd() * .13})`; g.fillRect(rnd() * w, rnd() * w, 1 + rnd() * 2.4, 1 + rnd() * 2.4); }
    for (let i = 0; i < 26; i++) { const r = 60 + rnd() * 190, x = rnd() * w, y = rnd() * w, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rnd() < .5 ? '0,0,0' : '150,148,140'},.12)`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }
    g.strokeStyle = 'rgba(8,8,9,.75)'; for (let i = 0; i < 7; i++) { let x = rnd() * w, y = rnd() * w, a = rnd() * TAU; g.lineWidth = 1.2 + rnd() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 34; k++) { a += (rnd() - .5) * .9; x += Math.cos(a) * 11; y += Math.sin(a) * 11; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(16,16,18,.5)'; g.fillRect(610, 180, 230, 150); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 4; g.strokeRect(610, 180, 230, 150); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(420 / 10, 200 / 9); return t; })();
  const f = add(world, new THREE.PlaneGeometry(420, 200), new THREE.MeshStandardMaterial({ map: aspD, bumpMap: aspD, bumpScale: 1.4, roughness: .62, metalness: .04 }), 20, 0, 0); f.rotation.x = -Math.PI / 2; f.castShadow = false;
  // darker wheel tracks along each lane
  const track_ = canvasTex(16, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); for (const [q, a] of [[0, 0], [.2, .34], [.36, .05], [.64, .05], [.8, .34], [1, 0]]) l.addColorStop(q, `rgba(0,0,0,${a})`); g.fillStyle = l; g.fillRect(0, 0, w, h); }), tm = new THREE.MeshBasicMaterial({ map: track_, transparent: true, depthWrite: false }); for (const s of [-1, 1]) for (const z of [4.25, 6.05]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(400, 1.7), tm); o.rotation.x = -Math.PI / 2; o.position.set(20, .006, s * z); o.renderOrder = 1; world.add(o); noAO.push(o); }
  const worn = (len, base) => { const t = canvasTex(1024, 32, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(0,0,0,${.2 + rnd() * .7})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 11, 1 + rnd() * 4); } }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(len > 9 ? len / 7.5 : len / 8, 1); return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .7, depthWrite: false }); };
  for (const s of [-1, 1]) for (const [z, c] of [[3.35, '#c79a2a'], [7.0, '#cfcfca']]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(400, .1), worn(400, c)); o.rotation.x = -Math.PI / 2; o.position.set(20, .012, s * z); o.receiveShadow = true; o.renderOrder = 1; world.add(o); }
  const dm = worn(1.5, '#cfcfca'), dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, .1).rotateX(-Math.PI / 2), dm, 268), m4 = new THREE.Matrix4(); for (let i = 0; i < 268; i++) dash.setMatrixAt(i, m4.makeTranslation(-180 + (i >> 1) * 3, .012, i % 2 ? 5.15 : -5.15)); dash.receiveShadow = true; dash.frustumCulled = false; dash.renderOrder = 1; world.add(dash);
  const rcW = weather(mat('#8b8c8a', 0, .9), { amt: .6, rusty: .3, streak: .5 });
  // kerb stones painted black and yellow, tiled pavements
  const pave = canvasTex(512, 512, (g, w) => { g.fillStyle = '#6f6a64'; g.fillRect(0, 0, w, w); for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { const v = 96 + rnd() * 26; g.fillStyle = `rgb(${v + 6},${v},${v - 6})`; g.fillRect(a * 64 + 2, b * 64 + 2, 60, 60); } for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(rnd() * w, rnd() * w, rnd() * 22, rnd() * 10); } }); pave.wrapS = pave.wrapT = THREE.RepeatWrapping; pave.repeat.set(400 / 2.4, 5.2 / 2.4);
  for (const s of [-1, 1]) { const o = add(world, new THREE.BoxGeometry(400, .17, 5.4), new THREE.MeshStandardMaterial({ map: pave, bumpMap: pave, bumpScale: 1, roughness: .85 }), 20, .085, s * 10.25); o.castShadow = false; }
  for (const [k, c] of [[0, '#1c1c1d'], [1, '#c39a2c']]) { const o = new THREE.InstancedMesh(new RoundedBoxGeometry(.98, .24, .2, 2, .03), weather(mat(c, 0, .75), { amt: .6, rusty: 0, streak: .2 }), 400); let n = 0; for (let i = 0; i < 200; i++) for (const s of [-1, 1]) o.setMatrixAt(n++, m4.makeTranslation(-80 + i * 2 * .5 * 2 + k, .1, s * 7.5)); o.receiveShadow = true; o.frustumCulled = false; world.add(o); }
  // service lane on the camera side with parked cars, so the foreground is not empty
  for (const [z, c] of [[13.2, '#bdbdb8'], [18.6, '#bdbdb8']]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(400, .09), worn(400, c)); o.rotation.x = -Math.PI / 2; o.position.set(20, .012, z); world.add(o); }
  // trees: displaced clumps of foliage on a trunk
  const leafT = canvasTex(256, 256, (g, w) => { for (let i = 0; i < 46; i++) { const a = rnd() * TAU, r = rnd() * 88, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r, l = 17 + rnd() * 17, v = rnd(); g.save(); g.translate(x, y); g.rotate(rnd() * TAU); g.fillStyle = `rgb(${66 + v * 62},${92 + v * 66},${40 + v * 34})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .55, l, 0); g.quadraticCurveTo(0, l * .55, -l, 0); g.fill(); g.strokeStyle = 'rgba(30,46,20,.5)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); } });
  const leaf = (() => { const G = [], r = mulberry(21), C = [...Array(8)].map((_, i) => { const a = i * 2.4; return [Math.cos(a) * (.35 + .55 * r()), 3.0 + r() * 1.3, Math.sin(a) * (.35 + .55 * r()), .6 + r() * .4]; }); for (let k = 0; k < 520; k++) { const c = C[k % 8], u = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - u * u), n = V(q * Math.cos(a), u * .8, q * Math.sin(a)), d = c[3] * (.72 + .34 * r()), g = new THREE.PlaneGeometry(.5, .5); g.rotateX((r() - .5) * 2.4); g.rotateY(r() * TAU); g.rotateZ(r() * TAU); g.translate(c[0] + n.x * d, c[1] + n.y * d, c[2] + n.z * d); const m = n.clone().add(V(c[0] * .5, .25, c[2] * .5)).normalize(), nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, m.x, m.y, m.z); G.push(g); } return mergeGeometries(G); })();
  const trunk = mergeGeometries([new THREE.CylinderGeometry(.08, .14, 2.6, 9).translate(0, 1.3, 0), new THREE.CylinderGeometry(.04, .07, 1.3, 7).rotateZ(.6).translate(-.35, 2.7, 0), new THREE.CylinderGeometry(.04, .07, 1.2, 7).rotateZ(-.55).translate(.32, 2.7, .1)]);
  const TR = []; for (let i = -14; i < 30; i++) if (rnd() < .82) TR.push([i * 7 + 2.5 + rnd() * 2, .15, -10.6 - rnd() * .8, .8 + rnd() * .5, rnd() * 6]); { const cp = TR.filter(p => p[0] > -18 && p[0] < 13), keep = TR.filter(p => p[0] < 41 || p[0] > 74); TR.length = 0; TR.push(...keep, ...cp.map(([x, ...r]) => [x + LOOP, ...r])); } const q4 = new THREE.Quaternion(), e4 = new THREE.Euler();
  for (const [geo, m] of [[leaf, new THREE.MeshStandardMaterial({ map: leafT, alphaTest: .45, side: THREE.DoubleSide, roughness: .85, color: '#9aa08c' })], [trunk, mat('#3d3126', 0, .95)]]) { const o = new THREE.InstancedMesh(geo, m, TR.length); TR.forEach(([x, y, z, s, a], i) => o.setMatrixAt(i, m4.compose(V(x, y, z), q4.setFromEuler(e4.set(0, a, 0)), V(s, s, s)))); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; world.add(o); }
  // planters and bollards on the near pavement, clear of the first and last camera positions
  { const at = []; for (let i = -9; i < 24; i++) { const x = i * 5.2 + 1; if ((x > 3 && x < 21) || (x > 61 && x < 82)) continue; at.push(x); } const o = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ map: leafT, alphaTest: .45, side: THREE.DoubleSide, roughness: .85, color: '#a2a890' }), at.length * 3), b = group(world); let n = 0; for (const x of at) { box(b, 2.6, .42, .8, rcW, x, .38, 11.6); for (const q of [-.8, 0, .8]) o.setMatrixAt(n++, m4.compose(V(x + q, -.52, 11.6), q4.setFromEuler(e4.set(0, x + q * 3, 0)), V(.4, .4, .4))); for (const q of [-1.9, 1.9]) { cyl(b, .06, .62, M.web, 'y', x + q, .48, 8.2); cyl(b, .063, .08, M.yellow, 'y', x + q, .68, 8.2); } } o.castShadow = o.receiveShadow = true; o.frustumCulled = false; world.add(o); bake(b); }
  // street lights
  const lampAt = i => i * 14 + (i > 2 ? 10 : 6), post = group(world); for (let i = -8; i < 14; i++) { const x = lampAt(i); cyl(post, .1, .5, M.dark, 'y', x, .4, -8.5, .14); cyl(post, .045, 5.2, M.web, 'y', x, 2.75, -8.5, .075); const a = tube(post, [V(x, 5.3, -8.5), V(x, 5.62, -8.3), V(x, 5.72, -7.7), V(x, 5.72, -7.0)], .04, M.web, 16); box(post, .26, .08, .66, M.web, x, 5.72, -6.75); box(post, .19, .02, .5, hot('#ffd7a0', 7), x, 5.67, -6.72).castShadow = false; halo(world, '#ffc27a', 3.4, x, 5.62, -6.7, .5); pool(world, '#ffb566', 12, 9, x, -6.2, .3); } bake(post);
  for (let i = -1; i < 6; i++) { const l = new THREE.PointLight('#ffb870', 46, 17, 1.7); l.position.set(lampAt(i), 5.3, -6.4); world.add(l); }
}
// ---------- vehicles: bodies cut from side profiles, glass, wheels, lamps with light on the road ----------
const carM = { glass: mat('#0b0f14', .3, .08, { clearcoat: 1 }), tyre: mat('#111214', 0, .85), rim: mat('#9aa0a6', .85, .3), trim: mat('#17191c', .1, .6), chrome: mat('#c9ced3', .9, .22), head: hot('#fff1d2', 7), tail: hot('#ff2214', 4), plate: mat('#d8d6cc', 0, .6), canvasG: mat('#c9a21a', 0, .8), autoG: paint('#1f6b3c') };
const prof = (pts, d, bev) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; p.length === 4 ? s.quadraticCurveTo(...p) : s.lineTo(...p); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -(d - 2 * bev) / 2); return g; };
const wheelAt = (g, x, z, r) => { cyl(g, r, .14, carM.tyre, 'z', x, r, z); cyl(g, r * .62, .15, carM.rim, 'z', x, r, z); cyl(g, r * .2, .16, carM.trim, 'z', x, r, z); };
function vehicle(kind, col) {                                      // front towards +x, 1 unit is about 2 m
  const g = group(world); let L2 = 2.05, hz = .42, hy = .44;
  if (kind === 'truck') { L2 = 3.6; hz = .46; hy = .5; box(g, 3.5, .16, .8, carM.trim, 0, .42, 0); add(g, prof([[.95, .4], [1.78, .4], [1.8, .85, 1.74, 1.0], [1.62, 1.6], [.95, 1.62]], 1.14, .04), col); box(g, .03, .42, .98, carM.glass, 1.7, 1.22, 0).rotation.z = .26; for (const s of [-1, 1]) box(g, .36, .34, .02, carM.glass, 1.32, 1.24, s * .575); box(g, 2.6, 1.42, 1.2, M.pale, -.5, 1.24, 0); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) box(g, .04, 1.36, .02, M.grey, -1.7 + i * .3, 1.24, s * .605); for (const x of [-1.25, -.75, 1.3]) for (const s of [-.5, .5]) wheelAt(g, x, s, .26); box(g, .04, .14, 1.1, carM.trim, 1.83, .46, 0); }
  else if (kind === 'bus') { L2 = 5.2; hz = .5; hy = .5; add(g, prof([[-2.6, .34], [2.55, .34], [2.62, .8, 2.56, 1.2], [2.46, 1.62], [-2.55, 1.64], [-2.62, 1.0, -2.6, .34]], 1.26, .05), col); for (const s of [-1, 1]) { box(g, 4.7, .52, .02, new THREE.MeshStandardMaterial({ color: '#1a1f26', emissive: '#ffe2ae', emissiveIntensity: .75, roughness: .3 }), -.1, 1.22, s * .632); for (let i = 0; i < 8; i++) box(g, .06, .54, .03, col, -2.3 + i * .64, 1.22, s * .636); box(g, 5.0, .07, .02, M.white, 0, .72, s * .634); } box(g, .03, .66, 1.06, carM.glass, 2.56, 1.18, 0).rotation.z = .1; for (const x of [-1.6, 1.65]) for (const s of [-.56, .56]) wheelAt(g, x, s, .25); }
  else if (kind === 'auto') { L2 = 1.35; hz = 0; hy = .52; add(g, prof([[-.66, .22], [.42, .22], [.62, .32], [.6, .62, .42, .72], [.36, .5], [-.1, .46], [-.14, .7], [-.68, .72]], .66, .03), carM.autoG); add(g, prof([[-.68, .72], [-.62, 1.0], [.2, 1.02], [.4, .72], [.34, .7], [.16, .94], [-.54, .92], [-.6, .72]], .68, .03), carM.canvasG); box(g, .02, .3, .5, carM.glass, .38, .82, 0).rotation.z = .5; box(g, .04, .28, .64, carM.canvasG, -.64, .86, 0); wheelAt(g, .44, 0, .15); for (const s of [-.28, .28]) wheelAt(g, -.42, s, .15); }
  else {
    const suv = kind === 'suv', h1 = suv ? .62 : .54, h2 = suv ? .98 : .82, body = suv ? [[-1.02, .24], [1.0, .24], [1.06, .4, 1.02, .52], [.96, .6, .5, h1 + .04], [-.98, h1 + .05], [-1.06, .5, -1.02, .24]] : [[-1.04, .2], [1.02, .2], [1.08, .34, 1.03, .44], [.98, .52, .46, h1 + .02], [-.78, h1 + .03], [-1.0, .54, -1.05, .44], [-1.08, .32, -1.04, .2]];
    add(g, prof(body, .92, .05), col); const cab = suv ? [[.42, h1], [.16, h2 - .02, .02, h2], [-.86, h2], [-.98, h1]] : [[.44, h1], [.12, h2 - .02, -.04, h2], [-.42, h2], [-.62, h2 - .02, -.84, h1]]; add(g, prof(cab, .8, .05), carM.glass);
    const rf = suv ? [[.1, h2 + .02], [.04, h2 + .055], [-.88, h2 + .055], [-.94, h2 + .02]] : [[.06, h2 + .015], [-.02, h2 + .05], [-.44, h2 + .05], [-.56, h2 + .015]]; add(g, prof(rf, .8, .02), col); for (const s of [-1, 1]) { for (const x of suv ? [-.32, -.86] : [-.24]) { const o = box(g, .05, h2 - h1, .02, col, x, (h1 + h2) / 2, s * .405); } box(g, .012, h1 - .26, .01, carM.trim, .3, (h1 + .24) / 2, s * .463); box(g, .012, h1 - .26, .01, carM.trim, -.28, (h1 + .24) / 2, s * .463); box(g, .12, .02, .012, carM.chrome, .16, h1 - .06, s * .465); box(g, .1, .07, .07, col, .38, h1 + .06, s * .47); }
    box(g, .05, .09, .56, carM.trim, 1.035, .33, 0); box(g, .02, .06, .26, carM.plate, 1.065, .27, 0); box(g, .02, .06, .26, carM.plate, -1.06, .4, 0); for (const x of [-.66, .66]) for (const s of [-1, 1]) { cyl(g, .235, .03, carM.trim, 'z', x, .22, s * .45); wheelAt(g, x, s * .41, .195); }
  }
  bake(g); const f = L2 / 2 + .02, sides_ = hz ? [-hz * .78, hz * .78] : [0]; for (const s of sides_) { box(g, .025, .075, .15, carM.head, f - .02, hy, s).castShadow = false; box(g, .025, .07, .13, carM.tail, -f + .01, hy, s).castShadow = false; }
  halo(g, '#fff0d0', 1.1, f + .06, hy, 0, .4); halo(g, '#ff3020', .8, -f - .05, hy, 0, .35); pool(g, '#ffe9c4', 5.4, 2.6, f + 2.3, 0, .34, .024); pool(g, '#ff3a22', 1.8, 1.5, -f - .6, 0, .2, .024); return g;
}
const cars = [], CARP = ['#2f4157', '#b9bdc2', '#5c1f22', '#d9dadb', '#202327', '#45617d', '#7a7f85', '#8c1d1f', '#e6e4de'].map(c => mat(c, .15, .5, { clearcoat: .6, clearcoatRoughness: .45 }));
for (let i = 0; i < 30; i++) {
  const back = i % 2, kind = i % 7 === 3 ? 'truck' : i % 13 === 5 ? 'bus' : ['hatch', 'suv', 'auto', 'hatch', 'suv'][i % 5], g = vehicle(kind, kind === 'bus' ? CARP[7] : CARP[(i * 5 + 2) % 9]);
  // car 0 passes the camera at the loop point: its glass is matte, so no lamp glint flashes on the join
  if (i === 0) { const m = mat('#0b0f14', 0, .9); g.traverse(o => { if (o.material === carM.glass) o.material = m; }); }
  g.rotation.y = back ? Math.PI : 0; cars.push({ g, dir: back ? -1 : 1, z: (back ? -1 : 1) * (i % 4 < 2 ? 4.25 : 6.05), v: i % 4 < 2 ? 7 : 8.6, x0: i * 11.7 });
}
{ const pk = group(world); for (let i = 0; i < 26; i++) { const x = -52 + i * 3.1 + rnd() * .5; if ((x > 5 && x < 21) || (x > 62 && x < 82) || rnd() < .22) continue; const g = vehicle(['hatch', 'suv', 'hatch', 'auto'][i % 4], CARP[(i * 4 + 1) % 9]); g.position.set(x, 0, 14.6); g.children.filter(o => o.isSprite || o.material?.blending === THREE.AdditiveBlending || o.material === carM.head || o.material === carM.tail).forEach(o => { o.visible = false; }); } }
// closed lanes under the work: striped barriers and cones, so nothing drives under a load
const stripe = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#e9e6df'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8501f'; for (let x = -32; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 56, 0); g.lineTo(x + 24, 0); g.fill(); } });
const barM = mat('#ffffff', 0, .6, { map: stripe });
for (let i = -8; i < 44; i++) for (const s of [-1, 1]) { const x = i * 2; add(world, new THREE.BoxGeometry(1.5, .2, .05), barM, x, .52, s * 3.05); for (const q of [-.6, .6]) box(world, .06, .6, .3, M.dark, x + q, .3, s * 3.05); }
sun.color.set('#e3e8f5'); sun.intensity = 2.0; rim.intensity = 1.3; scene.environmentIntensity = .42;
// ---------- piers, bridge pieces ----------
for (let k = -7; k <= 9; k++) {
  const g = group(world, k * L, 0, 0); box(g, 1.1, 5.0, 1.5, pierM, 0, 2.5, 0); box(g, 1.7, .25, 2.1, pierM, 0, .12, 0);
  const s = new THREE.Shape(); s.moveTo(-.75, 0); s.lineTo(.75, 0); s.lineTo(1.7, .75); s.lineTo(1.7, 1.2); s.lineTo(-1.7, 1.2); s.lineTo(-1.7, .75); s.closePath(); const c = add(g, extr(s, 1.7, .03), pierM, -.85, CAP_Y - 1.2, 0); c.rotation.y = Math.PI / 2;
  for (const x of [-.45, .45]) for (const z of [-.7, .7]) { box(g, .4, .06, .4, M.steel, x, CAP_Y + .03, z); box(g, .34, .09, .34, M.black, x, CAP_Y + .1, z); }
}
const outer = [[-.95, 0], [.95, 0], [1.3, .82], [2.2, .95], [2.2, 1.1], [-2.2, 1.1], [-2.2, .95], [-1.3, .82]], inner = [[-.8, .16], [-1.08, .86], [-.95, .94], [.95, .94], [1.08, .86], [.8, .16]];
const secShape = hollow => { const s = new THREE.Shape(outer.map(p => new THREE.Vector2(...p))); if (hollow) s.holes.push(new THREE.Path(inner.map(p => new THREE.Vector2(...p)))); return s; };
const segGeo = (() => { const g = new THREE.ExtrudeGeometry(secShape(true), { depth: SL - .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .015, bevelSegments: 1 }); g.translate(0, 0, -(SL - .03) / 2); g.rotateY(Math.PI / 2); return g; })();
const keyG = new THREE.BoxGeometry(.05, .1, .2);
function piece(p, x, y, m, id) { const g = group(p, x, y, 0), withOff = q => { const c = q.clone(), n = c.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (id % 37) * 3.7; a[i * 3 + 2] = (id % 11) * 5.3; } c.setAttribute('aOff', new THREE.BufferAttribute(a, 3)); return c; }; const geo = withOff(segGeo), kg = withOff(keyG); add(g, geo, m); for (const s of [-1, 1]) { for (const [ky, kz] of [[.3, 1.0], [.55, 1.1], [1.03, .5], [1.03, 1.5]]) add(g, kg, m, SL / 2, ky, s * kz); for (const q of [-.35, .35]) { cyl(g, .035, .1, M.steel, 'y', q, 1.14, s * .85); } } return g; }
const slot = (i, open = 0) => 6 + (i - (N - 1) / 2) * (SL + .05 * open);
const seg_ = [...Array(N)].map((_, i) => piece(world, slot(i, 1), .16, conc, i));
for (const b of [0, 5 * L]) for (let i = 0; i < N; i++) for (const s of [-.5, .5]) box(world, .14, .15, 2.1, mat('#5a4932', 0, .9), b + slot(i, 1) + s * .7, .075, 0);
// finished spans: pieces, side walls, rails
const wallM = weather(mat('#a9aba9', 0, .9), { dirt: '#4a4740', rust: '#6b675e', amt: .5, rusty: .3, streak: .7 }), spans = {};
for (let k = -7; k <= 5; k++) {
  const g = group(world, k * L, 0, 0), ps = k === 0 ? [] : [...Array(N)].map((_, i) => piece(g, slot(i), BY, finM, 10 + (k + 10) % 5 * 10 + i)), top = group(g, 0, BY + 1.1, 0);
  for (const s of [-1, 1]) { box(top, 11.7, .42, .1, wallM, 6, .21, s * 2.12); box(top, 11.7, .04, .14, M.pale, 6, .44, s * 2.12); for (const q of [-.36, .36]) { box(top, 11.9, .07, .05, M.rail, 6, .1, s * 1.02 + q); box(top, 11.7, .06, .2, pierM, 6, .03, s * 1.02 + q); } }
  spans[k] = { g, ps, top };
}
const jointG = (() => { const g = new THREE.ExtrudeGeometry(secShape(true), { depth: .034, bevelEnabled: false }); g.translate(0, 0, -.017); g.rotateY(Math.PI / 2); g.scale(1, 1.012, 1.012); return g; })();
const jointM = new THREE.MeshBasicMaterial({ color: BAD, toneMapped: false, transparent: true }), joints = [...Array(N - 1)].map(() => { const o = add(world, jointG, jointM); o.castShadow = o.receiveShadow = false; return o; });
const cableM = new THREE.MeshBasicMaterial({ color: '#ffb04a', toneMapped: false }), cables = [];
for (const s of [-1, 1]) for (const [z0, lo] of [[1.12, .2], [.86, .1]]) { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(V(.12 + u * 11.76, lerp(.72, lo, Math.sin(Math.PI * u) ** .7), s * lerp(z0, z0 - .12, Math.sin(Math.PI * u)))); } const o = tube(world, pts, .042, cableM, 160); o.castShadow = o.receiveShadow = false; cables.push(o); }
const jacks = [0, 1].map(e => { const g = group(world); for (const s of [-1, 1]) { cyl(g, .13, .42, M.yellow, 'x', 0, .7, s * 1.06); cyl(g, .15, .08, M.dark, 'x', e ? -.2 : .2, .7, s * 1.06); } return g; });
// ---------- launching girder: twin truss of steel sections with gussets, bolted splices, walkways, hydraulics and floodlights ----------
const site = group(world), lg = group(site), yel = weather(M.yellow.clone(), { dirt: '#4a3b22', amt: .55, streak: .55, rusty: .75, scale: 1.1 }), X0 = -8, X1 = 21, TH = 1.5, NS = 15.6;
const stl = weather(mat('#8b9299', .75, .42), { amt: .45, streak: .35, rusty: .55, scale: 1.6 }), galv = mat('#8f979e', .7, .45), chrome = mat('#dfe4e8', 1, .12), hose = mat('#121315', 0, .55), boltM = mat('#6d737a', .85, .38), warn = mat('#ffffff', 0, .6, { map: stripe });
const bx = (p, w, h, d, m, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
// rolled H section between two points of a vertical plane; `wd` across the plane, `ht` in it
function hbeam(p, a, b, ht, wd, m = yel, t = .028) {
  const d = b.clone().sub(a), len = d.length(), g = group(p); g.position.copy(a).addScaledVector(d, .5); if (Math.abs(d.z) < 1e-4) g.rotation.z = Math.atan2(d.y, d.x); else g.quaternion.setFromUnitVectors(V(1, 0, 0), d.normalize());
  bx(g, len, t, wd, m, 0, ht / 2 - t / 2, 0); bx(g, len, t, wd, m, 0, -ht / 2 + t / 2, 0); bx(g, len, ht - 2 * t, t, m, 0, 0, 0); return g;
}
const bolts = (p, x, y, z, nx, ny, s, side) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const o = add(p, new THREE.CylinderGeometry(.017, .017, .022, 6), boltM, x + (i - (nx - 1) / 2) * s, y + (j - (ny - 1) / 2) * s, z + side * .012); o.rotation.x = Math.PI / 2; } };
const gusset = (p, x, y, z, up) => { const s = new THREE.Shape(), q = up ? 1 : -1; s.moveTo(-.34, 0); s.lineTo(.34, 0); s.lineTo(.2, .3 * q); s.lineTo(-.2, .3 * q); s.closePath(); for (const e of [-1, 1]) { const o = add(p, new THREE.ExtrudeGeometry(s, { depth: .018, bevelEnabled: false }), yel, x, y, z + e * .07 - .009); bolts(p, x, y + q * .07, z + e * .08, 5, 1, .1, e); bolts(p, x, y + q * .18, z + e * .08, 3, 1, .1, e); } };
const body = group(lg), hT = x => x <= NS ? TH : lerp(TH, .45, (x - NS) / (X1 - NS));
for (const z of [-1.35, 1.35]) {
  const e = Math.sign(z), Pn = (x, top) => V(x, GY + (top ? hT(x) : .13), z);
  hbeam(body, Pn(X0, 0), Pn(X1, 0), .26, .28); hbeam(body, Pn(X0, 1), Pn(NS, 1), .26, .28); hbeam(body, Pn(NS, 1), Pn(X1, 1), .2, .24);
  for (let i = 0; i <= 24; i++) { const x = X0 + i * 1.2; hbeam(body, V(x, GY + .24, z), V(x, GY + hT(x) - .11, z), .13, .15); gusset(body, x, GY + .23, z, true); gusset(body, x, GY + hT(x) - .11, z, false);
    if (i < 24) { const up = i % 2, a = V(x, GY + (up ? hT(x) - .12 : .25), z), b = V(x + 1.2, GY + (up ? .25 : hT(x + 1.2) - .12), z); for (const q of [-1, 1]) { const g = hbeam(body, a.clone().setZ(z + q * .045), b.clone().setZ(z + q * .045), .1, .045, yel, .014); } bx(body, .12, .1, .11, stl, (a.x + b.x) / 2, (a.y + b.y) / 2, z); } }
  for (let x = X0 + 4.2; x < NS; x += 4.8) for (const top of [0, 1]) { const y = GY + (top ? TH : .13); for (const s of [-1, 1]) { bx(body, .9, .2, .02, yel, x, y, z + s * .155); bolts(body, x, y, z + s * .165, 8, 2, .1, s); } bx(body, .9, .02, .3, yel, x, y + .14, z); }
  // rails for the winch, walkway with grating, handrail, toe board and cables
  bx(body, NS - X0 - .4, .05, .06, stl, (X0 + NS) / 2, GY + TH + .155, z); for (let x = X0 + .4; x < NS; x += .6) bx(body, .07, .03, .17, boltM, x, GY + TH + .142, z);
  const wz = z + e * .52, wy = GY + TH + .02, wl = NS - X0 - .4, wx = (X0 + NS) / 2; for (let x = X0 + .25; x < NS - .1; x += .3) bx(body, .02, .03, .56, galv, x, wy, wz); for (const q of [-.27, 0, .27]) bx(body, wl, .035, .02, galv, wx, wy, wz + q); bx(body, wl, .1, .015, yel, wx, wy + .06, wz + e * .28);
  for (let x = X0 + .2; x <= NS; x += 1.2) { bx(body, .035, .56, .035, yel, x, wy + .28, wz + e * .28); hbeam(body, V(x, wy - .03, z + e * .12), V(x, wy - .03, wz + e * .27), .06, .05); const k = hbeam(body, V(x, wy - .42, z + e * .1), V(x, wy - .05, wz + e * .2), .04, .04); } for (const y of [.3, .56]) { const o = cyl(body, .017, wl, yel, 'x', wx, wy + y, wz + e * .28); }
  for (let k = 0; k < 3; k++) cyl(body, .018, wl, hose, 'x', wx, GY + .32 + k * .04, z + e * .17); for (let x = X0 + .6; x < NS; x += 1.2) bx(body, .03, .17, .03, galv, x, GY + .36, z + e * .165);
  // striped nose tip
  { const o = add(body, new THREE.BoxGeometry(.9, .24, .03), warn, X1 - .5, GY + .13, z + e * .155); o.castShadow = false; }
}
for (const [x, top] of [[X0, 1], [X0 + 2.4, 1], [NS, 1], [18, 1], [X1 - .1, 1], [X0, 0], [X0 + 2.4, 0], [18, 0], [X1 - .1, 0]]) hbeam(body, V(x, GY + (top ? hT(x) : .13), -1.35), V(x, GY + (top ? hT(x) : .13), 1.35), .2, .18);
for (const [a, b] of [[X0, X0 + 2.4], [NS, 18], [18, X1 - .1]]) for (const s of [-1, 1]) for (const top of [0, 1]) hbeam(body, V(a, GY + (top ? hT(a) : .13), -1.35 * s), V(b, GY + (top ? hT(b) : .13), 1.35 * s), .08, .08);
// power unit in a housing at the tail: louvres, exhaust, fuel tank, control cabin with glass
{ const px0 = X0 + 1.15, y = GY + TH + .2; bx(body, 2.0, .08, 2.5, stl, px0, y, 0); box(body, 1.7, .86, 1.25, weather(paint('#59636e'), { amt: .5, rusty: .4 }), px0, y + .48, -.45); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) bx(body, .62, .025, .03, M.dark, px0 - .35, y + .2 + i * .065, -.45 + s * .64).rotation.x = s * .5; for (const q of [-.2, .55]) bx(body, .015, .78, 1.27, M.dark, px0 + q, y + .48, -.45); cyl(body, .055, .6, M.dark, 'y', px0 - .55, y + 1.15, -.7); cyl(body, .1, .3, stl, 'y', px0 - .55, y + 1.05, -.7); cyl(body, .24, .9, weather(paint('#7d2a22'), { amt: .5 }), 'x', px0, y + .32, .55); for (const q of [-.3, .3]) bx(body, .05, .5, .52, stl, px0 + q, y + .2, .55);
  const cab = group(body, X0 + 3.0, y, .95); box(cab, .9, .1, .9, yel, 0, .05, 0); box(cab, .9, .08, .9, yel, 0, 1.0, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) box(cab, .06, .95, .06, yel, a * .42, .52, b * .42); box(cab, .86, .34, .86, yel, 0, .25, 0); const gl = mat('#1b2732', .2, .06, { emissive: '#ffdca0', emissiveIntensity: .35, clearcoat: 1 }); box(cab, .84, .52, .84, gl, 0, .7, 0); }
// ladder at the tail, floodlights under the girder that light the work
for (const s of [-.16, .16]) bx(body, .03, TH + .2, .03, yel, X0 + 4.4, GY + .85, 1.62 + s); for (let i = 0; i < 9; i++) bx(body, .02, .02, .32, galv, X0 + 4.4, GY + .2 + i * .19, 1.62);
const lampX = [-4.6, .6, 5.4, 10.2, 14.6]; for (const x of lampX) for (const s of [-1, 1]) { bx(body, .06, .2, .06, M.dark, x, GY - .08, s * 1.35); const o = box(body, .3, .16, .12, M.dark, x, GY - .2, s * 1.4); o.rotation.x = s * -.5; }
bake(body); for (const x of lampX) for (const s of [-1, 1]) { const o = bx(lg, .25, .1, .012, hot('#fff3da', 6), x, GY - .225, s * 1.465); o.rotation.x = s * -.5; o.castShadow = false; if (s > 0) halo(lg, '#fff0d2', 1.5, x, GY - .22, 1.55, .42); }
for (const x of [2.0, 9.6]) { const l = new THREE.SpotLight('#fff1d8', 34, 16, .95, .7, 1.6); l.position.set(x, GY - .3, 1.6); l.target.position.set(x, 4.5, .4); lg.add(l, l.target); }
halo(lg, '#ff3a28', 1.3, X1 - .1, GY + .75, 0, .6); bx(lg, .08, .1, .08, hot('#ff2a1c', 5), X1 - .1, GY + .72, 0).castShadow = false;
// supports: braced H columns on jacks; rollers on top let the girder slide through
function support(h) {
  const g = group(site), q = group(g), ht = GY - h; for (const z of [-1.35, 1.35]) { box(q, .74, .1, .52, stl, 0, ht - .24, z); for (const s of [-.21, .21]) box(q, .72, .24, .04, yel, 0, ht - .12, z + s); for (const x of [-.24, 0, .24]) { cyl(q, .085, .36, chrome, 'z', x, ht - .085, z); cyl(q, .035, .5, stl, 'z', x, ht - .085, z); } bolts(q, 0, ht - .17, z + .235, 4, 1, .17, 1); }
  hbeam(q, V(0, ht - .43, -1.62), V(0, ht - .43, 1.62), .28, .3); for (const z of [-1.35, -.8, .8, 1.35]) for (const s of [-1, 1]) bx(q, .02, .22, .13, yel, s * .02, ht - .43, z).rotation.y = Math.PI / 2;
  const base = .34; for (const z of [-.8, .8]) {
    for (const s of [-1, 1]) { bx(q, .03, ht - .6 - base, .3, yel, s * .15, (ht - .6 + base) / 2 + .01, z); } bx(q, .28, ht - .6 - base, .03, yel, 0, (ht - .6 + base) / 2 + .01, z); for (let y = base + .3; y < ht - .7; y += .55) for (const s of [-1, 1]) bx(q, .27, .02, .13, yel, 0, y, z + s * .075);
    cyl(q, .13, .2, stl, 'y', 0, .2, z); cyl(q, .085, .3, chrome, 'y', 0, .27, z); box(q, .62, .07, .56, stl, 0, .06, z); box(q, .4, .05, .42, yel, 0, base + .02, z); for (const x of [-.23, .23]) for (const s of [-.2, .2]) { cyl(q, .028, .07, boltM, 'y', x, .12, z + s); cyl(q, .014, .16, chrome, 'y', x, .14, z + s); }
    // hydraulic ram beside each column, with hoses
    cyl(q, .055, ht * .34, M.dark, 'y', .26, ht * .34, z); cyl(q, .03, ht * .3, chrome, 'y', .26, ht * .6, z); box(q, .12, .1, .12, stl, .26, ht * .76, z); box(q, .12, .1, .12, stl, .26, ht * .17, z); tube(q, [V(.31, ht * .3, z), V(.42, ht * .42, z), V(.36, ht * .66, z), V(.12, ht - .62, z)], .016, hose, 20);
  }
  hbeam(q, V(0, .55, -.8), V(0, ht - .75, .8), .1, .08); hbeam(q, V(0, .55, .8), V(0, ht - .75, -.8), .1, .08); hbeam(q, V(0, .48, -.8), V(0, .48, .8), .12, .12); bake(q); g.position.y = h; return g;
}
const rear = support(BY + 1.1), mid = support(CAP_Y), noseLeg = support(CAP_Y);
const hangers = [...Array(N)].map(() => { const g = group(world), q = group(g); hbeam(q, V(0, GY - .1, -1.5), V(0, GY - .1, 1.5), .16, .16); for (const z of [-1.35, 1.35]) { box(q, .24, .04, .34, stl, 0, GY, z); } for (const z of [-.85, .85]) for (const x of [-.35, .35]) { box(q, .1, .05, .1, stl, x, GY + .01, z); cyl(q, .035, .06, boltM, 'y', x, GY + .06, z); } for (const z of [-.85, .85]) box(q, .86, .07, .1, yel, 0, GY - .045, z); bake(q); for (const z of [-.85, .85]) for (const x of [-.35, .35]) { const o = cyl(g, .02, 1, stl, 'y', x, 0, z); o.userData.bar = 1; } return g; });
// winch trolley: frame on wheels, two rope drums, motors, gearbox, guards, flashing beacon
const trolley = group(lg, 0, GY + TH + .18, 0), drum = group(trolley, 0, .45, 0), tb = group(trolley);
for (const z of [-1.35, 1.35]) { hbeam(tb, V(-.95, .22, z), V(.95, .22, z), .2, .16); for (const x of [-.68, .68]) { cyl(tb, .13, .09, stl, 'z', x, .13, z); cyl(tb, .16, .02, stl, 'z', x, .13, z + .055); cyl(tb, .05, .22, M.dark, 'z', x, .13, z); box(tb, .3, .16, .24, yel, x, .2, z); } } for (const x of [-.85, -.42, .42, .85]) hbeam(tb, V(x, .24, -1.35), V(x, .24, 1.35), .16, .12);
for (const z of [-.72, .72]) { const s = new THREE.Shape(); s.moveTo(-.32, 0); s.lineTo(.32, 0); s.lineTo(.14, .34); s.absarc(0, .34, .14, 0, Math.PI); s.closePath(); add(tb, extr(s, .05, .004), yel, 0, .12, z - .025); cyl(tb, .07, .1, M.dark, 'z', 0, .46, z); }
box(tb, .5, .5, .34, weather(paint('#59636e'), { amt: .4 }), 0, .5, 1.0); for (const x of [-.18, .18]) for (const y of [.32, .68]) bolts(tb, x, y, 1.17, 1, 1, .1, 1); const mb = weather(paint('#2c6aa0'), { amt: .4, rusty: .2 }); cyl(tb, .17, .62, mb, 'x', .58, .55, 1.0); for (let i = 0; i < 16; i++) bx(tb, .5, .012, .05, mb, .58, .55 + Math.cos(i * TAU / 16) * .185, 1.0 + Math.sin(i * TAU / 16) * .185).rotation.x = -i * TAU / 16 + Math.PI / 2; cyl(tb, .18, .1, M.dark, 'x', .92, .55, 1.0); box(tb, .18, .12, .14, M.dark, .52, .76, 1.0); box(tb, .4, .5, .3, M.pale, -.62, .5, -1.0); box(tb, .3, .34, .02, M.dark, -.62, .52, -1.16);
for (const x of [-.95, .95]) { for (const z of [-1.5, 0, 1.5]) bx(tb, .03, .6, .03, yel, x, .55, z); for (const y of [.55, .84]) cyl(tb, .015, 3.0, yel, 'z', x, y, 0); }
bake(tb); bx(trolley, .1, .12, .1, hot('#ff9a1c', 6), -.62, .84, -1.0).castShadow = false; const beacon = halo(trolley, '#ff9a2a', 1.5, -.62, .9, -1.0, .6);
{ const db = group(drum), pts = []; for (let i = 0; i <= 160; i++) { const u = i / 160; pts.push(new THREE.Vector2(.25 + .012 * Math.abs(Math.sin(u * 26 * Math.PI)), -.64 + 1.28 * u)); } add(db, new THREE.LatheGeometry(pts, 40), stl).rotation.x = Math.PI / 2; const hx = []; for (let k = 0; k <= 400; k++) { const u = k / 400, a = u * 15 * TAU; hx.push(V(.274 * Math.cos(a), .274 * Math.sin(a), -.56 + u * .72)); } tube(db, hx, .018, M.rope, 900); for (const z of [-.66, .66]) { cyl(db, .37, .04, yel, 'z', 0, 0, z); for (let i = 0; i < 8; i++) { const o = add(db, new THREE.CylinderGeometry(.022, .022, .03, 6), boltM, Math.cos(i * TAU / 8) * .3, Math.sin(i * TAU / 8) * .3, z + .025); o.rotation.x = Math.PI / 2; } } bake(db); }
const ropes = [...Array(4)].map((_, i) => cyl(world, .018, 1, M.rope, 'y', 0, 0, 0)), spread = group(world); box(spread, .9, .12, .16, M.yellow, 0, .3, 0); for (const z of [-.85, .85]) { box(spread, .9, .1, .12, M.yellow, 0, .3, z); for (const x of [-.35, .35]) cyl(spread, .025, .3, M.steel, 'y', x, .15, z); } box(spread, .12, .12, 1.8, M.yellow, 0, .32, 0);
const loopSeg = piece(world, 0, 0, conc, N - 1);
for (let i = 0; i < N - 1; i++) piece(world, WARP + slot(i, 1), .16, conc, i);          // the next span's pieces already wait there, as in the first frame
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

const crew = [[-1.9, BY + 1.1, 1.5, 1.2], [-2.8, BY + 1.1, -1.2, 1.7], [12.2, CAP_Y, 1.35, -1.8]].map(([x, y, z, r]) => { const m = worker(0, 0); m.scale.setScalar(.5); m.position.set(x, y, z); m.rotation.y = r; return m; });
// metro train
const train = group(world, 0, BY + 1.1 + .14, 1.02);
for (let c = 0; c < 3; c++) { const g = group(train, -c * 9.3, 0, 0); box(g, 9.0, 1.35, 1.3, mat('#d5d9dd', .6, .3), 0, .95, 0); box(g, 9.02, .16, 1.32, mat('#c8202a', .1, .4), 0, .62, 0); for (const s of [-1, 1]) { const wm = new THREE.MeshBasicMaterial({ color: '#ffe3ac' }); for (let i = 0; i < 6; i++) box(g, .95, .46, .02, wm, -3.6 + i * 1.44, 1.15, s * .655).castShadow = false; } for (const x of [-3, 3]) { box(g, 1.5, .2, 1.0, M.dark, x, .16, 0); for (const q of [-.45, .45]) for (const s of [-.36, .36]) cyl(g, .13, .08, M.steel, 'z', x + q, .1, s); } if (!c) { box(g, .06, .62, 1.05, mat('#0c0f13', .2, .1), 4.51, 1.15, 0); for (const s of [-.45, .45]) box(g, .05, .12, .22, new THREE.MeshBasicMaterial({ color: '#fffbe8' }), 4.53, .52, s).castShadow = false; } }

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

const cross = ([x, y], r, a) => alpha(a, () => { g.lineCap = 'round'; for (const [c, w] of [['#fff', 30], [BAD, 18]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); } });
// ---------- times; every lock is on the half-second grid of the 120 beats per minute score ----------
const LOCK = [14, 15, 16, 17, 18, 18.5, 19, 19.5, 19.75, 20], UP0 = Tw(3, 'lifts'), GLUE = Tw(5, 'glue') - .15, CAB = Tw(5, 'steel') - .1, PULL = [28, 28.5, 29], SOLID = Tw(6, 'one') - .2, LOW = Tw(7, 'lowers'), SEAT = 36, FREE = Tw(7, 'lets'),
  SLIDE = Tw(8, 'slides') - .2, SLID = 46, REST = 47, GROW = [48, 49, 50, 50.5], TRAIN = 50.8, DIVE = BRAND + 1.9, order = [...Array(N)].map((_, j) => N - 1 - j);
const move = (t, a, b) => ss(seg(t, a, b));
// ---------- camera [camera xyz, target xyz, fov]: one continuous move ----------
const O1 = [15.4, 1.15, 14.6, 6.1, 3.1, 0, 18], RV = [25, 8.4, 25, 6.6, 7.8, 0, 34], LF = [15.5, 5.0, 20, 6.4, 5.9, 0, 31], GP = [9.6, 8.9, 10.4, 5.8, 6.35, .8, 24], CB = [9.0, 9.2, 21, 6, 7.4, 0, 43], SB = [17.5, 8.9, 19, 6.2, 6.9, 0, 35], BR = [17.2, 5.2, 9.6, 11.6, 5.9, 0, 27], SL_ = [25.5, 7.4, 25, 16.2, 7.9, 0, 39], WC = [67, 15, 34, 34, 8.6, 0, 36];
const CAM = track([[0, O1], [E(0) + .1, [14.8, 1.2, 14.0, 6.0, 3.1, 0, 17.8]], [T(1) + 1.4, RV], [UP0 - .4, [23.5, 8.6, 25.5, 6.6, 7.8, 0, 34]], [UP0 + .9, LF], [20.2, [13.5, 5.1, 20.4, 6.3, 6.0, 0, 32]], [21.4, [13.2, 5.1, 20.4, 6.3, 6.0, 0, 32]], [T(4) + .5, GP], [GLUE + .4, [8.8, 9.0, 10.4, 5.8, 6.35, .8, 24]], [CAB + .7, CB], [29.4, [8.2, 9.2, 20.6, 6, 7.4, 0, 43]], [T(6) + .8, SB], [E(6), [16.5, 8.9, 19.5, 6.2, 6.9, 0, 35]], [LOW + .2, BR], [E(7) + .7, BR], [T(8) + .9, SL_], [SLIDE, SL_], [SLID, [31, 7.4, 25, 21.5, 7.9, 0, 38]], [REST - .3, [31.5, 7.5, 25, 21.5, 7.9, 0, 38]], [GROW[0] + .5, WC], [DIVE, [61, 13.5, 34, 36, 8.6, 0, 36]], [DUR - .15, O1.map((v, i) => i === 0 || i === 3 ? v + WARP : v)], [DUR, O1.map((v, i) => i === 0 || i === 3 ? v + WARP : v)]]);
const TITLE = T(1) - .15;                                         // the question leaves here, for good
function frame(t) {
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const lw = 141; alpha(.7, () => g.drawImage(logo, 64, 84, lw, lw * logo.height / logo.width));   // client: transparent PNG, top left, 70% opacity
  alpha(Math.max(1 - seg(t, TITLE - .35, TITLE), seg(t, DUR - .6, DUR - .15)), () => { rich([['How are metro bridge pieces']], 320, 800, 66, 1000); rich([['placed above a busy road?', 1]], 405, 800, 72, 1000); });
  subs(t);
  alpha(seg(t, BRAND, BRAND + .4) * (1 - seg(t, DUR - 1.05, DUR - .65)), () => { rich([['Newton Crane Industries', 1]], 336, 800, 74, 1000); font(800, 66); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 18; g.fillStyle = INK; g.fillText('Engineering the Movement.', W / 2, 1560); });
}
const to = (a, b, w, k, col) => { const p = px(a), q = px(b); arrow(p, [lerp(p[0], q[0], k), lerp(p[1], q[1], k)], w, k, col); };

// ---------- render(t) ----------
window.DUR = DUR;
window.render = t => {
  t = clamp(t, 0, DUR); const c = CAM(t);
  cars.forEach(k => { const v = (k.dir > 0 ? 351 + WARP : 351 - WARP) / DUR, x = k.x0 + k.dir * (k.v * 20 + v * t) + (k.v > 8 ? 14 : 0) * Math.sin(TAU * t / DUR); k.g.position.set(((x % 351) + 351) % 351 - 130, 0, k.z); });
  // hits: a short shake and flash on every lock
  let hit = 0; for (const [q, a] of [...LOCK.map(q => [q, .55]), ...PULL.map((q, i) => [q, .5 + .25 * i]), [SEAT, 1], ...GROW.map(q => [q, .5])]) if (t >= q) hit = Math.max(hit, a * Math.exp(-(t - q) * 9));
  // girder position: slides one span, then hops along in the time-lapse
  const slide = L * eio(seg(t, SLIDE, SLID)), hop = GROW.reduce((s, q) => s + L * ss(seg(t, q + .02, q + .42)), 0); lg.position.x = slide + hop;
  const walk = L * move(t, SLID + .15, REST - .1) + hop, lift = .25 * Math.sin(Math.PI * seg(t, SLID + .15, REST - .1)); rear.position.set(-.95 + walk, BY + 1.1 + lift, 0); mid.position.set(12.35 + walk, CAP_Y + lift, 0);
  noseLeg.position.set(t < SLID + .15 ? Math.min(20.7 + slide, 24.0) : 24.0 + (32.7 - 24.0) * move(t, SLID + .15, REST - .1) + hop, CAP_Y + (20.7 + slide < 24 ? .3 * (1 - seg(slide, 2.7, 3.3)) : lift), 0);
  // pieces: the opening one goes to the front slot, the others rise in turn, faster and faster
  const close = PULL.reduce((s, q) => s + eo(seg(t, q, q + .18)) / 3, 0), low = HUP * (1 - eio(seg(t, LOW, SEAT))); let act = 0;
  seg_.forEach((o, i) => {
    const j = order.indexOf(i), T1 = LOCK[j], dur = j === 0 ? T1 - UP0 : Math.min(.95, T1 - LOCK[j - 1] + .1), k = eio(seg(t, T1 - dur, T1)), xs = slot(i, 1 - close), y1 = BY + low;
    if (j === 0) o.position.set(lerp(5.3, xs, ss(seg(t, UP0 + .15, T1 - .1))), lerp(3.55 + .03 * Math.sin(t * 1.7), y1, k), 0); else o.position.set(xs, lerp(.16, y1, k), 0);
    o.rotation.y = j === 0 ? .1 * Math.sin(t * .9) * (1 - k) : 0; if (t >= T1 - dur) act = j;
    const h = hangers[i], on = t >= T1 - .02 && t < REST, rel = 1.2 * move(t, FREE, FREE + .7), top = y1 + 1.12; h.visible = on; h.position.x = xs + (t > SLIDE ? slide : 0); h.children.forEach(b => { if (b.userData.bar) { const lo = top + rel, hi = GY - .1; b.scale.y = Math.max(.05, hi - lo); b.position.y = (lo + hi) / 2; } });
  });
  const late = t > DIVE + .5, cur = seg_[order[act]], free = act === N - 1 && t > LOCK[N - 1], tx = late ? 5.3 : free ? lerp(cur.position.x, -4, move(t, 20.3, 21.6)) : cur.position.x;
  loopSeg.visible = late; loopSeg.position.set(WARP + 5.3, 3.55 + .03 * Math.sin((t - DUR) * 1.7), 0); loopSeg.rotation.y = .1 * Math.sin((t - DUR) * .9);
  trolley.position.x = tx; const wx = late ? WARP + 5.3 : tx + lg.position.x, by = late ? loopSeg.position.y + 1.14 : free ? lerp(cur.position.y + 1.14, 8.6, move(t, 20.05, 20.5)) : cur.position.y + 1.14, rt = GY + TH + .5; drum.rotation.z = by * 3.7;
  spread.position.set(wx, by, 0); ropes.forEach((o, i) => { const lo = by + .35; o.scale.y = rt - lo; o.position.set(wx + (i < 2 ? -.22 : .22), (rt + lo) / 2, i % 2 ? .22 : -.22); });
  // joints, glue, cables
  const gap = env(t, T(4) - .1, 30.2, .4, .6), glued = seg(t, GLUE, GLUE + .7); joints.forEach((o, i) => { o.visible = gap > .01 && t < 30.2; o.position.set((seg_[i].position.x + seg_[i + 1].position.x) / 2, BY + low, 0); });
  jointM.color.set(BAD).lerp(new THREE.Color('#ffc64a'), glued); jointM.opacity = gap * (glued < .5 ? .7 + .3 * Math.sin(t * 8) : .95);
  const ghost = env(t, CAB - .1, 30.4, .5, .6); if (conc.transparent !== ghost > .01) { conc.transparent = ghost > .01; conc.needsUpdate = true; } conc.opacity = 1 - .72 * ghost; conc.depthWrite = ghost < .3;
  cables.forEach((o, i) => { const k = ss(seg(t, CAB + .15 + i * .12, CAB + 1.35 + i * .12)), n = o.geometry.index.count; o.visible = k > 0 && t < 30.6; o.geometry.setDrawRange(0, Math.floor(n * k / 6) * 6); o.position.y = BY + low; }); cableM.color.set('#ffb04a').lerp(new THREE.Color('#ffffff'), clamp(hit * 1.2 * (t > 27.9 && t < 30 ? 1 : 0)));
  jacks.forEach((o, e) => { const k = env(t, CAB + 1.0, 30.6, .3, .4); o.visible = k > .01; o.position.set(e ? slot(N - 1, 1 - close) + SL / 2 + .24 + (1 - k) * .8 : slot(0, 1 - close) - SL / 2 - .24 - (1 - k) * .8, BY + low, 0); });
  const solid = env(t, SOLID, E(6) + .3, .3, .5); conc.emissive.set(GOOD); conc.emissiveIntensity = .28 * solid; yel.emissive.set('#e0a51c'); yel.emissiveIntensity = .38 * env(t, T(2), T(3) - .15, .4, .4);
  // finished and growing spans, train
  for (const k in spans) { const s = spans[k], q = +k; if (q < 0) continue; if (q === 0) { s.top.visible = t > GROW[0] - .4; s.top.position.y = BY + 1.1; } else if (q > 4) s.g.visible = false; else { const T1 = GROW[q - 1]; s.g.visible = t > T1 - .75; s.top.visible = t > T1 + .1; s.ps.forEach((o, i) => { const e = T1 - .2 + (9 - i) * -.035; o.position.y = lerp(.2, BY, eo(seg(t, e - .3, e + .2))); }); } }
  train.visible = t > TRAIN; train.position.x = lerp(-1, 52, 1 - (1 - seg(t, TRAIN, DUR + .5)) ** 1.6);   // stops before the end of the finished bridge
  crew.forEach((o, i) => { o.userData.x ??= o.position.x; o.visible = late || t < SEAT - 1.3 || i < 2; o.position.x = o.userData.x + (late ? WARP : 0); }); if (late) noseLeg.position.y = CAP_Y + .3;
  // camera, shake, light rig
  const sh = hit * .05 * (c[6] / 30); camera.position.set(c[0] + sh * Math.sin(t * 90), c[1] + sh * Math.cos(t * 77), c[2]); camera.lookAt(c[3], c[4] + sh * .6 * Math.sin(t * 83), c[5]); camera.fov = 2 * Math.atan(Math.tan(c[6] * Math.PI / 360) * H / FH) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const wide = clamp((Math.hypot(c[0] - c[3], c[2] - c[5]) - 20) / 30), sp = lerp(15, 48, wide); sun.position.set(c[3] + 14, c[4] + 34, c[5] + 24); sun.target.position.set(c[3], c[4], c[5]); rim.position.set(c[3] - 20, c[4] + 14, c[5] - 24); rim.target.position.copy(sun.target.position);
  Object.assign(sun.shadow.camera, { left: -sp, right: sp, top: sp, bottom: -sp, near: 1, far: 130 }); sun.shadow.camera.updateProjectionMatrix();
  skyDome.position.copy(camera.position); farSky.forEach(o => { o.position.x = 25 + c[0] - O1[0]; });
  beacon.material.opacity = .15 + .75 * Math.max(0, Math.sin(TAU * 65 * t / DUR)) ** 3;
  composer.render();

  // overlay
  g.clearRect(0, 0, W, H); const w = (a, b, f = .25) => env(t, a, b, f, .2), tag = (txt, v, a, dx = 0, dy = 0, s = 38, bg = ACC, ink = '#121316') => alpha(a, () => { const p = px(v); plate(txt, p[0] + dx, p[1] + dy, s, bg, ink); });
  { const o = seg_[N - 1].position; label('50 t (example)', V(o.x + .3, o.y + .9, 2.2), -260, 190, w(.3, TITLE));
    const a = w(Tw(0, 'no') - .1, TITLE), p = px(V(6.6, 1.9, 2.4)); if (a > 0) { cross([p[0], p[1]], 34, a); alpha(a, () => plate('No crane below', p[0], p[1] + 92, 38, BAD)); }
    const q = seg(t, Tw(0, 'what'), Tw(0, 'what') + .4); alpha(q * (1 - seg(t, TITLE - .1, TITLE + .15)), () => { const [x, y] = px(V(5.3, 4.2, 0)); g.translate(x + 340, y - 20); g.scale(back(q), back(q)); g.rotate(Math.sin(t * 5) * .06); font(900, 250); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 24; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.strokeText('?', 0, 0); g.fillStyle = BAD; g.fillText('?', 0, 0); }); }
  { const a = w(Tw(1, 'standing') - .1, T(2) - .1); label('Pillar', V(12, 3.4, .8), 210, 90, a); label('Pillar', V(0, 3.4, .8), -90, 190, a); for (const [x, y] of [[-.95, BY + 1.3], [12.35, CAP_Y + .3]]) to(V(x, y + 1.7, 1.8), V(x, y, 1.8), 32, a); }
  tag('Launching girder', V(6, GY + TH, 1.4), w(Tw(2, 'launching') - .2, UP0 - .1), 0, -190, 52);
  { const n = LOCK.filter(q => t >= q).length, a = w(LOCK[0] - .05, 21.7); alpha(a, () => { const last = LOCK[Math.max(0, n - 1)], z = 1 + .35 * Math.exp(-(t - last) * 9); g.translate(W / 2, 330); g.scale(z, z); font(900, 150); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 20; g.fillStyle = HEAD; g.fillText(n, 0, 0); font(700, 40); g.fillStyle = INK; g.fillText(n === 1 ? 'piece' : 'pieces', 0, 98); }); }
  // a spark ring where each piece locks, cables pull tight or the bridge lands, so every beat is seen
  const burst = (v, age, size, col) => { if (age < 0 || age > .32) return; const [x, y] = px(v), k = eo(age / .32); alpha(1 - age / .32, () => { g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 9 * (1 - k) + 2; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + .2; g.beginPath(); g.moveTo(x + Math.cos(a) * size * (.35 + .5 * k), y + Math.sin(a) * size * (.35 + .5 * k)); g.lineTo(x + Math.cos(a) * size * (.55 + .75 * k), y + Math.sin(a) * size * (.55 + .75 * k)); g.stroke(); } }); };
  LOCK.forEach((q, j) => burst(V(slot(order[j], 1), BY + HUP + 1.1, 2.0), t - q, 130, '#ffe2a8')); PULL.forEach(q => { for (const x of [.1, 11.9]) burst(V(x, BY + low + .7, 1.2), t - q, 120, '#ffe2a8'); }); burst(V(11.4, CAP_Y + .15, 1.2), t - SEAT, 190, '#ffe2a8');
  tag('Not joined yet', V(slot(5, 1) - .6, BY + low + 1.1, 1.6), w(Tw(4, 'separate') - .3, GLUE - .1), 0, -230, 44, BAD); label('Strong glue', V((seg_[5].position.x + seg_[6].position.x) / 2, BY + low + 1.12, 1.7), -190, -200, w(GLUE + .1, CAB + .2));
  label('Steel cables inside', V(4.2, BY + low + .25, 1.0), -60, 260, w(CAB + .7, 27.7)); { const a = w(27.75, 30.3), b = .35 * hit; if (a > 0) { const y = BY + low + .6; to(V(-2.4 + b, y, 1.3), V(-.7 + b, y, 1.3), 44, a); to(V(14.4 - b, y, 1.3), V(12.7 - b, y, 1.3), 44, a); } tag('Pulled tight', V(6, BY + low, 1.6), a, 0, 190, 46); }
  tag('One solid bridge', V(6, BY + low + 1.1, 0), w(SOLID, E(6) + .5), 0, 300, 50, GOOD);
  { const a = w(LOW - .1, SEAT + .1); if (a > 0) for (const x of [9.6, 10.6]) to(V(x, BY + 2.9, 2.3), V(x, BY + 1.7, 2.3), 36, a); } label('Bearing', V(11.55, CAP_Y + .1, .9), 120, 210, w(SEAT + .05, T(8) + .1)); tag('Hangers let go', V(10.4, GY - 1.0, 0), w(FREE + .1, T(8) + .1), -60, -190, 42);
  { const a = w(SLIDE - .1, SLID + .2), x = lg.position.x; if (a > 0) to(V(x + 6, GY + 3.1, 0), V(x + 13, GY + 3.1, 0), 46, a); tag('Slides itself forward', V(x + 9.5, GY + 3.1, 0), a, 0, -95, 46); label('Next pillar', V(24, 3.6, .8), 60, 210, w(SLIDE + .4, SLID + .3)); }
  alpha(w(T(1) + .6, T(3) - .2), () => note('Loads only move over closed lanes', 1, 1420)); alpha(w(T(8) + .6, SLIDE - .2, .2), () => note('One common method. Others are used too.', 1, 1420));
  frame(t);
};

// ---------- sound events for mix.py ----------
window.EV = [
  { type: 'music', t: 0, a: T(4) - .3, b: T(6), end: BRAND }, { type: 'strain', t: .2, t1: 3.8 }, { type: 'button', t: Tw(0, 'what') }, { type: 'whoosh', t: T(1) + .3 },
  { type: 'motor', kind: 'hoist', t: UP0, t1: 18 }, ...LOCK.flatMap((t, i) => [{ type: 'land', t }, { type: 'clank', t }]), { type: 'tick', t: T(4) }, { type: 'zip', t: CAB + .2 }, { type: 'zip', t: CAB + .6 }, ...PULL.map(t => ({ type: 'land', t })), { type: 'clank', t: 29 }, { type: 'tick', t: SOLID },
  { type: 'motor', kind: 'hoist', t: LOW, t1: SEAT }, { type: 'land', t: SEAT }, { type: 'clank', t: FREE + .1 }, { type: 'roll', t: SLIDE, t1: SLID }, { type: 'motor', kind: 'ct', t: SLIDE, t1: SLID }, { type: 'clank', t: SLID }, ...GROW.flatMap(t => [{ type: 'land', t }, { type: 'clank', t }]), { type: 'roll', t: TRAIN + .5, t1: DIVE + .6 }, { type: 'whoosh', t: DIVE + .4 },
];
await logo.decode();
window.render(Number(new URLSearchParams(location.search).get('t') || 0));
window.READY = true;
