import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

let activeLenis: Lenis | null = null;
let tickerCallback: ((time: number) => void) | null = null;

export interface MotionHandle {
  destroy: () => void;
  getVelocity: () => number;
  scrollToImmediate: (y: number) => void;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function initSmoothScroll(): MotionHandle {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    return {
      destroy: () => {},
      getVelocity: () => 0,
      scrollToImmediate: (y: number) => window.scrollTo(0, y)
    };
  }

  const lenis = new Lenis({
    duration: 1.08,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.4
  });

  activeLenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);

  tickerCallback = (time: number) => {
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(tickerCallback);
  gsap.ticker.lagSmoothing(0);

  return {
    destroy: () => {
      if (tickerCallback) {
        gsap.ticker.remove(tickerCallback);
        tickerCallback = null;
      }
      lenis.destroy();
      if (activeLenis === lenis) {
        activeLenis = null;
      }
    },
    getVelocity: () => lenis.velocity,
    scrollToImmediate: (y: number) => lenis.scrollTo(y, { immediate: true })
  };
}

export function scrollToTarget(target: string | HTMLElement, offset = -76): void {
  if (typeof window === 'undefined') return;
  if (activeLenis) {
    activeLenis.scrollTo(target, { offset, duration: 1.05 });
    return;
  }
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}
