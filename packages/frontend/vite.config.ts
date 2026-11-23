import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import type { Plugin } from "vite";
import { defineConfig } from "vite";

const crossOriginIsolation = {
  name: "cross-origin-isolation",

  configureServer(server) {
    server.middlewares.use((_req, res, next) => {
      res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
      res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");

      next();
    });
  },

  configurePreviewServer(server) {
    server.middlewares.use((_req, res, next) => {
      res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
      res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");

      next();
    });
  },
} satisfies Plugin;

export default defineConfig({
  optimizeDeps: {
    exclude: [
      "@moonshine-ai/moonshine-wasm",
      "@sherpaw/speaker-identification",
    ],
  },

  plugins: [
    sveltekit({
      compilerOptions: {
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
      },

      adapter: adapter({
        fallback: "index.html",
      }),
    }),
    crossOriginIsolation,
  ],
});
