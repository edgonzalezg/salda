import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lenisController/lenisController';

gsap.registerPlugin(ScrollTrigger);

export function mountPageChoreography(root: HTMLElement): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    root.querySelectorAll<HTMLElement>('[data-scrub-word]').forEach((el) => {
      el.style.color = '#ffffff';
    });
    return () => {};
  }

  const ctx = gsap.context(() => {
    root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      gsap.fromTo(
        el,
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true
          }
        }
      );
    });

    const contrastSection = root.querySelector<HTMLElement>('[data-contrast-section]');
    if (contrastSection) {
      const words = contrastSection.querySelectorAll<HTMLElement>('[data-scrub-word]');
      if (words.length > 0) {
        gsap.fromTo(
          words,
          { color: '#525252' },
          {
            color: '#ffffff',
            stagger: 0.04,
            ease: 'none',
            scrollTrigger: {
              trigger: contrastSection,
              start: 'top 68%',
              end: 'bottom 58%',
              scrub: 0.5
            }
          }
        );
      }

      contrastSection.querySelectorAll<HTMLElement>('[data-float-left]').forEach((card, i) => {
        gsap.to(card, {
          y: -48 - i * 16,
          rotation: i % 2 === 0 ? -9 : 5,
          ease: 'none',
          scrollTrigger: {
            trigger: contrastSection,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        });
      });

      contrastSection.querySelectorAll<HTMLElement>('[data-float-right]').forEach((card, i) => {
        gsap.to(card, {
          y: -54 - i * 18,
          rotation: i % 2 === 0 ? 7 : -6,
          ease: 'none',
          scrollTrigger: {
            trigger: contrastSection,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        });
      });
    }
  }, root);

  return () => {
    ctx.revert();
  };
}
