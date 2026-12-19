import { useContext, useMemo } from 'preact/hooks';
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
}

export default function BookmarkList(props: BookmarkListProps) {
  const { preferences } = useContext(StoreContext);
  const isEmpty = props.list.length === 0;
  const sortOrder = preferences.navigation.sortOrder;
  const displayedItems = useMemo(() => {
    if (props.viewType === 'search') {
      return props.list;
    }
    return sortBookmarks(props.list, sortOrder);
  }, [props.list, props.viewType, sortOrder]);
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
          active={!props.hidden.includes(item.id)}
          viewType={props.viewType}
          highlight={props.viewType === 'search' ? props.query : undefined}
        />
      ))}
    </div>
  );
}
