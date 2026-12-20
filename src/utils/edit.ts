export interface BookmarkEditInput {
  isFolder: boolean;
  originalTitle: string;
  originalUrl?: string;
  draftTitle: string;
  draftUrl: string;
}

export type BookmarkEditErrorKey = 'edit_folder_name_required' | 'edit_url_invalid';

export type BookmarkEditValidationResult =
  | {
      ok: true;
      changes: chrome.bookmarks.UpdateChanges | null;
      undoChanges: chrome.bookmarks.UpdateChanges | null;
      nextTitle: string;
    }
  | {
      ok: false;
      errorKey: BookmarkEditErrorKey;
    };

/**
 * Determine whether a bookmark node can be safely renamed/edited.
 * Excludes managed nodes, Chrome 134+ browser-owned system folders, and root nodes.
 */
export function canEditBookmarkNode(node: chrome.bookmarks.BookmarkTreeNode): boolean {
  if (node.unmodifiable || node.folderType) {
    return false;
  }
  if (!node.parentId || node.id === '0' || node.parentId === '0') {
    return false;
  }
  return true;
}

function isValidUrlSyntax(url: string): boolean {
  if (url.length === 0) {
    return false;
  }
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function validateBookmarkEdit(input: BookmarkEditInput): BookmarkEditValidationResult {
  const nextTitle = input.draftTitle.trim();

  if (input.isFolder) {
    if (nextTitle.length === 0) {
      return { ok: false, errorKey: 'edit_folder_name_required' };
    }
    if (nextTitle === input.originalTitle) {
      return { ok: true, changes: null, undoChanges: null, nextTitle };
    }
    return {
      ok: true,
      changes: { title: nextTitle },
      undoChanges: { title: input.originalTitle },
      nextTitle,
    };
  }

  const originalUrl = input.originalUrl ?? '';
  const nextUrl = input.draftUrl.trim();
  const titleChanged = nextTitle !== input.originalTitle;
  const urlChanged = nextUrl !== originalUrl;

  if (urlChanged && !isValidUrlSyntax(nextUrl)) {
    return { ok: false, errorKey: 'edit_url_invalid' };
  }

  if (!titleChanged && !urlChanged) {
    return { ok: true, changes: null, undoChanges: null, nextTitle };
  }

  const changes: chrome.bookmarks.UpdateChanges = {};
  const undoChanges: chrome.bookmarks.UpdateChanges = {};

  if (titleChanged) {
    changes.title = nextTitle;
    undoChanges.title = input.originalTitle;
  }
  if (urlChanged) {
    changes.url = nextUrl;
    undoChanges.url = originalUrl;
  }

  return { ok: true, changes, undoChanges, nextTitle };
}
