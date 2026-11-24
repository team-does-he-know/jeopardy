<script lang="ts">
  import { goto } from "$app/navigation";

  import { DEFAULT_PLAYER_NAMES } from "#lib/game/config.ts";
  import { newGame, paths } from "#lib/game/state.svelte.ts";

  import IdentificationText from "#lib/components/IdentificationText.svelte";
  import JeopardyLogo from "#lib/components/JeopardyLogo.svelte";
  import PlayerPodiums from "#lib/components/PlayerPodiums.svelte";
  import TitleBackground from "#lib/components/TitleBackground.svelte";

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

  window._start = start;
</script>

<div class="title-screen">
  <TitleBackground />

  <JeopardyLogo />
  <IdentificationText />

  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
</div>

<PlayerPodiums />

<style>
  .title-screen {
    display: flex;

    flex-direction: column;
    align-items: center;
    justify-content: center;

    gap: var(--size-fluid-5);

    height: 100%;
  }

  .error {
    margin: 0;
    padding: 1cqh 2cqw;

    background: var(--wrong);
    font-family: var(--clue);
    font-size: 2.6cqh;
  }
</style>
