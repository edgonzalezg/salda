import * as THREE from 'three';
import { prefersReducedMotion } from '@/features/motion/lenisController/lenisController';

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Port of tratoflow landing/src/scripts/ink-field.ts (working tree; repo has no commits).
const DISPLAY_FRAGMENT = `
  precision highp float;
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uRes;
  uniform vec2 uPointer;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.03 + 17.0;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    vec2 p = (uv - 0.5) * vec2(uRes.x / max(uRes.y, 1.0), 1.0);
    float t = uTime * 0.035;

    vec2 q = vec2(fbm(p * 1.4 + t), fbm(p * 1.4 - t + 4.0));
    vec2 warp = p + q * 0.9 + (uPointer - 0.5) * 0.12;
    float band = fbm(warp * 1.2 + vec2(0.0, uScroll * 0.8));

    float ribbon = smoothstep(0.42, 0.7, band) * (1.0 - smoothstep(0.8, 0.98, band) * 0.5);
    float glow = smoothstep(0.58, 0.85, band);

    vec3 soot = vec3(0.045, 0.02, 0.012);
    vec3 ember = vec3(0.62, 0.2, 0.06);
    vec3 flame = vec3(1.0, 0.5, 0.24);
    vec3 col = mix(soot, ember, ribbon);
    col = mix(col, flame, glow * 0.6);

    float vignette = 1.0 - smoothstep(0.2, 1.25, length(p));
    col *= mix(0.55, 1.0, vignette);

    float grain = hash(uv * uRes + fract(uTime) * 100.0) - 0.5;
    col += grain * 0.07;

    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }
`;

export function mountLiquidFieldScene(
  canvas: HTMLCanvasElement,
  getScrollProgress: () => number
): () => void {
  if (typeof window === 'undefined') return () => {};

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance'
    });
  } catch {
    return () => {};
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);

  const uniforms = {
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uRes: { value: new THREE.Vector2(1440, 900) },
    uPointer: { value: new THREE.Vector2(0.5, 0.5) }
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: DISPLAY_FRAGMENT,
    uniforms,
    depthWrite: false,
    depthTest: false
  });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(quadGeo, material));

  const pointer = { x: 0.5, y: 0.5 };
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = event.clientX / window.innerWidth;
    pointer.y = 1 - event.clientY / window.innerHeight;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const resize = () => {
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    renderer.setSize(w, h, false);
    const dpr = renderer.getPixelRatio();
    uniforms.uRes.value.set(w * dpr, h * dpr);
  };
  window.addEventListener('resize', resize, { passive: true });
  resize();

  const reduced = prefersReducedMotion();
  let rafId = 0;
  const startedAt = performance.now();

  const frame = () => {
    uniforms.uTime.value = reduced ? 40 : (performance.now() - startedAt) * 0.001;
    uniforms.uScroll.value = getScrollProgress();
    const current = uniforms.uPointer.value;
    current.x += (pointer.x - current.x) * 0.04;
    current.y += (pointer.y - current.y) * 0.04;
    renderer.render(scene, camera);

    if (!reduced) {
      rafId = window.requestAnimationFrame(frame);
    }
  };

  frame();

  return () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointerMove);
    quadGeo.dispose();
    material.dispose();
    renderer.dispose();
  };
}
