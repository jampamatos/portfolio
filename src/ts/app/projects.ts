import { WINDOW_KEYS } from './constants.js';
import { queryWithin } from './dom.js';
import type { Translate } from './localization.js';
import type { AppDefinition } from './menus.js';
import { buildProjects, fetchProjectCatalog } from './project-catalog.js';
import { renderProjectDetails, renderProjectGrid } from './project-view.js';
import { getTemplateElement } from './templates.js';
import type { ProjectCatalogEntry } from './types.js';
import { updateWindowTitle } from './windows.js';
import type { WindowManager } from './windows.js';

export function createProjectsFeature(
    windows: WindowManager, t: Translate, app: AppDefinition, selectProject: (id: string) => void,
) {
    let catalog: ProjectCatalogEntry[] = [];
    let loading: Promise<boolean> | undefined;
    let loadState: 'loading' | 'ready' | 'error' = 'loading';
    const detailsKey = (id: string) => `${WINDOW_KEYS.projectDetailsPrefix}:${id}`;

    function openDetails(id: string): boolean {
        const entry = catalog.find(item => item.id === id);
        if (!entry) return false;
        const [project] = buildProjects([entry], t);
        windows.open({
            key: detailsKey(project.id), title: project.title, width: 800, height: 500,
            menu: false, minMax: false, className: 'project-details-window',
            content: () => {
                const element = getTemplateElement<HTMLElement>('project-details-template', '.project-details-content');
                renderProjectDetails(element, project, t);
                return element;
            },
        });
        return true;
    }

    function refresh(): void {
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

    function open(): void {
        const alreadyOpen = windows.get(app.id);
        windows.open({
            key: app.id, title: t(app.titleKey) ?? app.fallback, titleKey: app.titleKey,
            content: () => getTemplateElement(app.template, '.projects-window'),
            width: 800, height: 600,
        });
        if (!alreadyOpen) refresh();
    }

    async function loadOnce(): Promise<boolean> {
        try {
            catalog = await fetchProjectCatalog();
            loadState = 'ready';
        } catch {
            loadState = 'error';
        }
        refresh();
        return loadState === 'ready';
    }

    function load(): Promise<boolean> {
        loading ??= loadOnce();
        return loading;
    }

    return { open, openDetails, load, refresh };
}
