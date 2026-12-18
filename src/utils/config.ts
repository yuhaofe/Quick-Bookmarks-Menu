export interface Configuration {
  startup: [string, number];
  openIn: 'new' | 'current' | 'background';
  openInMiddle: 'new' | 'current' | 'background';
  doNotClose: 'none' | 'current' | 'background' | 'both';
  hoverEnter: 'off' | 'slow' | 'medium' | 'fast';
  root: string;
  theme: 'auto' | 'light' | 'dark';
  scroll: 'x' | 'y';
  hidden: string[];
  showHidden: boolean;
}

export const CONFIG_KEYS: (keyof Configuration)[] = [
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
];

export const DEFAULT_CONFIG: Readonly<Configuration> = {
  startup: ['1', 18],
  openIn: 'new',
  openInMiddle: 'background',
  doNotClose: 'none',
  hoverEnter: 'medium',
  root: '0',
  theme: 'auto',
  scroll: 'y',
  hidden: [],
  showHidden: false,
};

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function normalizeStartup(value: unknown): [string, number] {
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].length > 0) {
    const count =
      typeof value[1] === 'number' && Number.isFinite(value[1]) && value[1] >= 0
        ? value[1]
        : DEFAULT_CONFIG.startup[1];
    return [value[0], count];
  }
  // Support legacy format where startup was stored as a single folder id string
  if (typeof value === 'string' && value.length > 0) {
    return [value, DEFAULT_CONFIG.startup[1]];
  }
  return [DEFAULT_CONFIG.startup[0], DEFAULT_CONFIG.startup[1]];
}

function normalizeRoot(value: unknown): string {
  const text = typeof value === 'number' && Number.isFinite(value) ? String(value) : value;
  if (typeof text === 'string') {
    const trimmed = text.trim();
    if (trimmed.length > 0 && !Number.isNaN(Number(trimmed))) {
      return trimmed;
    }
  }
  return DEFAULT_CONFIG.root;
}

function normalizeHidden(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function isSameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => item === b[index]);
  }
  return Object.is(a, b);
}

export function normalizeConfig(
  stored: Record<string, unknown> | Partial<Configuration> | null | undefined,
): Configuration {
  const source: Record<string, unknown> =
    stored && typeof stored === 'object' ? (stored as Record<string, unknown>) : {};
  return {
    startup: normalizeStartup(source.startup),
    openIn: pick(source.openIn, ['new', 'current', 'background'], DEFAULT_CONFIG.openIn),
    openInMiddle: pick(
      source.openInMiddle,
      ['new', 'current', 'background'],
      DEFAULT_CONFIG.openInMiddle,
    ),
    doNotClose: pick(
      source.doNotClose,
      ['none', 'current', 'background', 'both'],
      DEFAULT_CONFIG.doNotClose,
    ),
    hoverEnter: pick(
      source.hoverEnter,
      ['off', 'slow', 'medium', 'fast'],
      DEFAULT_CONFIG.hoverEnter,
    ),
    root: normalizeRoot(source.root),
    theme: pick(source.theme, ['auto', 'light', 'dark'], DEFAULT_CONFIG.theme),
    scroll: pick(source.scroll, ['x', 'y'], DEFAULT_CONFIG.scroll),
    hidden: normalizeHidden(source.hidden),
    showHidden:
      typeof source.showHidden === 'boolean' ? source.showHidden : DEFAULT_CONFIG.showHidden,
  };
}

export async function loadConfig(): Promise<Configuration> {
  const stored = await chrome.storage.local.get(CONFIG_KEYS);
  return normalizeConfig(stored);
}

export function hasStoredStartup(startup: unknown): boolean {
  return (
    (Array.isArray(startup) && typeof startup[0] === 'string' && startup[0].length > 0) ||
    (typeof startup === 'string' && startup.length > 0)
  );
}

export async function detectStartup(): Promise<[string, number]> {
  const count = DEFAULT_CONFIG.startup[1];
  try {
    const results = await chrome.bookmarks.get('1'); // check for mobile browsers without bookmark bar
    if (Array.isArray(results) && results.length > 0) {
      return ['1', count];
    }
  } catch {
    // Bookmark bar node unavailable; fall back to root node
  }
  return ['0', count];
}

export async function initConfig(): Promise<Configuration> {
  const stored = await chrome.storage.local.get(CONFIG_KEYS);
  const config = normalizeConfig(stored);

  const updates: Partial<Configuration> = {};
  for (const key of CONFIG_KEYS) {
    if (!isSameValue(stored[key], config[key])) {
      Object.assign(updates, { [key]: config[key] });
    }
  }

  // Persist defaults before probing bookmarks so a failed or slow probe cannot leave storage empty
  if (Object.keys(updates).length > 0) {
    await chrome.storage.local.set(updates);
  }

  if (!hasStoredStartup(stored.startup)) {
    const startup = await detectStartup();
    if (!isSameValue(startup, config.startup)) {
      config.startup = startup;
      await chrome.storage.local.set({ startup });
    }
  }

  return config;
}
