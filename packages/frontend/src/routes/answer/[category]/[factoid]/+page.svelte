<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { fitText } from '#lib/fitText.ts';
  import { game, guard, judgeAnswer, paths } from '#lib/game.svelte.ts';
  import type { PageProps } from './$types';

  let { params }: PageProps = $props();

  const category = $derived(Number(params.category));
  const factoid = $derived(Number(params.factoid));
  const clue = $derived(game.state?.rounds[0]?.categories[category]?.clues[factoid] ?? null);

  let judged = false;

  // The player affirms whether they got it right; the prize delta is applied here.
  function affirm(correct: boolean) {
    if (judged) return;
    judged = true;
    judgeAnswer(correct);
    goto(paths.question({ category, factoid }));
  }

  function onKey(e: KeyboardEvent) {
    const key = e.key.toLowerCase();
    if (key === 'y' || key === 'arrowright') affirm(true);
    else if (key === 'n' || key === 'arrowleft') affirm(false);
  }

  onMount(() => {
    guard(page.url.pathname);
  });
</script>

<svelte:window onkeydown={onKey} />

<!-- Answer Display Screen -->
<section class="screen">
  {#if clue}
    <div class="clue shadowed" use:fitText={{ text: clue.clue, maxRatio: 0.16 }}>{clue.clue}</div>
  {/if}

  <div class="judge">
    <span class="hint">Did you get it?</span>
    <button class="right" onclick={() => affirm(true)} aria-label="I got it right (Y)" title="I got it right (Y)">✓</button>
    <button class="wrong" onclick={() => affirm(false)} aria-label="I got it wrong (N)" title="I got it wrong (N)">✗</button>
  </div>
</section>

<style>
  .screen {
    height: 100%;
    display: grid;
    grid-template-rows: 1fr auto;
    padding: 8cqh 9cqw 4cqh;
    gap: 3cqh;
  }

  .clue {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    min-height: 0;
    overflow: hidden;
    text-align: center;
    text-transform: uppercase;
    line-height: 1.3;
    font-family: var(--clue);
    font-weight: 700;
    color: var(--white);
    text-shadow: 0.08em 0.08em 0 #000;
  }

  .judge {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 1.5cqw;
  }

  .hint {
    font-family: var(--clue);
    font-size: 2.6cqh;
    opacity: 0.8;
    margin-right: 0.5cqw;
  }

  .judge button {
    width: 9cqh;
    height: 9cqh;
    display: grid;
    place-items: center;
    font-size: 5.5cqh;
    line-height: 1;
    border: 0.45cqh solid #000;
    box-shadow: 0.5cqh 0.5cqh 0 #000;
    transition: transform 80ms ease;
  }

  .judge button:hover,
  .judge button:focus-visible {
    transform: translate(-0.25cqh, -0.25cqh);
    outline: none;
  }

  .right {
    background: var(--right);
  }

  .wrong {
    background: var(--wrong);
  }
</style>
