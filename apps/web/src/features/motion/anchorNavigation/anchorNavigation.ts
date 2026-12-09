import { scrollToTarget } from '@/features/motion/lenisController/lenisController';

export function bindSmoothAnchorLinks(): () => void {
  const onAnchorClick = (event: MouseEvent) => {
    const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href*="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href) return;
    const hashIdx = href.indexOf('#');
    if (hashIdx === -1) return;
    const pathPart = href.slice(0, hashIdx);
    const hash = href.slice(hashIdx);
    if (hash.length <= 1) return;
    if (pathPart && pathPart !== '/' && pathPart !== window.location.pathname) return;
    if (pathPart === '/' && window.location.pathname !== '/') return;
    const target = document.querySelector<HTMLElement>(hash);
    if (!target) return;
    event.preventDefault();
    scrollToTarget(target);
  };

  document.addEventListener('click', onAnchorClick);
  return () => document.removeEventListener('click', onAnchorClick);
}
