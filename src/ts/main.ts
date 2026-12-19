import { openAboutWindow } from './app/about.js';
import { createCareerFeature } from './app/career.js';
import { createContactFeature } from './app/contact.js';
import { getById } from './app/dom.js';
import { createEmailService } from './app/email.js';
import { createLocalization, detectUserLanguage } from './app/localization.js';
import type { Language } from './app/localization.js';
import { apps, createNavigation } from './app/menus.js';
import { createProjectsFeature } from './app/projects.js';
import { createRoutes } from './app/routes.js';
import { setupShell } from './app/shell.js';
import { startSplashScreen } from './app/splash.js';
import { openTerminalWindow } from './app/terminal.js';
import { openWebPage } from './app/web-page.js';
import { createWindowManager } from './app/windows.js';

const root = getById('program-manager');
const locale = createLocalization();
const navigation = createNavigation(root, app => routes.navigate({ app }), locale.t);
const windows = createWindowManager(root, navigation.renderMenu, locale.apply, key => routes.windowClosed(key));
const projects = createProjectsFeature(windows, locale.t, apps.projects, projectId => {
    routes.navigate({ app: 'projects', projectId });
});
const career = createCareerFeature(windows, locale.t, apps.career);
const openContact = createContactFeature(windows, locale.t, apps.contact, createEmailService());
const appActions = {
    about: () => openAboutWindow(windows, apps.about, locale.t, aboutDetail => routes.navigate({ app: 'about', aboutDetail })),
    career: career.open,
    projects: projects.open,
    contact: openContact,
};
const routes = createRoutes(windows, {
    openApp: app => appActions[app](),
    loadCatalog: projects.load,
    openProject: projects.openDetails,
    openAboutDetail: detail => {
        if (detail === 'terminal') openTerminalWindow(windows);
        else openWebPage(windows, detail, locale.t);
    },
});

async function setLanguage(language: Language): Promise<boolean | undefined> {
    const applied = await locale.select(language);
    if (!applied) return;
    document.documentElement.lang = applied.language;
    locale.apply(document);
    windows.syncTitles(locale.t);
    projects.refresh();
    career.refresh();
    return applied.available;
}

setupShell(root, windows, setLanguage);
startSplashScreen(root, locale.t);
void setLanguage(detectUserLanguage(navigator.language));
void projects.load();
routes.start();
