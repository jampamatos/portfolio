import { defineConfig } from '@playwright/test';

const port = Number(process.env.JAMPINDOWS_TEST_PORT || 4173);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
    testDir: './tests/e2e',
    forbidOnly: Boolean(process.env.CI),
    workers: process.env.CI ? 1 : 2,
    timeout: 30_000,
    use: {
        baseURL,
        channel: process.env.JAMPINDOWS_TEST_CHANNEL || undefined,
        trace: 'retain-on-failure',
    },
    globalSetup: './tests/e2e/global-setup.mjs',
});
