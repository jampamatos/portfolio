import { getTemplateElement } from './templates.js';
export function openAboutWindow(windows, app, t) {
    windows.open({
        key: app.id, title: t(app.titleKey) ?? app.fallback, titleKey: app.titleKey,
        content: () => getTemplateElement(app.template, '.about-me-content'),
        width: 1100, height: 600,
    });
}
