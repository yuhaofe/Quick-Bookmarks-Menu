import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONFIG_KEYS,
  DEFAULT_CONFIG,
  detectStartup,
  hasStoredStartup,
  initConfig,
  loadConfig,
  normalizeConfig,
} from './config';

describe('normalizeConfig', () => {
  it('returns fresh defaults for missing or invalid input', () => {
    const first = normalizeConfig(undefined);
    const second = normalizeConfig(null);

    expect(first).toEqual(DEFAULT_CONFIG);
    expect(second).toEqual(DEFAULT_CONFIG);
    expect(first.startup).not.toBe(second.startup);
    expect(first.hidden).not.toBe(second.hidden);
  });

  it('normalizes legacy, malformed, and mixed-type fields', () => {
    expect(
      normalizeConfig({
        startup: '2',
        openIn: 'invalid',
        openInMiddle: 123,
        doNotClose: null,
        hoverEnter: 'instant',
        root: 2,
        theme: 'sepia',
        scroll: 'z',
        hidden: ['10', 99, null, '20'],
        showHidden: 'yes',
      }),
    ).toEqual({
      startup: ['2', 18],
      openIn: 'new',
      openInMiddle: 'background',
      doNotClose: 'none',
      hoverEnter: 'medium',
      root: '2',
      theme: 'auto',
      scroll: 'y',
      hidden: ['10', '20'],
      showHidden: false,
    });
  });

  it('normalizes invalid startup counts and root values', () => {
    expect(normalizeConfig({ startup: ['5', Number.NaN], root: 'abc' })).toMatchObject({
      startup: ['5', 18],
      root: '0',
    });
    expect(normalizeConfig({ startup: ['5', -3], root: '' })).toMatchObject({
      startup: ['5', 18],
      root: '0',
    });
    expect(normalizeConfig({ root: '   ' }).root).toBe('0');
    expect(normalizeConfig({ root: ' 2 ' }).root).toBe('2');
    expect(normalizeConfig({ startup: ['', 10] }).startup).toEqual(['1', 18]);
  });

  it('preserves valid user configuration including showHidden=false', () => {
    const stored = {
      startup: ['3', 24] as [string, number],
      openIn: 'current' as const,
      openInMiddle: 'new' as const,
      doNotClose: 'both' as const,
      hoverEnter: 'fast' as const,
      root: '1',
      theme: 'dark' as const,
      scroll: 'x' as const,
      hidden: ['42'],
      showHidden: false,
    };
    expect(normalizeConfig(stored)).toEqual(stored);
  });
});

describe('hasStoredStartup', () => {
  it('accepts valid tuple and legacy string formats only', () => {
    expect(hasStoredStartup(['1', 18])).toBe(true);
    expect(hasStoredStartup(['2'])).toBe(true);
    expect(hasStoredStartup('2')).toBe(true);
    expect(hasStoredStartup(['', 18])).toBe(false);
    expect(hasStoredStartup('')).toBe(false);
    expect(hasStoredStartup(undefined)).toBe(false);
    expect(hasStoredStartup(null)).toBe(false);
    expect(hasStoredStartup(1)).toBe(false);
  });
});

describe('storage and bookmark initialization helpers', () => {
  const storageGet = vi.fn();
  const storageSet = vi.fn();
  const bookmarksGet = vi.fn();

  beforeEach(() => {
    storageGet.mockReset();
    storageSet.mockReset().mockResolvedValue(undefined);
    bookmarksGet.mockReset();

    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: storageGet,
          set: storageSet,
        },
      },
      bookmarks: {
        get: bookmarksGet,
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loadConfig normalizes missing storage entries', async () => {
    storageGet.mockResolvedValueOnce({});

    const config = await loadConfig();

    expect(storageGet).toHaveBeenCalledWith(CONFIG_KEYS);
    expect(config).toEqual(DEFAULT_CONFIG);
  });

  it('detectStartup falls back to root 0 when bookmark bar is empty or throws', async () => {
    bookmarksGet.mockResolvedValueOnce([{ id: '1', title: 'Bookmarks Bar' }]);
    expect(await detectStartup()).toEqual(['1', 18]);

    bookmarksGet.mockResolvedValueOnce([]);
    expect(await detectStartup()).toEqual(['0', 18]);

    bookmarksGet.mockRejectedValueOnce(new Error("Can't find bookmark for id."));
    expect(await detectStartup()).toEqual(['0', 18]);
  });

  it('initConfig persists defaults before probing bookmarks and falls back on probe failure', async () => {
    const order: string[] = [];
    storageGet.mockResolvedValueOnce({});
    storageSet.mockImplementationOnce(async () => {
      order.push('set-defaults');
    });
    bookmarksGet.mockImplementationOnce(async () => {
      order.push('probe-bookmarks');
      throw new Error("Can't find bookmark for id.");
    });
    storageSet.mockImplementationOnce(async () => {
      order.push('set-startup');
    });

    const config = await initConfig();

    expect(order).toEqual(['set-defaults', 'probe-bookmarks', 'set-startup']);
    expect(storageSet).toHaveBeenNthCalledWith(1, DEFAULT_CONFIG);
    expect(storageSet).toHaveBeenNthCalledWith(2, { startup: ['0', 18] });
    expect(config.startup).toEqual(['0', 18]);
  });

  it('initConfig avoids redundant writes when valid config including showHidden=false is stored', async () => {
    const stored = {
      ...DEFAULT_CONFIG,
      startup: ['2', 12] as [string, number],
      hidden: ['7'],
      showHidden: false,
    };
    storageGet.mockResolvedValueOnce(stored);

    const config = await initConfig();

    expect(storageSet).not.toHaveBeenCalled();
    expect(bookmarksGet).not.toHaveBeenCalled();
    expect(config).toEqual(stored);
  });

  it('initConfig migrates legacy string startup and only writes changed keys', async () => {
    storageGet.mockResolvedValueOnce({
      ...DEFAULT_CONFIG,
      startup: '2',
      root: 0,
    });

    const config = await initConfig();

    expect(bookmarksGet).not.toHaveBeenCalled();
    expect(storageSet).toHaveBeenCalledTimes(1);
    expect(storageSet).toHaveBeenCalledWith({
      startup: ['2', 18],
      root: '0',
    });
    expect(config.startup).toEqual(['2', 18]);
    expect(config.root).toBe('0');
  });
});
