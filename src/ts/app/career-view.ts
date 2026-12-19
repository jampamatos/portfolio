import type { CareerCatalog, CareerMilestone } from './career-catalog.js';
import { queryWithin } from './dom.js';
import type { Translate } from './localization.js';

function icon(name: string): HTMLSpanElement {
    const element = document.createElement('span');
    element.className = `career-icon career-icon--${name}`;
    element.setAttribute('aria-hidden', 'true');
    return element;
}

function label(tag: 'span' | 'strong' | 'p' | 'h4', text: string, className?: string): HTMLElement {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
}

function dateRange(milestone: CareerMilestone, t: Translate): HTMLElement | undefined {
    if (!milestone.start) return undefined;
    const language = document.documentElement.lang;
    const format = new Intl.DateTimeFormat(language === 'pt' ? 'pt-BR' : language, {
        month: 'long', year: 'numeric', timeZone: 'UTC',
    });
    const period = document.createElement('span');
    period.className = 'career-period';
    function time(value: string): HTMLTimeElement {
        const element = document.createElement('time');
        element.dateTime = value;
        element.textContent = value.length === 4 ? value : format.format(new Date(value + '-01T00:00:00Z'));
        return element;
    }
    period.append(time(milestone.start));
    if (milestone.current) period.append(' – ', t('careerWindow.present') ?? 'Present');
    else if (milestone.end) {
        period.append(' – ', time(milestone.end));
        if (milestone.inProgress) period.append(' (' + (t('careerWindow.expected') ?? 'expected') + ')');
    }
    return period;
}

function milestoneIcon(milestone: CareerMilestone): HTMLElement {
    if (!milestone.logo) return icon(milestone.kind);
    const image = document.createElement('img');
    image.src = milestone.logo;
    image.alt = '';
    image.width = 21;
    image.height = 21;
    image.className = 'career-organization-logo';
    return image;
}

function eventHeader(milestone: CareerMilestone, title: string, t: Translate, expandable: boolean): HTMLElement {
    const heading = document.createElement(expandable ? 'summary' : 'div');
    heading.className = 'career-event-heading';
    const text = document.createElement('span');
    const name = document.createElement('span');
    name.className = 'career-event-name';
    const isExperience = milestone.kind === 'experience';
    name.append(label('strong', isExperience ? milestone.organization ?? title : title));
    if (milestone.current) {
        name.append(label('span', t('careerWindow.current') ?? 'Current', 'career-current'));
    } else if (milestone.inProgress) {
        name.append(label('span', t('careerWindow.inProgress') ?? 'In progress', 'career-in-progress'));
    }
    text.append(name);

    const meta = document.createElement('span');
    meta.className = 'career-event-meta';
    if (!isExperience && milestone.organization) meta.append(label('span', milestone.organization));
    const engagement = milestone.engagement && t('careerWindow.engagements.' + milestone.engagement);
    if (engagement) meta.append(label('span', engagement));
    const date = dateRange(milestone, t);
    if (date) meta.append(date);
    if (meta.childElementCount) text.append(meta);
    heading.append(milestoneIcon(milestone), text);
    return heading;
}

function modalityLabel(milestone: CareerMilestone | undefined, t: Translate): string | undefined {
    return milestone?.modality ? t('careerWindow.profile.modalities.' + milestone.modality) : undefined;
}

function renderTimeline(root: HTMLElement, catalog: CareerCatalog, t: Translate): void {
    const list = queryWithin(root, '.career-timeline');
    const previous = new Map([...list.querySelectorAll<HTMLElement>('[data-milestone]')].map(item => [
        item.dataset.milestone, item.querySelector('details')?.open,
    ]));
    const items = catalog.timeline.flatMap(milestone => {
        const title = t('careerWindow.timeline.' + milestone.id);
        if (!title) return [];
        const item = document.createElement('li');
        item.dataset.milestone = milestone.id;
        item.tabIndex = -1;
        const modality = modalityLabel(milestone, t);
        const expandable = milestone.kind === 'experience' && Boolean(milestone.organization || modality);
        const header = eventHeader(milestone, title, t, expandable);

        if (expandable) {
            const details = document.createElement('details');
            details.open = previous.get(milestone.id) ?? Boolean(milestone.current);
            const body = document.createElement('div');
            body.className = 'career-event-body';
            if (milestone.organization) body.append(label('span', title));
            if (modality) {
                const caption = t('careerWindow.profile.modality') ?? 'Work arrangement';
                body.append(label('span', caption + ' · ' + modality, 'career-period'));
            }
            details.append(header, body);
            item.append(details);
        } else {
            item.append(header);
        }
        return [item];
    });
    list.replaceChildren(...items);
    queryWithin<HTMLElement>(root, '.career-timeline-panel').hidden = !items.length;
}

function fact(name: string, value: string): HTMLDivElement {
    const entry = document.createElement('div');
    const term = document.createElement('dt');
    const definition = document.createElement('dd');
    term.textContent = name;
    definition.textContent = value;
    entry.append(term, definition);
    return entry;
}

function renderProfile(root: HTMLElement, catalog: CareerCatalog, t: Translate): void {
    const translation = (key: string) => t('careerWindow.profile.' + key);
    const area = catalog.profile?.area;
    const interests = catalog.profile?.interests
        .map(id => translation('interestNames.' + id)).filter(Boolean).join(', ');
    const facts = [
        [translation('area'), area ? translation('areaNames.' + area) : undefined],
        [translation('interests'), interests],
    ];
    const list = queryWithin(root, '.career-facts');
    list.replaceChildren(...facts.flatMap(([name, value]) => name && value ? [fact(name, value)] : []));
    queryWithin<HTMLElement>(root, '.career-profile-panel').hidden = !list.childElementCount;
}

function evidenceButton(root: HTMLElement, milestone: string, t: Translate): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'career-button';
    button.append(icon('timeline'), t('careerWindow.viewExperience') ?? 'View experience');
    button.addEventListener('click', () => {
        const entry = [...root.querySelectorAll<HTMLElement>('[data-milestone]')]
            .find(item => item.dataset.milestone === milestone);
        if (!entry) return;
        const details = entry.querySelector('details');
        if (details) details.open = true;
        entry.scrollIntoView({ block: 'nearest' });
        (entry.querySelector<HTMLElement>('summary') ?? entry).focus({ preventScroll: true });
    });
    return button;
}

function renderCompetencies(root: HTMLElement, catalog: CareerCatalog, t: Translate): void {
    const list = queryWithin(root, '.career-competencies');
    list.replaceChildren(...catalog.competencies.flatMap(({ id, evidence }) => {
        const title = t(`careerWindow.competencies.${id}.title`);
        if (!title) return [];
        const links = document.createElement('div');
        links.className = 'career-evidence';
        for (const reference of evidence) {
            if ('project' in reference) {
                const title = t(`projects.${reference.project}.title`);
                if (!title) continue;
                const link = document.createElement('a');
                link.className = 'career-button';
                link.href = `#projects/${reference.project}`;
                link.append(icon('folder'), title);
                links.append(link);
            } else if (t(`careerWindow.timeline.${reference.milestone}`)) {
                links.append(evidenceButton(root, reference.milestone, t));
            }
        }
        if (!links.childElementCount) return [];
        const item = document.createElement('li');
        const description = t(`careerWindow.competencies.${id}.description`);
        item.append(label('h4', title));
        if (description) item.append(label('p', description));
        item.append(links);
        return [item];
    }));

    const studies = queryWithin(root, '.career-studies');
    studies.replaceChildren(...catalog.studyAreas.flatMap(id => {
        const title = t(`careerWindow.studyAreas.${id}`);
        if (!title) return [];
        const item = document.createElement('li');
        item.textContent = title;
        return [item];
    }));
    queryWithin<HTMLElement>(root, '.career-studies-panel').hidden = !studies.childElementCount;
    queryWithin<HTMLElement>(root, '.career-competencies-panel').hidden = !list.childElementCount && !studies.childElementCount;
}

function renderLanguages(root: HTMLElement, catalog: CareerCatalog, t: Translate): void {
    const list = queryWithin(root, '.career-languages');
    list.replaceChildren(...catalog.languages.flatMap(id => {
        const name = t(`careerWindow.languages.${id}.name`);
        const level = t(`careerWindow.languages.${id}.level`);
        if (!name || !level) return [];
        return [fact(name, level)];
    }));
    queryWithin<HTMLElement>(root, '.career-languages-panel').hidden = !list.childElementCount;
}

function renderCertificates(root: HTMLElement, catalog: CareerCatalog, t: Translate): void {
    const list = queryWithin(root, '.career-certificates');
    list.replaceChildren(...catalog.timeline.flatMap(entry => {
        const title = t(`careerWindow.timeline.${entry.id}`);
        if (entry.kind !== 'certificate' || !entry.document || !title) return [];
        const link = document.createElement('a');
        link.href = entry.document;
        link.className = 'career-button';
        if (entry.document.startsWith('https://')) {
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
        }
        link.append(icon('certificate'), title);
        const item = document.createElement('li');
        item.append(link);
        return [item];
    }));
    queryWithin<HTMLElement>(root, '.career-certificates-panel').hidden = !list.childElementCount;
}

export function renderCareer(root: HTMLElement, catalog: CareerCatalog, t: Translate): void {
    const current = catalog.timeline.find(entry => entry.kind === 'experience' && entry.current);
    const title = current && t('careerWindow.timeline.' + current.id);
    const headline = queryWithin<HTMLElement>(root, '.career-headline');
    headline.hidden = !title;
    headline.textContent = title ?? '';
    renderTimeline(root, catalog, t);
    renderProfile(root, catalog, t);
    renderCompetencies(root, catalog, t);
    renderLanguages(root, catalog, t);
    renderCertificates(root, catalog, t);
}
