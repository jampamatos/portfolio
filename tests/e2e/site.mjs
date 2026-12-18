import { test as base, expect } from '@playwright/test';
import { EXIT_REDIRECT_URL } from '../../src/js/app/constants.js';

const sdk = `
    window.emailMock = { attempts: 0, fail: false, delay: 80 };
    window.emailjs = {
        init() {},
        async sendForm() {
            window.emailMock.attempts++;
            await new Promise(resolve => setTimeout(resolve, window.emailMock.delay));
            if (window.emailMock.fail) throw new Error('simulated send failure');
        }
    };
`;
const badge = '<svg xmlns="http://www.w3.org/2000/svg" width="85" height="28"><rect width="85" height="28" fill="#000080"/><text x="42" y="17" text-anchor="middle" fill="white" font-size="11">LINK</text></svg>';

export const test = base.extend({
    site: async ({ context, page, baseURL }, use) => {
        const localOrigin = new URL(baseURL).origin;
        const pageErrors = [];
        page.on('pageerror', error => pageErrors.push(error.name));
        const options = { catalog: undefined, locales: {}, sdkAvailable: true, exits: 0, unexpectedExternal: 0 };
        await context.route('**/*', async route => {
            const url = new URL(route.request().url());
            if (url.href === new URL(EXIT_REDIRECT_URL).href) {
                options.exits++;
                await route.fulfill({ status: 204 });
            } else if (url.origin === localOrigin) {
                const language = url.pathname.match(/\/src\/locales\/(en|pt|es)\.json$/)?.[1];
                const replacement = language ? options.locales[language] :
                    url.pathname === '/src/data/projects.json' ? options.catalog : undefined;
                if (replacement === null) {
                    await route.fulfill({ status: 404, body: 'Simulated missing resource' });
                } else if (replacement !== undefined) {
                    await route.fulfill({ json: replacement });
                } else {
                    await route.continue();
                }
            } else if (url.hostname === 'cdn.emailjs.com') {
                await route.fulfill({
                    status: options.sdkAvailable ? 200 : 503,
                    contentType: 'application/javascript',
                    body: options.sdkAvailable ? sdk : '',
                });
            } else if (url.hostname === 'img.shields.io') {
                await route.fulfill({ contentType: 'image/svg+xml', body: badge });
            } else {
                options.unexpectedExternal++;
                await route.abort();
            }
        });
        await use({
            options,
            async boot() {
                await page.clock.install();
                await page.goto('/');
                await expect(page.locator('.main-window')).toHaveAttribute('tabindex', '-1');
                await expect(page.locator('#splash-screen')).toBeVisible();
                await page.clock.runFor(7100);
                await expect(page.locator('#splash-screen')).toHaveCount(0, { timeout: 12_000 });
            },
        });
        expect(options.unexpectedExternal).toBe(0);
        expect(pageErrors).toEqual([]);
    },
});

export { expect };
