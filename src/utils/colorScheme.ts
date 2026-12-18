import { readThemeFromStorage } from './config';

export type ColorScheme = 'dark' | 'light';
export type ThemePreference = 'auto' | ColorScheme;

export const COLOR_SCHEME_CHANGED_MSG = 'COLOR_SCHEME_CHANGED';
export const OFFSCREEN_DOCUMENT_PATH = 'offscreen.html';
export const DEFAULT_POLL_INTERVAL_MS = 3000;

let offscreenQueue: Promise<void> = Promise.resolve();

function enqueueOffscreen(task: () => Promise<void>) {
  offscreenQueue = offscreenQueue.then(task, task);
  return offscreenQueue;
}

export function normalizeTheme(value: unknown): ThemePreference {
  if (value === 'light' || value === 'dark') {
    return value;
  }
  return 'auto';
}

export function setToolbarIcon(scheme: ColorScheme) {
  chrome.action.setIcon({
    path:
      scheme === 'dark'
        ? {
            '16': '/icons/qbm16-dark.png',
            '32': '/icons/qbm32-dark.png',
          }
        : {
            '16': '/icons/qbm16.png',
            '32': '/icons/qbm32.png',
          },
  });
}

async function getOffscreenContexts() {
  return chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
  });
}

export function setupOffscreenDocument(path = OFFSCREEN_DOCUMENT_PATH) {
  return enqueueOffscreen(async () => {
    const offscreenUrl = chrome.runtime.getURL(path);
    const existingContexts = await getOffscreenContexts();
    if (existingContexts.some((ctx) => ctx.documentUrl === offscreenUrl)) {
      return;
    }
    // Chromium allows only one offscreen document per extension; close any legacy document (e.g. off_screen.html from 0.7.1) first.
    if (existingContexts.length > 0) {
      await chrome.offscreen.closeDocument();
    }
    await chrome.offscreen.createDocument({
      url: path,
      reasons: ['MATCH_MEDIA'],
      justification: 'listen to system light/dark mode change',
    });
  });
}

export function closeOffscreenDocument() {
  return enqueueOffscreen(async () => {
    const existingContexts = await getOffscreenContexts();
    if (existingContexts.length === 0) {
      return;
    }
    await chrome.offscreen.closeDocument();
  });
}

export async function syncThemeWatcher(theme: ThemePreference) {
  if (theme === 'auto') {
    await setupOffscreenDocument(OFFSCREEN_DOCUMENT_PATH);
  } else {
    setToolbarIcon(theme);
    await closeOffscreenDocument();
  }
}

export function handleColorSchemeMessage(
  message: unknown,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response?: unknown) => void,
): boolean | undefined {
  if (
    typeof message !== 'object' ||
    message === null ||
    (message as { type?: unknown }).type !== COLOR_SCHEME_CHANGED_MSG
  ) {
    return undefined;
  }

  const value = (message as { value?: unknown }).value;
  chrome.storage.local
    .get(['schemaVersion', 'preferences', 'theme'])
    .then((stored) => {
      const normalized = normalizeTheme(readThemeFromStorage(stored));
      if (normalized !== 'auto') {
        void closeOffscreenDocument();
        return;
      }
      if (value === 'dark' || value === 'light') {
        setToolbarIcon(value);
      }
    })
    .finally(() => {
      sendResponse({ ok: true });
    });

  return true;
}

/**
 * Watch system color scheme changes via matchMedia and only emit when the scheme actually changes.
 * Keeps a low-frequency local fallback check because matchMedia 'change' events can be unreliable
 * inside headless offscreen documents on some Chromium/OS setups.
 */
export function startColorSchemeWatcher(
  onChange: (scheme: ColorScheme) => void,
  pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
): () => void {
  const mql = window.matchMedia('(prefers-color-scheme: dark)');
  let lastScheme: ColorScheme | null = null;

  const check = (matches: boolean) => {
    const nextScheme: ColorScheme = matches ? 'dark' : 'light';
    if (nextScheme === lastScheme) {
      return;
    }
    lastScheme = nextScheme;
    onChange(nextScheme);
  };

  const handleChange = (e: MediaQueryListEvent) => {
    check(e.matches);
  };

  check(mql.matches);
  mql.addEventListener('change', handleChange);

  const timerId = window.setInterval(() => {
    check(mql.matches);
  }, pollIntervalMs);

  return () => {
    mql.removeEventListener('change', handleChange);
    window.clearInterval(timerId);
  };
}
