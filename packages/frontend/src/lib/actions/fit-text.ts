import type { Action } from "svelte/action";

export interface FitTextOptions {
  readonly max: number;
  readonly min: number;
  readonly step: number;
  readonly unit: string;
}

export const fitText: Action<HTMLElement, FitTextOptions> = (
  element,
  options,
) => {
  const container = element.parentElement;
  if (!container) return;

  const { max, min, step, unit } = options;

  function fit() {
    if (!container) {
      return;
    }

    const { clientHeight, clientWidth } = container;

    if (!clientWidth || !clientHeight) {
      return;
    }

    let size = max;

    element.style.fontSize = `${size}${unit}`;

    while (
      size > min &&
      (element.scrollWidth > clientWidth || element.scrollHeight > clientHeight)
    ) {
      size -= step;
      element.style.fontSize = `${size}${unit}`;
    }
  }

  const mutationObserver = new MutationObserver(fit);

  mutationObserver.observe(element, {
    characterData: true,
    childList: true,
    subtree: true,
  });

  const resizeObserver = new ResizeObserver(fit);

  resizeObserver.observe(container);

  document.fonts?.ready.then(fit);

  return {
    destroy() {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    },
  };
};
