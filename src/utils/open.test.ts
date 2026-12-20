import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openBookmarkUrl, shouldKeepPopupOpen } from './open';

describe('shouldKeepPopupOpen', () => {
  it('evaluates keep-open preference per open target', () => {
    expect(shouldKeepPopupOpen('none', 'current')).toBe(false);
    expect(shouldKeepPopupOpen('none', 'background')).toBe(false);
    expect(shouldKeepPopupOpen('none', 'new')).toBe(false);

    expect(shouldKeepPopupOpen('current', 'current')).toBe(true);
    expect(shouldKeepPopupOpen('current', 'background')).toBe(false);
    expect(shouldKeepPopupOpen('current', 'new')).toBe(false);

    expect(shouldKeepPopupOpen('background', 'current')).toBe(false);
    expect(shouldKeepPopupOpen('background', 'background')).toBe(true);
    expect(shouldKeepPopupOpen('background', 'new')).toBe(true);

    expect(shouldKeepPopupOpen('both', 'current')).toBe(true);
    expect(shouldKeepPopupOpen('both', 'background')).toBe(true);
    expect(shouldKeepPopupOpen('both', 'new')).toBe(true);
  });
});

describe('openBookmarkUrl', () => {
  const createTab = vi.fn();
  const updateTab = vi.fn();
  const closeWindow = vi.fn();

  beforeEach(() => {
    createTab.mockReset();
    updateTab.mockReset();
    closeWindow.mockReset();
    vi.stubGlobal('chrome', {
      tabs: {
        create: createTab,
        update: updateTab,
      },
    });
    vi.spyOn(window, 'close').mockImplementation(closeWindow);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('ignores empty or missing URLs safely', () => {
    expect(openBookmarkUrl(undefined, 'new', 'none')).toBe(false);
    expect(openBookmarkUrl('', 'current', 'none')).toBe(false);
    expect(createTab).not.toHaveBeenCalled();
    expect(updateTab).not.toHaveBeenCalled();
    expect(closeWindow).not.toHaveBeenCalled();
  });

  it('opens in a new active tab and closes popup when doNotClose is none', () => {
    expect(openBookmarkUrl('https://example.com', 'new', 'none')).toBe(true);
    expect(createTab).toHaveBeenCalledWith({ url: 'https://example.com', active: true });
    expect(updateTab).not.toHaveBeenCalled();
    expect(closeWindow).toHaveBeenCalledTimes(1);
  });

  it('opens in a background tab and keeps popup open when doNotClose is background', () => {
    expect(openBookmarkUrl('https://example.com', 'background', 'background')).toBe(true);
    expect(createTab).toHaveBeenCalledWith({ url: 'https://example.com', active: false });
    expect(closeWindow).not.toHaveBeenCalled();
  });

  it('updates current tab and respects doNotClose current vs background', () => {
    expect(openBookmarkUrl('https://example.com', 'current', 'current')).toBe(true);
    expect(updateTab).toHaveBeenCalledWith({ url: 'https://example.com' });
    expect(closeWindow).not.toHaveBeenCalled();

    expect(openBookmarkUrl('https://example.com', 'current', 'background')).toBe(true);
    expect(closeWindow).toHaveBeenCalledTimes(1);
  });
});
