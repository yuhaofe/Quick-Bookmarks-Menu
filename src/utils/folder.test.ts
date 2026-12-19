import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  collectFolderBookmarkUrls,
  DEFAULT_MIDDLE_CLICK_FOLDER,
  FOLDER_OPEN_CONFIRM_THRESHOLD,
  isOpenableBookmarkUrl,
  normalizeMiddleClickFolder,
  openFolderUrls,
} from './folder';

function makeNode(
  overrides: Partial<chrome.bookmarks.BookmarkTreeNode> & { id: string; title: string },
): chrome.bookmarks.BookmarkTreeNode {
  return {
    syncing: false,
    ...overrides,
  };
}

describe('folder utilities', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normalizes middle-click folder modes and keeps confirm threshold at 15', () => {
    expect(DEFAULT_MIDDLE_CLICK_FOLDER).toBe('off');
    expect(FOLDER_OPEN_CONFIRM_THRESHOLD).toBe(15);
    expect(normalizeMiddleClickFolder('off')).toBe('off');
    expect(normalizeMiddleClickFolder('tabs')).toBe('tabs');
    expect(normalizeMiddleClickFolder('window')).toBe('window');
    expect(normalizeMiddleClickFolder('invalid')).toBe('off');
    expect(normalizeMiddleClickFolder(null)).toBe('off');
  });

  it('validates openable bookmark URLs and blocks script/data protocols', () => {
    expect(isOpenableBookmarkUrl('https://example.com')).toBe(true);
    expect(isOpenableBookmarkUrl('http://localhost:3000/test')).toBe(true);
    expect(isOpenableBookmarkUrl('chrome://bookmarks')).toBe(true);
    expect(isOpenableBookmarkUrl('edge://settings')).toBe(true);
    expect(isOpenableBookmarkUrl('  https://example.com/trimmed  ')).toBe(true);

    expect(isOpenableBookmarkUrl(undefined)).toBe(false);
    expect(isOpenableBookmarkUrl('')).toBe(false);
    expect(isOpenableBookmarkUrl('   ')).toBe(false);
    expect(isOpenableBookmarkUrl('javascript:alert(1)')).toBe(false);
    expect(isOpenableBookmarkUrl('JAVASCRIPT:void(0)')).toBe(false);
    expect(isOpenableBookmarkUrl('data:text/html,<h1>x</h1>')).toBe(false);
    expect(isOpenableBookmarkUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isOpenableBookmarkUrl('not a url')).toBe(false);
  });

  it('collects only direct non-hidden openable bookmarks in active sort order', () => {
    const children: chrome.bookmarks.BookmarkTreeNode[] = [
      makeNode({ id: '1', title: 'Beta', url: 'https://beta.example', dateAdded: 100 }),
      makeNode({
        id: '2',
        title: 'Subfolder',
        children: [makeNode({ id: '2a', title: 'Nested', url: 'https://nested.example' })],
      }),
      makeNode({ id: '3', title: 'Hidden', url: 'https://hidden.example', dateAdded: 300 }),
      makeNode({ id: '4', title: 'Bookmarklet', url: 'javascript:alert(1)', dateAdded: 400 }),
      makeNode({
        id: '5',
        title: 'Alpha',
        url: '  https://alpha.example  ',
        dateAdded: 200,
      }),
    ];

    expect(collectFolderBookmarkUrls(children, { hiddenIds: ['3'], sortOrder: 'default' })).toEqual(
      ['https://beta.example', 'https://alpha.example'],
    );
    expect(collectFolderBookmarkUrls(children, { hiddenIds: ['3'], sortOrder: 'reverse' })).toEqual(
      ['https://alpha.example', 'https://beta.example'],
    );
    expect(collectFolderBookmarkUrls(children, { hiddenIds: ['3'], sortOrder: 'recent' })).toEqual([
      'https://alpha.example',
      'https://beta.example',
    ]);
    expect(collectFolderBookmarkUrls(children, { hiddenIds: ['3'], sortOrder: 'name' })).toEqual([
      'https://alpha.example',
      'https://beta.example',
    ]);
  });

  it('opens background tabs concurrently before closing popup when keepOpen is false', async () => {
    const events: string[] = [];
    const tabsCreate = vi.fn(async ({ url }: chrome.tabs.CreateProperties) => {
      events.push(`create:${url}`);
      return { id: 1 };
    });
    const closeSpy = vi.fn(() => {
      events.push('close');
    });

    vi.stubGlobal('chrome', {
      tabs: { create: tabsCreate },
      windows: { create: vi.fn() },
    });
    vi.stubGlobal('window', { close: closeSpy });

    const result = await openFolderUrls(['https://a.example', 'https://b.example'], 'tabs', false);

    expect(result).toEqual({ opened: 2, failed: 0 });
    expect(tabsCreate).toHaveBeenNthCalledWith(1, { url: 'https://a.example', active: false });
    expect(tabsCreate).toHaveBeenNthCalledWith(2, { url: 'https://b.example', active: false });
    expect(events).toEqual(['create:https://a.example', 'create:https://b.example', 'close']);
  });

  it('keeps popup open when keepOpen is true or all tabs fail to create', async () => {
    const tabsCreate = vi
      .fn()
      .mockResolvedValueOnce({ id: 1 })
      .mockRejectedValueOnce(new Error('fail'))
      .mockRejectedValueOnce(new Error('fail'));
    const closeSpy = vi.fn();

    vi.stubGlobal('chrome', {
      tabs: { create: tabsCreate },
      windows: { create: vi.fn() },
    });
    vi.stubGlobal('window', { close: closeSpy });

    const keepOpenResult = await openFolderUrls(['https://a.example'], 'tabs', true);
    expect(keepOpenResult).toEqual({ opened: 1, failed: 0 });
    expect(closeSpy).not.toHaveBeenCalled();

    const allFailResult = await openFolderUrls(
      ['https://bad1.example', 'https://bad2.example'],
      'tabs',
      false,
    );
    expect(allFailResult).toEqual({ opened: 0, failed: 2 });
    expect(closeSpy).not.toHaveBeenCalled();
  });

  it('opens all URLs in a new window and handles creation failure cleanly', async () => {
    const windowsCreate = vi
      .fn()
      .mockResolvedValueOnce({ id: 99 })
      .mockRejectedValueOnce(new Error('blocked'));
    const closeSpy = vi.fn();

    vi.stubGlobal('chrome', {
      tabs: { create: vi.fn() },
      windows: { create: windowsCreate },
    });
    vi.stubGlobal('window', { close: closeSpy });

    const ok = await openFolderUrls(['https://a.example', 'https://b.example'], 'window', false);
    expect(ok).toEqual({ opened: 2, failed: 0 });
    expect(windowsCreate).toHaveBeenCalledWith({
      url: ['https://a.example', 'https://b.example'],
    });
    expect(closeSpy).toHaveBeenCalledTimes(1);

    const err = await openFolderUrls(['https://a.example'], 'window', false);
    expect(err).toEqual({ opened: 0, failed: 1 });
    expect(closeSpy).toHaveBeenCalledTimes(1);
  });
});
