import { makeAudioPlayer } from "@jeopardy/util";

import { AUDIO_RESOURCES } from "#lib/config.ts";

import { resourceLoader } from "#lib/services/resources.ts";

export const audioPlayer = makeAudioPlayer({ resourceLoader });

export const audio = {
  answerCorrect: audioPlayer.track(AUDIO_RESOURCES.answerCorrect),

  answerIncorrect: audioPlayer.track(AUDIO_RESOURCES.answerIncorrect),

  boardFill: audioPlayer.track(AUDIO_RESOURCES.boardFill),

  commercialSting: audioPlayer.track(AUDIO_RESOURCES.commercialSting),

  dailyDouble: audioPlayer.track(AUDIO_RESOURCES.dailyDouble),

  theme: audioPlayer.track(AUDIO_RESOURCES.theme, { loop: true }),

  thinking: audioPlayer.track(AUDIO_RESOURCES.thinking),

  thinkingFinalJeopardy: audioPlayer.track(
    AUDIO_RESOURCES.thinkingFinalJeopardy,
  ),

  timesUp: audioPlayer.track(AUDIO_RESOURCES.timesUp),
} as const;
