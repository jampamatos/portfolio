import { EMAILJS_PUBLIC_KEY, EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID } from './constants.js';

interface EmailSdk {
    init(publicKey: string): void;
    sendForm(service: string, template: string, form: HTMLFormElement): Promise<unknown>;
}

export class EmailUnavailableError extends Error {}

function browserSdk(): EmailSdk | undefined {
    const sdk = (globalThis as typeof globalThis & { emailjs?: EmailSdk }).emailjs;
    return typeof sdk?.init === 'function' && typeof sdk.sendForm === 'function' ? sdk : undefined;
}

function loadEmailSdk(): Promise<EmailSdk> {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.emailjs.com/dist/email.min.js';
        script.async = true;
        const timeout = window.setTimeout(fail, 8000);

        function fail(): void {
            window.clearTimeout(timeout);
            script.remove();
            reject(new EmailUnavailableError());
        }

        script.addEventListener('load', () => {
            const sdk = browserSdk();
            if (!sdk) {
                fail();
                return;
            }
            window.clearTimeout(timeout);
            script.removeEventListener('error', fail);
            resolve(sdk);
        }, { once: true });
        script.addEventListener('error', fail, { once: true });
        document.head.append(script);
    });
}

export function createEmailService() {
    let initialized: EmailSdk | undefined;
    let loading: Promise<EmailSdk> | undefined;

    return async (form: HTMLFormElement): Promise<void> => {
        const sdk = browserSdk() ?? await (loading ??= loadEmailSdk().catch(error => {
            loading = undefined;
            throw error;
        }));
        if (sdk !== initialized) {
            sdk.init(EMAILJS_PUBLIC_KEY);
            initialized = sdk;
        }
        await sdk.sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, form);
    };
}
