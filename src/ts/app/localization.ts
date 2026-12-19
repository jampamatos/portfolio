import { SUPPORTED_LANGUAGES } from './constants.js';
import { isRecord, readJson } from './read-json.js';

export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export type TranslationDictionary = { [key: string]: string | TranslationDictionary };
export type Translate = (key: string) => string | undefined;

export function detectUserLanguage(locale: string): Language {
    const prefix = locale.toLowerCase().split('-')[0];
    return SUPPORTED_LANGUAGES.find(language => language === prefix) ?? 'en';
}

export function getNestedValue(dictionary: TranslationDictionary, path: string): string | undefined {
    let entry: string | TranslationDictionary = dictionary;
    for (const segment of path.split('.')) {
        if (typeof entry === 'string' || !Object.prototype.hasOwnProperty.call(entry, segment)) return undefined;
        entry = entry[segment];
    }
    return typeof entry === 'string' && entry.trim() ? entry : undefined;
}

export function validateTranslations(value: unknown): TranslationDictionary {
    function valid(entry: unknown): entry is TranslationDictionary {
        return isRecord(entry) && Object.keys(entry).length > 0 &&
            Object.values(entry).every(item => typeof item === 'string' ? Boolean(item.trim()) : valid(item));
    }
    if (!valid(value)) throw new Error('Invalid translation dictionary.');
    return value;
}

export function withFallback(primary: TranslationDictionary | undefined, english: TranslationDictionary | undefined): Translate {
    return key => (primary && getNestedValue(primary, key)) ?? (english && getNestedValue(english, key));
}

function setRichText(element: HTMLElement, text: string): void {
    const fragment = document.createDocumentFragment();
    const formatting = /<strong>([^<>]*)<\/strong>|<a href=['"]resume\.pdf['"] download>([^<>]*)<\/a>/g;
    let cursor = 0;
    for (const match of text.matchAll(formatting)) {
        fragment.append(text.slice(cursor, match.index));
        if (match[1] !== undefined) {
            const strong = document.createElement('strong');
            strong.textContent = match[1];
            fragment.append(strong);
        } else {
            const link = document.createElement('a');
            link.href = 'resume.pdf';
            link.download = '';
            link.textContent = match[2];
            fragment.append(link);
        }
        cursor = match.index + match[0].length;
    }
    fragment.append(text.slice(cursor));
    element.replaceChildren(fragment);
}

function applyLocalization(root: ParentNode, t: Translate): void {
    root.querySelectorAll<HTMLElement>('[data-i18n]').forEach(element => {
        const text = t(element.dataset.i18n ?? '');
        if (text === undefined) return;
        if (element.hasAttribute('data-i18n-rich')) setRichText(element, text);
        else element.textContent = text;
    });

    for (const [suffix, name] of [['placeholder', 'placeholder'], ['label', 'aria-label'], ['title', 'title'], ['alt', 'alt']] as const) {
        root.querySelectorAll(`[data-i18n-${suffix}]`).forEach(element => {
            const text = t(element.getAttribute(`data-i18n-${suffix}`) ?? '');
            if (text !== undefined) element.setAttribute(name, text);
        });
    }
}

export function createLocalization() {
    const cache = new Map<Language, Promise<TranslationDictionary | undefined>>();
    let translate: Translate = () => undefined;
    let generation = 0;
    let applied: Language = 'en';

    function load(language: Language): Promise<TranslationDictionary | undefined> {
        const existing = cache.get(language);
        if (existing) return existing;
        const request = readJson(`src/locales/${language}.json`).then(validateTranslations).catch(() => {
            cache.delete(language);
            return undefined;
        });
        cache.set(language, request);
        return request;
    }

    async function select(language: Language): Promise<{ language: Language; available: boolean } | undefined> {
        const current = ++generation;
        const [primary, english] = await Promise.all([load(language), load('en')]);
        if (current !== generation) return undefined;
        if (primary || english) {
            translate = withFallback(primary, english);
            applied = primary ? language : 'en';
        }
        return { language: applied, available: Boolean(primary) };
    }

    return {
        select,
        t: ((key: string) => translate(key)) satisfies Translate,
        apply: (root: ParentNode) => applyLocalization(root, translate),
    };
}
