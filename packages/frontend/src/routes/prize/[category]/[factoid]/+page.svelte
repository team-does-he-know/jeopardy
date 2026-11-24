<script lang="ts">
  import type { PageProps } from "./$types";

  import { onMount } from "svelte";

  import { goto } from "$app/navigation";
  import { page } from "$app/state";

  import { fitText } from "#lib/fitText.ts";
  import { PRIZE_INTERLUDE_MS } from "#lib/game/config.ts";
  import { game, guard, paths, revealClue } from "#lib/game/state.svelte.ts";

  import { money } from "#lib/util/format.ts";

  let { params }: PageProps = $props();

  const category = $derived(Number(params.category));
  const factoid = $derived(Number(params.factoid));
  const clue = $derived(game.state?.rounds[0]?.categories[category]?.clues[factoid] ?? null);

  let advanced = false;

  // Timeout over (or the player clicks / presses a key) -> Answer Display Screen.
  function next() {
    if (advanced) return;
    advanced = true;
    revealClue();
    goto(paths.answer({ category, factoid }));
  }

  onMount(() => {
    if (!guard(page.url.pathname)) return;
    const timer = setTimeout(next, PRIZE_INTERLUDE_MS);
    return () => clearTimeout(timer);
  });
</script>

<svelte:window onkeydown={(e) => (e.key === ' ' || e.key === 'Enter') && next()} />

<!-- Prize Interlude Screen: an affordance telling the player what's at stake. -->
<button class="screen" onclick={next} aria-label="Continue">
  {#if clue}
    <span class="prize shadowed" use:fitText={{ text: clue.value, maxRatio: 0.6 }}>{money(clue.value)}</span>
  {/if}
</button>

<style>
  .screen {
    width: 100%;
    height: 100%;
    padding: 18cqh 12cqw;
    background: none;
    border: none;
    display: grid;
    cursor: default;
  }

  .prize {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    overflow: hidden;
    white-space: nowrap;
    color: var(--gold-deep);
    font-family: var(--display);
    text-shadow: 0.05em 0.05em 0 #000;
    animation: zoom 450ms cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
  }

  @keyframes zoom {
    from {
      transform: scale(0.15);
      opacity: 0;
    }
    to {
      transform: scale(1);
      opacity: 1;
    }
  }
</style>
