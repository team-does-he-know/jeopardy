<script lang="ts">
  import { onMount } from "svelte";

  import { page } from "$app/state";

  import { game, guard, players, isGameOver } from "#lib/game.svelte.ts";

  import PlayerPodium from "#lib/components/PlayerPodium.svelte";

  const controlId = $derived(game.state?.controlPlayerId ?? null);
  const over = $derived(isGameOver());

  onMount(() => {
    guard(page.url.pathname);
  });
</script>

<div class="player-podiums">
  {#each players() as player (player.id)}
    <PlayerPodium
      name={player.name}
      score={player.score}
      lit={!over && player.id === controlId}
      label={!over && player.id === controlId ? "Your pick" : ""}
    />
  {/each}
</div>

<style>
  .player-podiums {
    display: flex;
    position: absolute;

    justify-content: center;
    align-items: flex-end;

    gap: 6cqw;

    width: 100%;
    min-height: 0;

    inset-inline-start: 0;
    inset-block-end: 0;

    z-index: var(--layer-important);
  }
</style>
