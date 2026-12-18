import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { HideContext, NotifyContext, StoreContext } from '../ContextWrapper';
import './ContextMenu.scss';

interface Bookmark {
  id: string;
  title: string;
  url?: string;
  active: boolean;
}

type Position = [x: number, y: number];

interface MenuAnchor {
  point: Position;
  seq: number;
}

const VIEWPORT_PADDING = 5;

export default function ContextMenu() {
  const notify = useContext(NotifyContext);
  const setItemHide = useContext(HideContext);
  const { preferences } = useContext(StoreContext);

  const [bookmark, setBookmark] = useState<Bookmark>({ id: '0', title: '', active: true });
  const [anchor, setAnchor] = useState<MenuAnchor>({ point: [0, 0], seq: 0 });
  const [pos, setPos] = useState<Position>([0, 0]);
  const [show, setShow] = useState(false);
  const menuRef = useRef<HTMLUListElement>(null);
  const seqRef = useRef(0);

  const handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    const point: Position = [e.clientX, e.clientY];

    // get bookmark of the pos
    const elm = document.elementFromPoint(...point);
    if (!elm) {
      return;
    }
    const bmItem = elm.closest('.bookmark-item');
    if (!bmItem) {
      return;
    }
    const id = (bmItem as HTMLDivElement).dataset.id;
    if (!id) {
      return;
    }
    const active = !bmItem.matches('.bookmark-item-hide');
    chrome.bookmarks.get(id).then((results) => {
      const first = results[0];
      if (!first) {
        return;
      }
      setBookmark({ id: first.id, title: first.title, url: first.url, active });
    });

    seqRef.current += 1;
    setAnchor({ point, seq: seqRef.current });
    setShow(true);
  };

  useLayoutEffect(() => {
    if (!show || !menuRef.current) {
      return;
    }
    const { offsetWidth, offsetHeight } = menuRef.current;
    const width = offsetWidth || 140;
    const height = offsetHeight || 120;
    const maxX = Math.max(VIEWPORT_PADDING, window.innerWidth - VIEWPORT_PADDING - width);
    const maxY = Math.max(VIEWPORT_PADDING, window.innerHeight - VIEWPORT_PADDING - height);
    const nextX = Math.min(Math.max(VIEWPORT_PADDING, anchor.point[0]), maxX);
    const nextY = Math.min(Math.max(VIEWPORT_PADDING, anchor.point[1]), maxY);
    setPos((prev) => (prev[0] === nextX && prev[1] === nextY ? prev : [nextX, nextY]));
  }, [show, anchor, bookmark.id, bookmark.url]);

  const handleBlur = () => {
    if (show) {
      setShow(false);
    }
  };

  useEffect(() => {
    document.addEventListener('click', handleBlur);
    document.addEventListener('wheel', handleBlur);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('click', handleBlur);
      document.removeEventListener('wheel', handleBlur);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [show]);

  const handleHideClick = () => {
    setItemHide(bookmark.id);
    notify({
      target: bookmark.title,
      action: bookmark.active
        ? chrome.i18n.getMessage('set_hidden')
        : chrome.i18n.getMessage('set_hidden_off'),
    });
  };

  const handleOpenURL = (openIn: 'new' | 'background' | 'current') => {
    switch (openIn) {
      case 'new':
      case 'background':
        chrome.tabs.create({ url: bookmark.url, active: openIn === 'new' });
        if (
          preferences.opening.doNotClose !== 'background' &&
          preferences.opening.doNotClose !== 'both'
        ) {
          window.close();
        }
        break;
      default:
        chrome.tabs.update({ url: bookmark.url });
        if (
          preferences.opening.doNotClose !== 'current' &&
          preferences.opening.doNotClose !== 'both'
        ) {
          window.close();
        }
        break;
    }
  };

  return (
    <ul
      className={`context-menu ${show ? 'show' : 'hide'}`}
      style={{ top: pos[1], left: pos[0] }}
      ref={menuRef}
    >
      {
        // if url is undefined, the bookmark is a folder
        bookmark.url && (
          <>
            <li onClick={() => handleOpenURL('new')}>
              {chrome.i18n.getMessage('menu_open_in_new')}
            </li>
            <li onClick={() => handleOpenURL('current')}>
              {chrome.i18n.getMessage('menu_open_in_current')}
            </li>
            <li onClick={() => handleOpenURL('background')}>
              {chrome.i18n.getMessage('menu_open_in_background')}
            </li>
            <li className="divider"></li>
          </>
        )
      }
      <li onClick={handleHideClick}>
        {bookmark.active
          ? chrome.i18n.getMessage('menu_hide')
          : chrome.i18n.getMessage('menu_show')}
      </li>
    </ul>
  );
}
