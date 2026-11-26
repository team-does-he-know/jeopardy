<script lang="ts">
  import { Mic } from "@lucide/svelte";
  import { onMount } from "svelte";

  import {
    EVENT_INTENT_CANCEL,
    EVENT_INTENT_END,
    EVENT_INTENT_START,
  } from "#lib/hooks/voice-intent.ts";

  import { voiceTracker } from "#lib/services/voice-tracker.ts";

  const VoiceIndicatorState = {
    STATE_DONE: "done",

    STATE_IDLE: "idle",

    STATE_PROCESSING: "processing",

    STATE_RECEIVING: "receiving",
  } as const;

  type VoiceIndicatorState =
    (typeof VoiceIndicatorState)[keyof typeof VoiceIndicatorState];

  let isDone = $state(false);

  let isProcessing = $state(false);

  let isReceiving = $state(false);

  const voiceIndicatorState = $derived.by<VoiceIndicatorState>(() => {
    if (isReceiving) {
      return VoiceIndicatorState.STATE_RECEIVING;
    }

    if (isProcessing) {
      return VoiceIndicatorState.STATE_PROCESSING;
    }

    if (isDone) {
      return VoiceIndicatorState.STATE_DONE;
    }

    return VoiceIndicatorState.STATE_IDLE;
  });

  function handleAnimationEnd(event: AnimationEvent): void {
    if (
      isDone &&
      event.target === event.currentTarget &&
      event.pseudoElement === "::after"
    ) {
      isDone = false;
    }
  }

  onMount(() => {
    const subscriptions = [
      voiceTracker.EVENT_SPEECH_START.subscribe(() => {
        isDone = false;
        isReceiving = true;
      }),

      voiceTracker.EVENT_SPEECH_END.subscribe(() => {
        isReceiving = false;
      }),

      EVENT_INTENT_START.subscribe(() => {
        isDone = false;
        isProcessing = true;
      }),

      EVENT_INTENT_END.subscribe(() => {
        isDone = !isReceiving;
        isProcessing = false;
      }),

      EVENT_INTENT_CANCEL.subscribe(() => {
        isProcessing = false;
      }),
    ];

    return () => {
      for (const subscription of subscriptions) {
        subscription[Symbol.dispose]();
      }
    };
  });
</script>

<div
  class="voice-indicator {voiceIndicatorState}"
  role="status"
  aria-label="Voice status: {voiceIndicatorState}"
  onanimationend={handleAnimationEnd}
>
  <Mic class="icon" strokeWidth={2.25} />
</div>

<style>
  @property --indicator-glow {
    syntax: "<color>";
    inherits: true;
    initial-value: transparent;
  }

  @property --indicator-outline {
    syntax: "<color>";
    inherits: true;
    initial-value: transparent;
  }

  .voice-indicator {
    --indicator-bg-inner: var(--cobalt-12);
    --indicator-bg-mid: var(--cobalt-11);
    --indicator-bg-outer: var(--cobalt-13);
    --indicator-color: var(--white);
    --indicator-duration: var(--duration-gentle-1);
    --indicator-ease: var(--ease-out-4);
    --indicator-glow: rgb(from var(--black) r g b / 70%);
    --indicator-outline: var(--gray-8);
    --indicator-size: 5.2cqh;

    display: flex;
    position: absolute;

    align-items: center;
    justify-content: center;

    width: var(--indicator-size);
    height: var(--indicator-size);

    inset-block-start: 2cqh;
    inset-inline-end: 2cqw;

    background-image: radial-gradient(
      circle at center,
      var(--indicator-bg-inner) 0%,
      var(--indicator-bg-mid) 70%,
      var(--indicator-bg-outer) 100%
    );
    border: var(--border-size-2) solid var(--indicator-outline);
    border-radius: var(--radius-round);
    color: var(--indicator-color);

    box-shadow:
      0 0.4cqh 1.4cqh rgb(from var(--black) r g b / 80%),
      0 0 1.6cqh var(--indicator-glow),
      inset 0 0 0.9cqh rgb(from var(--white) r g b / 14%);

    opacity: 1;
    pointer-events: none;

    transform: scale(1);
    view-transition-name: voice-indicator;
    z-index: var(--layer-important);

    transition:
      --indicator-glow var(--indicator-duration) var(--ease-2),
      --indicator-outline var(--indicator-duration) var(--ease-2),
      color var(--indicator-duration) var(--ease-2),
      opacity var(--indicator-duration) var(--indicator-ease),
      transform var(--indicator-duration) var(--indicator-ease);

    &::before,
    &::after {
      content: "";
      position: absolute;

      inset: calc(var(--border-size-2) * -1);
      border-radius: var(--radius-round);

      opacity: 0;
      pointer-events: none;
    }

    &::after {
      border: var(--border-size-2) solid var(--indicator-outline);
    }

    &.idle {
      --indicator-bg-mid: var(--gray-11);
      --indicator-bg-outer: var(--gray-12);
      --indicator-color: var(--gray-5);

      opacity: 0.6;
      transform: scale(0.92);
    }

    &.receiving {
      --indicator-bg-inner: lch(from var(--amber-5) calc(l - 12) c h / 35%);
      --indicator-glow: lch(from var(--amber-5) l c h / 55%);
      --indicator-outline: var(--amber-4);

      transform: scale(1.08);

      &::after {
        animation: voice-pulse var(--duration-deliberate-1) var(--ease-out-3)
          infinite;
      }
    }

    &.processing {
      --indicator-bg-inner: lch(from var(--cobalt-9) calc(l + 8) c h);
      --indicator-color: var(--amber-3);
      --indicator-glow: lch(from var(--cobalt-4) l c h / 55%);
      --indicator-outline: var(--cobalt-5);

      transform: scale(1.02);

      &::before {
        inset: calc(-0.35cqh - var(--border-size-2));

        background: conic-gradient(
          from 0deg,
          transparent 0deg 220deg,
          var(--amber-4) 300deg,
          var(--white) 355deg,
          transparent 360deg
        );
        mask: radial-gradient(
          farthest-side,
          transparent calc(100% - 0.35cqh),
          var(--black) calc(100% - 0.3cqh)
        );
        opacity: 1;

        animation: voice-spin var(--duration-slow-2) linear infinite;
      }
    }

    &.done {
      --indicator-bg-inner: rgb(from var(--right) r g b / 30%);
      --indicator-glow: rgb(from var(--right) r g b / 55%);
      --indicator-outline: var(--right);

      transform: scale(1.05);

      &::after {
        animation: voice-pulse var(--duration-slow-1) var(--ease-out-3) forwards;
      }
    }

    :global(.icon) {
      width: 50%;
      height: 50%;

      filter: drop-shadow(0 0.15cqh 0.25cqh rgb(from var(--black) r g b / 70%));
    }
  }

  @keyframes voice-pulse {
    0% {
      opacity: 0.9;
      transform: scale(1);
    }

    100% {
      opacity: 0;
      transform: scale(1.6);
    }
  }

  @keyframes voice-spin {
    from {
      transform: rotate(0deg);
    }

    to {
      transform: rotate(360deg);
    }
  }

  ::view-transition-group(voice-indicator) {
    animation: none;

    z-index: var(--layer-important);
  }

  ::view-transition-old(voice-indicator) {
    display: none;
  }

  ::view-transition-new(voice-indicator) {
    animation: none;
  }
</style>
