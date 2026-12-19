import { TITLE_KEYS, WINDOW_KEYS } from './constants.js';
export const apps = {
    about: { id: WINDOW_KEYS.about, titleKey: TITLE_KEYS.about, fallback: 'About Me', template: 'about-me-template' },
    career: { id: WINDOW_KEYS.career, titleKey: TITLE_KEYS.career, fallback: 'Career', template: 'career-template' },
    projects: { id: WINDOW_KEYS.projects, titleKey: TITLE_KEYS.projects, fallback: 'Projects', template: 'projects-template' },
    contact: { id: WINDOW_KEYS.contact, titleKey: TITLE_KEYS.contact, fallback: 'Contact', template: 'contact-template' },
};
export function isAppId(value) {
    return Object.prototype.hasOwnProperty.call(apps, value);
}
export function createNavigation(root, activate, t) {
    root.addEventListener('click', event => {
        const action = event.target instanceof Element
            ? event.target.closest('[data-window-action]')?.dataset.windowAction
            : undefined;
        if (action && isAppId(action))
            activate(action);
    });
    function renderMenu(list) {
        for (const app of Object.values(apps)) {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.windowAction = app.id;
            button.dataset.i18n = app.titleKey;
            button.textContent = t(app.titleKey) ?? app.fallback;
            item.append(button);
            list.append(item);
        }
    }
    return { renderMenu };
}
