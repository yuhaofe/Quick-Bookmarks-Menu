import { describe, expect, it } from 'vitest';
import { normalizeSortOrder, sortBookmarks } from './sort';

type Node = chrome.bookmarks.BookmarkTreeNode;

const makeItems = (): Node[] => [
  { id: '1', title: 'Item 10', url: 'https://a.example', dateAdded: 200, syncing: false },
  { id: '2', title: 'Alpha Folder', dateAdded: 500, syncing: false },
  { id: '3', title: 'item 2', url: 'https://b.example', dateAdded: 500, syncing: false },
  { id: '4', title: 'Beta', url: 'https://c.example', syncing: false },
  { id: '5', title: '中文', dateAdded: 100, syncing: false },
];

describe('normalizeSortOrder', () => {
  it('accepts valid sort orders and falls back to default', () => {
    expect(normalizeSortOrder('default')).toBe('default');
    expect(normalizeSortOrder('recent')).toBe('recent');
    expect(normalizeSortOrder('name')).toBe('name');
    expect(normalizeSortOrder('reverse')).toBe('reverse');
    expect(normalizeSortOrder('dateLastUsed')).toBe('default');
    expect(normalizeSortOrder(123)).toBe('default');
    expect(normalizeSortOrder(undefined)).toBe('default');
  });
});

describe('sortBookmarks', () => {
  it('preserves browser order without mutating input for default', () => {
    const items = makeItems();
    const sorted = sortBookmarks(items, 'default');
    expect(sorted.map((item) => item.id)).toEqual(['1', '2', '3', '4', '5']);
    expect(sorted).not.toBe(items);
  });

  it('reverses default order exactly including folders for reverse', () => {
    const items = makeItems();
    const sorted = sortBookmarks(items, 'reverse');
    expect(sorted.map((item) => item.id)).toEqual(['5', '4', '3', '2', '1']);
    expect(items.map((item) => item.id)).toEqual(['1', '2', '3', '4', '5']);
  });

  it('sorts by dateAdded descending, mixing folders and links, with stable tie-breaking', () => {
    const items = makeItems();
    const sorted = sortBookmarks(items, 'recent');
    expect(sorted.map((item) => item.id)).toEqual(['2', '3', '1', '5', '4']);
  });

  it('sorts by title with natural numbers and case-insensitivity without pinning folders', () => {
    const items = makeItems();
    const sorted = sortBookmarks(items, 'name');
    const latinIds = sorted.filter((item) => item.id !== '5').map((item) => item.id);
    // Relative Latin order is locale-independent; CJK placement varies by system locale (zh-CN vs en-US CI)
    expect(latinIds).toEqual(['2', '4', '3', '1']);
    expect(sorted.map((item) => item.id)).toContain('5');
  });
});
