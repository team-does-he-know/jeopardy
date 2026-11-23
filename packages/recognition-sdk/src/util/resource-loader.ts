import type { Event, EventCallback } from "./event";
import { makeEvent } from "./event";

function concatByteChunks(
  byteChunks: readonly Uint8Array[],
  totalBytes: number,
): Uint8Array {
  const bytes = new Uint8Array(totalBytes);

  let offset = 0;

  for (const chunk of byteChunks) {
    bytes.set(chunk, offset);

    offset += chunk.byteLength;
  }

  return bytes;
}

async function readResponseBytes(
  response: Response,
  onProgress: (loadedBytes: number) => void,
): Promise<Uint8Array> {
  if (!response.body) {
    return new Uint8Array(await response.arrayBuffer());
  }

  const byteChunks: Uint8Array[] = [];
  const reader = response.body.getReader();

  let loadedBytes = 0;

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    byteChunks.push(value);
    loadedBytes += value.byteLength;

    onProgress(loadedBytes);
  }

  return concatByteChunks(byteChunks, loadedBytes);
}

export type ResourceProgressCallback = EventCallback<ResourceProgressEvent>;

export interface ResourceProgressEvent {
  readonly resource: string;

  readonly loadedBytes: number;

  readonly totalBytes: number | null;

  readonly completedCount: number;

  readonly totalCount: number;
}

export interface ResourceLoaderOptions {
  readonly baseURL: string;
}

export interface ResourceLoader {
  readonly EVENT_PROGRESS: Event<ResourceProgressEvent>;

  [Symbol.dispose](): void;

  clear(): void;

  load(resource: string): Promise<Uint8Array>;

  preload(resource: string): Promise<void>;

  unload(resource: string): boolean;
}

export function makeResourceLoader(
  options: ResourceLoaderOptions,
): ResourceLoader {
  const { baseURL } = options;

  const EVENT_PROGRESS = makeEvent<ResourceProgressEvent>();

  const cache = new Map<string, Uint8Array>();
  const pending = new Map<string, Promise<Uint8Array>>();

  let disposed = false;

  async function fetchResource(
    resource: string,
    isCurrent: () => boolean,
  ): Promise<Uint8Array> {
    const response = await fetch(`${baseURL}/${resource}`);

    if (!response.ok) {
      throw new Error(
        `bad dispatch to 'fetchResource' (received status '${response.status}')\n ${response.statusText}`,
      );
    }

    const contentLength = response.headers.get("content-length");
    const totalBytes = contentLength ? parseInt(contentLength, 10) : null;

    const bytes = await readResponseBytes(response, (loadedBytes) => {
      if (!isCurrent()) {
        return;
      }

      EVENT_PROGRESS.dispatch({
        loadedBytes,
        resource,
        totalBytes,
        completedCount: cache.size,
        totalCount: cache.size + pending.size,
      });
    });

    if (isCurrent()) {
      pending.delete(resource);
      cache.set(resource, bytes);

      EVENT_PROGRESS.dispatch({
        resource,
        completedCount: cache.size,
        loadedBytes: bytes.byteLength,
        totalBytes: totalBytes ?? bytes.byteLength,
        totalCount: cache.size + pending.size,
      });
    }

    return bytes;
  }

  return {
    EVENT_PROGRESS,

    [Symbol.dispose]() {
      if (disposed) {
        return;
      }

      this.clear();
      disposed = true;
    },

    clear() {
      if (disposed) {
        throw new Error(
          "bad dispatch to 'ResourceLoader.clear' (loader is disposed)",
        );
      }

      pending.clear();
      cache.clear();
    },

    async load(resource) {
      if (disposed) {
        throw new Error(
          "bad dispatch to 'ResourceLoader.load' (loader is disposed)",
        );
      }

      const cached = cache.get(resource);

      if (cached) {
        return cached;
      }

      const isInFlight = pending.get(resource);

      if (isInFlight) {
        return isInFlight;
      }

      let promise!: Promise<Uint8Array>;

      promise = fetchResource(
        resource,
        () => pending.get(resource) === promise,
      ).finally(() => {
        if (pending.get(resource) === promise) {
          pending.delete(resource);
        }
      });

      pending.set(resource, promise);
      return promise;
    },

    async preload(resource) {
      await this.load(resource);
    },

    unload(resource) {
      if (disposed) {
        throw new Error(
          "bad dispatch to 'ResourceLoader.unload' (loader is disposed)",
        );
      }

      return pending.delete(resource) || cache.delete(resource);
    },
  };
}
