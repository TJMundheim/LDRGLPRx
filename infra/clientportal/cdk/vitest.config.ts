import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Compiled .js copies of lib/*.ts are checked in; test the .ts that cdk deploys.
  resolve: { extensions: ['.ts', '.mts', '.mjs', '.js', '.json'] },
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./test/setup.ts'],
  },
});
