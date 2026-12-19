export interface BookmarkNavParams {
  key: string;
  currentIndex: number;
  count: number;
  horiz: boolean;
  rows: number;
  inSearchView: boolean;
}

export type BookmarkNavAction =
  | { type: 'focus'; index: number }
  | { type: 'search' }
  | { type: 'enter' }
  | { type: 'parent' }
  | null;

export function isEditableTarget(target: EventTarget | null): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function hasActiveOverlay(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  return Boolean(document.querySelector('.context-menu.show-flex, .confirm-banner'));
}

export function shouldStartTypeToSearch(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) {
    return false;
  }
  if (e.key.length !== 1 || e.key.trim().length === 0) {
    return false;
  }
  if (isEditableTarget(e.target) || hasActiveOverlay()) {
    return false;
  }
  return true;
}

export function resolveBookmarkNavAction(params: BookmarkNavParams): BookmarkNavAction {
  const { key, currentIndex, count, horiz, rows, inSearchView } = params;
  const colStep = Math.max(1, rows);

  switch (key) {
    case 'Backspace':
      return inSearchView ? { type: 'search' } : { type: 'parent' };

    case 'ArrowLeft':
      if (horiz) {
        if (count === 0) {
          return null;
        }
        return {
          type: 'focus',
          index: currentIndex < 0 ? 0 : Math.max(0, currentIndex - colStep),
        };
      }
      return { type: 'parent' };

    case 'ArrowRight':
      if (horiz) {
        if (count === 0) {
          return null;
        }
        return {
          type: 'focus',
          index: currentIndex < 0 ? 0 : Math.min(count - 1, currentIndex + colStep),
        };
      }
      return currentIndex >= 0 && currentIndex < count ? { type: 'enter' } : null;

    case 'ArrowDown':
      if (count === 0) {
        return null;
      }
      if (currentIndex < 0) {
        return { type: 'focus', index: 0 };
      }
      return { type: 'focus', index: Math.min(count - 1, currentIndex + 1) };

    case 'ArrowUp':
      if (count === 0) {
        return inSearchView ? { type: 'search' } : null;
      }
      if (currentIndex < 0) {
        return { type: 'focus', index: count - 1 };
      }
      if (currentIndex === 0 && inSearchView) {
        return { type: 'search' };
      }
      return { type: 'focus', index: Math.max(0, currentIndex - 1) };

    case 'Home':
      return count === 0 ? null : { type: 'focus', index: 0 };

    case 'End':
      return count === 0 ? null : { type: 'focus', index: count - 1 };

    default:
      return null;
  }
}
