import { fetchCareerCatalog } from './career-catalog.js';
import type { CareerCatalog } from './career-catalog.js';
import { renderCareer } from './career-view.js';
import { queryWithin } from './dom.js';
import type { Translate } from './localization.js';
import type { AppDefinition } from './menus.js';
import { getTemplateElement } from './templates.js';
import type { WindowManager } from './windows.js';

export function createCareerFeature(windows: WindowManager, t: Translate, app: AppDefinition) {
    let catalog: CareerCatalog | undefined;
    let state: 'idle' | 'loading' | 'ready' | 'error' = 'idle';

    function refresh(): void {
        const windowElement = windows.get(app.id);
        if (!windowElement) return;

        const status = queryWithin<HTMLElement>(windowElement, '.career-status');
        status.hidden = state === 'ready';
        status.textContent = state === 'error'
            ? (t('careerWindow.loadError') ?? 'Career information could not be loaded.')
            : (t('careerWindow.loading') ?? 'Loading career information…');
        if (catalog) renderCareer(windowElement, catalog, t);
    }

    async function load(): Promise<void> {
        state = 'loading';
        refresh();
        try {
            catalog = await fetchCareerCatalog();
            state = 'ready';
        } catch {
            state = 'error';
        }
        refresh();
    }

    function open(): void {
        const alreadyOpen = windows.get(app.id);
        windows.open({
            key: app.id,
            title: t(app.titleKey) ?? app.fallback,
            titleKey: app.titleKey,
            content: () => getTemplateElement(app.template, '.career-content'),
            width: 790,
            height: 870,
        });
        if (alreadyOpen) return;
        if (state === 'idle' || state === 'error') void load();
        else refresh();
    }

    return { open, refresh };
}
