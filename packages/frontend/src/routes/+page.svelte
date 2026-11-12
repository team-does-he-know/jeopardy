<script lang="ts">
  import { goto } from "$app/navigation";

  import { DEFAULT_PLAYER_NAMES } from "#lib/config.ts";
  import { newGame, paths } from "#lib/game.svelte.ts";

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

  .error {
    margin: 0;
    padding: 1cqh 2cqw;
    background: var(--wrong);
    font-family: var(--clue);
    font-size: 2.6cqh;
  }
</style>
