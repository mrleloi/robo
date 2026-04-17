import { defineConfig } from 'vite';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import checker from 'vite-plugin-checker';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  server: {
    port: 3333,
  },
  plugins: [
    react(),
    tailwindcss(),
    checker({
      typescript: true,
    }),
    tsconfigPaths(),
    visualizer(),
  ],
});
