<script lang="ts">
  import { money } from "../format.ts";

  let {
    name,
    score,
    lit = false,
    dimmed = false,
    label = "",
  }: {
    name: string;
    score: number;
    /** Glow around the podium (has control / buzzed in). */
    lit?: boolean;
    /** Greyed out (already tried this clue). */
    dimmed?: boolean;
    /** Small caption under the podium, e.g. "Buzz: A". */
    label?: string;
  } = $props();
</script>

<!-- Faux abstract podium representing a player. -->
<div class="wrap" class:dimmed>
  <div class="podium" class:lit aria-label="{name}: {money(score)}">
    <div class="score shadowed" class:negative={score < 0}>{money(score)}</div>
    <div class="name">{name}</div>
    <div class="base"></div>
  </div>
  {#if label}
    <div class="label">{label}</div>
  {/if}
</div>

<style>
  .wrap {
    display: grid;
    grid-template-rows: 1fr auto;
    justify-items: center;
    gap: 0.6cqh;
    height: 100%;
    transition: opacity 150ms ease;
  }

  .wrap.dimmed {
    opacity: 0.45;
  }

  .podium {
    display: grid;
    grid-template-rows: 46% 30% 24%;
    width: 15cqw;
    height: 100%;
    min-height: 0;
    filter: drop-shadow(0 0.4cqh 0.6cqh rgb(0 0 0 / 0.5));
    transition: filter 150ms ease;
  }

  .podium.lit {
    filter: drop-shadow(0 0 1.4cqh var(--gold))
      drop-shadow(0 0 0.5cqh var(--gold));
  }

  .score {
    display: grid;
    place-items: center;
    background: var(--jeopardy-navy);
    border: 0.35cqh solid #6b6b8f;
    border-bottom: none;
    font-size: 4.6cqh;
    letter-spacing: 0.05em;
  }

  .score.negative {
    color: var(--wrong);
  }

  .name {
    display: grid;
    place-items: center;
    padding-inline: 0.5cqw;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    background: linear-gradient(#1b1b1b, #3a3a3a);
    border-inline: 0.35cqh solid #6b6b8f;
    color: var(--white);
    font-family: var(--clue);
    font-size: 2.4cqh;
  }

  .base {
    background: linear-gradient(#8a6a2a, var(--gold-deep) 40%, #8a6a2a);
    clip-path: polygon(6% 0, 94% 0, 100% 100%, 0 100%);
  }

  .label {
    font-family: var(--clue);
    font-size: 2cqh;
    opacity: 0.85;
  }
</style>
