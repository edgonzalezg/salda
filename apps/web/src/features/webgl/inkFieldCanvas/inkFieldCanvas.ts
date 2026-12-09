import { Mesh, Program, Renderer, Triangle } from 'ogl';

// Exact port of tratoflow landing/src/scripts/ink-field.ts (working tree; no git commits).
const fragment = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uScroll;
uniform vec2 uRes;
uniform vec2 uPointer;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float t = uTime * 0.035;

  vec2 q = vec2(fbm(p * 1.4 + t), fbm(p * 1.4 - t + 4.0));
  vec2 warp = p + q * 0.9 + (uPointer - 0.5) * 0.12;
  float band = fbm(warp * 1.2 + vec2(0.0, uScroll * 0.8));

  // light comes in as thin smoky ribbons, mostly dark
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

  gl_FragColor = vec4(col, 1.0);
}
`;

const vertex = /* glsl */ `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }
`;

export interface InkFieldOptions {
  /** Freeze the smoke to a single frame for contrast on tool surfaces. */
  frozen?: boolean;
}

export function mountInkField(
  canvas: HTMLCanvasElement,
  getScroll: () => number,
  options: InkFieldOptions = {}
): () => void {
  const field = canvas.parentElement;
  if (!field) return () => {};

  const frozen = Boolean(options.frozen);
  const reduced = frozen || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new Renderer({ canvas, dpr: Math.min(devicePixelRatio, 1.5), alpha: false });
  const gl = renderer.gl;
  const program = new Program(gl, {
    vertex,
    fragment,
    uniforms: {
      uTime: { value: frozen ? 18 : 0 },
      uScroll: { value: frozen ? 0.22 : 0 },
      uRes: { value: [1, 1] },
      uPointer: { value: [0.42, 0.58] }
    }
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  const pointer = { x: 0.42, y: 0.58 };

  const paint = () => {
    const u = program.uniforms;
    if (!frozen) {
      u.uScroll.value = getScroll();
      const [px, py] = u.uPointer.value as number[];
      u.uPointer.value = [px + (pointer.x - px) * 0.04, py + (pointer.y - py) * 0.04];
    }
    renderer.render({ scene: mesh });
  };

  const resize = () => {
    const w = Math.max(field.clientWidth, 1);
    const h = Math.max(field.clientHeight, 1);
    renderer.setSize(w, h);
    program.uniforms.uRes.value = [w * renderer.dpr, h * renderer.dpr];
    if (frozen) paint();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(field);
  resize();

  if (frozen) {
    paint();
    return () => {
      resizeObserver.disconnect();
    };
  }

  const onPointerMove = (e: PointerEvent) => {
    pointer.x = e.clientX / innerWidth;
    pointer.y = 1 - e.clientY / innerHeight;
  };
  addEventListener('pointermove', onPointerMove);

  let visible = true;
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
  });
  intersectionObserver.observe(canvas);

  let rafId = 0;
  const frame = (ms: number) => {
    rafId = requestAnimationFrame(frame);
    if (!visible) return;
    program.uniforms.uTime.value = reduced ? 40 : ms / 1000;
    paint();
  };
  rafId = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(rafId);
    removeEventListener('pointermove', onPointerMove);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
  };
}
