import { openAboutWindow } from './app/about.js';
import { createContactFeature } from './app/contact.js';
import { getById } from './app/dom.js';
import { createEmailService } from './app/email.js';
import { createLocalization, detectUserLanguage } from './app/localization.js';
import type { Language } from './app/localization.js';
import { apps, createNavigation } from './app/menus.js';
import { createProjectsFeature } from './app/projects.js';
import { setupShell } from './app/shell.js';
import { startSplashScreen } from './app/splash.js';
import { createWindowManager } from './app/windows.js';

const root = getById('program-manager');
const locale = createLocalization();
const navigation = createNavigation(root, {
    about: () => openAboutWindow(windows, apps.about, locale.t),
    projects: () => projects.open(),
    contact: () => openContact(),
}, locale.t);
const windows = createWindowManager(root, navigation.renderMenu, locale.apply);
const projects = createProjectsFeature(windows, locale.t, apps.projects);
const openContact = createContactFeature(windows, locale.t, apps.contact, createEmailService());

async function setLanguage(language: Language): Promise<boolean | undefined> {
    const applied = await locale.select(language);
    if (!applied) return;
    document.documentElement.lang = applied.language;
    locale.apply(document);
    windows.syncTitles(locale.t);
    projects.refresh();
    return applied.available;
}

setupShell(root, windows, setLanguage);
startSplashScreen(locale.t);
void setLanguage(detectUserLanguage(navigator.language));
void projects.load();
