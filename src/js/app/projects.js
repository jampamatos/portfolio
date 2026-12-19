import { WINDOW_KEYS } from './constants.js';
import { queryWithin } from './dom.js';
import { buildProjects, fetchProjectCatalog } from './project-catalog.js';
import { renderProjectDetails, renderProjectGrid } from './project-view.js';
import { getTemplateElement } from './templates.js';
import { updateWindowTitle } from './windows.js';
export function createProjectsFeature(windows, t, app, selectProject) {
    let catalog = [];
    let loading;
    let loadState = 'loading';
    const detailsKey = (id) => `${WINDOW_KEYS.projectDetailsPrefix}:${id}`;
    function openDetails(id) {
        const entry = catalog.find(item => item.id === id);
        if (!entry)
            return false;
        const [project] = buildProjects([entry], t);
        windows.open({
            key: detailsKey(project.id), title: project.title, width: 800, height: 500,
            menu: false, minMax: false, className: 'project-details-window',
            content: () => {
                const element = getTemplateElement('project-details-template', '.project-details-content');
                renderProjectDetails(element, project, t);
                return element;
            },
        });
        return true;
    }
    function refresh() {
        const projects = buildProjects(catalog, t);
        const grid = windows.get(app.id);
        if (grid) {
            const message = loadState === 'loading' ? (t('projectWindow.loading') ?? 'Loading projects…')
                : loadState === 'error' ? (t('projectWindow.error') ?? 'Projects could not be loaded. Try again later.')
                    : projects.length === 0 ? (t('projectWindow.empty') ?? 'No projects available.') : '';
            renderProjectGrid(grid, projects, message, selectProject);
        }
        for (const project of projects) {
            const detail = windows.get(detailsKey(project.id));
            if (detail) {
                updateWindowTitle(detail, project.title);
                renderProjectDetails(queryWithin(detail, '.project-details-content'), project, t);
            }
        }
    }
    function open() {
        const alreadyOpen = windows.get(app.id);
        windows.open({
            key: app.id, title: t(app.titleKey) ?? app.fallback, titleKey: app.titleKey,
            content: () => getTemplateElement(app.template, '.projects-window'),
            width: 800, height: 600,
        });
        if (!alreadyOpen)
            refresh();
    }
    async function loadOnce() {
        try {
            catalog = await fetchProjectCatalog();
            loadState = 'ready';
        }
        catch {
            loadState = 'error';
        }
        refresh();
        return loadState === 'ready';
    }
    function load() {
        loading ?? (loading = loadOnce());
        return loading;
    }
    return { open, openDetails, load, refresh };
}
