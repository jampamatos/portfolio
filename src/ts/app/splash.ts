import { SPLASH_HIDE_DELAY_MS, SPLASH_MESSAGES, SPLASH_MESSAGE_INTERVAL_MS } from './constants.js';
import { maybeGetById } from './dom.js';
import type { Translate } from './localization.js';

export function startSplashScreen(t: Translate): void {
    const splash = maybeGetById('splash-screen');
    const message = maybeGetById('loading-message');
    if (!splash || !message) return;

    let index = 0;
    const interval = window.setInterval(() => {
        const [id, english] = SPLASH_MESSAGES[index];
        const key = `splashWindow.${id}`;
        message.dataset.i18n = key;
        message.textContent = t(key) ?? english;
        index = (index + 1) % SPLASH_MESSAGES.length;
    }, SPLASH_MESSAGE_INTERVAL_MS);

    window.setTimeout(() => {
        window.clearInterval(interval);
        splash.classList.add('hidden');
        window.setTimeout(() => splash.remove(), 1000);
    }, SPLASH_HIDE_DELAY_MS);
}
