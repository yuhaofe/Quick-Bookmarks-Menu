import { describe, expect, it } from 'vitest';
import { canEditBookmarkNode, validateBookmarkEdit } from './edit';

function makeNode(
  overrides: Partial<chrome.bookmarks.BookmarkTreeNode> & { id: string; title: string },
): chrome.bookmarks.BookmarkTreeNode {
  return {
    syncing: false,
    ...overrides,
  };
}

describe('canEditBookmarkNode', () => {
  it('allows normal user bookmarks and folders only', () => {
    expect(
      canEditBookmarkNode(
        makeNode({ id: '10', parentId: '1', title: 'Example', url: 'https://example.com' }),
      ),
    ).toBe(true);
    expect(canEditBookmarkNode(makeNode({ id: '11', parentId: '1', title: 'My Folder' }))).toBe(
      true,
    );

    expect(canEditBookmarkNode(makeNode({ id: '0', title: 'Root' }))).toBe(false);
    expect(canEditBookmarkNode(makeNode({ id: '1', parentId: '0', title: 'Bookmarks bar' }))).toBe(
      false,
    );
    expect(
      canEditBookmarkNode(
        makeNode({
          id: '2',
          parentId: '1',
          title: 'Managed',
          url: 'https://corp.example',
          unmodifiable: 'managed',
        }),
      ),
    ).toBe(false);
    expect(
      canEditBookmarkNode(
        makeNode({
          id: '12',
          parentId: '1',
          title: 'System folder',
          folderType: 'bookmarks-bar',
        }),
      ),
    ).toBe(false);
  });
});

describe('validateBookmarkEdit', () => {
  it('requires non-empty trimmed folder names and returns minimal diff/undo', () => {
    expect(
      validateBookmarkEdit({
        isFolder: true,
        originalTitle: 'Docs',
        draftTitle: '   ',
        draftUrl: '',
      }),
    ).toEqual({ ok: false, errorKey: 'edit_folder_name_required' });

    expect(
      validateBookmarkEdit({
        isFolder: true,
        originalTitle: 'Docs',
        draftTitle: '  Docs  ',
        draftUrl: '',
      }),
    ).toEqual({ ok: true, changes: null, undoChanges: null, nextTitle: 'Docs' });

    expect(
      validateBookmarkEdit({
        isFolder: true,
        originalTitle: 'Docs',
        draftTitle: '  Guides ',
        draftUrl: '',
      }),
    ).toEqual({
      ok: true,
      changes: { title: 'Guides' },
      undoChanges: { title: 'Docs' },
      nextTitle: 'Guides',
    });
  });

  it('allows empty bookmark titles and renaming existing bookmarklets without touching URL', () => {
    expect(
      validateBookmarkEdit({
        isFolder: false,
        originalTitle: 'GitHub',
        originalUrl: 'https://github.com',
        draftTitle: '   ',
        draftUrl: 'https://github.com',
      }),
    ).toEqual({
      ok: true,
      changes: { title: '' },
      undoChanges: { title: 'GitHub' },
      nextTitle: '',
    });

    expect(
      validateBookmarkEdit({
        isFolder: false,
        originalTitle: 'Run JS',
        originalUrl: 'javascript:alert(1)',
        draftTitle: 'Renamed JS',
        draftUrl: 'javascript:alert(1)',
      }),
    ).toEqual({
      ok: true,
      changes: { title: 'Renamed JS' },
      undoChanges: { title: 'Run JS' },
      nextTitle: 'Renamed JS',
    });
  });

  it('validates changed URLs and builds exact undo payload', () => {
    expect(
      validateBookmarkEdit({
        isFolder: false,
        originalTitle: 'Example',
        originalUrl: 'https://example.com',
        draftTitle: 'Example',
        draftUrl: 'not-a-url',
      }),
    ).toEqual({ ok: false, errorKey: 'edit_url_invalid' });

    expect(
      validateBookmarkEdit({
        isFolder: false,
        originalTitle: 'Example',
        originalUrl: 'https://example.com',
        draftTitle: 'Example',
        draftUrl: '   ',
      }),
    ).toEqual({ ok: false, errorKey: 'edit_url_invalid' });

    expect(
      validateBookmarkEdit({
        isFolder: false,
        originalTitle: 'Example',
        originalUrl: 'https://example.com',
        draftTitle: 'New Title',
        draftUrl: '  https://example.org/new  ',
      }),
    ).toEqual({
      ok: true,
      changes: { title: 'New Title', url: 'https://example.org/new' },
      undoChanges: { title: 'Example', url: 'https://example.com' },
      nextTitle: 'New Title',
    });

    expect(
      validateBookmarkEdit({
        isFolder: false,
        originalTitle: 'Example',
        originalUrl: 'https://example.com',
        draftTitle: 'Example',
        draftUrl: 'https://example.com',
      }),
    ).toEqual({ ok: true, changes: null, undoChanges: null, nextTitle: 'Example' });
  });
});
