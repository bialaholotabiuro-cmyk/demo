// STREFARZ 3D (Alpha v0.6) — Seamless natural terrain from real CC0 PBR textures (ambientCG / Poly Haven)
// One continuous plane per map; materials are blended by large-scale noise in world space, so there is no tile grid.
import * as THREE from './lib/three.module.min.js?v=0.6.3';

const TEX_BASE = './assets/tex/';

// Per zone: [base material, secondary material, tertiary material], texture scale (repeats per meter), tints
const ZONE_TERRAIN = [
  { // Strefa 1: Zardzewiałe Bloki — dry dirt, gravel, cracked concrete
    layers: ['dirt', 'moss', 'concrete'], scale: [0.21, 0.25, 0.18],
    tint: [0.90, 0.94, 0.92], sat: 0.85, bright: 0.92
  },
  { // Strefa 2: Kanały Chłodnicze — wet dark mud, moss, damp concrete
    layers: ['mud', 'moss', 'concrete'], scale: [0.22, 0.20, 0.15],
    tint: [0.70, 0.80, 0.76], sat: 0.62, bright: 0.70
  },
  { // Strefa 3: Zajezdnia „Wschód” — cracked concrete, leaf-covered mud, gravel
    layers: ['concrete', 'leaves', 'gravel'], scale: [0.15, 0.22, 0.26],
    tint: [0.86, 0.78, 0.72], sat: 0.66, bright: 0.78
  }
];

const loader = new THREE.TextureLoader();
const texCache = new Map();
const readyPromises = [];
let pendingCount = 0;
const listeners = [];

function getTex(name, srgb) {
  if (texCache.has(name)) return texCache.get(name);
  pendingCount++;
  const t = loader.load(TEX_BASE + name + '.jpg', () => {
    pendingCount--;
    if (pendingCount === 0) listeners.splice(0).forEach(fn => fn());
  }, undefined, () => {
    pendingCount--;
    console.warn('[terrain3d] missing texture', name);
    if (pendingCount === 0) listeners.splice(0).forEach(fn => fn());
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  texCache.set(name, t);
  return t;
}

export function preloadTerrainTextures() {
  for (const z of ZONE_TERRAIN) for (const l of z.layers) { getTex(l + '_diff', true); getTex(l + '_nor', false); }
  getTex('brick_diff', true); getTex('brick_nor', false);
  getTex('plaster_diff', true); getTex('plaster_nor', false);
}

export function terrainTexturesReady() { return pendingCount === 0 && texCache.size > 0; }
export function onTerrainTexturesReady(fn) { if (terrainTexturesReady()) fn(); else listeners.push(fn); }

const NOISE_GLSL = /* glsl */`
varying vec3 vTerrWorld;
uniform sampler2D uDiffB; uniform sampler2D uDiffC;
uniform sampler2D uNorB; uniform sampler2D uNorC;
uniform vec3 uScale;      // texture repeats per meter for A, B, C
uniform vec3 uTint;
uniform vec2 uLook;       // saturation, brightness
uniform float uMacro;     // macro variation strength
float tHash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float tNoise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
  float a = tHash(i), b = tHash(i+vec2(1.0,0.0)), c = tHash(i+vec2(0.0,1.0)), d = tHash(i+vec2(1.0,1.0));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
float tFbm(vec2 p){ return tNoise(p)*0.55 + tNoise(p*2.13+7.1)*0.28 + tNoise(p*4.7+3.3)*0.17; }
vec2 tRot(vec2 p, float a){ float c = cos(a), s = sin(a); return mat2(c,-s,s,c)*p; }
`;

export function createTerrainMaterial(zoneIdx, opts = {}) {
  const z = ZONE_TERRAIN[zoneIdx % ZONE_TERRAIN.length];
  const [A, B, C] = z.layers;
  const mat = new THREE.MeshStandardMaterial({
    map: getTex(A + '_diff', true),
    normalMap: getTex(A + '_nor', false),
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.6
  });
  const uniforms = {
    uDiffB: { value: getTex(B + '_diff', true) },
    uDiffC: { value: getTex(C + '_diff', true) },
    uNorB: { value: getTex(B + '_nor', false) },
    uNorC: { value: getTex(C + '_nor', false) },
    uScale: { value: new THREE.Vector3(...z.scale) },
    uTint: { value: new THREE.Vector3(...z.tint) },
    uLook: { value: new THREE.Vector2(z.sat, z.bright * (opts.dark ?? 1)) },
    uMacro: { value: opts.macro ?? 1.0 }
  };
  mat.userData.terrainUniforms = uniforms;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTerrWorld;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vTerrWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + NOISE_GLSL)
      .replace('#include <map_fragment>', /* glsl */`
        vec2 wp = vTerrWorld.xz;
        // large organic patches (tens of meters) + medium breakup
        float nBig = tFbm(wp * 0.045 + 11.0);
        float nMid = tFbm(wp * 0.16 + 3.7);
        float mB = smoothstep(0.46, 0.57, nBig * 0.55 + nMid * 0.45);
        float mC = smoothstep(0.49, 0.56, tFbm(wp * 0.085 + 41.0) * 0.72 + tNoise(wp * 0.45) * 0.28);
        // rotate/offset secondary samples to break visible repetition
        vec2 uvA = wp * uScale.x;
        vec2 uvB = tRot(wp, 0.7) * uScale.y + vec2(0.37, 0.61);
        vec2 uvC = tRot(wp, -1.1) * uScale.z + vec2(0.13, 0.29);
        vec4 cA = texture2D(map, uvA);
        vec4 cB = texture2D(uDiffB, uvB);
        vec4 cC = texture2D(uDiffC, uvC);
        float lumA = dot(cA.rgb, vec3(0.299, 0.587, 0.114));
        float lumB = dot(cB.rgb, vec3(0.299, 0.587, 0.114));
        float lumC = dot(cC.rgb, vec3(0.299, 0.587, 0.114));
        vec3 baseA = mix(cA.rgb, vec3(lumA), 0.45) * vec3(0.88, 0.85, 0.78);
        vec3 mossB = mix(cB.rgb, vec3(lumB), 0.25) * vec3(0.42, 0.66, 0.39);
        vec3 concreteC = vec3(lumC) * vec3(1.35, 1.43, 1.52) + vec3(0.025);
        vec3 col = mix(baseA, mossB, mB * 0.9);
        col = mix(col, concreteC, mC * 0.95);
        float ash = smoothstep(0.49, 0.65, tFbm(wp * 0.12 + vec2(73.0, 17.0)) + (tNoise(wp * 1.3) - 0.5) * 0.12);
        float ashLum = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(col, vec3(ashLum) * vec3(0.28, 0.30, 0.33), ash * 0.82);
        // macro brightness/colour variation (large stains, damp patches)
        float macro = tFbm(wp * 0.022 + 5.0);
        float macro2 = tNoise(wp * 0.09 + 19.0);
        col *= mix(1.0 - 0.32 * uMacro, 1.0 + 0.18 * uMacro, macro) * mix(0.92, 1.06, macro2);
        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(lum), col, uLook.x);
        col *= uTint * uLook.y;
        diffuseColor *= vec4(col, 1.0);
      `)
      .replace('#include <normal_fragment_maps>', /* glsl */`
        vec3 nA = texture2D(normalMap, uvA).xyz * 2.0 - 1.0;
        vec3 nB = texture2D(uNorB, uvB).xyz * 2.0 - 1.0;
        vec3 nC = texture2D(uNorC, uvC).xyz * 2.0 - 1.0;
        vec3 mapN = normalize(mix(mix(nA, nB, mB), nC, mC * 0.85));
        mapN.xy *= normalScale;
        normal = normalize(tbn * mapN);
      `);
  };
  mat.customProgramCacheKey = () => 'terrain_' + (zoneIdx % 3);
  return mat;
}

// Wall / ruin material: real brick or damaged plaster texture, triplanar-ish (uses world position), darkened.
export function createRuinMaterial(zoneIdx) {
  // damaged plaster over exposed brick: reads as collapsed concrete ruins, not clean brick boxes
  const name = 'plaster';
  const mat = new THREE.MeshStandardMaterial({
    map: getTex(name + '_diff', true),
    normalMap: getTex(name + '_nor', false),
    roughness: 0.92,
    metalness: 0.03
  });
  const tint = zoneIdx % 3 === 2 ? new THREE.Vector3(0.40, 0.36, 0.33) : zoneIdx % 3 === 1 ? new THREE.Vector3(0.32, 0.38, 0.36) : new THREE.Vector3(0.42, 0.38, 0.34);
  const uniforms = { uWallTint: { value: tint } };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWallWorld; varying vec3 vWallNrm;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#ifdef USE_INSTANCING\n vWallWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n vWallNrm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);\n#else\n vWallWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\n vWallNrm = normalize(mat3(modelMatrix) * normal);\n#endif');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWallWorld; varying vec3 vWallNrm; uniform vec3 uWallTint;\n' + NOISE_GLSL.replace('varying vec3 vTerrWorld;', ''))
      .replace('#include <map_fragment>', /* glsl */`
        vec3 an = abs(normalize(vWallNrm));
        vec2 wuv;
        if (an.y > an.x && an.y > an.z) wuv = vWallWorld.xz;
        else if (an.x > an.z) wuv = vWallWorld.zy;
        else wuv = vWallWorld.xy;
        vec4 texel = texture2D(map, wuv * 0.32);
        float grime = tFbm(vWallWorld.xz * 0.12 + vWallWorld.y * 0.2);
        vec3 wc = texel.rgb * uWallTint * mix(0.62, 1.0, grime);
        // darker towards the ground (dirt splash / AO)
        wc *= mix(0.55, 1.0, smoothstep(0.0, 1.2, vWallWorld.y));
        diffuseColor *= vec4(wc, 1.0);
      `);
  };
  mat.customProgramCacheKey = () => 'ruin_' + (zoneIdx % 3);
  return mat;
}
