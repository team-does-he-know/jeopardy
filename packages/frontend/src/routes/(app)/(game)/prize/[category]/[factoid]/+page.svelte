<script lang="ts">
  import type { PageProps } from "./$types";

  import { onMount } from "svelte";
  import { goto } from "$app/navigation";

  import { PRIZE_INTERLUDE_MS } from "#lib/config.ts";

  import { activeClue } from "#lib/game/clue.svelte.ts";
  import { paths } from "#lib/game/paths.ts";

  import { money } from "#lib/util/format.ts";

  import CategoryPrizeBox from "#lib/components/CategoryPrizeBox.svelte";

  let { params }: PageProps = $props();

  const category = $derived(Number(params.category));
  const factoid = $derived(Number(params.factoid));

  const clue = $derived(activeClue.current);

  onMount(() => {
    // const timer = setTimeout(() => {
    // activeClue.openBuzzers();
    // goto(paths.answer(category, factoid));
    // }, PRIZE_INTERLUDE_MS);
    //
    // return () => clearTimeout(timer);
  });
</script>

<div class="prize-screen">
  {#if clue}
    <CategoryPrizeBox>{money(clue.value)}</CategoryPrizeBox>
  {/if}
</div>

<style>
  .prize-screen {
    display: grid;

    height: 100%;
  }
</style>
