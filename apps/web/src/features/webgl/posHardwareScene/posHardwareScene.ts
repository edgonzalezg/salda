import * as THREE from 'three';
import { prefersReducedMotion } from '@/features/motion/lenisController/lenisController';
import { createCustomerQrTexture, createPosScreenTexture } from '../hardwareTextures/hardwareTextures';

export function mountPosHardwareScene(canvas: HTMLCanvasElement): () => void {
  if (typeof window === 'undefined') return () => {};

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch {
    return () => {};
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100);
  camera.position.set(0.25, 0.85, 7.6);
  camera.lookAt(0, 0.05, 0);

  scene.add(new THREE.AmbientLight(0xfff4ea, 0.95));

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
  keyLight.position.set(-3.6, 5.4, 5.2);
  scene.add(keyLight);

  const warmRim = new THREE.PointLight(0xf54900, 9.5, 18);
  warmRim.position.set(3.4, 1.8, -2.2);
  scene.add(warmRim);

  const coolFill = new THREE.DirectionalLight(0xd7e4ff, 1.55);
  coolFill.position.set(4.8, 2.4, 3.6);
  scene.add(coolFill);

  const bounce = new THREE.PointLight(0xffc9a3, 3.2, 12);
  bounce.position.set(-2.2, -0.4, 2.4);
  scene.add(bounce);

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x2a2a2d,
    metalness: 0.88,
    roughness: 0.22
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x0c0c0e,
    metalness: 0.45,
    roughness: 0.18,
    emissive: 0x1a120c,
    emissiveIntensity: 0.35
  });

  const stage = new THREE.Group();
  scene.add(stage);

  const terminal = new THREE.Group();
  terminal.position.set(1.15, 0.15, 0);
  terminal.rotation.y = -0.26;
  stage.add(terminal);

  const screenTex = createPosScreenTexture();
  const bodyGeo = new THREE.BoxGeometry(3.85, 2.58, 0.16);
  const bodyMesh = new THREE.Mesh(bodyGeo, metalMat);
  bodyMesh.position.set(0, 0.2, 0);
  bodyMesh.rotation.x = -0.08;
  terminal.add(bodyMesh);

  const bezelGeo = new THREE.PlaneGeometry(3.66, 2.4);
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.position.set(0, 0.2, 0.083);
  bezelMesh.rotation.x = -0.08;
  terminal.add(bezelMesh);

  const displayGeo = new THREE.PlaneGeometry(3.48, 2.24);
  const displayMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const displayMesh = new THREE.Mesh(displayGeo, displayMat);
  displayMesh.position.set(0, 0.2, 0.088);
  displayMesh.rotation.x = -0.08;
  terminal.add(displayMesh);

  // Soft bloom plane so the POS screen reads as self-lit.
  const screenGlowGeo = new THREE.PlaneGeometry(3.62, 2.36);
  const screenGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfff3e8,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const screenGlowMesh = new THREE.Mesh(screenGlowGeo, screenGlowMat);
  screenGlowMesh.position.set(0, 0.2, 0.094);
  screenGlowMesh.rotation.x = -0.08;
  terminal.add(screenGlowMesh);

  const screenSpot = new THREE.SpotLight(0xfff6ee, 18, 7.5, Math.PI / 3.2, 0.62, 1.35);
  screenSpot.position.set(0, 0.35, 1.55);
  screenSpot.target.position.set(0, 0.2, 0.08);
  terminal.add(screenSpot);
  terminal.add(screenSpot.target);

  const screenWash = new THREE.PointLight(0xffe8d2, 4.8, 4.2, 1.6);
  screenWash.position.set(0, 0.25, 0.55);
  terminal.add(screenWash);

  const qrDock = new THREE.Group();
  qrDock.position.set(-2.0, 0.05, 0.75);
  qrDock.rotation.y = 0.34;
  stage.add(qrDock);

  const qrTex = createCustomerQrTexture();
  const qrBodyGeo = new THREE.BoxGeometry(1.78, 2.18, 0.18);
  const qrBodyMesh = new THREE.Mesh(qrBodyGeo, metalMat);
  qrBodyMesh.rotation.x = -0.12;
  qrDock.add(qrBodyMesh);

  const qrScreenGeo = new THREE.PlaneGeometry(1.6, 2.0);
  const qrScreenMat = new THREE.MeshBasicMaterial({ map: qrTex });
  const qrScreenMesh = new THREE.Mesh(qrScreenGeo, qrScreenMat);
  qrScreenMesh.position.set(0, 0, 0.095);
  qrScreenMesh.rotation.x = -0.12;
  qrDock.add(qrScreenMesh);

  const qrGlowGeo = new THREE.PlaneGeometry(1.72, 2.12);
  const qrGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff7a3d,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const qrGlowMesh = new THREE.Mesh(qrGlowGeo, qrGlowMat);
  qrGlowMesh.position.set(0, 0, 0.102);
  qrGlowMesh.rotation.x = -0.12;
  qrDock.add(qrGlowMesh);

  const qrSpot = new THREE.SpotLight(0xff9a62, 11, 5.5, Math.PI / 3.6, 0.55, 1.4);
  qrSpot.position.set(0, 0.2, 1.15);
  qrSpot.target.position.set(0, 0, 0.05);
  qrDock.add(qrSpot);
  qrDock.add(qrSpot.target);

  const qrWash = new THREE.PointLight(0xffb080, 3.4, 3.2, 1.5);
  qrWash.position.set(0, 0.05, 0.45);
  qrDock.add(qrWash);

  const resize = () => {
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : 520;
    if (w <= 0 || h <= 0) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 680 ? 10.8 : w < 960 ? 8.8 : 7.6;
    camera.updateProjectionMatrix();
  };

  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  const pointer = { tx: 0, ty: 0, cx: 0, cy: 0 };
  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    pointer.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.ty = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  };

  const reduced = prefersReducedMotion();
  let visible = true;
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    },
    { rootMargin: '140px' }
  );
  io.observe(canvas);

  if (!reduced) {
    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  let rafId = 0;
  const startedAt = performance.now();

  const tick = () => {
    if (!visible && !reduced) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    const t = (performance.now() - startedAt) * 0.001;
    pointer.cx += (pointer.tx - pointer.cx) * 0.06;
    pointer.cy += (pointer.ty - pointer.cy) * 0.06;

    if (!reduced) {
      stage.rotation.y = pointer.cx * 0.16 + Math.sin(t * 0.45) * 0.04;
      stage.rotation.x = pointer.cy * 0.07;
      qrDock.position.y = 0.05 + Math.sin(t * 0.9) * 0.045;
      terminal.position.y = 0.15 + Math.cos(t * 0.7) * 0.03;
    }

    renderer.render(scene, camera);
    if (!reduced) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  tick();

  return () => {
    window.cancelAnimationFrame(rafId);
    canvas.removeEventListener('pointermove', onPointerMove);
    ro.disconnect();
    io.disconnect();
    [bodyGeo, bezelGeo, displayGeo, screenGlowGeo, qrBodyGeo, qrScreenGeo, qrGlowGeo].forEach(
      (g) => g.dispose()
    );
    [metalMat, bezelMat, displayMat, screenGlowMat, qrScreenMat, qrGlowMat].forEach((m) =>
      m.dispose()
    );
    screenSpot.dispose();
    screenWash.dispose();
    qrSpot.dispose();
    qrWash.dispose();
    screenTex.dispose();
    qrTex.dispose();
    renderer.dispose();
  };
}
