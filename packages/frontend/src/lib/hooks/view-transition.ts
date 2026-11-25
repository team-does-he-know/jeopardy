import { onMount } from "svelte";

let activeTransitionFinished: Promise<void> | null = null;

export function onViewTransitionEnd(callback: () => void | (() => void)): void {
  onMount(() => {
    const finished = activeTransitionFinished;

    if (!finished) {
      return callback();
    }

    let cleanup: void | (() => void);
    let isDisposed = false;

    finished.then(() => {
      if (!isDisposed) {
        cleanup = callback();
      }
    });

    return () => {
      isDisposed = true;
      cleanup?.();
    };
  });
}

export function trackViewTransition(transition: ViewTransition): void {
  const finished = transition.finished
    .catch(() => {})
    .finally(() => {
      if (activeTransitionFinished === finished) {
        activeTransitionFinished = null;
      }
    });

  activeTransitionFinished = finished;
}
