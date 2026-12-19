import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import { detectUserLanguage, getNestedValue, validateTranslations, withFallback } from '../../src/js/app/localization.js';
import { buildProjects, validateProjectCatalog } from '../../src/js/app/project-catalog.js';
import { catalogFixture, englishFixture } from '../fixtures/content.mjs';

const root = new URL('../../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const json = file => JSON.parse(read(file));
const projectIds = [
    'dndCards', 'chaveXlsLp', 'jampaPortfolio', 'waveOfTheFist', 'catsVsDogs',
    'flaskInvoice', 'rubyNotification', 'dataEngineeringPortfolio', 'jampong', 'fiftyBird',
];

function keysOf(dictionary, prefix = '') {
    return Object.entries(dictionary).flatMap(([key, value]) => {
        const path = prefix ? `${prefix}.${key}` : key;
        return typeof value === 'object' && value ? keysOf(value, path) : [path];
    }).sort();
}

test('catalog model preserves links and sorts without changing source records', () => {
    const projects = buildProjects(catalogFixture, key => getNestedValue(englishFixture, key));
    assert.deepEqual(projects.map(project => project.id), ['first', 'second']);
    assert.equal(projects[0].github, 'https://example.test/first');
    assert.equal(projects[0].title, 'First');
    assert.equal(catalogFixture[0].id, 'second');
});

test('translation lookup handles missing keys and non-string values', () => {
    assert.equal(getNestedValue(englishFixture, 'projects.first.title'), 'First');
    assert.equal(getNestedValue(englishFixture, 'projects.unknown.title'), undefined);
    assert.equal(getNestedValue(englishFixture, 'projects.first'), undefined);
});

test('the original projects all have images, English, Portuguese and Spanish content', () => {
    const catalog = json('src/data/projects.json');
    assert.deepEqual([...catalog].sort((a, b) => a.order - b.order).map(entry => entry.id), projectIds);
    assert.equal(new Set(catalog.map(entry => entry.order)).size, projectIds.length);
    for (const item of catalog) {
        assert.ok(existsSync(new URL(item.image, root)), item.image);
        assert.ok(item.category, item.id);
        assert.ok(item.technologies?.length, item.id);
        assert.ok(item.imageWidth > 0 && item.imageHeight > 0, item.id);
    }

    const expected = keysOf(json('src/locales/en.json'));
    const markup = read('index.html');
    const markupKeys = [...markup.matchAll(/\bdata-i18n(?:-placeholder|-title|-label)="([^"]+)"/g)]
        .map(match => match[1]);
    for (const locale of ['en', 'pt', 'es']) {
        const dictionary = json(`src/locales/${locale}.json`);
        assert.deepEqual(keysOf(dictionary), expected, locale);
        for (const key of markupKeys) {
            assert.ok(getNestedValue(dictionary, key), `${locale} ${key}`);
        }
        for (const { id, category, status } of catalog) {
            if (category) assert.ok(getNestedValue(dictionary, `projectWindow.categories.${category}`));
            if (status) assert.ok(getNestedValue(dictionary, `projectWindow.statuses.${status}`));
            for (const field of ['title', 'summary', 'details']) {
                assert.ok(getNestedValue(dictionary, `projects.${id}.${field}`)?.trim(), `${locale} ${id} ${field}`);
            }
        }
    }
});

test('entrypoints, stylesheets and the résumé exist on the static site', () => {
    const styles = new Set(['src/css/styles.css']);
    for (const pathname of styles) {
        const stylesheet = read(pathname);
        for (const match of stylesheet.matchAll(/@import\s+['"]([^'"]+)['"]/g)) {
            const imported = new URL(match[1], new URL(pathname, root));
            assert.ok(existsSync(imported), match[1]);
            styles.add(imported.pathname.slice(root.pathname.length));
        }
    }
    for (const file of ['src/js/main.js', 'resume.pdf', 'src/assets/portico.png']) {
        assert.ok(existsSync(new URL(file, root)), file);
    }
});

test('translation fallback uses English for unsupported languages or missing keys', () => {
    assert.equal(detectUserLanguage('pt-BR'), 'pt');
    assert.equal(detectUserLanguage('fr-FR'), 'en');
    const primary = validateTranslations({ projects: { first: { title: 'Primeiro' } } });
    const locate = withFallback(primary, englishFixture);
    assert.equal(locate('projects.first.title'), 'Primeiro');
    assert.equal(locate('projects.first.summary'), 'Summary');
    assert.equal(locate('projects.first.unknown'), undefined);
    assert.throws(() => validateTranslations({ projects: [] }), /Invalid translation/);
});

test('catalog validation preserves records and rejects duplicate or unusable entries', () => {
    assert.equal(validateProjectCatalog(catalogFixture).length, 2);
    const [pilot] = validateProjectCatalog(json('src/data/projects.json'));
    assert.equal(pilot.category, 'rpgTool');
    assert.equal(pilot.status, 'inDevelopment');
    assert.ok(pilot.technologies.includes('React'));
    assert.throws(() => validateProjectCatalog([{ ...pilot, technologies: ['  '] }]), /Invalid project technologies/);
    assert.throws(() => validateProjectCatalog([catalogFixture[0], catalogFixture[0]]), /Invalid project entry/);
    assert.throws(() => validateProjectCatalog([{ id: 'bad', image: 'missing.png' }]), /Invalid project entry/);
});
