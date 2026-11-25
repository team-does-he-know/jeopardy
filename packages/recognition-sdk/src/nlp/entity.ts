import nlp from "compromise";

const TOKEN_EXCLUSIONS = "!#Pronoun && !#Possessive";

const NOUN_TOKEN = `(#Noun && ${TOKEN_EXCLUSIONS})`;

const PROPER_NOUN_TOKEN = `(#ProperNoun && ${TOKEN_EXCLUSIONS})`;

const ENTITY_PATTERNS = [
  // Prefer proper/hyphenated nouns after a copula ("my name is Nova", "I'm Jean-Luc")
  // before falling back to common-noun jokes ("I'm a robot, my name is Nova").
  `#Copula #Determiner? [<entity>${PROPER_NOUN_TOKEN}+]`,
  `#Copula #Determiner? [<entity>#Hyphenated+]`,

  // Dictionary people names before generic copula nouns ("I'm a guy named Hunter").
  "[<entity>#Person+]",

  // Common-noun predicates ("I'm a hunter and I want to play Jeopardy") before
  // standalone proper nouns ("Jeopardy") or object nouns after verbs ("call me oz").
  `#Copula #Determiner? [<entity>${NOUN_TOKEN}+]`,
  "[<entity>#Hyphenated+]",
  `[<entity>${PROPER_NOUN_TOKEN}+]`,
  `#Verb #Pronoun #Determiner? [<entity>${NOUN_TOKEN}+]`,
] as const;

export function extractEntityName(text: string): string {
  if (!text.trim()) {
    return "";
  }

  const parsed = nlp(text);

  for (const pattern of ENTITY_PATTERNS) {
    const match = parsed.match(pattern, "entity").first().out("text").trim();

    if (match) {
      return match;
    }
  }

  return "";
}
