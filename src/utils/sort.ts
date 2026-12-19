export const SORT_ORDER_OPTIONS = ['default', 'recent', 'name', 'reverse'] as const;

export type SortOrder = (typeof SORT_ORDER_OPTIONS)[number];

export const DEFAULT_SORT_ORDER: SortOrder = 'default';

const titleCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function normalizeSortOrder(value: unknown): SortOrder {
  return typeof value === 'string' && (SORT_ORDER_OPTIONS as readonly string[]).includes(value)
    ? (value as SortOrder)
    : DEFAULT_SORT_ORDER;
}

/**
 * Return a sorted shallow copy of bookmark nodes without mutating the source array
 * or forcing folders to the top.
 */
export function sortBookmarks(
  items: readonly chrome.bookmarks.BookmarkTreeNode[],
  order: SortOrder,
): chrome.bookmarks.BookmarkTreeNode[] {
  if (order === 'default') {
    return [...items];
  }
  if (order === 'reverse') {
    return [...items].reverse();
  }

  return items
    .map((item, position) => ({ item, position }))
    .sort((a, b) => {
      if (order === 'recent') {
        const diff = (b.item.dateAdded ?? 0) - (a.item.dateAdded ?? 0);
        if (diff !== 0) {
          return diff;
        }
      } else {
        const diff = titleCollator.compare(a.item.title, b.item.title);
        if (diff !== 0) {
          return diff;
        }
      }
      return a.position - b.position;
    })
    .map(({ item }) => item);
}
