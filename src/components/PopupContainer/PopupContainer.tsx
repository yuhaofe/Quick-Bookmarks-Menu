import type { RefObject } from 'preact';
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { applyPopupWidth, calcPopupLayout, countVisibleItems } from '../../utils/layout';
import { type Page, StoreContext } from '../ContextWrapper';
import BookmarkListComponent from './BookmarkList';
import EditBookmarkPage, { type BookmarkEditSavedInfo } from './EditBookmarkPage';
import OptionsPage from './OptionsPage';
import './PopupContainer.scss';

interface BookmarkList {
  type: 'folder' | 'hidden' | 'search';
  key: string;
  items: chrome.bookmarks.BookmarkTreeNode[];
  active: boolean;
}

function collectHiddenItems(
  nodes: readonly chrome.bookmarks.BookmarkTreeNode[] | undefined,
  hidden: readonly string[],
  result: chrome.bookmarks.BookmarkTreeNode[],
): void {
  if (!nodes) {
    return;
  }
  for (const item of nodes) {
    if (hidden.includes(item.id)) {
      result.push(item);
    }
    collectHiddenItems(item.children, hidden, result);
  }
}

function upsertList(
  prev: BookmarkList[],
  targetType: BookmarkList['type'],
  targetKey: string,
  items: chrome.bookmarks.BookmarkTreeNode[],
): BookmarkList[] {
  let found = false;
  const next = prev.map((list) => {
    const isMatch =
      list.type === targetType && (targetType === 'folder' ? list.key === targetKey : true);
    if (isMatch) {
      found = true;
      return { ...list, key: targetKey, items, active: true };
    }
    return list.active ? { ...list, active: false } : list;
  });

  if (!found) {
    next.push({
      type: targetType,
      key: targetKey,
      items,
      active: true,
    });
  }
  return next;
}

const useBookmarks = (
  page: Page,
  hidden: string[],
  initialItems: chrome.bookmarks.BookmarkTreeNode[],
  onPageChange: () => void,
): BookmarkList[] => {
  const [lists, setLists] = useState<BookmarkList[]>(() =>
    page.type === 'folder'
      ? [{ type: 'folder', key: page.key, items: initialItems, active: true }]
      : [],
  );
  const listsRef = useRef(lists);
  listsRef.current = lists;

  useEffect(() => {
    let cancelled = false;

    const loadHiddenList = async () => {
      const root = await chrome.bookmarks.getTree();
      if (cancelled) {
        return;
      }
      const hiddenItems: chrome.bookmarks.BookmarkTreeNode[] = [];
      collectHiddenItems(root[0]?.children, hidden, hiddenItems);
      setLists((prev) => upsertList(prev, 'hidden', '', hiddenItems));
    };

    switch (page.type) {
      case 'folder': {
        const existing = listsRef.current.find(
          (list) => list.type === 'folder' && list.key === page.key,
        );
        if (existing) {
          setLists((prev) => {
            let changed = false;
            const next = prev.map((list) => {
              const shouldBeActive = list.type === 'folder' && list.key === page.key;
              if (list.active === shouldBeActive) {
                return list;
              }
              changed = true;
              return { ...list, active: shouldBeActive };
            });
            return changed ? next : prev;
          });
        } else {
          chrome.bookmarks
            .getChildren(page.key)
            .then((results) => {
              if (!cancelled) {
                setLists((prev) => upsertList(prev, 'folder', page.key, results));
              }
            })
            .catch(() => {
              if (!cancelled) {
                setLists((prev) => upsertList(prev, 'folder', page.key, []));
              }
            });
        }
        break;
      }

      case 'search': {
        if (page.key.trim().length === 0) {
          setLists((prev) => upsertList(prev, 'search', page.key, []));
          break;
        }
        chrome.bookmarks
          .search(page.key)
          .then((results) => {
            if (!cancelled) {
              setLists((prev) => upsertList(prev, 'search', page.key, results));
            }
          })
          .catch(() => {
            if (!cancelled) {
              setLists((prev) => upsertList(prev, 'search', page.key, []));
            }
          });
        break;
      }

      case 'hidden':
        void loadHiddenList();
        break;

      default:
        break;
    }

    onPageChange();
    return () => {
      cancelled = true;
    };
  }, [page]);

  useEffect(() => {
    const handleChanged = (id: string, changeInfo: { title: string; url?: string }) => {
      setLists((prev) => {
        let changed = false;
        const next = prev.map((list) => {
          let listChanged = false;
          const items = list.items.map((item) => {
            if (item.id !== id) {
              return item;
            }
            const nextTitle = changeInfo.title !== undefined ? changeInfo.title : item.title;
            const nextUrl = changeInfo.url !== undefined ? changeInfo.url : item.url;
            if (nextTitle === item.title && nextUrl === item.url) {
              return item;
            }
            listChanged = true;
            return { ...item, title: nextTitle, url: nextUrl };
          });
          if (!listChanged) {
            return list;
          }
          changed = true;
          return { ...list, items };
        });
        return changed ? next : prev;
      });
    };

    chrome.bookmarks.onChanged.addListener(handleChanged);
    return () => {
      chrome.bookmarks.onChanged.removeListener(handleChanged);
    };
  }, []);

  useEffect(() => {
    if (page.type !== 'hidden') {
      return;
    }
    let cancelled = false;
    chrome.bookmarks
      .getTree()
      .then((root) => {
        if (cancelled) {
          return;
        }
        const hiddenItems: chrome.bookmarks.BookmarkTreeNode[] = [];
        collectHiddenItems(root[0]?.children, hidden, hiddenItems);
        setLists((prev) => upsertList(prev, 'hidden', '', hiddenItems));
      })
      .catch(() => {
        if (!cancelled) {
          setLists((prev) => upsertList(prev, 'hidden', '', []));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [hidden, page.type]);

  return lists;
};

interface ScrollThumbState {
  overflow: boolean;
  size: number;
  offset: number;
}

const SCROLLBAR_INSET = 3;
const SCROLLBAR_MIN_THUMB = 24;

interface PopupContainerProps {
  page: Page;
  hidden: string[];
  initialItems: chrome.bookmarks.BookmarkTreeNode[];
  focusFirstResultRef?: RefObject<(() => void) | null>;
  onFocusSearchInput?: (appendChar?: string) => void;
  onGoParent?: () => void;
  onEditHeaderTitleChange: (title: string) => void;
  onEditSaved: (info: BookmarkEditSavedInfo) => void;
  onEditCancel: () => void;
}

export default function PopupContainer(props: PopupContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hideScrollRef = useRef<number | null>(null);
  const [thumb, setThumb] = useState<ScrollThumbState>({ overflow: false, size: 0, offset: 0 });
  const [scrolling, setScrolling] = useState(false);
  const lists = useBookmarks(props.page, props.hidden, props.initialItems, () => {
    containerRef.current?.scrollTo(0, 0);
  });
  const { preferences } = useContext(StoreContext);

  const activeList = lists.find((list) => list.active);
  const visibleItemCount = activeList
    ? countVisibleItems(
        activeList.items,
        props.hidden,
        preferences.visibility.showHidden || props.page.type === 'hidden',
      )
    : 0;
  const layout = calcPopupLayout({
    pageType: props.page.type,
    scroll: preferences.appearance.layout,
    itemCount: visibleItemCount,
  });

  const isHorizontal = props.page.type !== 'options' && props.page.type !== 'edit' && layout.horiz;
  const isOptions = props.page.type === 'options';
  const isEdit = props.page.type === 'edit';

  const syncThumb = () => {
    const el = containerRef.current;
    if (!el) {
      return;
    }
    const clientLen = isHorizontal ? el.clientWidth : el.clientHeight;
    const scrollLen = isHorizontal ? el.scrollWidth : el.scrollHeight;
    const scrollPos = isHorizontal ? el.scrollLeft : el.scrollTop;
    const overflow = scrollLen > clientLen + 1;
    if (!overflow) {
      setThumb((prev) => (prev.overflow ? { overflow: false, size: 0, offset: 0 } : prev));
      return;
    }
    const trackLen = Math.max(0, clientLen - SCROLLBAR_INSET * 2);
    const size = Math.max(
      SCROLLBAR_MIN_THUMB,
      Math.min(trackLen, (clientLen / scrollLen) * trackLen),
    );
    const maxScroll = scrollLen - clientLen;
    const offset =
      SCROLLBAR_INSET + (maxScroll > 0 ? (scrollPos / maxScroll) * (trackLen - size) : 0);
    setThumb((prev) =>
      prev.overflow && Math.abs(prev.size - size) < 0.5 && Math.abs(prev.offset - offset) < 0.5
        ? prev
        : { overflow: true, size, offset },
    );
  };

  // Keep <html> and <body> pinned to the computed popup width so Chromium never sticks at 300px
  useLayoutEffect(() => {
    applyPopupWidth(layout.width);
  }, [layout.width]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) {
      return;
    }
    let rafId = window.requestAnimationFrame(syncThumb);
    const scheduleSync = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(syncThumb);
    };
    const observer = new ResizeObserver(scheduleSync);
    observer.observe(el);
    if (el.firstElementChild) {
      observer.observe(el.firstElementChild);
    }
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [isHorizontal, layout.width, layout.listHeight, visibleItemCount, props.page]);

  useEffect(() => {
    return () => {
      if (hideScrollRef.current !== null) {
        window.clearTimeout(hideScrollRef.current);
      }
    };
  }, []);

  const onWheel = (e: WheelEvent) => {
    if (layout.horiz && containerRef.current) {
      e.preventDefault();
      containerRef.current.scrollLeft += e.deltaY;
    }
  };

  const onScroll = () => {
    syncThumb();
    setScrolling(true);
    if (hideScrollRef.current !== null) {
      window.clearTimeout(hideScrollRef.current);
    }
    hideScrollRef.current = window.setTimeout(() => {
      setScrolling(false);
      hideScrollRef.current = null;
    }, 600);
  };

  const containerStyle =
    isOptions || isEdit
      ? { width: `${layout.width}px` }
      : { width: `${layout.width}px`, height: `${layout.listHeight ?? 0}px` };

  const thumbStyle = isHorizontal
    ? { width: `${thumb.size}px`, transform: `translateX(${thumb.offset}px)` }
    : { height: `${thumb.size}px`, transform: `translateY(${thumb.offset}px)` };

  return (
    <div className="popup-container-wrap">
      <main
        className={`popup-container popup-container-${isOptions ? 'options' : isHorizontal ? 'horiz' : 'vert'}`}
        style={containerStyle}
        onScroll={onScroll}
        onWheel={onWheel}
        ref={containerRef}
      >
        {isOptions ? (
          <OptionsPage />
        ) : isEdit ? (
          <EditBookmarkPage
            bookmarkId={props.page.key}
            onHeaderTitleChange={props.onEditHeaderTitleChange}
            onSaved={props.onEditSaved}
            onCancel={props.onEditCancel}
          />
        ) : (
          lists.map((list) => (
            <BookmarkListComponent
              key={`${list.type}:${list.type === 'folder' ? list.key : ''}`}
              active={list.active}
              horiz={layout.horiz}
              list={list.items}
              hidden={props.hidden}
              layout={layout}
              viewType={list.type}
              query={list.type === 'search' ? list.key : undefined}
              focusFirstResultRef={
                list.type === 'search' && list.active ? props.focusFirstResultRef : undefined
              }
              onFocusSearchInput={props.onFocusSearchInput}
              onGoParent={props.onGoParent}
            />
          ))
        )}
      </main>
      {thumb.overflow && (
        <div
          className={`overlay-scrollbar ${isHorizontal ? 'is-horizontal' : 'is-vertical'}${scrolling ? ' is-visible' : ''}`}
          style={thumbStyle}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
