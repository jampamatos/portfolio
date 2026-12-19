import { test, expect } from './site.mjs';

const about = page => page.locator('[data-window-key="about"]');
const wikipedia = page => page.locator('[data-window-key="web:wikipedia"]');
const wikiUrl = 'https://en.wikipedia.org/wiki/Rubber_duck_debugging';

test('About opens Wikipedia in a separate window, with a real new-tab link', async ({ context, page, site }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await context.route(wikiUrl, route => route.fulfill({ contentType: 'text/html', body: '<h1>Rubber duck debugging</h1>' }));
    await site.boot('/#about');

    await about(page).getByRole('link', { name: 'rubber duck' }).click();
    const wiki = wikipedia(page);
    await expect(page).toHaveURL(/#about\/wikipedia$/);
    await expect(about(page)).toBeVisible();
    await expect(wiki).toBeFocused();
    await expect(wiki.locator('iframe')).toHaveAttribute('sandbox', '');
    await expect(wiki.frameLocator('iframe').getByRole('heading', { name: 'Rubber duck debugging' })).toBeVisible();

    const [tab] = await Promise.all([
        page.waitForEvent('popup'),
        wiki.getByRole('link', { name: 'Open in new tab' }).click(),
    ]);
    await expect(tab).toHaveURL(wikiUrl);
    await tab.close();

    await page.goBack();
    await expect(page).toHaveURL(/#about$/);
    await expect(wiki).toHaveCount(0);
    await expect(about(page)).toBeFocused();
    await page.goForward();
    await expect(wiki).toHaveCount(1);
    await expect(wiki.frameLocator('iframe').getByRole('heading', { name: 'Rubber duck debugging' })).toBeVisible();
});

test.describe('compact About', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'pt-BR' });

    test('closing the embedded article returns to About', async ({ context, page, site }) => {
        await context.route(wikiUrl, route => route.fulfill({ contentType: 'text/html', body: '<h1>Rubber duck debugging</h1>' }));
        await site.boot('/#about');
        await expect(about(page).locator('.about-me-content a')).toHaveCount(1);
        await about(page).getByRole('link', { name: 'rubber duck' }).click();
        const wiki = wikipedia(page);
        await expect(page).toHaveURL(/#about\/wikipedia$/);
        await expect(about(page)).toHaveCount(0);
        await expect(wiki.frameLocator('iframe').getByRole('heading', { name: 'Rubber duck debugging' })).toBeVisible();
        await expect(wiki.getByRole('link', { name: 'Abrir em nova aba' })).toHaveAttribute('href', wikiUrl);

        await wiki.getByRole('button', { name: 'Fechar' }).click();
        await expect(page).toHaveURL(/#about$/);
        await expect(wiki).toHaveCount(0);
        await expect(about(page)).toBeFocused();
        await expect(about(page).locator('[data-i18n="aboutMeWindow.videogames.gameNotes"]')).toHaveText("Sim, eu gosto de Baldur's Gate III. Não, eu ainda não joguei GTA VI.");
    });
});
