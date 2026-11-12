<script lang="ts">
  import { goto } from "$app/navigation";

  import JeopardyLogo from "#lib/components/JeopardyLogo.svelte";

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
  <JeopardyLogo />
  <p class="prompt shadowed">Enter your names and press start when ready.</p>

  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
</form>

<style>
  .start {
    display: flex;

    flex-direction: column;
    align-items: center;
    justify-content: center;

    gap: 4cqh;

    height: 100%;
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
