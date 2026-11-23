/// <reference types="audioworklet" />

const CAPTURE_WORKLET_PROCESSOR_NAME = "microphone-audio-capture-processor";

function downmixChannels(channels: readonly Float32Array[]): Float32Array {
  if (channels.length === 1) {
    return new Float32Array(channels[0]);
  }

  const length = channels[0].length;
  const output = new Float32Array(length);

  for (const channel of channels) {
    for (let sampleIndex = 0; sampleIndex < length; sampleIndex++) {
      output[sampleIndex] += channel[sampleIndex];
    }
  }

  for (let sampleIndex = 0; sampleIndex < length; sampleIndex++) {
    output[sampleIndex] /= channels.length;
  }

  return output;
}

class MicrophoneAudioCaptureProcessor extends AudioWorkletProcessor {
  process(inputs: Float32Array[][]): boolean {
    const input = inputs[0];

    if (!input?.length) {
      return true;
    }

    const samples = downmixChannels(input);

    this.port.postMessage(samples, [samples.buffer]);
    return true;
  }
}

registerProcessor(
  CAPTURE_WORKLET_PROCESSOR_NAME,
  MicrophoneAudioCaptureProcessor,
);
