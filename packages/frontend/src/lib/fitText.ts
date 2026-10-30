/**
 * Svelte action: grows/shrinks an element's font size so its text fills the
 * element's box without overflowing. The element must have a definite size
 * (e.g. width/height: 100% of a sized parent).
 *
 *   <div use:fitText={{ text: clue }}>{clue}</div>
 *
 * Pass the text as `text` so the action refits when it changes.
 */
export interface FitTextOptions {
  text?: string | number | null | undefined;
  /** Largest font size as a fraction of the box height. Default 0.9. */
  maxRatio?: number;
  /** Smallest font size in px. Default 6. */
  minPx?: number;
}

export function fitText(node: HTMLElement, options: FitTextOptions = {}) {
  let opts = options;
  let frame = 0;

  const fits = () =>
    node.scrollWidth <= node.clientWidth + 1 && node.scrollHeight <= node.clientHeight + 1;

  const fit = () => {
    const height = node.clientHeight;
    if (!height || !node.clientWidth) return;
    let lo = opts.minPx ?? 6;
    let hi = Math.max(lo, height * (opts.maxRatio ?? 0.9));

    node.style.fontSize = `${hi}px`;
    if (fits()) return;
    for (let i = 0; i < 16 && hi - lo > 0.5; i++) {
      const mid = (lo + hi) / 2;
      node.style.fontSize = `${mid}px`;
      if (fits()) lo = mid;
      else hi = mid;
    }
    node.style.fontSize = `${lo}px`;
  };

  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  };

  const observer = new ResizeObserver(schedule);
  observer.observe(node);
  // Refit once web fonts finish loading (glyph widths change).
  document.fonts?.ready.then(schedule).catch(() => {});
  fit();

  return {
    update(next: FitTextOptions = {}) {
      opts = next;
      schedule();
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
    }
  };
}
