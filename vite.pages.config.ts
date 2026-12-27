// Static build for GitHub Pages: `npm run build:pages` writes the site to dist/client.
// Independent of vite.config.ts, which targets Lovable's hosting.
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  // Pages serves the site from https://<owner>.github.io/playeuchre/
  base: "/playeuchre/",
  plugins: [
    tailwindcss(),
    tsConfigPaths(),
    tanstackStart({
      server: { entry: "server" },
      prerender: { enabled: true, crawlLinks: true, failOnError: true },
    }),
    viteReact(),
  ],
});
