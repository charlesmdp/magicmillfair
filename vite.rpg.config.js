import { defineConfig } from 'vite';
import game from './vite.config.js';

// The RPG's own build (the page /rpg — rpg.html; docs/rpg/ARCHITECTURE.md §3). It is run after the fair's
// (`npm run build`) and adds its files to the same dist/ without touching what is there: the fair's build knows
// nothing of it, so the fair's page and bundle are byte for byte what they are without it. The page sits at the
// root of the site, like the fair's: what the shared modules fetch (maps, textures, the robot, the API, the relay)
// is found at the same addresses; nothing is copied twice.
export default defineConfig({
  base: './',
  define: game.define, // (the same build constants as the fair: __BUILD__, __LAB__, __TEST__)
  build: {
    target: game.build.target,
    outDir: 'dist',
    emptyOutDir: false,
    copyPublicDir: false, // (the fair's build has put them there)
    chunkSizeWarningLimit: 1400,
    assetsInlineLimit: 0,
    rollupOptions: {
      input: 'rpg.html',
      output: { entryFileNames: 'assets/rpg-[hash].js', chunkFileNames: 'assets/rpg-[name]-[hash].js', assetFileNames: 'assets/rpg-[hash][extname]' },
    },
  },
});
