import { MOBILE_BREAKPOINT } from './constants.js';
import { queryWithin } from './dom.js';
import { getTemplateElement } from './templates.js';
import { bindWindowInteractions } from './window-manager/interactions.js';
import { nextMode, readBounds, readInlineBounds, viewportSize, writeBounds } from './window-manager/controls.js';
import type { WindowMode } from './window-manager/controls.js';
import { clampPosition, fitWindow, initialOffset, maximizedBounds, nextOffset } from './window-manager/geometry.js';
import type { Bounds } from './window-manager/geometry.js';

interface WindowOptions {
    key: string;
    title: string;
    titleKey?: string;
    content: (signal: AbortSignal) => Node;
    width: number;
    height: number;
    menu?: boolean;
    minMax?: boolean;
    className?: string;
}

interface WindowRecord {
    element: HTMLElement;
    mode: WindowMode;
    normal: Bounds;
    lifetime: AbortController;
    stopInteraction: () => void;
    opener: HTMLElement | null;
    titleKey?: string;
}

export function updateWindowTitle(element: HTMLElement, title: string): void {
    queryWithin(element, '.title').textContent = title;
}

export function createWindowManager(
    root: HTMLElement,
    renderMenu: (list: HTMLElement) => void,
    localize: (element: HTMLElement) => void,
    onUserClose: (key: string) => void,
) {
    const records = new Map<string, WindowRecord>();
    const compact = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`);
    let offset = initialOffset();
    let activeKey: string | undefined;
    let wasCompact = compact.matches;
    const main = queryWithin<HTMLElement>(root, '.main-window');

    function bringToFront(element: HTMLElement, focus = true): void {
        const highest = [...document.querySelectorAll<HTMLElement>('.window')].reduce((index, other) => {
            return other === element || other.classList.contains('hidden')
                ? index
                : Math.max(index, Number.parseInt(getComputedStyle(other).zIndex, 10) || 1);
        }, 1);
        element.style.zIndex = String(highest + 1);
        if (focus && !element.contains(document.activeElement)) element.focus({ preventScroll: true });
    }

    function setMode(record: WindowRecord, mode: WindowMode): void {
        const { element } = record;
        if (record.mode === 'normal' && !compact.matches) record.normal = readBounds(element);
        record.stopInteraction();
        record.mode = mode;
        element.classList.toggle('minimized', mode === 'minimized');
        if (mode === 'minimized') {
            element.style.width = '';
            element.style.height = '';
        } else if (mode === 'maximized') {
            writeBounds(element, maximizedBounds(viewportSize()));
        } else {
            writeBounds(element, fitWindow(record.normal, viewportSize()));
        }
    }

    function attach(element: HTMLElement, key: string, normal: Bounds, onClose: () => void, titleKey?: string): WindowRecord {
        const lifetime = new AbortController();
        const options = { signal: lifetime.signal };
        const record: WindowRecord = {
            element, mode: 'normal', normal, lifetime, stopInteraction: () => {},
            opener: document.activeElement instanceof HTMLElement ? document.activeElement : null, titleKey,
        };
        element.tabIndex = -1;
        const raise = () => {
            activeKey = key;
            bringToFront(element, false);
        };
        element.addEventListener('pointerdown', raise, options);
        element.addEventListener('focusin', raise, options);
        record.stopInteraction = bindWindowInteractions(element, {
            canDrag: () => !compact.matches && record.mode !== 'maximized',
            canResize: () => !compact.matches && record.mode === 'normal',
            signal: lifetime.signal,
        });

        for (const [button, action] of [['minimize', 'minimized'], ['maximize', 'maximized']] as const) {
            element.querySelector(`.controls .${button}`)?.addEventListener('click', () => {
                if (!compact.matches) setMode(record, nextMode(record.mode, action));
            }, options);
        }
        element.querySelector('.controls .close')?.addEventListener('click', onClose, options);
        return record;
    }

    function close(key: string, returnFocus = false): void {
        const record = records.get(key);
        if (!record) return;
        records.delete(key);
        record.lifetime.abort();
        record.element.remove();
        if (key === activeKey) activeKey = undefined;
        if (returnFocus) {
            const target = record.opener?.isConnected ? record.opener : main;
            target.focus({ preventScroll: true });
        }
    }

    function showDesktop(): void {
        for (const key of records.keys()) close(key);
        bringToFront(main);
    }

    function topManagedKey(): string | undefined {
        if (activeKey && records.has(activeKey)) return activeKey;
        return [...records.entries()].sort((a, b) =>
            Number(b[1].element.style.zIndex) - Number(a[1].element.style.zIndex))[0]?.[0];
    }

    function open(options: WindowOptions): HTMLElement {
        const existing = records.get(options.key);
        if (existing) {
            if (existing.mode === 'minimized') setMode(existing, 'normal');
            activeKey = options.key;
            bringToFront(existing.element);
            return existing.element;
        }
        if (compact.matches) for (const key of records.keys()) close(key);

        const element = getTemplateElement<HTMLElement>('window-template', '.window');
        element.dataset.managedWindow = 'true';
        element.dataset.windowKey = options.key;
        if (options.className) element.classList.add(options.className);
        const title = queryWithin<HTMLElement>(element, '.title');
        title.id = 'window-title-' + options.key;
        element.setAttribute('role', 'region');
        element.setAttribute('aria-labelledby', title.id);
        updateWindowTitle(element, options.title);

        const menu = queryWithin<HTMLElement>(element, '.menu-bar');
        if (options.menu === false) menu.remove();
        else renderMenu(queryWithin(menu, 'ul'));
        if (options.minMax === false) {
            element.querySelectorAll('.controls .minimize, .controls .maximize').forEach(button => button.remove());
        }

        const viewport = viewportSize();
        const initial = { ...offset, width: options.width, height: options.height };
        const normal = compact.matches ? initial : fitWindow(initial, viewport);
        offset = nextOffset(offset, viewport);
        writeBounds(element, normal);
        const record = attach(element, options.key, normal, () => {
            close(options.key, true);
            onUserClose(options.key);
        }, options.titleKey);
        queryWithin(element, '.content').replaceChildren(options.content(record.lifetime.signal));
        records.set(options.key, record);
        root.append(element);
        localize(element);
        activeKey = options.key;
        bringToFront(element);
        return element;
    }

    function setupMain(onClose: () => void): void {
        const viewport = viewportSize();
        const style = getComputedStyle(main);
        const width = parseFloat(style.getPropertyValue('--main-window-width'));
        const height = parseFloat(style.getPropertyValue('--main-window-height'));
        const centered = (screen: ReturnType<typeof viewportSize>) => ({
            left: Math.max(0, (screen.width - width) / 2),
            top: Math.max(0, (screen.height - height) / 2),
            width, height,
        });
        let needsDesktopPosition = compact.matches;
        const normal = needsDesktopPosition ? centered(viewport) : fitWindow(centered(viewport), viewport);
        writeBounds(main, normal);
        const primary = attach(main, 'main', normal, onClose);

        window.addEventListener('resize', () => {
            const viewport = viewportSize();
            const enteringCompact = compact.matches && !wasCompact;
            const leavingCompact = !compact.matches && wasCompact;
            if (enteringCompact) {
                const keep = topManagedKey();
                for (const key of records.keys()) if (key !== keep) close(key);
            }
            for (const record of [primary, ...records.values()]) {
                record.stopInteraction();
                if (compact.matches) {
                    if (enteringCompact && record.mode === 'normal') record.normal = readInlineBounds(record.element);
                    if (enteringCompact && record.mode !== 'normal') {
                        record.mode = 'normal';
                        record.element.classList.remove('minimized');
                        writeBounds(record.element, record.normal);
                    }
                    continue;
                }
                if (record.mode === 'maximized') {
                    writeBounds(record.element, maximizedBounds(viewport));
                } else if (record.mode === 'normal') {
                    const initial = record === primary && needsDesktopPosition
                        ? centered(viewport) : leavingCompact ? record.normal : readBounds(record.element);
                    record.normal = fitWindow(initial, viewport);
                    writeBounds(record.element, record.normal);
                } else {
                    const position = clampPosition(readBounds(record.element), record.element.getBoundingClientRect(), viewport);
                    record.element.style.left = `${position.left}px`;
                    record.element.style.top = `${position.top}px`;
                }
            }
            if (!compact.matches) needsDesktopPosition = false;
            wasCompact = compact.matches;
        });
    }

    function syncTitles(translate: (key: string) => string | undefined): void {
        for (const record of records.values()) {
            if (!record.titleKey) continue;
            const title = translate(record.titleKey);
            if (title) updateWindowTitle(record.element, title);
        }
    }

    return {
        setupMain, open, close, bringToFront, showDesktop, topManagedKey, syncTitles,
        get: (key: string) => records.get(key)?.element,
        isCompact: () => compact.matches,
    };
}

export type WindowManager = ReturnType<typeof createWindowManager>;
