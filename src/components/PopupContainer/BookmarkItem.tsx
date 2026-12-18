import { useContext, useEffect, useRef } from 'preact/hooks';
import { faviconURL } from '../../utils/url';
import { NavContext, StoreContext } from '../ContextWrapper';
import './BookmarkItem.scss';

export interface BookmarkItemProps {
  id: string;
  type: string;
  title: string;
  url: string | undefined;
  active: boolean;
}

export default function BookmarkItem(props: BookmarkItemProps) {
  const navigate = useContext(NavContext);
  const { preferences } = useContext(StoreContext);
  const clickTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (clickTimeoutRef.current !== null) {
        window.clearTimeout(clickTimeoutRef.current);
      }
    };
  }, []);

  const hoverEnterSpeed = {
    slow: 750,
    medium: 450,
    fast: 200,
  };

  const openFolder = () => navigate('folder', props.id);
  const openUrl = (button: 'left' | 'middle') => {
    let openIn = 'new';
    switch (button) {
      case 'middle':
        openIn = preferences.opening.openInMiddle;
        break;
      case 'left':
        openIn = preferences.opening.openIn;
        break;
      default:
        break;
    }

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
    switch (props.type) {
      case 'folder':
        openFolder();
        break;
      default:
        openUrl('left');
        break;
    }
  };

  const handleMouseOver = () => {
    if (preferences.navigation.hoverEnter === 'off' || props.type !== 'folder') return;
    if (clickTimeoutRef.current !== null) {
      window.clearTimeout(clickTimeoutRef.current);
    }
    clickTimeoutRef.current = window.setTimeout(() => {
      clickTimeoutRef.current = null;
      openFolder();
    }, hoverEnterSpeed[preferences.navigation.hoverEnter]);
  };

  const handleMouseOut = () => {
    if (clickTimeoutRef.current !== null) {
      window.clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
    }
  };

  const handleMouseUp = (e: MouseEvent) => {
    if (e.button !== 1) {
      // check if it is middle button
      return;
    }
    e.preventDefault();
    openUrl('middle');
  };

  const handleMouseDown = (e: MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault();
    }
  };

  return (
    <div
      className={`bookmark-item${!props.active ? ' bookmark-item-hide' : ''} ${props.active || preferences.visibility.showHidden ? 'show-flex' : 'hide'}`}
      data-id={props.id}
    >
      <button
        type="button"
        className="bookmark-item-button"
        role="link"
        tabIndex={0}
        title={props.type === 'link' ? `${props.title}\n${props.url}` : ''}
        onClick={handleClick}
        onMouseOver={handleMouseOver}
        onMouseOut={handleMouseOut}
        onWheel={handleMouseOut}
        onMouseUp={handleMouseUp}
        onMouseDown={handleMouseDown}
      >
        <img
          alt=""
          className={`bookmark-item-icon bookmark-item-icon-${props.type}`}
          src={
            props.type === 'link' && props.url
              ? faviconURL(props.url)
              : 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=='
          }
        />
        <span className="bookmark-item-text">{props.title}</span>
      </button>
    </div>
  );
}
