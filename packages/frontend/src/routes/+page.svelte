<script lang="ts">
  import { goto } from '$app/navigation';
  import { newGame, paths } from '#lib/game.svelte.ts';
  import { BUZZ_KEYS, DEFAULT_PLAYER_NAMES } from '#lib/config.ts';

  let names = $state<string[]>([...DEFAULT_PLAYER_NAMES]);
  let loading = $state(false);
  let error = $state<string | null>(null);

  async function start(event?: SubmitEvent) {
    event?.preventDefault();
    if (loading) return;
    loading = true;
    error = null;
    try {
      // On button press, pick a random board config from the JSON.
      await newGame(names);
      await goto(paths.board());
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
      loading = false;
    }
  }
</script>

<form class="start" onsubmit={start}>
  <h1 class="title shadowed">Jeopardy!</h1>
  <p class="prompt shadowed">Enter your names and press start when ready.</p>

  <div class="players">
    {#each names as _, i (i)}
      <label class="player">
        <span class="shadowed">Player {i + 1} · buzz with <kbd>{BUZZ_KEYS[i]?.toUpperCase()}</kbd></span>
        <input
          bind:value={names[i]}
          maxlength="16"
          autocomplete="off"
          spellcheck="false"
          placeholder="Player {i + 1}"
        />
      </label>
    {/each}
  </div>

  <button class="start-button" type="submit" disabled={loading}>
    {loading ? 'Loading…' : 'START'}
  </button>
  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
</form>

<style>
  .start {
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4cqh;
  }

  .title {
    margin: 0;
    font-size: 20cqh;
    font-weight: 400;
    color: var(--gold);
    letter-spacing: 0.02em;
    text-shadow: 0.07em 0.07em 0 #000;
    transform: perspective(60cqw) rotateX(12deg);
  }

  .prompt {
    margin: 0;
    font-family: var(--clue);
    font-size: 4cqh;
  }

  .players {
    display: flex;
    gap: 4cqw;
  }

  .player {
    display: flex;
    flex-direction: column;
    gap: 1cqh;
    font-family: var(--clue);
    font-size: 2.4cqh;
  }

  .player input {
    width: 26cqw;
    padding: 1.2cqh 1.2cqw;
    font-family: var(--display);
    font-size: 4cqh;
    letter-spacing: 0.03em;
    color: var(--white);
    background: var(--jeopardy-navy);
    border: 0.4cqh solid #6b6b8f;
    outline: none;
  }

  .player input:focus {
    border-color: var(--gold);
  }

  kbd {
    padding: 0 0.6cqw;
    font-family: var(--display);
    color: var(--jeopardy-navy);
    background: var(--gold);
    border-radius: 0.4cqh;
    text-shadow: none;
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
