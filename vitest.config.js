import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// `NPROGRESS_DIR=.upstream pnpm test` runs the same tests against another copy of the library.
const dir = new URL(`${process.env.NPROGRESS_DIR || '.'}/`, import.meta.url).pathname;

const shared = { resolve: { alias: { '#lib': dir.replace(/\/$/, '') } } };

export default defineConfig({
  test: {
    projects: [
      {
        ...shared,
        test: {
          name: 'browser',
          include: ['test/*.browser.test.js'],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            provider: playwright(),
            instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }]
          }
        }
      },
      {
        ...shared,
        test: { name: 'node', include: ['test/*.node.test.js'], environment: 'node' }
      }
    ]
  }
});
