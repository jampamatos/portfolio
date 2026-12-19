import { readFileSync } from 'node:fs';
import { test, expect } from './site.mjs';

const window = (page, key) => page.locator(`[data-window-key="${key}"]`);
const icon = (page, name) => page.locator(`#icon-${name}`);
const main = page => page.locator('.main-window');

async function drag(page, locator, dx, dy) {
    const box = await locator.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 5 });
    await page.mouse.up();
}

async function moveMainToRight(page) {
    await drag(page, main(page).locator('.title-bar .title'), 950, 450);
}

async function switchLanguage(page, lang) {
    const box = await main(page).boundingBox();
    await page.mouse.click(box.x + box.width - 14, box.y + 55);
    await main(page).locator('.localization-button').click();
    await page.locator(`#localization-popup [data-lang="${lang}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
}

test.use({ viewport: { width: 1440, height: 900 } });

test('desktop windows move, resize on eight edges, minimize, maximize and restore', async ({ page, site }) => {
    await site.boot();
    const program = main(page);
    const initial = await program.boundingBox();
    await drag(page, program.locator('.title-bar .title'), 48, -34);
    const moved = await program.boundingBox();
    expect(moved.x).toBeCloseTo(initial.x + 48, 0);
    expect(moved.y).toBeCloseTo(initial.y - 34, 0);
    for (const [edge, x, y] of [
        ['top-left', -12, -12], ['top-right', 12, -12], ['bottom-left', -12, 12], ['bottom-right', 12, 12],
        ['left', -12, 0], ['right', 12, 0], ['top', 0, -12], ['bottom', 0, 12],
    ]) {
        const before = await program.boundingBox();
        await drag(page, program.locator(`.resize-handle.${edge}`), x, y);
        const after = await program.boundingBox();
        if (x) expect(after.width).toBeGreaterThan(before.width + 7);
        if (y) expect(after.height).toBeGreaterThan(before.height + 7);
    }
    const before = await program.boundingBox();
    await program.locator('.minimize').click();
    await expect(program).toHaveClass(/\bminimized\b/);
    await program.locator('.minimize').click();
    expect(await program.boundingBox()).toEqual(before);
    await program.locator('.maximize').click();
    expect((await program.boundingBox()).width).toBe(1440);
    await program.locator('.maximize').click();
    expect(await program.boundingBox()).toEqual(before);

    await moveMainToRight(page);
    await icon(page, 'about').click();
    const about = window(page, 'about');
    await expect(about.getByRole('heading', { name: "Hi, I'm Jampa!" })).toBeVisible();
    await expect(about.locator('a[download]')).toHaveCount(0);
    await page.mouse.click(1400, 650);
    await icon(page, 'about').click();
    await expect(about).toHaveCount(1);
    await about.locator('.close').click();
    await expect(about).toHaveCount(0);

    await icon(page, 'projects').click();
    const projects = window(page, 'projects');
    await projects.getByRole('button', { name: 'Minimize' }).click();
    await expect(projects).toHaveClass(/\bminimized\b/);
    await icon(page, 'projects').click();
    await expect(projects).not.toHaveClass(/\bminimized\b/);
    await expect(projects.locator('.grid-item').first()).toBeVisible();
});

test('catalog details and titles update with windows open in three languages', async ({ page, site }) => {
    await site.boot();
    await moveMainToRight(page);
    await icon(page, 'about').click();
    const about = window(page, 'about');
    await icon(page, 'projects').click();
    await expect(page.locator('.project-grid [data-project-id]')).toHaveCount(10);
    await page.locator('[data-project-id="jampaPortfolio"]').click();
    const details = window(page, 'project:jampaPortfolio');
    await expect(details.locator('.title')).toContainText('This site!');
    await expect(details.locator('.project-link a')).toHaveCount(2);
    await expect(details.locator('.project-facts')).toContainText('Published');
    await switchLanguage(page, 'pt');
    await expect(window(page, 'projects').locator('.title')).toHaveText('Projetos');
    await expect(about.getByRole('heading', { name: 'Olá, eu sou o Jampa!' })).toHaveCount(1);
    await expect(about.getByAltText('Retrato do Jampa')).toHaveCount(1);
    await expect(about.locator('.about-site')).toContainText('Outras ainda simplesmente porque eu quis.');
    await expect(details.locator('.title')).toContainText('Este site!');
    await switchLanguage(page, 'es');
    await expect(window(page, 'projects').locator('.title')).toHaveText('Proyectos');
    await expect(about.getByRole('link', { name: 'patito de goma' })).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Rubber_duck_debugging');
    await expect(details.locator('.title')).toContainText('Este sitio!');
    await switchLanguage(page, 'en');
    await expect(details.locator('.title')).toContainText('This site!');
});

test('D&D Cards shows a localized project brief and links to the app and source', async ({ page, site }, testInfo) => {
    await site.boot();
    await moveMainToRight(page);
    await icon(page, 'projects').click();
    await expect(page.locator('.project-grid [data-project-id]')).toHaveCount(10);
    await window(page, 'projects').getByRole('button', { name: 'D&D Cards' }).click();

    const pilot = window(page, 'project:dndCards');
    await expect(page).toHaveURL(/#projects\/dndCards$/);
    await expect(pilot.locator('.project-lead')).toContainText('Find D&D 5e spells and abilities');
    await expect(pilot.getByRole('heading', { name: 'How it works' })).toBeVisible();
    await expect(pilot.locator('.project-facts')).toContainText('In development');
    await expect(pilot.getByRole('link', { name: 'Check it Live' })).toHaveAttribute('href', 'https://jampamatos.github.io/dnd-cards/');
    await expect(pilot.getByRole('link', { name: 'Check it on GitHub' })).toHaveAttribute('href', 'https://github.com/jampamatos/dnd-cards');
    await switchLanguage(page, 'pt');
    await expect(pilot.getByRole('heading', { name: 'Como funciona' })).toBeVisible();
    await expect(pilot.locator('.project-facts')).toContainText('Ferramenta de RPG');
    await expect(pilot.locator('.project-facts')).toContainText('Em desenvolvimento');
    await pilot.locator('.project-image').evaluate(image => image.decode());
    await pilot.screenshot({ path: testInfo.outputPath('dnd-cards-pt.png') });
    await switchLanguage(page, 'es');
    await expect(pilot.getByRole('heading', { name: 'Cómo funciona' })).toBeVisible();
    await expect(pilot.locator('.project-facts')).toContainText('En desarrollo');
});

test('every catalog project opens in the standard details view', async ({ page, site }) => {
    const catalog = JSON.parse(readFileSync(new URL('../../src/data/projects.json', import.meta.url), 'utf8'));
    await site.boot('/#projects');
    const grid = window(page, 'projects');
    await expect(grid.locator('.grid-item')).toHaveCount(10);

    for (const project of catalog) {
        await grid.locator('[data-project-id="' + project.id + '"] button').click();
        const details = window(page, 'project:' + project.id);
        await expect(page).toHaveURL(url => url.hash === '#projects/' + project.id);
        await expect(details.locator('.project-lead')).toBeVisible();
        await expect(details.getByRole('heading', { name: 'How it works' })).toBeVisible();
        await expect(details.locator('.project-facts')).toContainText(project.technologies.join(', '));
        await expect(details.getByText('Status', { exact: true })).toHaveCount(project.status ? 1 : 0);
        await expect(details.getByRole('link', { name: 'Check it on GitHub' })).toHaveAttribute('href', project.github);
        const live = details.getByRole('link', { name: 'Check it Live' });
        if (project.live) await expect(live).toHaveAttribute('href', project.live);
        else await expect(live).toHaveCount(0);

        await details.locator('.close').click();
        await expect(page).toHaveURL(/#projects$/);
    }
});

test('contact validates, preserves input on an error and resets after a mocked success', async ({ page, site }) => {
    await site.boot();
    await moveMainToRight(page);
    await icon(page, 'contact').click();
    const contact = window(page, 'contact');
    const name = contact.locator('[name=name]');
    const email = contact.locator('[name=email]');
    const message = contact.locator('[name=message]');
    const submit = contact.locator('button[type=submit]');
    const status = contact.locator('#status-message');
    await name.fill('Example');
    await email.fill('example@example.invalid');
    await submit.click();
    expect(site.options.sdkRequests).toBe(0);
    await message.fill('A mocked request');
    await switchLanguage(page, 'pt');
    await expect(message).toHaveValue('A mocked request');
    site.options.emailFailure = true;
    await submit.click();
    await expect(status).not.toBeEmpty();
    await expect.poll(() => page.evaluate(() => globalThis.emailMock.attempts)).toBe(1);
    await expect(message).toHaveValue('A mocked request');
    await expect(status).toContainText('Não foi possível enviar a mensagem');
    await page.evaluate(() => { globalThis.emailMock.fail = false; });
    await submit.click();
    await expect(message).toHaveValue('');
    expect(await page.evaluate(() => globalThis.emailMock.attempts)).toBe(2);
    expect(site.options.sdkRequests).toBe(1);
});

test('exit cancels and confirmation reaches only the intercepted destination', async ({ page, site }) => {
    await site.boot();
    await main(page).locator('.close').click();
    await expect(page.locator('#exit-popup')).toBeVisible();
    await page.locator('#exit-no').click();
    await expect(page.locator('#exit-popup')).toBeHidden();
    expect(site.options.exits).toBe(0);
    await main(page).locator('.close').click();
    await page.locator('#exit-yes').click();
    await expect.poll(() => site.options.exits).toBe(1);
    expect(new URL(page.url()).hostname).toBe('127.0.0.1');
});

for (const [layout, viewport, compact] of [
    ['desktop', { width: 1440, height: 900 }, false],
    ['tablet', { width: 820, height: 768 }, true],
    ['mobile', { width: 390, height: 844 }, true],
]) {
    test.describe(layout, () => {
        test.use({ viewport, hasTouch: compact });
        test(`captures the shell and three apps after its splash`, async ({ page, site }, testInfo) => {
            await site.boot();
            const shot = name => page.screenshot({ path: testInfo.outputPath(`${layout}-${name}.png`) });
            await shot('shell');
            await icon(page, 'about').click();
            const about = window(page, 'about');
            await about.locator('img').evaluate(image => image.decode());
            await expect(about.locator('.about-interests li')).toHaveCount(4);
            expect(await about.locator('.content').evaluate(content => content.scrollWidth <= content.clientWidth)).toBe(true);
            await shot('about');
            await window(page, 'about').locator('.close').click();
            await icon(page, 'projects').click();
            await expect(page.locator('.grid-item')).toHaveCount(10);
            const thumbnails = page.locator('.grid-item img');
            await expect(thumbnails.first()).toHaveAttribute('loading', 'lazy');
            await thumbnails.first().evaluate(image => image.decode());
            await shot('projects');
            await page.locator('[data-project-id="jampaPortfolio"]').click();
            await window(page, 'project:jampaPortfolio').locator('img').evaluate(image => image.decode());
            await shot('detail');
            if (compact) await expect(window(page, 'projects')).toHaveCount(0);
            await window(page, 'project:jampaPortfolio').locator('.close').click();
            await expect(page.locator('.grid-item')).toHaveCount(10);
            await window(page, 'projects').locator('.close').click();
            await icon(page, 'contact').click();
            await expect(window(page, 'contact').locator('.social-links a')).toHaveCount(5);
            await shot('contact');
        });
    });
}
