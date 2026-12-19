export const MIN_WINDOW_WIDTH = 230;
export const MIN_WINDOW_HEIGHT = 200;
export const WINDOW_OFFSET_INCREMENT = 20;
export const MAXIMIZE_OFFSET = 4;
export const INITIAL_WINDOW_OFFSET_X = 20;
export const INITIAL_WINDOW_OFFSET_Y = 20;
export const MOBILE_BREAKPOINT = 1024;

export const WINDOW_KEYS = {
    about: 'about',
    career: 'career',
    contact: 'contact',
    projects: 'projects',
    terminal: 'terminal',
    projectDetailsPrefix: 'project',
    webPagePrefix: 'web',
} as const;

export const TITLE_KEYS = {
    about: 'labels.aboutMe',
    career: 'labels.career',
    contact: 'labels.contact',
    projects: 'labels.projects',
} as const;

export const EMAILJS_PUBLIC_KEY = 'X6AgiUWnj6pe7fYLf';
export const EMAILJS_SERVICE_ID = 'portfolio_contact';
export const EMAILJS_TEMPLATE_ID = 'template_ebyt5cb';

export const EXIT_REDIRECT_URL = 'https://watchbutdonotlearn.github.io/';

export const SUPPORTED_LANGUAGES = ['en', 'pt', 'es'] as const;

export const SPLASH_MESSAGES = [
    ['initializing', 'Initializing Jampindows 98 Environment...'],
    ['starting', 'Starting Very Modern UI...'],
    ['icons', 'Loading Icons and Shortcuts...'],
    ['connecting', 'Connecting to the Webs...'],
    ['nostalgia', 'Syncing Nostalgia Levels...'],
    ['ready', 'Ready to Explore!'],
] as const;

export const SPLASH_MESSAGE_INTERVAL_MS = 450;
export const SPLASH_HIDE_DELAY_MS = 3000;
export const SPLASH_FADE_MS = 200;
