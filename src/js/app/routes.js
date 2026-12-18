import { WINDOW_KEYS } from './constants.js';
import { isAppId } from './menus.js';
const projectIdPattern = /^[\w-]+$/;
function parseHash(hash) {
    const [app, projectId, ...rest] = hash.slice(1).split('/');
    if (rest.length || !isAppId(app))
        return undefined;
    if (projectId === undefined)
        return { app };
    if (app === 'projects' && projectIdPattern.test(projectId))
        return { app, projectId };
    return undefined;
}
function hashFor(route) {
    if (!route)
        return '';
    return 'projectId' in route ? `#projects/${route.projectId}` : `#${route.app}`;
}
function keyFor(route) {
    return 'projectId' in route ? `${WINDOW_KEYS.projectDetailsPrefix}:${route.projectId}` : route.app;
}
function routeFor(key) {
    if (!key)
        return undefined;
    if (isAppId(key))
        return { app: key };
    const prefix = `${WINDOW_KEYS.projectDetailsPrefix}:`;
    if (key.startsWith(prefix))
        return { app: 'projects', projectId: key.slice(prefix.length) };
    return undefined;
}
export function createRoutes(windows, actions) {
    let navigation = 0;
    let shown;
    function writeHash(route, replace) {
        const hash = hashFor(route);
        if (window.location.hash === hash)
            return;
        const url = new URL(window.location.href);
        url.hash = hash;
        if (replace)
            window.history.replaceState(window.history.state, '', url);
        else
            window.history.pushState(window.history.state, '', url);
    }
    function desktop() {
        shown = undefined;
        writeHash(undefined, true);
        windows.showDesktop();
    }
    async function show(route, fromLocation) {
        const current = ++navigation;
        if (!route) {
            desktop();
            return;
        }
        if ('projectId' in route) {
            const available = await actions.loadCatalog();
            if (current !== navigation)
                return;
            if (!available) {
                const projects = { app: 'projects' };
                writeHash(projects, true);
                await show(projects, fromLocation);
                return;
            }
        }
        if (fromLocation && shown && 'projectId' in shown && keyFor(shown) !== keyFor(route)) {
            windows.close(keyFor(shown));
        }
        if ('projectId' in route) {
            if (!actions.openProject(route.projectId)) {
                desktop();
                return;
            }
        }
        else {
            actions.openApp(route.app);
        }
        shown = route;
    }
    function navigate(route) {
        writeHash(route, false);
        void show(route, false);
    }
    function windowClosed(key) {
        const route = parseHash(window.location.hash);
        if (!route || keyFor(route) !== key)
            return;
        const next = 'projectId' in route && (windows.isCompact() || windows.get('projects'))
            ? { app: 'projects' }
            : routeFor(windows.topManagedKey());
        writeHash(next, true);
        void show(next, false);
    }
    function start() {
        const sync = () => { void show(parseHash(window.location.hash), true); };
        window.addEventListener('hashchange', sync);
        window.addEventListener('resize', () => {
            if (!windows.isCompact() || !shown || window.location.hash !== hashFor(shown) || windows.get(keyFor(shown)))
                return;
            shown = routeFor(windows.topManagedKey());
            writeHash(shown, true);
        });
        if (window.location.hash)
            sync();
    }
    return { navigate, start, windowClosed };
}
