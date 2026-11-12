<script lang="ts">
  interface Props {
    readonly animate?: boolean;

    readonly text?: string;
  }

  let { animate = true, text = "Please identify all players." }: Props =
    $props();

  let characters = $derived(
    [...text].map((character) => (character === " " ? "\u00A0" : character)),
  );
</script>

<p class="identification-text" class:animate>
  {#each characters as character, index (index)}
    <span class="character-outer-wrapper" style:--index={index}>
      <span class="character-inner-wrapper">
        {character}
      </span>
    </span>
  {/each}
</p>

<style>
  .identification-text {
    --base-bounce-delay: var(--duration-deliberate-1);
    --bounce-duration: var(--duration-gentle-2);
    --character-stagger: var(--duration-rapid-1);

    margin: 0;

    color: var(--cobalt-0);
    font-family: var(--font-oswald);
    font-size: var(--size-fluid-3);
    font-weight: var(--font-weight-5);
    letter-spacing: var(--font-letterspacing-4);
    text-align: center;

    user-select: none;
    text-shadow: 0 2px 10px rgb(from var(--cobalt-10) r g b / 60%);
  }

  .character-outer-wrapper {
    --character-delay: calc(
      var(--duration-deliberate-1) + var(--index, 0) * var(--character-stagger)
    );
    --wave-delay: calc(var(--character-delay) + var(--bounce-duration));

    display: inline-block;

    opacity: 0.95;
  }

  .character-inner-wrapper {
    display: inline-block;
  }

  .identification-text.animate {
    & .character-outer-wrapper {
      opacity: 0;

      animation: character-bounce-in var(--bounce-duration) var(--ease-out-3)
        var(--character-delay) forwards;
    }

    & .character-inner-wrapper {
      animation: character-wave var(--duration-deliberate-2)
        var(--ease-sine-in-out) var(--wave-delay) infinite;
    }
  }

  @keyframes character-bounce-in {
    0% {
      opacity: 0;

      transform: translateY(14px) scale(0.8);
    }

    65% {
      opacity: 1;

      transform: translateY(-3px) scale(1.03);
    }

    100% {
      opacity: 0.95;

      transform: translateY(0) scale(1);
    }
  }

  @keyframes character-wave {
    0%,
    100% {
      transform: translateY(0);
    }

    50% {
      transform: translateY(-6px);
    }
  }
</style>
