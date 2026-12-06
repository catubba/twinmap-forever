// The live demo of the site (M31): the window's page alone, built for a browser, in out/demo. Its own mode makes web.ts
// load demo.ts in place of the phone's link to the app; every path is relative, so the site can put it in any folder.
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  root: 'src/renderer',
  base: './',
  mode: 'demo',
  plugins: [svelte()],
  build: {
    outDir: '../../out/demo',
    emptyOutDir: true,
    target: 'es2022', // the page waits for its language and look at the top of main.ts
  },
})
