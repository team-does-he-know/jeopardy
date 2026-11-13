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
    justify-content: center;
    align-items: flex-end;

    gap: 6cqw;

    min-height: 0;
  }
</style>
