import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTheme } from './theme';

function createMockMatchMedia(initialMatches: boolean) {
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  const mql = {
    matches: initialMatches,
    media: '(prefers-color-scheme: dark)',
    addEventListener: vi.fn((type: string, listener: (e: MediaQueryListEvent) => void) => {
      if (type === 'change') {
        listeners.add(listener);
      }
    }),
    removeEventListener: vi.fn((type: string, listener: (e: MediaQueryListEvent) => void) => {
      if (type === 'change') {
        listeners.delete(listener);
      }
    }),
  };

  return {
    mql,
    emit(matches: boolean) {
      mql.matches = matches;
      const event = { matches } as MediaQueryListEvent;
      for (const listener of [...listeners]) {
        listener(event);
      }
    },
    listenerCount: () => listeners.size,
  };
}

describe('applyTheme', () => {
  const setIcon = vi.fn();

  beforeEach(() => {
    document.documentElement.className = '';
    setIcon.mockReset();
    vi.stubGlobal('chrome', {
      action: { setIcon },
    });
  });

  afterEach(() => {
    // Ensure any module-level matchMedia listener is detached between tests
    applyTheme('light');
    vi.unstubAllGlobals();
  });

  it('applies dark theme class and dark toolbar icons', () => {
    applyTheme('dark');

    expect(document.documentElement.classList.contains('theme-dark')).toBe(true);
    expect(document.documentElement.classList.contains('theme-light')).toBe(false);
    expect(setIcon).toHaveBeenCalledWith({
      path: {
        '16': '/icons/qbm16-dark.png',
        '32': '/icons/qbm32-dark.png',
      },
    });
  });

  it('applies light theme class and light toolbar icons', () => {
    applyTheme('light');

    expect(document.documentElement.classList.contains('theme-light')).toBe(true);
    expect(document.documentElement.classList.contains('theme-dark')).toBe(false);
    expect(setIcon).toHaveBeenCalledWith({
      path: {
        '16': '/icons/qbm16.png',
        '32': '/icons/qbm32.png',
      },
    });
  });

  it('detaches matchMedia listener when switching from auto to manual theme', () => {
    const mock = createMockMatchMedia(false);
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => mock.mql),
    );

    applyTheme('auto');
    expect(document.documentElement.classList.contains('theme-light')).toBe(true);
    expect(mock.listenerCount()).toBe(1);

    mock.emit(true);
    expect(document.documentElement.classList.contains('theme-dark')).toBe(true);

    // Switch to manual light theme; subsequent OS scheme changes must not override it
    applyTheme('light');
    expect(document.documentElement.classList.contains('theme-light')).toBe(true);
    expect(mock.listenerCount()).toBe(0);
    setIcon.mockClear();

    mock.emit(true);
    expect(document.documentElement.classList.contains('theme-light')).toBe(true);
    expect(document.documentElement.classList.contains('theme-dark')).toBe(false);
    expect(setIcon).not.toHaveBeenCalled();

    // Switching back to auto re-attaches and syncs to current OS scheme
    applyTheme('auto');
    expect(document.documentElement.classList.contains('theme-dark')).toBe(true);
    expect(mock.listenerCount()).toBe(1);
  });
});
