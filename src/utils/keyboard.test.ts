import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearKeyboardNavigation,
  isRecentKeyboardNavigation,
  KEYBOARD_HOVER_SUPPRESS_MS,
  markKeyboardNavigation,
} from './interaction';
import {
  hasActiveOverlay,
  isEditableTarget,
  resolveBookmarkNavAction,
  shouldStartTypeToSearch,
} from './keyboard';

function makeKeyEvent(overrides: Partial<KeyboardEvent> = {}): KeyboardEvent {
  return {
    key: 'a',
    defaultPrevented: false,
    isComposing: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    target: document.body,
    ...overrides,
  } as KeyboardEvent;
}

describe('keyboard helpers', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    clearKeyboardNavigation();
    vi.restoreAllMocks();
  });

  it('detects editable targets and active overlays', () => {
    const input = document.createElement('input');
    const select = document.createElement('select');
    const textarea = document.createElement('textarea');
    const button = document.createElement('button');
    document.body.append(input, select, textarea, button);

    expect(isEditableTarget(input)).toBe(true);
    expect(isEditableTarget(select)).toBe(true);
    expect(isEditableTarget(textarea)).toBe(true);
    expect(isEditableTarget(button)).toBe(false);
    expect(isEditableTarget(null)).toBe(false);

    expect(hasActiveOverlay()).toBe(false);
    const menu = document.createElement('div');
    menu.className = 'context-menu show-flex';
    document.body.append(menu);
    expect(hasActiveOverlay()).toBe(true);

    menu.remove();
    const banner = document.createElement('div');
    banner.className = 'confirm-banner';
    document.body.append(banner);
    expect(hasActiveOverlay()).toBe(true);
  });

  it('starts type-to-search only for safe printable non-space keys', () => {
    expect(shouldStartTypeToSearch(makeKeyEvent({ key: 'g' }))).toBe(true);
    expect(shouldStartTypeToSearch(makeKeyEvent({ key: '中' }))).toBe(true);

    expect(shouldStartTypeToSearch(makeKeyEvent({ key: ' ' }))).toBe(false);
    expect(shouldStartTypeToSearch(makeKeyEvent({ key: 'Enter' }))).toBe(false);
    expect(shouldStartTypeToSearch(makeKeyEvent({ key: 'a', ctrlKey: true }))).toBe(false);
    expect(shouldStartTypeToSearch(makeKeyEvent({ key: 'a', metaKey: true }))).toBe(false);
    expect(shouldStartTypeToSearch(makeKeyEvent({ key: 'a', altKey: true }))).toBe(false);
    expect(shouldStartTypeToSearch(makeKeyEvent({ key: 'a', isComposing: true }))).toBe(false);
    expect(shouldStartTypeToSearch(makeKeyEvent({ key: 'a', defaultPrevented: true }))).toBe(false);

    const input = document.createElement('input');
    document.body.append(input);
    expect(shouldStartTypeToSearch(makeKeyEvent({ key: 'a', target: input }))).toBe(false);

    const banner = document.createElement('div');
    banner.className = 'confirm-banner';
    document.body.append(banner);
    expect(shouldStartTypeToSearch(makeKeyEvent({ key: 'a' }))).toBe(false);
  });

  it('resolves vertical list navigation with clamping and parent/enter actions', () => {
    const base = { count: 4, horiz: false, rows: 4, inSearchView: false };

    expect(resolveBookmarkNavAction({ ...base, key: 'ArrowDown', currentIndex: -1 })).toEqual({
      type: 'focus',
      index: 0,
    });
    expect(resolveBookmarkNavAction({ ...base, key: 'ArrowDown', currentIndex: 3 })).toEqual({
      type: 'focus',
      index: 3,
    });
    expect(resolveBookmarkNavAction({ ...base, key: 'ArrowUp', currentIndex: -1 })).toEqual({
      type: 'focus',
      index: 3,
    });
    expect(resolveBookmarkNavAction({ ...base, key: 'ArrowUp', currentIndex: 0 })).toEqual({
      type: 'focus',
      index: 0,
    });
    expect(resolveBookmarkNavAction({ ...base, key: 'Home', currentIndex: 2 })).toEqual({
      type: 'focus',
      index: 0,
    });
    expect(resolveBookmarkNavAction({ ...base, key: 'End', currentIndex: 0 })).toEqual({
      type: 'focus',
      index: 3,
    });
    expect(resolveBookmarkNavAction({ ...base, key: 'ArrowRight', currentIndex: 1 })).toEqual({
      type: 'enter',
    });
    expect(resolveBookmarkNavAction({ ...base, key: 'ArrowRight', currentIndex: -1 })).toBeNull();
    expect(resolveBookmarkNavAction({ ...base, key: 'ArrowLeft', currentIndex: 1 })).toEqual({
      type: 'parent',
    });
    expect(resolveBookmarkNavAction({ ...base, key: 'Backspace', currentIndex: -1 })).toEqual({
      type: 'parent',
    });
    expect(
      resolveBookmarkNavAction({ ...base, count: 0, key: 'ArrowDown', currentIndex: -1 }),
    ).toBeNull();
    expect(
      resolveBookmarkNavAction({ ...base, count: 0, key: 'Backspace', currentIndex: -1 }),
    ).toEqual({ type: 'parent' });
  });

  it('resolves horizontal multi-column jumps and search-view return-to-input', () => {
    const horiz = { count: 25, horiz: true, rows: 18, inSearchView: false };
    expect(resolveBookmarkNavAction({ ...horiz, key: 'ArrowRight', currentIndex: -1 })).toEqual({
      type: 'focus',
      index: 0,
    });
    expect(resolveBookmarkNavAction({ ...horiz, key: 'ArrowRight', currentIndex: 2 })).toEqual({
      type: 'focus',
      index: 20,
    });
    expect(resolveBookmarkNavAction({ ...horiz, key: 'ArrowRight', currentIndex: 10 })).toEqual({
      type: 'focus',
      index: 24,
    });
    expect(resolveBookmarkNavAction({ ...horiz, key: 'ArrowLeft', currentIndex: 20 })).toEqual({
      type: 'focus',
      index: 2,
    });
    expect(resolveBookmarkNavAction({ ...horiz, key: 'ArrowLeft', currentIndex: 3 })).toEqual({
      type: 'focus',
      index: 0,
    });
    expect(resolveBookmarkNavAction({ ...horiz, key: 'Backspace', currentIndex: 3 })).toEqual({
      type: 'parent',
    });

    const search = { count: 3, horiz: false, rows: 3, inSearchView: true };
    expect(resolveBookmarkNavAction({ ...search, key: 'ArrowUp', currentIndex: 0 })).toEqual({
      type: 'search',
    });
    expect(resolveBookmarkNavAction({ ...search, key: 'Backspace', currentIndex: 1 })).toEqual({
      type: 'search',
    });
    expect(
      resolveBookmarkNavAction({ ...search, count: 0, key: 'ArrowUp', currentIndex: -1 }),
    ).toEqual({ type: 'search' });
  });

  it('tracks recent keyboard navigation to suppress accidental hover-enter', () => {
    expect(isRecentKeyboardNavigation(1000)).toBe(false);
    markKeyboardNavigation(1000);
    expect(isRecentKeyboardNavigation(1000 + KEYBOARD_HOVER_SUPPRESS_MS - 1)).toBe(true);
    expect(isRecentKeyboardNavigation(1000 + KEYBOARD_HOVER_SUPPRESS_MS)).toBe(false);

    markKeyboardNavigation(2000);
    clearKeyboardNavigation();
    expect(isRecentKeyboardNavigation(2050)).toBe(false);
  });
});
