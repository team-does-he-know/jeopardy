<script lang="ts">
  import { money } from './format.ts';

  let { name, score }: { name: string; score: number } = $props();
</script>

<!-- Faux abstract podium representing the player. -->
<div class="podium" aria-label="{name}: {money(score)}">
  <div class="score shadowed" class:negative={score < 0}>{money(score)}</div>
  <div class="name">{name}</div>
  <div class="base"></div>
</div>

<style>
  .podium {
    display: grid;
    grid-template-rows: 46% 30% 24%;
    width: 15cqw;
    height: 100%;
    filter: drop-shadow(0 0.4cqh 0.6cqh rgb(0 0 0 / 0.5));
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
</style>
