import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { validateCareerCatalog } from '../../src/js/app/career-catalog.js';
import { getNestedValue } from '../../src/js/app/localization.js';

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const data = read('../../src/data/career.json');

test('career milestones, skills, evidence and languages have text in all three locales', () => {
    const catalog = validateCareerCatalog(data);
    const projects = new Set(read('../../src/data/projects.json').map(project => project.id));
    for (const language of ['en', 'pt', 'es']) {
        const dictionary = read(`../../src/locales/${language}.json`);
        assert.ok(getNestedValue(dictionary, 'careerWindow.profile.areaNames.' + catalog.profile.area));
        for (const id of catalog.profile.interests) {
            assert.ok(getNestedValue(dictionary, 'careerWindow.profile.interestNames.' + id));
        }
        for (const entry of catalog.timeline) {
            if (entry.modality) assert.ok(getNestedValue(dictionary, 'careerWindow.profile.modalities.' + entry.modality));
            if (entry.engagement) assert.ok(getNestedValue(dictionary, 'careerWindow.engagements.' + entry.engagement));
            assert.ok(getNestedValue(dictionary, `careerWindow.timeline.${entry.id}`));
        }
        for (const skill of catalog.competencies) {
            assert.ok(getNestedValue(dictionary, `careerWindow.competencies.${skill.id}.title`));
            for (const evidence of skill.evidence) {
                if ('project' in evidence) {
                    assert.ok(projects.has(evidence.project));
                    assert.ok(getNestedValue(dictionary, `projects.${evidence.project}.title`));
                }
            }
        }
        for (const id of catalog.languages) {
            assert.ok(getNestedValue(dictionary, `careerWindow.languages.${id}.name`));
            assert.ok(getNestedValue(dictionary, `careerWindow.languages.${id}.level`));
        }
        for (const id of catalog.studyAreas) {
            assert.ok(getNestedValue(dictionary, `careerWindow.studyAreas.${id}`));
        }
    }
});

test('career catalog rejects duplicate milestones, invalid periods and unknown evidence', () => {
    const [entry] = data.timeline;
    assert.throws(() => validateCareerCatalog({ ...data, timeline: [entry, entry] }), /Duplicate career entry ID/);
    assert.throws(() => validateCareerCatalog({ ...data, timeline: [{ ...entry, start: '2026-13' }] }), /Invalid career period/);
    assert.throws(() => validateCareerCatalog({ ...data, timeline: [{ ...entry, end: '2026-12' }] }), /Invalid career date range/);
    const competencies = [{ id: 'example', evidence: [{ milestone: 'unknown' }] }];
    assert.throws(() => validateCareerCatalog({ ...data, competencies }), /Invalid career evidence/);
});

test('only certificate milestones accept a certificate document', () => {
    const document = 'https://example.test/certificate';
    const certificate = { id: 'sample', kind: 'certificate', document };
    const catalog = validateCareerCatalog({ ...data, timeline: [...data.timeline, certificate] });
    assert.equal(catalog.timeline.at(-1).document, document);
    const badDocument = { ...certificate, document: 'http://example.test/certificate' };
    assert.throws(() => validateCareerCatalog({ ...data, timeline: [...data.timeline, badDocument] }), /Invalid career document/);
    const documentOnJob = { ...data.timeline[0], document };
    assert.throws(() => validateCareerCatalog({ ...data, timeline: [documentOnJob] }), /Invalid career document/);
});

test('year-only academic periods preserve their precision and logos must be local', () => {
    const catalog = validateCareerCatalog(data);
    const education = catalog.timeline.find(entry => entry.id === 'biology');
    assert.equal(education.start, '2015');
    assert.equal(education.end, '2018');
    const role = { ...data.timeline[0], logo: 'https://example.test/logo.png' };
    assert.throws(() => validateCareerCatalog({ ...data, timeline: [role] }), /Invalid career logo/);
});
