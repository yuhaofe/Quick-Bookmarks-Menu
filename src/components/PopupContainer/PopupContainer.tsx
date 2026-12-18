import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { applyPopupWidth, calcPopupLayout, countVisibleItems } from '../../utils/layout';
import { type Page, StoreContext } from '../ContextWrapper';
import BookmarkListComponent from './BookmarkList';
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

interface PopupContainerProps {
  page: Page;
  hidden: string[];
  initialItems: chrome.bookmarks.BookmarkTreeNode[];
}

export default function PopupContainer(props: PopupContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hideScrollRef = useRef<number | null>(null);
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

  // Keep <html> and <body> pinned to the computed popup width so Chromium never sticks at 300px
  useLayoutEffect(() => {
    applyPopupWidth(layout.width);
  }, [layout.width]);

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
    containerRef.current?.setAttribute('scroll', '');
    if (hideScrollRef.current !== null) {
      window.clearTimeout(hideScrollRef.current);
    }
    hideScrollRef.current = window.setTimeout(() => {
      containerRef.current?.removeAttribute('scroll');
      hideScrollRef.current = null;
    }, 500);
  };

  const containerStyle =
    props.page.type === 'options'
      ? { width: `${layout.width}px` }
      : { width: `${layout.width}px`, height: `${layout.listHeight ?? 0}px` };

  return (
    <main
      className={`popup-container popup-container-${props.page.type === 'options' ? 'options' : layout.horiz ? 'horiz' : 'vert'}`}
      style={containerStyle}
      onScroll={onScroll}
      onWheel={onWheel}
      ref={containerRef}
    >
      {props.page.type === 'options' ? (
        <OptionsPage />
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
          />
        ))
      )}
    </main>
  );
}
