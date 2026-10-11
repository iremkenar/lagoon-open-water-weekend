import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    server: { deps: { inline: ['next-intl'] } },
    include: ['apps/*/src/**/*.test.ts', 'packages/*/src/**/*.test.ts', 'tests/**/*.test.ts'],
    typecheck: {
      enabled: true,
      include: ['apps/*/src/**/*.test-d.ts', 'packages/*/src/**/*.test-d.ts'],
    },
    coverage: {
      provider: 'v8',
      include: ['apps/*/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}'],
      exclude: ['**/*.test.ts', '**/*.test-d.ts', '**/*.test-helper.ts', '**/*.d.ts'],
      reporter: ['text', 'html'],
      reportOnFailure: true,
    },
  },
});
