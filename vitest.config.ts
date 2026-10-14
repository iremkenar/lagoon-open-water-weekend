import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    server: { deps: { inline: ['next-intl'] } },
    coverage: {
      provider: 'v8',
      include: [
        'apps/*/src/**/*.{ts,tsx}',
        'packages/*/src/**/*.{ts,tsx}',
        'apps/web/public/sw.js',
      ],
      exclude: [
        '**/*.test.ts',
        '**/*.test.tsx',
        '**/*.test-d.ts',
        '**/*.test-helper.ts',
        '**/*.d.ts',
      ],
      reporter: ['text', 'html'],
      reportOnFailure: true,
    },
    projects: [
      {
        test: {
          name: 'node',
          include: ['apps/*/src/**/*.test.ts', 'packages/*/src/**/*.test.ts', 'tests/**/*.test.ts'],
          typecheck: {
            enabled: true,
            include: ['apps/*/src/**/*.test-d.ts', 'packages/*/src/**/*.test-d.ts'],
          },
        },
      },
      {
        test: {
          name: 'dom',
          environment: 'jsdom',
          include: ['apps/*/src/**/*.test.tsx', 'packages/*/src/**/*.test.tsx'],
          setupFiles: ['tests/dom-setup.ts'],
          typecheck: { enabled: false },
        },
      },
    ],
  },
});
