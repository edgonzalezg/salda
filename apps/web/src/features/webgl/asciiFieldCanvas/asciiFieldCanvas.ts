import { prefersReducedMotion } from '@/features/motion/lenisController/lenisController';

const GLYPHS = ' .:-=+*#%@';

function viewportSize(): { width: number; height: number } {
  const vv = window.visualViewport;
  return {
    width: Math.max(1, Math.floor(vv?.width ?? window.innerWidth)),
    height: Math.max(1, Math.floor(vv?.height ?? window.innerHeight))
  };
}

export function mountAsciiField(
  canvas: HTMLCanvasElement,
  getScrollProgress: () => number
): () => void {
  if (typeof window === 'undefined') return () => {};
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};

  // Display size comes from CSS (100% of fixed backdrop). Only set the buffer here.
  canvas.style.width = '';
  canvas.style.height = '';

  // Sparse grain over the WebGL smoke — keep dots quiet.
  const cellSize = 28;
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;

  const resize = () => {
    const size = viewportSize();
    cssW = size.width;
    cssH = size.height;
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.max(1, Math.floor(cssW * dpr));
    canvas.height = Math.max(1, Math.floor(cssH * dpr));
  };

  window.addEventListener('resize', resize, { passive: true });
  window.visualViewport?.addEventListener('resize', resize);
  resize();

  const reduced = prefersReducedMotion();
  let rafId = 0;
  let lastDraw = 0;
  const startedAt = performance.now();

  const drawFrame = (now: number) => {
    if (!reduced && now - lastDraw < 80) {
      rafId = window.requestAnimationFrame(drawFrame);
      return;
    }
    lastDraw = now;

    const t = reduced ? 8 : (now - startedAt) * 0.00035;
    const scrollShift = getScrollProgress() * 1.2;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    ctx.font = `500 10px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cols = Math.ceil(cssW / cellSize);
    const rows = Math.ceil(cssH / cellSize);

    for (let r = 0; r < rows; r++) {
      const y = r * cellSize + cellSize * 0.5;
      const ny = r / Math.max(rows, 1) + scrollShift * 0.28;

      for (let c = 0; c < cols; c++) {
        const x = c * cellSize + cellSize * 0.5;
        const nx = c / Math.max(cols, 1);

        const wave =
          (Math.sin(nx * 4.8 + t) * Math.cos(ny * 3.9 - t * 0.65) +
            Math.sin((nx + ny) * 5.4 + t * 0.55) * 0.55) *
            0.5 +
          0.5;

        // Skip most cells so the grid never reads as a solid mesh of dots.
        if (wave < 0.58) continue;

        const idx = Math.min(
          GLYPHS.length - 1,
          Math.floor(((wave - 0.58) / 0.42) * (GLYPHS.length - 1))
        );
        const ch = GLYPHS[idx];
        if (!ch || ch === ' ') continue;

        const alpha = 0.035 + (wave - 0.58) * 0.12;
        ctx.fillStyle =
          wave > 0.82
            ? `rgba(255, 120, 60, ${Math.min(alpha, 0.14).toFixed(3)})`
            : `rgba(230, 226, 220, ${Math.min(alpha, 0.1).toFixed(3)})`;
        ctx.fillText(ch, x, y);
      }
    }

    if (!reduced) {
      rafId = window.requestAnimationFrame(drawFrame);
    }
  };

  drawFrame(performance.now());

  return () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    window.visualViewport?.removeEventListener('resize', resize);
  };
}
