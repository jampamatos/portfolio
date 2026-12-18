import { WINDOW_KEYS } from './constants.js';
import type { Translate } from './localization.js';
import type { AppDefinition } from './menus.js';
import { buildProjects, fetchProjectCatalog } from './project-catalog.js';
import { renderProjectDetails, renderProjectGrid } from './project-view.js';
import { getTemplateElement } from './templates.js';
import type { Project, ProjectCatalogEntry } from './types.js';
import { updateWindowTitle } from './windows.js';
import type { WindowManager } from './windows.js';

export function createProjectsFeature(windows: WindowManager, t: Translate, app: AppDefinition) {
    let catalog: ProjectCatalogEntry[] = [];
    let loadState: 'loading' | 'ready' | 'error' = 'loading';
    const detailsKey = (id: string) => `${WINDOW_KEYS.projectDetailsPrefix}:${id}`;

    function openDetails(project: Project): void {
        windows.open({
            key: detailsKey(project.id), title: project.title, width: 800, height: 500,
            menu: false, minMax: false, className: 'project-details-window',
            content: () => {
                const element = getTemplateElement<HTMLElement>('project-details-template', '.project-details-content');
                renderProjectDetails(element, project, t);
                return element;
            },
            onClose: () => { if (windows.isCompact()) open(); },
        });
    }

    function refresh(): void {
        const projects = buildProjects(catalog, t);
        const grid = windows.get(app.id);
        if (grid) {
            const message = loadState === 'loading' ? (t('projectWindow.loading') ?? 'Loading projects…')
                : loadState === 'error' ? (t('projectWindow.error') ?? 'Projects could not be loaded. Try again later.')
                : projects.length === 0 ? (t('projectWindow.empty') ?? 'No projects available.') : '';
            renderProjectGrid(grid, projects, message, openDetails);
        }
        for (const project of projects) {
            const detail = windows.get(detailsKey(project.id));
            if (detail) {
                updateWindowTitle(detail, project.title);
                renderProjectDetails(detail, project, t);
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

    async function load(): Promise<void> {
        try {
            catalog = await fetchProjectCatalog();
            loadState = 'ready';
        } catch {
            loadState = 'error';
        }
        refresh();
    }

    return { open, load, refresh };
}
