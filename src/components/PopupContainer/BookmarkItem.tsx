import { useContext, useEffect, useRef } from 'preact/hooks';
import { HOVER_ENTER_DELAY_MS, isRecentKeyboardNavigation } from '../../utils/interaction';
import { faviconURL } from '../../utils/url';
import {
  FolderOpenContext,
  HideContext,
  NavContext,
  NotifyContext,
  StoreContext,
} from '../ContextWrapper';
import { BookmarkIcon, ChevronRightIcon, EyeIcon, EyeOffIcon, FolderIcon } from '../Icons';
import './BookmarkItem.scss';

export interface BookmarkItemProps {
  id: string;
  type: string;
  title: string;
  url: string | undefined;
  active: boolean;
  viewType?: 'folder' | 'search' | 'hidden';
  highlight?: string;
}

function renderTitle(title: string, highlight?: string) {
  const needle = highlight?.trim();
  if (!needle) {
    return title;
  }
  const index = title.toLowerCase().indexOf(needle.toLowerCase());
  if (index === -1) {
    return title;
  }
  return (
    <>
      {title.slice(0, index)}
      <mark className="bookmark-item-mark">{title.slice(index, index + needle.length)}</mark>
      {title.slice(index + needle.length)}
    </>
  );
}

export default function BookmarkItem(props: BookmarkItemProps) {
  const navigate = useContext(NavContext);
  const { preferences } = useContext(StoreContext);
  const setItemHide = useContext(HideContext);
  const openFolderBatch = useContext(FolderOpenContext);
  const notify = useContext(NotifyContext);
  const hoverTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current !== null) {
        window.clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  const openFolder = () => navigate('folder', props.id);
  const openUrl = (button: 'left' | 'middle') => {
    const openIn =
      button === 'middle' ? preferences.opening.openInMiddle : preferences.opening.openIn;

    switch (openIn) {
      case 'new':
      case 'background':
        chrome.tabs.create({ url: props.url, active: openIn === 'new' });
        if (
          preferences.opening.doNotClose !== 'background' &&
          preferences.opening.doNotClose !== 'both'
        ) {
          window.close();
        }
        break;
      default:
        chrome.tabs.update({ url: props.url });
        if (
          preferences.opening.doNotClose !== 'current' &&
          preferences.opening.doNotClose !== 'both'
        ) {
          window.close();
        }
        break;
    }
  };

  const handleClick = () => {
    if (props.type === 'folder') {
      openFolder();
    } else {
      openUrl('left');
    }
  };

  const handleMouseOver = () => {
    if (
      preferences.navigation.hoverEnter === 'off' ||
      props.type !== 'folder' ||
      isRecentKeyboardNavigation()
    ) {
      return;
    }
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current);
    }
    hoverTimeoutRef.current = window.setTimeout(() => {
      hoverTimeoutRef.current = null;
      openFolder();
    }, HOVER_ENTER_DELAY_MS[preferences.navigation.hoverEnter]);
  };

  const handleMouseOut = () => {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  };

  const handleMouseUp = (e: MouseEvent) => {
    if (e.button !== 1) {
      return;
    }
    e.preventDefault();
    if (props.type === 'folder') {
      const mode = preferences.opening.middleClickFolder;
      if (mode !== 'off') {
        void openFolderBatch(props.id, props.title, mode);
      }
      return;
    }
    openUrl('middle');
  };

  const handleMouseDown = (e: MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault();
    }
  };

  const handleUnhide = (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setItemHide(props.id);
    notify({
      target: props.title,
      action: chrome.i18n.getMessage('set_hidden_off'),
    });
  };

  const isHiddenInList = !props.active;
  const visible = props.active || preferences.visibility.showHidden || props.viewType === 'hidden';
  const showInlineUnhide = props.viewType === 'hidden' && props.id.length > 0;

  return (
    <div
      className={`bookmark-item${isHiddenInList ? ' bookmark-item-hide' : ''}${props.type === 'manage' ? ' is-manage' : ''} ${visible ? 'show-flex' : 'hide'}`}
      data-id={props.id}
    >
      <button
        type="button"
        className="bookmark-item-button"
        data-item-type={props.type}
        title={props.type === 'link' ? `${props.title}\n${props.url}` : props.title}
        onClick={handleClick}
        onMouseOver={handleMouseOver}
        onMouseOut={handleMouseOut}
        onWheel={handleMouseOut}
        onMouseUp={handleMouseUp}
        onMouseDown={handleMouseDown}
      >
        <span className="bookmark-item-icon-wrap">
          {props.type === 'link' && props.url ? (
            <img alt="" className="bookmark-item-favicon" src={faviconURL(props.url)} />
          ) : props.type === 'folder' ? (
            <FolderIcon size={16} className="bookmark-item-svg" />
          ) : (
            <BookmarkIcon size={16} className="bookmark-item-svg" />
          )}
        </span>
        <span className="bookmark-item-text">{renderTitle(props.title, props.highlight)}</span>
        {isHiddenInList && !showInlineUnhide && (
          <EyeOffIcon size={15} className="bookmark-item-hidden-mark" />
        )}
        {props.type === 'folder' && !isHiddenInList && (
          <ChevronRightIcon size={14} className="bookmark-item-chevron" />
        )}
      </button>
      {showInlineUnhide && (
        <button
          type="button"
          className="bookmark-item-unhide"
          onClick={handleUnhide}
          title={chrome.i18n.getMessage('menu_show')}
          aria-label={chrome.i18n.getMessage('menu_show')}
        >
          <EyeIcon size={16} />
        </button>
      )}
    </div>
  );
}
