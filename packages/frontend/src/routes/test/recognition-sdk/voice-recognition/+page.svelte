<script lang="ts">
  import { onMount } from "svelte";

  import {
    choice,
    makeTypeSafeClient,
    makeIntentQuery,
    makeResourceLoader,
    makeVoiceTracker,
  } from "@jeopardy/recognition-sdk";

  const client = makeTypeSafeClient("http://localhost:1234");

  const irisQuery = makeIntentQuery(
    choice("What is the speaker saying to Iris or someone similarly named?", {
      irisGreeted:
        "Friendly greeting: saying hi, hello, hey, welcome, or goodbye to Iris.",
      irisInsulted:
        "Hostile insult: being rude, mean, mocking, teasing, offensive, or cursing at Iris.",
      neither:
        "Neutral or other: a regular statement not directed at Iris, or neither nice nor mean.",
    }),
  );

  let message = $state<string>("");

  onMount(() => {
    const resourceLoader = makeResourceLoader({
      baseURL: "/models/medium-streaming-en/quantized_26_07_30",
    });

    const voiceTracker = makeVoiceTracker({ resourceLoader });

    const subscription = voiceTracker.EVENT_UTTERANCE.subscribe(
      async ({ text }) => {
        console.log({ text });
        const [irisChoice] = await client.systemOne(irisQuery(text));

        if (irisChoice.confidence >= 0.8) {
          const { irisGreeted, irisInsulted } = irisChoice.probabilities;

          if (irisGreeted >= 0.8) {
            message = "Awww! Hwerro Dimitri!";
          } else if (irisInsulted >= 0.8) {
            message = "Well fuck you, you punk ass bitch!";
          }
        }
      },
    );

    voiceTracker.initialize().then(() => {});

    return () => {
      subscription[Symbol.dispose]();
      voiceTracker[Symbol.asyncDispose]().then(() => {
        resourceLoader[Symbol.dispose]();
      });
    };
  });
</script>

<h1>{message}</h1>
