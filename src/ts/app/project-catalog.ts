import type { Translate } from './localization.js';
import { isRecord, readJson } from './read-json.js';
import type { Project, ProjectCatalogEntry } from './types.js';

function optionalLink(value: unknown): string | undefined {
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) throw new Error('Invalid project link.');
    const url = new URL(value);
    if (url.username || url.password) throw new Error('Invalid project link.');
    return value;
}

function optionalId(value: unknown): string | undefined {
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || !/^[\w-]+$/.test(value)) throw new Error('Invalid project metadata ID.');
    return value;
}

function isDimension(value: unknown): value is number {
    return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function validateProjectCatalog(value: unknown): ProjectCatalogEntry[] {
    if (!Array.isArray(value)) throw new Error('Invalid project catalog.');
    const ids = new Set<string>();
    return value.map((entry: unknown) => {
        if (!isRecord(entry)) throw new Error('Invalid project entry.');
        const { id, order, image, imageWidth, imageHeight, github, live, category, status, technologies } = entry;
        if (typeof id !== 'string' || !/^[\w-]+$/.test(id) || ids.has(id)
            || typeof image !== 'string' || !/^src\/assets\/(?:[\w-]+\/)*[\w-]+\.[\w-]+$/.test(image)
            || (order !== undefined && (typeof order !== 'number' || !Number.isSafeInteger(order) || order < 0))) {
            throw new Error('Invalid project entry.');
        }
        if (technologies !== undefined && (!Array.isArray(technologies)
            || !technologies.every(technology => typeof technology === 'string' && technology.trim()))) {
            throw new Error('Invalid project technologies.');
        }
        ids.add(id);
        return {
            id, order, image,
            imageWidth: isDimension(imageWidth) ? imageWidth : undefined,
            imageHeight: isDimension(imageHeight) ? imageHeight : undefined,
            github: optionalLink(github), live: optionalLink(live),
            category: optionalId(category), status: optionalId(status),
            technologies: technologies?.map(technology => technology.trim()),
        };
    });
}

export async function fetchProjectCatalog(): Promise<ProjectCatalogEntry[]> {
    return validateProjectCatalog(await readJson('src/data/projects.json'));
}

export function buildProjects(catalog: ProjectCatalogEntry[], t: Translate): Project[] {
    const position = (entry: ProjectCatalogEntry) => entry.order ?? Number.MAX_SAFE_INTEGER;
    return [...catalog].sort((a, b) => position(a) - position(b)).map(entry => {
        const key = `projects.${entry.id}`;
        return {
            ...entry,
            title: t(`${key}.title`) ?? entry.id,
            summary: t(`${key}.summary`) ?? '',
            details: t(`${key}.details`) ?? '',
        };
    });
}
