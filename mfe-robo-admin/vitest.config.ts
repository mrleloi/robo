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
        'src/test/**',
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
        'src/hooks/useInstruments.ts',
        'src/hooks/usePortfolioRequests.ts',
        'src/hooks/useWithdrawRequests.ts',
        'hero.ts',
        '.react-router/**',
      ],
      thresholds: {
        lines: 30,
        branches: 30,
        functions: 30,
        statements: 30,
      },
    },
  },
});
