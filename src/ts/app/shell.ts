import { EXIT_REDIRECT_URL, SUPPORTED_LANGUAGES } from './constants.js';
import { getById, queryWithin } from './dom.js';
import type { Language } from './localization.js';
import type { WindowManager } from './windows.js';

export function setupShell(root: HTMLElement, windows: WindowManager, selectLanguage: (language: Language) => Promise<boolean | undefined>): void {
    const exit = getById('exit-popup');
    const locales = getById('localization-popup');
    const languageStatus = queryWithin<HTMLElement>(locales, '.language-status');
    const exitCancel = getById<HTMLButtonElement>('exit-no');
    const languageButton = queryWithin<HTMLButtonElement>(root, '.localization-button');
    const exitButton = queryWithin<HTMLButtonElement>(root, '.main-window .controls .close');
    let openDialog: HTMLElement | undefined;
    let opener: HTMLElement | undefined;

    function closeDialog(): void {
        if (!openDialog) return;
        openDialog.classList.add('hidden');
        openDialog = undefined;
        root.inert = false;
        opener?.focus({ preventScroll: true });
        opener = undefined;
    }

    function show(dialog: HTMLElement, trigger: HTMLElement, initialFocus: HTMLElement): void {
        closeDialog();
        openDialog = dialog;
        opener = trigger;
        root.inert = true;
        dialog.classList.remove('hidden');
        windows.bringToFront(dialog, false);
        initialFocus.focus({ preventScroll: true });
    }

    window.addEventListener('hashchange', closeDialog);
    windows.setupMain(() => show(exit, exitButton, exitCancel));
    languageButton.addEventListener('click', () => {
        languageStatus.hidden = true;
        show(locales, languageButton, queryWithin(locales, '.localization-option'));
    });
    exitCancel.addEventListener('click', closeDialog);
    getById('exit-yes').addEventListener('click', () => { window.location.href = EXIT_REDIRECT_URL; });

    for (const dialog of [exit, locales]) {
        queryWithin(dialog, '.controls .close').addEventListener('click', closeDialog);
        dialog.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeDialog();
            } else if (event.key === 'Tab') {
                const buttons = [...dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
                const first = buttons[0];
                const last = buttons[buttons.length - 1];
                if (event.shiftKey && document.activeElement === first && last) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last && first) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    }

    locales.querySelectorAll<HTMLButtonElement>('.localization-option').forEach(button => {
        button.addEventListener('click', async () => {
            const language = SUPPORTED_LANGUAGES.find(item => item === button.dataset.lang);
            if (!language) return;
            const available = await selectLanguage(language);
            if (openDialog !== locales || available === undefined) return;
            if (available) closeDialog();
            else languageStatus.hidden = false;
        });
    });
}
