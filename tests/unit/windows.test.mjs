import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    clampPosition, fitWindow, initialOffset, maximizedBounds, nextOffset, resizeBounds, RESIZE_EDGES,
} from '../../src/js/app/window-manager/geometry.js';
import { nextMode } from '../../src/js/app/window-manager/controls.js';

const viewport = { width: 1000, height: 800 };
const start = { left: 50, top: 60, width: 400, height: 300 };

test('the positioning cascade advances and wraps each axis independently', () => {
    assert.deepEqual(initialOffset(), { left: 20, top: 20 });
    assert.deepEqual(nextOffset(initialOffset(), viewport), { left: 40, top: 40 });
    assert.deepEqual(nextOffset({ left: 765, top: 100 }, viewport), { left: 20, top: 120 });
    assert.deepEqual(nextOffset({ left: 100, top: 595 }, viewport), { left: 120, top: 20 });
});

test('moving and fitting a window keeps its controls reachable', () => {
    assert.deepEqual(clampPosition({ left: -5, top: 700 }, start, viewport), { left: 0, top: 500 });
    assert.deepEqual(clampPosition(start, { width: 1200, height: 900 }, viewport), { left: 0, top: 0 });
    assert.deepEqual(fitWindow({ ...start, width: 1200 }, viewport), { ...start, left: 0, width: 996 });
    assert.deepEqual(maximizedBounds(viewport), { left: 0, top: 0, width: 996, height: 796 });
});

test('all resize handles move their designated edges', () => {
    const expected = [
        [50, 70, 400, 290], [50, 60, 410, 300], [50, 60, 400, 310], [60, 60, 390, 300],
        [60, 70, 390, 290], [50, 70, 410, 290], [60, 60, 390, 310], [50, 60, 410, 310],
    ];
    for (const [index, edge] of RESIZE_EDGES.entries()) {
        const [left, top, width, height] = expected[index];
        assert.deepEqual(resizeBounds(start, edge, 10, 10), { left, top, width, height }, edge);
    }
});

test('minimum size preserves the opposite edge on top-left resize', () => {
    assert.deepEqual(resizeBounds(start, 'top-left', 500, 500), { left: 220, top: 160, width: 230, height: 200 });
});

test('minimize and maximize can restore or switch directly', () => {
    assert.equal(nextMode('normal', 'minimized'), 'minimized');
    assert.equal(nextMode('minimized', 'minimized'), 'normal');
    assert.equal(nextMode('minimized', 'maximized'), 'maximized');
    assert.equal(nextMode('maximized', 'minimized'), 'minimized');
    assert.equal(nextMode('maximized', 'maximized'), 'normal');
});
