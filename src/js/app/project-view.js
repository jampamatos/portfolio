import { queryWithin } from './dom.js';
function badge(label, url, variant) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.classList.add('badge', variant);
    link.textContent = label;
    return link;
}
export function renderProjectDetails(element, project, t) {
    const image = queryWithin(element, '.project-image');
    image.src = project.image;
    image.alt = project.title;
    queryWithin(element, '.project-title').textContent = project.title;
    queryWithin(element, '.project-description').textContent = project.details;
    const links = queryWithin(element, '.project-link');
    links.replaceChildren();
    if (project.github)
        links.append(badge(t('projectWindow.github') ?? 'Check it on GitHub', project.github, 'github-badge'));
    if (project.live)
        links.append(badge(t('projectWindow.live') ?? 'Check it Live', project.live, 'live-badge'));
}
function buildProjectCard(project, onOpen) {
    const card = document.createElement('article');
    card.className = 'grid-item';
    card.dataset.projectId = project.id;
    const image = document.createElement('img');
    image.src = project.image;
    image.alt = '';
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
export function renderProjectGrid(element, projects, message, onOpen) {
    const status = queryWithin(element, '.project-status');
    status.textContent = message;
    status.hidden = !message;
    queryWithin(element, '.project-grid').replaceChildren(...projects.map(project => buildProjectCard(project, onOpen)));
}
