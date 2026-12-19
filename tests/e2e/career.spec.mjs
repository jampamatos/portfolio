import { readFileSync } from 'node:fs';
import { test, expect } from './site.mjs';

const career = page => page.locator('[data-window-key="career"]');
const employment = page => career(page).locator('[data-milestone="customerUmbrella"]');
const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

test('Career opens from the desktop with a timeline, résumé and LinkedIn', async ({ page, site }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await site.boot();
    await page.locator('#icon-career').click();
    await expect(page).toHaveURL(/#career$/);
    await expect(career(page)).toBeFocused();
    await expect(career(page).getByRole('heading', { name: 'Career timeline' })).toBeVisible();
    await expect(career(page).locator('.career-headline')).toHaveText('Customer Support Agent');
    const profile = career(page).locator('.career-profile-panel');
    await expect(profile.getByRole('heading', { name: 'Professional profile' })).toBeVisible();
    await expect(profile.locator('dt')).toHaveText(['Focus', 'Professional interests']);
    await expect(profile).toContainText('Customer support and problem solving');
    await expect(career(page).locator('.career-location')).toContainText('Remote');
    await expect(profile).toContainText('Customer Success, technical support');
    await expect(employment(page).getByText('Current', { exact: true })).toBeVisible();
    await employment(page).locator('img').evaluate(image => image.decode());
    await expect(employment(page).locator('time')).toHaveAttribute('datetime', '2026-10');
    const freelance = career(page).locator('[data-milestone="statsPerform"]');
    await expect(freelance.getByText('StatsPerform', { exact: true })).toBeVisible();
    await freelance.locator('img').evaluate(image => image.decode());
    await expect(freelance.getByText('Live Support Agent', { exact: true })).toBeVisible();
    await expect(freelance.getByText('Freelance', { exact: true })).toBeVisible();
    await expect(freelance.getByText('Current', { exact: true })).toBeVisible();
    await expect(freelance.locator('time')).toHaveAttribute('datetime', '2026-08');
    await expect(freelance.locator('.career-period')).toHaveText('August 2026 – Present');
    await expect(career(page).getByRole('link', { name: 'Download résumé' })).toHaveAttribute('href', 'resume.pdf');
    await expect(career(page).getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(career(page).getByRole('heading', { name: 'Certifications' })).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath('career-desktop.png') });
});

test('the About menu opens Career and browser history keeps both desktop windows', async ({ page, site }) => {
    await site.boot('/#about');
    await page.locator('[data-window-key="about"] [data-window-action="career"]').click();
    await expect(page).toHaveURL(/#career$/);
    await expect(career(page)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/#about$/);
    await expect(page.locator('[data-window-key="about"]')).toBeFocused();
    await expect(career(page)).toHaveCount(1);
    await page.goForward();
    await expect(career(page)).toBeFocused();
    await expect(career(page)).toHaveCount(1);
});

test('changing language preserves the Career URL and the collapsed milestone', async ({ page, site }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await site.boot('/#career');
    await expect(career(page).getByRole('heading', { name: 'Career timeline' })).toBeVisible();
    await employment(page).locator('summary').click();
    await expect(employment(page).locator('details')).not.toHaveAttribute('open');
    await page.locator('.localization-button').click();
    await page.locator('#localization-popup [data-lang=pt]').click();
    await expect(career(page).locator('.title')).toHaveText('Carreira');
    const profile = career(page).locator('.career-profile-panel');
    await expect(profile.locator('dt')).toHaveText(['Atuação', 'Interesses profissionais']);
    await expect(profile).toContainText('Atendimento ao cliente e resolução de problemas');
    await expect(career(page).getByText('Licenciatura em Biologia')).toBeVisible();
    const biology = career(page).locator('[data-milestone=biology]');
    await expect(biology).toContainText('UniAcademia, Juiz de Fora');
    await expect(biology.locator('time').first()).toHaveAttribute('datetime', '2015');
    await expect(biology.locator('time').last()).toHaveAttribute('datetime', '2018');
    await expect(career(page).locator('[data-milestone]')).toHaveCount(3);
    await expect(career(page).getByRole('heading', { name: 'Desenvolvimento profissional' })).toBeVisible();
    await expect(career(page).getByText('Avançado')).toBeVisible();
    await expect(career(page).getByRole('link', { name: 'Baixar currículo' })).toBeVisible();
    await expect(employment(page).locator('details')).not.toHaveAttribute('open');
    await expect(page).toHaveURL(/#career$/);
    await employment(page).locator('summary').click();
    await page.screenshot({ path: testInfo.outputPath('career-pt.png') });
});

test('project evidence opens the existing project window and Back preserves Career', async ({ page, site }) => {
    await site.boot('/#career');
    await career(page).getByRole('link', { name: 'Flask XML Invoice Parser' }).click();
    await expect(page).toHaveURL(/#projects\/flaskInvoice$/);
    await expect(page.locator('[data-window-key="project:flaskInvoice"]')).toBeFocused();
    await expect(career(page)).toHaveCount(1);
    await page.goBack();
    await expect(page).toHaveURL(/#career$/);
    await expect(career(page)).toBeFocused();
    await expect(page.locator('[data-window-key="project:flaskInvoice"]')).toHaveCount(0);
});

test('the experience evidence expands and focuses the timeline milestone', async ({ page, site }) => {
    await site.boot('/#career');
    const summary = employment(page).locator('summary');
    await summary.click();
    await expect(employment(page).locator('details')).not.toHaveAttribute('open');
    const evidence = career(page).getByRole('button', { name: 'View experience' });
    await evidence.focus();
    await page.keyboard.press('Enter');
    await expect(employment(page).locator('details')).toHaveAttribute('open');
    await expect(summary).toBeFocused();
    await expect(employment(page).locator('.career-event-body')).toContainText('Work arrangement · Remote');
    await expect(page).toHaveURL(/#career$/);
});

test('verified certificate documents can appear in the timeline and sidebar', async ({ page, site }) => {
    const catalog = read('../../src/data/career.json');
    const translations = read('../../src/locales/en.json');
    catalog.timeline.push({
        id: 'exampleCertificate', kind: 'certificate', organization: 'Example issuer',
        start: '2026-11', document: 'https://example.test/certificate.pdf',
    });
    translations.careerWindow.timeline.exampleCertificate = 'Example certificate';
    site.options.career = catalog;
    site.options.locales.en = translations;

    await site.boot('/#career');
    await expect(career(page).locator('[data-milestone="exampleCertificate"]')).toContainText('Example issuer');
    await expect(career(page).getByRole('heading', { name: 'Certifications' })).toBeVisible();
    await expect(career(page).getByRole('link', { name: 'Example certificate' })).toHaveAttribute('href', 'https://example.test/certificate.pdf');
});

test('Career data errors keep the document links accessible', async ({ page, site }) => {
    site.options.career = null;
    await site.boot('/#career');
    await expect(career(page).getByRole('status')).toContainText('Career information could not be loaded.');
    await expect(career(page).getByRole('link', { name: 'Download résumé' })).toBeVisible();
    await expect(career(page).getByRole('link', { name: 'LinkedIn' })).toBeVisible();
    await expect(page).toHaveURL(/#career$/);
});

test.describe('mobile Career', () => {
    test.use({ locale: 'es-ES', viewport: { width: 360, height: 800 }, hasTouch: true });

    test('shares comfortably at 360 px and opens project evidence as a single window', async ({ page, site }, testInfo) => {
        await site.boot('/#career');
        await expect(career(page).locator('.title')).toHaveText('Trayectoria');
        await expect(career(page).getByRole('heading', { name: 'Trayectoria profesional' })).toBeVisible();
        await expect(career(page).getByRole('link', { name: 'Descargar currículum' })).toBeVisible();
        expect((await career(page).boundingBox()).width).toBe(360);
        expect(await career(page).locator('.career-layout').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
        await page.screenshot({ path: testInfo.outputPath('career-mobile.png') });
        await career(page).getByRole('link', { name: 'D&D Cards' }).tap();
        await expect(page).toHaveURL(/#projects\/dndCards$/);
        const pilot = page.locator('[data-window-key="project:dndCards"]');
        await expect(pilot).toBeVisible();
        await expect(pilot.locator('.project-facts')).toBeVisible();
        expect(await pilot.locator('.content').evaluate(content => content.scrollWidth <= content.clientWidth)).toBe(true);
        await expect(page.locator('[data-managed-window]')).toHaveCount(1);
        await page.goBack();
        await expect(career(page)).toBeVisible();
    });
});
