import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { canEditBookmarkNode } from '../../utils/edit';
import { collectFolderBookmarkUrls, type FolderOpenTarget } from '../../utils/folder';
import {
  FolderOpenContext,
  HideContext,
  NavContext,
  NotifyContext,
  StoreContext,
} from '../ContextWrapper';
import {
  AppWindowIcon,
  CopyIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  PencilIcon,
} from '../Icons';
import './ContextMenu.scss';

interface Bookmark {
  id: string;
  title: string;
  url?: string;
  active: boolean;
  canEdit: boolean;
  openableCount?: number;
}

type Position = [x: number, y: number];

interface MenuAnchor {
  point: Position;
  seq: number;
}

const VIEWPORT_PADDING = 6;

export default function ContextMenu() {
  const notify = useContext(NotifyContext);
  const navigate = useContext(NavContext);
  const setItemHide = useContext(HideContext);
  const openFolderBatch = useContext(FolderOpenContext);
  const { preferences, state } = useContext(StoreContext);
  const folderOptionsRef = useRef({
    hiddenIds: state.hiddenIds,
    sortOrder: preferences.navigation.sortOrder,
  });
  folderOptionsRef.current = {
    hiddenIds: state.hiddenIds,
    sortOrder: preferences.navigation.sortOrder,
  };

  const [bookmark, setBookmark] = useState<Bookmark>({
    id: '0',
    title: '',
    active: true,
    canEdit: false,
  });
  const [anchor, setAnchor] = useState<MenuAnchor>({ point: [0, 0], seq: 0 });
  const [pos, setPos] = useState<Position>([0, 0]);
  const [show, setShow] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);

  const handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    const point: Position = [e.clientX, e.clientY];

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
    seqRef.current += 1;
    const currentSeq = seqRef.current;
    chrome.bookmarks.get(id).then((results) => {
      if (seqRef.current !== currentSeq) {
        return;
      }
      const first = results[0];
      if (!first) {
        return;
      }
      setBookmark({
        id: first.id,
        title: first.title,
        url: first.url,
        active,
        canEdit: canEditBookmarkNode(first),
      });
      if (!first.url) {
        chrome.bookmarks
          .getChildren(first.id)
          .then((children) => {
            if (seqRef.current !== currentSeq) {
              return;
            }
            const openableCount = collectFolderBookmarkUrls(
              children,
              folderOptionsRef.current,
            ).length;
            setBookmark((prev) =>
              prev.id === first.id && !prev.url ? { ...prev, openableCount } : prev,
            );
          })
          .catch(() => {
            if (seqRef.current !== currentSeq) {
              return;
            }
            setBookmark((prev) =>
              prev.id === first.id && !prev.url ? { ...prev, openableCount: 0 } : prev,
            );
          });
      }
    });

    setAnchor({ point, seq: currentSeq });
    setShow(true);
  };

  useLayoutEffect(() => {
    if (!show || !menuRef.current) {
      return;
    }
    const { offsetWidth, offsetHeight } = menuRef.current;
    const width = offsetWidth || 168;
    const height = offsetHeight || 128;
    const boundsWidth = Math.min(window.innerWidth, document.body.offsetWidth || window.innerWidth);
    const boundsHeight = Math.min(
      window.innerHeight,
      document.body.offsetHeight || window.innerHeight,
    );
    const maxX = Math.max(VIEWPORT_PADDING, boundsWidth - VIEWPORT_PADDING - width);
    const maxY = Math.max(VIEWPORT_PADDING, boundsHeight - VIEWPORT_PADDING - height);
    const nextX = Math.min(Math.max(VIEWPORT_PADDING, anchor.point[0]), maxX);
    const nextY = Math.min(Math.max(VIEWPORT_PADDING, anchor.point[1]), maxY);
    setPos((prev) => (prev[0] === nextX && prev[1] === nextY ? prev : [nextX, nextY]));
  }, [show, anchor, bookmark.id, bookmark.url, bookmark.canEdit]);

  useEffect(() => {
    const handleBlur = () => {
      if (show) {
        setShow(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (show && e.key === 'Escape') {
        e.preventDefault();
        setShow(false);
      }
    };
    document.addEventListener('click', handleBlur);
    document.addEventListener('wheel', handleBlur);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('click', handleBlur);
      document.removeEventListener('wheel', handleBlur);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown, true);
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

  const handleOpenFolder = (target: FolderOpenTarget) => {
    void openFolderBatch(bookmark.id, bookmark.title, target);
  };

  const handleEditClick = () => {
    navigate('edit', bookmark.id);
  };

  return (
    <div
      className={`context-menu ${show ? 'show-flex' : 'hide'}`}
      style={{ top: pos[1], left: pos[0] }}
      role="menu"
      ref={menuRef}
    >
      {bookmark.url ? (
        <>
          <button
            type="button"
            role="menuitem"
            className="context-menu-btn"
            onClick={() => handleOpenURL('new')}
          >
            <ExternalLinkIcon size={15} className="context-menu-icon" />
            <span>{chrome.i18n.getMessage('menu_open_in_new')}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="context-menu-btn"
            onClick={() => handleOpenURL('current')}
          >
            <AppWindowIcon size={15} className="context-menu-icon" />
            <span>{chrome.i18n.getMessage('menu_open_in_current')}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="context-menu-btn"
            onClick={() => handleOpenURL('background')}
          >
            <CopyIcon size={15} className="context-menu-icon" />
            <span>{chrome.i18n.getMessage('menu_open_in_background')}</span>
          </button>
          <div className="divider" role="separator" />
        </>
      ) : (
        <>
          <button
            type="button"
            role="menuitem"
            className="context-menu-btn"
            disabled={bookmark.openableCount === 0}
            onClick={() => handleOpenFolder('tabs')}
          >
            <CopyIcon size={15} className="context-menu-icon" />
            <span>{chrome.i18n.getMessage('menu_open_all')}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="context-menu-btn"
            disabled={bookmark.openableCount === 0}
            onClick={() => handleOpenFolder('window')}
          >
            <AppWindowIcon size={15} className="context-menu-icon" />
            <span>{chrome.i18n.getMessage('menu_open_all_window')}</span>
          </button>
          <div className="divider" role="separator" />
        </>
      )}
      {bookmark.canEdit && (
        <button
          type="button"
          role="menuitem"
          className="context-menu-btn"
          onClick={handleEditClick}
        >
          <PencilIcon size={15} className="context-menu-icon" />
          <span>{chrome.i18n.getMessage('menu_edit')}</span>
        </button>
      )}
      <button type="button" role="menuitem" className="context-menu-btn" onClick={handleHideClick}>
        {bookmark.active ? (
          <EyeOffIcon size={15} className="context-menu-icon" />
        ) : (
          <EyeIcon size={15} className="context-menu-icon" />
        )}
        <span>
          {bookmark.active
            ? chrome.i18n.getMessage('menu_hide')
            : chrome.i18n.getMessage('menu_show')}
        </span>
      </button>
    </div>
  );
}
