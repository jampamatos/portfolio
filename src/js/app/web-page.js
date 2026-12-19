import { WINDOW_KEYS } from './constants.js';
import { queryWithin } from './dom.js';
import { getTemplateElement } from './templates.js';
const pages = {
    wikipedia: {
        site: 'Wikipedia',
        url: 'https://en.wikipedia.org/wiki/Rubber_duck_debugging',
        frameTitle: 'Rubber duck debugging (Wikipedia)',
    },
};
export function isWebPageId(id) {
    return id !== undefined && Object.prototype.hasOwnProperty.call(pages, id);
}
export function openWebPage(windows, id, t) {
    const page = pages[id];
    const titleKey = 'webWindow.' + id;
    windows.open({
        key: WINDOW_KEYS.webPagePrefix + ':' + id,
        title: t(titleKey) ?? page.site,
        titleKey,
        content: () => {
            const content = getTemplateElement('web-page-template', '.web-page');
            queryWithin(content, '.web-open-tab').href = page.url;
            queryWithin(content, '.web-url').textContent = page.url;
            const frame = queryWithin(content, '.web-frame');
            frame.title = page.frameTitle;
            frame.src = page.url;
            return content;
        },
        width: 780, height: 640,
        menu: false,
        className: 'web-window',
    });
}
