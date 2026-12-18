import { test, expect } from './site.mjs';
import { catalogFixture } from '../fixtures/content.mjs';

const managed = (page, key) => page.locator(`[data-window-key="${key}"]`);
const detail = page => managed(page, 'project:jampaPortfolio');

for (const app of ['about', 'projects', 'contact']) {
    test(`a direct #${app} link opens and focuses its window`, async ({ page, site }) => {
        await site.boot(`/#${app}`);
        await expect(managed(page, app)).toBeVisible();
        await expect(managed(page, app)).toBeFocused();
        await expect(page).toHaveURL(new RegExp(`#${app}$`));
    });
}

test('a shared project link opens again after reload and a language change keeps the URL', async ({ page, site }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await site.boot('/?review=shared#projects/jampaPortfolio');
    await expect(detail(page).locator('.title')).toContainText('This site!');
    await page.reload();
    await expect(detail(page).locator('.title')).toContainText('This site!');
    await page.clock.runFor(7100);
    await expect(page.locator('#splash-screen')).toHaveCount(0);
    await page.locator('.localization-button').click();
    await page.locator('#localization-popup [data-lang=pt]').click();
    await expect(detail(page).locator('.title')).toContainText('Este site!');
    await expect(page).toHaveURL(/\?review=shared#projects\/jampaPortfolio$/);
});

test('Back and Forward switch between desktop, project grid and details without duplicate windows', async ({ page, site }) => {
    await site.boot();
    await page.locator('#icon-projects').click();
    await expect(page).toHaveURL(/#projects$/);
    const historyLength = await page.evaluate(() => history.length);
    await managed(page, 'projects').locator('[data-window-action=projects]').click();
    expect(await page.evaluate(() => history.length)).toBe(historyLength);
    await page.locator('[data-project-id="jampaPortfolio"]').click();
    await expect(page).toHaveURL(/#projects\/jampaPortfolio$/);
    await expect(detail(page)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/#projects$/);
    await expect(detail(page)).toHaveCount(0);
    await expect(managed(page, 'projects')).toBeFocused();
    await page.goForward();
    await expect(detail(page)).toBeFocused();
    await expect(managed(page, 'projects')).toHaveCount(1);
    await page.goBack();
    await expect(page).toHaveURL(/#projects$/);
    await page.locator('.localization-button').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#localization-popup')).toBeVisible();
    await page.goBack();
    await expect(page.locator('#localization-popup')).toBeHidden();
    await expect(page.locator('[data-managed-window]')).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
});

test('an invalid route returns to the desktop and preserves the query', async ({ page, site }) => {
    await site.boot('/?review=invalid#projects/missing');
    await expect(page).toHaveURL(/\?review=invalid$/);
    await expect(page.locator('[data-managed-window]')).toHaveCount(0);
    await page.evaluate(() => { location.hash = '#projects/%broken/extra'; });
    await expect(page).toHaveURL(/\?review=invalid$/);
    await expect(page.locator('#icon-projects')).toBeVisible();
});

test('a missing catalog on a project deep link opens the recoverable project error', async ({ page, site }) => {
    site.options.catalog = null;
    await site.boot('/#projects/jampaPortfolio');
    await expect(page).toHaveURL(/#projects$/);
    await expect(page.locator('.project-status')).toContainText('Projects could not be loaded.');
    await page.locator('.window[data-window-key=projects] .close').click();
    await expect(page).toHaveURL(/\/$/);
});

test('a newer hash wins while the catalog for a project link is still loading', async ({ page, site }) => {
    let release;
    site.options.catalog = new Promise(resolve => { release = resolve; });
    await page.clock.install();
    await page.goto('/#projects/first');
    await page.evaluate(() => { location.hash = '#about'; });
    await expect(managed(page, 'about')).toBeVisible();
    const response = page.waitForResponse(item => item.url().endsWith('/src/data/projects.json'));
    release(catalogFixture);
    await response;
    await page.clock.runFor(7100);
    await expect(page).toHaveURL(/#about$/);
    await expect(managed(page, 'project:first')).toHaveCount(0);
});

test.describe('mobile routing', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test('closing a direct detail link returns to Projects, then closing Projects returns to desktop', async ({ page, site }) => {
        await site.boot('/#projects/jampaPortfolio');
        await expect(detail(page)).toBeVisible();
        await expect(page.locator('[data-managed-window]')).toHaveCount(1);
        await detail(page).locator('.close').tap();
        await expect(page).toHaveURL(/#projects$/);
        await expect(managed(page, 'projects')).toBeVisible();
        await expect(page.locator('[data-managed-window]')).toHaveCount(1);
        await managed(page, 'projects').locator('.close').tap();
        await expect(page).toHaveURL(/\/$/);
        await expect(page.locator('[data-managed-window]')).toHaveCount(0);
    });
});

test('relative assets and routes work under a Pages project path', async ({ page, site }) => {
    site.options.prefix = '/preview/';
    await site.boot('/preview/?from=share#projects/jampaPortfolio');
    await expect(detail(page)).toBeVisible();
    await detail(page).locator('.project-image').evaluate(image => image.decode());
    await detail(page).locator('.close').click();
    await expect(page).toHaveURL(/\/preview\/\?from=share$/);
    await page.locator('#icon-contact').click();
    await expect(page).toHaveURL(/\/preview\/\?from=share#contact$/);
});

test('the URL reflects the window retained when entering the compact layout', async ({ page, site }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await site.boot('/#about');
    await managed(page, 'about').locator('[data-window-action=projects]').click();
    await expect(page).toHaveURL(/#projects$/);
    await managed(page, 'about').locator('.title-bar .title').click();
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page).toHaveURL(/#about$/);
    await expect(managed(page, 'about')).toBeVisible();
    await expect(page.locator('[data-managed-window]')).toHaveCount(1);
});
