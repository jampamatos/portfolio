import { test, expect } from './site.mjs';

test.use({ locale: 'es-ES', viewport: { width: 320, height: 568 }, hasTouch: true, reducedMotion: 'reduce' });

test('long titles and the contact form reflow at 320 pixels with keyboard controls visible', async ({ page, site }) => {
    await site.boot('/#projects/jampaPortfolio');
    const project = page.locator('[data-window-key="project:jampaPortfolio"]');
    const title = project.locator('.title');
    await expect(title).toContainText('Este sitio!');
    expect(await title.evaluate(element => {
        const title = element.getBoundingClientRect();
        const bar = element.closest('.title-bar').getBoundingClientRect();
        return title.top >= bar.top && title.bottom <= bar.bottom;
    })).toBe(true);

    const closeProject = project.getByRole('button', { name: 'Cerrar' });
    await page.keyboard.press('Tab');
    await expect(closeProject).toBeFocused();
    await expect(closeProject).toHaveCSS('outline-style', 'dotted');
    await expect(closeProject).toHaveCSS('width', '24px');
    await expect(closeProject).toHaveCSS('height', '24px');
    await page.keyboard.press('Space');
    await expect(page).toHaveURL(/#projects$/);

    const projects = page.locator('[data-window-key="projects"]');
    await projects.getByRole('button', { name: 'Contacto' }).click();
    const contact = page.locator('[data-window-key="contact"]');
    await expect(contact.getByRole('link', { name: 'LinkedIn' })).toBeVisible();
    await expect(contact.getByRole('link', { name: 'Correo electrónico' })).toHaveAttribute('href', /^mailto:/);
    await expect(contact.locator('.social-links a')).toHaveCount(5);
    expect(await contact.locator('.content').evaluate(content => content.scrollWidth <= content.clientWidth)).toBe(true);
    await expect(page.locator('#icon-about')).toHaveCSS('transition-duration', '0s');
});
