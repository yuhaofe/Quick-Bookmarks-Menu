import { describe, expect, it, vi } from 'vitest';
import { faviconURL, getShortcutsSettingsUrl } from './url';

describe('faviconURL', () => {
  it('builds a chrome _favicon URL with pageUrl and size=32', () => {
    vi.stubGlobal('chrome', {
      runtime: {
        getURL: (path: string) => `chrome-extension://test-id${path}`,
      },
    });

    const result = faviconURL('https://example.com/path?a=1');
    const parsed = new URL(result);

    expect(parsed.protocol).toBe('chrome-extension:');
    expect(parsed.host).toBe('test-id');
    expect(parsed.pathname).toBe('/_favicon/');
    expect(parsed.searchParams.get('pageUrl')).toBe('https://example.com/path?a=1');
    expect(parsed.searchParams.get('size')).toBe('32');

    vi.unstubAllGlobals();
  });
});

describe('getShortcutsSettingsUrl', () => {
  it('returns browser-specific shortcuts URL for Edge and Chrome', () => {
    expect(getShortcutsSettingsUrl('Mozilla/5.0 Edg/135.0.0.0')).toBe(
      'edge://extensions/shortcuts',
    );
    expect(getShortcutsSettingsUrl('Mozilla/5.0 Chrome/135.0.0.0 Safari/537.36')).toBe(
      'chrome://extensions/shortcuts',
    );
  });
});
