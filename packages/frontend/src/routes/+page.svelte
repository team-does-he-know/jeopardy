<script lang="ts">
  import { goto } from '$app/navigation';
  import { newGame, paths } from '#lib/game.svelte.ts';

  let loading = $state(false);
  let error = $state<string | null>(null);

  async function start() {
    if (loading) return;
    loading = true;
    error = null;
    try {
      // On button press, pick a random board config from the JSON.
      await newGame();
      await goto(paths.board());
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
      loading = false;
    }
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Enter' && start()} />

<section class="start">
  <h1 class="title shadowed">Jeopardy!</h1>
  <p class="prompt shadowed">Press start when ready.</p>
  <button class="start-button" onclick={start} disabled={loading}>
    {loading ? 'Loading…' : 'START'}
  </button>
  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
</section>

<style>
  .start {
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5cqh;
  }

  .title {
    margin: 0;
    font-size: 22cqh;
    font-weight: 400;
    color: var(--gold);
    letter-spacing: 0.02em;
    text-shadow: 0.07em 0.07em 0 #000;
    transform: perspective(60cqw) rotateX(12deg);
  }

  .prompt {
    margin: 0;
    font-family: var(--clue);
    font-size: 4.5cqh;
  }

  .start-button {
    padding: 2cqh 8cqw;
    font-size: 6cqh;
    letter-spacing: 0.1em;
    color: var(--jeopardy-navy);
    background: var(--gold);
    border: 0.5cqh solid #000;
    box-shadow: 0.6cqh 0.6cqh 0 #000;
    transition: transform 80ms ease;
  }

  .start-button:hover:not(:disabled),
  .start-button:focus-visible {
    transform: translate(-0.3cqh, -0.3cqh);
    box-shadow: 0.9cqh 0.9cqh 0 #000;
  }

  .start-button:disabled {
    opacity: 0.7;
    cursor: progress;
  }

  .error {
    margin: 0;
    padding: 1cqh 2cqw;
    background: var(--wrong);
    font-family: var(--clue);
    font-size: 2.6cqh;
  }
</style>
