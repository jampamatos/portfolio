import type { Translate } from './localization.js';
import type { AppDefinition } from './menus.js';
import { getTemplateElement } from './templates.js';
import type { WindowManager } from './windows.js';

export function openAboutWindow(windows: WindowManager, app: AppDefinition, t: Translate): void {
    windows.open({
        key: app.id, title: t(app.titleKey) ?? app.fallback, titleKey: app.titleKey,
        content: () => getTemplateElement(app.template, '.about-me-content'),
        width: 1100, height: 600,
    });
}
