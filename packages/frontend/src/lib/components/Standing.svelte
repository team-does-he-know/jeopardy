<script lang="ts">
  import type { Standing } from "@jeopardy/game-engine";
  import { Trophy } from "@lucide/svelte";

  import { isChampion } from "#lib/game/session.ts";

  import { money } from "#lib/util/format.ts";

  import {
    getStandingsContext,
    hasStandingsContext,
  } from "#lib/components/Standings.svelte";

  interface Props {
    readonly standing: Readonly<Standing>;
  }

  let { standing }: Props = $props();

  const index = hasStandingsContext() ? getStandingsContext()() : 0;

  const champion = $derived(isChampion(standing));
</script>

<li class="standing" class:champion style:--index={index}>
  <span class="rank">
    {#if champion}
      <Trophy class="rank-icon" strokeWidth={2.25} />
    {:else}
      #{standing.rank}
    {/if}
  </span>

  <span class="name">{standing.name}</span>

  <span class="score" class:negative={standing.score < 0}>
    {money(standing.score)}
  </span>
</li>

<style>
  .standing {
    display: grid;

    grid-template-columns: 5cqw 1fr auto;
    align-items: center;

    gap: 1.6cqw;
    max-inline-size: none;
    padding: 1.4cqh 2.4cqw;

    background-image: linear-gradient(180deg, var(--gray-10), var(--gray-11));
    border: var(--border-size-2) solid var(--gray-8);
    border-radius: var(--radius-2);
    color: var(--white);
    font-weight: var(--font-weight-7);

    box-shadow: 0 0.6cqh 1.6cqh rgb(from var(--black) r g b / 70%);

    &.champion {
      background-image: linear-gradient(
        145deg,
        lch(from var(--cobalt-10) calc(l + 4) c h) 0%,
        var(--cobalt-11) 55%,
        lch(from var(--cobalt-12) calc(l - 4) c h) 100%
      );
      border-color: var(--amber-5);

      box-shadow:
        0 0.6cqh 2.2cqh lch(from var(--amber-5) l c h / 32%),
        inset 0 var(--border-size-1) 0 rgb(from var(--white) r g b / 15%);

      & .rank,
      & .score {
        color: var(--amber-4);
      }
    }
  }

  :global(.standings.animate) .standing {
    animation: rise-in var(--duration-slow-1) var(--ease-out-3)
      calc(var(--duration-gentle-1) + var(--index) * var(--duration-rapid-2))
      both;
  }

  .rank,
  .score {
    font-family: var(--font-oswald);
    letter-spacing: var(--font-letterspacing-1);
  }

  .rank {
    display: flex;

    align-items: center;
    justify-content: center;

    color: var(--gray-5);
    font-size: 3cqh;

    & :global(.rank-icon) {
      width: 3.2cqh;
      height: 3.2cqh;

      filter: drop-shadow(0 0.2cqh 0.4cqh rgb(from var(--black) r g b / 75%));
    }
  }

  .name {
    font-family: var(--font-caveat);
    font-size: 4.4cqh;
    line-height: 1;

    overflow: hidden;
    text-overflow: ellipsis;
    text-shadow: var(--text-drop-shadow-1);
    white-space: nowrap;
  }

  .score {
    font-size: 3.8cqh;
    text-shadow: var(--text-outline-shadow-1);

    &.negative {
      color: var(--red-5);
    }
  }

  @keyframes rise-in {
    from {
      opacity: 0;

      transform: translateY(1.6cqh) scale(0.96);
    }

    to {
      opacity: 1;

      transform: translateY(0) scale(1);
    }
  }
</style>
