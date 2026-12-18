import { queryWithin } from './dom.js';
import { EmailUnavailableError } from './email.js';
import { getTemplateElement } from './templates.js';
const defaultStatus = {
    sending: 'Sending…',
    success: 'Message sent successfully!',
    error: 'Failed to send message. Try again later.',
    unavailable: 'The form is unavailable. Use the email link or try again later.',
};
export function createContactFeature(windows, t, app, send) {
    let sending = false;
    function setStatus(element, status) {
        const key = `contactWindow.${status}`;
        element.dataset.i18n = key;
        element.textContent = t(key) ?? defaultStatus[status];
    }
    function buildContact() {
        const content = getTemplateElement(app.template, '.contact-content');
        const form = queryWithin(content, '#contact-form');
        const button = queryWithin(form, '[type=submit]');
        const status = queryWithin(content, '#status-message');
        button.disabled = sending;
        if (sending)
            setStatus(status, 'sending');
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (sending)
                return;
            sending = true;
            button.disabled = true;
            setStatus(status, 'sending');
            let result;
            try {
                await send(form);
                form.reset();
                result = 'success';
            }
            catch (error) {
                result = error instanceof EmailUnavailableError ? 'unavailable' : 'error';
            }
            finally {
                sending = false;
                button.disabled = false;
            }
            setStatus(status, result);
            const active = windows.get(app.id);
            if (active && !active.contains(form)) {
                queryWithin(active, '#contact-form [type=submit]').disabled = false;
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
