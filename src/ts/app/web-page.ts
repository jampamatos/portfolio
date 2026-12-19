import { WINDOW_KEYS } from './constants.js';
import { queryWithin } from './dom.js';
import type { Translate } from './localization.js';
import { getTemplateElement } from './templates.js';
import type { WindowManager } from './windows.js';

const pages = {
    wikipedia: {
        site: 'Wikipedia',
        url: 'https://en.wikipedia.org/wiki/Rubber_duck_debugging',
        frameTitle: 'Rubber duck debugging (Wikipedia)',
    },
} as const;

export type WebPageId = keyof typeof pages;

export function isWebPageId(id: string | undefined): id is WebPageId {
    return id !== undefined && Object.prototype.hasOwnProperty.call(pages, id);
}

export function openWebPage(windows: WindowManager, id: WebPageId, t: Translate): void {
    const page = pages[id];
    const titleKey = 'webWindow.' + id;
    windows.open({
        key: WINDOW_KEYS.webPagePrefix + ':' + id,
        title: t(titleKey) ?? page.site,
        titleKey,
        content: () => {
            const content = getTemplateElement('web-page-template', '.web-page');
            queryWithin<HTMLAnchorElement>(content, '.web-open-tab').href = page.url;
            queryWithin(content, '.web-url').textContent = page.url;
            const frame = queryWithin<HTMLIFrameElement>(content, '.web-frame');
            frame.title = page.frameTitle;
            frame.src = page.url;
            return content;
        },
        width: 780, height: 640,
        menu: false,
        className: 'web-window',
    });
}
