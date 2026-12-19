import { isRecord, readJson } from './read-json.js';

const milestoneKinds = ['experience', 'education', 'certificate', 'milestone'] as const;
type MilestoneKind = (typeof milestoneKinds)[number];

export interface CareerMilestone {
    id: string;
    kind: MilestoneKind;
    organization?: string;
    start?: string;
    end?: string;
    current?: boolean;
    inProgress?: boolean;
    modality?: string;
    engagement?: 'freelance';
    logo?: string;
    document?: string;
}

type Evidence = { project: string } | { milestone: string };

interface Competency {
    id: string;
    evidence: Evidence[];
}

interface ProfessionalProfile {
    area: string;
    interests: string[];
}

export interface CareerCatalog {
    profile?: ProfessionalProfile;
    timeline: CareerMilestone[];
    competencies: Competency[];
    studyAreas: string[];
    languages: string[];
}

function isId(value: unknown): value is string {
    return typeof value === 'string' && /^[\w-]+$/.test(value);
}

function validateIds(value: unknown): string[] {
    if (!Array.isArray(value) || !value.every(isId)) throw new Error('Invalid career entry IDs.');
    if (new Set(value).size !== value.length) throw new Error('Duplicate career entry ID.');
    return value;
}

function optionalPeriod(value: unknown): string | undefined {
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || !/^[1-9][0-9]{3}(?:-(0[1-9]|1[0-2]))?$/.test(value)) {
        throw new Error('Invalid career period.');
    }
    return value;
}

function optionalDocument(value: unknown): string | undefined {
    if (value === undefined) return undefined;
    if (typeof value === 'string' && /^src\/assets\/(?:[\w-]+\/)*[\w.-]+\.pdf$/i.test(value)) return value;
    if (typeof value === 'string' && value.startsWith('https://')) {
        const url = new URL(value);
        if (!url.username && !url.password) return value;
    }
    throw new Error('Invalid career document.');
}

function parseMilestone(entry: unknown): CareerMilestone {
    if (!isRecord(entry) || !isId(entry.id)) throw new Error('Invalid career milestone.');
    const kind = milestoneKinds.find(value => value === entry.kind);
    if (!kind || (entry.organization !== undefined && (typeof entry.organization !== 'string' || !entry.organization.trim()))
        || (entry.current !== undefined && (kind !== 'experience' || typeof entry.current !== 'boolean'))
        || (entry.inProgress !== undefined && (kind !== 'education' || typeof entry.inProgress !== 'boolean'))
        || (entry.modality !== undefined && (kind !== 'experience' || !isId(entry.modality)))
        || (entry.engagement !== undefined && (kind !== 'experience' || entry.engagement !== 'freelance'))) {
        throw new Error('Invalid career milestone.');
    }
    const start = optionalPeriod(entry.start);
    const end = optionalPeriod(entry.end);
    const from = start?.length === 4 ? start + '-01' : start;
    const to = end?.length === 4 ? end + '-12' : end;
    if ((to && (!from || to < from)) || (entry.current && end)) throw new Error('Invalid career date range.');
    const document = optionalDocument(entry.document);
    if (document && kind !== 'certificate') throw new Error('Invalid career document.');
    const logo = entry.logo;
    if (logo !== undefined && (typeof logo !== 'string' || !entry.organization
        || !/^src\/assets\/(?:[\w-]+\/)*[\w.-]+\.(?:png|webp)$/i.test(logo))) {
        throw new Error('Invalid career logo.');
    }
    return {
        id: entry.id, kind, organization: entry.organization?.trim(), start, end,
        current: entry.current, inProgress: entry.inProgress, modality: entry.modality, engagement: entry.engagement,
        logo, document,
    };
}

function parseEvidence(value: unknown, milestoneIds: Set<string>): Evidence {
    if (isRecord(value)) {
        if (isId(value.project) && value.milestone === undefined) return { project: value.project };
        if (isId(value.milestone) && value.project === undefined && milestoneIds.has(value.milestone)) {
            return { milestone: value.milestone };
        }
    }
    throw new Error('Invalid career evidence.');
}

function parseProfile(value: unknown): ProfessionalProfile | undefined {
    if (value === undefined) return undefined;
    if (!isRecord(value) || !isId(value.area)) throw new Error('Invalid professional profile.');
    return { area: value.area, interests: validateIds(value.interests) };
}

export function validateCareerCatalog(value: unknown): CareerCatalog {
    if (!isRecord(value) || !Array.isArray(value.timeline) || !Array.isArray(value.competencies)) {
        throw new Error('Invalid career catalog.');
    }
    const timeline = value.timeline.map(parseMilestone);
    const milestoneIds = new Set(validateIds(timeline.map(entry => entry.id)));
    const competencies = value.competencies.map((entry: unknown): Competency => {
        if (!isRecord(entry) || !isId(entry.id) || !Array.isArray(entry.evidence) || !entry.evidence.length) {
            throw new Error('Invalid career competency.');
        }
        return { id: entry.id, evidence: entry.evidence.map(item => parseEvidence(item, milestoneIds)) };
    });
    validateIds(competencies.map(entry => entry.id));
    return {
        profile: parseProfile(value.profile), timeline, competencies,
        studyAreas: validateIds(value.studyAreas), languages: validateIds(value.languages),
    };
}

export async function fetchCareerCatalog(): Promise<CareerCatalog> {
    return validateCareerCatalog(await readJson('src/data/career.json'));
}
