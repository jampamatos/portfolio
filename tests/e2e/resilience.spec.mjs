import { test, expect } from './site.mjs';
import { catalogFixture } from '../fixtures/content.mjs';

const managed = (page, key) => page.locator(`[data-window-key="${key}"]`);
const mainControls = page => page.locator('.main-window .controls');

test.describe('browser language and resources', () => {
    test.use({ locale: 'pt-BR' });

    test('missing catalog leaves the shell and localized contact available', async ({ page, site }) => {
        site.options.catalog = null;
        await site.boot();
        await expect(page.locator('html')).toHaveAttribute('lang', 'pt');
        await page.locator('#icon-projects').click();
        await expect(page.locator('.project-status')).toContainText('Não foi possível carregar os projetos');
        await managed(page, 'projects').locator('.close').click();
        await page.locator('#icon-contact').click();
        await expect(managed(page, 'contact').locator('.title')).toHaveText('Contato');
    });

    test('an unavailable translation falls back to English without emptying projects', async ({ page, site }) => {
        site.options.locales.pt = null;
        await site.boot();
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await page.locator('#icon-projects').click();
        await expect(page.locator('.grid-item')).toHaveCount(10);
        await managed(page, 'projects').locator('.close').click();
        await mainControls(page).locator('.localization-button').click();
        await page.locator('#localization-popup [data-lang=pt]').click();
        await expect(page.locator('#localization-popup .language-status')).toHaveText('The requested language is unavailable.');
        await expect(page.locator('#localization-popup .language-status')).toBeVisible();
    });

    test('malformed project entries show a recoverable loading error', async ({ page, site }) => {
        site.options.catalog = [{ ...catalogFixture[0], image: 'unavailable.png' }];
        await site.boot();
        await page.locator('#icon-projects').click();
        await expect(page.locator('.project-status')).toContainText('Não foi possível carregar os projetos');
    });

    test('partial translations keep English fallback and render unsupported markup as text', async ({ page, site }) => {
        site.options.locales.pt = {
            labels: { aboutMe: 'Perfil <em>local</em>' },
            aboutMeWindow: { firstParagraph: '<strong>Nome</strong> <em>texto</em>' },
        };
        await site.boot();
        await expect(page.locator('#icon-about')).toHaveText('Perfil <em>local</em>');
        await expect(page.locator('#icon-projects')).toHaveText('Projects');
        await page.locator('#icon-about').click();
        const window = managed(page, 'about');
        const introduction = window.locator('[data-i18n="aboutMeWindow.firstParagraph"]');
        await expect(introduction.locator('strong')).toHaveText('Nome');
        await expect(introduction).toHaveText('Nome <em>texto</em>');
        const link = window.getByRole('link', { name: 'rubber duck' });
        await expect(link).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Rubber_duck_debugging');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });
});

test.describe('unsupported browser language', () => {
    test.use({ locale: 'fr-FR' });

    test('the browser uses English and the valid catalog fixture is sorted', async ({ page, site }) => {
        site.options.catalog = catalogFixture;
        await site.boot();
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await page.locator('#icon-projects').click();
        await expect(page.locator('.grid-item')).toHaveCount(2);
        await expect(page.locator('.grid-item').first()).toHaveAttribute('data-project-id', 'first');
    });
});

test('keyboard opens apps and project details, and Escape returns dialog focus', async ({ page, site }) => {
    await site.boot();
    await mainControls(page).locator('.localization-button').focus();
    for (let i = 0; i < 5; i++) await page.keyboard.press('Tab');
    await expect(page.locator('#icon-career')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#icon-projects')).toBeFocused();
    await page.keyboard.press('Enter');
    const projects = managed(page, 'projects');
    await expect(projects).toBeVisible();
    const first = projects.getByRole('button', { name: 'D&D Cards' });
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(managed(page, 'project:dndCards')).toBeVisible();
    await managed(page, 'project:dndCards').locator('.close').click();
    await projects.locator('.close').click();
    await mainControls(page).locator('.close').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#exit-popup')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(mainControls(page).locator('.close')).toBeFocused();
});

test('SDK unavailable keeps the entered fields on the page without submitting to the server', async ({ page, site }) => {
    site.options.sdkAvailable = false;
    await site.boot();
    let navigations = 0;
    page.on('request', request => { if (request.isNavigationRequest()) navigations++; });
    await page.locator('#icon-contact').click();
    const form = page.locator('#contact-form');
    await form.locator('[name=name]').fill('Example');
    await form.locator('[name=email]').fill('example@example.invalid');
    await form.locator('[name=message]').fill('Local test');
    await form.locator('button[type=submit]').click();
    await expect(page.locator('#status-message')).toContainText('The form is unavailable.');
    await expect(form.locator('[name=message]')).toHaveValue('Local test');
    await expect(managed(page, 'contact').locator('a[href^="mailto:"]')).toBeVisible();
    expect(navigations).toBe(0);
    expect(new URL(page.url()).search).toBe('');
    expect(site.options.sdkRequests).toBe(1);

    site.options.sdkAvailable = true;
    await form.locator('button[type=submit]').click();
    await expect(page.locator('#status-message')).toHaveText('Message sent successfully!');
    await expect(form.locator('[name=message]')).toHaveValue('');
    expect(site.options.sdkRequests).toBe(2);
});

test('contact sends once while in progress and updates its status language', async ({ page, site }) => {
    await site.boot();
    await page.locator('.main-window .title-bar .title').evaluate(element => {
        const win = element.closest('.main-window');
        win.style.left = '740px';
        win.style.top = '350px';
    });
    await page.locator('#icon-contact').click();
    const form = page.locator('#contact-form');
    await form.locator('[name=name]').fill('Example');
    await form.locator('[name=email]').fill('example@example.invalid');
    await form.locator('[name=message]').fill('Local test');
    site.options.emailDelay = 5000;
    await form.evaluate(element => { element.requestSubmit(); element.requestSubmit(); });
    await expect(form.locator('button[type=submit]')).toBeDisabled();
    const status = page.locator('#status-message');
    await expect(status).toHaveText('Sending…');
    await mainControls(page).locator('.localization-button').click();
    await page.locator('#localization-popup [data-lang=es]').click();
    await expect(status).toHaveText('Enviando…');
    await expect.poll(() => page.evaluate(() => globalThis.emailMock?.attempts ?? 0)).toBe(1);
    await expect(status).toHaveText('¡Mensaje enviado!', { timeout: 8000 });
    await expect(form.locator('[name=message]')).toHaveValue('');
});

test('crossing the compact breakpoint retains one window and updates the controls', async ({ page, site }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await site.boot();
    await page.locator('#icon-about').click();
    await managed(page, 'about').locator('[data-window-action=projects]').click();
    await expect(page.locator('[data-managed-window]')).toHaveCount(2);
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page.locator('[data-managed-window]')).toHaveCount(1);
    const projects = managed(page, 'projects');
    await expect(projects).toBeVisible();
    await expect(projects.locator('.maximize')).toBeHidden();
    await page.setViewportSize({ width: 1025, height: 768 });
    await expect(projects.locator('.maximize')).toBeVisible();
});

test('pointer cancellation stops an in-progress drag', async ({ page, site }) => {
    await site.boot();
    const title = page.locator('.main-window .title-bar .title');
    const initial = await title.boundingBox();
    const x = initial.x + 10, y = initial.y + 8;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 35, y, { steps: 3 });
    const moved = await title.boundingBox();
    expect(moved.x).toBeGreaterThan(initial.x + 20);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.mouse.move(x + 85, y, { steps: 3 });
    await page.mouse.up();
    expect(await title.boundingBox()).toEqual(moved);
});
