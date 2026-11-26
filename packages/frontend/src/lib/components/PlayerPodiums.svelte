<script lang="ts">
  import { getCSSDuration } from "@jeopardy/util";
  import { onMount } from "svelte";
  import { SvelteMap } from "svelte/reactivity";

  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";
  import { voiceTracker } from "#lib/services/voice-tracker.ts";

  import PlayerPodium from "#lib/components/PlayerPodium.svelte";

  interface SpokenUtterance {
    readonly text: string;

    readonly timer: ReturnType<typeof setTimeout>;
  }

  const utterances = new SvelteMap<string, SpokenUtterance>();

  const players = $derived(jeopardyEngine.state?.players ?? []);

  const leadingScore = $derived(
    players.reduce((highest, player) => Math.max(highest, player.score), 0),
  );

  onMount(() => {
    const displayDuration = getCSSDuration("--duration-glacial-1");

    const subscription = voiceTracker.EVENT_UTTERANCE.subscribe(
      ({ text, voicePrintIdentifier }) => {
        const trimmedText = text.trim();

        if (!voicePrintIdentifier || !trimmedText) {
          return;
        }

        clearTimeout(utterances.get(voicePrintIdentifier)?.timer);

        const timer = setTimeout(() => {
          utterances.delete(voicePrintIdentifier);
        }, displayDuration);

        utterances.set(voicePrintIdentifier, { text: trimmedText, timer });
      },
    );

    return () => {
      subscription[Symbol.dispose]();

      for (const { timer } of utterances.values()) {
        clearTimeout(timer);
      }

      utterances.clear();
    };
  });
</script>

<div class="player-podiums">
  {#each players as player (player.id)}
    <PlayerPodium
      leading={player.score > 0 && player.score === leadingScore}
      text={utterances.get(player.id)?.text}
      {player}
    />
  {/each}
</div>

<style>
  .player-podiums {
    display: grid;
    position: absolute;

    align-items: end;
    justify-content: center;

    grid-auto-flow: column;
    grid-auto-columns: 16cqw;

    gap: 6cqw;
    height: 12cqh;

    padding-top: var(--size-fluid-2);

    inset-inline: 0;
    inset-block-end: 0;

    view-transition-name: player-podiums;
    z-index: var(--layer-important);
  }

  ::view-transition-group(player-podiums) {
    animation: none;

    z-index: var(--layer-important);
  }

  ::view-transition-old(player-podiums) {
    display: none;
  }

  ::view-transition-new(player-podiums) {
    animation: none;
  }
</style>
