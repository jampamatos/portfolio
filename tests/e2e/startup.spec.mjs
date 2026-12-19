import { test, expect } from './site.mjs';

test('the intro finishes automatically, restores desktop focus and never loads EmailJS', async ({ page, site }) => {
    await page.clock.install();
    await page.goto('/');
    const splash = page.locator('#splash-screen');
    await expect(splash).toBeVisible();
    await expect(splash.getByRole('button')).toHaveCount(0);
    await expect(page.locator('#program-manager')).toHaveAttribute('inert', '');
    await page.clock.runFor(3400);
    await expect(page.locator('#splash-screen')).toHaveCount(0);
    await expect(page.locator('.main-window')).toBeFocused();
    await expect(page.locator('#program-manager')).not.toHaveAttribute('inert');
    expect(site.options.sdkRequests).toBe(0);
});

test('shared URLs and reduced motion skip the intro and its image request', async ({ page, site }) => {
    const imageRequests = [];
    page.on('request', request => {
        if (new URL(request.url()).pathname.endsWith('/windows98-logo.png')) imageRequests.push(request);
    });
    await site.boot('/#career');
    await expect(page.getByRole('region', { name: 'Career' })).toBeFocused();
    await expect(page.locator('#splash-screen')).toHaveCount(0);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?motion=reduced');
    await expect(page.locator('.main-window')).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('#splash-screen')).toHaveCount(0);
    expect(imageRequests).toHaveLength(0);
    expect(site.options.sdkRequests).toBe(0);
});

test.describe('static professional profile', () => {
    test.use({ javaScriptEnabled: false });

    test('the résumé and contact links are available without JavaScript', async ({ page, site }) => {
        await page.goto('/');
        await expect(page.getByRole('heading', { name: 'João Paulo Matos' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Résumé (PDF)' })).toHaveAttribute('href', 'resume.pdf');
        await expect(page.getByRole('link', { name: 'Email' })).toHaveAttribute('href', /^mailto:/);
        await expect(page.locator('#splash-screen')).toBeHidden();
        expect(site.options.sdkRequests).toBe(0);
    });
});
