import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['node_modules', 'dist', '.react-router'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'node_modules/',
        'src/test/**', // Exclude test utilities
        '**/*.d.ts',
        'src/types/',
        'src/assets/',
        '**/*.config.{ts,js}',
        '**/entry.*.tsx',
        'src/root.tsx',
        'src/routes.ts',
        'src/layouts/',
        'src/routes/',
        'src/data/',
        'src/components/',
        'src/managers/',
        'hero.ts',
        '.react-router/**',
      ],
      // Lower local thresholds - SonarQube enforces the actual threshold
      thresholds: {
        lines: 50,
        branches: 50,
        functions: 50,
        statements: 50,
      },
    },
  },
});
