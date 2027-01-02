import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, mergeConfig } from "vite";
import game from "./vite.config";

// The same server with the door of the test world, in another folder.
export default mergeConfig(
  { ...game, plugins: [] },
  defineConfig({
    build: { outDir: "dist-prueba" },
    plugins: [
      cloudflare({
        configPath: "wrangler.prueba.jsonc",
        viteEnvironment: { name: "ssr" },
      }),
    ],
  })
);
