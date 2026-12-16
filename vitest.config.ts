import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}', 'src/**/*.test.{ts,tsx}'],
    globals: true,
    setupFiles: ['tests/setup.ts'],
    // Above `asyncUtilTimeout` (5s) on purpose: a slow-but-eventually-successful
    // query must pass, and a genuinely failing one must report the missing
    // element instead of dying as an opaque "test timed out" under CI load.
    testTimeout: 20_000,
    coverage: {
      provider: 'v8',
      include: ['src/main/**/*.ts', 'src/shared/**/*.ts', 'src/renderer/src/**/*.{ts,tsx}'],
      exclude: [
        'src/main/index.ts',
        'src/main/ipc.ts',
        'src/renderer/src/main.tsx',
        'src/renderer/src/i18n.ts',
        'src/renderer/src/icons.tsx',
        'src/shared/locales/**',
        '**/*.d.ts'
      ],
      reporter: ['text', 'html'],
      reportsDirectory: 'coverage',
      // A floor, not a goal: set just under what the suite reaches today so the
      // number can only go up. Raise these as coverage improves.
      thresholds: {
        statements: 58,
        branches: 52,
        functions: 54,
        lines: 60
      }
    }
  }
})
