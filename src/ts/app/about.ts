import type { Translate } from './localization.js';
import type { AppDefinition } from './menus.js';
import { getTemplateElement } from './templates.js';
import { isWebPageId } from './web-page.js';
import type { WebPageId } from './web-page.js';
import type { WindowManager } from './windows.js';

export function openAboutWindow(
    windows: WindowManager,
    app: AppDefinition,
    t: Translate,
    openPage: (id: WebPageId) => void,
): void {
    windows.open({
        key: app.id, title: t(app.titleKey) ?? app.fallback, titleKey: app.titleKey,
        content: () => {
            const content = getTemplateElement(app.template, '.about-me-content');
            content.addEventListener('click', event => {
                if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                const link = event.target instanceof Element
                    ? event.target.closest<HTMLAnchorElement>('a[data-web-page]')
                    : null;
                const id = link?.dataset.webPage;
                if (!isWebPageId(id)) return;
                event.preventDefault();
                openPage(id);
            });
            return content;
        },
        width: 800, height: 785,
    });
}
