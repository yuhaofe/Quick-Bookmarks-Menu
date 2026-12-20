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

export const OPEN_TARGETS = ['new', 'current', 'background'] as const;
export const DO_NOT_CLOSE_MODES = ['none', 'current', 'background', 'both'] as const;
export const HOVER_ENTER_SPEEDS = ['off', 'slow', 'medium', 'fast'] as const;
export const THEME_MODES = ['auto', 'light', 'dark'] as const;
export const LAYOUT_MODES = ['x', 'y'] as const;

export type OpenTarget = (typeof OPEN_TARGETS)[number];
export type DoNotCloseMode = (typeof DO_NOT_CLOSE_MODES)[number];
export type HoverEnterSpeed = (typeof HOVER_ENTER_SPEEDS)[number];
export type ThemeMode = (typeof THEME_MODES)[number];
export type LayoutMode = (typeof LAYOUT_MODES)[number];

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

function isDeepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, index) => isDeepEqual(item, b[index]))
    );
  }
  if (!isRecord(a) || !isRecord(b)) {
    return false;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  return keysB.every((key) => Object.hasOwn(a, key) && isDeepEqual(a[key], b[key]));
}

function normalizePreferences(
  rawPrefs: Record<string, unknown>,
  legacySource: Record<string, unknown>,
): PreferencesV2 {
  const rawOpening = isRecord(rawPrefs.opening) ? rawPrefs.opening : {};
  const rawNavigation = isRecord(rawPrefs.navigation) ? rawPrefs.navigation : {};
  const rawAppearance = isRecord(rawPrefs.appearance) ? rawPrefs.appearance : {};
  const rawVisibility = isRecord(rawPrefs.visibility) ? rawPrefs.visibility : {};

  return {
    opening: {
      openIn: pick(
        rawOpening.openIn ?? legacySource.openIn,
        OPEN_TARGETS,
        DEFAULT_PREFERENCES.opening.openIn,
      ),
      openInMiddle: pick(
        rawOpening.openInMiddle ?? legacySource.openInMiddle,
        OPEN_TARGETS,
        DEFAULT_PREFERENCES.opening.openInMiddle,
      ),
      middleClickFolder: normalizeMiddleClickFolder(rawOpening.middleClickFolder),
      doNotClose: pick(
        rawOpening.doNotClose ?? legacySource.doNotClose,
        DO_NOT_CLOSE_MODES,
        DEFAULT_PREFERENCES.opening.doNotClose,
      ),
    },
    navigation: {
      rootId: normalizeRootId(rawNavigation.rootId ?? legacySource.root),
      hoverEnter: pick(
        rawNavigation.hoverEnter ?? legacySource.hoverEnter,
        HOVER_ENTER_SPEEDS,
        DEFAULT_PREFERENCES.navigation.hoverEnter,
      ),
      sortOrder: normalizeSortOrder(rawNavigation.sortOrder),
    },
    appearance: {
      theme: pick(
        rawAppearance.theme ?? legacySource.theme,
        THEME_MODES,
        DEFAULT_PREFERENCES.appearance.theme,
      ),
      layout: pick(
        rawAppearance.layout ?? legacySource.scroll,
        LAYOUT_MODES,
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
          : typeof legacySource.showHidden === 'boolean'
            ? legacySource.showHidden
            : DEFAULT_PREFERENCES.visibility.showHidden,
    },
  };
}

function normalizeState(
  rawState: Record<string, unknown>,
  legacySource: Record<string, unknown>,
): StateV2 {
  return {
    startup: normalizeStartup(rawState.startup ?? legacySource.startup),
    hiddenIds: normalizeHiddenIds(rawState.hiddenIds ?? legacySource.hidden),
  };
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
    preferences: normalizePreferences({}, source),
    state: normalizeState({}, source),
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
  const rawState = isRecord(source.state) ? source.state : {};

  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    preferences: normalizePreferences(rawPrefs, source),
    state: normalizeState(rawState, source),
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
    if (!isDeepEqual(stored.preferences, next.preferences)) {
      updates.preferences = next.preferences;
    }
    if (!isDeepEqual(stored.state, next.state)) {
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
      if (!isDeepEqual(next.state.startup, startup)) {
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

function mutateStorage<K extends 'preferences' | 'state'>(
  section: K,
  buildNext: (current: StorageSchemaV2) => StorageSchemaV2[K],
): Promise<StorageSchemaV2[K]> {
  return enqueueStorageTask(async () => {
    const stored = await chrome.storage.local.get([...ALL_CONFIG_KEYS]);
    const current = normalizeStorageV2(stored);
    const legacyKeys = getPresentLegacyKeys(stored);
    const nextValue = buildNext(current);

    if (stored.schemaVersion !== STORAGE_SCHEMA_VERSION) {
      await chrome.storage.local.set({
        schemaVersion: STORAGE_SCHEMA_VERSION,
        preferences: section === 'preferences' ? nextValue : current.preferences,
        state: section === 'state' ? nextValue : current.state,
      });
    } else {
      await chrome.storage.local.set({ [section]: nextValue });
    }
    await cleanupLegacyKeys(legacyKeys);

    return nextValue;
  });
}

export function updatePreferences(patch: PreferencesPatch): Promise<PreferencesV2> {
  return mutateStorage('preferences', (current) =>
    normalizePreferences(
      mergePreferences(current.preferences, patch) as unknown as Record<string, unknown>,
      {},
    ),
  );
}

export function updateState(patch: StatePatch): Promise<StateV2> {
  return mutateStorage('state', (current) =>
    normalizeState(
      {
        startup: patch.startup ?? current.state.startup,
        hiddenIds: patch.hiddenIds ?? current.state.hiddenIds,
      },
      {},
    ),
  );
}
