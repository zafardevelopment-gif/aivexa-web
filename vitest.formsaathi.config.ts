// FormSaathi ke tests (npm run test:formsaathi). AIVEXA ke baaki code ke liye nahi.
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./', import.meta.url)) } },
  test: { include: ['tests/formsaathi/**/*.test.ts'], testTimeout: 30000, hookTimeout: 30000 },
});
