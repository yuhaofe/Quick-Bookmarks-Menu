import { useContext, useEffect, useRef } from 'preact/hooks';
import { ConfigContext, NavContext, NotifyContext } from '../ContextWrapper';
import './BookmarkPath.scss';

export interface BookmarkPathProps {
  id: string;
  title: string;
  last?: boolean;
}

export default function BookmarkPath(props: BookmarkPathProps) {
  const navigate = useContext(NavContext);
  const [config] = useContext(ConfigContext);
  const notify = useContext(NotifyContext);
  const clickTimeoutRef = useRef<number | null>(null);

  const hoverEnterSpeed = {
    slow: 800,
    medium: 500,
    fast: 200,
  };

  useEffect(() => {
    return () => {
      if (clickTimeoutRef.current !== null) {
        window.clearTimeout(clickTimeoutRef.current);
      }
    };
  }, []);

  const openFolder = () => {
    navigate('folder', props.id);
  };

  const onMouseOver = () => {
    if (config.hoverEnter === 'off' || props.last) return;
    if (clickTimeoutRef.current !== null) {
      window.clearTimeout(clickTimeoutRef.current);
    }
    clickTimeoutRef.current = window.setTimeout(() => {
      clickTimeoutRef.current = null;
      openFolder();
    }, hoverEnterSpeed[config.hoverEnter]);
  };

  const onMouseOut = () => {
    if (clickTimeoutRef.current !== null) {
      window.clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
    }
  };

  const onClick = async () => {
    if (props.last) {
      const results = await chrome.bookmarks.getChildren(props.id);
      chrome.storage.local.set({ startup: [props.id, results.length] });
      notify({ target: props.title, action: chrome.i18n.getMessage('set_startup_done') });
    } else {
      openFolder();
    }
  };

  return (
    <button
      type="button"
      className="bookmark-path"
      role="link"
      tabIndex={0}
      onClick={onClick}
      onMouseOver={onMouseOver}
      onMouseOut={onMouseOut}
      title={props.last ? chrome.i18n.getMessage('set_startup') : ''}
    >
      <span className="bookmark-path-text">{props.title}</span>
    </button>
  );
}
