import { queryWithin } from './dom.js';
import { EmailUnavailableError } from './email.js';
import type { Translate } from './localization.js';
import type { AppDefinition } from './menus.js';
import { getTemplateElement } from './templates.js';
import type { WindowManager } from './windows.js';

const defaultStatus = {
    sending: 'Sending…',
    success: 'Message sent successfully!',
    error: 'Failed to send message. Try again later.',
    unavailable: 'The form is unavailable. Use the email link or try again later.',
};

type Status = keyof typeof defaultStatus;

export function createContactFeature(
    windows: WindowManager,
    t: Translate,
    app: AppDefinition,
    send: (form: HTMLFormElement) => Promise<void>,
) {
    let sending = false;

    function setStatus(element: HTMLElement, status: Status): void {
        const key = `contactWindow.${status}`;
        element.dataset.i18n = key;
        element.textContent = t(key) ?? defaultStatus[status];
    }

    function buildContact(): HTMLElement {
        const content = getTemplateElement<HTMLElement>(app.template, '.contact-content');
        const form = queryWithin<HTMLFormElement>(content, '#contact-form');
        const button = queryWithin<HTMLButtonElement>(form, '[type=submit]');
        const status = queryWithin<HTMLElement>(content, '#status-message');
        button.disabled = sending;
        if (sending) setStatus(status, 'sending');

        form.addEventListener('submit', async event => {
            event.preventDefault();
            if (sending) return;
            sending = true;
            button.disabled = true;
            setStatus(status, 'sending');

            let result: Status;
            try {
                await send(form);
                form.reset();
                result = 'success';
            } catch (error) {
                result = error instanceof EmailUnavailableError ? 'unavailable' : 'error';
            } finally {
                sending = false;
                button.disabled = false;
            }

            setStatus(status, result);
            const active = windows.get(app.id);
            if (active && !active.contains(form)) {
                queryWithin<HTMLButtonElement>(active, '#contact-form [type=submit]').disabled = false;
                setStatus(queryWithin(active, '#status-message'), result);
            }
        });
        return content;
    }

    return () => windows.open({
        key: app.id, title: t(app.titleKey) ?? app.fallback, titleKey: app.titleKey,
        content: buildContact, width: 460, height: 550,
    });
}
