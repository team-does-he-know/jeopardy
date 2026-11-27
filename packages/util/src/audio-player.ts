import type { Event, EventCallback } from "./event";
import { makeEvent } from "./event";
import type { ResourceLoader } from "./resource-loader";

const DEFAULT_VOLUME = 1;

const MIN_RAMP_GAIN = 0.0001;

interface ActivePlayback {
  readonly bufferDuration: number;

  readonly offset: number;

  readonly source: AudioBufferSourceNode;

  readonly startedAt: number;
}

interface AudioRuntime {
  readonly audioContext: AudioContext;

  readonly masterGain: GainNode;
}

interface AudioTrackOptions {
  readonly loop?: boolean;

  readonly resource: string;

  readonly volume?: number;

  decodeAudio(resource: string): Promise<AudioBuffer>;

  ensureAudioRuntime(): AudioRuntime;
}

export type AudioPlaybackCallback = EventCallback<AudioPlaybackEvent>;

export interface AudioPlaybackEvent {
  readonly resource: string;
}

export interface AudioPlayerOptions {
  readonly resourceLoader: ResourceLoader;

  readonly volume?: number;
}

export interface AudioPlayer {
  readonly EVENT_PAUSE: Event<AudioPlaybackEvent>;

  readonly EVENT_PLAY: Event<AudioPlaybackEvent>;

  readonly EVENT_STOP: Event<AudioPlaybackEvent>;

  readonly volume: number;

  [Symbol.asyncDispose](): Promise<void>;

  setVolume(volume: number, fadeDurationMilliseconds?: number): void;

  stopAll(): void;

  track(
    resource: string,
    options?: Omit<
      AudioTrackOptions,
      "decodeAudio" | "ensureAudioRuntime" | "resource"
    >,
  ): AudioTrack;
}

export interface AudioTrack {
  readonly EVENT_PAUSE: Event<AudioPlaybackEvent>;

  readonly EVENT_PLAY: Event<AudioPlaybackEvent>;

  readonly EVENT_STOP: Event<AudioPlaybackEvent>;

  readonly durationMilliseconds: number | null;

  readonly isPaused: boolean;

  readonly isPlaying: boolean;

  readonly loop: boolean;

  readonly resource: string;

  readonly volume: number;

  [Symbol.dispose](): void;

  pause(): void;

  play(): Promise<void>;

  setVolume(volume: number, fadeDurationMilliseconds?: number): void;

  stop(fadeDurationMilliseconds?: number): void;
}

function applyGain(
  gainNode: GainNode,
  targetVolume: number,
  fadeDurationMilliseconds: number,
): number {
  const { gain } = gainNode;
  const currentVolume = gain.value;
  const now = gainNode.context.currentTime;

  gain.cancelScheduledValues(now);

  if (fadeDurationMilliseconds > 0) {
    const endTime = now + fadeDurationMilliseconds / 1000;

    gain.setValueAtTime(Math.max(currentVolume, MIN_RAMP_GAIN), now);
    gain.exponentialRampToValueAtTime(
      Math.max(targetVolume, MIN_RAMP_GAIN),
      endTime,
    );

    if (targetVolume <= 0) {
      gain.setValueAtTime(0, endTime);
    }

    return endTime;
  }

  gain.setValueAtTime(targetVolume, now);

  return now;
}

function stopSource(source: AudioBufferSourceNode | null): void {
  if (!source) {
    return;
  }

  source.onended = null;

  try {
    source.stop();
  } catch {
    // Source may already have ended before cleanup ran.
  }

  source.disconnect();
}

function makeAudioTrack(options: AudioTrackOptions): AudioTrack {
  const {
    decodeAudio,
    ensureAudioRuntime,
    loop = false,
    resource,
    volume: initialVolume = DEFAULT_VOLUME,
  } = options;

  const EVENT_PAUSE = makeEvent<AudioPlaybackEvent>();
  const EVENT_PLAY = makeEvent<AudioPlaybackEvent>();
  const EVENT_STOP = makeEvent<AudioPlaybackEvent>();

  let active: ActivePlayback | null = null;
  let disposed = false;
  let durationMilliseconds: number | null = null;
  let generation = 0;
  let isStopping = false;
  let pausedOffset: number | null = null;
  let trackGain: GainNode | null = null;
  let trackVolume = initialVolume;

  function resetPlayback(): void {
    stopSource(active?.source ?? null);

    active = null;
    isStopping = false;
    pausedOffset = null;
  }

  return {
    EVENT_PAUSE,
    EVENT_PLAY,
    EVENT_STOP,

    loop,
    resource,

    get durationMilliseconds(): number | null {
      return durationMilliseconds;
    },

    get isPaused(): boolean {
      return pausedOffset !== null;
    },

    get isPlaying(): boolean {
      return active !== null;
    },

    get volume(): number {
      return trackVolume;
    },

    [Symbol.dispose]() {
      disposed = true;

      this.stop();

      if (trackGain) {
        trackGain.disconnect();
        trackGain = null;
      }
    },

    pause() {
      generation += 1;

      if (!active || isStopping) {
        return;
      }

      const position =
        active.offset + (active.source.context.currentTime - active.startedAt);

      pausedOffset =
        loop && active.bufferDuration > 0
          ? position % active.bufferDuration
          : position;

      stopSource(active.source);
      active = null;

      EVENT_PAUSE.dispatch({ resource });
    },

    async play() {
      if (disposed) {
        return;
      }

      if (active) {
        if (loop && !isStopping) {
          return;
        }

        resetPlayback();
      }

      const playGeneration = ++generation;
      const runtime = ensureAudioRuntime();

      if (runtime.audioContext.state === "suspended") {
        await runtime.audioContext.resume();
      }

      const buffer = await decodeAudio(resource);

      durationMilliseconds = buffer.duration * 1000;

      if (disposed || playGeneration !== generation) {
        return;
      }

      if (!trackGain) {
        trackGain = runtime.audioContext.createGain();

        trackGain.connect(runtime.masterGain);
      }

      applyGain(trackGain, trackVolume, 0);

      const offset =
        pausedOffset !== null && pausedOffset < buffer.duration
          ? pausedOffset
          : 0;

      pausedOffset = null;

      const source = runtime.audioContext.createBufferSource();

      source.buffer = buffer;
      source.loop = loop;

      source.connect(trackGain);

      source.onended = () => {
        if (active?.source !== source) {
          return;
        }

        resetPlayback();

        EVENT_STOP.dispatch({ resource });
      };

      active = {
        bufferDuration: buffer.duration,
        offset,
        source,
        startedAt: runtime.audioContext.currentTime,
      };

      source.start(0, offset);

      EVENT_PLAY.dispatch({ resource });
    },

    setVolume(volume, fadeDurationMilliseconds = 0) {
      trackVolume = volume;

      if (trackGain && !isStopping) {
        applyGain(trackGain, volume, fadeDurationMilliseconds);
      }
    },

    stop(fadeDurationMilliseconds = 0) {
      generation += 1;

      if (!active && pausedOffset === null) {
        return;
      }

      if (fadeDurationMilliseconds > 0 && active && trackGain) {
        if (isStopping) {
          return;
        }

        isStopping = true;

        const stopAt = applyGain(trackGain, 0, fadeDurationMilliseconds);

        try {
          active.source.stop(stopAt);

          return;
        } catch {
          // Fall through to immediate cleanup if the source already ended.
        }
      }

      resetPlayback();

      EVENT_STOP.dispatch({ resource });
    },
  };
}

export function makeAudioPlayer(options: AudioPlayerOptions): AudioPlayer {
  const { resourceLoader, volume: initialMasterVolume = DEFAULT_VOLUME } =
    options;

  const EVENT_PAUSE = makeEvent<AudioPlaybackEvent>();
  const EVENT_PLAY = makeEvent<AudioPlaybackEvent>();
  const EVENT_STOP = makeEvent<AudioPlaybackEvent>();

  const buffers = new Map<string, Promise<AudioBuffer>>();
  const tracks = new Set<AudioTrack>();

  let audioRuntime: AudioRuntime | null = null;
  let masterVolume = initialMasterVolume;

  function decodeAudio(resource: string): Promise<AudioBuffer> {
    const cached = buffers.get(resource);

    if (cached) {
      return cached;
    }

    const promise = loadBuffer(resource).catch((error) => {
      if (buffers.get(resource) === promise) {
        buffers.delete(resource);
      }

      throw error;
    });

    buffers.set(resource, promise);

    return promise;
  }

  function ensureAudioRuntime(): AudioRuntime {
    if (audioRuntime) {
      return audioRuntime;
    }

    const audioContext = new AudioContext();
    const masterGain = audioContext.createGain();

    masterGain.gain.value = masterVolume;
    masterGain.connect(audioContext.destination);

    audioRuntime = { audioContext, masterGain };
    return audioRuntime;
  }

  async function loadBuffer(resource: string): Promise<AudioBuffer> {
    const bytes = await resourceLoader.load(resource);
    const { audioContext } = ensureAudioRuntime();

    // Copy bytes because decodeAudioData detaches the underlying ArrayBuffer.
    return audioContext.decodeAudioData(bytes.slice().buffer);
  }

  return {
    EVENT_PAUSE,
    EVENT_PLAY,
    EVENT_STOP,

    get volume(): number {
      return masterVolume;
    },

    async [Symbol.asyncDispose]() {
      for (const trackHandle of tracks) {
        trackHandle[Symbol.dispose]();
      }

      tracks.clear();
      buffers.clear();

      const runtime = audioRuntime;
      audioRuntime = null;

      if (runtime) {
        runtime.masterGain.disconnect();

        if (runtime.audioContext.state !== "closed") {
          await runtime.audioContext.close();
        }
      }
    },

    setVolume(volume, fadeDurationMilliseconds = 0) {
      masterVolume = volume;

      if (audioRuntime) {
        applyGain(audioRuntime.masterGain, volume, fadeDurationMilliseconds);
      }
    },

    stopAll() {
      for (const trackHandle of tracks) {
        trackHandle.stop();
      }
    },

    track(resource, trackOptions) {
      const handle = makeAudioTrack({
        ...trackOptions,
        decodeAudio,
        ensureAudioRuntime,
        resource,
      });

      handle.EVENT_PAUSE.subscribe(EVENT_PAUSE.dispatch);
      handle.EVENT_PLAY.subscribe(EVENT_PLAY.dispatch);
      handle.EVENT_STOP.subscribe(EVENT_STOP.dispatch);

      tracks.add(handle);

      return handle;
    },
  };
}
