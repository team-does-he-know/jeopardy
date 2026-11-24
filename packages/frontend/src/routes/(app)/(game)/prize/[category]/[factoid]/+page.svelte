<script lang="ts">
  import type { PageProps } from "./$types";

  import { onMount } from "svelte";

  import { goto } from "$app/navigation";

  import { fitText } from "#lib/actions/fit-text.ts";

  import { activeClue } from "#lib/game/clue.svelte.ts";
  import { PRIZE_INTERLUDE_MS } from "#lib/game/config.ts";
  import { paths } from "#lib/game/paths.ts";

  import { money } from "#lib/util/format.ts";

  let { params }: PageProps = $props();

  const category = $derived(Number(params.category));
  const factoid = $derived(Number(params.factoid));
  const clue = $derived(activeClue.current);

  let advanced = false;

  // Timeout over (or the player clicks / presses a key) -> Answer Display Screen.
  function next() {
    if (advanced) return;
    advanced = true;
    activeClue.openBuzzers();
    goto(paths.answer(category, factoid));
  }

  onMount(() => {
    const timer = setTimeout(next, PRIZE_INTERLUDE_MS);
    return () => clearTimeout(timer);
  });
</script>

<svelte:window
  onkeydown={(e) => (e.key === " " || e.key === "Enter") && next()}
/>

<!-- Prize Interlude Screen: an affordance telling the player what's at stake. -->
<button class="screen" onclick={next} aria-label="Continue">
  {#if clue}
    <span class="prize shadowed">
      <span use:fitText={{ max: 38, min: 8, step: 0.5, unit: "cqh" }}>
        {money(clue.value)}
      </span>
    </span>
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
