import { getTemplateElement } from './templates.js';
import { isWebPageId } from './web-page.js';
export function openAboutWindow(windows, app, t, openDetail) {
    windows.open({
        key: app.id, title: t(app.titleKey) ?? app.fallback, titleKey: app.titleKey,
        content: () => {
            const content = getTemplateElement(app.template, '.about-me-content');
            content.querySelector('.about-terminal-trigger')?.addEventListener('click', () => openDetail('terminal'));
            content.addEventListener('click', event => {
                if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
                    return;
                const link = event.target instanceof Element
                    ? event.target.closest('a[data-web-page]')
                    : null;
                const id = link?.dataset.webPage;
                if (!isWebPageId(id))
                    return;
                event.preventDefault();
                openDetail(id);
            });
            return content;
        },
        width: 800, height: 785,
    });
}
