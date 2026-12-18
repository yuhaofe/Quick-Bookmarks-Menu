import { ITEM_HEIGHT, type PopupLayout } from '../../utils/layout';
import BookmarkItem from './BookmarkItem';
import './BookmarkList.scss';

export interface BookmarkListProps {
  list: chrome.bookmarks.BookmarkTreeNode[];
  hidden: string[];
  horiz: boolean;
  active: boolean;
  layout: PopupLayout;
}

export default function BookmarkList(props: BookmarkListProps) {
  const gridStyle = props.horiz
    ? {
        width: `${props.layout.contentWidth}px`,
        height: `${props.layout.listHeight ?? 0}px`,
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

  return (
    <div
      className={`bookmark-list bookmark-list-${props.horiz ? 'horiz' : 'vert'} ${props.active ? 'show-grid' : 'hide'}`}
      style={props.active ? gridStyle : undefined}
    >
      {props.list.map((item) => (
        <BookmarkItem
          id={item.id}
          title={item.title}
          url={item.url}
          key={item.id}
          type={item.url ? 'link' : 'folder'}
          active={!props.hidden.includes(item.id)}
        />
      ))}
    </div>
  );
}
