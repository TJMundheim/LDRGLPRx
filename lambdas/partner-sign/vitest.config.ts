import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

// `agreement-md` resolves to a small fixture; the ambassador agreement is the real document.
export default defineConfig({
  resolve: { alias: {
    'agreement-md': resolve(__dirname, 'src/fixtures/agreement.fixture.md') + '?raw',
    'ambassador-agreement-md': resolve(__dirname, '../../docs/legal/My4MLife_Ambassador_Agreement.md') + '?raw',
  } },
});
