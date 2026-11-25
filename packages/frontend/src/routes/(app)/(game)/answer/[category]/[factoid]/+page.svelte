<script lang="ts">
  import type { PageProps } from "./$types";

  import { onMount, tick } from "svelte";
  import { goto } from "$app/navigation";

  import { ANSWER_TIME_MS, BUZZ_KEYS, BUZZ_WINDOW_MS } from "#lib/config.ts";

  import { fitText } from "#lib/actions/fit-text.ts";

  import { paths } from "#lib/game/paths.ts";
  import { activeClue } from "#lib/game/clue.svelte.ts";
  import { gameSession } from "#lib/game/session.ts";

  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

  import { money } from "#lib/util/format.ts";

  let { params }: PageProps = $props();

  const category = $derived(Number(params.category));
  const factoid = $derived(Number(params.factoid));
  const clue = $derived(activeClue.current);
  const phase = $derived(jeopardyEngine.state?.phase ?? null);
  const active = $derived(jeopardyEngine.state?.activeClue ?? null);
  const answeringId = $derived(active?.answeringPlayerId ?? null);
  const feedback = $derived(activeClue.attempts.at(-1) ?? null);
  const currentPlayers = $derived(jeopardyEngine.state?.players ?? []);

  let ready = $state(false);
  let leaving = false;
  let response = $state("");
  let input = $state<HTMLInputElement | null>(null);

  onMount(() => {
    activeClue.openBuzzers(); // opens the buzzers (no-op if already open)
    ready = true;
  });

  // Timers: a buzz window while buzzers are open, an answer clock once someone buzzes.
  $effect(() => {
    if (!ready || activeClue.judging) return;
    if (phase === "buzzersOpen") {
      const t = setTimeout(activeClue.timeExpired, BUZZ_WINDOW_MS);
      return () => clearTimeout(t);
    }
    if (phase === "answering") {
      const t = setTimeout(activeClue.timeExpired, ANSWER_TIME_MS);
      return () => clearTimeout(t);
    }
  });

  // Clue finished (someone was right, both were wrong, or time ran out) -> Question screen.
  $effect(() => {
    if (!ready || leaving || !activeClue.current) return;
    if (
      phase !== "buzzersOpen" &&
      phase !== "answering" &&
      phase !== "reading"
    ) {
      leaving = true;
      goto(paths.question(category, factoid));
    }
  });

  // Put the cursor in the answer box for whoever buzzed in.
  $effect(() => {
    if (answeringId) {
      response = "";
      tick().then(() => input?.focus());
    }
  });

  function onKey(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement || e.repeat) return;
    const i = BUZZ_KEYS.indexOf(
      e.key.toLowerCase() as (typeof BUZZ_KEYS)[number],
    );
    if (i < 0) return;
    const id = currentPlayers[i]?.id;
    if (id && activeClue.canBuzz(id)) {
      e.preventDefault(); // don't type the buzz key into the answer box
      activeClue.buzz(id);
    }
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!answeringId || !response.trim() || activeClue.judging) return;
    await activeClue.submitAnswer(answeringId, response.trim());
  }
</script>

<svelte:window onkeydown={onKey} />

<!-- Answer Display Screen -->
<section class="screen">
  {#if clue}
    <div class="clue shadowed">
      <span use:fitText={{ max: 9, min: 3, step: 0.5, unit: "cqh" }}>
        {clue.clue}
      </span>
    </div>
  {/if}
</section>

<style>
  .screen {
    height: 100%;
    display: grid;
    padding: 5cqh 7cqw 16.5cqh;
  }

  .clue {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    min-height: 0;
    overflow: hidden;
    text-align: center;
    text-transform: uppercase;
    line-height: 1.3;
    font-family: var(--clue);
    font-weight: 700;
    color: var(--white);
    text-shadow: 0.08em 0.08em 0 #000;
  }
</style>
