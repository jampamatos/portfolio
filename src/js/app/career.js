import { fetchCareerCatalog } from './career-catalog.js';
import { renderCareer } from './career-view.js';
import { queryWithin } from './dom.js';
import { getTemplateElement } from './templates.js';
export function createCareerFeature(windows, t, app) {
    let catalog;
    let state = 'idle';
    function refresh() {
        const windowElement = windows.get(app.id);
        if (!windowElement)
            return;
        const status = queryWithin(windowElement, '.career-status');
        status.hidden = state === 'ready';
        status.textContent = state === 'error'
            ? (t('careerWindow.loadError') ?? 'Career information could not be loaded.')
            : (t('careerWindow.loading') ?? 'Loading career information…');
        if (catalog)
            renderCareer(windowElement, catalog, t);
    }
    async function load() {
        state = 'loading';
        refresh();
        try {
            catalog = await fetchCareerCatalog();
            state = 'ready';
        }
        catch {
            state = 'error';
        }
        refresh();
    }
    function open() {
        const alreadyOpen = windows.get(app.id);
        windows.open({
            key: app.id,
            title: t(app.titleKey) ?? app.fallback,
            titleKey: app.titleKey,
            content: () => getTemplateElement(app.template, '.career-content'),
            width: 790,
            height: 870,
        });
        if (alreadyOpen)
            return;
        if (state === 'idle' || state === 'error')
            void load();
        else
            refresh();
    }
    return { open, refresh };
}
