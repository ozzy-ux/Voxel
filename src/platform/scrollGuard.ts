const PAGE_SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

const ACTIVATES_ON_SPACE = new Set(['BUTTON', 'INPUT', 'TEXTAREA', 'SELECT', 'A']);

/**
 * CrazyGames embeds the game in a scrolling page. Keys the browser would use
 * to scroll that page must be swallowed, except Space on a focused control,
 * which is how keyboard players press buttons.
 */
export function shouldBlockScrollKey(code: string, targetTag: string | null | undefined): boolean {
  if (!PAGE_SCROLL_KEYS.has(code)) return false;
  if (code === 'Space' && targetTag && ACTIVATES_ON_SPACE.has(targetTag.toUpperCase())) return false;
  return true;
}

function canScroll(el: Element, deltaX: number, deltaY: number): boolean {
  const style = getComputedStyle(el);
  if (deltaY !== 0 && /(auto|scroll)/.test(style.overflowY)) {
    const max = el.scrollHeight - el.clientHeight;
    if (max > 0 && ((deltaY > 0 && el.scrollTop < max - 1) || (deltaY < 0 && el.scrollTop > 0))) {
      return true;
    }
  }
  if (deltaX !== 0 && /(auto|scroll)/.test(style.overflowX)) {
    const max = el.scrollWidth - el.clientWidth;
    if (max > 0 && ((deltaX > 0 && el.scrollLeft < max - 1) || (deltaX < 0 && el.scrollLeft > 0))) {
      return true;
    }
  }
  return false;
}

/** Stop keys and wheel from scrolling the portal page around the hub. */
export function installPortalScrollGuard(): () => void {
  if (typeof window === 'undefined') return () => {};

  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target instanceof Element ? event.target : null;
    if (shouldBlockScrollKey(event.code, target?.tagName)) {
      event.preventDefault();
    }
  };

  // Wheel still scrolls the hub's own lists, such as the tournament grid on small screens.
  const onWheel = (event: WheelEvent) => {
    let node = event.target instanceof Element ? event.target : null;
    while (node && node !== document.documentElement) {
      if (canScroll(node, event.deltaX, event.deltaY)) return;
      node = node.parentElement;
    }
    event.preventDefault();
  };

  window.addEventListener('keydown', onKeyDown, { capture: true });
  window.addEventListener('wheel', onWheel, { passive: false });
  return () => {
    window.removeEventListener('keydown', onKeyDown, { capture: true });
    window.removeEventListener('wheel', onWheel);
  };
}
