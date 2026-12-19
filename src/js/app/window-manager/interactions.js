import { clampPosition, RESIZE_EDGES, resizeBounds } from './geometry.js';
import { readBounds, viewportSize, writeBounds } from './controls.js';
export function bindWindowInteractions(element, { canDrag, canResize, signal }) {
    let active;
    function stop() {
        active?.abort();
        active = undefined;
    }
    function start(event, edge) {
        if (!event.isPrimary || event.button !== 0 || !(edge ? canResize() : canDrag()))
            return;
        stop();
        const viewport = viewportSize();
        const startBounds = readBounds(element);
        const startSize = { width: element.offsetWidth, height: element.offsetHeight };
        active = new AbortController();
        const options = { signal: active.signal };
        const pointerId = event.pointerId;
        document.addEventListener('pointermove', move => {
            if (move.pointerId !== pointerId)
                return;
            const dx = move.clientX - event.clientX;
            const dy = move.clientY - event.clientY;
            if (edge) {
                writeBounds(element, resizeBounds(startBounds, edge, dx, dy));
            }
            else {
                const position = clampPosition({ left: startBounds.left + dx, top: startBounds.top + dy }, startSize, viewport);
                element.style.left = `${position.left}px`;
                element.style.top = `${position.top}px`;
            }
        }, options);
        for (const type of ['pointerup', 'pointercancel']) {
            document.addEventListener(type, end => { if (end.pointerId === pointerId)
                stop(); }, options);
        }
        window.addEventListener('blur', stop, options);
        event.preventDefault();
    }
    element.querySelector('.title-bar')?.addEventListener('pointerdown', event => {
        if (event.target instanceof Element && !event.target.closest('.controls'))
            start(event);
    }, { signal });
    for (const edge of RESIZE_EDGES) {
        element.querySelector(`.resize-handle.${edge}`)
            ?.addEventListener('pointerdown', event => start(event, edge), { signal });
    }
    signal.addEventListener('abort', stop, { once: true });
    return stop;
}
