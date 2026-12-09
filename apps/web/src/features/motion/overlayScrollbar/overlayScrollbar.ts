export interface OverlayScrollController {
  scrollToImmediate: (y: number) => void;
}

// Hides native scrollbar gutter via CSS and renders a draggable semi-transparent overlay thumb.
export function mountOverlayScrollbar(controller: OverlayScrollController): () => void {
  if (typeof window === 'undefined') return () => {};

  const track = document.createElement('div');
  track.className = 'overlay-scrollbar';
  track.setAttribute('aria-hidden', 'true');

  const thumb = document.createElement('div');
  thumb.className = 'overlay-scrollbar-thumb';
  track.append(thumb);
  document.body.append(track);

  let idleTimer = 0;
  const wake = () => {
    track.classList.add('is-active');
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      track.classList.remove('is-active');
    }, 900);
  };

  const getMaxScroll = () =>
    Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);

  const getThumbHeight = () => {
    const docH = Math.max(document.documentElement.scrollHeight, 1);
    return Math.max(40, (window.innerHeight / docH) * track.clientHeight);
  };

  const render = () => {
    const maxScroll = getMaxScroll();
    if (maxScroll <= 0) {
      track.style.display = 'none';
      return;
    }
    track.style.display = '';
    const height = getThumbHeight();
    thumb.style.height = `${height}px`;
    const offset = (window.scrollY / maxScroll) * Math.max(track.clientHeight - height, 0);
    thumb.style.transform = `translateY(${offset}px)`;
  };

  const onScroll = () => {
    render();
    wake();
  };

  const onPointerDown = (down: PointerEvent) => {
    down.preventDefault();
    thumb.setPointerCapture(down.pointerId);
    track.classList.add('is-dragging');
    const startY = down.clientY;
    const startScroll = window.scrollY;
    const ratio = getMaxScroll() / Math.max(track.clientHeight - getThumbHeight(), 1);

    const onMove = (event: PointerEvent) => {
      const targetY = startScroll + (event.clientY - startY) * ratio;
      controller.scrollToImmediate(targetY);
    };

    const onUp = () => {
      track.classList.remove('is-dragging');
      thumb.removeEventListener('pointermove', onMove);
    };

    thumb.addEventListener('pointermove', onMove);
    thumb.addEventListener('pointerup', onUp, { once: true });
    thumb.addEventListener('pointercancel', onUp, { once: true });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', render, { passive: true });
  thumb.addEventListener('pointerdown', onPointerDown);

  const observer = new ResizeObserver(render);
  observer.observe(document.body);

  render();

  return () => {
    window.clearTimeout(idleTimer);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', render);
    thumb.removeEventListener('pointerdown', onPointerDown);
    observer.disconnect();
    track.remove();
  };
}
