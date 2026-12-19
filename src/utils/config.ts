import {
  DEFAULT_MIDDLE_CLICK_FOLDER,
  type MiddleClickFolderMode,
  normalizeMiddleClickFolder,
} from './folder';
import { DEFAULT_SORT_ORDER, normalizeSortOrder, type SortOrder } from './sort';
import {
  DEFAULT_FONT_FAMILY,
  DEFAULT_FONT_SIZE,
  FONT_FAMILY_PRESETS,
  type FontFamilyPreset,
  type FontSizeOption,
  normalizeFontSize,
  sanitizeFontFamily,
} from './typography';

export type { FontFamilyPreset, FontSizeOption, MiddleClickFolderMode, SortOrder };

export const STORAGE_SCHEMA_VERSION = 2;
export const DEFAULT_STARTUP_COUNT = 18;

export type OpenTarget = 'new' | 'current' | 'background';
export type DoNotCloseMode = 'none' | 'current' | 'background' | 'both';
export type HoverEnterSpeed = 'off' | 'slow' | 'medium' | 'fast';
export type ThemeMode = 'auto' | 'light' | 'dark';
export type LayoutMode = 'x' | 'y';

export interface OpeningPreferences {
  openIn: OpenTarget;
  openInMiddle: OpenTarget;
  middleClickFolder: MiddleClickFolderMode;
  doNotClose: DoNotCloseMode;
}

export interface NavigationPreferences {
  rootId: string;
  hoverEnter: HoverEnterSpeed;
  sortOrder: SortOrder;
}

export interface AppearancePreferences {
  theme: ThemeMode;
  layout: LayoutMode;
  fontFamily: FontFamilyPreset;
  customFontFamily: string;
  fontSize: FontSizeOption;
  // Future extension slots (not exposed in UI yet):
  // rowsPerColumn?: number; // default 18
  // columnWidth?: number;   // default 200
}

export interface VisibilityPreferences {
  showHidden: boolean;
}

export interface PreferencesV2 {
  opening: OpeningPreferences;
  navigation: NavigationPreferences;
  appearance: AppearancePreferences;
  visibility: VisibilityPreferences;
}

export interface StartupState {
  folderId: string;
  itemCount: number;
}

export interface StateV2 {
  startup: StartupState;
  hiddenIds: string[];
}

export interface StorageSchemaV2 {
  schemaVersion: typeof STORAGE_SCHEMA_VERSION;
  preferences: PreferencesV2;
  state: StateV2;
}

export interface PreferencesPatch {
  opening?: Partial<OpeningPreferences>;
  navigation?: Partial<NavigationPreferences>;
  appearance?: Partial<AppearancePreferences>;
  visibility?: Partial<VisibilityPreferences>;
}

export interface StatePatch {
  startup?: StartupState;
  hiddenIds?: string[];
}

export const LEGACY_CONFIG_KEYS = [
  'startup',
  'openIn',
  'openInMiddle',
  'doNotClose',
  'hoverEnter',
  'root',
  'theme',
  'scroll',
  'hidden',
  'showHidden',
] as const;

export const STORAGE_V2_KEYS = ['schemaVersion', 'preferences', 'state'] as const;

export const ALL_CONFIG_KEYS = [...STORAGE_V2_KEYS, ...LEGACY_CONFIG_KEYS] as const;

export const DEFAULT_PREFERENCES: Readonly<PreferencesV2> = {
  opening: {
    openIn: 'new',
    openInMiddle: 'background',
    middleClickFolder: DEFAULT_MIDDLE_CLICK_FOLDER,
    doNotClose: 'none',
  },
  navigation: {
    rootId: '0',
    hoverEnter: 'medium',
    sortOrder: DEFAULT_SORT_ORDER,
  },
  appearance: {
    theme: 'auto',
    layout: 'y',
    fontFamily: DEFAULT_FONT_FAMILY,
    customFontFamily: '',
    fontSize: DEFAULT_FONT_SIZE,
  },
  visibility: {
    showHidden: false,
  },
};

export const DEFAULT_STATE: Readonly<StateV2> = {
  startup: {
    folderId: '1',
    itemCount: DEFAULT_STARTUP_COUNT,
  },
  hiddenIds: [],
};

export function createDefaultStorage(): StorageSchemaV2 {
  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    preferences: {
      opening: { ...DEFAULT_PREFERENCES.opening },
      navigation: { ...DEFAULT_PREFERENCES.navigation },
      appearance: { ...DEFAULT_PREFERENCES.appearance },
      visibility: { ...DEFAULT_PREFERENCES.visibility },
    },
    state: {
      startup: { ...DEFAULT_STATE.startup },
      hiddenIds: [],
    },
  };
}

let storageQueue: Promise<unknown> = Promise.resolve();

function enqueueStorageTask<T>(task: () => Promise<T>): Promise<T> {
  const next = storageQueue.then(task, task);
  storageQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function normalizeCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : DEFAULT_STARTUP_COUNT;
}

function normalizeStartup(value: unknown): StartupState {
  if (isRecord(value) && typeof value.folderId === 'string' && value.folderId.length > 0) {
    return {
      folderId: value.folderId,
      itemCount: normalizeCount(value.itemCount),
    };
  }
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].length > 0) {
    return {
      folderId: value[0],
      itemCount: normalizeCount(value[1]),
    };
  }
  // Support legacy format where startup was stored as a single folder id string
  if (typeof value === 'string' && value.length > 0) {
    return {
      folderId: value,
      itemCount: DEFAULT_STARTUP_COUNT,
    };
  }
  return { ...DEFAULT_STATE.startup };
}

function normalizeRootId(value: unknown): string {
  const text = typeof value === 'number' && Number.isFinite(value) ? String(value) : value;
  if (typeof text === 'string') {
    const trimmed = text.trim();
    if (trimmed.length > 0 && !Number.isNaN(Number(trimmed))) {
      return trimmed;
    }
  }
  return DEFAULT_PREFERENCES.navigation.rootId;
}

function normalizeHiddenIds(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function isSameStartup(a: unknown, b: StartupState): boolean {
  return isRecord(a) && Object.is(a.folderId, b.folderId) && Object.is(a.itemCount, b.itemCount);
}

function isSameStringArray(a: unknown, b: string[]): boolean {
  return (
    Array.isArray(a) && a.length === b.length && a.every((item, index) => Object.is(item, b[index]))
  );
}

function isSamePreferences(a: unknown, b: PreferencesV2): boolean {
  if (!isRecord(a)) {
    return false;
  }
  const opening = a.opening;
  const navigation = a.navigation;
  const appearance = a.appearance;
  const visibility = a.visibility;
  return (
    isRecord(opening) &&
    Object.is(opening.openIn, b.opening.openIn) &&
    Object.is(opening.openInMiddle, b.opening.openInMiddle) &&
    Object.is(opening.middleClickFolder, b.opening.middleClickFolder) &&
    Object.is(opening.doNotClose, b.opening.doNotClose) &&
    isRecord(navigation) &&
    Object.is(navigation.rootId, b.navigation.rootId) &&
    Object.is(navigation.hoverEnter, b.navigation.hoverEnter) &&
    Object.is(navigation.sortOrder, b.navigation.sortOrder) &&
    isRecord(appearance) &&
    Object.is(appearance.theme, b.appearance.theme) &&
    Object.is(appearance.layout, b.appearance.layout) &&
    Object.is(appearance.fontFamily, b.appearance.fontFamily) &&
    Object.is(appearance.customFontFamily, b.appearance.customFontFamily) &&
    Object.is(appearance.fontSize, b.appearance.fontSize) &&
    isRecord(visibility) &&
    Object.is(visibility.showHidden, b.visibility.showHidden)
  );
}

function isSameState(a: unknown, b: StateV2): boolean {
  return (
    isRecord(a) &&
    isSameStartup(a.startup, b.startup) &&
    isSameStringArray(a.hiddenIds, b.hiddenIds)
  );
}

function hasValidStartupValue(value: unknown): boolean {
  if (isRecord(value) && typeof value.folderId === 'string' && value.folderId.length > 0) {
    return true;
  }
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].length > 0) {
    return true;
  }
  return typeof value === 'string' && value.length > 0;
}

export function hasStoredStartup(raw: Record<string, unknown> | null | undefined): boolean {
  if (!isRecord(raw)) {
    return false;
  }
  if (raw.schemaVersion === STORAGE_SCHEMA_VERSION && isRecord(raw.state)) {
    if (hasValidStartupValue(raw.state.startup)) {
      return true;
    }
  }
  return hasValidStartupValue(raw.startup);
}

export function migrateV1ToV2(stored: Record<string, unknown> | null | undefined): StorageSchemaV2 {
  const source: Record<string, unknown> = isRecord(stored) ? stored : {};
  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    preferences: {
      opening: {
        openIn: pick(
          source.openIn,
          ['new', 'current', 'background'],
          DEFAULT_PREFERENCES.opening.openIn,
        ),
        openInMiddle: pick(
          source.openInMiddle,
          ['new', 'current', 'background'],
          DEFAULT_PREFERENCES.opening.openInMiddle,
        ),
        middleClickFolder: DEFAULT_PREFERENCES.opening.middleClickFolder,
        doNotClose: pick(
          source.doNotClose,
          ['none', 'current', 'background', 'both'],
          DEFAULT_PREFERENCES.opening.doNotClose,
        ),
      },
      navigation: {
        rootId: normalizeRootId(source.root),
        hoverEnter: pick(
          source.hoverEnter,
          ['off', 'slow', 'medium', 'fast'],
          DEFAULT_PREFERENCES.navigation.hoverEnter,
        ),
        sortOrder: DEFAULT_PREFERENCES.navigation.sortOrder,
      },
      appearance: {
        theme: pick(source.theme, ['auto', 'light', 'dark'], DEFAULT_PREFERENCES.appearance.theme),
        layout: pick(source.scroll, ['x', 'y'], DEFAULT_PREFERENCES.appearance.layout),
        fontFamily: DEFAULT_PREFERENCES.appearance.fontFamily,
        customFontFamily: DEFAULT_PREFERENCES.appearance.customFontFamily,
        fontSize: DEFAULT_PREFERENCES.appearance.fontSize,
      },
      visibility: {
        showHidden:
          typeof source.showHidden === 'boolean'
            ? source.showHidden
            : DEFAULT_PREFERENCES.visibility.showHidden,
      },
    },
    state: {
      startup: normalizeStartup(source.startup),
      hiddenIds: normalizeHiddenIds(source.hidden),
    },
  };
}

export function normalizeStorageV2(
  stored: Record<string, unknown> | null | undefined,
): StorageSchemaV2 {
  const source: Record<string, unknown> = isRecord(stored) ? stored : {};
  if (source.schemaVersion !== STORAGE_SCHEMA_VERSION) {
    return migrateV1ToV2(source);
  }

  const rawPrefs = isRecord(source.preferences) ? source.preferences : {};
  const rawOpening = isRecord(rawPrefs.opening) ? rawPrefs.opening : {};
  const rawNavigation = isRecord(rawPrefs.navigation) ? rawPrefs.navigation : {};
  const rawAppearance = isRecord(rawPrefs.appearance) ? rawPrefs.appearance : {};
  const rawVisibility = isRecord(rawPrefs.visibility) ? rawPrefs.visibility : {};
  const rawState = isRecord(source.state) ? source.state : {};

  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    preferences: {
      opening: {
        openIn: pick(
          rawOpening.openIn ?? source.openIn,
          ['new', 'current', 'background'],
          DEFAULT_PREFERENCES.opening.openIn,
        ),
        openInMiddle: pick(
          rawOpening.openInMiddle ?? source.openInMiddle,
          ['new', 'current', 'background'],
          DEFAULT_PREFERENCES.opening.openInMiddle,
        ),
        middleClickFolder: normalizeMiddleClickFolder(rawOpening.middleClickFolder),
        doNotClose: pick(
          rawOpening.doNotClose ?? source.doNotClose,
          ['none', 'current', 'background', 'both'],
          DEFAULT_PREFERENCES.opening.doNotClose,
        ),
      },
      navigation: {
        rootId: normalizeRootId(rawNavigation.rootId ?? source.root),
        hoverEnter: pick(
          rawNavigation.hoverEnter ?? source.hoverEnter,
          ['off', 'slow', 'medium', 'fast'],
          DEFAULT_PREFERENCES.navigation.hoverEnter,
        ),
        sortOrder: normalizeSortOrder(rawNavigation.sortOrder),
      },
      appearance: {
        theme: pick(
          rawAppearance.theme ?? source.theme,
          ['auto', 'light', 'dark'],
          DEFAULT_PREFERENCES.appearance.theme,
        ),
        layout: pick(
          rawAppearance.layout ?? source.scroll,
          ['x', 'y'],
          DEFAULT_PREFERENCES.appearance.layout,
        ),
        fontFamily: pick(
          rawAppearance.fontFamily,
          FONT_FAMILY_PRESETS,
          DEFAULT_PREFERENCES.appearance.fontFamily,
        ),
        customFontFamily: sanitizeFontFamily(rawAppearance.customFontFamily),
        fontSize: normalizeFontSize(rawAppearance.fontSize),
      },
      visibility: {
        showHidden:
          typeof rawVisibility.showHidden === 'boolean'
            ? rawVisibility.showHidden
            : typeof source.showHidden === 'boolean'
              ? source.showHidden
              : DEFAULT_PREFERENCES.visibility.showHidden,
      },
    },
    state: {
      startup: normalizeStartup(rawState.startup ?? source.startup),
      hiddenIds: normalizeHiddenIds(rawState.hiddenIds ?? source.hidden),
    },
  };
}

export function readThemeFromStorage(
  stored: Record<string, unknown> | null | undefined,
): ThemeMode {
  return normalizeStorageV2(stored).preferences.appearance.theme;
}

function getPresentLegacyKeys(stored: Record<string, unknown>): string[] {
  return LEGACY_CONFIG_KEYS.filter((key) => Object.hasOwn(stored, key));
}

async function cleanupLegacyKeys(keys: string[]): Promise<void> {
  if (keys.length === 0) {
    return;
  }
  try {
    await chrome.storage.local.remove(keys);
  } catch (error) {
    console.warn('Failed to remove legacy config keys:', error);
  }
}

export async function loadStorage(): Promise<StorageSchemaV2> {
  const stored = await chrome.storage.local.get([...ALL_CONFIG_KEYS]);
  return normalizeStorageV2(stored);
}

export async function detectStartup(): Promise<StartupState> {
  try {
    const results = await chrome.bookmarks.get('1'); // check for mobile browsers without bookmark bar
    if (Array.isArray(results) && results.length > 0) {
      return { folderId: '1', itemCount: DEFAULT_STARTUP_COUNT };
    }
  } catch {
    // Bookmark bar node unavailable; fall back to root node
  }
  return { folderId: '0', itemCount: DEFAULT_STARTUP_COUNT };
}

export function initStorage(): Promise<StorageSchemaV2> {
  return enqueueStorageTask(async () => {
    const stored = await chrome.storage.local.get([...ALL_CONFIG_KEYS]);
    const next = normalizeStorageV2(stored);
    const legacyKeys = getPresentLegacyKeys(stored);

    const updates: Partial<StorageSchemaV2> = {};
    if (stored.schemaVersion !== STORAGE_SCHEMA_VERSION) {
      updates.schemaVersion = STORAGE_SCHEMA_VERSION;
    }
    if (!isSamePreferences(stored.preferences, next.preferences)) {
      updates.preferences = next.preferences;
    }
    if (!isSameState(stored.state, next.state)) {
      updates.state = next.state;
    }

    // Persist v2 defaults/migration before probing bookmarks so a failed or slow probe cannot leave storage empty
    if (Object.keys(updates).length > 0) {
      await chrome.storage.local.set(updates);
    }

    // Only delete legacy flat keys after the v2 write succeeds
    if (legacyKeys.length > 0) {
      await cleanupLegacyKeys(legacyKeys);
    }

    if (!hasStoredStartup(stored)) {
      const startup = await detectStartup();
      if (!isSameStartup(next.state.startup, startup)) {
        next.state = { ...next.state, startup };
        await chrome.storage.local.set({ state: next.state });
      }
    }

    return next;
  });
}

function mergePreferences(current: PreferencesV2, patch: PreferencesPatch): PreferencesV2 {
  return {
    opening: patch.opening ? { ...current.opening, ...patch.opening } : current.opening,
    navigation: patch.navigation
      ? { ...current.navigation, ...patch.navigation }
      : current.navigation,
    appearance: patch.appearance
      ? { ...current.appearance, ...patch.appearance }
      : current.appearance,
    visibility: patch.visibility
      ? { ...current.visibility, ...patch.visibility }
      : current.visibility,
  };
}

export function updatePreferences(patch: PreferencesPatch): Promise<PreferencesV2> {
  return enqueueStorageTask(async () => {
    const stored = await chrome.storage.local.get([...ALL_CONFIG_KEYS]);
    const current = normalizeStorageV2(stored);
    const legacyKeys = getPresentLegacyKeys(stored);
    const preferences = normalizeStorageV2({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      preferences: mergePreferences(current.preferences, patch),
      state: current.state,
    }).preferences;

    if (stored.schemaVersion !== STORAGE_SCHEMA_VERSION) {
      await chrome.storage.local.set({
        schemaVersion: STORAGE_SCHEMA_VERSION,
        preferences,
        state: current.state,
      });
      await cleanupLegacyKeys(legacyKeys);
    } else {
      await chrome.storage.local.set({ preferences });
      if (legacyKeys.length > 0) {
        await cleanupLegacyKeys(legacyKeys);
      }
    }

    return preferences;
  });
}

export function updateState(patch: StatePatch): Promise<StateV2> {
  return enqueueStorageTask(async () => {
    const stored = await chrome.storage.local.get([...ALL_CONFIG_KEYS]);
    const current = normalizeStorageV2(stored);
    const legacyKeys = getPresentLegacyKeys(stored);
    const state = normalizeStorageV2({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      preferences: current.preferences,
      state: {
        startup: patch.startup ?? current.state.startup,
        hiddenIds: patch.hiddenIds ?? current.state.hiddenIds,
      },
    }).state;

    if (stored.schemaVersion !== STORAGE_SCHEMA_VERSION) {
      await chrome.storage.local.set({
        schemaVersion: STORAGE_SCHEMA_VERSION,
        preferences: current.preferences,
        state,
      });
      await cleanupLegacyKeys(legacyKeys);
    } else {
      await chrome.storage.local.set({ state });
      if (legacyKeys.length > 0) {
        await cleanupLegacyKeys(legacyKeys);
      }
    }

    return state;
  });
}
