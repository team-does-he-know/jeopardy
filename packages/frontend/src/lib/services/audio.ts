import { getCSSDuration, makeAudioPlayer } from "@jeopardy/util";

import {
  AUDIO_DUCK_VOLUME,
  AUDIO_MASTER_VOLUME,
  AUDIO_RESOURCES,
} from "#lib/config.ts";

import { resourceLoader } from "#lib/services/resources.ts";
import { voiceTracker } from "#lib/services/voice-tracker.ts";

export const audioPlayer = makeAudioPlayer({
  resourceLoader,
  volume: AUDIO_MASTER_VOLUME,
});

export const audio = {
  answerCorrect: audioPlayer.track(AUDIO_RESOURCES.answerCorrect),

  answerIncorrect: audioPlayer.track(AUDIO_RESOURCES.answerIncorrect),

  boardFill: audioPlayer.track(AUDIO_RESOURCES.boardFill),

  commercialSting: audioPlayer.track(AUDIO_RESOURCES.commercialSting),

  dailyDouble: audioPlayer.track(AUDIO_RESOURCES.dailyDouble),

  playerJoin: audioPlayer.track(AUDIO_RESOURCES.playerJoin),

  playerLeave: audioPlayer.track(AUDIO_RESOURCES.playerLeave),

  theme: audioPlayer.track(AUDIO_RESOURCES.theme, { loop: true }),

  thinking: audioPlayer.track(AUDIO_RESOURCES.thinking),

  thinkingFinalJeopardy: audioPlayer.track(
    AUDIO_RESOURCES.thinkingFinalJeopardy,
  ),

  timesUp: audioPlayer.track(AUDIO_RESOURCES.timesUp),

  welcomeDimitri: audioPlayer.track(AUDIO_RESOURCES.welcomeDimitri),

  welcomeHunter: audioPlayer.track(AUDIO_RESOURCES.welcomeHunter),

  welcomeOz: audioPlayer.track(AUDIO_RESOURCES.welcomeOz),
} as const;

voiceTracker.EVENT_SPEECH_START.subscribe(() => {
  audioPlayer.setVolume(
    AUDIO_MASTER_VOLUME * AUDIO_DUCK_VOLUME,
    getCSSDuration("--duration-gentle-1"),
  );
});

voiceTracker.EVENT_SPEECH_END.subscribe(() => {
  audioPlayer.setVolume(
    AUDIO_MASTER_VOLUME,
    getCSSDuration("--duration-slow-1"),
  );
});
