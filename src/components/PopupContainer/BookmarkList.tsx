import type { RefObject } from 'preact';
import { useContext, useEffect, useMemo, useRef } from 'preact/hooks';
import { markKeyboardNavigation } from '../../utils/interaction';
import { hasActiveOverlay, isEditableTarget, resolveBookmarkNavAction } from '../../utils/keyboard';
import { ITEM_HEIGHT, type PopupLayout } from '../../utils/layout';
import { sortBookmarks } from '../../utils/sort';
import { StoreContext } from '../ContextWrapper';
import BookmarkItem from './BookmarkItem';
import './BookmarkList.scss';

export interface BookmarkListProps {
  list: chrome.bookmarks.BookmarkTreeNode[];
  hidden: string[];
  horiz: boolean;
  active: boolean;
  layout: PopupLayout;
  viewType: 'folder' | 'search' | 'hidden';
  query?: string;
  focusFirstResultRef?: RefObject<(() => void) | null>;
  onFocusSearchInput?: (appendChar?: string) => void;
  onGoParent?: () => void;
}

export default function BookmarkList(props: BookmarkListProps) {
  const { preferences } = useContext(StoreContext);
  const listRef = useRef<HTMLDivElement>(null);
  const isEmpty = props.list.length === 0;
  const sortOrder = preferences.navigation.sortOrder;
  const hiddenSet = useMemo(() => new Set(props.hidden), [props.hidden]);
  const displayedItems = useMemo(() => {
    if (props.viewType === 'search') {
      return props.list;
    }
    return sortBookmarks(props.list, sortOrder);
  }, [props.list, props.viewType, sortOrder]);

  useEffect(() => {
    if (!props.active) {
      return;
    }

    const getVisibleButtons = (): HTMLButtonElement[] => {
      if (!listRef.current) {
        return [];
      }
      return Array.from(
        listRef.current.querySelectorAll<HTMLButtonElement>(
          '.bookmark-item.show-flex > .bookmark-item-button',
        ),
      );
    };

    const focusIndex = (index: number) => {
      const target = getVisibleButtons()[index];
      if (!target) {
        return;
      }
      markKeyboardNavigation();
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };

    const focusFirst = () => {
      focusIndex(0);
    };

    if (props.focusFirstResultRef) {
      props.focusFirstResultRef.current = focusFirst;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      if (hasActiveOverlay() || isEditableTarget(e.target)) {
        return;
      }

      if (props.viewType === 'search' && e.key.length === 1 && e.key.trim().length > 0) {
        e.preventDefault();
        props.onFocusSearchInput?.(e.key);
        return;
      }

      const buttons = getVisibleButtons();
      const activeEl = document.activeElement;
      const currentIndex = activeEl instanceof HTMLButtonElement ? buttons.indexOf(activeEl) : -1;

      const action = resolveBookmarkNavAction({
        key: e.key,
        currentIndex,
        count: buttons.length,
        horiz: props.horiz,
        rows: props.layout.rows,
        inSearchView: props.viewType === 'search',
      });
      if (!action) {
        return;
      }

      switch (action.type) {
        case 'focus':
          e.preventDefault();
          focusIndex(action.index);
          break;
        case 'search':
          e.preventDefault();
          props.onFocusSearchInput?.();
          break;
        case 'enter': {
          const currentButton = buttons[currentIndex];
          if (currentButton?.dataset.itemType === 'folder') {
            e.preventDefault();
            currentButton.click();
          }
          break;
        }
        case 'parent':
          if (props.onGoParent) {
            e.preventDefault();
            props.onGoParent();
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (props.focusFirstResultRef?.current === focusFirst) {
        props.focusFirstResultRef.current = null;
      }
    };
  }, [
    props.active,
    props.horiz,
    props.layout.rows,
    props.viewType,
    props.focusFirstResultRef,
    props.onFocusSearchInput,
    props.onGoParent,
  ]);
  const gridStyle = props.horiz
    ? {
        width: `${props.layout.contentWidth}px`,
        height: isEmpty ? undefined : `${props.layout.gridHeight ?? 0}px`,
        ...(props.layout.rows > 0
          ? {
              gridTemplateColumns: `repeat(${props.layout.columns}, ${props.layout.columnWidth}px)`,
              gridTemplateRows: `repeat(${props.layout.rows}, ${ITEM_HEIGHT}px)`,
            }
          : {}),
      }
    : {
        width: `${props.layout.contentWidth}px`,
      };

  const emptyMessage =
    props.viewType === 'search'
      ? props.query && props.query.trim().length > 0
        ? chrome.i18n.getMessage('empty_search')
        : chrome.i18n.getMessage('empty_search_prompt')
      : props.viewType === 'hidden'
        ? chrome.i18n.getMessage('empty_hidden')
        : chrome.i18n.getMessage('empty_folder');

  if (isEmpty) {
    return (
      <div
        className={`bookmark-list-empty ${props.active ? 'show-flex' : 'hide'}`}
        style={props.active ? { width: `${props.layout.width}px` } : undefined}
      >
        <span>{emptyMessage}</span>
      </div>
    );
  }

  return (
    <div
      ref={listRef}
      className={`bookmark-list bookmark-list-${props.horiz ? 'horiz' : 'vert'}${props.horiz && props.layout.columns > 1 ? ' has-dividers' : ''} ${props.active ? 'show-grid' : 'hide'}`}
      style={props.active ? gridStyle : undefined}
    >
      {displayedItems.map((item) => (
        <BookmarkItem
          id={item.id}
          title={item.title}
          url={item.url}
          key={item.id}
          type={item.url ? 'link' : 'folder'}
          active={!hiddenSet.has(item.id)}
          viewType={props.viewType}
          highlight={props.viewType === 'search' ? props.query : undefined}
        />
      ))}
    </div>
  );
}
