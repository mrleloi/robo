// Type declaration to resolve Rollup type mismatch between rollup-plugin-visualizer and Vite 7
// This is a temporary workaround until rollup-plugin-visualizer fully supports Rollup 4.x types
declare module 'rollup-plugin-visualizer' {
  import type { Plugin } from 'vite';

  export interface VisualizerOptions {
    filename?: string;
    open?: boolean;
    gzipSize?: boolean;
    brotliSize?: boolean;
    template?: string;
    json?: boolean;
    [key: string]: unknown;
  }

  export function visualizer(options?: VisualizerOptions): Plugin;
}
