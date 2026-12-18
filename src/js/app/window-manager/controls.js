export function nextMode(previous, action) {
    return previous === action ? 'normal' : action;
}
export function viewportSize() {
    return { width: window.innerWidth, height: window.innerHeight };
}
export function readBounds(element) {
    const style = getComputedStyle(element);
    return {
        left: element.offsetLeft,
        top: element.offsetTop,
        width: parseFloat(style.width),
        height: parseFloat(style.height),
    };
}
export function readInlineBounds(element) {
    return {
        left: parseFloat(element.style.left), top: parseFloat(element.style.top),
        width: parseFloat(element.style.width), height: parseFloat(element.style.height),
    };
}
export function writeBounds(element, bounds) {
    element.style.left = `${bounds.left}px`;
    element.style.top = `${bounds.top}px`;
    element.style.width = `${bounds.width}px`;
    element.style.height = `${bounds.height}px`;
}
