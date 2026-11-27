<script lang="ts">
  import type { Snippet } from "svelte";
  import { onDestroy } from "svelte";
  import { SvelteMap } from "svelte/reactivity";

  import { PRELOAD_RESOURCES } from "#lib/config.ts";

  import { resourceLoader } from "#lib/services/resources.ts";

  import { bytes } from "#lib/util/format.ts";

  const FileStatus = {
    DONE: "Done",

    FAILED: "Failed",

    LOADING: "Loading...",
  } as const;

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();

  const files = new SvelteMap<string, string>(
    PRELOAD_RESOURCES.map((resource) => [resource, FileStatus.LOADING]),
  );

  let completedCount = $state(0);

  let disposed = false;

  function formatDownloadProgress(
    loadedBytes: number,
    totalBytes: number | null,
  ): string {
    if (totalBytes !== null && totalBytes > 0) {
      const percent = Math.min(
        100,
        Math.round((loadedBytes / totalBytes) * 100),
      );

      return `${percent}%`;
    }

    if (loadedBytes > 0) {
      return bytes(loadedBytes);
    }

    return FileStatus.LOADING;
  }

  const progressSubscription = resourceLoader.EVENT_PROGRESS.subscribe(
    ({ loadedBytes, resource, totalBytes }) => {
      if (disposed) {
        return;
      }

      const current = files.get(resource);

      if (
        !current ||
        current === FileStatus.DONE ||
        current === FileStatus.FAILED
      ) {
        return;
      }

      files.set(resource, formatDownloadProgress(loadedBytes, totalBytes));
    },
  );

  async function preloadFile(resource: string): Promise<void> {
    try {
      await resourceLoader.preload(resource);

      if (!disposed) {
        completedCount += 1;
        files.set(resource, FileStatus.DONE);
      }
    } catch (caughtError) {
      if (!disposed) {
        files.set(resource, FileStatus.FAILED);
      }

      throw caughtError;
    }
  }

  async function initialize(): Promise<void> {
    try {
      await Promise.all(Array.from(files.keys(), preloadFile));
    } catch (caughtError) {
      console.error("Failed to preload files:", caughtError);

      throw caughtError;
    } finally {
      progressSubscription[Symbol.dispose]();

      if (disposed) {
        resourceLoader[Symbol.dispose]();
      }
    }
  }

  const initialization = initialize();

  onDestroy(() => {
    disposed = true;

    progressSubscription[Symbol.dispose]();
    resourceLoader[Symbol.dispose]();
  });
</script>

{#snippet fileList()}
  <ul>
    {#each files as [resource, status] (resource)}
      <li>{resource}: {status}</li>
    {/each}
  </ul>
{/snippet}

{#await initialization}
  <p>
    Preloading files ({completedCount} / {files.size})...
  </p>

  {@render fileList()}
{:then}
  {@render children?.()}
{:catch}
  <p role="alert">
    Failed to preload files. Check the console for details.
  </p>

  {@render fileList()}
{/await}

<style>
  p,
  li {
    max-inline-size: none;
  }
</style>
