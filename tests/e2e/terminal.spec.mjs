import { test, expect } from './site.mjs';

const about = page => page.locator('[data-window-key="about"]');
const terminal = page => page.locator('[data-window-key="terminal"]');
const answer = page => terminal(page).getByRole('textbox', { name: 'Interview reply. Type Y or A.' });
const linkedIn = 'https://www.linkedin.com/in/jampamatos/';

test('the Ubuntu shortcut runs the animated terminal and opens LinkedIn after Y', async ({ context, page, site }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await context.route(linkedIn, route => route.fulfill({ contentType: 'text/html', body: '<h1>LinkedIn</h1>' }));
    await site.boot('/#about');
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));

    const shortcut = about(page).getByRole('button', { name: 'Ubuntu' });
    await shortcut.click();
    await expect(page).toHaveURL(/#about\/terminal$/);
    await expect(terminal(page)).toBeFocused();
    await expect(about(page)).toBeVisible();
    await expect(answer(page)).toBeHidden();

    const output = terminal(page).locator('.terminal-transcript');
    await page.clock.runFor(160);
    await expect(output).toContainText('C:\\JAMPINDOWS> wsl');
    await expect(output).not.toContainText('sudo apt install jampa');
    await page.clock.runFor(6000);
    await expect(output).toContainText("A Windows-inspired portfolio with a Linux terminal.");
    await expect(output).toContainText('visitor@jampindows:~$ sudo apt install jampa');
    await expect(output).toContainText('Architecture: human');
    await expect(terminal(page)).toContainText('[Y/Absolutely yes]');
    await expect(answer(page)).toBeFocused();

    await page.keyboard.press('n');
    const retry = terminal(page).getByText('Wrong choice. Try again.');
    await expect(retry).toBeVisible();
    await expect(answer(page)).toBeFocused();
    await page.keyboard.press('x');
    await expect(retry).toBeVisible();
    await expect(answer(page)).toHaveValue('');
    await expect(terminal(page).getByText('Excellent choice.')).toBeHidden();

    await retry.click();
    await expect(answer(page)).toBeFocused();
    const popup = page.waitForEvent('popup');
    await page.keyboard.press('Y');
    await expect(output).toContainText('[Y/Absolutely yes] Y');
    await expect(terminal(page).getByText('Excellent choice.')).toBeVisible();
    await expect(terminal(page).getByText('No root privileges required.', { exact: false })).toBeVisible();
    await expect(terminal(page).getByRole('link', { name: 'Contact package maintainer' })).toHaveAttribute('href', linkedIn);
    await page.clock.runFor(999);
    expect(context.pages()).toHaveLength(1);
    await page.clock.runFor(1);
    const tab = await popup;
    await expect(tab).toHaveURL(linkedIn);
    await tab.close();

    await terminal(page).getByRole('button', { name: 'Close' }).click();
    await expect(page).toHaveURL(/#about$/);
    await expect(terminal(page)).toHaveCount(0);
    await expect(shortcut).toBeFocused();
});

test.describe('compact Terminal with reduced motion', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce', locale: 'pt-BR' });

    test('A works and closing the terminal cancels the delayed tab', async ({ context, page, site }) => {
        await site.boot('/#about');
        await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
        await about(page).getByRole('button', { name: 'Ubuntu' }).click();
        await expect(about(page)).toHaveCount(0);
        await expect(answer(page)).toBeVisible();
        await expect(terminal(page).locator('.terminal-cursor')).toHaveCSS('animation-name', 'none');

        await page.keyboard.insertText('n');
        await expect(terminal(page).getByText('Wrong choice. Try again.')).toBeVisible();
        await expect(answer(page)).toBeFocused();
        await page.keyboard.insertText('a');
        await expect(terminal(page).getByText('Excellent choice.')).toBeVisible();
        await terminal(page).getByRole('button', { name: 'Fechar' }).click();
        await page.clock.runFor(1100);
        expect(context.pages()).toHaveLength(1);
        await expect(page).toHaveURL(/#about$/);
        await expect(about(page)).toBeFocused();
    });
});
