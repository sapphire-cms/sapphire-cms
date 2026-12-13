import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['./integration/**/*.test.ts'],
    typecheck: {
      enabled: true,
      include: ['./integration/**/*.test.ts'],
      ignoreSourceErrors: true,
      tsconfig: 'tsconfig.test.json',
    },
  },
});
