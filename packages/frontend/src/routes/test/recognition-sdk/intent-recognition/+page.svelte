<script lang="ts">
  import {
    choice,
    makeTypeSafeClient,
    makeIntentQuery,
    noul,
  } from "@jeopardy/recognition-sdk";

  const client = makeTypeSafeClient("http://localhost:1234");

  const makeCategoryQuery = <TCategory extends string>(
    categories: Record<TCategory, string>,
  ) =>
    makeIntentQuery(
      choice(
        "Which board category is the speaker requesting? Ignore capitalization and punctuation.",
        {
          ...categories,
          none: "No matching category selected",
        },
      ),
      choice(
        "Which clue dollar amount is the speaker requesting? Ignore dollar signs, 'for', 'please', and currency words (dollars, bucks).",
        {
          "200": "200, two hundred, or $200",
          "400": "400, four hundred, or $400",
          "600": "600, six hundred, or $600",
          "800": "800, eight hundred, or $800",
          "1000": "1000, one thousand, ten hundred, or $1000",
          none: "No prize amount mentioned",
        },
      ),
    );

  const makeAnswerQuery = (controlQuestion: string) =>
    makeIntentQuery(
      choice(
        `Does the input ask "${controlQuestion}" with a matching question word (who/what/where)? Ignore capitalization, punctuation.`,
        {
          correct: `Asks "${controlQuestion}" or an equivalent question with any verb tense or connectives (is/was/are/were, a/the)`,
          incorrect:
            "Wrong entity, not a question, or wrong question word (like 'what' for a person)",
        },
      ),
    );

  const startScreenQuery = makeIntentQuery(
    noul("Is the speaker stating their name or introducing themselves?"),
    choice(
      "Is the speaker giving a command to start that includes the word 'Jeopardy'?",
      {
        start_jeopardy: "A command to start playing that includes 'Jeopardy'",
        chatter: "Casual talk or a start command missing 'Jeopardy'",
        none: "Unrelated speech",
      },
    ),
  );

  const categoryQuery = makeCategoryQuery({
    world_history: "World History",
    science: "Science & Nature",
    pop_culture: "Pop Culture",
    literature: "Literature",
    geography: "Geography",
    sports: "Sports",
  });

  const answerQuery = makeAnswerQuery("Who was Shirley Temple?");

  type Mode = "start" | "category" | "answer";

  let activeMode = $state<Mode>("start");
  let ret = $state(null);

  function getQueryForMode(mode: Mode, value: string) {
    switch (mode) {
      case "start":
        return startScreenQuery(value);
      case "category":
        return categoryQuery(value);
      case "answer":
        return answerQuery(value);
    }
  }

  async function handleKeyDown(event: KeyboardEvent): Promise<void> {
    if (event.key !== "Enter") {
      return;
    }

    event.preventDefault();

    const { value } = event.target as HTMLInputElement;
    const query = getQueryForMode(activeMode, value);

    ret = await client.systemOne(query);
  }
</script>

<div>
  <button
    disabled={activeMode === "start"}
    onclick={() => (activeMode = "start")}
  >
    Start Screen
  </button>

  <button
    disabled={activeMode === "category"}
    onclick={() => (activeMode = "category")}
  >
    Category Screen
  </button>

  <button
    disabled={activeMode === "answer"}
    onclick={() => (activeMode = "answer")}
  >
    Answer Screen
  </button>
</div>

<h1>Hello World!</h1>

<input type="text" onkeydown={handleKeyDown} size="64" />

<br />

<textarea cols="64" rows="32" readonly>{JSON.stringify(ret, null, 4)}</textarea>
