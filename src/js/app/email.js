import { EMAILJS_PUBLIC_KEY, EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID } from './constants.js';
export class EmailUnavailableError extends Error {
}
export function createEmailService() {
    let initialized;
    return async (form) => {
        const sdk = globalThis.emailjs;
        if (typeof sdk?.init !== 'function' || typeof sdk.sendForm !== 'function')
            throw new EmailUnavailableError();
        if (sdk !== initialized) {
            sdk.init(EMAILJS_PUBLIC_KEY);
            initialized = sdk;
        }
        await sdk.sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, form);
    };
}
