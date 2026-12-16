import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTheme } from './theme';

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
});
