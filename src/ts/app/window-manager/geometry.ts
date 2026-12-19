import {
    INITIAL_WINDOW_OFFSET_X, INITIAL_WINDOW_OFFSET_Y, MAXIMIZE_OFFSET,
    MIN_WINDOW_HEIGHT, MIN_WINDOW_WIDTH, WINDOW_OFFSET_INCREMENT,
} from '../constants.js';

export interface Size { width: number; height: number }
export interface Position { left: number; top: number }
export interface Bounds extends Size, Position {}

export const RESIZE_EDGES = [
    'top', 'right', 'bottom', 'left', 'top-left', 'top-right', 'bottom-left', 'bottom-right',
] as const;

export type ResizeEdge = (typeof RESIZE_EDGES)[number];

export function initialOffset(): Position {
    return { left: INITIAL_WINDOW_OFFSET_X, top: INITIAL_WINDOW_OFFSET_Y };
}

export function nextOffset(current: Position, viewport: Size): Position {
    const left = current.left + WINDOW_OFFSET_INCREMENT;
    const top = current.top + WINDOW_OFFSET_INCREMENT;
    const reset = initialOffset();
    return {
        left: left > viewport.width - MIN_WINDOW_WIDTH ? reset.left : left,
        top: top > viewport.height - MIN_WINDOW_HEIGHT ? reset.top : top,
    };
}

export function clampPosition(position: Position, size: Size, viewport: Size): Position {
    return {
        left: Math.min(Math.max(0, position.left), Math.max(0, viewport.width - size.width)),
        top: Math.min(Math.max(0, position.top), Math.max(0, viewport.height - size.height)),
    };
}

export function fitWindow(bounds: Bounds, viewport: Size): Bounds {
    const width = Math.min(bounds.width, Math.max(MIN_WINDOW_WIDTH, viewport.width - MAXIMIZE_OFFSET));
    const height = Math.min(bounds.height, Math.max(MIN_WINDOW_HEIGHT, viewport.height - MAXIMIZE_OFFSET));
    return {
        width,
        height,
        ...clampPosition(bounds, { width: width + MAXIMIZE_OFFSET, height: height + MAXIMIZE_OFFSET }, viewport),
    };
}

export function resizeBounds(start: Bounds, edge: ResizeEdge, dx: number, dy: number): Bounds {
    const fromLeft = edge.includes('left');
    const fromTop = edge.includes('top');
    const width = Math.max(MIN_WINDOW_WIDTH, start.width + (fromLeft ? -dx : edge.includes('right') ? dx : 0));
    const height = Math.max(MIN_WINDOW_HEIGHT, start.height + (fromTop ? -dy : edge.includes('bottom') ? dy : 0));
    return {
        width,
        height,
        left: fromLeft ? start.left + start.width - width : start.left,
        top: fromTop ? start.top + start.height - height : start.top,
    };
}

export function maximizedBounds(viewport: Size): Bounds {
    return { left: 0, top: 0, width: viewport.width - MAXIMIZE_OFFSET, height: viewport.height - MAXIMIZE_OFFSET };
}
