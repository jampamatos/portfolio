import { queryWithin } from './dom.js';
import type { Translate } from './localization.js';
import type { Project } from './types.js';

function projectLink(label: string, url: string): HTMLAnchorElement {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    return link;
}

function setProjectImage(image: HTMLImageElement, project: Project, alt: string): void {
    image.alt = alt;
    image.decoding = 'async';
    if (project.imageWidth && project.imageHeight) {
        image.width = project.imageWidth;
        image.height = project.imageHeight;
    }
    image.src = project.image;
}

export function renderProjectDetails(element: HTMLElement, project: Project, t: Translate): void {
    const image = queryWithin<HTMLImageElement>(element, '.project-image');
    setProjectImage(image, project, project.title);
    queryWithin(element, '.project-title').textContent = project.title;
    queryWithin(element, '.project-description').textContent = project.details;
    const facts = [
        [t('projectWindow.category') ?? 'Category', project.category && t('projectWindow.categories.' + project.category)],
        [t('projectWindow.status') ?? 'Status', project.status && t('projectWindow.statuses.' + project.status)],
        [t('projectWindow.technologies') ?? 'Technologies', project.technologies?.join(', ')],
    ];
    const factList = queryWithin<HTMLElement>(element, '.project-facts');
    factList.replaceChildren(...facts.flatMap(([label, value]) => {
        if (!label || !value) return [];
        const row = document.createElement('div');
        const term = document.createElement('dt');
        const description = document.createElement('dd');
        term.textContent = label;
        description.textContent = value;
        row.append(term, description);
        return [row];
    }));
    factList.hidden = !factList.childElementCount;

    const lead = queryWithin<HTMLElement>(element, '.project-lead');
    lead.textContent = project.summary;
    lead.hidden = !project.summary;
    queryWithin<HTMLElement>(element, '.project-overview').hidden = !project.details;

    const links = queryWithin(element, '.project-link');
    links.replaceChildren();
    if (project.live) {
        const live = projectLink(t('projectWindow.live') ?? 'Check it Live', project.live);
        live.className = 'live-badge';
        links.append(live);
    }
    if (project.github) links.append(projectLink(t('projectWindow.github') ?? 'Check it on GitHub', project.github));
}

function buildProjectCard(project: Project, onOpen: (id: string) => void): HTMLElement {
    const card = document.createElement('article');
    card.className = 'grid-item';
    card.dataset.projectId = project.id;
    const image = document.createElement('img');
    image.loading = 'lazy';
    setProjectImage(image, project, '');
    const title = document.createElement('h4');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'project-card-button';
    button.textContent = project.title;
    button.addEventListener('click', () => onOpen(project.id));
    title.append(button);
    const summary = document.createElement('p');
    summary.textContent = project.summary;
    card.append(image, title, summary);
    return card;
}

export function renderProjectGrid(element: HTMLElement, projects: Project[], message: string, onOpen: (id: string) => void): void {
    const status = queryWithin<HTMLElement>(element, '.project-status');
    status.textContent = message;
    status.hidden = !message;
    queryWithin(element, '.project-grid').replaceChildren(...projects.map(project => buildProjectCard(project, onOpen)));
}
