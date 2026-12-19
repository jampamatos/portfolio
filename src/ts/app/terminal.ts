import { WINDOW_KEYS } from './constants.js';
import { queryWithin } from './dom.js';
import { getTemplateElement } from './templates.js';
import type { WindowManager } from './windows.js';

const transcript = [
    { prompt: 'C:\\JAMPINDOWS> ', command: 'wsl' },
    'Starting WSL...',
    '',
    "Yes, I know. A Windows-inspired portfolio with a Linux terminal. I'm a complicated person.",
    '',
    { prompt: 'visitor@jampindows:~$ ', command: 'sudo apt install jampa' },
    '',
    'Searching for candidate...',
    '   Candidate found.',
    '',
    '   Package: jampa',
    '   Architecture: human',
    '   Maintainer: João Paulo Matos',
    '   Dependencies:',
    '     customer-support',
    '     curiosity',
    '     open-source-enthusiasm',
    '     two-dogs',
] as const;

function pause(milliseconds: number, signal: AbortSignal): Promise<void> {
    signal.throwIfAborted();
    return new Promise((resolve, reject) => {
        const timer = window.setTimeout(() => {
            signal.removeEventListener('abort', cancel);
            resolve();
        }, milliseconds);
        function cancel(): void {
            window.clearTimeout(timer);
            reject(signal.reason);
        }
        signal.addEventListener('abort', cancel, { once: true });
    });
}

function scrollToLatest(element: HTMLElement): void {
    const scroll = element.closest<HTMLElement>('.content');
    if (scroll) scroll.scrollTop = scroll.scrollHeight;
}

async function printTranscript(output: HTMLElement, signal: AbortSignal): Promise<void> {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        output.textContent = transcript.map(line => typeof line === 'string' ? line : line.prompt + line.command).join('\n');
        return;
    }

    for (const line of transcript) {
        if (typeof line === 'string') {
            output.append(line + '\n');
            scrollToLatest(output);
            await pause(line ? 135 : 65, signal);
        } else {
            const typed = document.createTextNode('');
            output.append(line.prompt, typed);
            for (const character of line.command) {
                await pause(37, signal);
                typed.appendData(character);
            }
            output.append('\n');
            scrollToLatest(output);
            await pause(290, signal);
        }
    }
}

function createTerminal(signal: AbortSignal): HTMLElement {
    const terminal = getTemplateElement('terminal-template', '.terminal-screen');
    const output = queryWithin<HTMLElement>(terminal, '.terminal-transcript');
    const confirmation = queryWithin<HTMLFormElement>(terminal, '.terminal-confirmation');
    const question = queryWithin(confirmation, '.terminal-question');
    const input = queryWithin<HTMLInputElement>(confirmation, 'input');
    const retry = queryWithin(confirmation, '.terminal-retry');
    const result = queryWithin<HTMLElement>(terminal, '.terminal-result');
    const profile = queryWithin<HTMLAnchorElement>(result, 'a');

    let profileTimer: number | undefined;
    function cancelProfileOpen(): void {
        window.clearTimeout(profileTimer);
        profileTimer = undefined;
    }

    function focusAnswer(): void {
        input.focus({ preventScroll: true });
        scrollToLatest(terminal);
    }

    function reply(): void {
        if (confirmation.hidden) return;
        const answer = input.value;
        input.value = '';
        if (!/^[ya]$/i.test(answer)) {
            retry.textContent = 'Wrong choice. Try again.';
            focusAnswer();
            return;
        }

        output.textContent = (output.textContent ?? '').trimEnd() + '\n\n' + question.textContent + ' ' + answer.toUpperCase();
        confirmation.hidden = true;
        result.hidden = false;
        profile.focus({ preventScroll: true });
        scrollToLatest(terminal);
        profileTimer = window.setTimeout(() => {
            profileTimer = undefined;
            window.open(profile.href, '_blank', 'noopener,noreferrer');
        }, 1000);
    }

    terminal.addEventListener('click', () => {
        if (confirmation.hidden || document.activeElement === input || document.getSelection()?.isCollapsed === false) return;
        focusAnswer();
    }, { signal });
    input.addEventListener('input', event => {
        if (!(event as InputEvent).isComposing && input.value) reply();
    }, { signal });
    input.addEventListener('compositionend', () => {
        if (input.value) reply();
    }, { signal });
    confirmation.addEventListener('submit', event => {
        event.preventDefault();
        reply();
    }, { signal });
    signal.addEventListener('abort', cancelProfileOpen, { once: true });
    profile.addEventListener('click', cancelProfileOpen, { signal });
    profile.addEventListener('auxclick', cancelProfileOpen, { signal });

    void printTranscript(output, signal).then(() => {
        if (signal.aborted) return;
        confirmation.hidden = false;
        if (terminal.closest('.window')?.contains(document.activeElement)) input.focus({ preventScroll: true });
        scrollToLatest(terminal);
    }, error => {
        if (!signal.aborted) throw error;
    });
    return terminal;
}

export function openTerminalWindow(windows: WindowManager): void {
    windows.open({
        key: WINDOW_KEYS.terminal,
        title: 'Jampa Terminal',
        content: createTerminal,
        width: 690,
        height: 625,
        menu: false,
        className: 'terminal-window',
    });
}
