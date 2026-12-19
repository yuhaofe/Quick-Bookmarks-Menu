import { type SortOrder, sortBookmarks } from './sort';

export const MIDDLE_CLICK_FOLDER_MODES = ['off', 'tabs', 'window'] as const;

export type MiddleClickFolderMode = (typeof MIDDLE_CLICK_FOLDER_MODES)[number];
export type FolderOpenTarget = 'tabs' | 'window';

export const DEFAULT_MIDDLE_CLICK_FOLDER: MiddleClickFolderMode = 'off';
export const FOLDER_OPEN_CONFIRM_THRESHOLD = 15;

const BLOCKED_PROTOCOLS = new Set(['javascript:', 'vbscript:', 'data:']);

export interface CollectFolderUrlsOptions {
  hiddenIds: readonly string[];
  sortOrder: SortOrder;
}

export interface OpenFolderResult {
  opened: number;
  failed: number;
}

export function normalizeMiddleClickFolder(value: unknown): MiddleClickFolderMode {
  return typeof value === 'string' &&
    (MIDDLE_CLICK_FOLDER_MODES as readonly string[]).includes(value)
    ? (value as MiddleClickFolderMode)
    : DEFAULT_MIDDLE_CLICK_FOLDER;
}

export function isOpenableBookmarkUrl(url: string | undefined): url is string {
  if (typeof url !== 'string') {
    return false;
  }
  const trimmed = url.trim();
  if (trimmed.length === 0) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return !BLOCKED_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

/**
 * Collect direct child bookmark URLs (never recursing into subfolders)
 * in the active display sort order while skipping hidden and non-openable entries.
 */
export function collectFolderBookmarkUrls(
  children: readonly chrome.bookmarks.BookmarkTreeNode[],
  options: CollectFolderUrlsOptions,
): string[] {
  const hiddenSet = new Set(options.hiddenIds);
  const urls: string[] = [];
  for (const node of sortBookmarks(children, options.sortOrder)) {
    if (!hiddenSet.has(node.id) && isOpenableBookmarkUrl(node.url)) {
      urls.push(node.url.trim());
    }
  }
  return urls;
}

export async function openFolderUrls(
  urls: readonly string[],
  target: FolderOpenTarget,
  keepOpen: boolean,
): Promise<OpenFolderResult> {
  if (urls.length === 0) {
    return { opened: 0, failed: 0 };
  }

  if (target === 'window') {
    try {
      await chrome.windows.create({ url: [...urls] });
      if (!keepOpen) {
        window.close();
      }
      return { opened: urls.length, failed: 0 };
    } catch {
      return { opened: 0, failed: urls.length };
    }
  }

  const results = await Promise.allSettled(
    urls.map((url) => chrome.tabs.create({ url, active: false })),
  );
  let opened = 0;
  let failed = 0;
  for (const result of results) {
    if (result.status === 'fulfilled') {
      opened += 1;
    } else {
      failed += 1;
    }
  }
  if (opened > 0 && !keepOpen) {
    window.close();
  }
  return { opened, failed };
}
