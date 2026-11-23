function normalizeSamples(samples: Float32Array): Float32Array | null {
  let peak = 0;

  for (const value of samples) {
    if (!Number.isFinite(value)) {
      return null;
    }

    const absoluteValue = Math.abs(value);

    if (absoluteValue > peak) {
      peak = absoluteValue;
    }
  }

  if (peak === 0) {
    return null;
  }

  if (peak > 1) {
    for (let index = 0; index < samples.length; index++) {
      samples[index] /= peak;
    }
  }

  return samples;
}

export interface AudioRingBufferOptions {
  readonly retentionSeconds: number;

  readonly sampleRate: number;
}

export interface AudioRingBuffer {
  clear(): void;

  push(chunk: Float32Array): void;

  slice(startSeconds: number, durationSeconds: number): Float32Array | null;
}

export function makeAudioRingBuffer(
  options: AudioRingBufferOptions,
): AudioRingBuffer {
  const { retentionSeconds, sampleRate } = options;

  const maximumRetainedSamples = retentionSeconds * sampleRate;

  let chunks: Float32Array[] = [];
  let bufferStartSample = 0;
  let totalSamples = 0;

  return {
    clear() {
      chunks = [];
      bufferStartSample = 0;
      totalSamples = 0;
    },

    push(chunk) {
      chunks.push(chunk);
      totalSamples += chunk.length;

      while (
        chunks.length > 1 &&
        totalSamples - bufferStartSample - chunks[0].length >=
          maximumRetainedSamples
      ) {
        bufferStartSample += chunks[0].length;
        chunks.shift();
      }
    },

    slice(startSeconds, durationSeconds) {
      const startSample = Math.max(
        bufferStartSample,
        Math.floor(startSeconds * sampleRate),
      );

      const endSample = Math.min(
        totalSamples,
        Math.ceil((startSeconds + durationSeconds) * sampleRate),
      );

      if (endSample <= startSample) {
        return null;
      }

      const output = new Float32Array(endSample - startSample);

      let chunkStart = bufferStartSample;
      let outputOffset = 0;

      for (const chunk of chunks) {
        const chunkEnd = chunkStart + chunk.length;

        if (chunkEnd > startSample) {
          const copyStart = Math.max(0, startSample - chunkStart);
          const copyEnd = Math.min(chunk.length, endSample - chunkStart);

          output.set(chunk.subarray(copyStart, copyEnd), outputOffset);
          outputOffset += copyEnd - copyStart;
        }

        chunkStart = chunkEnd;

        if (chunkStart >= endSample) {
          break;
        }
      }

      return normalizeSamples(output);
    },
  };
}
