<script lang="ts">
  import { onMount } from "svelte";

  import type {
    EnrollmentProgressEvent,
    UtteranceEvent,
    VoiceEnrollmentSession,
    VoicePrintIdentifier,
  } from "@jeopardy/recognition-sdk";

  import { makeRandomNumberGenerator } from "#lib/util/random.ts";
  import { voicePrintRegistry } from "#lib/services/voice-print-registry.ts";
  import { voiceTracker } from "#lib/services/voice-tracker.ts";
  import { downloadFile } from "#lib/util/download.ts";

  interface EnrollmentDirection {
    readonly instruction: string;

    readonly label: string;
  }

  const ENROLLMENT_DIRECTIONS: readonly EnrollmentDirection[] = [
    {
      label: "Calm & conversational",
      instruction:
        "Read in your relaxed, everyday speaking voice at a normal pace.",
    },
    {
      label: "Energetic & brisk",
      instruction:
        "Read a bit faster and with game-show energy, as if answering on the clock.",
    },
    {
      label: "Clear & emphatic",
      instruction:
        "Read slightly louder and clearly enunciated, as if projecting to a host.",
    },
  ];

  const ENROLLMENT_PASSAGES: readonly string[] = [
    "Dyer better kick himself for having tried to stop my westward trip. First the world's greatest mountains, and then this. If this last isn't the high spot of the expedition, I don't know what is.",
    "Concerning the bizarre smudges on the laboratory table, and on the jumble of roughly handled illustrated books scattered near it, we were much too bewildered to speculate. This formed the worst of the camp horror, but other things were equally perplexing.",
    "Existing biology would have to be wholly revised, for this thing was no product of any cell growth science knows about. There had been scarcely any mineral replacement, and despite an age of perhaps forty million years the internal organs were wholly intact.",
    "The irregular nature of the litter precluded any definite marks, but in the smoother places there were suggestions of the dragging of heavy objects. Once we thought there was a hint of parallel tracks, as if of runners.",
    "There followed a few spasmodic muscular motions, and then an audible breathing and visible motion of the chest. I looked at the closed eyelids, and thought I detected a quivering.",
    "I did not like those rumors of a fight which were floating about. After the clock had struck three the moon shone in my eyes, but I turned over without rising to pull down the shade.",
    "The experiment would be a landmark in our studies, and he had saved the new body for my return, so that both might share the spectacle in accustomed fashion. West told me how he had obtained the specimen.",
    "Those who found the body noted a trail of blood leading to the receiving tomb, where a small pool of red lay on the concrete just outside the gate. A fainter trail led away toward the woods, but it soon gave out.",
    "The muffled beat of tom toms was now faintly audible far, far ahead; and a curdling shriek came at infrequent intervals when the wind shifted. A reddish glare, too, seemed to filter through the pale undergrowth beyond endless avenues of forest night.",
    "All of these, however, bore out the notes in full. I have often wondered if all the objects of the professor's questioning felt as puzzled as did this fraction. It is well that no explanation shall ever reach them.",
    "Meanwhile no more must be told. There was a secret which even torture could not extract. Mankind was not absolutely alone among the conscious things of earth, for shapes came out of the dark to visit the faithful few.",
    "I have looked upon all that the universe has to hold of horror, and even the skies of spring and the flowers of summer must ever afterward be poison to me. But I do not think my life will be long.",
    "The change in the quality of the daylight increased, and the crowd gazed about the horizon in wonder. A purplish darkness, born of nothing more than a spectral deepening of the sky's blue, pressed down upon the rumbling hills.",
    "The downpour waxed in heaviness, and distant peals of thunder sounded from far horizons. Sheet lightning shimmered, and then a forked bolt flashed near at hand, as if descending into the accursed glen itself.",
    "Morning came dimly, and the night sounds ceased. It was a gray, bleak day, with now and then a drizzle of rain; and heavier and heavier clouds seemed to be piling themselves up beyond the hills to the northwest.",
    "The stench left quickly, but the vegetation never came right again. To this day there is something queer and unholy about the growths on and around that fearsome hill.",
    "So, too, as we sailed the next day away from Holland to our home, we thought we heard the faint distant baying of some gigantic hound in the background. But the autumn wind moaned sad and low, and we could not be sure.",
    "Whether we were mad, dreaming, or in our senses, we did not try to determine. We only realized, with the blackest of apprehensions, that the apparently disembodied chatter was beyond a doubt in the Dutch language.",
    "The next day I carefully wrapped the green jade amulet and sailed for Holland. What mercy I might gain by returning the thing to its silent, sleeping owner I knew not; but I felt that I must at least try any step conceivably logical.",
    "We were no vulgar ghouls, but worked only under certain conditions of mood, landscape, environment, weather, season, and moonlight. These pastimes were to us the most exquisite form of aesthetic expression, and we gave their details a fastidious technical care.",
    "For three days they climbed higher, higher, and higher toward the roof of the world; then they camped to wait for the clouding of the moon. For four nights no clouds came, and the moon shone down cold through the thin mournful mists around the silent pinnacle.",
    "Thick and majestic they sailed, slowly and deliberately onward; ranging themselves round the peak high above the watchers, and hiding the moon and the summit from view. For a long hour the watchers gazed, while the vapors swirled and the screen of clouds grew thicker and more restless.",
    "Sometimes when earth's gods are homesick they visit in the still night the peaks where once they dwelt, and weep softly as they try to play in the olden way on remembered slopes.",
    "And so they went up wildly over rocks and gulfs, slipping and stumbling, and sometimes awed at the vastness and horrible silence of bleak ice pinnacles and mute granite steeps.",
    "Others, guided by this manuscript if it shall ever be found, must unfold the mysteries at which I can only hint. I returned to the boat as my electric batteries grew feeble, resolved to explore the rock temple on the following day.",
    "This quieted the crew for the time, and we submerged unseen. The next afternoon a dense flock of sea birds appeared from the south, and the ocean began to heave ominously.",
    "Fortunately we had storage batteries still capable of long use, both for interior lighting and for the searchlight. We often cast a beam around the ship, but saw only dolphins, swimming parallel to our own drifting course.",
    "In the early evening we rose to the surface, and found the sea less heavy. The smoke of a battleship was on the northern horizon, but our distance and ability to submerge made us safe.",
    "An odd impulse caused me to climb upon the broad slab, extinguish my candle, and lie down within the vacant box. In the gray light of dawn I staggered from the vault and locked the chain of the door behind me.",
    "The vault to which I refer is of ancient granite, weathered and discolored by the mists and dampness of generations. Excavated back into the hillside, the structure is visible only at the entrance.",
    "The night of the first revelation was a sultry one. I must have fallen asleep from fatigue, for it was with a distinct sense of awakening that I heard the voices.",
    "With this throng I mingled, though I knew I belonged with the hosts rather than with the guests. Inside the hall were music, laughter, and wine on every hand.",
    "The hills rose scarlet and gold to the north of the little town, and the setting sun shone warmly and mystically on the crude new stone and plaster buildings of the dusty forum and the wooden walls of the circus some distance to the east.",
    "There was menace in this immunity. It was not like the very old folk to spare their victims at the Sabbath. It was too good to be normal, and the villagers were afraid.",
    "We began to march in the new dusk, with the thin silver sickle of a young moon trembling over the woods on our left. That which disquieted us most was the fact that the Sabbath was to be held at all.",
    "The sound grew louder as we entered a rising gap in the hills, steep wooded banks enclosing us narrowly on either side, and displaying curiously fantastic tree trunks in the light of our bobbing torches.",
    "By degrees my strength and flexibility returned, but my eyes beheld nothing. As I staggered to my feet I peered diligently in every direction, yet met only an ebony blackness as great as that I had known when blindfolded.",
    "The whole subject seemed so weird and alluring that we resolved to pay the pyramid plateau another visit at the earliest possible opportunity. For me this opportunity came much earlier than I expected.",
    "At any rate, I must be free. Let me stand up unbound, ungagged, and with eyes open to catch any glimmer of light which might come trickling from any source, and I could actually delight in the combat against evil and treacherous foes!",
    "My hands were tied behind my back, my knees bent to their fullest extent, and my wrists and ankles stoutly linked together with unyielding cords. A stifling gag was forced into my mouth, and a blindfold fastened tightly over my eyes.",
  ];

  const LIVE_LOG_LIMIT = 25;

  function* generateEnrollmentPassages(seed: number): Generator<string> {
    const generator = makeRandomNumberGenerator(seed);

    yield* generator.shuffleElements([...ENROLLMENT_PASSAGES]);
  }

  let disposed = false;
  let dumpInput: HTMLInputElement | null = null;

  let activeEnrollment = $state.raw<VoiceEnrollmentSession | null>(null);
  let enrollmentProgress = $state.raw<EnrollmentProgressEvent | null>(null);
  let enrolledIdentifiers = $state.raw<readonly VoicePrintIdentifier[]>(
    voicePrintRegistry.identifiers,
  );
  let liveLog = $state.raw<UtteranceEvent[]>([]);

  function refreshEnrolledIdentifiers(): void {
    enrolledIdentifiers = voicePrintRegistry.identifiers;
  }

  async function startEnrollment(): Promise<void> {
    if (activeEnrollment) {
      return;
    }

    let progressSubscription: Disposable | null = null;
    let session: VoiceEnrollmentSession | null = null;

    try {
      session = voiceTracker.startEnrollment({
        generatePassage: generateEnrollmentPassages,
        totalSteps: ENROLLMENT_DIRECTIONS.length,
      });

      activeEnrollment = session;
      enrollmentProgress = session.progress;

      progressSubscription = session.EVENT_PROGRESS.subscribe((progress) => {
        enrollmentProgress = progress;
      });

      await session.result;

      if (!disposed) {
        refreshEnrolledIdentifiers();
      }
    } catch (caughtError) {
      if (!disposed) {
        console.error("Failed to enroll speaker:", caughtError);
      }
    } finally {
      progressSubscription?.[Symbol.dispose]();
      await session?.[Symbol.asyncDispose]();

      if (activeEnrollment === session) {
        activeEnrollment = null;
        enrollmentProgress = null;
      }
    }
  }

  function removeVoicePrint(identifier: VoicePrintIdentifier): void {
    if (activeEnrollment) {
      return;
    }

    voicePrintRegistry.remove(identifier);
    refreshEnrolledIdentifiers();
  }

  function clearVoicePrints(): void {
    if (activeEnrollment) {
      return;
    }

    voicePrintRegistry.clear();
    refreshEnrolledIdentifiers();
  }

  function downloadVoicePrints(): void {
    if (activeEnrollment) {
      return;
    }

    const serialized = voicePrintRegistry.serialize();
    const blob = new Blob([JSON.stringify(serialized, null, 2)], {
      type: "application/json",
    });

    downloadFile(blob, "voice-print-registry.json");
  }

  async function replaceVoicePrints(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];

    input.value = "";

    if (!file || activeEnrollment) {
      return;
    }

    try {
      const serialized = JSON.parse(await file.text());

      if (disposed || activeEnrollment) {
        return;
      }

      voicePrintRegistry.deserialize(serialized);
      refreshEnrolledIdentifiers();
    } catch (caughtError) {
      if (!disposed) {
        console.error(
          "Failed to replace voiceprint registry from dump:",
          caughtError,
        );
      }
    }
  }

  onMount(() => {
    const utteranceSubscription = voiceTracker.EVENT_UTTERANCE.subscribe(
      (event) => {
        liveLog = [event, ...liveLog].slice(0, LIVE_LOG_LIMIT);
      },
    );

    return () => {
      disposed = true;

      utteranceSubscription[Symbol.dispose]();
      activeEnrollment?.[Symbol.asyncDispose]();
    };
  });
</script>

<div style="height: 100%; overflow-y: auto;">
  <h1>Speaker Identification Test</h1>

  <section>
    <h2>1. Enroll Speaker</h2>

    <div>
      {#if activeEnrollment}
        <button type="button" onclick={() => activeEnrollment?.skipPassage()}>
          Skip Passage
        </button>
        <button
          type="button"
          onclick={() => activeEnrollment?.[Symbol.asyncDispose]()}
        >
          Cancel
        </button>
      {:else}
        <button type="button" onclick={startEnrollment}>Start Enrollment</button
        >
      {/if}
    </div>

    {#if enrollmentProgress}
      {@const direction = ENROLLMENT_DIRECTIONS[enrollmentProgress.stepIndex]}
      <p>
        <strong
          >Reading {enrollmentProgress.stepIndex + 1} of {enrollmentProgress.totalSteps}{#if direction}{" "}({direction.label}){/if}:</strong
        >
        {#if direction}{direction.instruction}{/if}
        ({enrollmentProgress.wordCursor} / {enrollmentProgress.words.length} words)
      </p>
      <blockquote>
        <p>
          {#each enrollmentProgress.words as word, index (index)}
            {@const isRead = index < enrollmentProgress.wordCursor}
            {@const isCurrent = index === enrollmentProgress.wordCursor}

            {#if isRead}
              <span style="opacity: 0.35;">{word}</span>{" "}
            {:else if isCurrent}
              <u>{word}</u>{" "}
            {:else}
              {word}{" "}
            {/if}
          {/each}
        </p>
      </blockquote>
    {/if}

    <h3>Enrolled Voiceprints ({enrolledIdentifiers.length})</h3>
    <div>
      <button
        type="button"
        onclick={downloadVoicePrints}
        disabled={activeEnrollment !== null || enrolledIdentifiers.length === 0}
      >
        Download Dump to File System
      </button>
      <button
        type="button"
        onclick={() => dumpInput?.click()}
        disabled={activeEnrollment !== null}
      >
        Upload Dump from File System
      </button>
      <button
        type="button"
        onclick={clearVoicePrints}
        disabled={activeEnrollment !== null || enrolledIdentifiers.length === 0}
      >
        Clear All
      </button>
      <input
        bind:this={dumpInput}
        type="file"
        accept="application/json,.json"
        hidden
        onchange={replaceVoicePrints}
      />
    </div>
    {#if enrolledIdentifiers.length === 0}
      <p>No voiceprints enrolled yet.</p>
    {:else}
      <ul>
        {#each enrolledIdentifiers as identifier (identifier)}
          <li>
            <code>{identifier}</code>
            <button
              type="button"
              onclick={() => removeVoicePrint(identifier)}
              disabled={activeEnrollment !== null}
            >
              Remove
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section>
    <h2>2. Live Detections ({liveLog.length})</h2>

    <div>
      <button
        type="button"
        onclick={() => (liveLog = [])}
        disabled={liveLog.length === 0}
      >
        Clear Log
      </button>
    </div>

    {#if liveLog.length === 0}
      <p>No completed utterances yet.</p>
    {:else}
      <ul>
        {#each liveLog as entry, index (index)}
          <li>
            <strong>{entry.voicePrintIdentifier ?? "Unknown"}</strong>
            — "{entry.text}" ({entry.latencyMilliseconds} ms)
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>
