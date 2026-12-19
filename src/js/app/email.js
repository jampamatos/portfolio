import { EMAILJS_PUBLIC_KEY, EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID } from './constants.js';
export class EmailUnavailableError extends Error {
}
function browserSdk() {
    const sdk = globalThis.emailjs;
    return typeof sdk?.init === 'function' && typeof sdk.sendForm === 'function' ? sdk : undefined;
}
function loadEmailSdk() {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.emailjs.com/dist/email.min.js';
        script.async = true;
        const timeout = window.setTimeout(fail, 8000);
        function fail() {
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
    let initialized;
    let loading;
    return async (form) => {
        const sdk = browserSdk() ?? await (loading ?? (loading = loadEmailSdk().catch(error => {
            loading = undefined;
            throw error;
        })));
        if (sdk !== initialized) {
            sdk.init(EMAILJS_PUBLIC_KEY);
            initialized = sdk;
        }
        await sdk.sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, form);
    };
}
