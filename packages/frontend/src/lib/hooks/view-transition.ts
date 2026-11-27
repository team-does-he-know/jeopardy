import { onMount } from "svelte";

import { makeEvent } from "@jeopardy/util";

const EVENT_TRANSITION_START = makeEvent<Promise<void>>();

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

export function onViewTransitionStart(
  callback: () => void | (() => void),
): void {
  onMount(() => {
    const subscription = EVENT_TRANSITION_START.subscribe((finished) => {
      const onEnd = callback();

      if (onEnd) {
        finished.then(onEnd);
      }
    });

    return () => subscription[Symbol.dispose]();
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

  EVENT_TRANSITION_START.dispatch(finished);
}
