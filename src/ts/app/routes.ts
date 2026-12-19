import { WINDOW_KEYS } from './constants.js';
import { isAppId } from './menus.js';
import type { AppId } from './menus.js';
import { isWebPageId } from './web-page.js';
import type { WebPageId } from './web-page.js';
import type { WindowManager } from './windows.js';

type AppRoute = { app: AppId };
type ProjectRoute = { app: 'projects'; projectId: string };
export type AboutDetail = WebPageId | 'terminal';
type AboutDetailRoute = { app: 'about'; aboutDetail: AboutDetail };
type Route = AppRoute | ProjectRoute | AboutDetailRoute;

interface RouteActions {
    openApp: (app: AppId) => void;
    loadCatalog: () => Promise<boolean>;
    openProject: (id: string) => boolean;
    openAboutDetail: (detail: AboutDetail) => void;
}

const projectIdPattern = /^[\w-]+$/;

function parseHash(hash: string): Route | undefined {
    const [app, detail, ...rest] = hash.slice(1).split('/');
    if (rest.length || !isAppId(app)) return undefined;
    if (detail === undefined) return { app };
    if (app === 'projects' && projectIdPattern.test(detail)) return { app, projectId: detail };
    if (app === 'about' && (detail === 'terminal' || isWebPageId(detail))) return { app, aboutDetail: detail };
    return undefined;
}

function hashFor(route?: Route): string {
    if (!route) return '';
    if ('projectId' in route) return `#projects/${route.projectId}`;
    if ('aboutDetail' in route) return `#about/${route.aboutDetail}`;
    return `#${route.app}`;
}

function keyFor(route: Route): string {
    if ('projectId' in route) return `${WINDOW_KEYS.projectDetailsPrefix}:${route.projectId}`;
    if ('aboutDetail' in route) {
        return route.aboutDetail === 'terminal' ? WINDOW_KEYS.terminal : `${WINDOW_KEYS.webPagePrefix}:${route.aboutDetail}`;
    }
    return route.app;
}

function routeFor(key: string | undefined): Route | undefined {
    if (!key) return undefined;
    if (isAppId(key)) return { app: key };
    if (key === WINDOW_KEYS.terminal) return { app: 'about', aboutDetail: 'terminal' };
    const prefix = `${WINDOW_KEYS.projectDetailsPrefix}:`;
    if (key.startsWith(prefix)) return { app: 'projects', projectId: key.slice(prefix.length) };
    const webPrefix = WINDOW_KEYS.webPagePrefix + ':';
    const webPage = key.startsWith(webPrefix) ? key.slice(webPrefix.length) : undefined;
    if (isWebPageId(webPage)) return { app: 'about', aboutDetail: webPage };
    return undefined;
}

export function createRoutes(windows: WindowManager, actions: RouteActions) {
    let navigation = 0;
    let shown: Route | undefined;

    function writeHash(route: Route | undefined, replace: boolean): void {
        const hash = hashFor(route);
        if (window.location.hash === hash) return;
        const url = new URL(window.location.href);
        url.hash = hash;
        if (replace) window.history.replaceState(window.history.state, '', url);
        else window.history.pushState(window.history.state, '', url);
    }

    function desktop(): void {
        shown = undefined;
        writeHash(undefined, true);
        windows.showDesktop();
    }

    async function show(route: Route | undefined, fromLocation: boolean): Promise<void> {
        const current = ++navigation;
        if (!route) {
            desktop();
            return;
        }

        if ('projectId' in route) {
            const available = await actions.loadCatalog();
            if (current !== navigation) return;
            if (!available) {
                const projects = { app: 'projects' } as const;
                writeHash(projects, true);
                await show(projects, fromLocation);
                return;
            }
        }

        if (fromLocation && shown && ('projectId' in shown || 'aboutDetail' in shown) && keyFor(shown) !== keyFor(route)) {
            windows.close(keyFor(shown));
        }

        if ('projectId' in route) {
            if (!actions.openProject(route.projectId)) {
                desktop();
                return;
            }
        } else if ('aboutDetail' in route) {
            actions.openAboutDetail(route.aboutDetail);
        } else {
            actions.openApp(route.app);
        }
        shown = route;
    }

    function navigate(route: Route): void {
        writeHash(route, false);
        void show(route, false);
    }

    function windowClosed(key: string): void {
        const route = parseHash(window.location.hash);
        if (!route || keyFor(route) !== key) return;

        let next = routeFor(windows.topManagedKey());
        if ('projectId' in route && (windows.isCompact() || windows.get('projects'))) next = { app: 'projects' };
        if ('aboutDetail' in route) next = { app: 'about' };
        writeHash(next, true);
        void show(next, false);
    }

    function start(): void {
        const sync = () => { void show(parseHash(window.location.hash), true); };
        window.addEventListener('hashchange', sync);
        window.addEventListener('resize', () => {
            if (!windows.isCompact() || !shown || window.location.hash !== hashFor(shown) || windows.get(keyFor(shown))) return;
            shown = routeFor(windows.topManagedKey());
            writeHash(shown, true);
        });
        if (window.location.hash) sync();
    }

    return { navigate, start, windowClosed };
}
