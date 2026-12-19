import { SPLASH_FADE_MS, SPLASH_HIDE_DELAY_MS, SPLASH_MESSAGES, SPLASH_MESSAGE_INTERVAL_MS } from './constants.js';
import { maybeGetById, queryWithin } from './dom.js';
import type { Translate } from './localization.js';

export function startSplashScreen(desktop: HTMLElement, t: Translate): void {
    const splash = maybeGetById('splash-screen');
    if (!splash) return;
    if (window.location.hash || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        splash.remove();
        return;
    }

    const message = queryWithin<HTMLElement>(splash, '#loading-message');
    const logo = queryWithin<HTMLImageElement>(splash, '.logo-container img');
    if (logo.dataset.src) logo.src = logo.dataset.src;

    splash.hidden = false;
    desktop.inert = true;
    let index = 0;
    const interval = window.setInterval(() => {
        const [id, english] = SPLASH_MESSAGES[index];
        const key = 'splashWindow.' + id;
        message.dataset.i18n = key;
        message.textContent = t(key) ?? english;
        index = (index + 1) % SPLASH_MESSAGES.length;
    }, SPLASH_MESSAGE_INTERVAL_MS);

    let dismissalTimer: number;
    const dismiss = (): void => {
        window.clearInterval(interval);
        window.clearTimeout(dismissalTimer);
        window.removeEventListener('hashchange', dismiss);
        const restoreFocus = document.activeElement === document.body;
        splash.remove();
        desktop.inert = false;
        if (restoreFocus) queryWithin<HTMLElement>(desktop, '.main-window').focus({ preventScroll: true });
    };

    dismissalTimer = window.setTimeout(() => {
        splash.classList.add('hidden');
        dismissalTimer = window.setTimeout(dismiss, SPLASH_FADE_MS);
    }, SPLASH_HIDE_DELAY_MS);
    window.addEventListener('hashchange', dismiss, { once: true });
}
