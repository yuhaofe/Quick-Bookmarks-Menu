import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  COLOR_SCHEME_CHANGED_MSG,
  handleColorSchemeMessage,
  startColorSchemeWatcher,
  syncThemeWatcher,
} from './colorScheme';

describe('startColorSchemeWatcher', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('emits initial scheme once and ignores unchanged polls', () => {
    let matches = false;
    const listeners = new Set<(e: MediaQueryListEvent) => void>();

    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        get matches() {
          return matches;
        },
        addEventListener: (_event: string, cb: (e: MediaQueryListEvent) => void) => {
          listeners.add(cb);
        },
        removeEventListener: (_event: string, cb: (e: MediaQueryListEvent) => void) => {
          listeners.delete(cb);
        },
      })),
    );

    const onChange = vi.fn();
    const stop = startColorSchemeWatcher(onChange, 3000);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith('light');

    // Multiple poll ticks with no change should emit zero additional messages
    vi.advanceTimersByTime(30000);
    expect(onChange).toHaveBeenCalledTimes(1);

    // System switches to dark without firing change event -> caught on next poll tick
    matches = true;
    vi.advanceTimersByTime(3000);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith('dark');

    // Subsequent change event with same value is deduped
    for (const cb of listeners) {
      cb({ matches: true } as MediaQueryListEvent);
    }
    expect(onChange).toHaveBeenCalledTimes(2);

    // Switching back via change event fires immediately
    matches = false;
    for (const cb of listeners) {
      cb({ matches: false } as MediaQueryListEvent);
    }
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(onChange).toHaveBeenLastCalledWith('light');

    stop();
    matches = true;
    vi.advanceTimersByTime(10000);
    expect(onChange).toHaveBeenCalledTimes(3);
  });
});

describe('syncThemeWatcher & handleColorSchemeMessage', () => {
  const setIcon = vi.fn();
  const createDocument = vi.fn();
  const closeDocument = vi.fn();
  const getContexts = vi.fn();
  const storageGet = vi.fn();

  beforeEach(() => {
    setIcon.mockReset();
    createDocument.mockReset().mockResolvedValue(undefined);
    closeDocument.mockReset().mockResolvedValue(undefined);
    getContexts.mockReset().mockResolvedValue([]);
    storageGet.mockReset();

    vi.stubGlobal('chrome', {
      action: { setIcon },
      offscreen: { createDocument, closeDocument },
      runtime: {
        getURL: (path: string) => `chrome-extension://test-id/${path}`,
        getContexts,
      },
      storage: {
        local: { get: storageGet },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates offscreen document only when theme is auto', async () => {
    await syncThemeWatcher('auto');

    expect(createDocument).toHaveBeenCalledTimes(1);
    expect(closeDocument).not.toHaveBeenCalled();
  });

  it('sets icon directly and closes existing offscreen document for dark/light themes', async () => {
    getContexts.mockResolvedValueOnce([
      { documentUrl: 'chrome-extension://test-id/offscreen.html' },
    ]);

    await syncThemeWatcher('dark');

    expect(setIcon).toHaveBeenCalledWith({
      path: {
        '16': '/icons/qbm16-dark.png',
        '32': '/icons/qbm32-dark.png',
      },
    });
    expect(createDocument).not.toHaveBeenCalled();
    expect(closeDocument).toHaveBeenCalledTimes(1);
  });

  it('responds cleanly to COLOR_SCHEME_CHANGED and updates icon only in auto mode (v2 and legacy v1)', async () => {
    storageGet.mockResolvedValueOnce({
      schemaVersion: 2,
      preferences: { appearance: { theme: 'auto' } },
    });
    const sendResponse = vi.fn();

    const keepOpen = handleColorSchemeMessage(
      { type: COLOR_SCHEME_CHANGED_MSG, value: 'dark' },
      {} as chrome.runtime.MessageSender,
      sendResponse,
    );

    expect(keepOpen).toBe(true);
    await vi.waitFor(() => expect(sendResponse).toHaveBeenCalledWith({ ok: true }));
    expect(storageGet).toHaveBeenCalledWith(['schemaVersion', 'preferences', 'theme']);
    expect(setIcon).toHaveBeenCalledWith({
      path: {
        '16': '/icons/qbm16-dark.png',
        '32': '/icons/qbm32-dark.png',
      },
    });
  });

  it('closes stale offscreen document and still responds when v2 theme is not auto', async () => {
    storageGet.mockResolvedValueOnce({
      schemaVersion: 2,
      preferences: { appearance: { theme: 'light' } },
    });
    getContexts.mockResolvedValueOnce([
      { documentUrl: 'chrome-extension://test-id/offscreen.html' },
    ]);
    const sendResponse = vi.fn();

    const keepOpen = handleColorSchemeMessage(
      { type: COLOR_SCHEME_CHANGED_MSG, value: 'dark' },
      {} as chrome.runtime.MessageSender,
      sendResponse,
    );

    expect(keepOpen).toBe(true);
    await vi.waitFor(() => expect(sendResponse).toHaveBeenCalledWith({ ok: true }));
    await vi.waitFor(() => expect(closeDocument).toHaveBeenCalledTimes(1));
    expect(setIcon).not.toHaveBeenCalled();
  });

  it('replaces a legacy off_screen.html document before creating offscreen.html in auto mode', async () => {
    const order: string[] = [];
    getContexts.mockResolvedValueOnce([
      { documentUrl: 'chrome-extension://test-id/off_screen.html' },
    ]);
    closeDocument.mockImplementationOnce(async () => {
      order.push('close');
    });
    createDocument.mockImplementationOnce(async () => {
      order.push('create');
    });

    await syncThemeWatcher('auto');

    expect(getContexts).toHaveBeenCalledWith({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
    expect(order).toEqual(['close', 'create']);
    expect(createDocument).toHaveBeenCalledWith(expect.objectContaining({ url: 'offscreen.html' }));
  });

  it('keeps the current offscreen.html document when already open in auto mode', async () => {
    getContexts.mockResolvedValueOnce([
      { documentUrl: 'chrome-extension://test-id/offscreen.html' },
    ]);

    await syncThemeWatcher('auto');

    expect(closeDocument).not.toHaveBeenCalled();
    expect(createDocument).not.toHaveBeenCalled();
  });

  it('closes a legacy off_screen.html document when theme is light/dark', async () => {
    getContexts.mockResolvedValueOnce([
      { documentUrl: 'chrome-extension://test-id/off_screen.html' },
    ]);

    await syncThemeWatcher('light');

    expect(getContexts).toHaveBeenCalledWith({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
    expect(setIcon).toHaveBeenCalledWith({
      path: {
        '16': '/icons/qbm16.png',
        '32': '/icons/qbm32.png',
      },
    });
    expect(closeDocument).toHaveBeenCalledTimes(1);
    expect(createDocument).not.toHaveBeenCalled();
  });

  it('closes a legacy off_screen.html document on COLOR_SCHEME_CHANGED when theme is not auto', async () => {
    storageGet.mockResolvedValueOnce({ theme: 'dark' });
    getContexts.mockResolvedValueOnce([
      { documentUrl: 'chrome-extension://test-id/off_screen.html' },
    ]);
    const sendResponse = vi.fn();

    const keepOpen = handleColorSchemeMessage(
      { type: COLOR_SCHEME_CHANGED_MSG, value: 'light' },
      {} as chrome.runtime.MessageSender,
      sendResponse,
    );

    expect(keepOpen).toBe(true);
    await vi.waitFor(() => expect(sendResponse).toHaveBeenCalledWith({ ok: true }));
    await vi.waitFor(() => expect(closeDocument).toHaveBeenCalledTimes(1));
    expect(setIcon).not.toHaveBeenCalled();
  });
});
