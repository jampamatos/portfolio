import { EMAILJS_PUBLIC_KEY, EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID } from './constants.js';

interface EmailSdk {
    init(publicKey: string): void;
    sendForm(service: string, template: string, form: HTMLFormElement): Promise<unknown>;
}

export class EmailUnavailableError extends Error {}

export function createEmailService() {
    let initialized: EmailSdk | undefined;

    return async (form: HTMLFormElement): Promise<void> => {
        const sdk = (globalThis as typeof globalThis & { emailjs?: EmailSdk }).emailjs;
        if (typeof sdk?.init !== 'function' || typeof sdk.sendForm !== 'function') throw new EmailUnavailableError();
        if (sdk !== initialized) {
            sdk.init(EMAILJS_PUBLIC_KEY);
            initialized = sdk;
        }
        await sdk.sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, form);
    };
}
