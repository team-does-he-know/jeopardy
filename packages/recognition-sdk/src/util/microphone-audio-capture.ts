/// <reference types="vite/client" />

import type { Event, EventCallback } from "@jeopardy/util";
import { makeEvent } from "@jeopardy/util";

import microphoneAudioCaptureWorkletURL from "./microphone-audio-capture.worklet.ts?worker&url";

const CAPTURE_WORKLET_PROCESSOR_NAME = "microphone-audio-capture-processor";

const DEFAULT_SAMPLE_RATE = 16000;

function resampleSamples(
  input: Float32Array,
  inputSampleRate: number,
  targetSampleRate: number,
): Float32Array {
  if (inputSampleRate === targetSampleRate) {
    return input;
  }

  const ratio = inputSampleRate / targetSampleRate;
  const output = new Float32Array(Math.floor(input.length / ratio));

  for (let outputIndex = 0; outputIndex < output.length; outputIndex++) {
    const position = outputIndex * ratio;
    const sourceIndex = Math.floor(position);
    const current = input[sourceIndex] ?? 0;

    output[outputIndex] =
      current +
      ((input[sourceIndex + 1] ?? current) - current) *
        (position - sourceIndex);
  }

  return output;
}

export type MicrophoneAudioChunkCallback = EventCallback<Float32Array>;

export interface MicrophoneAudioCaptureOptions {
  readonly sampleRate?: number;
}

export interface MicrophoneAudioCapture {
  readonly EVENT_CHUNK: Event<Float32Array>;

  [Symbol.asyncDispose](): Promise<void>;

  initialize(): Promise<void>;
}

export function makeMicrophoneAudioCapture(
  options: MicrophoneAudioCaptureOptions = {},
): MicrophoneAudioCapture {
  const { sampleRate = DEFAULT_SAMPLE_RATE } = options;

  const EVENT_CHUNK = makeEvent<Float32Array>();

  let audioContext: AudioContext | null = null;
  let mediaStream: MediaStream | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  let workletNode: AudioWorkletNode | null = null;

  function handleWorkletMessage(
    event: MessageEvent<Float32Array>,
    inputSampleRate: number,
  ): void {
    const resampled = resampleSamples(event.data, inputSampleRate, sampleRate);

    if (resampled.length === 0) {
      return;
    }

    EVENT_CHUNK.dispatch(resampled);
  }

  return {
    EVENT_CHUNK,

    async [Symbol.asyncDispose]() {
      const _audioContext = audioContext;
      const _mediaStream = mediaStream;
      const _sourceNode = sourceNode;
      const _workletNode = workletNode;

      audioContext = null;
      mediaStream = null;
      sourceNode = null;
      workletNode = null;

      if (_workletNode) {
        _workletNode.port.onmessage = null;
        _workletNode.disconnect();
      }

      _sourceNode?.disconnect();
      _mediaStream?.getTracks().forEach((track) => track.stop());

      if (_audioContext && _audioContext.state !== "closed") {
        await _audioContext.close();
      }
    },

    async initialize() {
      if (audioContext) {
        throw new Error(
          "bad dispatch to 'MicrophoneAudioCapture.initialize' (capture is already initialized)",
        );
      }

      try {
        audioContext = new AudioContext();

        if (!audioContext.audioWorklet) {
          throw new Error(
            "bad dispatch to 'MicrophoneAudioCapture.initialize' (AudioWorklet is not supported in this browser)",
          );
        }

        if (audioContext.state === "suspended") {
          await audioContext.resume();
        }

        mediaStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });

        await audioContext.audioWorklet.addModule(
          microphoneAudioCaptureWorkletURL,
        );

        sourceNode = audioContext.createMediaStreamSource(mediaStream);

        const inputSampleRate = audioContext.sampleRate;

        workletNode = new AudioWorkletNode(
          audioContext,
          CAPTURE_WORKLET_PROCESSOR_NAME,
        );

        workletNode.port.onmessage = (event) =>
          handleWorkletMessage(event, inputSampleRate);

        sourceNode.connect(workletNode);
        workletNode.connect(audioContext.destination);
      } catch (error) {
        await this[Symbol.asyncDispose]();

        throw error;
      }
    },
  };
}
