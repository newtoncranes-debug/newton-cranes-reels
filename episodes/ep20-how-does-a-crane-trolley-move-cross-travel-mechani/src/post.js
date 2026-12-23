// Post chain for this film: render (supersampled when ssaa > 1) → bloom → vignette/grade → output. three.js addons only.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
const vignetteShader = {
  uniforms: { tDiffuse: { value: null }, amt: { value: .35 }, warm: { value: 0 }, contrast: { value: 0 }, fade: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float amt, warm, contrast, fade; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = (vUv - .5) * vec2(1., 1.25);
      c.rgb *= 1. - amt * smoothstep(.25, .85, length(d));
      c.rgb = mix(c.rgb, c.rgb * vec3(1. + warm * .5, 1., 1. - warm * .5), 1.);
      c.rgb = (c.rgb - .5) * (1. + contrast) + .5; c.rgb *= fade; gl_FragColor = c; }`,
};
export function makePost(renderer, scene, camera, w, h, o = {}) {
  const s = o.ssaa || 1;
  const rt = new THREE.WebGLRenderTarget(w * s, h * s, { type: THREE.HalfFloatType, samples: o.samples ?? (s > 1 ? 0 : 4) });
  const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(1); composer.setSize(w * s, h * s);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(w * s / 2, h * s / 2), .3, .45, 1.3); composer.addPass(bloom);
  const vig = new ShaderPass(vignetteShader); composer.addPass(vig);
  composer.addPass(new OutputPass());
  if (s > 1) { renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px'; }
  return { composer, bloom, vig };
}
