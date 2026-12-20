import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALL_CONFIG_KEYS,
  createDefaultStorage,
  DEFAULT_PREFERENCES,
  DEFAULT_STATE,
  detectStartup,
  hasStoredStartup,
  initStorage,
  LEGACY_CONFIG_KEYS,
  loadStorage,
  migrateV1ToV2,
  normalizeStorageV2,
  readThemeFromStorage,
  STORAGE_SCHEMA_VERSION,
  updatePreferences,
  updateState,
} from './config';

describe('migrateV1ToV2 & normalizeStorageV2', () => {
  it('returns fresh v2 defaults for missing or invalid input', () => {
    const first = normalizeStorageV2(undefined);
    const second = normalizeStorageV2(null);

    expect(first).toEqual({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      preferences: DEFAULT_PREFERENCES,
      state: DEFAULT_STATE,
    });
    expect(second).toEqual(first);
    expect(first.preferences).not.toBe(second.preferences);
    expect(first.state.startup).not.toBe(second.state.startup);
    expect(first.state.hiddenIds).not.toBe(second.state.hiddenIds);
  });

  it('migrates legacy flat v1 keys and normalizes malformed values', () => {
    expect(
      migrateV1ToV2({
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
      schemaVersion: 2,
      preferences: {
        opening: {
          openIn: 'new',
          openInMiddle: 'background',
          middleClickFolder: 'off',
          doNotClose: 'none',
        },
        navigation: {
          rootId: '2',
          hoverEnter: 'medium',
          sortOrder: 'default',
        },
        appearance: {
          theme: 'auto',
          layout: 'y',
          fontFamily: 'default',
          customFontFamily: '',
          fontSize: 13,
        },
        visibility: {
          showHidden: false,
        },
      },
      state: {
        startup: { folderId: '2', itemCount: 18 },
        hiddenIds: ['10', '20'],
      },
    });
  });

  it('normalizes invalid startup counts, whitespace root ids, and preserves valid v1 values', () => {
    expect(normalizeStorageV2({ startup: ['5', Number.NaN], root: 'abc' })).toMatchObject({
      preferences: { navigation: { rootId: '0' } },
      state: { startup: { folderId: '5', itemCount: 18 } },
    });
    expect(normalizeStorageV2({ startup: ['5', -3], root: '   ' })).toMatchObject({
      preferences: { navigation: { rootId: '0' } },
      state: { startup: { folderId: '5', itemCount: 18 } },
    });
    expect(normalizeStorageV2({ root: ' 2 ' }).preferences.navigation.rootId).toBe('2');
    expect(normalizeStorageV2({ startup: ['', 10] }).state.startup).toEqual({
      folderId: '1',
      itemCount: 18,
    });
  });

  it('preserves valid v2 storage including showHidden=false and reads theme for v1/v2', () => {
    const stored = {
      schemaVersion: 2 as const,
      preferences: {
        opening: {
          openIn: 'current' as const,
          openInMiddle: 'new' as const,
          middleClickFolder: 'window' as const,
          doNotClose: 'both' as const,
        },
        navigation: {
          rootId: '1',
          hoverEnter: 'fast' as const,
          sortOrder: 'recent' as const,
        },
        appearance: {
          theme: 'dark' as const,
          layout: 'x' as const,
          fontFamily: 'mono' as const,
          customFontFamily: 'MiSans',
          fontSize: 14 as const,
        },
        visibility: {
          showHidden: false,
        },
      },
      state: {
        startup: { folderId: '3', itemCount: 24 },
        hiddenIds: ['42'],
      },
    };
    expect(normalizeStorageV2(stored)).toEqual(stored);
    expect(readThemeFromStorage(stored)).toBe('dark');
    expect(readThemeFromStorage({ theme: 'light' })).toBe('light');
    expect(readThemeFromStorage({})).toBe('auto');
  });
});

describe('hasStoredStartup', () => {
  it('accepts valid v2 object, tuple, and legacy string formats only', () => {
    expect(
      hasStoredStartup({ schemaVersion: 2, state: { startup: { folderId: '2', itemCount: 10 } } }),
    ).toBe(true);
    expect(hasStoredStartup({ startup: ['1', 18] })).toBe(true);
    expect(hasStoredStartup({ startup: '2' })).toBe(true);
    expect(
      hasStoredStartup({ schemaVersion: 2, state: { startup: { folderId: '', itemCount: 10 } } }),
    ).toBe(false);
    expect(hasStoredStartup({ startup: ['', 18] })).toBe(false);
    expect(hasStoredStartup({ startup: '' })).toBe(false);
    expect(hasStoredStartup({})).toBe(false);
    expect(hasStoredStartup(undefined)).toBe(false);
  });
});

describe('storage initialization, migration, and queued updates', () => {
  let db: Record<string, unknown>;
  const storageGet = vi.fn();
  const storageSet = vi.fn();
  const storageRemove = vi.fn();
  const bookmarksGet = vi.fn();

  beforeEach(() => {
    db = {};
    storageGet.mockReset().mockImplementation(async (keys: string[]) => {
      const result: Record<string, unknown> = {};
      for (const key of keys) {
        if (Object.hasOwn(db, key)) {
          result[key] = structuredClone(db[key]);
        }
      }
      return result;
    });
    storageSet.mockReset().mockImplementation(async (patch: Record<string, unknown>) => {
      for (const [key, value] of Object.entries(patch)) {
        db[key] = structuredClone(value);
      }
    });
    storageRemove.mockReset().mockImplementation(async (keys: string[]) => {
      for (const key of keys) {
        delete db[key];
      }
    });
    bookmarksGet.mockReset();

    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: storageGet,
          set: storageSet,
          remove: storageRemove,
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

  it('loadStorage normalizes missing storage entries', async () => {
    const storage = await loadStorage();

    expect(storageGet).toHaveBeenCalledWith([...ALL_CONFIG_KEYS]);
    expect(storage).toEqual(createDefaultStorage());
  });

  it('detectStartup falls back to root 0 when bookmark bar is empty or throws', async () => {
    bookmarksGet.mockResolvedValueOnce([{ id: '1', title: 'Bookmarks Bar' }]);
    expect(await detectStartup()).toEqual({ folderId: '1', itemCount: 18 });

    bookmarksGet.mockResolvedValueOnce([]);
    expect(await detectStartup()).toEqual({ folderId: '0', itemCount: 18 });

    bookmarksGet.mockRejectedValueOnce(new Error("Can't find bookmark for id."));
    expect(await detectStartup()).toEqual({ folderId: '0', itemCount: 18 });
  });

  it('initStorage persists v2 defaults before probing bookmarks and falls back on failure', async () => {
    const order: string[] = [];
    storageSet.mockImplementationOnce(async (patch: Record<string, unknown>) => {
      order.push('set-defaults');
      Object.assign(db, structuredClone(patch));
    });
    bookmarksGet.mockImplementationOnce(async () => {
      order.push('probe-bookmarks');
      throw new Error("Can't find bookmark for id.");
    });
    storageSet.mockImplementationOnce(async (patch: Record<string, unknown>) => {
      order.push('set-startup');
      Object.assign(db, structuredClone(patch));
    });

    const storage = await initStorage();

    expect(order).toEqual(['set-defaults', 'probe-bookmarks', 'set-startup']);
    expect(storage.schemaVersion).toBe(2);
    expect(storage.state.startup).toEqual({ folderId: '0', itemCount: 18 });
    expect(storageRemove).not.toHaveBeenCalled();
  });

  it('initStorage migrates flat v1 keys to v2 and removes legacy keys only after set succeeds', async () => {
    const order: string[] = [];
    db = {
      startup: ['2', 12],
      openIn: 'current',
      openInMiddle: 'new',
      doNotClose: 'both',
      hoverEnter: 'fast',
      root: ' 1 ',
      theme: 'dark',
      scroll: 'x',
      hidden: ['7', '9'],
      showHidden: true,
    };
    storageSet.mockImplementationOnce(async (patch: Record<string, unknown>) => {
      order.push('set-v2');
      Object.assign(db, structuredClone(patch));
    });
    storageRemove.mockImplementationOnce(async (keys: string[]) => {
      order.push('remove-v1');
      for (const key of keys) {
        delete db[key];
      }
    });

    const storage = await initStorage();

    expect(order).toEqual(['set-v2', 'remove-v1']);
    expect(bookmarksGet).not.toHaveBeenCalled();
    expect(storage).toEqual({
      schemaVersion: 2,
      preferences: {
        opening: {
          openIn: 'current',
          openInMiddle: 'new',
          middleClickFolder: 'off',
          doNotClose: 'both',
        },
        navigation: { rootId: '1', hoverEnter: 'fast', sortOrder: 'default' },
        appearance: {
          theme: 'dark',
          layout: 'x',
          fontFamily: 'default',
          customFontFamily: '',
          fontSize: 13,
        },
        visibility: { showHidden: true },
      },
      state: {
        startup: { folderId: '2', itemCount: 12 },
        hiddenIds: ['7', '9'],
      },
    });
    for (const legacyKey of LEGACY_CONFIG_KEYS) {
      expect(Object.hasOwn(db, legacyKey)).toBe(false);
    }
  });

  it('initStorage keeps legacy keys when v2 persistence fails', async () => {
    db = { theme: 'dark', startup: '2' };
    storageSet.mockRejectedValueOnce(new Error('quota exceeded'));

    await expect(initStorage()).rejects.toThrow('quota exceeded');
    expect(storageRemove).not.toHaveBeenCalled();
    expect(db.theme).toBe('dark');
  });

  it('initStorage skips redundant writes when clean v2 config including showHidden=false is stored', async () => {
    db = { ...createDefaultStorage() };
    const storage = await initStorage();

    expect(storageSet).not.toHaveBeenCalled();
    expect(storageRemove).not.toHaveBeenCalled();
    expect(bookmarksGet).not.toHaveBeenCalled();
    expect(storage).toEqual(createDefaultStorage());
  });

  it('initStorage rewrites v2 storage when unexpected stale properties are present', async () => {
    const clean = createDefaultStorage();
    db = {
      ...clean,
      preferences: {
        ...clean.preferences,
        appearance: {
          ...clean.preferences.appearance,
          deprecatedOption: true,
        },
      },
    };

    const storage = await initStorage();

    expect(storageSet).toHaveBeenCalledWith({ preferences: clean.preferences });
    expect(storage).toEqual(clean);
  });

  it('serializes concurrent updatePreferences and updateState calls without losing fields', async () => {
    db = { theme: 'dark', hidden: ['1'] };

    const [, prefs, state] = await Promise.all([
      updatePreferences({ appearance: { layout: 'x' } }),
      updatePreferences({ visibility: { showHidden: true } }),
      updateState({ hiddenIds: ['1', '2'] }),
    ]);

    expect(prefs.appearance.theme).toBe('dark');
    expect(prefs.appearance.layout).toBe('x');
    expect(prefs.visibility.showHidden).toBe(true);
    expect(state.hiddenIds).toEqual(['1', '2']);
    expect(db.schemaVersion).toBe(2);
    expect(Object.hasOwn(db, 'theme')).toBe(false);
    expect(Object.hasOwn(db, 'hidden')).toBe(false);
  });

  it('backfills typography defaults on older v2 storage and sanitizes invalid updates', async () => {
    db = {
      schemaVersion: 2,
      preferences: {
        opening: { openIn: 'new', openInMiddle: 'background', doNotClose: 'none' },
        navigation: { rootId: '0', hoverEnter: 'medium' },
        appearance: { theme: 'light', layout: 'y' },
        visibility: { showHidden: false },
      },
      state: { startup: { folderId: '1', itemCount: 18 }, hiddenIds: [] },
    };

    const initialized = await initStorage();
    expect(initialized.preferences.opening.middleClickFolder).toBe('off');
    expect(initialized.preferences.navigation.sortOrder).toBe('default');
    expect(initialized.preferences.appearance).toEqual({
      theme: 'light',
      layout: 'y',
      fontFamily: 'default',
      customFontFamily: '',
      fontSize: 13,
    });

    const updatedFolderMode = await updatePreferences({
      opening: { middleClickFolder: 'tabs' },
    });
    expect(updatedFolderMode.opening.middleClickFolder).toBe('tabs');

    const invalidFolderMode = normalizeStorageV2({
      schemaVersion: 2,
      preferences: { opening: { middleClickFolder: 'group' } },
    });
    expect(invalidFolderMode.preferences.opening.middleClickFolder).toBe('off');

    const updatedSort = await updatePreferences({
      navigation: { sortOrder: 'reverse' },
    });
    expect(updatedSort.navigation.sortOrder).toBe('reverse');

    const invalidSort = normalizeStorageV2({
      schemaVersion: 2,
      preferences: { navigation: { sortOrder: 'unknown' } },
    });
    expect(invalidSort.preferences.navigation.sortOrder).toBe('default');

    const updated = await updatePreferences({
      appearance: {
        fontFamily: 'custom',
        customFontFamily: ' "MiSans" ; } ',
        fontSize: 15,
      },
    });
    expect(updated.appearance.fontFamily).toBe('custom');
    expect(updated.appearance.customFontFamily).toBe('MiSans');
    expect(updated.appearance.fontSize).toBe(15);

    expect(
      normalizeStorageV2({
        schemaVersion: 2,
        preferences: {
          appearance: { fontFamily: 'comic-sans', fontSize: 22 },
        },
      }).preferences.appearance,
    ).toEqual({
      theme: 'auto',
      layout: 'y',
      fontFamily: 'default',
      customFontFamily: '',
      fontSize: 13,
    });
  });
});
