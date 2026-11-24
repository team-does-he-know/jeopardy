<script lang="ts">
  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

  import PlayerPodium from "#lib/components/PlayerPodium.svelte";
</script>

<div class="player-podiums">
  {#each jeopardyEngine.state?.players ?? [] as player (player.id)}
    <PlayerPodium {player} />
  {/each}
</div>

<style>
  .player-podiums {
    display: grid;
    position: absolute;

    grid-auto-flow: column;
    grid-auto-columns: 16cqw;
    justify-content: center;
    align-items: end;
    gap: 6cqw;

    height: 12cqh;
    padding-top: var(--size-fluid-2);

    inset-inline: 0;
    inset-block-end: 0;

    z-index: var(--layer-important);
  }
</style>
